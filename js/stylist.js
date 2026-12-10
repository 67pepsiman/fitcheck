// =========================================================
// stylist.js — the brain that builds outfits.
// It has NO buttons or HTML in it: you give it your closet plus a
// style and an occasion, and it gives back an outfit. Keeping the
// brain separate from the screen makes it easy to test and improve.
//
// How it works (Step 3):
//   1. Decide which pieces the occasion needs (top, bottom, shoes...)
//   2. For each piece, find items that match the style AND occasion
//   3. Build EVERY possible combination of those items
//   4. Score each combo with the stylist rules (colors, fit, vibe,
//      shoes, texture, layering, weather) — see scoreOutfit() below
//   5. Pick one of the top few, so "Pick again" still gives variety
// Today's weather (from weather.js) changes steps 1, 2 and 4: cold adds a
// jacket, rain brings out the boots, heat rules out warm pieces.
// =========================================================

// When you choose "Auto", these styles fit each occasion best, in order.
const OCCASION_STYLE_PREFS = {
  school:  ['clean', 'street', 'smart'],
  friends: ['street', 'clean', 'smart'],
  home:    ['street', 'clean'],
  gym:     ['street', 'clean'],
  dressy:  ['smart', 'clean'],
  date:    ['clean', 'smart', 'street'],
  weather: ['street', 'clean', 'smart'],
};

// How dressy each occasion should feel, from 0 (sweats) to 4 (loafers + coat)
const OCCASION_FORMALITY = {
  gym: 0.5, home: 1, friends: 2, weather: 2, school: 2.5, date: 3, dressy: 3.5,
};

// Order to show pieces in, head to toe
const PIECE_ORDER = ['hat', 'jacket', 'top', 'bottom', 'shoes', 'accessory'];

// Texture pairs stylists love, and how to describe them
const TEXTURE_PAIRS = {
  'denim+knit':   'Knit against denim adds texture.',
  'cotton+nylon': 'Crisp nylon over soft cotton adds texture.',
  'denim+wool':   'Wool with denim gives it depth.',
  'denim+fleece': 'Soft fleece with rugged denim keeps it interesting.',
  'denim+nylon':  'Nylon and denim mix smooth with rugged.',
  'denim+leather':'Leather and denim, a classic texture pair.',
  'cotton+knit':  'Knit over cotton adds a soft layer of texture.',
  'cotton+wool':  'Wool over cotton adds polish and texture.',
  'cotton+denim': 'Cotton with denim keeps it from looking flat.',
  'fleece+nylon': 'Fleece and nylon mix soft with sleek.',
};

// ---- Small helpers ----
function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

// "Heather grey hoodie" -> "hoodie" (the last word is usually the garment)
function noun(item) {
  return item.name.trim().split(/\s+/).pop().toLowerCase();
}

// A key for "this top + this bottom", so we can tell outfits apart.
// Works with full items or with saved ids.
function coreKey(pieces) {
  const id = (p) => (p && typeof p === 'object' ? p.id : p);
  return id(pieces.top) + '|' + id(pieces.bottom);
}

// ---------------------------------------------------------
// How dressy is one item? 0 = gym clothes, 4 = loafers/wool coat.
// Worked out from the tags you already gave each item.
// ---------------------------------------------------------
function formality(item) {
  let f = 2;                                            // everyday casual
  if (item.occasions.includes('dressy')) f += 1;        // you wear it to dressy things
  if (item.styles.includes('smart')) f += 0.5;
  if (item.styles.includes('street')) f -= 0.5;
  const performance = ['mesh', 'nylon', 'fleece'].includes(item.material);
  if (item.occasions.includes('gym') && performance) f -= 1;  // workout gear
  if (['wool', 'leather', 'suede'].includes(item.material) && !item.occasions.includes('gym')) f += 0.5;
  // Pieces that work with ALL three styles (white sneakers, a plain tee, dark
  // jeans) are the versatile middle of a closet, so pull them toward the center.
  if (item.styles.length === 3) f = (f + 2.5) / 2;
  return Math.max(0, Math.min(4, f));
}

// ---------------------------------------------------------
// 1. Which pieces does this occasion need?
// ---------------------------------------------------------
// Do you own ANY shoes (counting ones in the laundry)? If not, outfits are
// picked without shoes instead of being blocked.
function hasAnyShoes() {
  return closet.some(item => item.type === 'shoes');
}

function slotsFor(occasion, style, weather) {
  const band = weather ? weather.band : null;
  const goingOut = occasion !== 'home';
  const required = goingOut ? ['top', 'bottom', 'shoes'] : ['top', 'bottom'];
  const optional = [];

  // Jacket: a must when it's cold or cool out (not for the gym, where a
  // hoodie is plenty), a maybe on mild days, and never at home.
  const chilly = band === 'cold' || band === 'cool';
  if (occasion === 'weather' || (chilly && goingOut && occasion !== 'gym')) required.push('jacket');
  else if (goingOut && (band === 'mild' || chilly)) optional.push('jacket');

  // Hat: a warm one for cold/snow/bad weather, a cap for streetwear
  if (occasion === 'weather' || band === 'cold' || (weather && weather.snowy)) optional.push('hat');
  else if (style === 'street' && occasion !== 'dressy' && occasion !== 'date' && goingOut) optional.push('hat');

  if ((style === 'smart' || style === 'clean') &&
      ['school', 'friends', 'dressy', 'date'].includes(occasion)) {
    optional.push('accessory');
  }
  return { required, optional };
}

// ---------------------------------------------------------
// 2. Which items could fill one piece?
// ---------------------------------------------------------
// Does this item work for the occasion?
// Bad weather is special: a stylist dresses you normally underneath and lets
// the jacket, shoes and hat handle the rain. So for tops and bottoms,
// everyday school/friends clothes count too.
function fitsOccasion(item, occasion, weather) {
  if (occasion === 'weather' && (item.type === 'top' || item.type === 'bottom')) {
    return ['weather', 'school', 'friends'].some(o => item.occasions.includes(o));
  }
  // Rain or snow today? Your weatherproof shoes work for anything but the gym.
  if (weather && weather.wet && item.type === 'shoes' && occasion !== 'gym' &&
      item.occasions.includes('weather')) {
    return true;
  }
  return item.occasions.includes(occasion);
}

// Pullover hoodies and sweatshirts (fleece tops) do double duty: they can be
// your shirt, OR your outer layer over a T-shirt, like a jacket.
function canLayer(item) {
  return item.type === 'top' && item.material === 'fleece';
}

// Does this combo make sense to wear? A pullover worn as the layer needs a
// light shirt under it: a tee or polo, not the same hoodie or another hoodie.
function layersMakeSense(c) {
  if (!c.jacket || !c.top) return true;
  if (c.jacket.id === c.top.id) return false;
  if (canLayer(c.jacket)) return c.top.warmth === 'light';
  return true;
}

// The pieces people notice if you repeat them. Rewearing shoes, jackets,
// hats or a watch is normal, so those only lose a few points (see Rule 8).
const STRICT_NO_REPEAT_TYPES = ['top', 'bottom'];

// ctx ("context") bundles everything about today in one object:
//   { style, occasion, weather, worn }
// That's easier than passing 5 separate arguments to every function.
function candidatesFor(closet, type, ctx) {
  const { style, occasion, weather, worn = {} } = ctx;
  // A pullover hoodie or sweatshirt can also be your outer layer (over a tee)
  const fills = item => item.type === type || (type === 'jacket' && canLayer(item));
  let ofType = closet.filter(item => fills(item) && fitsOccasion(item, occasion, weather));
  // On cold or cool days a coat isn't really "for" one occasion: any jacket in
  // your style can go over the outfit (your wool coat works for friends too).
  const chilly = weather && (weather.band === 'cold' || weather.band === 'cool');
  if (type === 'jacket' && chilly) {
    ofType = closet.filter(item => fills(item) &&
      (fitsOccasion(item, occasion, weather) || item.styles.includes(style)));
  }
  // It's cold and nothing is tagged for this occasion? Any jacket beats no jacket.
  if (ofType.length === 0 && type === 'jacket') ofType = closet.filter(fills);

  const exact = ofType.filter(item => item.styles.includes(style));
  // "Fresh" = not a top/bottom you wore in the last few days
  const isFresh = (item) => !(STRICT_NO_REPEAT_TYPES.includes(type) && worn[item.id]);

  // Best to worst:
  if (exact.some(isFresh))  return { items: exact.filter(isFresh), exact: true };   // your style, fresh
  if (ofType.some(isFresh)) return { items: ofType.filter(isFresh), exact: false }; // other style, fresh
  // Everything that fits was worn recently. Rewearing beats having no outfit;
  // Rule 8 flags it so you know why.
  if (exact.length) return { items: exact, exact: true };
  return { items: ofType, exact: false };
}

// ---------------------------------------------------------
// 3. Every possible outfit for one style
// ---------------------------------------------------------
function allOutfits(closet, ctx) {
  const { style, occasion, weather } = ctx;
  const { required, optional } = slotsFor(occasion, style, weather);
  const styleMatters = occasion !== 'gym' && occasion !== 'home';
  const slots = [];
  const loose = [];

  for (const type of required) {
    const found = candidatesFor(closet, type, ctx);
    // No jackets at all? Still dress you; the weather rule will flag it.
    if (found.items.length === 0 && type === 'jacket' && occasion !== 'weather') continue;
    // No shoes in the closet at all (not even in the laundry)? Still pick the
    // clothes; the Today screen reminds you to add your shoes.
    if (found.items.length === 0 && type === 'shoes' && !hasAnyShoes()) continue;
    if (found.items.length === 0) {
      return { problem: { ok: false, style, occasion, missing: { type, style, occasion } } };
    }
    if (!found.exact && styleMatters) loose.push(type);
    slots.push({ type, options: found.items });
  }
  for (const type of optional) {
    const found = candidatesFor(closet, type, ctx);
    if (found.exact) slots.push({ type, options: [null, ...found.items] }); // null = skip it
  }

  // Multiply out every combination ("cartesian product").
  // A huge closet could make millions, so past 40,000 we take a random sample.
  const total = slots.reduce((n, s) => n * s.options.length, 1);
  let combos = [];
  if (total <= 40000) {
    combos = [{}];
    for (const slot of slots) {
      const next = [];
      for (const combo of combos) {
        for (const item of slot.options) {
          const copy = { ...combo };
          if (item) copy[slot.type] = item;
          next.push(copy);
        }
      }
      combos = next;
    }
  } else {
    for (let i = 0; i < 5000; i++) {
      const combo = {};
      for (const slot of slots) {
        const item = pickRandom(slot.options);
        if (item) combo[slot.type] = item;
      }
      combos.push(combo);
    }
  }
  combos = combos.filter(layersMakeSense);
  if (combos.length === 0) {
    return { problem: { ok: false, style, occasion, missing: { type: 'jacket', style, occasion } } };
  }
  return { combos, loose };
}

// =========================================================
// 4. THE STYLIST RULES
// Gives an outfit points for things a stylist likes and takes
// points away for mistakes. Returns:
//   score:  a number, higher = better
//   checks: little pass/fail badges to show you ("3 colors ✓")
//   reason: one or two short sentences explaining the outfit
// =========================================================
function scoreOutfit(pieces, ctx) {
  const { style, occasion, weather = null, worn = {} } = ctx;
  const { top, bottom, shoes, jacket, hat, accessory } = pieces;
  let score = 0;
  const checks = [];
  const highlights = []; // nice things to mention in the reason: { text, points }

  // ---------- Rule 1: COLOR ----------
  // Accessories (a silver watch) don't count as a color.
  const colorItems = [hat, jacket, top, bottom, shoes].filter(Boolean);
  const colorIds = [...new Set(colorItems.map(i => i.color))];
  const colors = colorIds.map(id => findById(COLORS, id));
  const bold = colors.filter(c => c.kind === 'bold');
  const muted = colors.filter(c => c.kind === 'muted');
  const neutrals = colors.filter(c => c.kind === 'neutral');

  // "Neutrals go with anything": a 4th color is only forgiven if EVERY
  // color is neutral (like black puffer + white tee + jeans + brown boots).
  const allNeutral = bold.length === 0 && muted.length === 0;
  const fourNeutrals = colors.length === 4 && allNeutral;

  if (colors.length <= 2) score += 3;
  else if (colors.length === 3) score += 2;
  else if (fourNeutrals) score -= 3;                 // allowed, but not ideal
  else score -= 15 * (colors.length - 3);           // over the 3-color max

  if (bold.length >= 2) score -= 25;                 // two loud colors fight
  else if (bold.length === 1 && muted.length === 0) score += 3; // one clean pop
  if (bold.length && muted.length) score -= 4;       // accent competing with accent
  if (muted.length >= 2) score -= 3;
  if (muted.length === 1 && bold.length === 0) score += 2;
  if (allNeutral) score += 2;                        // all-neutral is always safe

  const colorsOk = (colors.length <= 3 || fourNeutrals) && bold.length <= 1;
  checks.push({
    ok: !colorsOk ? false : fourNeutrals ? 'warn' : true,
    label: bold.length >= 2 ? `${bold.length} bold colors`
         : fourNeutrals ? '4 neutrals'
         : `${colors.length} color${colors.length === 1 ? '' : 's'}${bold.length ? ', 1 bold' : ''}`,
  });

  // The color part of the reason
  const lower = (c) => c.label.toLowerCase();
  let colorReason;
  if (!colorsOk) colorReason = 'More colors than ideal: your closet had no calmer combo for this.';
  else if (fourNeutrals) colorReason = 'Four neutrals, so it still all goes together.';
  else if (bold.length === 1) colorReason = `Neutral base with one pop of ${lower(bold[0])}.`;
  else if (muted.length === 1) {
    const word = lower(muted[0]);
    colorReason = `Neutral base with ${/^[aeiou]/.test(word) ? 'an' : 'a'} ${word} accent.`;
  }
  else if (muted.length >= 2) colorReason = `Soft ${lower(muted[0])} and ${lower(muted[1])} tones.`;
  else if (neutrals.length === 1) colorReason = `Head-to-toe ${lower(neutrals[0])}, clean and simple.`;
  else if (neutrals.length === 2) colorReason = `Just ${lower(neutrals[0])} and ${lower(neutrals[1])}: a clean two-tone look.`;
  else colorReason = 'All neutrals, so everything goes together.';

  // Matching top and bottom in the same bright/muted color looks like a uniform
  if (top.color === bottom.color && findById(COLORS, top.color).kind !== 'neutral' &&
      occasion !== 'home' && occasion !== 'gym') {
    score -= 3;
  }

  // ---------- Rule 2: FIT BALANCE ----------
  // Baggy top → straighter bottom, and the other way around.
  // Baggy on baggy only works for streetwear (or lounging).
  const comfy = occasion === 'home' || occasion === 'gym';
  if (top.fit === 'baggy' && bottom.fit === 'baggy') {
    if (style === 'street' || comfy) {
      score += 1;
      checks.push({ ok: true, label: comfy ? 'Comfy fit' : 'Oversized street fit' });
      if (!comfy) highlights.push({ text: 'Oversized on oversized for a true streetwear shape.', points: 2 });
    } else {
      score -= 10;
      checks.push({ ok: false, label: 'Baggy on baggy' });
    }
  } else if (top.fit === 'baggy') {
    score += 3;
    checks.push({ ok: true, label: 'Balanced fit' });
    highlights.push({ text: `A relaxed ${noun(top)} over ${bottom.fit} ${noun(bottom)} keeps the shape balanced.`, points: 3 });
  } else if (bottom.fit === 'baggy') {
    score += 3;
    checks.push({ ok: true, label: 'Balanced fit' });
    highlights.push({ text: `A ${top.fit === 'slim' ? 'fitted' : 'clean'} ${noun(top)} balances the baggy ${noun(bottom)}.`, points: 3 });
  } else {
    score += 1;
    checks.push({ ok: true, label: 'Clean fit' });
  }
  // A slim jacket can't go over a baggy top
  if (jacket && jacket.fit === 'slim' && top.fit === 'baggy') score -= 4;

  // ---------- Rule 3: MATCH THE VIBE ----------
  // Don't mix dressy and sporty, unless it's a planned streetwear look.
  const coreItems = [top, bottom, shoes].filter(Boolean);
  const levels = coreItems.map(formality);
  const spread = Math.max(...levels) - Math.min(...levels);
  const allowed = style === 'street' || comfy ? 2.5 : 1.5;
  let vibeOk = spread <= allowed;
  if (!vibeOk) score -= (spread - allowed) * 8;
  else if (spread <= 1) score += 2;
  // A coat a bit dressier than the outfit is a classic move (wool coat over
  // tee + jeans). Only a big gap clashes, like a wool coat over gym clothes.
  if (jacket) {
    const coreLevel = levels.reduce((a, b) => a + b, 0) / levels.length;
    const jacketGap = Math.abs(formality(jacket) - coreLevel);
    if (jacketGap > 2) { score -= (jacketGap - 2) * 8; vibeOk = false; }
  }
  checks.push({ ok: vibeOk, label: vibeOk ? 'Vibe matches' : 'Mixed vibe' });

  // ...and the whole outfit should be about as dressy as the occasion
  const clothes = [jacket, top, bottom].filter(Boolean);
  const outfitLevel = clothes.reduce((sum, i) => sum + formality(i), 0) / clothes.length;
  score -= Math.abs(outfitLevel - OCCASION_FORMALITY[occasion]) * 2;

  // ---------- Rule 4: SHOES FINISH THE OUTFIT ----------
  if (shoes) {
    const gap = Math.abs(formality(shoes) - outfitLevel);
    if (gap <= 0.75) {
      score += 3;
      checks.push({ ok: true, label: 'Shoes match' });
      if (formality(shoes) >= 4) {
        highlights.push({ text: `The ${noun(shoes)} finish it on a dressy note.`, points: 2.5 });
      } else {
        highlights.push({ text: `The ${noun(shoes)} match how dressy the rest is.`, points: 1 });
      }
    } else if (gap <= 1.5) {
      checks.push({ ok: true, label: 'Shoes OK' });
    } else {
      score -= 6;
      checks.push({ ok: false, label: 'Shoes off' });
    }
    if (occasion === 'dressy' && formality(shoes) >= 4) score += 2;
  }

  // ---------- Rule 5: LAYERING ----------
  if (jacket) {
    const jacketColor = findById(COLORS, jacket.color);
    const bottomColor = findById(COLORS, bottom.color);
    // Closed, you see jacket + pants. Two non-neutrals there clash.
    const closedOk = jacketColor.kind === 'neutral' || bottomColor.kind === 'neutral';
    const layerOk = closedOk && !(jacket.fit === 'slim' && top.fit === 'baggy');
    if (!closedOk) score -= 3;
    if (jacketColor.kind === 'neutral') score += 1;
    if (jacket.material && jacket.material !== top.material) score += 1;
    if (canLayer(jacket)) {
      // A pullover can't be worn open, so "open or closed" doesn't apply
      checks.push({ ok: closedOk, label: closedOk ? 'Layered over a tee' : 'Layer clashes' });
    } else {
      checks.push({ ok: layerOk, label: layerOk ? 'Works open or closed' : 'Layer clashes' });
      if (layerOk) highlights.push({ text: `The ${noun(jacket)} works open or closed.`, points: 1.5 });
    }
  }

  // ---------- Rule 6: TEXTURE ----------
  const materials = [...new Set(clothes.map(i => i.material).filter(Boolean))];
  const known = clothes.filter(i => i.material).length;
  if (known >= 2) {
    if (materials.length >= 2) {
      score += 2;
      // Find the nicest pair to talk about
      let pairText = null;
      for (let a = 0; a < materials.length && !pairText; a++) {
        for (let b = a + 1; b < materials.length && !pairText; b++) {
          const key = [materials[a], materials[b]].sort().join('+');
          if (TEXTURE_PAIRS[key]) pairText = TEXTURE_PAIRS[key];
        }
      }
      if (pairText) { score += 2; highlights.push({ text: pairText, points: 2.6 }); }
      checks.push({ ok: true, label: 'Texture mix' });
    } else {
      score -= 2;
      checks.push({ ok: 'warn', label: 'Same texture' });
    }
    // Denim on denim is risky
    const denimCount = clothes.filter(i => i.material === 'denim').length;
    if (denimCount >= 2) score -= 4;
  }

  // ---------- Rule 7: DRESS FOR THE WEATHER ----------
  if (weather) {
    const w = weather;
    const band = w.band;
    let problem = null; // what's wrong, if anything

    if (band === 'cold' || band === 'cool') {
      if (!jacket) {
        if (occasion !== 'home' && occasion !== 'gym') { score -= 8; problem = 'Needs a jacket'; }
      } else if (band === 'cold') {
        // A thin layer (like an overshirt) over a hoodie or sweatshirt is as
        // warm as a medium jacket: two layers trap heat.
        const doubled = jacket.warmth === 'light' && top.warmth !== 'light';
        const warmth = doubled ? 'medium' : jacket.warmth;
        score += { warm: 4, medium: 1, light: -5 }[warmth];
        if (warmth === 'light') problem = 'Jacket too light';
        else if (doubled) highlights.push({ text: `The ${noun(jacket)} over the ${noun(top)} makes two warm layers for ${w.feelsLow}°.`, points: 3.5 });
        else highlights.push({ text: `The ${noun(jacket)} handles the ${w.feelsLow}° cold.`, points: 3.5 });
      } else {
        const doubled = jacket.warmth === 'light' && top.warmth !== 'light';
        score += { warm: -1, medium: 3, light: doubled ? 3 : 1 }[jacket.warmth];  // a puffer is overkill at 50°
        highlights.push({ text: `The ${noun(jacket)} is just right for a ${w.feelsLow}° morning.`, points: 2.8 });
      }
      if (band === 'cold' && top.warmth !== 'light') score += 1;   // a warmer base layer
      if (band === 'cold' && hat && hat.warmth === 'warm') score += 2;
      // Shorts in the cold: a jacket can't fix bare legs
      if (band === 'cold' && bottom.warmth === 'light' && occasion !== 'home') {
        score -= 6;
        problem = problem || 'Legs too cold';
      }
    }

    if (band === 'mild' && jacket) {
      score += jacket.warmth === 'warm' ? -4 : 1;
      if (jacket.warmth !== 'warm') {
        highlights.push({ text: `Easy to take the ${noun(jacket)} off when it warms up.`, points: 1.2 });
      }
    }
    if (band === 'mild' && top.warmth === 'warm' && w.feelsHigh >= 68) score -= 2;

    if (band === 'warm' || band === 'hot') {
      const heavy = [top, bottom].filter(i => i.warmth === 'warm').length;
      const medium = [top, bottom].filter(i => i.warmth === 'medium').length;
      score -= heavy * (band === 'hot' ? 12 : 8);
      if (band === 'hot') score -= medium * 2;
      if (hat && hat.warmth === 'warm') { score -= 6; problem = 'Too warm'; }
      if (heavy) problem = 'Too warm';
      // Insulated boots in the heat (fine if it's pouring, though)
      if (shoes && shoes.warmth === 'warm' && !w.wet) score -= band === 'hot' ? 6 : 4;
      if (top.warmth === 'light') {
        score += 2;
        highlights.push({ text: `A light ${noun(top)} for a ${w.feelsHigh}° day.`, points: band === 'hot' ? 2.8 : 1.5 });
      }
    }

    if (w.wet) {
      if (shoes && shoes.occasions.includes('weather')) {
        score += 4;
        highlights.push({ text: `The ${noun(shoes)} are ready for the ${w.snowy ? 'snow' : 'rain'}.`, points: 3.6 });
      } else if (shoes && ['suede', 'canvas', 'mesh'].includes(shoes.material) && occasion !== 'gym') {
        score -= 5;
        problem = problem || 'Shoes not rain-ready';
      }
      if (jacket && jacket.material === 'nylon') score += 2;  // nylon sheds water
    }

    const temp = band === 'warm' || band === 'hot' ? w.feelsHigh : w.feelsLow;
    checks.push({
      ok: !problem,
      label: problem || `Ready for ${temp}°${w.snowy ? ' + snow' : w.wet ? ' + rain' : ''}`,
    });
  }

  // ---------- Rule 8: NO REPEATS ----------
  // Tops and bottoms you wore in the last few days: big penalty (it only
  // happens when there's truly nothing else). Other pieces: a small nudge
  // toward variety.
  for (const item of [top, bottom]) {
    if (worn[item.id]) {
      score -= 10;
      const name = noun(item).charAt(0).toUpperCase() + noun(item).slice(1);
      checks.push({ ok: false, label: `${name} worn ${agoText(worn[item.id])}` });
    }
  }
  for (const item of [jacket, shoes, hat]) {
    if (item && worn[item.id]) score -= 1.5;
  }

  // ---------- Finishing pieces ----------
  if (hat) {
    if ((occasion === 'weather' || (weather && weather.band === 'cold')) && hat.warmth === 'warm') score += 3;
    else if (style === 'street') score += 1.5;
  }
  if (accessory) score += 1.5;

  // ---------- Rule 9: YOUR TASTE (learned from favorites) ----------
  if (ctx.taste) {
    const liked = tasteBonus(pieces, style, ctx.taste);
    score += liked.points;
    if (liked.points >= 2) checks.push({ ok: true, label: '♥ Your taste' });
    if (liked.note) highlights.push({ text: liked.note, points: 2.4 });
  }

  // ---------- The reason ----------
  highlights.sort((a, b) => b.points - a.points);
  const reason = colorReason + (highlights.length ? ' ' + highlights[0].text : '');

  return { score: Math.round(score * 10) / 10, checks, reason };
}

// ---------------------------------------------------------
// 5. Rank every possible outfit, best first.
//   style:    'smart' | 'street' | 'clean' | 'auto'
//   occasion: 'school' | 'friends' | ...
//   weather:  today's weather summary (or null)
//   worn:     items worn recently, from history.js recentlyWorn()
//   taste:    patterns from your favorites, from taste.js buildTaste()
// Returns { options: [...best first], problem: null } or
//         { options: [], problem: {...what's missing} }
// pickOutfit() uses this, and so does shopping.js to test
// "how much better would my outfits get if I bought X?"
// ---------------------------------------------------------
function rankOutfits(closet, { style, occasion, weather = null, worn = {}, taste = null }) {
  const styles = style === 'auto' ? OCCASION_STYLE_PREFS[occasion] : [style];
  // Clothes in the laundry don't exist as far as the stylist is concerned
  const available = closet.filter(item => !item.inLaundry);
  const options = [];
  let firstProblem = null;

  styles.forEach((s, prefIndex) => {
    const ctx = { style: s, occasion, weather, worn, taste };
    const result = allOutfits(available, ctx);
    if (result.problem) { firstProblem = firstProblem || result.problem; return; }
    for (const pieces of result.combos) {
      const { score, checks } = scoreOutfit(pieces, ctx);
      options.push({
        ok: true, style: s, occasion, pieces, loose: result.loose,
        brokenRules: checks.filter(c => c.ok === false).length,
        // final rank: stylist score, minus a bit for closest-match pieces
        // and for being a less natural style for this occasion
        total: score - result.loose.length * 6 - prefIndex * 2,
      });
    }
  });

  if (options.length === 0) {
    // Is the missing piece actually just in the laundry? Then say so.
    const m = firstProblem.missing;
    const inWash = closet.filter(item => item.inLaundry && item.type === m.type &&
      fitsOccasion(item, m.occasion, weather));
    if (inWash.length) m.laundryIds = inWash.map(item => item.id);
    return { options: [], problem: firstProblem };
  }

  // Outfits that follow every rule come first, then by score
  options.sort((a, b) => (a.brokenRules - b.brokenRules) || (b.total - a.total));
  return { options, problem: null };
}

// ---------------------------------------------------------
// 6. The main function the Today screen calls: one outfit.
//   Same choices as rankOutfits(), plus
//   avoid: top+bottom keys you've already seen today ("Pick again")
// ---------------------------------------------------------
function pickOutfit(closet, choices) {
  const { options: ranked, problem } = rankOutfits(closet, choices);
  if (problem) return problem;
  let options = ranked;

  // Skip outfits you've already seen today, if there's anything else
  const avoid = choices.avoid || [];
  const fresh = options.filter(o => !avoid.includes(coreKey(o.pieces)));
  if (fresh.length) options = fresh;

  // Never show an outfit that breaks a rule if one that breaks none exists
  const clean = options.filter(o => o.brokenRules === 0);
  if (clean.length) options = clean;

  // Keep only the best version of each top + bottom + jacket combo (already
  // best first). Shoes and extras are then just the best match for those.
  const bestPerCore = [];
  const seen = new Set();
  for (const o of options) {
    const key = coreKey(o.pieces) + '|' + (o.pieces.jacket ? o.pieces.jacket.id : '');
    if (!seen.has(key)) { seen.add(key); bestPerCore.push(o); }
  }

  // Every outfit close to the best score is a GOOD outfit.
  const best = bestPerCore[0].total;
  const good = bestPerCore.filter(o => o.total >= best - GOOD_ENOUGH);

  // Pick one piece at a time, FAIRLY: first the jacket (you own the fewest,
  // and they're the pickiest about what they go with), then the pants, then
  // the top. Each time, every item that still makes a good outfit gets an
  // equal chance. (Picking from just the top 5 outfits kept landing on the
  // same 2–3 pants and the same jacket, because the best few outfits
  // usually share them.)
  // "Pick again": prefer pants you haven't been shown yet today
  const seenBottoms = avoid.map(key => key.split('|')[1]);
  const newPants = good.filter(o => !seenBottoms.includes(o.pieces.bottom.id));
  let pool = newPants.length ? newPants : good;
  for (const type of ['jacket', 'bottom', 'top']) {
    const idOf = o => (o.pieces[type] ? o.pieces[type].id : 'none');
    const ids = [...new Set(pool.map(idOf))];
    const chosen = pickRandom(ids);
    pool = pool.filter(o => idOf(o) === chosen);
  }
  // Whatever is left differs only in shoes and extras: take one of the best
  return pickRandom(pool.slice(0, 3));
}

// How many points below the best outfit still counts as "good"
const GOOD_ENOUGH = 4;
