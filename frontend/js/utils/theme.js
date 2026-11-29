// Cookie-backed Dark Mode + Roasted Potato Theme Persistence for Alur Baksho V2.
// Syncs desktop Theme Dock and Mobile Profile Sheet controls with 1-year cookies.

const VALID_PALETTES = ['potato', 'crimson', 'golden', 'ocean', 'violet'];
const DARK_COOKIE = 'ab_v2_dark';
const PALETTE_COOKIE = 'ab_v2_palette';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 365 days

function getThemeCookie(name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp('(?:^|; )' + escaped + '=([^;]*)'));
  if (match) return decodeURIComponent(match[1]);
  try {
    return localStorage.getItem(name);
  } catch (_) {
    return null;
  }
}

function setThemeCookie(name, value) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${COOKIE_MAX_AGE}; SameSite=Lax`;
  try {
    localStorage.setItem(name, value);
  } catch (_) {
    // Ignore storage quota errors
  }
}

function syncControls(isDark, palette) {
  document.querySelectorAll('#theme-dark, [data-theme-dark-toggle]').forEach((toggle) => {
    toggle.checked = isDark;
  });
  document.querySelectorAll('input[name="theme-palette"], input[data-theme-palette]').forEach((radio) => {
    const val = radio.dataset.themePalette || radio.value || radio.id.replace(/^(mobile-)?palette-/, '');
    radio.checked = val === palette;
  });
}

function applyAndPersistTheme(isDark, palette) {
  const safePalette = VALID_PALETTES.includes(palette) ? palette : 'potato';
  const darkFlag = isDark ? '1' : '0';

  document.documentElement.dataset.dark = darkFlag;
  document.documentElement.dataset.palette = safePalette;

  setThemeCookie(DARK_COOKIE, darkFlag);
  setThemeCookie(PALETTE_COOKIE, safePalette);
  syncControls(Boolean(isDark), safePalette);
}

function initThemePersistence() {
  const savedDark = getThemeCookie(DARK_COOKIE) === '1';
  const rawPalette = getThemeCookie(PALETTE_COOKIE);
  const savedPalette = VALID_PALETTES.includes(rawPalette) ? rawPalette : 'potato';

  document.documentElement.dataset.dark = savedDark ? '1' : '0';
  document.documentElement.dataset.palette = savedPalette;
  syncControls(savedDark, savedPalette);

  document.querySelectorAll('#theme-dark, [data-theme-dark-toggle]').forEach((toggle) => {
    toggle.addEventListener('change', () => {
      const currentPalette = document.documentElement.dataset.palette || 'potato';
      applyAndPersistTheme(toggle.checked, currentPalette);
    });
  });

  document.querySelectorAll('input[name="theme-palette"], input[data-theme-palette]').forEach((radio) => {
    radio.addEventListener('change', () => {
      if (!radio.checked) return;
      const chosen = radio.dataset.themePalette || radio.value || radio.id.replace(/^(mobile-)?palette-/, '');
      const isDark = document.documentElement.dataset.dark === '1';
      applyAndPersistTheme(isDark, chosen);
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initThemePersistence);
} else {
  initThemePersistence();
}

window.applyAndPersistTheme = applyAndPersistTheme;
