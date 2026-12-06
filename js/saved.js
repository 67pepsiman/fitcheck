// =========================================================
// saved.js — the Saved screen.
//   1. Shows what the app has learned about your taste
//   2. Lists every outfit you hearted
//   3. "Wear today" puts a saved outfit on the Today screen
// =========================================================

function initSaved() {
  $('#saved-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const id = btn.dataset.id;
    if (btn.dataset.action === 'remove-fav') {
      removeFavorite(id);
      renderSaved();
      showToast('Removed from saved');
    }
    if (btn.dataset.action === 'wear-fav') wearFavorite(id);
  });
}

function renderSaved() {
  const favorites = loadFavorites();
  const taste = buildTaste(closet);
  $('#saved-count').textContent = `${favorites.length} saved`;

  // ---- What it has learned ----
  const learned = describeTaste(taste);
  $('#taste-card').innerHTML = learned ? `
      <p class="eyebrow">Your taste so far</p>
      <p class="taste-line">You lean <b>${learned.style}</b>${learned.colors.length ? `, mostly in <b>${learned.colors.join(', ')}</b>` : ''}.</p>
      ${learned.pair ? `<p class="muted">Favorite pairing: ${learned.pair[0] === learned.pair[1] ? `head-to-toe ${learned.pair[0]}` : `${learned.pair[0]} with ${learned.pair[1]}`}.</p>` : ''}
      <p class="muted taste-small">Learned from ${taste.count} saved outfit${taste.count === 1 ? '' : 's'}. Outfits like these get a small boost.</p>`
    : `
      <p class="eyebrow">Teach it your taste</p>
      <p class="taste-line">Tap <b>♡</b> on any outfit you like.</p>
      <p class="muted">The more you save, the better Fitcheck gets at picking what you'd pick.</p>`;

  // ---- The list ----
  if (favorites.length === 0) {
    $('#saved-list').innerHTML = '';
    return;
  }
  $('#saved-list').innerHTML = favorites.map(renderSavedOutfit).join('');
}

function renderSavedOutfit(fav) {
  const items = PIECE_ORDER
    .filter(type => fav.pieces[type])
    .map(type => closet.find(item => item.id === fav.pieces[type]))
    .filter(Boolean);                         // skip deleted items
  const deleted = items.length < Object.keys(fav.pieces).length;
  const dirty = items.filter(i => i.inLaundry);

  let status = '';
  if (deleted) status = 'Something in this outfit was deleted';
  else if (dirty.length) status = `🧺 ${dirty.map(i => i.name).join(', ')} in the laundry`;

  return `
    <article class="saved-card">
      <div class="saved-swatches">
        ${items.map(i => `<div class="saved-swatch" style="--swatch:${findById(COLORS, i.color).hex}">${i.photo ? `<img src="${i.photo}" alt="">` : ''}</div>`).join('')}
      </div>
      <div class="saved-body">
        <p class="eyebrow">${findById(STYLES, fav.style).label} · ${findById(OCCASIONS, fav.occasion).label}</p>
        <p class="saved-names">${items.map(i => escapeHtml(i.name)).join(' + ')}</p>
        ${status ? `<p class="saved-status">${status}</p>` : ''}
        <div class="saved-actions">
          <button class="chip ${status ? '' : 'on'}" data-action="wear-fav" data-id="${fav.id}" ${status ? 'disabled' : ''}>Wear today</button>
          <button class="chip outline" data-action="remove-fav" data-id="${fav.id}">Remove</button>
        </div>
      </div>
    </article>`;
}

// Put a saved outfit on the Today screen (it replaces today's pick)
function wearFavorite(id) {
  const fav = loadFavorites().find(f => f.id === id);
  if (!fav) return;
  if (todayOutfit && todayOutfit.wearId) {
    if (!confirm('You already logged an outfit today. Switch to this one?')) return;
    undoWear(todayOutfit.wearId); // take the old one out of the diary
  }

  todayStyle = fav.style;
  todayOccasion = fav.occasion;
  todayOutfit = {
    date: todayKey(),
    chosenStyle: fav.style,
    occasion: fav.occasion,
    ok: true,
    style: fav.style,
    loose: [],
    missing: null,
    weatherKey: weatherKey(currentWeather),
    seen: [],
    pieces: { ...fav.pieces },
  };
  saveTodayOutfit(todayOutfit);
  renderTodayChips();
  showView('today');
  showToast('Today\'s outfit is set');
}
