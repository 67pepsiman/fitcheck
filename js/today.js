// =========================================================
// today.js — the Today screen.
//   1. Lets you pick a style and an occasion
//   2. Asks stylist.js for an outfit and draws it
//   3. "Pick again" asks for a different one
//   4. Remembers today's outfit, so it's still there when you
//      reopen the app (it only changes when you ask, or tomorrow)
// =========================================================

let todayStyle = 'auto';
let todayOccasion = 'school';
let todayOutfit = null;   // what's on screen. Pieces are saved as ids.

const STYLE_CHOICES = [{ id: 'auto', label: '✦ Auto' }, ...STYLES];

// A smart starting occasion for the day of the week
function defaultOccasion() {
  const day = new Date().getDay(); // 0 = Sunday ... 6 = Saturday
  if (day === 0) return 'dressy';   // Sunday: church
  if (day === 6) return 'friends';  // Saturday: hanging out
  return 'school';                  // weekdays
}

// ---------------------------------------------------------
// Start-up: called once by app.js
// ---------------------------------------------------------
function initToday() {
  todayStyle = loadPrefs().style || 'auto';

  // Same day as the saved outfit? Keep it. New day? Start fresh.
  const saved = loadTodayOutfit();
  if (saved && saved.date === todayKey()) {
    todayOutfit = saved;
    todayOccasion = saved.occasion;
  } else {
    todayOutfit = null;
    todayOccasion = defaultOccasion();
  }

  renderTodayChips();
  $('#pick-again-btn').addEventListener('click', () => pickNewOutfit(true));
  $('#wore-it-btn').addEventListener('click', onWoreIt);
  $('#weather-strip').addEventListener('click', () => refreshWeather(true));

  // One click listener for every button inside the outfit card
  $('#outfit-card').addEventListener('click', onOutfitCardClick);
}

// ---------------------------------------------------------
// "Wore it", laundry and undo
// ---------------------------------------------------------
let washPanelOpen = false;  // the "Anything going in the wash?" panel

function onWoreIt() {
  const ids = Object.values(todayOutfit.pieces);
  todayOutfit.wearId = logWear(ids, todayOutfit.occasion); // write it in the diary
  saveTodayOutfit(todayOutfit);
  washPanelOpen = true;
  drawOutfit(false);
  renderCloset();   // so the closet cards say "Worn today"
  showToast('Saved to your diary');
}

function onOutfitCardClick(e) {
  const target = e.target.closest('[data-action], [data-wash]');
  if (!target) return;

  // Tapping an item in the wash panel puts it in (or takes it out of) the laundry
  if (target.dataset.wash) {
    const id = target.dataset.wash;
    const item = closet.find(x => x.id === id);
    setLaundry([id], !item.inLaundry);
    target.classList.toggle('on', !item.inLaundry);
    return;
  }

  const action = target.dataset.action;
  if (action === 'fav') {
    const nowFav = toggleFavorite(todayOutfit);
    showToast(nowFav ? 'Saved. Fitcheck will learn from this ♥' : 'Removed from saved');
    drawOutfit(false);
  }
  if (action === 'wash-done') {
    washPanelOpen = false;
    drawOutfit(false);
  }
  if (action === 'undo-wear') {
    undoWear(todayOutfit.wearId);
    todayOutfit.wearId = null;
    saveTodayOutfit(todayOutfit);
    washPanelOpen = false;
    drawOutfit(false);
    renderCloset();
    showToast('Removed from your diary');
  }
  if (action === 'add-missing') {
    const m = todayOutfit.missing;
    showView('closet');
    openItemSheet(null);
    setSelected('chips-type', m.type);
    setSelected('chips-style', m.style);
    setSelected('chips-occasion', m.occasion);
    updateFitVisibility();
  }
  if (action === 'clean-missing') {
    setLaundry(todayOutfit.missing.laundryIds, false);
    showToast('Back in the closet');
    pickNewOutfit(false);
  }
}

// Show the right buttons under the outfit
function updateOutfitButtons() {
  const o = todayOutfit;
  const show = !!(o && o.ok && !o.wearId) && weatherStatus !== 'loading';
  $('#wore-it-btn').hidden = !show;
  $('#pick-again-btn').hidden = !show;
}

// Get the weather, then redraw. force = skip the saved copy and ask online.
async function refreshWeather(force) {
  const promise = loadWeather(force);
  renderToday();          // shows "Checking the weather..." if it's going online
  await promise;
  renderToday();          // now with the weather
}

// Called when you come back to the app (phones keep pages open overnight)
function onAppResume() {
  if (!todayOutfit || todayOutfit.date !== todayKey()) {
    // It's a new day: fresh occasion for the day of the week
    todayOccasion = defaultOccasion();
    todayOutfit = null;
    renderTodayChips();
  }
  refreshWeather(false);  // only goes online if the saved weather is over an hour old
}

function renderTodayChips() {
  $('#today-style').innerHTML = STYLE_CHOICES.map(s =>
    `<button class="chip outline ${s.id === todayStyle ? 'on' : ''}" data-style="${s.id}">${s.label}</button>`
  ).join('');
  $('#today-occasion').innerHTML = OCCASIONS.map(o =>
    `<button class="chip outline ${o.id === todayOccasion ? 'on' : ''}" data-occasion="${o.id}">${o.label}</button>`
  ).join('');

  $('#today-style').onclick = (e) => {
    const btn = e.target.closest('[data-style]');
    if (!btn || btn.dataset.style === todayStyle) return;
    todayStyle = btn.dataset.style;
    savePrefs({ ...loadPrefs(), style: todayStyle }); // remember your style for next time
    renderTodayChips();
    pickNewOutfit(false);
  };
  $('#today-occasion').onclick = (e) => {
    const btn = e.target.closest('[data-occasion]');
    if (!btn || btn.dataset.occasion === todayOccasion) return;
    todayOccasion = btn.dataset.occasion;
    renderTodayChips();
    pickNewOutfit(false);
  };

  // Make sure the selected chips are scrolled into view (e.g. "Dressy" at the end)
  document.querySelectorAll('#today-style .on, #today-occasion .on').forEach(chip =>
    chip.scrollIntoView({ inline: 'nearest', block: 'nearest' })
  );
}

// ---------------------------------------------------------
// Getting an outfit
// ---------------------------------------------------------

// Called every time the Today tab is shown
function renderToday() {
  drawWeather();

  // Still asking the internet? Wait, so we don't pick an outfit for the wrong weather.
  if (weatherStatus === 'loading') {
    updateOutfitButtons();
    $('#shop-card').hidden = true;
    $('#outfit-card').innerHTML = `
      <p class="eyebrow">Today's fit</p>
      <h2 class="outfit-title">Checking the weather…</h2>
      <div class="board board-main cols-2 skeleton"><div class="piece-img"></div><div class="piece-img"></div></div>`;
    return;
  }

  if (isSavedOutfitStillGood()) drawOutfit(false);
  else pickNewOutfit(false);
}

// The saved outfit is reusable only if it's for today, for the same
// choices AND the same kind of weather, and every piece is still in your
// closet (you might have deleted one) and not in the laundry.
// Once you've tapped "Wore it", it stays no matter what: you're wearing it!
function isSavedOutfitStillGood() {
  const o = todayOutfit;
  if (!o || !o.ok || o.date !== todayKey() ||
      o.chosenStyle !== todayStyle || o.occasion !== todayOccasion) return false;
  const items = Object.values(o.pieces).map(id => closet.find(item => item.id === id));
  if (items.some(item => !item)) return false;              // something was deleted
  if (o.wearId) return true;                                // already wearing it
  return o.weatherKey === weatherKey(currentWeather) &&
         !items.some(item => item.inLaundry);
}

// The weather strip at the top of the screen
function drawWeather() {
  const strip = $('#weather-strip');
  if (weatherStatus === 'loading' && !currentWeather) {
    strip.innerHTML = `<span class="wx-icon">…</span><div class="wx-text"><div class="wx-main">${LOCATION.name}</div><div class="wx-advice">Getting today's forecast…</div></div>`;
    return;
  }
  if (!currentWeather) {
    strip.innerHTML = `<span class="wx-icon">⚠️</span><div class="wx-text"><div class="wx-main">No weather right now</div><div class="wx-advice">Picking without it. Tap to try again.</div></div><span class="wx-refresh">↻</span>`;
    return;
  }
  const w = currentWeather;
  strip.innerHTML = `
    <span class="wx-icon">${weatherIcon(w.code)}</span>
    <div class="wx-text">
      <div class="wx-main">${w.low}°–${w.high}° · ${weatherLabel(w.code)}</div>
      <div class="wx-advice">${w.advice}</div>
      <div class="wx-sub">${LOCATION.name}, ${w.windowLabel} · ${w.rainChance}% rain · wind ${w.wind} mph</div>
    </div>
    <span class="wx-refresh">↻</span>`;
}

function pickNewOutfit(isPickAgain) {
  // "Pick again" remembers the last few top+bottom combos you've seen today
  // so it doesn't bounce back and forth between the same two outfits.
  let seen = [];
  if (isPickAgain && todayOutfit && todayOutfit.ok) {
    seen = [...(todayOutfit.seen || []), coreKey(todayOutfit.pieces)].slice(-6);
  }

  const result = pickOutfit(closet, {
    style: todayStyle,
    occasion: todayOccasion,
    avoid: seen,
    weather: currentWeather,
    worn: recentlyWorn(),   // tops/bottoms from the last 3 days are off limits
    taste: buildTaste(closet), // patterns from your favorites
  });

  // Save a light version: item ids instead of full items
  todayOutfit = {
    date: todayKey(),
    chosenStyle: todayStyle,  // what you tapped (can be "auto")
    occasion: todayOccasion,
    ok: result.ok,
    style: result.style,      // the style actually used
    loose: result.loose || [],
    missing: result.missing || null,
    weatherKey: weatherKey(currentWeather), // so we notice if the weather changes
    seen,
    pieces: {},
  };
  if (result.ok) {
    for (const [type, item] of Object.entries(result.pieces)) todayOutfit.pieces[type] = item.id;
  }
  saveTodayOutfit(todayOutfit);
  washPanelOpen = false;
  drawOutfit(isPickAgain);
}

// ---------------------------------------------------------
// Drawing the outfit
// ---------------------------------------------------------
function drawOutfit(animate) {
  const card = $('#outfit-card');
  const o = todayOutfit;
  updateOutfitButtons();

  if (!o.ok) {
    card.innerHTML = renderMissing(o.missing);
    drawShopCard(null);
    return;
  }

  // Turn ids back into full items, in head-to-toe order. We go by SLOT
  // (jacket, top, ...) not by the item's type, because a hoodie can fill
  // the jacket slot while a T-shirt fills the top slot.
  const slots = PIECE_ORDER.filter(slot => o.pieces[slot]);
  const pieces = {};
  slots.forEach(slot => { pieces[slot] = closet.find(item => item.id === o.pieces[slot]); });
  const items = slots.map(slot => pieces[slot]);
  const piece = slot => renderPiece(pieces[slot], slot);

  const main = slots.filter(s => ['jacket', 'top', 'bottom'].includes(s));
  const extras = slots.filter(s => !['jacket', 'top', 'bottom'].includes(s));

  // Ask the stylist WHY this outfit works. We re-check every time we draw,
  // so if you edit an item, the reason updates too.
  const verdict = scoreOutfit(pieces, {
    style: o.style, occasion: o.occasion, weather: currentWeather,
    worn: recentlyWorn(), taste: buildTaste(closet),
  });
  const isFav = !!findFavorite(o.pieces);

  card.innerHTML = `
    <div class="outfit-head">
      <div>
        <p class="eyebrow">${o.wearId ? '✓ Wearing today' : "Today's fit"}</p>
        <h2 class="outfit-title">${findById(STYLES, o.style).label} · ${findById(OCCASIONS, o.occasion).label}</h2>
      </div>
      <div class="head-right">
        ${renderPalette(items)}
        <button class="heart ${isFav ? 'on' : ''}" data-action="fav" aria-label="${isFav ? 'Remove from saved' : 'Save outfit'}">${isFav ? '♥' : '♡'}</button>
      </div>
    </div>
    <p class="outfit-reason">${escapeHtml(verdict.reason)}</p>
    <div class="board board-main cols-${main.length}">${main.map(piece).join('')}</div>
    ${extras.length ? `<div class="board board-extras">${extras.map(piece).join('')}</div>` : ''}
    <div class="checks">${verdict.checks.map(renderCheck).join('')}</div>
    ${o.loose.length ? `<p class="outfit-note">No ${findById(STYLES, o.style).label.toLowerCase()} ${o.loose.join(' or ')} for this, so it used the closest match.</p>` : ''}
    ${!hasAnyShoes() && o.occasion !== 'home' ? `<p class="outfit-note">👟 No shoes in your closet yet, so this outfit skips them. Add your shoes in the Closet tab and they'll be matched too.</p>` : ''}
    ${o.wearId ? renderLogged(items) : ''}
  `;

  // Weak outfit? (closest-match pieces or a broken rule) Then suggest a buy.
  const weak = o.loose.length > 0 || verdict.checks.some(c => c.ok === false);
  drawShopCard(weak ? verdict : null);

  // A small fade so "Pick again" feels like something happened
  if (animate) {
    card.classList.remove('flash');
    void card.offsetWidth; // restart the animation
    card.classList.add('flash');
  }
}

function renderPiece(item, slot) {
  const color = findById(COLORS, item.color);
  const picture = item.photo ? `<img src="${item.photo}" alt="">` : '';
  // A hoodie in the jacket slot is your "Layer"
  const label = slot === 'jacket' && item.type !== 'jacket' ? 'Layer' : findById(TYPES, slot || item.type).label;
  return `
    <div class="piece">
      <div class="piece-img" style="--swatch:${color.hex}">${picture}</div>
      <div class="piece-type">${label}</div>
      <div class="piece-name">${escapeHtml(item.name)}</div>
    </div>`;
}

// ---------------------------------------------------------
// "What's missing": only shows when today's outfit is weak or
// impossible. verdict = the stylist's checks (null if no outfit).
// ---------------------------------------------------------
function drawShopCard(verdict) {
  const box = $('#shop-card');
  const o = todayOutfit;
  if (o.ok && !verdict) { box.hidden = true; return; } // outfit is fine: no nagging
  // Only missing because it's in the wash? The fix is laundry, not shopping.
  if (!o.ok && o.missing.laundryIds && o.missing.laundryIds.length) { box.hidden = true; return; }

  const style = o.ok ? o.style : o.missing.style;
  const tip = suggestPurchase(closet, {
    style, occasion: o.occasion, weather: currentWeather, worn: recentlyWorn(),
  });
  if (!tip) { box.hidden = true; return; }

  const details = `
    <p class="shop-why">${tip.why}</p>
    ${tip.pairsWith.length ? `<p class="shop-pairs">Wear it with your ${tip.pairsWith.join(', ')}.</p>` : ''}
    ${tip.newOutfits > 1 ? `<p class="shop-count">Works in ${tip.newOutfits} outfits for ${findById(OCCASIONS, o.occasion).label.toLowerCase()}</p>` : ''}`;
  box.innerHTML = `
    <p class="eyebrow">What's missing</p>
    <h3 class="shop-title">One piece would fix this</h3>
    ${renderShopItem(tip.product, details)}
    <p class="shop-note">Budget $${BUDGET.min}–${BUDGET.max}. Prices are estimates.</p>`;
  box.hidden = false;
}

// After "Wore it": the wash panel (right after) and an Undo link
function renderLogged(items) {
  const washable = items.filter(i => i.type !== 'accessory');
  const gymHint = todayOutfit.occasion === 'gym' ? ' Gym clothes usually go straight in.' : '';
  const panel = washPanelOpen ? `
    <div class="wash-panel">
      <p class="wash-title">Anything going in the wash?</p>
      <p class="muted wash-hint">Tap to put it in the laundry. The stylist will skip it until it's clean.${gymHint}</p>
      <div class="chips">
        ${washable.map(i => `<button class="chip ${i.inLaundry ? 'on' : ''}" data-wash="${i.id}">🧺 ${escapeHtml(i.name)}</button>`).join('')}
      </div>
      <button class="btn btn-secondary wash-done" data-action="wash-done">Done</button>
    </div>` : '';
  return `
    ${panel}
    <div class="logged-row">
      <span>✓ Saved to your diary. These pieces sit out for ${NO_REPEAT_DAYS} days.</span>
      <button class="link-btn plain" data-action="undo-wear">Undo</button>
    </div>`;
}

// One stylist-rule badge: ✓ passed, ~ so-so, ! broken
function renderCheck(check) {
  const state = check.ok === true ? 'ok' : check.ok === 'warn' ? 'warn' : 'bad';
  const icon = { ok: '✓', warn: '~', bad: '!' }[state];
  return `<span class="check check-${state}"><b>${icon}</b>${check.label}</span>`;
}

// The row of color dots, like a mood board
function renderPalette(items) {
  const ids = [...new Set(items.map(i => i.color))];
  return `<div class="palette" title="${ids.map(id => findById(COLORS, id).label).join(', ')}">
    ${ids.map(id => `<span class="palette-dot" style="background:${findById(COLORS, id).hex}"></span>`).join('')}
  </div>`;
}

// "a top", "an accessory", "a pair of shoes" — English is picky
function aPiece(type) {
  if (type === 'shoes') return 'a pair of shoes';
  if (type === 'accessory') return 'an accessory';
  return 'a ' + findById(TYPES, type).label.toLowerCase();
}

function renderMissing(m) {
  const piece = aPiece(m.type);
  const style = findById(STYLES, m.style).label;
  const occasion = findById(OCCASIONS, m.occasion).label;

  // The piece exists, it's just dirty
  if (m.laundryIds && m.laundryIds.length) {
    const names = m.laundryIds.map(id => closet.find(x => x.id === id).name);
    return `
      <div class="missing">
        <p class="eyebrow">Can't finish this fit</p>
        <h2 class="outfit-title">It's all in the laundry</h2>
        <p class="muted">Every ${m.type === 'shoes' ? 'pair of shoes' : findById(TYPES, m.type).label.toLowerCase()} for "${occasion}" is in the wash: ${names.map(escapeHtml).join(', ')}.</p>
        <button class="btn btn-primary" data-action="clean-missing">It's clean now</button>
      </div>`;
  }

  return `
    <div class="missing">
      <p class="eyebrow">Can't finish this fit</p>
      <h2 class="outfit-title">You need ${piece} for ${occasion.toLowerCase()}</h2>
      <p class="muted">Nothing in your closet is ${piece} tagged for "${occasion}". Add one (a ${style.toLowerCase()} piece works best), or edit something you own and tick "${occasion}".</p>
      <button class="btn btn-primary" data-action="add-missing">Add ${piece}</button>
    </div>`;
}
