/* Light is the default; only an explicit saved choice enables dark mode. */
(() => {
  'use strict';
  const storageKey = 'aayin-portfolio-theme';
  const root = document.documentElement;
  let theme = 'light';
  try {
    if (localStorage.getItem(storageKey) === 'dark') theme = 'dark';
  } catch {
    // Theme switching still works when browser storage is unavailable.
  }

  function applyTheme(value) {
    theme = value === 'dark' ? 'dark' : 'light';
    root.dataset.theme = theme;
    document.querySelectorAll('.theme-toggle').forEach(button => {
      const label = `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`;
      button.setAttribute('aria-label', 'Dark mode');
      button.setAttribute('aria-pressed', String(theme === 'dark'));
      button.title = label;
      button.querySelector('.theme-toggle-label').textContent = theme === 'dark' ? 'Light' : 'Dark';
    });
  }

  // This script runs in the head, before the stylesheet and first paint.
  applyTheme(theme);

  function connectControls() {
    document.querySelectorAll('.theme-toggle').forEach(button => {
      button.hidden = false;
      button.addEventListener('click', () => {
        applyTheme(theme === 'dark' ? 'light' : 'dark');
        try {
          localStorage.setItem(storageKey, theme);
        } catch {
          // Keep the current page usable in restricted browsing contexts.
        }
      });
    });
    applyTheme(theme);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', connectControls, { once: true });
  } else {
    connectControls();
  }

  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) applyTheme(event.newValue);
  });
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    try { applyTheme(localStorage.getItem(storageKey)); } catch {}
  });
})();
