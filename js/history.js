// =========================================================
// history.js — your outfit diary.
// Every time you tap "Wore it", one entry is added:
//   { id, date: "2026-12-06", itemIds: [...], occasion: "school" }
// The stylist reads the diary to avoid repeating clothes you
// wore in the last few days.
// =========================================================

// "Don't repeat an item I wore in the last [3] days". Change the number here.
const NO_REPEAT_DAYS = 3;

// Keep about 4 months of diary, so storage never fills up
const HISTORY_KEEP_DAYS = 120;

function loadHistory() {
  return loadJSON(STORAGE_KEYS.history, []);
}

// Add today's outfit to the diary. Returns the new entry's id (for Undo).
function logWear(itemIds, occasion) {
  const entry = { id: makeId(), date: todayKey(), itemIds, occasion };
  const kept = loadHistory().filter(e => daysAgo(e.date) <= HISTORY_KEEP_DAYS);
  saveJSON(STORAGE_KEYS.history, [...kept, entry]);
  return entry.id;
}

function undoWear(entryId) {
  saveJSON(STORAGE_KEYS.history, loadHistory().filter(e => e.id !== entryId));
}

// How many days ago was this date? "2026-12-05" on Dec 6 -> 1
function daysAgo(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const [ty, tm, td] = todayKey().split('-').map(Number);
  // Date.UTC avoids daylight-saving weirdness (some days are 23 or 25 hours)
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(y, m - 1, d)) / 86400000);
}

// Which items were worn in the last N days (not counting today)?
// Returns a lookup like { item_abc: 1, item_xyz: 3 }, meaning "worn 1 day ago".
function recentlyWorn(days = NO_REPEAT_DAYS) {
  const worn = {};
  for (const entry of loadHistory()) {
    const ago = daysAgo(entry.date);
    if (ago < 1 || ago > days) continue;
    for (const id of entry.itemIds) {
      if (!worn[id] || ago < worn[id]) worn[id] = ago;
    }
  }
  return worn;
}

// When did you last wear this item? Returns days ago (0 = today), or null.
function lastWornDaysAgo(itemId) {
  let best = null;
  for (const entry of loadHistory()) {
    if (!entry.itemIds.includes(itemId)) continue;
    const ago = daysAgo(entry.date);
    if (best === null || ago < best) best = ago;
  }
  return best;
}

// "today", "yesterday", "3 days ago"
function agoText(days) {
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
}
