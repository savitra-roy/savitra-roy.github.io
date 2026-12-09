(() => {
  const storageKey = 'savitra-roy-theme';
  const accentKey = 'savitra-roy-accent';
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  const root = document.documentElement;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  let toggle;
  let accentButtons = [];
  let preference = readPreference();
  let accent = readAccent();

  function readPreference() {
    try {
      const saved = window.localStorage.getItem(storageKey);
      return saved === 'light' || saved === 'dark' ? saved : null;
    } catch {
      return null;
    }
  }

  function readAccent() {
    try {
      const saved = window.localStorage.getItem(accentKey);
      return ['teal', 'violet', 'amber'].includes(saved) ? saved : 'teal';
    } catch {
      return 'teal';
    }
  }

  function applyTheme() {
    const theme = preference ?? (systemTheme.matches ? 'dark' : 'light');
    root.dataset.theme = theme;
    themeColor.content = theme === 'dark' ? '#10161e' : '#f4f7f8';

    if (toggle) {
      const nextTheme = theme === 'dark' ? 'Light' : 'Dark';
      toggle.textContent = nextTheme;
      toggle.setAttribute('aria-label', `Switch to ${nextTheme.toLowerCase()} mode`);
    }
  }

  function applyAccent() {
    root.dataset.accent = accent;
    accentButtons.forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.accentOption === accent));
    });
  }

  applyTheme();
  applyAccent();
  systemTheme.addEventListener('change', applyTheme);
  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) {
      preference = readPreference();
      applyTheme();
    }
    if (event.key === accentKey || event.key === null) {
      accent = readAccent();
      applyAccent();
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    toggle = document.querySelector('[data-theme-toggle]');
    const appearance = document.querySelector('[data-appearance]');
    accentButtons = [...document.querySelectorAll('[data-accent-option]')];
    applyTheme();
    applyAccent();
    toggle.hidden = false;
    if (appearance) appearance.hidden = false;
    toggle.addEventListener('click', () => {
      preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try {
        window.localStorage.setItem(storageKey, preference);
      } catch {
        // The toggle still works for this page when storage is unavailable.
      }
      applyTheme();
    });
    accentButtons.forEach(button => {
      button.addEventListener('click', () => {
        accent = button.dataset.accentOption;
        try {
          window.localStorage.setItem(accentKey, accent);
        } catch {
          // Selection is retained for the current page.
        }
        applyAccent();
      });
    });
  });
})();
