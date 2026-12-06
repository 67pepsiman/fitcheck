// =========================================================
// shopping.js — "what's missing?"
// When your closet can't make a good outfit, this suggests ONE
// item to buy ($30–60). It doesn't guess: for every item in the
// catalog below, it pretends you own it, re-runs the stylist,
// and measures how much better your outfits get. The item that
// helps the most wins.
// =========================================================

const BUDGET = { min: 30, max: 60 };

// Wardrobe essentials a stylist would recommend, all usually in budget.
// Prices are rough estimates and change with sales, so check the store.
const SHOP_CATALOG = [
  // ---- Smart casual ----
  { name: 'Light blue oxford shirt', type: 'top', color: 'lightblue', styles: ['smart', 'clean'], fit: 'slim', warmth: 'light', material: 'cotton', occasions: ['school', 'friends', 'dressy', 'date'], price: [30, 50], shops: 'Uniqlo, J.Crew Factory' },
  { name: 'Navy knit sweater', type: 'top', color: 'navy', styles: ['smart', 'clean'], fit: 'regular', warmth: 'warm', material: 'knit', occasions: ['school', 'dressy', 'date'], price: [35, 60], shops: 'Uniqlo, J.Crew Factory' },
  { name: 'Grey dress trousers', type: 'bottom', color: 'grey', styles: ['smart', 'clean'], fit: 'slim', warmth: 'medium', material: 'wool', occasions: ['school', 'dressy', 'date'], price: [40, 60], shops: 'Uniqlo, J.Crew Factory' },
  { name: 'Navy chinos', type: 'bottom', color: 'navy', styles: ['smart', 'clean'], fit: 'slim', warmth: 'medium', material: 'cotton', occasions: ['school', 'friends', 'dressy', 'date'], price: [35, 55], shops: 'Uniqlo, J.Crew Factory, Old Navy' },
  { name: 'Brown suede chukka boots', type: 'shoes', color: 'brown', styles: ['smart', 'clean'], fit: 'regular', warmth: 'medium', material: 'suede', occasions: ['school', 'dressy', 'date'], price: [45, 60], shops: 'Target, DSW' },
  { name: 'Khaki chore jacket', type: 'jacket', color: 'khaki', styles: ['smart', 'clean', 'street'], fit: 'regular', warmth: 'medium', material: 'canvas', occasions: ['school', 'friends', 'date'], price: [40, 60], shops: 'Uniqlo, H&M' },
  // ---- Streetwear ----
  { name: 'Black baggy cargo pants', type: 'bottom', color: 'black', styles: ['street'], fit: 'baggy', warmth: 'medium', material: 'cotton', occasions: ['school', 'friends', 'weather'], price: [35, 55], shops: 'H&M, Uniqlo' },
  { name: 'Heavyweight boxy white tee', type: 'top', color: 'white', styles: ['street', 'clean'], fit: 'baggy', warmth: 'light', material: 'cotton', occasions: ['school', 'friends', 'home', 'date'], price: [30, 40], shops: 'Uniqlo, Carhartt WIP' },
  { name: 'Black zip hoodie', type: 'top', color: 'black', styles: ['street', 'clean'], fit: 'baggy', warmth: 'medium', material: 'fleece', occasions: ['school', 'friends', 'home', 'weather'], price: [35, 55], shops: 'Uniqlo, Champion' },
  { name: 'Black canvas skate shoes', type: 'shoes', color: 'black', styles: ['street', 'clean'], fit: 'regular', warmth: 'light', material: 'canvas', occasions: ['school', 'friends', 'date'], price: [50, 60], shops: 'Vans, Target' },
  { name: 'Black nylon windbreaker', type: 'jacket', color: 'black', styles: ['street', 'clean'], fit: 'regular', warmth: 'light', material: 'nylon', occasions: ['school', 'friends', 'weather', 'gym'], price: [40, 60], shops: 'Uniqlo, H&M' },
  { name: 'Black training shorts', type: 'bottom', color: 'black', styles: ['street', 'clean'], fit: 'regular', warmth: 'light', material: 'nylon', occasions: ['gym', 'home'], price: [30, 40], shops: 'Nike, Target' },
  // ---- Clean / minimal ----
  { name: 'Black straight-leg jeans', type: 'bottom', color: 'black', styles: ['clean', 'street', 'smart'], fit: 'slim', warmth: 'medium', material: 'denim', occasions: ['school', 'friends', 'date'], price: [40, 60], shops: 'Uniqlo, Levi\'s outlet' },
  { name: 'Beige relaxed chinos', type: 'bottom', color: 'beige', styles: ['clean', 'smart'], fit: 'regular', warmth: 'medium', material: 'cotton', occasions: ['school', 'friends', 'dressy', 'date'], price: [35, 50], shops: 'Uniqlo, Gap' },
  { name: 'Grey crewneck sweatshirt', type: 'top', color: 'grey', styles: ['clean', 'street'], fit: 'regular', warmth: 'medium', material: 'fleece', occasions: ['school', 'friends', 'home'], price: [30, 45], shops: 'Uniqlo, Champion' },
  { name: 'Black chelsea boots', type: 'shoes', color: 'black', styles: ['clean', 'smart', 'street'], fit: 'regular', warmth: 'medium', material: 'leather', occasions: ['school', 'dressy', 'date', 'weather'], price: [45, 60], shops: 'Target, H&M' },
  { name: 'Black quilted jacket', type: 'jacket', color: 'black', styles: ['clean', 'smart', 'street'], fit: 'regular', warmth: 'warm', material: 'nylon', occasions: ['school', 'friends', 'dressy', 'date', 'weather'], price: [45, 60], shops: 'Uniqlo, Old Navy' },
  { name: 'Simple steel watch', type: 'accessory', color: 'grey', styles: ['clean', 'smart'], fit: 'regular', warmth: 'light', material: null, occasions: ['school', 'friends', 'dressy', 'date'], price: [30, 55], shops: 'Casio, Timex' },
];

// Do you basically already own this? Same kind of piece, same color, and
// the same material (for clothes, the same fit also counts). Shoes have no
// fit, so black running shoes don't "count" as black chelsea boots.
function alreadyOwned(closet, product) {
  return closet.some(item =>
    item.type === product.type && item.color === product.color &&
    (item.material === product.material ||
     (!TYPES_WITHOUT_FIT.includes(product.type) && item.fit === product.fit)));
}

// How good are your options? One number, higher = better. It counts:
//   - your BEST outfit (a broken rule costs a lot; no outfit is the worst)
//   - your DEPTH: how many different good top+bottom combos you have.
//     A stylist cares about this: with one pair of dressy pants, you
//     run out after one wear (the no-repeat rule!).
function bestValue(ranked) {
  if (ranked.problem) return { value: -100, best: null };
  const best = ranked.options[0];
  const goodCombos = new Set(ranked.options
    .filter(o => o.brokenRules === 0 && o.total >= best.total - 5)
    .map(o => coreKey(o.pieces))).size;
  return { value: best.total - 12 * best.brokenRules + 2 * Math.min(6, goodCombos), best };
}

// ---------------------------------------------------------
// For TODAY: the one item that would most improve this outfit.
// choices = { style (a real style, not 'auto'), occasion, weather, worn }
// Returns null if nothing would make a real difference.
// ---------------------------------------------------------
function suggestPurchase(closet, choices) {
  const before = bestValue(rankOutfits(closet, choices));
  let winner = null;

  for (const product of SHOP_CATALOG) {
    if (!product.styles.includes(choices.style)) continue;
    if (alreadyOwned(closet, product)) continue;

    // Pretend you own it, and re-run the stylist
    const pretend = { ...product, id: 'shop_' + product.name };
    const ranked = rankOutfits([...closet, pretend], choices);
    const after = bestValue(ranked);
    if (!after.best || !Object.values(after.best.pieces).includes(pretend)) continue; // it didn't get used
    let gain = after.value - before.value;
    // Fix the problem you can SEE first: an item that removes a
    // "closest match" piece or a broken rule beats one that just adds options
    if (before.best) {
      const fixesLoose = after.best.loose.length < before.best.loose.length;
      const fixesRule = after.best.brokenRules < before.best.brokenRules;
      if (fixesLoose || fixesRule) gain += 8;
    }

    if (!winner || gain > winner.gain) {
      // How many rule-following outfits would include it?
      const newOutfits = new Set(ranked.options
        .filter(o => o.brokenRules === 0 && Object.values(o.pieces).includes(pretend))
        .map(o => coreKey(o.pieces) + o.pieces.shoes?.id)).size;
      winner = { product, gain, after: after.best, newOutfits };
    }
  }

  if (!winner || winner.gain < 3) return null;  // not worth spending money on
  winner.why = whyBuy(winner, before, choices);
  winner.pairsWith = Object.values(winner.after.pieces)
    .filter(p => p.id !== 'shop_' + winner.product.name && p.type !== 'accessory')
    .slice(0, 3).map(p => p.name.toLowerCase());
  return winner;
}

// A one-sentence reason, based on what was wrong before
function whyBuy(winner, before, choices) {
  const p = winner.product;
  const occasion = findById(OCCASIONS, choices.occasion).label.toLowerCase();
  const style = findById(STYLES, choices.style).label.toLowerCase();
  if (!before.best) return `You don't have ${aPiece(p.type)} that works for ${occasion}. This fills the gap.`;
  const piece = p.type === 'shoes' ? 'shoes' : findById(TYPES, p.type).label.toLowerCase();
  if (before.best.loose.includes(p.type)) return `You have no ${style} ${piece} for ${occasion}, so the app has been borrowing from other styles.`;
  // Forced repeat: the only option of this type was worn recently
  const repeated = before.best.pieces[p.type];
  const worn = choices.worn || {};
  if (repeated && worn[repeated.id]) {
    return `Your only ${style} ${piece} for ${occasion} (${repeated.name.toLowerCase()}) was worn ${agoText(worn[repeated.id])}. A second option means no repeats.`;
  }
  if (before.best.brokenRules > 0) return `Today's best outfit has to break a rule. This would fix it.`;
  return `It gives you more good ${style} options for ${occasion}, so you won't run out.`;
}

// ---------------------------------------------------------
// For the CLOSET CHECK: the best buy for each style, looking at
// every occasion at once (ignores today's weather and diary).
// ---------------------------------------------------------
function closetCheck(closet) {
  const results = [];
  const alreadySuggested = new Set();  // give each style its own pick
  for (const style of STYLES.map(s => s.id)) {
    // How good is each occasion right now?
    const occasions = OCCASIONS.map(o => o.id).filter(o => OCCASION_STYLE_PREFS[o].includes(style));
    const before = {};
    for (const occasion of occasions) before[occasion] = bestValue(rankOutfits(closet, { style, occasion }));

    let winner = null;
    for (const product of SHOP_CATALOG) {
      if (!product.styles.includes(style) || alreadyOwned(closet, product)) continue;
      if (alreadySuggested.has(product.name)) continue;
      const pretend = { ...product, id: 'shop_' + product.name };
      const withIt = [...closet, pretend];
      let gain = 0;
      const helped = [];
      for (const occasion of occasions) {
        const after = bestValue(rankOutfits(withIt, { style, occasion }));
        // Cap each occasion's gain, so one occasion can't dominate
        const g = Math.min(20, after.value - before[occasion].value);
        if (g >= 2) { gain += g; helped.push(occasion); }
      }
      if (!winner || gain > winner.gain) winner = { product, gain, helped };
    }

    // Which occasion is weakest right now? (for the explanation)
    const weakest = occasions.slice().sort((a, b) => before[a].value - before[b].value)[0];
    const suggestion = winner && winner.gain >= 4 ? winner : null;
    if (suggestion) alreadySuggested.add(suggestion.product.name);
    results.push({
      style,
      suggestion,
      weakest,
      missingFor: occasions.filter(o => !before[o].best),
    });
  }
  return results;
}

// ---------------------------------------------------------
// The little product card (used on Today and in the closet check)
// ---------------------------------------------------------
function renderShopItem(product, details = '') {
  const color = findById(COLORS, product.color);
  return `
    <div class="shop-item">
      <div class="shop-swatch" style="--swatch:${color.hex}">
        <span>${findById(TYPES, product.type).label}</span>
      </div>
      <div class="shop-text">
        <div class="shop-name">${product.name}</div>
        <div class="shop-meta">about $${product.price[0]}–${product.price[1]} · ${product.shops}</div>
        ${details}
      </div>
    </div>`;
}
