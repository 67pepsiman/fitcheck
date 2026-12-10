// =========================================================
// closet.js — everything about the Closet screen.
//   1. Draws your clothes as a grid of cards
//   2. Filters the grid (All / Tops / Bottoms / ...)
//   3. Runs the "Add item" / "Edit item" form
//   4. Shrinks photos so they fit in storage
// =========================================================

// ---- State: the data this screen is working with right now ----
let closet = [];            // all your clothing items
let closetFilter = 'all';   // which filter chip is selected
let editingId = null;       // id of the item being edited, or null when adding
let pendingPhoto = null;    // the photo in the form (a small image stored as text)

// Shortcut so we can write $('#id') instead of document.querySelector('#id')
const $ = (selector) => document.querySelector(selector);

// Turn text like <b> into safe text so a weird item name can't break the page
function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, ch => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ));
}

// ---------------------------------------------------------
// Start-up: called once by app.js
// ---------------------------------------------------------
function initCloset() {
  // Very first time the app opens on this device: start with the starter
  // closet (these are your clothes). After that, whatever you save is used,
  // even if you delete everything.
  if (!hasSavedCloset()) {
    closet = SAMPLE_CLOSET.map(item => ({ ...item, id: makeId(), photo: null }));
    saveCloset(closet);
    savePrefs({ ...loadPrefs(), seedVersion: SAMPLE_VERSION });
  } else {
    closet = loadCloset();
    upgradeStarterCloset();
  }
  buildFormChips();
  renderFilterBar();
  renderCloset();

  $('#add-item-btn').addEventListener('click', () => openItemSheet(null));
  $('#sheet-close').addEventListener('click', closeItemSheet);
  $('#sheet-backdrop').addEventListener('click', closeItemSheet);
  $('#item-form').addEventListener('submit', onSaveItem);
  $('#delete-item-btn').addEventListener('click', onDeleteItem);
  $('#photo-input').addEventListener('change', onPhotoChosen);
  $('#photo-remove').addEventListener('click', () => setPhoto(null));

  // Tapping a card opens it for editing. One listener on the whole grid
  // is simpler than one listener per card ("event delegation").
  $('#closet-grid').addEventListener('click', (e) => {
    const card = e.target.closest('.card');
    if (card) openItemSheet(card.dataset.id);
    if (e.target.closest('[data-action="add"]')) openItemSheet(null);
    if (e.target.closest('[data-action="sample"]')) loadSampleCloset();
    if (e.target.closest('[data-action="all-clean"]')) {
      const ids = closet.filter(x => x.inLaundry).map(x => x.id);
      setLaundry(ids, false);
      showToast(`${ids.length} item${ids.length === 1 ? '' : 's'} back in the closet`);
    }
  });
}

// ---------------------------------------------------------
// Drawing the closet
// ---------------------------------------------------------
// Hoodies & sweatshirts live in two places for the stylist: pullovers are
// TOPS (you wear them as your shirt) and zip-ups are JACKETS (you wear them
// open or closed over a tee). This filter shows all of them together.
// It goes by the name, so call new ones "... hoodie" or "... sweatshirt".
function isHoodie(item) {
  return /hoodie|sweatshirt|quarter-zip|crewneck|zip-up/i.test(item.name);
}

function renderFilterBar() {
  const filters = [{ id: 'all', plural: 'All' }];
  for (const t of TYPES) {
    filters.push(t);
    if (t.id === 'jacket') filters.push({ id: 'hoodies', plural: 'Hoodies' });
  }
  // Show a Laundry filter only when something is in the wash
  const inWash = closet.filter(x => x.inLaundry).length;
  if (inWash > 0 || closetFilter === 'laundry') filters.push({ id: 'laundry', plural: `🧺 Laundry (${inWash})` });
  $('#closet-filters').innerHTML = filters.map(f => `
    <button class="chip outline ${f.id === closetFilter ? 'on' : ''}" data-filter="${f.id}">
      ${f.plural}
    </button>`).join('');

  const selected = $('#closet-filters .on');
  if (selected) selected.scrollIntoView({ inline: 'nearest', block: 'nearest' });

  $('#closet-filters').onclick = (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    closetFilter = btn.dataset.filter;
    renderFilterBar();
    renderCloset();
  };
}

function renderCloset() {
  const grid = $('#closet-grid');
  let shown;
  if (closetFilter === 'all') shown = closet;
  else if (closetFilter === 'laundry') shown = closet.filter(item => item.inLaundry);
  else if (closetFilter === 'hoodies') shown = closet.filter(isHoodie);
  // Jackets also lists pullover hoodies, since they can be your outer layer
  else if (closetFilter === 'jacket') shown = closet.filter(item => item.type === 'jacket' || canLayer(item));
  else shown = closet.filter(item => item.type === closetFilter);

  $('#closet-count').textContent = `${closet.length} item${closet.length === 1 ? '' : 's'}`;
  updateTodayStats();
  renderClosetCheck();

  // Nothing in the closet at all: show a friendly empty state
  if (closet.length === 0) {
    grid.innerHTML = `
      <div class="empty">
        <h3>Your closet is empty</h3>
        <p class="muted">Add your clothes one by one, or load your list of ${SAMPLE_CLOSET.length} clothes.</p>
        <button class="btn btn-primary" data-action="add">Add my first item</button>
        <button class="btn btn-secondary" data-action="sample">Add my ${SAMPLE_CLOSET.length} clothes</button>
      </div>`;
    return;
  }

  // Laundry filter
  if (closetFilter === 'laundry') {
    grid.innerHTML = shown.length === 0
      ? `<div class="empty"><h3>Laundry's done</h3><p class="muted">Everything is clean and back in rotation.</p></div>`
      : `<div class="laundry-bar">
           <span>${shown.length} item${shown.length === 1 ? '' : 's'} in the wash</span>
           <button class="chip on" data-action="all-clean">Mark all clean</button>
         </div>` + shown.map(renderCard).join('');
    return;
  }

  // Closet has items, but none match this filter
  if (shown.length === 0) {
    const type = findById(TYPES, closetFilter) || { plural: 'Hoodies' };
    grid.innerHTML = `
      <div class="empty">
        <h3>No ${type.plural.toLowerCase()} yet</h3>
        <button class="btn btn-primary" data-action="add">Add one</button>
      </div>`;
    return;
  }

  grid.innerHTML = shown.map(renderCard).join('');
}

// The HTML for one clothing card
function renderCard(item) {
  const color = findById(COLORS, item.color) || { hex: '#ddd', label: '' };
  const type = findById(TYPES, item.type);
  const picture = item.photo
    ? `<img src="${item.photo}" alt="">`
    : `<span class="card-type">${type.label}</span>`;

  const details = [color.label];
  if (!TYPES_WITHOUT_FIT.includes(item.type)) details.push(findById(FITS, item.fit).label);
  details.push(findById(WARMTH, item.warmth).label);

  const tags = item.styles
    .map(id => `<span class="tag">${findById(STYLES, id).label}</span>`)
    .join('');

  // "Worn yesterday" if you wore it in the last week
  const ago = lastWornDaysAgo(item.id);
  const worn = ago !== null && ago <= 7 ? `<div class="card-worn">Worn ${agoText(ago)}</div>` : '';
  const washBadge = item.inLaundry ? `<span class="wash-badge">🧺 In laundry</span>` : '';

  return `
    <button class="card ${item.inLaundry ? 'in-laundry' : ''}" data-id="${item.id}">
      <div class="card-img" style="--swatch:${color.hex}">${picture}${washBadge}</div>
      <div class="card-body">
        <div class="card-name">${escapeHtml(item.name)}</div>
        <div class="card-meta">
          <span class="dot" style="background:${color.hex}"></span>${details.join(' · ')}
        </div>
        ${worn}
        <div class="card-tags">${tags}</div>
      </div>
    </button>`;
}

// ---------------------------------------------------------
// Chips: the pill buttons used in the form
// ---------------------------------------------------------

// Draw a group of chips into a container.
// multi = true lets you pick several (styles, occasions); false = only one.
function renderChipGroup(container, options, multi) {
  container.dataset.multi = multi;
  container.innerHTML = options.map(o =>
    `<button type="button" class="chip" data-value="${o.id}">${o.label}</button>`
  ).join('');
  container.addEventListener('click', (e) => onChipClick(e, container));
}

// Colors get round swatches instead of text pills
function renderSwatchGroup(container) {
  container.dataset.multi = false;
  container.innerHTML = COLORS.map(c => `
    <button type="button" class="swatch chip-like" data-value="${c.id}" title="${c.label}">
      <span class="swatch-circle" style="background:${c.hex}"></span>${c.label}
    </button>`).join('');
  container.addEventListener('click', (e) => onChipClick(e, container));
}

function onChipClick(e, container) {
  const chip = e.target.closest('[data-value]');
  if (!chip) return;
  if (container.dataset.multi === 'true') {
    chip.classList.toggle('on');
  } else {
    container.querySelectorAll('[data-value]').forEach(c => c.classList.remove('on'));
    chip.classList.add('on');
  }
  // When the type changes, hide "Fit" for shoes/hats/accessories
  if (container.id === 'chips-type') updateFitVisibility();
}

// Read which chips are selected
function getSelected(containerId) {
  return [...document.querySelectorAll(`#${containerId} .on`)].map(c => c.dataset.value);
}
function getSelectedOne(containerId) {
  return getSelected(containerId)[0] || null;
}

// Select chips by value (used when opening an item to edit)
function setSelected(containerId, values) {
  const wanted = Array.isArray(values) ? values : [values];
  document.querySelectorAll(`#${containerId} [data-value]`).forEach(c => {
    c.classList.toggle('on', wanted.includes(c.dataset.value));
  });
}

function buildFormChips() {
  renderChipGroup($('#chips-type'), TYPES, false);
  renderSwatchGroup($('#chips-color'));
  renderChipGroup($('#chips-style'), STYLES, true);
  renderChipGroup($('#chips-fit'), FITS, false);
  renderChipGroup($('#chips-warmth'), WARMTH, false);
  renderChipGroup($('#chips-material'), MATERIALS, false);
  renderChipGroup($('#chips-occasion'), OCCASIONS, true);
}

function updateFitVisibility() {
  const type = getSelectedOne('chips-type');
  $('#field-fit').hidden = TYPES_WITHOUT_FIT.includes(type);
}

// ---------------------------------------------------------
// The add / edit form
// ---------------------------------------------------------
function openItemSheet(id) {
  editingId = id;
  const item = id ? closet.find(x => x.id === id) : null;

  $('#sheet-title').textContent = item ? 'Edit item' : 'Add item';
  $('#delete-item-btn').hidden = !item;
  $('#form-error').hidden = true;
  $('#item-name').value = item ? item.name : '';
  $('#item-laundry').checked = !!(item && item.inLaundry);

  // New items start with sensible defaults; existing items show their values
  setSelected('chips-type',     item ? item.type : (findById(TYPES, closetFilter) ? closetFilter : 'top'));
  setSelected('chips-color',    item ? item.color : []);
  setSelected('chips-style',    item ? item.styles : []);
  setSelected('chips-fit',      item ? item.fit : 'regular');
  setSelected('chips-warmth',   item ? item.warmth : 'medium');
  setSelected('chips-material', item && item.material ? item.material : []);
  setSelected('chips-occasion', item ? item.occasions : []);
  setPhoto(item ? item.photo : null);
  updateFitVisibility();

  $('#item-sheet').classList.add('open');
  $('#item-sheet').setAttribute('aria-hidden', 'false');
  $('#sheet-backdrop').classList.add('open');
  $('#item-form').scrollTop = 0;
}

function closeItemSheet() {
  $('#item-sheet').classList.remove('open');
  $('#item-sheet').setAttribute('aria-hidden', 'true');
  $('#sheet-backdrop').classList.remove('open');
  $('#photo-input').value = '';
}

function onSaveItem(e) {
  e.preventDefault(); // stop the browser from reloading the page

  const type = getSelectedOne('chips-type');
  const color = getSelectedOne('chips-color');
  const styles = getSelected('chips-style');
  const occasions = getSelected('chips-occasion');

  // Check the required fields and show one clear message if something's missing
  const missing = [];
  if (!type) missing.push('a type');
  if (!color) missing.push('a color');
  if (styles.length === 0) missing.push('at least one style');
  if (occasions.length === 0) missing.push('at least one occasion');
  if (missing.length) {
    $('#form-error').textContent = 'Pick ' + missing.join(', ') + '.';
    $('#form-error').hidden = false;
    return;
  }

  // If you leave the name blank, make one like "Navy top"
  const typedName = $('#item-name').value.trim();
  const name = typedName || `${findById(COLORS, color).label} ${findById(TYPES, type).label.toLowerCase()}`;

  const item = {
    id: editingId || makeId(),
    name,
    type,
    color,
    styles,
    fit: TYPES_WITHOUT_FIT.includes(type) ? 'regular' : (getSelectedOne('chips-fit') || 'regular'),
    warmth: getSelectedOne('chips-warmth') || 'medium',
    material: getSelectedOne('chips-material'),
    occasions,
    photo: pendingPhoto,
    inLaundry: $('#item-laundry').checked,
  };

  const before = closet;
  closet = editingId
    ? closet.map(x => (x.id === editingId ? { ...x, ...item } : x))
    : [item, ...closet];

  if (!saveCloset(closet)) {
    closet = before; // undo, since saving failed
    $('#form-error').textContent = 'Storage is full. Try removing some photos.';
    $('#form-error').hidden = false;
    return;
  }

  // If the current filter would hide the item you just saved, switch to "All"
  const hidden = (findById(TYPES, closetFilter) && closetFilter !== type &&
                  !(closetFilter === 'jacket' && canLayer(item))) ||
                 (closetFilter === 'laundry' && !item.inLaundry) ||
                 (closetFilter === 'hoodies' && !isHoodie(item));
  if (hidden) closetFilter = 'all';
  renderFilterBar(); // the Laundry count may have changed

  closeItemSheet();
  renderCloset();
  showToast(editingId ? 'Item updated' : 'Added to closet');
}

function onDeleteItem() {
  const item = closet.find(x => x.id === editingId);
  if (!item || !confirm(`Delete "${item.name}" from your closet?`)) return;
  closet = closet.filter(x => x.id !== editingId);
  saveCloset(closet);
  closeItemSheet();
  renderFilterBar();
  renderCloset();
  showToast('Item deleted');
}

// Put items in (true) or take them out of (false) the laundry.
// Used by the Today screen's "Anything going in the wash?" panel too.
function setLaundry(ids, inLaundry) {
  closet = closet.map(x => (ids.includes(x.id) ? { ...x, inLaundry } : x));
  saveCloset(closet);
  if (closetFilter === 'laundry' && !closet.some(x => x.inLaundry)) closetFilter = 'all';
  renderFilterBar();
  renderCloset();
}

// This phone has an older starter closet → bring it up to date, ONCE:
//   - clothes from the very first sample list are removed
//   - any of your 26 clothes that aren't in the closet are added
// Anything you added yourself (and photos, laundry) stays exactly as it was.
// Because it only runs once per version, deleting a shirt later keeps it deleted.
function upgradeStarterCloset() {
  const prefs = loadPrefs();
  if ((prefs.seedVersion || 1) >= SAMPLE_VERSION) return;   // already up to date

  const CLOTHES = ['top', 'bottom', 'jacket'];
  const isOldSample = item => CLOTHES.includes(item.type) && OLD_SAMPLE_NAMES.includes(item.name);
  const kept = closet.filter(item => !isOldSample(item));
  const keptNames = kept.map(item => item.name);
  const added = SAMPLE_CLOSET
    .filter(item => CLOTHES.includes(item.type) && !keptNames.includes(item.name))
    .map(item => ({ ...item, id: makeId(), photo: null }));

  closet = [...kept, ...added];
  saveCloset(closet);
  saveTodayOutfit(null);           // today's outfit may use clothes that are gone
  savePrefs({ ...prefs, seedVersion: SAMPLE_VERSION });
  if (added.length) setTimeout(() => showToast(`Closet updated: ${added.length} of your clothes added`), 600);
}

function loadSampleCloset() {
  closet = SAMPLE_CLOSET.map(item => ({ ...item, id: makeId(), photo: null }));
  saveCloset(closet);
  renderCloset();
  showToast(`Added your ${closet.length} clothes`);
}

// ---------------------------------------------------------
// Photos
// Phone photos are huge (3–5 MB). localStorage only holds about 5 MB
// total, so we shrink each photo to max 500px and save it as a JPEG.
// ---------------------------------------------------------
function onPhotoChosen(e) {
  const file = e.target.files[0];
  if (!file) return;
  shrinkImage(file, 500, 0.75)
    .then(setPhoto)
    .catch(() => showToast("Couldn't read that photo"));
}

function shrinkImage(file, maxSize, quality) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(img.src);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

function setPhoto(dataUrl) {
  pendingPhoto = dataUrl;
  $('#photo-preview').src = dataUrl || '';
  $('#photo-preview').hidden = !dataUrl;
  $('#photo-placeholder').hidden = !!dataUrl;
  $('#photo-remove').hidden = !dataUrl;
  if (!dataUrl) $('#photo-input').value = '';
}

// ---------------------------------------------------------
// Closet check: "What should I buy next?"
// The math (in shopping.js) takes a moment, so it only runs when
// you tap the button, and the answer is kept until your closet changes.
// ---------------------------------------------------------
let closetCheckResult = null;   // last answer
let closetCheckFor = '';        // which closet that answer was for

function closetSignature() {
  return closet.map(x => x.id + x.type + x.color + x.styles + x.occasions + x.fit).join('|');
}

function renderClosetCheck() {
  const box = $('#closet-check');
  if (closet.length === 0) { box.innerHTML = ''; return; }
  if (closetCheckFor !== closetSignature()) closetCheckResult = null; // closet changed

  if (!closetCheckResult) {
    box.innerHTML = `
      <div class="check-cta">
        <div>
          <div class="check-cta-title">🛍 What should I buy next?</div>
          <div class="muted check-cta-sub">Finds the one piece per style that unlocks the most outfits ($${BUDGET.min}–${BUDGET.max}).</div>
        </div>
        <button class="chip on" id="run-closet-check">Check</button>
      </div>`;
    $('#run-closet-check').onclick = () => {
      $('#run-closet-check').textContent = 'Checking…';
      // Wait one frame so "Checking…" shows before the math starts
      setTimeout(() => {
        closetCheckResult = closetCheck(closet);
        closetCheckFor = closetSignature();
        renderClosetCheck();
      }, 30);
    };
    return;
  }

  box.innerHTML = `
    <div class="check-results">
      <div class="check-head">
        <span class="eyebrow">Closet check</span>
        <button class="link-btn plain" id="hide-closet-check">Hide</button>
      </div>
      ${closetCheckResult.map(renderCheckResult).join('')}
      <p class="shop-note">Prices are estimates. Check the store before you go.</p>
    </div>`;
  $('#hide-closet-check').onclick = () => { closetCheckResult = null; renderClosetCheck(); };
}

function renderCheckResult(r) {
  const style = findById(STYLES, r.style).label;
  if (!r.suggestion) {
    return `<div class="check-style"><p class="check-style-name">${style}</p><p class="muted">Looking solid. Nothing you need right now.</p></div>`;
  }
  const name = o => findById(OCCASIONS, o).label.toLowerCase();
  const list = arr => arr.length > 1 ? arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1] : arr[0];
  const helpedIds = r.suggestion.helped;
  const helped = helpedIds.map(name);
  // Only talk about a gap if THIS item actually fixes it (otherwise it's confusing)
  const fixedGaps = r.missingFor.filter(o => helpedIds.includes(o));
  let gap;
  if (fixedGaps.length) gap = `You can't make a ${style.toLowerCase()} outfit for ${fixedGaps.map(name).join(' or ')} yet. This fixes it.`;
  else if (helpedIds.includes(r.weakest)) gap = `Your weakest ${style.toLowerCase()} look is for ${name(r.weakest)}. This helps the most there.`;
  else gap = `The one piece that adds the most new ${style.toLowerCase()} outfits.`;
  return `
    <div class="check-style">
      <p class="check-style-name">${style}</p>
      ${renderShopItem(r.suggestion.product, `
        <p class="shop-why">${gap}</p>
        <p class="shop-pairs">Upgrades your outfits for ${list(helped)}.</p>`)}
    </div>`;
}

// ---------------------------------------------------------
// Little helpers shared with other screens
// ---------------------------------------------------------
function showToast(message) {
  let toast = $('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 1800);
}

// Fills the "Closet at a glance" box on the Today screen
function updateTodayStats() {
  const count = (type) => closet.filter(x => x.type === type).length;
  const stats = [
    ['Tops', count('top')], ['Bottoms', count('bottom')], ['Shoes', count('shoes')],
    ['Jackets', count('jacket')], ['Hats', count('hat')], ['Extras', count('accessory')],
  ];
  $('#closet-stats').innerHTML = stats.map(([label, n]) =>
    `<div class="stat"><div class="stat-num">${n}</div><div class="stat-label">${label}</div></div>`
  ).join('');
}
