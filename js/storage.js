// =========================================================
// storage.js — the app's memory.
// It saves everything in the browser's "localStorage", a small
// storage box every website gets on your device. That means:
//   + no account or server needed, it works offline
//   - it only lives on THIS phone/browser (clearing browser data erases it)
// Every other file goes through these functions to save or load,
// so if we ever switch to a real database, only this file changes.
// =========================================================

const STORAGE_KEYS = {
  closet: 'fitcheck.closet.v1',  // your clothes
  prefs:  'fitcheck.prefs.v1',   // settings, like your favorite style
  today:  'fitcheck.today.v1',   // today's picked outfit
  weather:'fitcheck.weather.v1', // the last weather we fetched (kept for an hour)
  history:'fitcheck.history.v1', // your "Wore it" diary
  favorites:'fitcheck.favorites.v1', // outfits you hearted
};

// ---- Two general helpers that everything else uses ----

// Read a saved value. If nothing is saved (or it's broken), return the fallback.
function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (err) {
    console.error('Could not read', key, err);
    return fallback;
  }
}

// Save a value. Returns true if it worked, false if storage is full.
function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.error('Could not save', key, err);
    return false;
  }
}

// ---- Closet ----
function loadCloset()       { return loadJSON(STORAGE_KEYS.closet, []); }
function saveCloset(items)  { return saveJSON(STORAGE_KEYS.closet, items); }
// Has a closet EVER been saved on this device? (Even an empty one counts.)
function hasSavedCloset()   { return localStorage.getItem(STORAGE_KEYS.closet) !== null; }

// ---- Preferences ----
function loadPrefs()        { return loadJSON(STORAGE_KEYS.prefs, {}); }
function savePrefs(prefs)   { return saveJSON(STORAGE_KEYS.prefs, prefs); }

// ---- Today's outfit ----
function loadTodayOutfit()        { return loadJSON(STORAGE_KEYS.today, null); }
function saveTodayOutfit(outfit)  { return saveJSON(STORAGE_KEYS.today, outfit); }

// Today's date as "2026-12-06", in YOUR time zone. Saved things are
// tagged with this so the app knows when a new day has started.
function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Make a unique id for a new item, like "item_lq3k9x_4f2a"
function makeId() {
  return 'item_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
}
