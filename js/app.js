// =========================================================
// app.js — the "starter" and traffic cop.
// Runs when the page opens, starts each screen, and switches
// between screens when you tap the bottom tabs.
// =========================================================

function showView(name) {
  // Hide every screen, then show the one we want
  document.querySelectorAll('.view').forEach(v => { v.hidden = true; });
  document.getElementById('view-' + name).hidden = false;

  // Highlight the matching tab
  document.querySelectorAll('.tab').forEach(t => {
    t.classList.toggle('active', t.dataset.view === name);
  });
  window.scrollTo(0, 0);

  // Your closet may have changed since you last looked, so redraw
  if (name === 'today') renderToday();
  if (name === 'saved') renderSaved();
}

function initApp() {
  // Today's date at the top, e.g. "Sunday, December 6"
  document.getElementById('today-date').textContent =
    new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  // Bottom tabs
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => showView(tab.dataset.view));
  });
  // Any button with data-goto="closet" jumps to that screen
  document.querySelectorAll('[data-goto]').forEach(btn => {
    btn.addEventListener('click', () => showView(btn.dataset.goto));
  });

  initCloset();
  initToday();
  initSaved();

  // Start getting the weather FIRST (instant if we saved it in the last hour),
  // so the first outfit is already picked for the right weather.
  const weatherReady = loadWeather(false);
  showView('today');
  weatherReady.then(renderToday);

  // When you switch back to the app (e.g. next morning), check the day + weather
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      document.getElementById('today-date').textContent =
        new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
      onAppResume();
    }
  });
}

// Wait until the page's HTML is fully loaded, then start
document.addEventListener('DOMContentLoaded', initApp);
