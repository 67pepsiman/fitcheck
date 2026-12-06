// =========================================================
// taste.js — your favorites, and what they say about your taste.
// When you tap ♡ on an outfit, it's saved here. Then buildTaste()
// looks at ALL your favorites and notices patterns:
//   - top + bottom combos you love
//   - color pairs you keep choosing (navy + khaki...)
//   - items that show up again and again
//   - the style you save most
// The stylist adds a few bonus points for outfits that match those
// patterns. It's a nudge, not a takeover: the style rules still win.
// =========================================================

function loadFavorites() {
  return loadJSON(STORAGE_KEYS.favorites, []);
}

// A favorite is identified by its exact set of pieces
function favoriteKey(pieceIds) {
  return Object.values(pieceIds).sort().join(',');
}

function findFavorite(pieceIds) {
  const key = favoriteKey(pieceIds);
  return loadFavorites().find(f => favoriteKey(f.pieces) === key) || null;
}

// Save or un-save an outfit. Returns true if it's now a favorite.
function toggleFavorite(outfit) {
  const favorites = loadFavorites();
  const existing = findFavorite(outfit.pieces);
  if (existing) {
    saveJSON(STORAGE_KEYS.favorites, favorites.filter(f => f.id !== existing.id));
    return false;
  }
  const fav = {
    id: makeId(),
    date: todayKey(),
    style: outfit.style,
    occasion: outfit.occasion,
    pieces: { ...outfit.pieces },  // { top: id, bottom: id, ... }
  };
  saveJSON(STORAGE_KEYS.favorites, [fav, ...favorites].slice(0, 100));
  return true;
}

function removeFavorite(id) {
  saveJSON(STORAGE_KEYS.favorites, loadFavorites().filter(f => f.id !== id));
}

// ---------------------------------------------------------
// Learning: turn the list of favorites into patterns
// ---------------------------------------------------------
function buildTaste(closet) {
  const taste = { count: 0, pairs: new Set(), items: {}, colorPairs: {}, colors: {}, styles: {} };
  const byId = (id) => closet.find(item => item.id === id);

  for (const fav of loadFavorites()) {
    const top = byId(fav.pieces.top);
    const bottom = byId(fav.pieces.bottom);
    if (!top || !bottom) continue;  // an item was deleted; skip this one
    taste.count++;
    taste.pairs.add(top.id + '|' + bottom.id);
    taste.styles[fav.style] = (taste.styles[fav.style] || 0) + 1;

    const pair = [top.color, bottom.color].sort().join('+');
    taste.colorPairs[pair] = (taste.colorPairs[pair] || 0) + 1;

    for (const id of Object.values(fav.pieces)) {
      const item = byId(id);
      if (!item) continue;
      taste.items[id] = (taste.items[id] || 0) + 1;
      if (item.type !== 'accessory') taste.colors[item.color] = (taste.colors[item.color] || 0) + 1;
    }
  }
  return taste;
}

// How well does an outfit match your taste? Returns bonus points (0 to 6)
// and, if there's a clear reason, a sentence for the outfit's reason.
function tasteBonus(pieces, style, taste) {
  if (!taste || taste.count === 0) return { points: 0, note: null };
  const { top, bottom } = pieces;
  let points = 0;
  let note = null;

  // 1. The exact top + bottom you saved before
  if (taste.pairs.has(top.id + '|' + bottom.id)) {
    points += 3;
    note = 'You saved this combo before.';
  }

  // 2. A color pair you keep choosing
  const pair = [top.color, bottom.color].sort().join('+');
  if (taste.colorPairs[pair]) {
    points += Math.min(2, taste.colorPairs[pair]);
    if (!note) {
      const [a, b] = pair.split('+').map(id => findById(COLORS, id).label.toLowerCase());
      note = a === b ? `You like head-to-toe ${a}.` : `You keep picking ${a} with ${b}.`;
    }
  }

  // 3. Pieces that show up in your favorites (max 2 points)
  let itemPoints = 0;
  for (const item of Object.values(pieces)) itemPoints += 0.5 * (taste.items[item.id] || 0);
  points += Math.min(2, itemPoints);

  // 4. The style you save most often
  points += 2 * ((taste.styles[style] || 0) / taste.count);

  return { points: Math.min(6, points), note };
}

// A human summary for the Saved screen: "You lean Clean / minimal..."
function describeTaste(taste) {
  if (taste.count === 0) return null;
  const top = (counts, n) => Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k);
  const style = findById(STYLES, top(taste.styles, 1)[0]).label;
  const colors = top(taste.colors, 3).map(id => findById(COLORS, id).label.toLowerCase());
  const [pair] = top(taste.colorPairs, 1);
  const pairText = pair ? pair.split('+').map(id => findById(COLORS, id).label.toLowerCase()) : null;
  return { style, colors, pair: pairText };
}
