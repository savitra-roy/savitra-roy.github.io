(() => {
  const storageKey = 'savitra-roy-theme';
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  const root = document.documentElement;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  let toggle;
  let preference = readPreference();

  function readPreference() {
    try {
      const saved = window.localStorage.getItem(storageKey);
      return saved === 'light' || saved === 'dark' ? saved : null;
    } catch {
      return null;
    }
  }

  function applyTheme() {
    const theme = preference ?? (systemTheme.matches ? 'dark' : 'light');
    root.dataset.theme = theme;
    themeColor.content = theme === 'dark' ? '#121b17' : '#f6f7f1';

    if (toggle) {
      const nextTheme = theme === 'dark' ? 'Light' : 'Dark';
      toggle.textContent = nextTheme;
      toggle.setAttribute('aria-label', `Switch to ${nextTheme.toLowerCase()} mode`);
    }
  }

  applyTheme();
  systemTheme.addEventListener('change', applyTheme);
  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) {
      preference = readPreference();
      applyTheme();
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    toggle = document.querySelector('[data-theme-toggle]');
    applyTheme();
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try {
        window.localStorage.setItem(storageKey, preference);
      } catch {
        // The toggle still works for this page when storage is unavailable.
      }
      applyTheme();
    });
  });
})();
