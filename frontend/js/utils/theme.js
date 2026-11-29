// Cookie-backed Dark Mode + 12 Dual-Color Theme Combinations for Alur Baksho V2.
// Syncs desktop Theme Dock, Mobile Profile Sheet, and Settings Studio with 1-year cookies.

const VALID_PALETTES = [
  'potato',
  'matcha',
  'crimson',
  'golden',
  'emerald-gold',
  'terracotta-sage',
  'ocean',
  'violet',
  'chai-caramel',
  'indigo-amber',
  'rose-emerald',
  'cyber-mint'
];

const THEME_CATALOG = [
  {
    id: 'potato',
    name: 'Potato & Crimson',
    tag: 'Default V2',
    desc: 'Roasted golden potato (#DD9220) paired with chili crimson (#C92A2A) on warm parchment.',
    c1: '#c92a2a',
    c2: '#dd9220',
    surfaceLight: '#faf5ee',
    surfaceDark: '#1d1512'
  },
  {
    id: 'matcha',
    name: 'Matcha Sage & Slate',
    tag: 'Classic Green',
    desc: 'The beloved original V1 Alur Baksho green (#82B373) paired with deep slate (#1E2436).',
    c1: '#527a46',
    c2: '#1e2436',
    surfaceLight: '#f5f5f1',
    surfaceDark: '#151a28'
  },
  {
    id: 'crimson',
    name: 'Bhuna Chili & Saffron',
    tag: 'Spicy Duo',
    desc: 'Fiery red chili (#D91E1E) balanced with bright saffron turmeric (#F59F00).',
    c1: '#d91e1e',
    c2: '#f59f00',
    surfaceLight: '#fdf4f2',
    surfaceDark: '#211212'
  },
  {
    id: 'golden',
    name: 'Honey Alu & Cinnamon',
    tag: 'Warm Roast',
    desc: 'Caramelized cinnamon bark (#B86214) with golden honey butter (#EAB308).',
    c1: '#b86214',
    c2: '#eab308',
    surfaceLight: '#fbf6ea',
    surfaceDark: '#1f170e'
  },
  {
    id: 'emerald-gold',
    name: 'Bengal Forest & Gold',
    tag: 'Royal Duo',
    desc: 'Lush emerald canopy (#15803D) accented with harvest marigold (#D97706).',
    c1: '#15803d',
    c2: '#d97706',
    surfaceLight: '#f2f8f4',
    surfaceDark: '#101d16'
  },
  {
    id: 'terracotta-sage',
    name: 'Clay Pot & Herb Olive',
    tag: 'Earthy Duo',
    desc: 'Earthenware terracotta (#C2410C) paired with fresh garden olive (#4D7C0F).',
    c1: '#c2410c',
    c2: '#4d7c0f',
    surfaceLight: '#faf4ee',
    surfaceDark: '#1e1612'
  },
  {
    id: 'ocean',
    name: 'Bay Wave & Coral',
    tag: 'Coastal Duo',
    desc: 'Deep ocean blue (#0369A1) contrasted with warm sunset coral (#F97316).',
    c1: '#0369a1',
    c2: '#f97316',
    surfaceLight: '#f0f7fb',
    surfaceDark: '#101a26'
  },
  {
    id: 'violet',
    name: 'Twilight Plum & Sakura',
    tag: 'Dreamy Duo',
    desc: 'Velvet royal violet (#6D28D9) paired with soft sakura rose (#EC4899).',
    c1: '#6d28d9',
    c2: '#ec4899',
    surfaceLight: '#f7f4fc',
    surfaceDark: '#181226'
  },
  {
    id: 'chai-caramel',
    name: 'Dhaka Chai & Cardamom',
    tag: 'Cozy Duo',
    desc: 'Rich masala chai (#78350F) infused with crisp green cardamom (#059669).',
    c1: '#78350f',
    c2: '#059669',
    surfaceLight: '#f8f4ee',
    surfaceDark: '#1b1510'
  },
  {
    id: 'indigo-amber',
    name: 'Midnight Indigo & Amber',
    tag: 'Contrast Duo',
    desc: 'Starlit indigo (#3730A3) glowing with lantern amber (#F59E0B).',
    c1: '#3730a3',
    c2: '#f59e0b',
    surfaceLight: '#f3f4fb',
    surfaceDark: '#121428'
  },
  {
    id: 'rose-emerald',
    name: 'Hibiscus Rose & Jade',
    tag: 'Botanical Duo',
    desc: 'Vibrant hibiscus berry (#BE185D) paired with cool tropical jade (#0D9488).',
    c1: '#be185d',
    c2: '#0d9488',
    surfaceLight: '#fcf3f7',
    surfaceDark: '#21121a'
  },
  {
    id: 'cyber-mint',
    name: 'Deep Teal & Electric Mint',
    tag: 'Crisp Duo',
    desc: 'Nordic deep teal (#0F766E) highlighted with electric periwinkle (#6366F1).',
    c1: '#0f766e',
    c2: '#6366f1',
    surfaceLight: '#f0f9f8',
    surfaceDark: '#0f1c1e'
  }
];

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

  document.querySelectorAll('[data-mode-card]').forEach((card) => {
    const targetDark = card.dataset.modeCard === 'dark';
    card.classList.toggle('active', targetDark === isDark);
    card.setAttribute('aria-pressed', String(targetDark === isDark));
  });

  document.querySelectorAll('[data-theme-combo-card]').forEach((card) => {
    const active = card.dataset.themeComboCard === palette;
    card.classList.toggle('active', active);
    card.setAttribute('aria-pressed', String(active));
    const badge = card.querySelector('[data-combo-status]');
    if (badge) {
      badge.textContent = active ? '✓ Active' : card.dataset.comboTag || 'Dual Tone';
    }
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

function renderSettingsThemeGrid() {
  const grid = document.getElementById('settings-theme-grid');
  if (!grid) return;

  const currentPalette = document.documentElement.dataset.palette || 'potato';
  grid.innerHTML = THEME_CATALOG.map((t) => {
    const isActive = t.id === currentPalette;
    return `
      <button
        type="button"
        class="theme-combo-card ${isActive ? 'active' : ''}"
        data-theme-combo-card="${t.id}"
        data-combo-tag="${t.tag}"
        aria-pressed="${isActive}"
      >
        <div class="combo-preview" style="--combo-c1:${t.c1};--combo-c2:${t.c2};--combo-bg-light:${t.surfaceLight};--combo-bg-dark:${t.surfaceDark};">
          <div class="combo-preview-split"></div>
          <div class="combo-preview-mock">
            <span class="combo-mock-dot combo-dot-1"></span>
            <span class="combo-mock-dot combo-dot-2"></span>
            <span class="combo-mock-pill"></span>
          </div>
        </div>
        <div class="combo-info">
          <div class="combo-title-row">
            <strong>${t.name}</strong>
            <span class="combo-badge" data-combo-status>${isActive ? '✓ Active' : t.tag}</span>
          </div>
          <p>${t.desc}</p>
        </div>
      </button>
    `;
  }).join('');

  syncControls(document.documentElement.dataset.dark === '1', currentPalette);
}

function initThemePersistence() {
  const savedDark = getThemeCookie(DARK_COOKIE) === '1';
  const rawPalette = getThemeCookie(PALETTE_COOKIE);
  const savedPalette = VALID_PALETTES.includes(rawPalette) ? rawPalette : 'potato';

  document.documentElement.dataset.dark = savedDark ? '1' : '0';
  document.documentElement.dataset.palette = savedPalette;

  renderSettingsThemeGrid();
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

  document.addEventListener('click', (e) => {
    const modeCard = e.target.closest('[data-mode-card]');
    if (modeCard) {
      const wantDark = modeCard.dataset.modeCard === 'dark';
      const currentPalette = document.documentElement.dataset.palette || 'potato';
      applyAndPersistTheme(wantDark, currentPalette);
      return;
    }

    const comboCard = e.target.closest('[data-theme-combo-card]');
    if (comboCard) {
      const chosen = comboCard.dataset.themeComboCard;
      const isDark = document.documentElement.dataset.dark === '1';
      applyAndPersistTheme(isDark, chosen);
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initThemePersistence);
} else {
  initThemePersistence();
}

window.VALID_PALETTES = VALID_PALETTES;
window.THEME_CATALOG = THEME_CATALOG;
window.applyAndPersistTheme = applyAndPersistTheme;
window.renderSettingsThemeGrid = renderSettingsThemeGrid;
