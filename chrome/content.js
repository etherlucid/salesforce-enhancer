(function () {
  'use strict';

  /* @sfe-themes-start */
(function (global) {
  'use strict';

  if (global.SFEThemes) return;

  const THEME_SCHEMA_VERSION = 1;
  const HEX_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

  function normalizeHex(hex, fallback = '#0176d3') {
    if (!hex || typeof hex !== 'string') return fallback;
    const s = hex.trim();
    if (!HEX_RE.test(s)) return fallback;
    if (s.length === 4) {
      return ('#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]).toLowerCase();
    }
    return s.toLowerCase();
  }

  function hexToRgb(hex) {
    const clean = normalizeHex(hex, '#0176d3').slice(1);
    const num = parseInt(clean, 16);
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255
    };
  }

  function rgbToHex(r, g, b) {
    const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
    return (
      '#' +
      [clamp(r), clamp(g), clamp(b)]
        .map((v) => v.toString(16).padStart(2, '0'))
        .join('')
    );
  }

  function hexToRgba(hex, alpha = 1) {
    const { r, g, b } = hexToRgb(hex);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function mixHex(hexA, hexB, weightB = 0.5) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const w = Math.max(0, Math.min(1, weightB));
    return rgbToHex(
      a.r * (1 - w) + b.r * w,
      a.g * (1 - w) + b.g * w,
      a.b * (1 - w) + b.b * w
    );
  }

  function getRelativeLuminance(hex) {
    const { r, g, b } = hexToRgb(hex);
    return getRgbLuminance(r, g, b);
  }

  function getRgbLuminance(r, g, b) {
    const lin = [r / 255, g / 255, b / 255].map((v) =>
      v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
    );
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  }

  function getRgbContrastRatio(fg, bg) {
    const l1 = getRgbLuminance(fg.r, fg.g, fg.b);
    const l2 = getRgbLuminance(bg.r, bg.g, bg.b);
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    return (lighter + 0.05) / (darker + 0.05);
  }

  function parseCssColorToRgb(str) {
    if (!str || typeof str !== 'string') return null;
    const s = str.trim().toLowerCase();
    if (!s || s === 'transparent' || s === 'none' || s === 'inherit' || s === 'initial') return null;
    if (HEX_RE.test(s)) {
      const rgb = hexToRgb(s);
      return { r: rgb.r, g: rgb.g, b: rgb.b, a: 1 };
    }
    const m = s.match(/^rgba?\(\s*([0-9.]+)[,\s]+([0-9.]+)[,\s]+([0-9.]+)(?:[,\s/]+([0-9.]+%?))?\s*\)$/);
    if (!m) return null;
    let a = 1;
    if (m[4] !== undefined) {
      a = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    }
    return {
      r: Math.max(0, Math.min(255, Math.round(parseFloat(m[1])))),
      g: Math.max(0, Math.min(255, Math.round(parseFloat(m[2])))),
      b: Math.max(0, Math.min(255, Math.round(parseFloat(m[3])))),
      a: Number.isFinite(a) ? Math.max(0, Math.min(1, a)) : 1
    };
  }

  function getContrastColor(hex) {
    return getRelativeLuminance(hex) > 0.42 ? '#0f172a' : '#ffffff';
  }

  function getContrastRatio(hexA, hexB) {
    return getRgbContrastRatio(hexToRgb(hexA), hexToRgb(hexB));
  }

  /**
   * Generate a harmonious full 8-token palette from just (mode, bg, accent).
   */
  function derivePaletteFromSeed(mode, bgHex, accentHex) {
    const accent = normalizeHex(accentHex, '#0176d3');
    if (mode === 'accent') {
      return {
        bg: '#f3f3f3',
        surface: '#ffffff',
        surfaceAlt: '#f8fafc',
        border: '#dddbda',
        text: '#181818',
        textMuted: '#706e6b',
        accent,
        link: accent
      };
    }
    const isDark = mode === 'dark';
    const bg = normalizeHex(bgHex, isDark ? '#1e1e2e' : '#f5f2eb');
    const surface = isDark ? mixHex(bg, '#ffffff', 0.055) : mixHex(bg, '#ffffff', 0.55);
    const surfaceAlt = isDark ? mixHex(bg, '#ffffff', 0.1) : mixHex(bg, '#000000', 0.045);
    const border = isDark ? mixHex(bg, '#ffffff', 0.18) : mixHex(bg, '#000000', 0.14);
    const text = isDark ? mixHex('#ffffff', accent, 0.06) : mixHex('#14161a', bg, 0.08);
    const textMuted = isDark ? mixHex(text, bg, 0.36) : mixHex(text, bg, 0.42);
    const link = isDark ? mixHex(accent, '#ffffff', 0.12) : mixHex(accent, '#000000', 0.08);
    return { bg, surface, surfaceAlt, border, text, textMuted, accent, link };
  }

  const BUILTIN_THEMES = [
    {
      schemaVersion: THEME_SCHEMA_VERSION,
      id: 'salesforce-accent',
      name: 'Classic Accent',
      description: 'Keeps native Salesforce surfaces untouched while styling navigation and Console tab indicators.',
      author: 'Built-in',
      builtin: true,
      mode: 'accent',
      colors: {
        bg: '#f3f3f3',
        surface: '#ffffff',
        surfaceAlt: '#f8fafc',
        border: '#dddbda',
        text: '#181818',
        textMuted: '#706e6b',
        accent: '#0176d3',
        link: '#0176d3'
      }
    },
    {
      schemaVersion: THEME_SCHEMA_VERSION,
      id: 'catppuccin-mocha',
      name: 'Catppuccin Mocha',
      description: 'Soothing pastel dark palette with warm crust surfaces and lavender highlights.',
      author: 'Built-in',
      builtin: true,
      mode: 'dark',
      colors: {
        bg: '#181825',
        surface: '#1e1e2e',
        surfaceAlt: '#313244',
        border: '#45475a',
        text: '#cdd6f4',
        textMuted: '#a6adc8',
        accent: '#cba6f7',
        link: '#89b4fa'
      }
    },
    {
      schemaVersion: THEME_SCHEMA_VERSION,
      id: 'tokyo-night',
      name: 'Tokyo Night',
      description: 'Crisp deep-indigo dark palette inspired by neon downtown Tokyo.',
      author: 'Built-in',
      builtin: true,
      mode: 'dark',
      colors: {
        bg: '#16161e',
        surface: '#1a1b26',
        surfaceAlt: '#24283b',
        border: '#3b4261',
        text: '#c0caf5',
        textMuted: '#9aa5ce',
        accent: '#7aa2f7',
        link: '#7dcfff'
      }
    },
    {
      schemaVersion: THEME_SCHEMA_VERSION,
      id: 'gruvbox-dark',
      name: 'Gruvbox Dark',
      description: 'Retro warm dark palette with earthy contrast and bright orange accents.',
      author: 'Built-in',
      builtin: true,
      mode: 'dark',
      colors: {
        bg: '#1d2021',
        surface: '#282828',
        surfaceAlt: '#3c3836',
        border: '#504945',
        text: '#ebdbb2',
        textMuted: '#a89984',
        accent: '#fe8019',
        link: '#83a598'
      }
    },
    {
      schemaVersion: THEME_SCHEMA_VERSION,
      id: 'dracula',
      name: 'Dracula',
      description: 'High-contrast plum dark palette with vibrant purple and cyan highlights.',
      author: 'Built-in',
      builtin: true,
      mode: 'dark',
      colors: {
        bg: '#1e1f29',
        surface: '#282a36',
        surfaceAlt: '#343746',
        border: '#44475a',
        text: '#f8f8f2',
        textMuted: '#9ea8c7',
        accent: '#bd93f9',
        link: '#8be9fd'
      }
    },
    {
      schemaVersion: THEME_SCHEMA_VERSION,
      id: 'nord',
      name: 'Nord',
      description: 'Arctic bluish-slate dark palette designed for calm, distraction-free focus.',
      author: 'Built-in',
      builtin: true,
      mode: 'dark',
      colors: {
        bg: '#242933',
        surface: '#2e3440',
        surfaceAlt: '#3b4252',
        border: '#434c5e',
        text: '#eceff4',
        textMuted: '#aebacf',
        accent: '#88c0d0',
        link: '#81a1c1'
      }
    },
    {
      schemaVersion: THEME_SCHEMA_VERSION,
      id: 'one-dark',
      name: 'One Dark',
      description: 'Balanced graphite dark palette from Atom with clean sky-blue accents.',
      author: 'Built-in',
      builtin: true,
      mode: 'dark',
      colors: {
        bg: '#1b1d23',
        surface: '#282c34',
        surfaceAlt: '#21252b',
        border: '#3e4451',
        text: '#abb2bf',
        textMuted: '#848b98',
        accent: '#61afef',
        link: '#56b6c2'
      }
    },
    {
      schemaVersion: THEME_SCHEMA_VERSION,
      id: 'solarized-dark',
      name: 'Solarized Dark',
      description: 'Precision-contrasted deep teal dark palette by Ethan Schoonover.',
      author: 'Built-in',
      builtin: true,
      mode: 'dark',
      colors: {
        bg: '#00212b',
        surface: '#002b36',
        surfaceAlt: '#073642',
        border: '#164b58',
        text: '#93a1a1',
        textMuted: '#657b83',
        accent: '#268bd2',
        link: '#2aa198'
      }
    },
    {
      schemaVersion: THEME_SCHEMA_VERSION,
      id: 'gruvbox-light',
      name: 'Gruvbox Light',
      description: 'Warm parchment light palette that reduces glare during long sessions.',
      author: 'Built-in',
      builtin: true,
      mode: 'light',
      colors: {
        bg: '#f2e5bc',
        surface: '#fbf1c7',
        surfaceAlt: '#ebdbb2',
        border: '#d5c4a1',
        text: '#3c3836',
        textMuted: '#665c54',
        accent: '#af3a03',
        link: '#076678'
      }
    },
    {
      schemaVersion: THEME_SCHEMA_VERSION,
      id: 'solarized-light',
      name: 'Solarized Light',
      description: 'Soft cream daylight palette paired with teal and cobalt accents.',
      author: 'Built-in',
      builtin: true,
      mode: 'light',
      colors: {
        bg: '#eee8d5',
        surface: '#fdf6e3',
        surfaceAlt: '#e6dfcb',
        border: '#d3cbb7',
        text: '#586e75',
        textMuted: '#839496',
        accent: '#2aa198',
        link: '#268bd2'
      }
    },
    {
      schemaVersion: THEME_SCHEMA_VERSION,
      id: 'rose-pine-dawn',
      name: 'Rosé Pine Dawn',
      description: 'Gentle sunlit paper palette with muted rose and pine highlights.',
      author: 'Built-in',
      builtin: true,
      mode: 'light',
      colors: {
        bg: '#f2e9e1',
        surface: '#faf4ed',
        surfaceAlt: '#fffaf3',
        border: '#dfdad9',
        text: '#575279',
        textMuted: '#797593',
        accent: '#d7827e',
        link: '#286983'
      }
    }
  ];

  const BUILTIN_BY_ID = new Map(BUILTIN_THEMES.map((t) => [t.id, t]));

  function slugifyThemeId(str) {
    const base = String(str || 'custom-theme')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48);
    return base || 'custom-theme';
  }

  /**
   * Validate and normalize a user/imported theme definition (.sfe-theme.json).
   * Throws a descriptive Error if strict=true and required fields are invalid.
   */
  function validateAndNormalizeTheme(raw, { strict = false, allowBuiltinOverride = false } = {}) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      if (strict) throw new Error('Theme must be a JSON object.');
      return null;
    }

    const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 60) : '';
    if (!name) {
      if (strict) throw new Error('Theme requires a non-empty "name".');
      return null;
    }

    let id = typeof raw.id === 'string' && raw.id.trim() ? slugifyThemeId(raw.id) : slugifyThemeId(name);
    if (!allowBuiltinOverride && BUILTIN_BY_ID.has(id)) {
      id = `${id}-custom`;
    }

    const validModes = ['dark', 'light', 'accent'];
    let mode = typeof raw.mode === 'string' ? raw.mode.toLowerCase().trim() : '';
    if (!validModes.includes(mode)) {
      if (raw.isDark === true) mode = 'dark';
      else if (raw.isDark === false) mode = 'light';
      else if (strict) throw new Error('Theme "mode" must be "dark", "light", or "accent".');
      else mode = 'dark';
    }

    const rawColors = (raw.colors && typeof raw.colors === 'object') ? raw.colors : raw;
    const accent = normalizeHex(rawColors.accent, '#0176d3');
    if (strict && rawColors.accent && !HEX_RE.test(String(rawColors.accent).trim())) {
      throw new Error(`Invalid hex color for "accent": ${rawColors.accent}`);
    }

    const defaults = derivePaletteFromSeed(mode, rawColors.bg, accent);
    const colorKeys = ['bg', 'surface', 'surfaceAlt', 'border', 'text', 'textMuted', 'accent', 'link'];
    const colors = {};
    for (const key of colorKeys) {
      const candidate = key === 'surfaceAlt' ? (rawColors.surfaceAlt || rawColors.surfaceHeader) : rawColors[key];
      if (strict && candidate !== undefined && candidate !== null && candidate !== '' && !HEX_RE.test(String(candidate).trim())) {
        throw new Error(`Invalid hex color for "${key}": ${candidate}`);
      }
      colors[key] = normalizeHex(candidate, defaults[key]);
    }

    return {
      schemaVersion: THEME_SCHEMA_VERSION,
      id,
      name,
      description: typeof raw.description === 'string' ? raw.description.trim().slice(0, 180) : '',
      author: typeof raw.author === 'string' && raw.author.trim() ? raw.author.trim().slice(0, 48) : 'Custom',
      builtin: false,
      mode,
      colors
    };
  }

  /**
   * Normalize the `themes` settings slice and seamlessly migrate legacy v1.4.x `theme` + `modules.theming`.
   */
  function normalizeThemesConfig(rawSettings) {
    const raw = rawSettings && typeof rawSettings === 'object' ? rawSettings : {};
    const rawThemes = raw.themes && typeof raw.themes === 'object' ? raw.themes : null;

    // 1. Collect & deduplicate custom themes
    const customThemes = [];
    const seenIds = new Set();
    if (rawThemes && Array.isArray(rawThemes.customThemes)) {
      for (const item of rawThemes.customThemes) {
        const norm = validateAndNormalizeTheme(item, { strict: false });
        if (norm && !seenIds.has(norm.id)) {
          seenIds.add(norm.id);
          customThemes.push(norm);
        }
      }
    }

    let applyToNavigation = true;
    if (rawThemes && rawThemes.applyToNavigation !== undefined) {
      applyToNavigation = rawThemes.applyToNavigation !== false;
    } else if (raw.theme && typeof raw.theme === 'object' && raw.theme.applyToNavigation !== undefined) {
      applyToNavigation = raw.theme.applyToNavigation !== false;
    } else if (raw.applyToSalesforce !== undefined) {
      applyToNavigation = raw.applyToSalesforce !== false;
    }

    let activeThemeId = null;

    if (rawThemes && 'activeThemeId' in rawThemes) {
      const candidate = typeof rawThemes.activeThemeId === 'string' ? rawThemes.activeThemeId.trim() : null;
      if (candidate && (BUILTIN_BY_ID.has(candidate) || seenIds.has(candidate))) {
        activeThemeId = candidate;
      }
    } else {
      // Seamless migration from legacy v1.4.x settings (`modules.theming` + `theme.preset` + `theme.customAccent`)
      const legacyEnabled = raw.modules
        ? !!raw.modules.theming
        : raw.applyToSalesforce === false
          ? false
          : !!(raw.theme && raw.theme !== 'classic');
      const legacyPreset =
        raw.theme && typeof raw.theme === 'object' && raw.theme.preset
          ? raw.theme.preset
          : typeof raw.theme === 'string'
            ? raw.theme
            : 'classic';
      const legacyCustomAccent =
        (raw.theme && typeof raw.theme === 'object' && raw.theme.customAccent) || raw.accentColor || '#8b5cf6';

      if (legacyPreset === 'custom' || (raw.theme && raw.theme.customAccent && raw.theme.customAccent !== '#8b5cf6')) {
        const migratedAccent = normalizeHex(legacyCustomAccent, '#8b5cf6');
        const migrated = validateAndNormalizeTheme({
          id: 'custom-accent',
          name: 'Custom Accent',
          description: 'Migrated custom accent theme.',
          mode: 'accent',
          colors: derivePaletteFromSeed('accent', '#f3f3f3', migratedAccent)
        });
        if (migrated && !seenIds.has(migrated.id)) {
          seenIds.add(migrated.id);
          customThemes.unshift(migrated);
        }
        if (legacyEnabled && legacyPreset === 'custom') {
          activeThemeId = 'custom-accent';
        }
      }

      if (!activeThemeId && legacyEnabled) {
        if (legacyPreset === 'classic') {
          activeThemeId = 'salesforce-accent';
        } else if (BUILTIN_BY_ID.has(legacyPreset)) {
          activeThemeId = legacyPreset;
        }
      }
    }

    return {
      activeThemeId,
      applyToNavigation,
      customThemes
    };
  }

  function getAllThemes(settings) {
    const cfg = settings && settings.themes ? settings.themes : normalizeThemesConfig(settings);
    return [...BUILTIN_THEMES, ...(cfg.customThemes || [])];
  }

  function resolveThemeById(settings, themeId) {
    if (!themeId) return null;
    if (BUILTIN_BY_ID.has(themeId)) return BUILTIN_BY_ID.get(themeId);
    const cfg = settings && settings.themes ? settings.themes : normalizeThemesConfig(settings);
    const custom = (cfg.customThemes || []).find((t) => t && t.id === themeId);
    return custom || null;
  }

  /**
   * Compute derived tokens for a theme object (contrast, tints, hover states, surfaceHeader alias, etc.).
   */
  function enrichThemeTokens(theme) {
    if (!theme || !theme.colors) return null;
    const c = theme.colors;
    const isDark = theme.mode === 'dark';
    const isFullPalette = theme.mode === 'dark' || theme.mode === 'light';
    const accent = normalizeHex(c.accent, '#0176d3');
    const link = normalizeHex(c.link || c.accent, accent);
    const bg = normalizeHex(c.bg, isDark ? '#181825' : '#f3f3f3');
    const surface = normalizeHex(c.surface, isDark ? '#1e1e2e' : '#ffffff');
    const surfaceAlt = normalizeHex(c.surfaceAlt || c.surfaceHeader, isDark ? '#313244' : '#f8fafc');
    const border = normalizeHex(c.border, isDark ? '#45475a' : '#dddbda');
    const text = normalizeHex(c.text, isDark ? '#cdd6f4' : '#181818');
    const textMuted = normalizeHex(c.textMuted, isDark ? '#a6adc8' : '#706e6b');
    const contrast = getContrastColor(accent);
    const accentTint = hexToRgba(accent, isDark ? 0.18 : 0.13);
    const accentBorder = hexToRgba(accent, 0.38);
    const hoverBg = isDark ? hexToRgba(accent, 0.2) : hexToRgba(accent, 0.11);
    const inputBg = isDark ? mixHex(bg, '#000000', 0.18) : surface;

    return {
      ...theme,
      isDark,
      isFullPalette,
      bg,
      surface,
      surfaceAlt,
      surfaceHeader: surfaceAlt,
      inputBg,
      border,
      text,
      textMuted,
      accent,
      link,
      contrast,
      accentTint,
      accentBorder,
      hoverBg
    };
  }

  function resolveActiveTheme(settings) {
    if (!settings) return null;
    const cfg = settings.themes ? settings.themes : normalizeThemesConfig(settings);
    if (!cfg.activeThemeId) return null;
    const found = resolveThemeById({ themes: cfg }, cfg.activeThemeId);
    if (!found) return null;
    const enriched = enrichThemeTokens(found);
    if (!enriched) return null;
    enriched.applyToNavigation = cfg.applyToNavigation !== false;
    return enriched;
  }

  /**
   * Minimal zero-FOUC preload CSS injected by content.js at document_start.
   */
  function generatePreloadCSS(settings) {
    const t = resolveActiveTheme(settings);
    if (!t) return '';
    let css = `
      :root {
        --sfe-bg: ${t.bg} !important;
        --sfe-surface: ${t.surface} !important;
        --sfe-surface-alt: ${t.surfaceAlt} !important;
        --sfe-input-bg: ${t.inputBg} !important;
        --sfe-border: ${t.border} !important;
        --sfe-text: ${t.text} !important;
        --sfe-text-muted: ${t.textMuted} !important;
        --sfe-accent: ${t.accent} !important;
        --sfe-link: ${t.link} !important;
        --sfe-accent-contrast: ${t.contrast} !important;
        --sfe-accent-tint: ${t.accentTint} !important;
        --sfe-accent-border: ${t.accentBorder} !important;
        --sfe-hover-bg: ${t.hoverBg} !important;
        --sf-theme-bg: ${t.surface} !important;
        --sf-theme-surface: ${t.surfaceAlt} !important;
        --sf-theme-border: ${t.border} !important;
        --sf-theme-text: ${t.text} !important;
        --sf-theme-accent: ${t.accent} !important;
        --sf-theme-accent-tint: ${t.accentTint} !important;
        --sf-theme-accent-border: ${t.accentBorder} !important;
        --sf-theme-accent-contrast: ${t.contrast} !important;
      }
    `;
    if (t.isFullPalette) {
      css += `
        html, body, .desktop.container, .oneSystemMessage, .slds-global-header_container, .oneHeader {
          background-color: var(--sfe-bg) !important;
          color: var(--sfe-text) !important;
        }
      `;
    }
    return css;
  }

  const RULES_CACHE = new Map();

  /**
   * Lightweight dynamic :root token block (~650 bytes).
   * Updating ONLY this block when switching between themes of the same mode
   * avoids re-parsing or re-matching any CSS selectors across the document!
   */
  function generateThemeTokensCSS(settings) {
    const t = resolveActiveTheme(settings);
    if (!t) return '';
    return `
      :root {
        ${t.isFullPalette ? `color-scheme: ${t.isDark ? 'dark' : 'light'};` : ''}
        --sfe-bg: ${t.bg} !important;
        --sfe-surface: ${t.surface} !important;
        --sfe-surface-alt: ${t.surfaceAlt} !important;
        --sfe-input-bg: ${t.inputBg} !important;
        --sfe-border: ${t.border} !important;
        --sfe-text: ${t.text} !important;
        --sfe-text-muted: ${t.textMuted} !important;
        --sfe-accent: ${t.accent} !important;
        --sfe-link: ${t.link} !important;
        --sfe-accent-contrast: ${t.contrast} !important;
        --sfe-accent-tint: ${t.accentTint} !important;
        --sfe-accent-border: ${t.accentBorder} !important;
        --sfe-hover-bg: ${t.hoverBg} !important;

        /* Extension internal UI variables (modals, drop badges, toasts) */
        --sf-theme-bg: ${t.surface} !important;
        --sf-theme-surface: ${t.surfaceAlt} !important;
        --sf-theme-border: ${t.border} !important;
        --sf-theme-text: ${t.text} !important;
        --sf-theme-accent: ${t.accent} !important;
        --sf-theme-accent-tint: ${t.accentTint} !important;
        --sf-theme-accent-border: ${t.accentBorder} !important;
        --sf-theme-accent-contrast: ${t.contrast} !important;
      }
    `;
  }

  /**
   * Static selector stylesheet keyed strictly by (mode, applyToNavigation).
   * Never changes when switching between palettes of the same mode!
   */
  function generateThemeRulesCSS(mode, applyToNavigation = true) {
    if (mode !== 'dark' && mode !== 'light' && mode !== 'accent') return '';
    const cacheKey = `${mode}|${applyToNavigation !== false ? 'nav' : 'nonav'}`;
    if (RULES_CACHE.has(cacheKey)) return RULES_CACHE.get(cacheKey);

    const isDark = mode === 'dark';
    const isFullPalette = mode === 'dark' || mode === 'light';

    let css = `
      /* Quick Views Item Accent Styling */
      .sf-quick-item.slds-is-selected {
        background: var(--sfe-accent-tint) !important;
        border-left: 3px solid var(--sfe-accent) !important;
      }
      .sf-quick-item.slds-is-selected .sf-quick-item-label {
        color: var(--sfe-text) !important;
        font-weight: 700 !important;
      }
      .sf-quick-item.slds-is-selected .sf-quick-item-icon svg {
        stroke: var(--sfe-accent) !important;
      }
      .sf-quick-item:hover {
        background: var(--sfe-accent-tint) !important;
      }
      .sf-native-bookmark-btn:hover svg path {
        stroke: var(--sfe-accent) !important;
      }
      .sf-native-bookmark-btn.is-bookmarked:hover {
        background: var(--sfe-accent-tint) !important;
      }
      .sf-quick-control-btn:hover {
        color: var(--sfe-accent) !important;
      }
    `;

    if (applyToNavigation !== false) {
      css += `
        one-app-nav-bar {
          border-bottom: 2px solid var(--sfe-accent) !important;
        }
        one-app-nav-bar .slds-context-bar,
        .slds-context-bar,
        nav.slds-context-bar {
          border-bottom: none !important;
        }
        one-app-nav-bar .slds-context-bar__item.slds-is-active {
          border-bottom: none !important;
        }
        one-app-nav-bar .slds-context-bar__item.slds-is-active::before {
          background-color: var(--sfe-accent) !important;
          height: 2px !important;
        }
        .oneWorkspaceNavigationTabs,
        .oneConsoleTabContainer,
        .tabsetHeader.slds-context-bar > .slds-context-bar__primary,
        .slds-context-bar.slds-context-bar_tabs > .slds-context-bar__primary {
          border-bottom: 1px solid var(--sfe-border) !important;
        }
        .oneWorkspaceNavigationTabs .oneConsoleTabContainer,
        .oneWorkspaceNavigationTabs .navexConsoleTabContainer,
        .navexWorkspaceManager .tabBarContainer,
        .navexConsoleTabContainer .tabBarContainer,
        .tabBarContainer,
        ul.tabBarItems {
          border-bottom: none !important;
          border-top: none !important;
        }
        .navexConsoleTabContainer ul.tabBarItems > li.tabItem,
        .tabBarContainer ul.tabBarItems > li.tabItem {
          border-top: none !important;
          border-bottom: none !important;
        }
        html:not(.sfe-home-tab-active) .navexConsoleTabContainer ul.tabBarItems > li.tabItem.slds-is-active::before,
        html:not(.sfe-home-tab-active) .navexConsoleTabContainer ul.tabBarItems > li.tabItem.active::before,
        html:not(.sfe-home-tab-active) .navexConsoleTabContainer ul.pinnedItems > li.tabItem.slds-is-active::before,
        html:not(.sfe-home-tab-active) .navexConsoleTabContainer ul.pinnedItems > li.tabItem.active::before,
        html:not(.sfe-home-tab-active) .tabBarContainer ul.tabBarItems > li.tabItem.slds-is-active::before,
        html:not(.sfe-home-tab-active) .tabBarContainer ul.tabBarItems > li.tabItem.active::before,
        html:not(.sfe-home-tab-active) .tabBarContainer ul.pinnedItems > li.tabItem.slds-is-active::before,
        html:not(.sfe-home-tab-active) .tabBarContainer ul.pinnedItems > li.tabItem.active::before {
          background-color: var(--sfe-accent) !important;
          height: 2px !important;
          top: 0 !important;
        }
        html.sfe-home-tab-active .navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]) ul.tabBarItems > li.tabItem::before,
        html.sfe-home-tab-active .navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]) ul.tabBarItems > li.tabItem::after,
        html.sfe-home-tab-active .navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]) ul.pinnedItems > li.tabItem::before,
        html.sfe-home-tab-active .navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]) ul.pinnedItems > li.tabItem::after,
        html.sfe-home-tab-active .oneWorkspaceNavigationTabs ul.tabBarItems > li.tabItem::before,
        html.sfe-home-tab-active .oneWorkspaceNavigationTabs ul.tabBarItems > li.tabItem::after,
        html.sfe-home-tab-active .oneWorkspaceNavigationTabs ul.pinnedItems > li.tabItem::before,
        html.sfe-home-tab-active .oneWorkspaceNavigationTabs ul.pinnedItems > li.tabItem::after {
          display: none !important;
          content: none !important;
          background-color: transparent !important;
        }
        .oneConsoleNav > .appNavItems,
        .navexConsoleNav > .appNavItems {
          position: relative !important;
        }
        html.sfe-home-tab-active .oneConsoleNav > .appNavItems::before,
        html.sfe-home-tab-active .navexConsoleNav > .appNavItems::before,
        html.sfe-home-tab-active .sf-home-unified-tab::before,
        html.sfe-home-tab-active .tabsetHeader .slds-context-bar__object-switcher::before,
        html.sfe-home-tab-active .slds-context-bar_tabs .slds-context-bar__object-switcher::before {
          content: "" !important;
          display: block !important;
          position: absolute !important;
          top: 0 !important;
          left: 0 !important;
          right: 0 !important;
          height: 2px !important;
          background-color: var(--sfe-accent) !important;
          pointer-events: none !important;
          z-index: 3 !important;
        }
        .subtabContainer,
        .subtabs,
        .slds-sub-tabs,
        ul.subtabs {
          border-bottom: 1px solid var(--sfe-border) !important;
        }
        ul.subtabs > li.tabItem,
        .subtabs li.tabItem,
        .slds-sub-tabs__item {
          border-top: none !important;
          border-bottom: none !important;
        }
        ul.subtabs > li.tabItem.slds-is-active::before,
        .subtabs li.tabItem.slds-is-active::before,
        .slds-sub-tabs__item.slds-is-active::before,
        li.slds-sub-tabs__item.slds-active::after {
          background-color: var(--sfe-accent) !important;
          height: 2px !important;
        }
      `;
    }

    if (!isFullPalette) {
      RULES_CACHE.set(cacheKey, css);
      return css;
    }

    // Full Palette (Dark & Light): map SLDS Global + LWC Design Tokens cleanly via CSS variables
    css += `
      :root {
        --sf-nav-divider-color: var(--sfe-border) !important;
        --sf-pinned-tab-hover-bg: var(--sfe-hover-bg) !important;

        /* SLDS 2 / Cosmos Global Tokens */
        --slds-g-color-neutral-base-100: var(--sfe-surface) !important;
        --slds-g-color-neutral-base-95: var(--sfe-bg) !important;
        --slds-g-color-neutral-base-90: var(--sfe-surface-alt) !important;
        --slds-g-color-neutral-base-80: var(--sfe-border) !important;
        --slds-g-color-neutral-base-70: var(--sfe-border) !important;
        --slds-g-color-neutral-base-60: var(--sfe-text-muted) !important;
        --slds-g-color-neutral-base-50: var(--sfe-text-muted) !important;
        --slds-g-color-neutral-base-40: var(--sfe-text-muted) !important;
        --slds-g-color-neutral-base-30: var(--sfe-text) !important;
        --slds-g-color-neutral-base-25: var(--sfe-text) !important;
        --slds-g-color-neutral-base-20: var(--sfe-text) !important;
        --slds-g-color-neutral-base-15: var(--sfe-text) !important;
        --slds-g-color-neutral-base-10: var(--sfe-text) !important;
        --slds-g-color-neutral-100: var(--sfe-surface) !important;
        --slds-g-color-neutral-95: var(--sfe-bg) !important;
        --slds-g-color-neutral-90: var(--sfe-surface-alt) !important;
        --slds-g-color-neutral-80: var(--sfe-border) !important;
        --slds-g-color-neutral-70: var(--sfe-border) !important;
        --slds-g-color-neutral-60: var(--sfe-text-muted) !important;
        --slds-g-color-neutral-50: var(--sfe-text-muted) !important;
        --slds-g-color-neutral-40: var(--sfe-text-muted) !important;
        --slds-g-color-neutral-30: var(--sfe-text) !important;
        --slds-g-color-neutral-25: var(--sfe-text) !important;
        --slds-g-color-neutral-20: var(--sfe-text) !important;
        --slds-g-color-neutral-15: var(--sfe-text) !important;
        --slds-g-color-neutral-10: var(--sfe-text) !important;
        --slds-g-color-surface-1: var(--sfe-surface) !important;
        --slds-g-color-surface-2: var(--sfe-surface-alt) !important;
        --slds-g-color-surface-3: var(--sfe-bg) !important;
        --slds-g-color-surface-container-1: var(--sfe-surface) !important;
        --slds-g-color-surface-container-2: var(--sfe-surface-alt) !important;
        --slds-g-color-surface-container-3: var(--sfe-bg) !important;
        --slds-g-color-surface-container: var(--sfe-surface) !important;
        --slds-g-color-surface-container-screen: var(--sfe-bg) !important;
        --slds-g-color-surface-container-low: var(--sfe-surface) !important;
        --slds-g-color-surface-container-lowest: var(--sfe-bg) !important;
        --slds-g-color-surface-container-high: var(--sfe-surface-alt) !important;
        --slds-g-color-surface-container-highest: var(--sfe-surface-alt) !important;
        --slds-g-color-surface-base: var(--sfe-surface) !important;
        --slds-g-color-surface-base-alt: var(--sfe-surface-alt) !important;
        --slds-g-color-on-surface: var(--sfe-text) !important;
        --slds-g-color-on-surface-1: var(--sfe-text) !important;
        --slds-g-color-on-surface-2: var(--sfe-text) !important;
        --slds-g-color-on-surface-3: var(--sfe-text-muted) !important;
        --slds-g-color-disabled-1: var(--sfe-surface-alt) !important;
        --slds-g-color-disabled-2: var(--sfe-border) !important;
        --slds-g-color-on-disabled-1: var(--sfe-text-muted) !important;
        --slds-g-color-border-1: var(--sfe-border) !important;
        --slds-g-color-border-2: var(--sfe-border) !important;
        --slds-g-color-border-base-1: var(--sfe-border) !important;
        --slds-g-color-border-base-2: var(--sfe-border) !important;
        --slds-g-color-accent-1: var(--sfe-accent) !important;
        --slds-g-color-accent-2: var(--sfe-accent) !important;
        --slds-g-color-brand-base-50: var(--sfe-accent) !important;
        --slds-g-color-brand-base-60: var(--sfe-accent) !important;

        /* LWC Global Design Tokens */
        --lwc-colorBackground: var(--sfe-bg) !important;
        --lwc-colorBackgroundAlt: var(--sfe-surface) !important;
        --lwc-colorBackgroundAlt2: var(--sfe-surface-alt) !important;
        --lwc-colorBackgroundShade: var(--sfe-surface-alt) !important;
        --lwc-colorBackgroundStencil: var(--sfe-surface-alt) !important;
        --lwc-colorBackgroundTempModalTint: rgba(0, 0, 0, 0.55) !important;
        --lwc-colorBackgroundRowHover: var(--sfe-hover-bg) !important;
        --lwc-colorBackgroundRowSelected: var(--sfe-accent-tint) !important;
        --lwc-colorBackgroundRowActive: var(--sfe-accent-tint) !important;
        --lwc-colorBackgroundButtonDefault: var(--sfe-surface) !important;
        --lwc-colorBackgroundButtonDefaultHover: var(--sfe-surface-alt) !important;
        --lwc-colorBackgroundButtonDefaultActive: var(--sfe-surface-alt) !important;
        --lwc-colorBackgroundButtonBrand: var(--sfe-accent) !important;
        --lwc-colorBackgroundButtonBrandHover: var(--sfe-accent) !important;
        --lwc-colorBackgroundInput: var(--sfe-input-bg) !important;
        --lwc-colorBackgroundInputDisabled: var(--sfe-surface-alt) !important;
        --lwc-colorBackgroundCard: var(--sfe-surface) !important;
        --lwc-cardColorBackground: var(--sfe-surface) !important;
        --lwc-cardColorBorder: var(--sfe-border) !important;
        --lwc-colorBackgroundModal: var(--sfe-surface) !important;
        --lwc-colorBackgroundModalHeader: var(--sfe-surface-alt) !important;
        --lwc-colorBackgroundModalFooter: var(--sfe-surface-alt) !important;
        --lwc-colorBackgroundPopover: var(--sfe-surface) !important;
        --lwc-colorBackgroundHighlight: var(--sfe-accent-tint) !important;
        --lwc-pageHeaderColorBackground: var(--sfe-surface) !important;

        --lwc-colorBorder: var(--sfe-border) !important;
        --lwc-colorBorderSeparator: var(--sfe-border) !important;
        --lwc-colorBorderSeparatorAlt: var(--sfe-border) !important;
        --lwc-colorBorderSeparatorAlt2: var(--sfe-border) !important;
        --lwc-colorBorderCard: var(--sfe-border) !important;
        --lwc-colorBorderInput: var(--sfe-border) !important;
        --lwc-colorBorderButtonDefault: var(--sfe-border) !important;
        --lwc-colorBorderRowSelected: var(--sfe-accent) !important;

        --lwc-colorTextDefault: var(--sfe-text) !important;
        --lwc-colorTextLabel: var(--sfe-text-muted) !important;
        --lwc-colorTextWeak: var(--sfe-text-muted) !important;
        --lwc-colorTextPlaceholder: var(--sfe-text-muted) !important;
        --lwc-colorTextIconDefault: var(--sfe-text-muted) !important;
        --lwc-colorTextIconDefaultHover: var(--sfe-text) !important;
        --lwc-colorTextIconDefaultActive: var(--sfe-accent-contrast) !important;
        --lwc-colorTextIconUtility: var(--sfe-text) !important;
        --lwc-colorTextIconInverse: #ffffff !important;
        --lwc-colorTextActionLabel: var(--sfe-text) !important;
        --lwc-colorTextActionLabelActive: var(--sfe-text) !important;
        --lwc-colorTextTabLabel: var(--sfe-text-muted) !important;
        --lwc-colorTextTabLabelSelected: var(--sfe-text) !important;
        --lwc-colorTextPill: var(--sfe-text) !important;
        --lwc-colorTextModal: var(--sfe-text) !important;
        --lwc-colorTextCustomer: var(--sfe-accent) !important;
        --lwc-colorTextButtonDefault: var(--sfe-text) !important;
        --lwc-colorTextButtonDefaultHover: var(--sfe-text) !important;
        --lwc-colorTextButtonBrand: var(--sfe-accent-contrast) !important;
        --lwc-colorTextButtonBrandHover: var(--sfe-accent-contrast) !important;
        --lwc-colorTextLink: var(--sfe-link) !important;
        --lwc-colorTextLinkHover: var(--sfe-accent) !important;
        --lwc-colorTextLinkActive: var(--sfe-accent) !important;
        --lwc-colorTextLinkFocus: var(--sfe-accent) !important;
        --lwc-colorTextLinkPrimary: var(--sfe-link) !important;
        --lwc-colorTextLinkPrimaryHover: var(--sfe-accent) !important;
        --lwc-brandAccessible: var(--sfe-link) !important;
        --lwc-brandAccessibleActive: var(--sfe-accent) !important;
        --lwc-brandPrimary: var(--sfe-accent) !important;
        --lwc-brandTextLink: var(--sfe-link) !important;
        --slds-g-link-color: var(--sfe-link) !important;
        --slds-g-link-color-hover: var(--sfe-accent) !important;
        --slds-g-link-color-focus: var(--sfe-accent) !important;
        --slds-g-link-color-active: var(--sfe-accent) !important;

        /* SLDS Component Styling Hooks */
        --slds-c-card-color-background: var(--sfe-surface) !important;
        --slds-c-card-header-color-background: var(--sfe-surface) !important;
        --slds-c-card-footer-color-background: var(--sfe-surface) !important;
        --slds-c-card-text-color: var(--sfe-text) !important;
        --slds-c-card-color-border: var(--sfe-border) !important;
        --slds-c-page-header-color-background: var(--sfe-surface) !important;
        --slds-c-page-header-text-color: var(--sfe-text) !important;
        --slds-c-page-header-color-border: var(--sfe-border) !important;
        --slds-c-modal-color-background: var(--sfe-surface) !important;
        --slds-c-modal-header-color-background: var(--sfe-surface-alt) !important;
        --slds-c-modal-footer-color-background: var(--sfe-surface-alt) !important;
        --slds-c-modal-text-color: var(--sfe-text) !important;
        --slds-c-input-color-background: var(--sfe-input-bg) !important;
        --slds-c-input-text-color: var(--sfe-text) !important;
        --slds-c-input-color-border: var(--sfe-border) !important;
        --slds-c-textarea-color-background: var(--sfe-input-bg) !important;
        --slds-c-textarea-text-color: var(--sfe-text) !important;
        --slds-c-textarea-color-border: var(--sfe-border) !important;
        --slds-c-button-neutral-color-background: var(--sfe-surface) !important;
        --slds-c-button-neutral-color-background-hover: var(--sfe-surface-alt) !important;
        --slds-c-button-neutral-color-border: var(--sfe-border) !important;
        --slds-c-button-neutral-text-color: var(--sfe-text) !important;
        --slds-c-button-brand-color-background: var(--sfe-accent) !important;
        --slds-c-button-brand-color-background-hover: var(--sfe-accent) !important;
        --slds-c-button-brand-color-border: var(--sfe-accent) !important;
        --slds-c-button-brand-text-color: var(--sfe-accent-contrast) !important;
        --slds-c-tabs-item-color-border-active: var(--sfe-accent) !important;
        --slds-c-tabs-item-color-border-hover: var(--sfe-accent) !important;
        --slds-c-tabs-item-text-color: var(--sfe-text-muted) !important;
        --slds-c-tabs-item-text-color-active: var(--sfe-text) !important;
        --slds-c-tabs-list-color-border: var(--sfe-border) !important;
        --slds-c-popover-color-background: var(--sfe-surface) !important;
        --slds-c-combobox-color-background: var(--sfe-input-bg) !important;
        --slds-c-listbox-color-background: var(--sfe-surface) !important;
        --slds-c-icon-color-foreground-default: var(--sfe-text) !important;
        --slds-c-button-color-background: var(--sfe-surface) !important;
        --slds-c-button-text-color: var(--sfe-text) !important;
        --slds-c-button-color-border: var(--sfe-border) !important;
        --slds-c-button-stateful-color-background-selected: var(--sfe-accent) !important;
        --slds-c-button-stateful-text-color-selected: var(--sfe-accent-contrast) !important;
      }

      /* App Canvas, Global Header, Navigation & Console Tab Strips */
      html,
      body,
      .desktop,
      .viewport,
      .stage,
      .oneWorkspace,
      .workspaceManager,
      .navexWorkspaceManager,
      .slds-template__container,
      .slds-template_default,
      .oneCenterStage,
      .oneAlohaPage,
      .forceAlohaPage,
      .slds-brand-band,
      .slds-brand-band::before,
      .slds-brand-band::after {
        background: var(--sfe-bg) !important;
        background-color: var(--sfe-bg) !important;
        color: var(--sfe-text) !important;
      }

      header.slds-global-header_container,
      .slds-global-header,
      .oneHeader,
      one-app-nav-bar,
      .slds-context-bar,
      .oneConsoleNav,
      .navexConsoleTabContainer,
      .oneConsoleTabContainer,
      .oneWorkspaceNavigationTabs,
      .tabBarContainer {
        background: var(--sfe-surface) !important;
        background-color: var(--sfe-surface) !important;
        color: var(--sfe-text) !important;
        border-color: var(--sfe-border) !important;
      }

      /* Active vs. Inactive Console Tabs, Home Tab & Subtabs */
      .navexConsoleTabContainer li.tabItem,
      .oneConsoleTabContainer li.tabItem,
      li.slds-sub-tabs__item,
      .oneConsoleNav > .appNavItems,
      .navexConsoleNav > .appNavItems,
      .tabsetHeader .slds-context-bar__object-switcher,
      .slds-context-bar_tabs .slds-context-bar__object-switcher {
        background-color: var(--sfe-surface-alt) !important;
        color: var(--sfe-text-muted) !important;
        border-color: var(--sfe-border) !important;
      }
      html:not(.sfe-home-tab-active) .navexConsoleTabContainer li.tabItem.slds-is-active,
      html:not(.sfe-home-tab-active) .navexConsoleTabContainer li.tabItem.active,
      html:not(.sfe-home-tab-active) .oneConsoleTabContainer li.tabItem.slds-is-active,
      li.slds-sub-tabs__item.slds-is-active,
      li.slds-sub-tabs__item.slds-active {
        background-color: var(--sfe-surface) !important;
        color: var(--sfe-text) !important;
      }
      html.sfe-home-tab-active .navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]) li.tabItem,
      html.sfe-home-tab-active .oneConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]) li.tabItem {
        background-color: var(--sfe-surface-alt) !important;
        color: var(--sfe-text-muted) !important;
      }
      html.sfe-home-tab-active .oneConsoleNav > .appNavItems,
      html.sfe-home-tab-active .navexConsoleNav > .appNavItems,
      html.sfe-home-tab-active .sf-home-unified-tab,
      html.sfe-home-tab-active .tabsetHeader .slds-context-bar__object-switcher,
      html.sfe-home-tab-active .slds-context-bar_tabs .slds-context-bar__object-switcher {
        background-color: var(--sfe-surface) !important;
        color: var(--sfe-text) !important;
        --sf-tab-icon-color: var(--sfe-text) !important;
      }
      .navexConsoleTabContainer li.tabItem a,
      .oneConsoleTabContainer li.tabItem a,
      li.slds-sub-tabs__item a,
      one-app-nav-bar .slds-context-bar__label-action {
        color: inherit !important;
      }
      .oneConsoleNav .slds-context-bar__label-action,
      .tabsetHeader .slds-context-bar__label-action,
      .oneConsoleNav .selectedListItem a {
        color: inherit !important;
      }
      html.sfe-home-tab-active .oneConsoleNav .selectedListItem a,
      html.sfe-home-tab-active .tabsetHeader .slds-context-bar__object-switcher a,
      html.sfe-home-tab-active .oneConsoleNav > .appNavItems svg.sf-home-icon,
      html.sfe-home-tab-active .oneConsoleNav > .appNavItems svg.sf-home-icon path,
      html.sfe-home-tab-active .oneConsoleNav > .appNavItems .navMenu button svg,
      html.sfe-home-tab-active .oneConsoleNav > .appNavItems .navMenu button svg path {
        color: var(--sfe-text) !important;
        fill: var(--sfe-text) !important;
      }

      /* Global Search Button in Header */
      .slds-global-header .search-button,
      button.search-button,
      .forceSearchAssistant button.search-button {
        background-color: var(--sfe-input-bg) !important;
        color: var(--sfe-text-muted) !important;
        border-color: var(--sfe-border) !important;
      }

      /* Cards, Record Highlights, Sections, Modals, Tables & Menus */
      .slds-card,
      article.slds-card,
      .slds-page-header,
      .highlights.slds-page-header,
      .forceHighlightsPanel,
      .slds-modal__container > .slds-modal__content,
      .slds-popover,
      .slds-dropdown,
      .slds-listbox,
      .uiMenuList,
      .uiAutocompleteList,
      .listContent,
      .lookup__menu,
      .lookup__list,
      .slds-lookup__menu,
      .slds-lookup__list,
      [role="listbox"],
      .forceRecordLayout,
      .slds-box,
      .slds-tile,
      .slds-split-view,
      .slds-panel,
      .cuf-feedElement,
      .forceChatterFeedInner {
        background-color: var(--sfe-surface) !important;
        color: var(--sfe-text) !important;
        border-color: var(--sfe-border) !important;
      }

      /* Aura & SLDS Autocomplete / Lookup Dropdowns (Email Recipients, Lookups, Comboboxes) */
      .listContent .loadingIndicator,
      .listContent .loadingIndicator .background,
      .listContent .emptyListContent,
      .lookup__list,
      .lookup__item,
      .uiAutocompleteOption {
        background-color: var(--sfe-surface) !important;
        color: var(--sfe-text) !important;
      }
      .listContent :is(li, a, div, span, p, strong, b, lightning-formatted-text, lightning-formatted-email),
      .lookup__list :is(li, a, div, span, p, strong, b, lightning-formatted-text, lightning-formatted-email),
      .uiAutocompleteList :is(li, a, div, span, p, strong, b, lightning-formatted-text, lightning-formatted-email),
      .slds-dropdown :is(li, a, div, span, p, strong, b, lightning-formatted-text, lightning-formatted-email),
      .slds-listbox :is(li, a, div, span, p, strong, b, lightning-formatted-text, lightning-formatted-email),
      [role="listbox"] :is(li, a, div, span, p, strong, b, lightning-formatted-text, lightning-formatted-email),
      [role="option"] :is(a, div, span, p, strong, b, lightning-formatted-text, lightning-formatted-email),
      .primaryLabel,
      .mruName,
      .slds-lookup__result-text,
      .listContent .loadingIndicator .label {
        color: var(--sfe-text) !important;
      }
      .secondaryLabel,
      .mruDescription,
      .slds-lookup__result-meta,
      .slds-listbox__option-meta,
      .listContent .secondaryLabel,
      .lookup__list .secondaryLabel,
      [role="listbox"] .secondaryLabel,
      [role="listbox"] .slds-listbox__option-meta,
      [role="option"] .secondaryLabel,
      [role="option"] .slds-listbox__option-meta {
        color: var(--sfe-text-muted) !important;
      }
      .listContent :is(mark, .data-match),
      .lookup__list :is(mark, .data-match),
      .uiAutocompleteList :is(mark, .data-match),
      .slds-listbox :is(mark, .data-match) {
        background-color: var(--sfe-accent-tint) !important;
        color: var(--sfe-accent) !important;
      }
      .lookup__item:hover,
      .lookup__item.highlighted,
      .lookup__item.selected,
      .uiAutocompleteOption:hover,
      .uiAutocompleteOption.highlighted,
      .uiAutocompleteOption.selected,
      .slds-lookup__item-action:hover,
      .slds-listbox__option.slds-has-focus,
      [role="option"][aria-selected="true"] {
        background-color: var(--sfe-hover-bg) !important;
        color: var(--sfe-text) !important;
      }
      .slds-pill,
      .uiPill,
      .pillContainer .pill {
        background-color: var(--sfe-surface-alt) !important;
        color: var(--sfe-text) !important;
        border-color: var(--sfe-border) !important;
      }
      .slds-pill__label,
      .pillText,
      .uiPill .pillText {
        color: var(--sfe-text) !important;
      }

      .slds-popover_tooltip,
      .slds-popover--tooltip,
      lightning-primitive-bubble .slds-popover,
      lightning-primitive-bubble .slds-popover_tooltip,
      [role="tooltip"] .slds-popover,
      [role="tooltip"] .slds-popover_tooltip {
        background-color: var(--sfe-surface-alt) !important;
        color: var(--sfe-text) !important;
        border: 1px solid var(--sfe-border) !important;
      }
      .slds-popover_tooltip .slds-popover__body,
      .slds-popover--tooltip .slds-popover__body,
      lightning-primitive-bubble .slds-popover__body,
      [role="tooltip"] .slds-popover__body {
        color: var(--sfe-text) !important;
      }
      .slds-popover_tooltip::before,
      .slds-popover_tooltip::after,
      .slds-popover--tooltip::before,
      .slds-popover--tooltip::after {
        background-color: var(--sfe-surface-alt) !important;
      }

      .slds-modal__header,
      .slds-modal__footer,
      .slds-section__title,
      .slds-section__title-action,
      .test-id__section-header-container,
      .slds-table thead th,
      .slds-utility-bar,
      .oneUtilityBar {
        background-color: var(--sfe-surface-alt) !important;
        color: var(--sfe-text) !important;
        border-color: var(--sfe-border) !important;
      }

      .slds-table,
      .slds-table tbody tr,
      .slds-table td,
      .slds-table th {
        background-color: var(--sfe-surface) !important;
        color: var(--sfe-text) !important;
        border-color: var(--sfe-border) !important;
      }
      .slds-table tbody tr:hover > td,
      .slds-table tbody tr:hover > th,
      .slds-dropdown__item > a:hover,
      .slds-listbox__option:hover,
      [role="option"]:hover {
        background-color: var(--sfe-hover-bg) !important;
        color: var(--sfe-text) !important;
      }

      /* Inputs, Textareas, Comboboxes & Buttons */
      input.slds-input,
      textarea.slds-textarea,
      select.slds-select,
      .slds-combobox__input,
      .uiInput input,
      .uiInput textarea {
        background-color: var(--sfe-input-bg) !important;
        color: var(--sfe-text) !important;
        border-color: var(--sfe-border) !important;
      }
      .slds-button_neutral,
      .slds-button--neutral,
      .slds-button_outline-brand,
      .slds-button_icon-border,
      .slds-button--icon-border,
      .slds-button_icon-border-filled,
      .slds-button--icon-border-filled,
      .slds-button_icon-border-inverse,
      .slds-button_icon-more,
      lightning-button button.slds-button_neutral,
      lightning-button-icon button.slds-button_icon-border,
      lightning-button-icon button.slds-button_icon-border-filled,
      lightning-button-menu button.slds-button_icon-border,
      lightning-button-menu button.slds-button_icon-border-filled,
      runtime_platform_actions-action-renderer button.slds-button_neutral,
      .ql-toolbar button.slds-button {
        background-color: var(--sfe-surface) !important;
        color: var(--sfe-text) !important;
        border-color: var(--sfe-border) !important;
      }
      .slds-button_neutral:hover,
      .slds-button--neutral:hover,
      .slds-button_outline-brand:hover,
      .slds-button_icon-border:hover,
      .slds-button_icon-border-filled:hover,
      lightning-button button.slds-button_neutral:hover,
      lightning-button-icon button.slds-button_icon-border:hover,
      lightning-button-icon button.slds-button_icon-border-filled:hover,
      lightning-button-menu button.slds-button_icon-border:hover,
      lightning-button-menu button.slds-button_icon-border-filled:hover,
      .ql-toolbar button.slds-button:hover {
        background-color: var(--sfe-surface-alt) !important;
        color: var(--sfe-text) !important;
      }
      .slds-button_icon-container,
      .slds-button--icon-container,
      .slds-button_icon-bare,
      .slds-button--icon-bare,
      li.tabItem button.slds-button,
      li.slds-sub-tabs__item button.slds-button {
        background-color: transparent !important;
        border-color: transparent !important;
        color: var(--sfe-text-muted) !important;
      }
      .slds-button_icon-container:hover,
      .slds-button--icon-container:hover,
      .slds-button_icon-bare:hover,
      .slds-button--icon-bare:hover,
      li.tabItem button.slds-button:hover,
      li.slds-sub-tabs__item button.slds-button:hover {
        background-color: var(--sfe-hover-bg) !important;
        color: var(--sfe-text) !important;
      }
      .slds-button.slds-is-selected,
      .slds-button_icon-border.slds-is-selected,
      .slds-button--icon-border.slds-is-selected,
      .slds-button_icon-border-filled.slds-is-selected,
      .slds-button--icon-border-filled.slds-is-selected,
      .ql-toolbar button.ql-active,
      .ql-toolbar button.slds-is-selected,
      .ql-toolbar button[aria-pressed="true"],
      button.slds-button[aria-pressed="true"]:not(.slds-button_brand) {
        background-color: var(--sfe-accent) !important;
        color: var(--sfe-accent-contrast) !important;
        border-color: var(--sfe-accent) !important;
      }
      .slds-button.slds-is-selected svg,
      .slds-button.slds-is-selected svg.slds-button__icon,
      .ql-toolbar button.ql-active svg,
      .ql-toolbar button.slds-is-selected svg,
      .ql-toolbar button[aria-pressed="true"] svg,
      button.slds-button[aria-pressed="true"]:not(.slds-button_brand) svg {
        fill: var(--sfe-accent-contrast) !important;
        color: var(--sfe-accent-contrast) !important;
      }
      .slds-button.slds-is-selected .ql-stroke,
      .ql-toolbar button.ql-active .ql-stroke {
        stroke: var(--sfe-accent-contrast) !important;
      }
      .slds-button.slds-is-selected .ql-fill,
      .ql-toolbar button.ql-active .ql-fill {
        fill: var(--sfe-accent-contrast) !important;
      }
      .slds-button_brand,
      .slds-button--brand {
        background-color: var(--sfe-accent) !important;
        color: var(--sfe-accent-contrast) !important;
        border-color: var(--sfe-accent) !important;
      }
      button.slds-button:not(.sf-native-bookmark-btn) svg.slds-button__icon,
      .slds-button:not(.sf-native-bookmark-btn) svg.slds-button__icon,
      .ql-toolbar button svg,
      lightning-button-icon svg.slds-button__icon,
      .slds-icon-text-default {
        fill: currentColor !important;
      }

      /* Colored Salesforce entity icons (standard:*, custom:*, action:*) always use crisp white glyphs
         instead of falling back to --slds-g-color-neutral-base-100 (which maps to dark --sfe-surface) */
      lightning-icon[icon-name^="standard:"],
      lightning-icon[icon-name^="custom:"],
      lightning-icon[icon-name^="action:"],
      [class*="slds-icon-standard-"],
      [class*="slds-icon-custom-"],
      [class*="slds-icon-action-"] {
        --slds-c-icon-color-foreground: #ffffff !important;
        --sds-c-icon-color-foreground: #ffffff !important;
        --lwc-colorTextIconInverse: #ffffff !important;
      }

      /* Quill Rich Text Editor & SLDS Rich Text Toolbar/Canvas */
      .slds-rich-text-editor,
      .slds-rich-text-editor__toolbar,
      .ql-toolbar,
      .ql-toolbar.ql-snow {
        background-color: var(--sfe-surface-alt) !important;
        color: var(--sfe-text) !important;
        border-color: var(--sfe-border) !important;
      }
      .ql-container,
      .ql-editor,
      .slds-rich-text-editor__textarea {
        background-color: var(--sfe-input-bg) !important;
        color: var(--sfe-text) !important;
        border-color: var(--sfe-border) !important;
      }
      .ql-editor.ql-blank::before {
        color: var(--sfe-text-muted) !important;
      }
      .ql-snow .ql-picker,
      .ql-snow .ql-picker-label {
        color: var(--sfe-text) !important;
      }
      .ql-snow .ql-picker-options {
        background-color: var(--sfe-surface) !important;
        color: var(--sfe-text) !important;
        border-color: var(--sfe-border) !important;
      }
      .ql-snow .ql-stroke {
        stroke: currentColor !important;
      }
      .ql-snow .ql-fill {
        fill: currentColor !important;
      }

      /* Reports, Analytics, ARIA Grids & Classic-in-Lightning Containers */
      .reportOutput,
      .reportsReportBuilder,
      .reportsReportPage,
      .reports-container,
      .reportToolbar,
      .report-table-widget,
      .report-table-widget-container,
      .report-header,
      .report-chart-widget,
      [class*="report-chart" i],
      [class*="widget-container" i],
      .data-grid,
      .data-grid-table,
      .data-grid-table-row,
      .data-grid-table-cell,
      [role="grid"],
      [role="treegrid"],
      [role="row"],
      [role="gridcell"],
      [role="rowheader"],
      .wave-dashboard,
      .eclair-component,
      .analytics-container,
      .lightning-report,
      .bPageBlock,
      .pbBody,
      .list,
      .dataRow,
      .dataCell,
      .forcePageBlockSectionView,
      .forcePageBlockItem,
      .uiBlock,
      .slds-text-color_default {
        background-color: var(--sfe-surface) !important;
        color: var(--sfe-text) !important;
        border-color: var(--sfe-border) !important;
      }
      .data-grid-header-cell,
      [role="columnheader"],
      .headerRow th,
      .pbHeader,
      .pbTitle,
      .totalRow,
      .totalRow td,
      .grandTotal,
      .subTotal,
      .breakRow,
      .summaryRow {
        background-color: var(--sfe-surface-alt) !important;
        color: var(--sfe-text) !important;
        border-color: var(--sfe-border) !important;
      }
      :is(.data-grid-table-cell, .data-grid-header-cell, [role="gridcell"], [role="rowheader"], [role="columnheader"], .reportOutput, .dataRow, .totalRow, .grandTotal, .subTotal) :is(div, span, p, label, strong, b, td, th) {
        color: inherit !important;
      }
      :is(.data-grid-table-cell, .data-grid-header-cell, [role="gridcell"], [role="rowheader"], [role="columnheader"], .reportOutput, .dataRow, .totalRow) a:not(.slds-button) {
        color: var(--sfe-link) !important;
      }

      /* Links */
      a:not(.slds-button):not(.tabHeader):not(.slds-context-bar__label-action) {
        color: var(--sfe-link);
      }

      /* Chatter & Case Feed User Names, Email Senders, Links, Preambles & Timestamps */
      .cuf-feedElement,
      .forceChatterFeedInner,
      .cuf-feedItem,
      .cuf-feedItemHeader,
      .cuf-preamble,
      .cuf-preamble .uiOutputText,
      .preamble_left,
      .preamble_right,
      .cuf-additionalActorLink,
      .cuf-actorName,
      .cuf-commentHeader,
      .cuf-comment,
      .cuf-body,
      .forceChatterFeedBodyText,
      .cuf-emailMessage,
      .emailMessage,
      .emailHeader,
      .emailDetail,
      .emailSender,
      .fromName,
      .senderName,
      .slds-feed,
      .slds-post__header,
      .slds-post__content,
      .slds-comment__content,
      .cuf-feedElement :is(.cuf-feedItemHeader, .cuf-preamble, .preamble_left, .preamble_right, .cuf-additionalActorLink, .cuf-actorName, .cuf-emailMessage, .emailMessage, .emailHeader, .emailDetail, .emailSender, .fromName, .senderName, .slds-post__header, .slds-text-link_reset, .slds-text-heading_small, [class*="emailMessage" i], [class*="emailHeader" i], [class*="emailSender" i], [class*="senderName" i], [class*="fromName" i]),
      .forceChatterFeedInner :is(.cuf-feedItemHeader, .cuf-preamble, .preamble_left, .preamble_right, .cuf-additionalActorLink, .cuf-actorName, .cuf-emailMessage, .emailMessage, .emailHeader, .emailDetail, .emailSender, .fromName, .senderName, .slds-post__header, .slds-text-link_reset, .slds-text-heading_small, [class*="emailMessage" i], [class*="emailHeader" i], [class*="emailSender" i], [class*="senderName" i], [class*="fromName" i]) {
        color: var(--sfe-text) !important;
      }
      .cuf-feedElement :is(.cuf-feedItemHeader, .cuf-preamble, .preamble_left, .preamble_right, .cuf-additionalActorLink, .cuf-actorName, .cuf-emailMessage, .emailMessage, .emailHeader, .emailSender, .fromName, .senderName, .slds-post__header, [class*="emailHeader" i], [class*="emailSender" i], [class*="senderName" i], [class*="fromName" i]) :is(span, b, strong, p, h1, h2, h3, h4, .uiOutputText, lightning-formatted-text):not(.cuf-entityAdditionalLabel),
      .forceChatterFeedInner :is(.cuf-feedItemHeader, .cuf-preamble, .preamble_left, .preamble_right, .cuf-additionalActorLink, .cuf-actorName, .cuf-emailMessage, .emailMessage, .emailHeader, .emailSender, .fromName, .senderName, .slds-post__header, [class*="emailHeader" i], [class*="emailSender" i], [class*="senderName" i], [class*="fromName" i]) :is(span, b, strong, p, h1, h2, h3, h4, .uiOutputText, lightning-formatted-text):not(.cuf-entityAdditionalLabel) {
        color: inherit !important;
      }
      /* Feed body & comment content links stay accent/link colored */
      .cuf-body a:not(.slds-button),
      .forceChatterFeedBodyText a:not(.slds-button),
      .slds-post__content a:not(.slds-button),
      .slds-comment__content a:not(.slds-button),
      .slds-timeline a:not(.slds-button),
      lightning-formatted-email,
      lightning-formatted-email a {
        color: var(--sfe-link) !important;
      }
      /* Feed actor/user names and email sender names match each other in primary text color (like native SF) */
      .cuf-feedItemHeader a:not(.slds-button):not(.cuf-timestamp):not(.compactTimeStamp),
      .cuf-preamble a:not(.slds-button):not(.cuf-timestamp):not(.compactTimeStamp),
      .cuf-actorName a:not(.slds-button),
      .cuf-commentHeader a:not(.slds-button):not(.cuf-timestamp):not(.compactTimeStamp),
      .cuf-feedElement a.cuf-entityLink:not(.compactTimeStamp):not(.cuf-timestamp),
      .forceChatterFeedInner a.cuf-entityLink:not(.compactTimeStamp):not(.cuf-timestamp),
      .cuf-feedElement a.slds-text-link_reset,
      .forceChatterFeedInner a.slds-text-link_reset,
      .cuf-feedElement button.slds-button_reset,
      .forceChatterFeedInner button.slds-button_reset,
      .slds-post__header a:not(.slds-button),
      .slds-post__header button.slds-button_reset {
        color: var(--sfe-text) !important;
      }
      .cuf-feedItemHeader a:not(.slds-button):not(.cuf-timestamp):not(.compactTimeStamp) :is(span, .uiOutputText, b, strong):not(.cuf-entityAdditionalLabel),
      .cuf-preamble a:not(.slds-button):not(.cuf-timestamp):not(.compactTimeStamp) :is(span, .uiOutputText, b, strong):not(.cuf-entityAdditionalLabel),
      .cuf-actorName a:not(.slds-button) :is(span, .uiOutputText, b, strong):not(.cuf-entityAdditionalLabel),
      .cuf-commentHeader a:not(.slds-button):not(.cuf-timestamp):not(.compactTimeStamp) :is(span, .uiOutputText, b, strong):not(.cuf-entityAdditionalLabel),
      .cuf-feedElement a.cuf-entityLink:not(.compactTimeStamp):not(.cuf-timestamp) :is(span, .uiOutputText, b, strong):not(.cuf-entityAdditionalLabel),
      .forceChatterFeedInner a.cuf-entityLink:not(.compactTimeStamp):not(.cuf-timestamp) :is(span, .uiOutputText, b, strong):not(.cuf-entityAdditionalLabel),
      .cuf-feedElement button.slds-button_reset :is(span, .uiOutputText, b, strong):not(.cuf-entityAdditionalLabel),
      .forceChatterFeedInner button.slds-button_reset :is(span, .uiOutputText, b, strong):not(.cuf-entityAdditionalLabel),
      .slds-post__header a:not(.slds-button) :is(span, b, strong):not(.cuf-entityAdditionalLabel),
      .slds-post__header button.slds-button_reset :is(span, b, strong):not(.cuf-entityAdditionalLabel) {
        color: inherit !important;
      }
      .cuf-feedItemHeader a:not(.slds-button):not(.cuf-timestamp):not(.compactTimeStamp):hover,
      .cuf-preamble a:not(.slds-button):not(.cuf-timestamp):not(.compactTimeStamp):hover,
      .cuf-actorName a:not(.slds-button):hover,
      .cuf-commentHeader a:not(.slds-button):not(.cuf-timestamp):not(.compactTimeStamp):hover,
      .cuf-feedElement a.cuf-entityLink:not(.compactTimeStamp):not(.cuf-timestamp):hover,
      .forceChatterFeedInner a.cuf-entityLink:not(.compactTimeStamp):not(.cuf-timestamp):hover,
      .cuf-feedElement button.slds-button_reset:hover,
      .forceChatterFeedInner button.slds-button_reset:hover,
      .slds-post__header a:not(.slds-button):hover,
      .slds-post__header button.slds-button_reset:hover {
        color: var(--sfe-link) !important;
      }
      .cuf-entityAdditionalLabel,
      .cuf-feedElement .cuf-entityAdditionalLabel,
      .forceChatterFeedInner .cuf-entityAdditionalLabel,
      .cuf-entityLink .cuf-entityAdditionalLabel,
      .cuf-preamble .cuf-entityAdditionalLabel,
      .cuf-feedElement a.cuf-entityLink .cuf-entityAdditionalLabel {
        color: var(--sfe-accent) !important;
      }
      .cuf-timestamp,
      .cuf-timestamp a,
      .compactTimeStamp,
      a.compactTimeStamp,
      a.compactTimeStamp .uiOutputText,
      .cuf-feedElement time,
      .slds-post__header time,
      .slds-comment__content time {
        color: var(--sfe-text-muted) !important;
      }

      /* Code Blocks & Preformatted Text */
      pre,
      code,
      kbd,
      samp,
      pre.ql-syntax,
      .ql-syntax,
      .slds-text-longform pre,
      .slds-text-longform code,
      .slds-rich-text-editor__output pre,
      .slds-rich-text-editor__output code,
      .forceOutputRichText pre,
      .forceOutputRichText code,
      .uiOutputRichText pre,
      .uiOutputRichText code,
      .outputRichText pre,
      .outputRichText code {
        background-color: var(--sfe-surface-alt) !important;
        color: var(--sfe-text) !important;
        border: 1px solid var(--sfe-border) !important;
      }
      pre,
      pre.ql-syntax,
      .slds-rich-text-editor__output pre,
      .forceOutputRichText pre,
      .uiOutputRichText pre,
      .outputRichText pre {
        white-space: pre-wrap !important;
        overflow-wrap: break-word !important;
      }
      .slds-rich-text-editor__output code,
      .forceOutputRichText code,
      .uiOutputRichText code,
      .outputRichText code {
        white-space: pre-wrap !important;
      }
      pre code {
        border: none !important;
        background: transparent !important;
      }

      /* Service Cloud Chat & Messaging Session Readability */
      .slds-chat-message__text_outbound,
      .slds-chat-listitem_outbound .slds-chat-message__text,
      .slds-chat-message__text_outbound-agent {
        background-color: var(--sfe-accent) !important;
        color: var(--sfe-accent-contrast) !important;
        border: none !important;
      }
      .slds-chat-message__text_outbound :is(span, p, div, a, strong, b, em),
      .slds-chat-listitem_outbound .slds-chat-message__text :is(span, p, div, a, strong, b, em) {
        color: var(--sfe-accent-contrast) !important;
      }
      .slds-chat-message__text_inbound,
      .slds-chat-listitem_inbound .slds-chat-message__text {
        background-color: var(--sfe-surface-alt) !important;
        color: var(--sfe-text) !important;
        border: 1px solid var(--sfe-border) !important;
      }
      .slds-chat-message__meta,
      .slds-chat-event,
      .slds-chat-event__body,
      .slds-chat-bookend {
        background-color: transparent !important;
        color: var(--sfe-text-muted) !important;
      }
    `;

    if (isDark) {
      css += `
        /* Dark-mode readability overrides for rich-text & legacy hardcoded black text */
        .slds-form-element__label,
        .test-id__field-label,
        .slds-text-title,
        .slds-text-title_caps,
        .slds-text-color_weak {
          color: var(--sfe-text-muted) !important;
        }
        .slds-form-element__static,
        .test-id__field-value,
        .slds-page-header__title,
        .slds-card__header-title,
        .forceOutputRichText,
        .uiOutputRichText,
        .outputRichText,
        knowledgeui-output-rich-text,
        .slds-rich-text-editor__output {
          color: var(--sfe-text) !important;
        }
        .forceOutputRichText :is(p, span, div, ul, ol, li, dl, dt, dd, blockquote, td, th, strong, b, em, i, h1, h2, h3, h4, h5, h6),
        .uiOutputRichText :is(p, span, div, ul, ol, li, dl, dt, dd, blockquote, td, th, strong, b, em, i, h1, h2, h3, h4, h5, h6),
        .outputRichText :is(p, span, div, ul, ol, li, dl, dt, dd, blockquote, td, th, strong, b, em, i, h1, h2, h3, h4, h5, h6),
        knowledgeui-output-rich-text :is(p, span, div, ul, ol, li, dl, dt, dd, blockquote, td, th, strong, b, em, i, h1, h2, h3, h4, h5, h6),
        .slds-rich-text-editor__output :is(p, span, div, ul, ol, li, dl, dt, dd, blockquote, td, th, strong, b, em, i, h1, h2, h3, h4, h5, h6) {
          color: inherit !important;
          background-color: transparent !important;
        }
        :is(.forceOutputRichText, .uiOutputRichText, .outputRichText, knowledgeui-output-rich-text, .slds-rich-text-editor__output) div[style*="background-color"] {
          background-color: var(--sfe-surface-alt) !important;
          color: var(--sfe-text) !important;
        }
        :is(.forceOutputRichText, .uiOutputRichText, .outputRichText, knowledgeui-output-rich-text, .slds-rich-text-editor__output) a:not(.slds-button) {
          color: var(--sfe-link) !important;
        }

        /* Inline hardcoded black/dark text overrides across legacy SF components & reports */
        [style*="color: #181818" i],
        [style*="color:#181818" i],
        [style*="color: #080707" i],
        [style*="color:#080707" i],
        [style*="color: #000" i],
        [style*="color:#000" i],
        [style*="color: black" i],
        [style*="color: rgb(0, 0, 0)" i],
        [style*="color: rgb(24, 24, 24)" i],
        [style*="color: rgb(22, 50, 92)" i],
        [style*="color: #16325c" i],
        [style*="color: #3e3e3c" i] {
          color: var(--sfe-text) !important;
        }

        /* Dark-mode readability for Salesforce Analytics/Report rasterized <canvas> charts */
        .salesforce-chart canvas,
        .chart-widget-container canvas,
        .wave-chart-rendered canvas {
          filter: invert(0.88) hue-rotate(180deg) !important;
        }
        .grid-layout,
        .chart-widget-container,
        .metrics-widget,
        .settings-footer-widget {
          background-color: var(--sfe-surface) !important;
          color: var(--sfe-text) !important;
        }

        /* Preserve dark readable text inside yellow inline-styled warning callouts (e.g. #FFFFCD), never matching white #FFFFFF / rgb(255, 255, 255) and never redefining --sfe-text */
        div[style*="background-color: #ffffc" i],
        div[style*="background-color:#ffffc" i],
        div[style*="background-color: #ffffd" i],
        div[style*="background-color:#ffffd" i],
        div[style*="background-color: #ffffe" i],
        div[style*="background-color:#ffffe" i],
        div[style*="background-color: rgb(255, 255, 19" i],
        div[style*="background-color: rgb(255, 255, 20" i],
        div[style*="background-color: rgb(255, 255, 21" i],
        div[style*="background-color: rgb(255, 255, 22" i] {
          color: #181818 !important;
          --lwc-colorTextDefault: #181818 !important;
        }
        div[style*="background-color: #ffffc" i] .uiOutputText,
        div[style*="background-color:#ffffc" i] .uiOutputText,
        div[style*="background-color: #ffffd" i] .uiOutputText,
        div[style*="background-color:#ffffd" i] .uiOutputText,
        div[style*="background-color: #ffffe" i] .uiOutputText,
        div[style*="background-color:#ffffe" i] .uiOutputText,
        div[style*="background-color: rgb(255, 255, 19" i] .uiOutputText,
        div[style*="background-color: rgb(255, 255, 20" i] .uiOutputText,
        div[style*="background-color: rgb(255, 255, 21" i] .uiOutputText,
        div[style*="background-color: rgb(255, 255, 22" i] .uiOutputText {
          color: #181818 !important;
        }
      `;
    }

    RULES_CACHE.set(cacheKey, css);
    return css;
  }

  function generateMainThemeCSS(settings) {
    const t = resolveActiveTheme(settings);
    if (!t) return '';
    return generateThemeTokensCSS(settings) + '\n' + generateThemeRulesCSS(t.mode, t.applyToNavigation);
  }

  const SHADOW_CSS_CACHE = new Map();

  /**
   * Shadow DOM stylesheet using inherited --sfe-* custom properties!
   * Works cleanly inside Constructable CSSStyleSheet (adoptedStyleSheets) across ALL ShadowRoots
   * without setting opaque backgrounds on generic :host elements.
   */
  function generateShadowThemeCSS(mode) {
    if (mode !== 'dark' && mode !== 'light') return '';
    if (SHADOW_CSS_CACHE.has(mode)) return SHADOW_CSS_CACHE.get(mode);
    let css = `
      .slds-card,
      article.slds-card,
      .highlights.slds-page-header,
      .slds-page-header,
      .slds-popover,
      .slds-dropdown,
      .slds-listbox,
      .listContent,
      .lookup__menu,
      .lookup__list,
      .uiAutocompleteList,
      [role="listbox"],
      .slds-modal__content,
      .slds-box,
      .slds-panel,
      .slds-split-view,
      search_dialog-assistant-dialog,
      search_dialog-instant-results-list,
      search_dialog-assistant-dialog-help-panel,
      search_assistant-assistant-dialog,
      search_assistant-content-container,
      search_assistant-instant-results-list,
      search_assistant-empty-state,
      search_assistant-preview,
      .forceSearchAssistantDialog {
        background-color: var(--sfe-surface) !important;
        color: var(--sfe-text) !important;
        border-color: var(--sfe-border) !important;
      }

      .slds-popover_tooltip,
      .slds-popover--tooltip,
      :host(lightning-primitive-bubble) .slds-popover,
      :host([role="tooltip"]) .slds-popover {
        background-color: var(--sfe-surface-alt) !important;
        color: var(--sfe-text) !important;
        border: 1px solid var(--sfe-border) !important;
      }
      .slds-popover_tooltip .slds-popover__body,
      .slds-popover--tooltip .slds-popover__body,
      :host(lightning-primitive-bubble) .slds-popover__body,
      :host([role="tooltip"]) .slds-popover__body {
        color: var(--sfe-text) !important;
      }
      .slds-popover_tooltip::before,
      .slds-popover_tooltip::after,
      .slds-popover--tooltip::before,
      .slds-popover--tooltip::after {
        background-color: var(--sfe-surface-alt) !important;
      }

      .slds-section__title,
      .slds-section__title-action,
      .test-id__section-header-container,
      .slds-modal__header,
      .slds-modal__footer,
      .slds-table thead th {
        background-color: var(--sfe-surface-alt) !important;
        color: var(--sfe-text) !important;
        border-color: var(--sfe-border) !important;
      }

      .slds-table,
      .slds-table tbody tr,
      .slds-table td,
      .slds-table th {
        background-color: var(--sfe-surface) !important;
        color: var(--sfe-text) !important;
        border-color: var(--sfe-border) !important;
      }

      /* Strictly scope hover highlight to actual selectable items (never generic :host!) */
      :host(lightning-base-combobox-item:hover),
      :host(search_dialog-instant-result-item:hover),
      :host(search_assistant-instant-result-item:hover),
      :host(force-search-instant-result-item:hover),
      .slds-listbox__option:hover,
      .slds-dropdown__item > a:hover,
      [role="option"]:hover,
      .slds-table tbody tr:hover > td,
      .slds-table tbody tr:hover > th {
        background-color: var(--sfe-hover-bg) !important;
        color: var(--sfe-text) !important;
      }
      .listContent :is(li, a, div, span, p, strong, b, lightning-formatted-text, lightning-formatted-email),
      .lookup__list :is(li, a, div, span, p, strong, b, lightning-formatted-text, lightning-formatted-email),
      .slds-dropdown :is(li, a, div, span, p, strong, b, lightning-formatted-text, lightning-formatted-email),
      .slds-listbox :is(li, a, div, span, p, strong, b, lightning-formatted-text, lightning-formatted-email),
      [role="listbox"] :is(li, a, div, span, p, strong, b, lightning-formatted-text, lightning-formatted-email),
      [role="option"] :is(a, div, span, p, strong, b, lightning-formatted-text, lightning-formatted-email),
      .primaryLabel,
      .mruName,
      .slds-lookup__result-text {
        color: var(--sfe-text) !important;
      }
      .secondaryLabel,
      .mruDescription,
      .slds-lookup__result-meta,
      .slds-listbox__option-meta,
      [role="listbox"] .secondaryLabel,
      [role="listbox"] .slds-listbox__option-meta {
        color: var(--sfe-text-muted) !important;
      }
      .slds-pill,
      .uiPill {
        background-color: var(--sfe-surface-alt) !important;
        color: var(--sfe-text) !important;
        border-color: var(--sfe-border) !important;
      }
      .slds-pill__label,
      .pillText {
        color: var(--sfe-text) !important;
      }

      input.slds-input,
      textarea.slds-textarea,
      select.slds-select,
      .slds-combobox__input,
      input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]) {
        background-color: var(--sfe-input-bg) !important;
        color: var(--sfe-text) !important;
        border-color: var(--sfe-border) !important;
      }

      .slds-button_neutral,
      .slds-button--neutral,
      .slds-button_outline-brand,
      .slds-button_icon-border,
      .slds-button--icon-border,
      .slds-button_icon-border-filled,
      .slds-button--icon-border-filled,
      .slds-button_icon-border-inverse,
      .slds-button_icon-more,
      lightning-button button.slds-button_neutral,
      lightning-button-icon button.slds-button_icon-border,
      lightning-button-icon button.slds-button_icon-border-filled,
      lightning-button-menu button.slds-button_icon-border,
      lightning-button-menu button.slds-button_icon-border-filled,
      runtime_platform_actions-action-renderer button.slds-button_neutral,
      .ql-toolbar button.slds-button {
        background-color: var(--sfe-surface) !important;
        color: var(--sfe-text) !important;
        border-color: var(--sfe-border) !important;
      }
      .slds-button_neutral:hover,
      .slds-button--neutral:hover,
      .slds-button_outline-brand:hover,
      .slds-button_icon-border:hover,
      .slds-button_icon-border-filled:hover,
      lightning-button button.slds-button_neutral:hover,
      lightning-button-icon button.slds-button_icon-border:hover,
      lightning-button-icon button.slds-button_icon-border-filled:hover,
      lightning-button-menu button.slds-button_icon-border:hover,
      lightning-button-menu button.slds-button_icon-border-filled:hover,
      .ql-toolbar button.slds-button:hover {
        background-color: var(--sfe-surface-alt) !important;
        color: var(--sfe-text) !important;
      }
      .slds-button_icon-container,
      .slds-button--icon-container,
      .slds-button_icon-bare,
      .slds-button--icon-bare,
      li.tabItem button.slds-button,
      li.slds-sub-tabs__item button.slds-button {
        background-color: transparent !important;
        border-color: transparent !important;
        color: var(--sfe-text-muted) !important;
      }
      .slds-button_icon-container:hover,
      .slds-button--icon-container:hover,
      .slds-button_icon-bare:hover,
      .slds-button--icon-bare:hover,
      li.tabItem button.slds-button:hover,
      li.slds-sub-tabs__item button.slds-button:hover {
        background-color: var(--sfe-hover-bg) !important;
        color: var(--sfe-text) !important;
      }
      .slds-button.slds-is-selected,
      .slds-button_icon-border.slds-is-selected,
      .slds-button--icon-border.slds-is-selected,
      .slds-button_icon-border-filled.slds-is-selected,
      .slds-button--icon-border-filled.slds-is-selected,
      .ql-toolbar button.ql-active,
      .ql-toolbar button.slds-is-selected,
      .ql-toolbar button[aria-pressed="true"],
      button.slds-button[aria-pressed="true"]:not(.slds-button_brand) {
        background-color: var(--sfe-accent) !important;
        color: var(--sfe-accent-contrast) !important;
        border-color: var(--sfe-accent) !important;
      }
      .slds-button.slds-is-selected svg,
      .slds-button.slds-is-selected svg.slds-button__icon,
      .ql-toolbar button.ql-active svg,
      .ql-toolbar button.slds-is-selected svg,
      .ql-toolbar button[aria-pressed="true"] svg,
      button.slds-button[aria-pressed="true"]:not(.slds-button_brand) svg {
        fill: var(--sfe-accent-contrast) !important;
        color: var(--sfe-accent-contrast) !important;
      }
      .slds-button.slds-is-selected .ql-stroke,
      .ql-toolbar button.ql-active .ql-stroke {
        stroke: var(--sfe-accent-contrast) !important;
      }
      .slds-button.slds-is-selected .ql-fill,
      .ql-toolbar button.ql-active .ql-fill {
        fill: var(--sfe-accent-contrast) !important;
      }
      .slds-button_brand,
      .slds-button--brand {
        background-color: var(--sfe-accent) !important;
        color: var(--sfe-accent-contrast) !important;
        border-color: var(--sfe-accent) !important;
      }
      button.slds-button:not(.sf-native-bookmark-btn) svg.slds-button__icon,
      .slds-button:not(.sf-native-bookmark-btn) svg.slds-button__icon,
      .ql-toolbar button svg,
      lightning-button-icon svg.slds-button__icon,
      .slds-icon-text-default {
        fill: currentColor !important;
      }

      :host(lightning-icon[icon-name^="standard:"]),
      :host(lightning-icon[icon-name^="custom:"]),
      :host(lightning-icon[icon-name^="action:"]),
      :host([class*="slds-icon-standard-"]),
      :host([class*="slds-icon-custom-"]),
      :host([class*="slds-icon-action-"]),
      lightning-icon[icon-name^="standard:"],
      lightning-icon[icon-name^="custom:"],
      lightning-icon[icon-name^="action:"] {
        --slds-c-icon-color-foreground: #ffffff !important;
        --sds-c-icon-color-foreground: #ffffff !important;
        --lwc-colorTextIconInverse: #ffffff !important;
      }

      /* Quill Rich Text Editor & Reports in Shadow DOM */
      .slds-rich-text-editor,
      .slds-rich-text-editor__toolbar,
      .ql-toolbar,
      .ql-toolbar.ql-snow,
      .data-grid-header-cell,
      [role="columnheader"] {
        background-color: var(--sfe-surface-alt) !important;
        color: var(--sfe-text) !important;
        border-color: var(--sfe-border) !important;
      }
      .ql-container,
      .ql-editor,
      .slds-rich-text-editor__textarea {
        background-color: var(--sfe-input-bg) !important;
        color: var(--sfe-text) !important;
        border-color: var(--sfe-border) !important;
      }
      .reportOutput,
      .reportsReportBuilder,
      .reportsReportPage,
      .reportToolbar,
      .report-table-widget,
      .report-table-widget-container,
      .report-chart-widget,
      [class*="report-chart" i],
      [class*="widget-container" i],
      .data-grid,
      .data-grid-table,
      .data-grid-table-row,
      .data-grid-table-cell,
      [role="grid"],
      [role="treegrid"],
      [role="row"],
      [role="gridcell"],
      [role="rowheader"],
      .analytics-container,
      .eclair-component,
      .slds-text-color_default {
        background-color: var(--sfe-surface) !important;
        color: var(--sfe-text) !important;
        border-color: var(--sfe-border) !important;
      }
      :is(.data-grid-table-cell, .data-grid-header-cell, [role="gridcell"], [role="rowheader"], [role="columnheader"], .reportOutput) :is(div, span, p, label, strong, b, td, th) {
        color: inherit !important;
      }
      :is(.data-grid-table-cell, .data-grid-header-cell, [role="gridcell"], [role="rowheader"], [role="columnheader"], .reportOutput) a:not(.slds-button) {
        color: var(--sfe-link) !important;
      }

      a:not(.slds-button):not(.tabHeader):not([role="tab"]) {
        color: var(--sfe-link);
      }
      .slds-feed,
      .slds-post__header,
      .slds-comment,
      .emailMessage,
      .emailHeader,
      .emailSender,
      .fromName,
      .senderName,
      .slds-text-link_reset,
      [class*="emailHeader" i],
      [class*="emailSender" i],
      [class*="senderName" i],
      [class*="fromName" i] {
        color: var(--sfe-text) !important;
      }
      :is(.slds-post__header, .emailHeader, .emailSender, .fromName, .senderName, [class*="emailHeader" i], [class*="emailSender" i], [class*="senderName" i], [class*="fromName" i]) :is(span, b, strong, p, h1, h2, h3, h4) {
        color: inherit !important;
      }
      .slds-post__header a:not(.slds-button),
      .slds-post__header a.slds-text-link_reset,
      .slds-post__header button.slds-button_reset {
        color: var(--sfe-text) !important;
      }
      .slds-post__header a:not(.slds-button):hover,
      .slds-post__header button.slds-button_reset:hover {
        color: var(--sfe-link) !important;
      }
      .slds-post__content a:not(.slds-button),
      .slds-comment__content a:not(.slds-button),
      .slds-timeline a:not(.slds-button),
      lightning-formatted-email,
      lightning-formatted-email a {
        color: var(--sfe-link) !important;
      }
      .slds-post__header a:not(.slds-button) :is(span, b, strong),
      .slds-post__header button.slds-button_reset :is(span, b, strong),
      .slds-post__content a:not(.slds-button) :is(span, b, strong),
      .slds-comment__content a:not(.slds-button) :is(span, b, strong),
      .slds-timeline a:not(.slds-button) :is(span, b, strong) {
        color: inherit !important;
      }

      .data-match,
      mark {
        background-color: var(--sfe-accent-tint) !important;
        color: var(--sfe-accent) !important;
      }

      pre,
      code,
      kbd,
      pre.ql-syntax,
      [part="formatted-rich-text"] pre,
      [part="formatted-rich-text"] code {
        background-color: var(--sfe-surface-alt) !important;
        color: var(--sfe-text) !important;
        border: 1px solid var(--sfe-border) !important;
      }
      pre,
      pre.ql-syntax,
      [part="formatted-rich-text"] pre,
      [part="formatted-rich-text"] code {
        white-space: pre-wrap !important;
        overflow-wrap: break-word !important;
      }
      pre code,
      [part="formatted-rich-text"] pre code {
        border: none !important;
        background: transparent !important;
      }

      /* Service Cloud Chat & Messaging Bubbles in Shadow DOM */
      .slds-chat-message__text_outbound,
      .slds-chat-listitem_outbound .slds-chat-message__text,
      .slds-chat-message__text_outbound-agent {
        background-color: var(--sfe-accent) !important;
        color: var(--sfe-accent-contrast) !important;
        border: none !important;
      }
      .slds-chat-message__text_outbound :is(span, p, div, a, strong, b, em),
      .slds-chat-listitem_outbound .slds-chat-message__text :is(span, p, div, a, strong, b, em) {
        color: var(--sfe-accent-contrast) !important;
      }
      .slds-chat-message__text_inbound,
      .slds-chat-listitem_inbound .slds-chat-message__text {
        background-color: var(--sfe-surface-alt) !important;
        color: var(--sfe-text) !important;
        border: 1px solid var(--sfe-border) !important;
      }
      .slds-chat-message__meta,
      .slds-chat-message__meta :is(span, p, time, b) {
        color: var(--sfe-text-muted) !important;
      }
    `;

    if (mode === 'dark') {
      css += `
        .slds-form-element__label,
        .test-id__field-label,
        .slds-text-color_weak,
        .slds-page-header__name-meta {
          color: var(--sfe-text-muted) !important;
        }
        .slds-form-element__static,
        .test-id__field-value,
        .fieldComponent,
        .slds-page-header__title,
        .slds-card__header-title,
        [part="formatted-rich-text"],
        .outputRichText,
        .slds-rich-text-editor__output,
        :host(knowledgeui-output-rich-text) {
          color: var(--sfe-text) !important;
        }
        [part="formatted-rich-text"] :is(p, span, div, ul, ol, li, dl, dt, dd, blockquote, td, th, strong, b, em, i, h1, h2, h3, h4, h5, h6),
        .outputRichText :is(p, span, div, ul, ol, li, dl, dt, dd, blockquote, td, th, strong, b, em, i, h1, h2, h3, h4, h5, h6),
        .slds-rich-text-editor__output :is(p, span, div, ul, ol, li, dl, dt, dd, blockquote, td, th, strong, b, em, i, h1, h2, h3, h4, h5, h6) {
          color: inherit !important;
          background-color: transparent !important;
        }
        :is([part="formatted-rich-text"], .outputRichText, .slds-rich-text-editor__output) div[style*="background-color"] {
          background-color: var(--sfe-surface-alt) !important;
          color: var(--sfe-text) !important;
        }
        :is([part="formatted-rich-text"], .outputRichText, .slds-rich-text-editor__output) a:not(.slds-button) {
          color: var(--sfe-link) !important;
        }
        [style*="color: #181818" i],
        [style*="color:#181818" i],
        [style*="color: #080707" i],
        [style*="color:#080707" i],
        [style*="color: #000" i],
        [style*="color:#000" i],
        [style*="color: black" i],
        [style*="color: rgb(0, 0, 0)" i],
        [style*="color: rgb(24, 24, 24)" i],
        [style*="color: rgb(22, 50, 92)" i],
        [style*="color: #16325c" i],
        [style*="color: #3e3e3c" i] {
          color: var(--sfe-text) !important;
        }
      `;
    }

    SHADOW_CSS_CACHE.set(mode, css);
    return css;
  }

  /**
   * Stylesheet injected into same-origin iframes (e.g. Visualforce / Reports / HTML email bodies).
   */
  function generateIframeThemeCSS(settings) {
    const t = resolveActiveTheme(settings);
    if (!t || !t.isFullPalette) return '';
    return `
      ${generateMainThemeCSS(settings)}
      html:not(:has(.navexWorkspaceManager)):not(:has(.oneWorkspace)),
      html:not(:has(.navexWorkspaceManager)):not(:has(.oneWorkspace)) body,
      #bodyCell,
      .bodyDiv,
      #contentWrapper {
        background-color: var(--sfe-surface) !important;
        color: var(--sfe-text) !important;
      }
    `;
  }

  global.SFEThemes = {
    THEME_SCHEMA_VERSION,
    BUILTIN_THEMES,
    normalizeHex,
    hexToRgb,
    rgbToHex,
    hexToRgba,
    mixHex,
    getRelativeLuminance,
    getRgbLuminance,
    getRgbContrastRatio,
    parseCssColorToRgb,
    getContrastColor,
    getContrastRatio,
    derivePaletteFromSeed,
    slugifyThemeId,
    validateAndNormalizeTheme,
    normalizeThemesConfig,
    getAllThemes,
    resolveThemeById,
    enrichThemeTokens,
    resolveActiveTheme,
    generatePreloadCSS,
    generateThemeTokensCSS,
    generateThemeRulesCSS,
    generateMainThemeCSS,
    generateShadowThemeCSS,
    generateIframeThemeCSS
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
  /* @sfe-themes-end */

  const isTopWindow = window === window.top;
  const api = typeof browser !== 'undefined' ? browser : chrome;

  const GIF_PARROT = api?.runtime?.getURL ? api.runtime.getURL('parrot.gif') : 'parrot.gif';
  const GIF_NYAN = api?.runtime?.getURL ? api.runtime.getURL('nyan.gif') : 'nyan.gif';
  const GIF_CAT = 'https://media.giphy.com/media/unQ3IJU2RG7DO/giphy.gif';
  const GIF_SPINNER = '';
  const ThemeEngine = window.SFEThemes;

  const DEFAULT_KEYBINDS = {
    enabled: true,
    prevWorkspace: 'Ctrl+Shift+BracketLeft',
    nextWorkspace: 'Ctrl+Shift+BracketRight',
    prevSubtab: 'Ctrl+Alt+BracketLeft',
    nextSubtab: 'Ctrl+Alt+BracketRight',
    reorderTabLeft: 'Ctrl+Alt+Comma',
    reorderTabRight: 'Ctrl+Alt+Period',
    promoteSubtab: 'Ctrl+Shift+Backslash',
    moveTabPrevWorkspace: 'Ctrl+Shift+Comma',
    moveTabNextWorkspace: 'Ctrl+Shift+Period',
    closeCurrentTab: 'Ctrl+Shift+Backspace'
  };

  function normalizeKeybinds(rawKeybinds) {
    const res = Object.assign({}, DEFAULT_KEYBINDS);
    if (!rawKeybinds || typeof rawKeybinds !== 'object') return res;
    if (rawKeybinds.enabled !== undefined) res.enabled = rawKeybinds.enabled !== false;
    if (
      rawKeybinds.prevWorkspace === 'Alt+BracketLeft' &&
      rawKeybinds.nextWorkspace === 'Alt+BracketRight' &&
      rawKeybinds.promoteSubtab === 'Alt+ArrowUp' &&
      rawKeybinds.closeCurrentTab === 'Alt+Shift+KeyW'
    ) {
      return res;
    }
    for (const k of Object.keys(DEFAULT_KEYBINDS)) {
      if (k === 'enabled') continue;
      if (typeof rawKeybinds[k] === 'string') res[k] = rawKeybinds[k].trim();
    }
    return res;
  }

  const DEFAULT_TURBO_SETTINGS = {
    workspaceContainment: true,
    instantUi: true,
    blockTelemetry: true,
    idleGovernor: true
  };

  function normalizeTurboSettings(rawTurbo) {
    if (!rawTurbo || typeof rawTurbo !== 'object') {
      return Object.assign({}, DEFAULT_TURBO_SETTINGS);
    }
    return {
      workspaceContainment: rawTurbo.workspaceContainment !== false,
      instantUi: rawTurbo.instantUi !== false,
      blockTelemetry: rawTurbo.blockTelemetry !== false,
      idleGovernor: rawTurbo.idleGovernor !== false
    };
  }

  const DEFAULT_KNOWLEDGE_SETTINGS = {
    enhanceNativeSearch: true,
    articlePageButton: true
  };

  function normalizeKnowledgeSettings(rawKb) {
    if (!rawKb || typeof rawKb !== 'object') {
      return Object.assign({}, DEFAULT_KNOWLEDGE_SETTINGS);
    }
    return {
      enhanceNativeSearch: rawKb.enhanceNativeSearch !== false,
      articlePageButton: rawKb.articlePageButton !== false
    };
  }

  const DEFAULT_RTE_CODE_SETTINGS = {
    toolbarButtons: true,
    inlineBacktickPills: true,
    chatterSaveBridge: true
  };

  function normalizeRteCodeSettings(rawRte) {
    if (!rawRte || typeof rawRte !== 'object') {
      return Object.assign({}, DEFAULT_RTE_CODE_SETTINGS);
    }
    return {
      toolbarButtons: rawRte.toolbarButtons !== false,
      inlineBacktickPills: rawRte.inlineBacktickPills !== false,
      chatterSaveBridge: rawRte.chatterSaveBridge !== false
    };
  }

  function normalizeSettings(raw) {
    const hideAppName = raw ? (raw.hideAppName !== undefined ? !!raw.hideAppName : (raw.subtabs && raw.subtabs.hideAppName !== undefined ? !!raw.subtabs.hideAppName : false)) : false;
    const keybinds = normalizeKeybinds(raw && raw.subtabs && raw.subtabs.keybinds);
    const turboCfg = normalizeTurboSettings(raw && raw.turbo);
    const knowledgeCfg = normalizeKnowledgeSettings(raw && raw.knowledge);
    const rteCodeCfg = normalizeRteCodeSettings(raw && raw.rteCode);
    const themesCfg = ThemeEngine
      ? ThemeEngine.normalizeThemesConfig(raw)
      : {
          activeThemeId: raw && raw.themes && typeof raw.themes.activeThemeId === 'string' ? raw.themes.activeThemeId : null,
          applyToNavigation: raw && raw.themes ? raw.themes.applyToNavigation !== false : true,
          customThemes: Array.isArray(raw && raw.themes && raw.themes.customThemes) ? raw.themes.customThemes : []
        };

    if (!raw || typeof raw !== 'object') {
      return {
        version: '1.8.2',
        modules: { subtabs: true, quickViews: true, linkInterceptor: true, clipboardFix: true, richTextCodeBlocks: false, knowledgeQuickAttach: true, turboMode: false, inspectorMods: false, theming: false, loadingAnimation: false },
        subtabs: { hideAppName: false, keybinds: Object.assign({}, DEFAULT_KEYBINDS) },
        turbo: turboCfg,
        knowledge: knowledgeCfg,
        rteCode: rteCodeCfg,
        hideAppName: false,
        inspectorMods: { mods: [] },
        themes: themesCfg,
        loadingImage: { url: GIF_PARROT, size: 64, rotate: false }
      };
    }

    return {
      version: '1.8.2',
      modules: {
        subtabs: raw.modules ? raw.modules.subtabs !== false : true,
        quickViews: raw.modules ? raw.modules.quickViews !== false : true,
        linkInterceptor: raw.modules ? raw.modules.linkInterceptor !== false : true,
        clipboardFix: raw.modules ? raw.modules.clipboardFix !== false : true,
        richTextCodeBlocks: raw.modules ? raw.modules.richTextCodeBlocks === true : false,
        knowledgeQuickAttach: raw.modules ? raw.modules.knowledgeQuickAttach !== false : true,
        turboMode: raw.modules ? raw.modules.turboMode === true : false,
        inspectorMods: raw.modules ? !!raw.modules.inspectorMods : false,
        theming: !!themesCfg.activeThemeId,
        loadingAnimation: raw.modules ? raw.modules.loadingAnimation === true : (raw.loadingImage ? raw.loadingImage.enabled === true : false)
      },
      subtabs: {
        hideAppName: hideAppName,
        keybinds: keybinds
      },
      turbo: turboCfg,
      knowledge: knowledgeCfg,
      rteCode: rteCodeCfg,
      hideAppName: hideAppName,
      inspectorMods: {
        mods: Array.isArray(raw.inspectorMods && raw.inspectorMods.mods)
          ? raw.inspectorMods.mods.filter((m) => m && typeof m === 'object' && m.id && m.target)
          : []
      },
      themes: themesCfg,
      loadingImage: {
        url: (raw.loadingImage && raw.loadingImage.url !== undefined) ? raw.loadingImage.url : (raw.loadingUrl || GIF_PARROT),
        size: (raw.loadingImage && raw.loadingImage.size) || 64,
        rotate: !!(raw.loadingImage && raw.loadingImage.rotate)
      }
    };
  }

  function getEffectiveLoadingUrl(settings) {
    if (!settings || !settings.modules || settings.modules.loadingAnimation !== true) return null;
    let url = (settings.loadingImage && settings.loadingImage.url ? settings.loadingImage.url : '').trim();
    if (!url) return null;
    const lower = url.toLowerCase();
    if (lower.includes('parrot') || lower.includes('partyparrot')) return GIF_PARROT;
    if (lower.includes('nyan') || lower.includes('gifer')) return GIF_NYAN;
    if (lower.includes('cat') || lower.includes('giphy') || lower.includes('tenor')) return GIF_CAT;
    if (lower.includes('spinner') || lower === 'default') return null;
    return url;
  }

  function sanitizeHexColor(hex, fallback = '#8b5cf6') {
    if (!hex || typeof hex !== 'string') return fallback;
    const trimmed = hex.trim();
    return /^#[0-9a-fA-F]{3,8}$/.test(trimmed) ? trimmed : fallback;
  }

  function sanitizeCssUrl(url) {
    if (!url || typeof url !== 'string') return '';
    return url.replace(/["'\r\n\\]/g, '').trim();
  }

  function generateThemeCSS(settings) {
    if (!ThemeEngine || typeof ThemeEngine.generatePreloadCSS !== "function") return "";
    return ThemeEngine.generatePreloadCSS(settings);
  }

  function generateLoadingCSS(settings, loadingUrl) {
    if (!loadingUrl) return '';
    const safeUrl = sanitizeCssUrl(loadingUrl);
    const loadingSize = ((settings.loadingImage && settings.loadingImage.size) || 64) + 'px';
    const loadingAnim = (settings.loadingImage && settings.loadingImage.rotate) ? 'sf-custom-spin 1.2s linear infinite' : 'none';

    return `
      :root {
        --sf-custom-loading-img: url("${safeUrl}") !important;
        --sf-custom-loading-size: ${loadingSize} !important;
        --sf-custom-loading-anim: ${loadingAnim} !important;
      }

      @keyframes sf-custom-spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }

      /* Category 1: Instant CSS replacement of native initial page load / splash mascot image tags */
      img[src*="astro" i],
      img[src*="codey" i],
      img[src*="einstein" i],
      img[src*="cloudy" i],
      img[src*="appy" i],
      img[src*="bear" i],
      img[src*="mascot" i],
      #auraLoadingBox img,
      .auraLoadingBox img,
      .splash img,
      .initial-loading img,
      .loadingBox img {
        content: url("${safeUrl}") !important;
        object-fit: contain !important;
        display: block !important;
        opacity: 1 !important;
        visibility: visible !important;
        animation: ${loadingAnim} !important;
      }

      /* Category 1 & 4: Hide native splash spinner rings, mascot child elements, and dots */
      #auraLoadingBox .spinner,
      .auraLoadingBox .spinner,
      .loadingBox .spinner,
      .oneLoading .spinner,
      .forceDotsSpinner:not(.sf-loading-exempt) *,
      #auraLoadingBox .logo > *,
      .auraLoadingBox .logo > *,
      .auraMsgBox .logo > *,
      .loadingBox .logo > *,
      .oneLoading .logo > *,
      div[class*="loadingBox"] .logo > *,
      div[class*="oneLoading"] .logo > *,
      div[class*="splash"] .logo > * {
        display: none !important;
        opacity: 0 !important;
        visibility: hidden !important;
        animation: none !important;
      }

      /* Category 1: Instant replacement of initial page load / splash mascot container backgrounds */
      #auraLoadingBox .logo,
      .auraLoadingBox .logo,
      .auraMsgBox .logo,
      .loadingBox .logo,
      .oneLoading .logo,
      div[class*="loadingBox"] .logo,
      div[class*="oneLoading"] .logo,
      div[class*="mascot" i],
      div[class*="character" i],
      div[class*="splash" i] .logo,
      .initial-loading .logo,
      .splash .logo {
        display: block !important;
        opacity: 1 !important;
        visibility: visible !important;
        background-image: url("${safeUrl}") !important;
        background-size: contain !important;
        background-repeat: no-repeat !important;
        background-position: center !important;
        width: 140px !important;
        height: 140px !important;
        margin: 0 auto 16px auto !important;
        animation: ${loadingAnim} !important;
      }

      /* Category 4: Replacement of background data-fetching dots (.forceDotsSpinner) */
      .forceDotsSpinner:not(.sf-loading-exempt) {
        background-image: url("${safeUrl}") !important;
        background-size: contain !important;
        background-repeat: no-repeat !important;
        background-position: center !important;
        border: none !important;
        animation: ${loadingAnim} !important;
        transform: none !important;
        width: var(--sf-custom-loading-size, 64px) !important;
        height: var(--sf-custom-loading-size, 64px) !important;
      }
    `;
  }

  const CONSOLE_APP_SELECTOR =
    '.oneConsoleNav, .navexConsoleNav, .navexWorkspaceManager, .navexConsoleTabContainer, .oneConsoleTabContainer, .oneWorkspaceNavigationTabs, .oneConsoleLayoutContainer, .tabsetHeader.slds-context-bar, .slds-context-bar.slds-context-bar_tabs';

  function isConsoleAppInDocument(doc) {
    try {
      return !!(doc && doc.querySelector && doc.querySelector(CONSOLE_APP_SELECTOR));
    } catch (_) {
      return false;
    }
  }

  function isConsoleAppActive() {
    return isConsoleAppInDocument(document);
  }

  function isAllowedSalesforceOrigin(origin) {
    if (!origin || typeof origin !== 'string') return false;
    if (origin === window.location.origin) return true;
    try {
      const url = new URL(origin);
      const host = url.hostname.toLowerCase();
      return (
        host === 'force.com' || host.endsWith('.force.com') ||
        host === 'salesforce.com' || host.endsWith('.salesforce.com') ||
        host === 'visualforce.com' || host.endsWith('.visualforce.com') ||
        host === 'site.com' || host.endsWith('.site.com') ||
        host === 'cloudforce.com' || host.endsWith('.cloudforce.com')
      );
    } catch (_) {
      return false;
    }
  }

  let latestClipboardFixEnabled = true;

  function isClipboardFixEnabledInContent() {
    try {
      const ds = document.documentElement && document.documentElement.dataset && document.documentElement.dataset.sfAppearance;
      if (ds) {
        const parsed = JSON.parse(ds);
        if (parsed && parsed.modules && parsed.modules.clipboardFix !== undefined) {
          return parsed.modules.clipboardFix !== false;
        }
      }
      const pageStorage = window.wrappedJSObject?.localStorage || window.localStorage;
      const raw =
        (pageStorage && pageStorage.getItem('sf_enhancer_settings')) ||
        (pageStorage && pageStorage.getItem('sf_appearance_settings'));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.modules && parsed.modules.clipboardFix !== undefined) {
          return parsed.modules.clipboardFix !== false;
        }
      }
    } catch (_) {}
    return latestClipboardFixEnabled;
  }

  /**
   * Authoritative Shadow DOM / @lwc/synthetic-shadow Clipboard Fix running in the Content Script
   * (Gecko Xray Vision in Firefox & Isolated World in Chrome).
   *
   * Running here instead of MAIN world is essential in Firefox MV2, where dynamically injected
   * <script src="moz-extension://.../page-script.js"> executes AFTER Salesforce's @lwc/synthetic-shadow
   * has already monkey-patched Node.prototype.childNodes, parentNode, textContent, innerText, and
   * Event.prototype.composedPath to hide internal LWC field/slot nodes from MAIN-world scripts.
   */
  function initContentShadowSlotCopyFix() {
    if (window.__sfEnhancerContentSlotCopyFixInstalled) return;
    window.__sfEnhancerContentSlotCopyFixInstalled = true;

    const markContentCopyFixActive = () => {
      try {
        if (document.documentElement) {
          document.documentElement.dataset.sfeContentCopyFix = 'true';
        }
      } catch (_) {}
    };
    markContentCopyFixActive();

    let lastDblClickSlot = null;
    let lastDblClickEmail = '';
    let lastDblClickAt = 0;
    let lastPointerPath = [];
    let lastPointerFieldEl = null;
    let lastPointerAt = 0;
    let pointerDownX = 0;
    let pointerDownY = 0;
    let pointerDownFieldEl = null;

    const SINGLE_EMAIL_RE = /^[^\s@<>()[\]\\,;:@"]+@[^\s@<>()[\]\\,;:@"]+\.[A-Z]{2,}$/i;

    const BLOCK_TAGS = new Set([
      'P', 'DIV', 'LI', 'TR', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
      'BLOCKQUOTE', 'PRE', 'SECTION', 'ARTICLE', 'HEADER', 'FOOTER',
      'RECORDS-RECORD-LAYOUT-ROW', 'RECORDS-RECORD-LAYOUT-ITEM',
      'RECORDS-RECORD-LAYOUT-SECTION'
    ]);

    const SKIP_TAGS = new Set(['STYLE', 'SCRIPT', 'NOSCRIPT', 'SVG', 'TEMPLATE']);

    function normalizeCopiedText(raw) {
      return String(raw || '')
        .replace(/\r\n/g, '\n')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n[ \t]+/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    }

    function getNativeShadowRoot(el) {
      if (!el || el.nodeType !== 1) return null;
      if (el.openOrClosedShadowRoot) return el.openOrClosedShadowRoot;
      if (el.shadowRoot) return el.shadowRoot;
      if (typeof chrome !== 'undefined' && chrome.dom && typeof chrome.dom.openOrClosedShadowRoot === 'function') {
        try {
          return chrome.dom.openOrClosedShadowRoot(el) || null;
        } catch (_) {}
      }
      return null;
    }

    function isRealNativeShadowRoot(sr) {
      return Boolean(sr && typeof ShadowRoot !== 'undefined' && sr instanceof ShadowRoot);
    }

    function isSkippedElement(el) {
      if (!el || el.nodeType !== 1) return false;
      const tag = el.tagName ? el.tagName.toUpperCase() : '';
      if (SKIP_TAGS.has(tag)) return true;
      if (tag === 'BUTTON') return true;
      if (el.classList && (el.classList.contains('slds-assistive-text') || el.classList.contains('slds-hide'))) {
        return true;
      }
      if (el.getAttribute && el.getAttribute('aria-hidden') === 'true') return true;
      try {
        if (el.style && (el.style.display === 'none' || el.style.visibility === 'hidden')) return true;
      } catch (_) {}
      return false;
    }

    function getFlatChildren(node) {
      if (!node) return [];
      const tag = node.nodeType === 1 && node.tagName ? node.tagName.toUpperCase() : '';
      if (tag === 'SLOT') {
        const rootNode = typeof node.getRootNode === 'function' ? node.getRootNode() : null;
        if (isRealNativeShadowRoot(rootNode) && typeof node.assignedNodes === 'function') {
          try {
            const assignedFlat = node.assignedNodes({ flatten: true });
            if (assignedFlat && assignedFlat.length > 0) return Array.from(assignedFlat);
          } catch (_) {}
          try {
            const assignedDirect = node.assignedNodes();
            if (assignedDirect && assignedDirect.length > 0) return Array.from(assignedDirect);
          } catch (_) {}
        }
        const lightKids = Array.from(node.childNodes || []);
        if (lightKids.length > 0) return lightKids;
      }
      const sr = node.nodeType === 1 ? getNativeShadowRoot(node) : null;
      if (sr) {
        const srKids = Array.from(sr.childNodes || []);
        if (srKids.length > 0) return srKids;
      }
      return Array.from(node.childNodes || []);
    }

    function getFlatParent(node) {
      if (!node) return null;
      if (node.assignedSlot) {
        const slotRoot = typeof node.assignedSlot.getRootNode === 'function' ? node.assignedSlot.getRootNode() : null;
        if (isRealNativeShadowRoot(slotRoot)) return node.assignedSlot;
      }
      if (node.parentNode) return node.parentNode;
      if (node.host) return node.host;
      return null;
    }

    function findFlatLca(a, b) {
      if (!a || !b) return document.body || document.documentElement;
      const ancestors = new Set();
      let cur = a;
      for (let i = 0; cur && i < 200; i++) {
        ancestors.add(cur);
        cur = getFlatParent(cur);
      }
      cur = b;
      for (let i = 0; cur && i < 200; i++) {
        if (ancestors.has(cur)) return cur;
        cur = getFlatParent(cur);
      }
      return document.body || document.documentElement;
    }

    function collectNativeShadowRoots(root, priorityNodes = []) {
      const out = [];
      const seen = new Set();
      const addRoot = (sr) => {
        if (isRealNativeShadowRoot(sr) && !seen.has(sr)) {
          seen.add(sr);
          out.push(sr);
        }
      };

      for (const pn of priorityNodes) {
        let cur = pn;
        for (let i = 0; cur && i < 40; i++) {
          if (isRealNativeShadowRoot(cur)) {
            addRoot(cur);
          } else if (cur.nodeType === 1) {
            addRoot(getNativeShadowRoot(cur));
          }
          const rn = cur.getRootNode ? cur.getRootNode() : null;
          cur = cur.parentNode || (rn && rn.host) || null;
        }
      }

      const stack = [root || document.body || document.documentElement];
      let visited = 0;
      const walkedNodes = new WeakSet();
      while (stack.length > 0 && visited < 50000) {
        const node = stack.pop();
        if (!node || (typeof node === 'object' && walkedNodes.has(node))) continue;
        if (typeof node === 'object') walkedNodes.add(node);
        visited++;
        if (node.nodeType === 1) {
          if (node.classList && (node.classList.contains('hidden') || node.classList.contains('slds-hide'))) {
            continue;
          }
          if (node.style && node.style.display === 'none') {
            continue;
          }
          const sr = getNativeShadowRoot(node);
          if (sr) addRoot(sr);
        }
        if (node.nodeType === 1 || node.nodeType === 11) {
          const kids = getFlatChildren(node);
          for (let i = kids.length - 1; i >= 0; i--) {
            const k = kids[i];
            if (k && (k.nodeType === 1 || k.nodeType === 11)) {
              stack.push(k);
            }
          }
        }
      }
      return out;
    }

    function readFlattenedSlotText(node, seen = new Set()) {
      if (!node || seen.has(node)) return '';
      seen.add(node);
      if (node.nodeType === 3) return node.nodeValue || '';
      if (node.nodeType !== 1 && node.nodeType !== 11) return '';
      const tag = node.tagName ? node.tagName.toUpperCase() : '';
      if (tag === 'BR') return '\n';
      if (node.nodeType === 1 && isSkippedElement(node)) return '';
      let out = '';
      for (const child of getFlatChildren(node)) {
        out += readFlattenedSlotText(child, seen);
      }
      if (BLOCK_TAGS.has(tag) && out.trim()) return `\n${out}\n`;
      if ((tag === 'TD' || tag === 'TH') && out.trim()) return `${out}\t`;
      return out;
    }

    function collectVisibleTextNodes(node, out = [], seen = new Set()) {
      if (!node || seen.has(node)) return out;
      seen.add(node);
      if (node.nodeType === 3) {
        if ((node.nodeValue || '').trim()) out.push(node);
        return out;
      }
      if (node.nodeType !== 1 && node.nodeType !== 11) return out;
      if (node.nodeType === 1 && isSkippedElement(node)) return out;
      for (const child of getFlatChildren(node)) {
        collectVisibleTextNodes(child, out, seen);
      }
      return out;
    }

    function selectEntireNodeContents(containerNode) {
      const textNodes = collectVisibleTextNodes(containerNode);
      if (!textNodes.length) return false;
      const firstText = textNodes[0];
      const lastText = textNodes[textNodes.length - 1];
      const endLen = (lastText.nodeValue || '').length;
      const winSel = window.getSelection ? window.getSelection() : null;
      const rootNode = firstText.getRootNode ? firstText.getRootNode() : null;
      const shadowSel =
        rootNode && rootNode !== document && typeof rootNode.getSelection === 'function'
          ? rootNode.getSelection()
          : null;
      for (const s of [shadowSel, winSel]) {
        if (!s) continue;
        if (firstText.getRootNode() === lastText.getRootNode() && firstText.getRootNode() === document) {
          try {
            const range = document.createRange();
            range.setStart(firstText, 0);
            range.setEnd(lastText, endLen);
            s.removeAllRanges();
            s.addRange(range);
            if (!s.isCollapsed) return true;
          } catch (_) {}
        }
        try {
          if (typeof s.setBaseAndExtent === 'function') {
            s.setBaseAndExtent(firstText, 0, lastText, endLen);
            if (!s.isCollapsed) return true;
          }
        } catch (_) {}
        try {
          if (firstText.getRootNode() === lastText.getRootNode()) {
            const range = document.createRange();
            range.setStart(firstText, 0);
            range.setEnd(lastText, endLen);
            s.removeAllRanges();
            s.addRange(range);
            if (!s.isCollapsed) return true;
          }
        } catch (_) {}
      }
      return false;
    }

    function serializeComposedRange(startContainer, startOffset, endContainer, endOffset) {
      if (!startContainer || !endContainer) return '';
      if (startContainer === endContainer && startContainer.nodeType === 3) {
        return normalizeCopiedText((startContainer.nodeValue || '').slice(startOffset, endOffset));
      }

      const lca = findFlatLca(startContainer, endContainer);
      if (!lca) return '';

      let state = 'before';
      const chunks = [];
      const visited = new Set();

      const walk = (node) => {
        if (!node || state === 'done' || visited.has(node)) return;
        visited.add(node);

        if (node.nodeType === 3) {
          const val = node.nodeValue || '';
          if (node === startContainer && node === endContainer) {
            chunks.push(val.slice(startOffset, endOffset));
            state = 'done';
            return;
          }
          if (node === startContainer) {
            chunks.push(val.slice(startOffset));
            state = 'inside';
            return;
          }
          if (node === endContainer) {
            if (state === 'inside') chunks.push(val.slice(0, endOffset));
            state = 'done';
            return;
          }
          if (state === 'inside') chunks.push(val);
          return;
        }

        if (node.nodeType !== 1 && node.nodeType !== 11) return;
        const tag = node.tagName ? node.tagName.toUpperCase() : '';

        if (node.nodeType === 1 && isSkippedElement(node)) {
          if (node === startContainer) state = 'inside';
          if (node === endContainer) state = 'done';
          return;
        }

        if (tag === 'BR') {
          if (state === 'inside') chunks.push('\n');
          return;
        }

        const isStartEl = node === startContainer;
        const isEndEl = node === endContainer;
        const isBlock = BLOCK_TAGS.has(tag);
        const beforeLen = chunks.length;

        if (isBlock && state === 'inside') chunks.push('\n');

        if (isStartEl || isEndEl) {
          const domChildren = Array.from(node.childNodes || []);
          if (domChildren.length === 0) {
            const flatChildren = getFlatChildren(node);
            if (isStartEl && isEndEl) {
              state = 'inside';
              if (endOffset > startOffset) {
                for (let i = 0; i < flatChildren.length; i++) {
                  walk(flatChildren[i]);
                  if (state === 'done') break;
                }
              }
              state = 'done';
            } else if (isStartEl) {
              state = 'inside';
              if (startOffset === 0) {
                for (let i = 0; i < flatChildren.length; i++) {
                  walk(flatChildren[i]);
                  if (state === 'done') break;
                }
              }
            } else {
              if (endOffset > 0) {
                for (let i = 0; i < flatChildren.length; i++) {
                  walk(flatChildren[i]);
                  if (state === 'done') break;
                }
              }
              state = 'done';
            }
          } else {
            const fromIdx = isStartEl ? startOffset : 0;
            const toIdx = isEndEl ? endOffset : domChildren.length;

            if (isStartEl && isEndEl) {
              state = 'inside';
              for (let i = fromIdx; i < toIdx && i < domChildren.length; i++) {
                walk(domChildren[i]);
                if (state === 'done') break;
              }
              state = 'done';
            } else if (isStartEl) {
              state = 'inside';
              for (let i = fromIdx; i < domChildren.length; i++) {
                walk(domChildren[i]);
                if (state === 'done') break;
              }
            } else {
              for (let i = 0; i < toIdx && i < domChildren.length; i++) {
                walk(domChildren[i]);
                if (state === 'done') break;
              }
              state = 'done';
            }
          }
        } else {
          const flatChildren = getFlatChildren(node);
          for (let i = 0; i < flatChildren.length; i++) {
            walk(flatChildren[i]);
            if (state === 'done') break;
          }
        }

        if (isBlock && chunks.length > beforeLen) chunks.push('\n');
        if ((tag === 'TD' || tag === 'TH') && chunks.length > beforeLen) chunks.push('\t');
      };

      walk(lca);
      return normalizeCopiedText(chunks.join(''));
    }

    function findFieldValueContainerInPath(path) {
      for (const node of path) {
        if (!node || node.nodeType !== 1) continue;
        const tag = node.tagName ? node.tagName.toUpperCase() : '';
        if (
          tag === 'LIGHTNING-FORMATTED-EMAIL' ||
          tag === 'EMAILUI-FORMATTED-EMAIL-WRAPPER' ||
          tag === 'EMAILUI-FORMATTED-EMAIL-CONTACT' ||
          tag === 'LIGHTNING-FORMATTED-TEXT' ||
          tag === 'LIGHTNING-FORMATTED-NAME' ||
          tag === 'LIGHTNING-FORMATTED-PHONE' ||
          tag === 'LIGHTNING-FORMATTED-URL' ||
          tag === 'SLOT'
        ) {
          return node;
        }
        if (node.classList) {
          if (
            node.classList.contains('test-id__field-value') ||
            node.classList.contains('fieldComponent') ||
            node.classList.contains('slds-form-element__static')
          ) {
            const lfe = node.querySelector && node.querySelector('lightning-formatted-email');
            return lfe || node;
          }
          if (node.classList.contains('slds-form-element__control')) {
            const inner =
              node.querySelector &&
              node.querySelector('lightning-formatted-email, .test-id__field-value, .slds-form-element__static');
            if (inner) return inner;
          }
        }
      }
      return null;
    }

    function isSameOrRelatedField(a, b) {
      if (!a || !b) return false;
      if (a === b) return true;
      try {
        if (a.contains && a.contains(b)) return true;
        if (b.contains && b.contains(a)) return true;
        const itemA = a.closest && a.closest('records-record-layout-item, .slds-form-element, .fieldComponent');
        const itemB = b.closest && b.closest('records-record-layout-item, .slds-form-element, .fieldComponent');
        if (itemA && itemA === itemB) return true;
      } catch (_) {}
      return false;
    }

    function isEditableInPath(path) {
      for (const node of path || []) {
        if (!node || node.nodeType !== 1) continue;
        const tag = node.tagName ? node.tagName.toUpperCase() : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || node.isContentEditable) return true;
      }
      let ae = document.activeElement;
      for (let i = 0; ae && i < 10; i++) {
        if (ae.nodeType === 1) {
          const tag = ae.tagName ? ae.tagName.toUpperCase() : '';
          if (tag === 'INPUT' || tag === 'TEXTAREA' || ae.isContentEditable) return true;
        }
        const sr = getNativeShadowRoot(ae);
        ae = sr && sr.activeElement ? sr.activeElement : null;
      }
      return false;
    }

    function nodeTouchesSlotOrField(startNode) {
      let cur = startNode;
      for (let i = 0; cur && i < 25; i++) {
        if (isRealNativeShadowRoot(cur)) return true;
        if (cur.nodeType === 1) {
          const tag = cur.tagName ? cur.tagName.toUpperCase() : '';
          if (
            tag === 'SLOT' ||
            tag.startsWith('LIGHTNING-FORMATTED-') ||
            tag.startsWith('EMAILUI-FORMATTED-') ||
            tag === 'RECORDS-RECORD-LAYOUT-ITEM' ||
            tag === 'FORCE-HIGHLIGHTS-DETAILS-ITEM'
          ) {
            return true;
          }
          if (
            cur.classList &&
            (cur.classList.contains('test-id__field-value') ||
              cur.classList.contains('slds-form-element__static') ||
              cur.classList.contains('fieldComponent'))
          ) {
            return true;
          }
        }
        const rn = cur.getRootNode ? cur.getRootNode() : null;
        if (isRealNativeShadowRoot(rn)) return true;
        cur = cur.parentNode || (rn && rn.host) || null;
      }
      return false;
    }

    document.addEventListener(
      'mousedown',
      (e) => {
        try {
          markContentCopyFixActive();
          if (!isClipboardFixEnabledInContent()) return;
          pointerDownX = e.clientX || 0;
          pointerDownY = e.clientY || 0;
          const path = typeof e.composedPath === 'function' ? e.composedPath() : [e.target];
          if (!path || !path.length) return;
          for (const node of path) {
            if (!node || node.nodeType !== 1) continue;
            if (node.tagName && node.tagName.toUpperCase() === 'A') {
              const href = (node.getAttribute('href') || '').trim().toLowerCase();
              if (href.startsWith('mailto:') && node.getAttribute('draggable') !== 'false') {
                node.setAttribute('draggable', 'false');
              }
              break;
            }
          }
          lastPointerPath = path.slice(0, 35);
          lastPointerAt = Date.now();
          const fieldNode = findFieldValueContainerInPath(path);
          pointerDownFieldEl = fieldNode || null;
          if (fieldNode) {
            lastPointerFieldEl = fieldNode;
          }
        } catch (_) {}
      },
      true
    );

    document.addEventListener(
      'mouseup',
      (e) => {
        try {
          if (!isClipboardFixEnabledInContent()) return;
          const path = typeof e.composedPath === 'function' ? e.composedPath() : [e.target];
          let upFieldNode = null;
          if (path && path.length) {
            lastPointerPath = path.slice(0, 35);
            lastPointerAt = Date.now();
            upFieldNode = findFieldValueContainerInPath(path);
            if (upFieldNode) {
              lastPointerFieldEl = upFieldNode;
            }
          }
          const draggedDist = Math.hypot((e.clientX || 0) - pointerDownX, (e.clientY || 0) - pointerDownY);
          if (draggedDist > 4) {
            lastDblClickEmail = '';
            lastDblClickSlot = null;
            // If user dragged across a single read-only field (>= 14px) and a <slot>/Shadow DOM boundary
            // caused the browser to collapse the selection completely, select the field's text so Cmd+C works!
            if (draggedDist >= 14 && pointerDownFieldEl && isSameOrRelatedField(pointerDownFieldEl, upFieldNode)) {
              const sel = window.getSelection ? window.getSelection() : null;
              if (!sel || sel.isCollapsed) {
                selectEntireNodeContents(upFieldNode || pointerDownFieldEl);
              }
            }
          } else if (e.detail >= 3 && upFieldNode && !isEditableInPath(path)) {
            const fullFieldText = normalizeCopiedText(readFlattenedSlotText(upFieldNode));
            if (SINGLE_EMAIL_RE.test(fullFieldText)) {
              lastDblClickSlot = upFieldNode;
              lastDblClickEmail = fullFieldText;
              lastDblClickAt = Date.now();
              selectEntireNodeContents(upFieldNode);
            }
          }
        } catch (_) {}
      },
      true
    );

    document.addEventListener(
      'dragstart',
      (e) => {
        try {
          if (!isClipboardFixEnabledInContent()) return;
          const path = typeof e.composedPath === 'function' ? e.composedPath() : [e.target];
          for (const node of path) {
            if (!node || node.nodeType !== 1) continue;
            if (node.tagName && node.tagName.toUpperCase() === 'A') {
              const href = (node.getAttribute('href') || '').trim().toLowerCase();
              if (href.startsWith('mailto:')) {
                e.preventDefault();
                return;
              }
            }
          }
        } catch (_) {}
      },
      true
    );

    document.addEventListener(
      'dblclick',
      (e) => {
        try {
          if (!isClipboardFixEnabledInContent()) return;
          const path = typeof e.composedPath === 'function' ? e.composedPath() : [e.target];
          if (isEditableInPath(path)) return;
          const foundSlot = findFieldValueContainerInPath(path);
          if (!foundSlot) return;
          lastDblClickSlot = foundSlot;
          lastDblClickAt = Date.now();
          const fullFieldText = normalizeCopiedText(readFlattenedSlotText(foundSlot));
          const sel = window.getSelection ? window.getSelection() : null;
          const currentSelected = sel ? normalizeCopiedText(sel.toString()) : '';
          if (SINGLE_EMAIL_RE.test(fullFieldText)) {
            lastDblClickEmail = fullFieldText;
            selectEntireNodeContents(foundSlot);
            requestAnimationFrame(() => {
              try {
                if (lastDblClickSlot === foundSlot && Date.now() - lastDblClickAt < 250) {
                  const s2 = window.getSelection ? window.getSelection() : null;
                  if (!s2 || s2.isCollapsed || normalizeCopiedText(s2.toString()) !== fullFieldText) {
                    selectEntireNodeContents(foundSlot);
                  }
                }
              } catch (_) {}
            });
          } else {
            lastDblClickEmail = '';
            // If native double-click collapsed across a <slot> or line-wrap seam, select the field value
            // so Firefox enables cmd_copy (Cmd+C & Right-Click -> Copy)!
            if (fullFieldText && (!sel || sel.isCollapsed || !currentSelected)) {
              selectEntireNodeContents(foundSlot);
            }
          }
        } catch (_) {}
      },
      true
    );

    // Ensure Gecko's cmd_copy command is always enabled on Cmd+C / Ctrl+C right after a field double-click
    document.addEventListener(
      'keydown',
      (e) => {
        try {
          if (!isClipboardFixEnabledInContent()) return;
          if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
          if (String(e.key || '').toLowerCase() !== 'c') return;
          const path = typeof e.composedPath === 'function' ? e.composedPath() : [e.target];
          if (isEditableInPath(path)) return;
          const sel = window.getSelection ? window.getSelection() : null;
          if (
            (!sel || sel.isCollapsed) &&
            lastDblClickSlot &&
            lastDblClickSlot.isConnected &&
            Date.now() - lastDblClickAt < 10000
          ) {
            selectEntireNodeContents(lastDblClickSlot);
          }
        } catch (_) {}
      },
      true
    );

    document.addEventListener(
      'copy',
      (e) => {
        try {
          if (!isClipboardFixEnabledInContent()) return;
          if (!e.clipboardData) return;
          const path = typeof e.composedPath === 'function' ? e.composedPath() : [e.target];
          if (isEditableInPath(path)) return;

          const sel = window.getSelection ? window.getSelection() : null;
          const nativeText = sel ? normalizeCopiedText(sel.toString()) : '';

          const priorityNodes = path.slice();
          if (lastPointerPath.length && Date.now() - lastPointerAt < 30000) {
            for (const pn of lastPointerPath) {
              if (pn) priorityNodes.push(pn);
            }
          }
          if (lastDblClickSlot && lastDblClickSlot.isConnected && Date.now() - lastDblClickAt < 15000) {
            priorityNodes.push(lastDblClickSlot);
          }
          if (lastPointerFieldEl && lastPointerFieldEl.isConnected && Date.now() - lastPointerAt < 30000) {
            priorityNodes.push(lastPointerFieldEl);
          }
          const shadowRoots = collectNativeShadowRoots(document.body || document.documentElement, priorityNodes);

          let composedText = '';

          // 1. Primary path: Selection.getComposedRanges() across native ShadowRoots
          if (sel && typeof sel.getComposedRanges === 'function') {
            let ranges = [];
            try {
              ranges = sel.getComposedRanges({ shadowRoots });
            } catch (_) {
              try {
                ranges = sel.getComposedRanges(...shadowRoots);
              } catch (_) {}
            }
            const parts = [];
            for (const r of ranges || []) {
              if (!r || r.collapsed) continue;
              const txt = serializeComposedRange(r.startContainer, r.startOffset, r.endContainer, r.endOffset);
              if (txt) parts.push(txt);
            }
            composedText = normalizeCopiedText(parts.join('\n'));
          }

          // 2. Fallback: individual ShadowRoot.getSelection() (Chromium Shadow DOM)
          if (!composedText) {
            for (const sr of shadowRoots) {
              if (sr && typeof sr.getSelection === 'function') {
                try {
                  const sSel = sr.getSelection();
                  if (sSel && sSel.rangeCount > 0 && !sSel.isCollapsed) {
                    const srRange = sSel.getRangeAt(0);
                    const srTxt =
                      serializeComposedRange(
                        srRange.startContainer,
                        srRange.startOffset,
                        srRange.endContainer,
                        srRange.endOffset
                      ) || normalizeCopiedText(sSel.toString());
                    if (srTxt && srTxt.length > composedText.length) {
                      composedText = srTxt;
                    }
                  }
                } catch (_) {}
              }
            }
          }

          // 3. Fallback: window Selection live range serialized through unpatched flat tree
          if (!composedText && sel && sel.rangeCount > 0) {
            const r = sel.getRangeAt(0);
            if (r && !r.collapsed) {
              composedText = serializeComposedRange(r.startContainer, r.startOffset, r.endContainer, r.endOffset);
            }
          }

          // 4. Double-clicked email field protection
          if (
            lastDblClickEmail &&
            lastDblClickSlot &&
            lastDblClickSlot.isConnected &&
            Date.now() - lastDblClickAt < 15000 &&
            (!nativeText || lastDblClickEmail.toLowerCase().includes(nativeText.toLowerCase())) &&
            (!composedText || lastDblClickEmail.toLowerCase().includes(composedText.toLowerCase()))
          ) {
            composedText = lastDblClickEmail;
          }

          // 5. Fallback: recent double-click or drag on a Shadow DOM <slot> / field value where selection collapsed
          const recentFieldTarget =
            (lastDblClickSlot && lastDblClickSlot.isConnected && Date.now() - lastDblClickAt < 15000
              ? lastDblClickSlot
              : null) ||
            (lastPointerFieldEl && lastPointerFieldEl.isConnected && Date.now() - lastPointerAt < 15000
              ? lastPointerFieldEl
              : null);
          if (!composedText && !nativeText && recentFieldTarget) {
            const hasActiveSelection =
              (sel && sel.rangeCount > 0 && !sel.isCollapsed) ||
              shadowRoots.some(
                (sr) => typeof sr.getSelection === 'function' && sr.getSelection() && !sr.getSelection().isCollapsed
              );
            if (hasActiveSelection || (lastDblClickSlot && Date.now() - lastDblClickAt < 10000)) {
              composedText = normalizeCopiedText(readFlattenedSlotText(recentFieldTarget));
            }
          }

          const touchesSlotOrField =
            (sel && (nodeTouchesSlotOrField(sel.anchorNode) || nodeTouchesSlotOrField(sel.focusNode))) ||
            (recentFieldTarget && Date.now() - Math.max(lastDblClickAt, lastPointerAt) < 15000);

          const bestText =
            composedText && (!nativeText || composedText.length >= nativeText.length)
              ? composedText
              : nativeText;

          // IMPORTANT: In Firefox (Gecko), Selection.toString() can return non-empty text for nodes inside
          // a <slot> / LWC field while Gecko's C++ nsDocumentEncoder still writes 0 bytes ("") to the OS
          // clipboard unless clipboardData.setData('text/plain', ...) + preventDefault() is called!
          if (bestText && (!nativeText || composedText.length > nativeText.length || touchesSlotOrField)) {
            e.clipboardData.setData('text/plain', bestText);
            e.preventDefault();
          }
        } catch (_) {}
      },
      true
    );
  }

  initContentShadowSlotCopyFix();

  // 1. Child Frame / iframe Handler (Link Interceptor + Cross/Same-Origin Iframe Theming Bridge)
  if (!isTopWindow) {
    let lastChildSettingsJson = '';

    function applyChildFramePreloadTheme(rawSettings, forceNotify = false) {
      try {
        const s = normalizeSettings(rawSettings);
        latestClipboardFixEnabled = s.modules?.clipboardFix !== false;
        const serialized = JSON.stringify(s);
        try {
          if (document.documentElement) {
            document.documentElement.dataset.sfAppearance = serialized;
          }
        } catch (_) {}
        try {
          const pageStorage = window.wrappedJSObject?.localStorage || window.localStorage;
          if (pageStorage) {
            pageStorage.setItem('sf_enhancer_settings', serialized);
            pageStorage.setItem('sf_appearance_settings', serialized);
          }
        } catch (_) {}

        // Before page-script.js takes over in this child frame, apply preload iframe CSS at document_start
        if (!document.documentElement || document.documentElement.dataset.sfMainWorldLoaded !== 'true') {
          const activeTheme = ThemeEngine ? ThemeEngine.resolveActiveTheme(s) : null;
          let st = document.getElementById('sf-iframe-theme-style');
          if (activeTheme && activeTheme.isFullPalette) {
            const css = ThemeEngine.generateIframeThemeCSS(s);
            if (css) {
              if (!st) {
                st = document.createElement('style');
                st.id = 'sf-iframe-theme-style';
                const parent = document.head || document.documentElement;
                if (parent) parent.appendChild(st);
              }
              if (st) st.textContent = css;
            }
          } else if (st) {
            st.remove();
          }
        }

        if (forceNotify || serialized !== lastChildSettingsJson) {
          lastChildSettingsJson = serialized;
          window.postMessage({ __sfEnhancerAction: 'settingsUpdated', settings: s }, '*');
        }
      } catch (_) {}
    }

    function loadChildFrameSettings(forceNotify = false) {
      // 1) Try same-origin storage/localStorage first for synchronous zero-FOUC preload
      try {
        const pageStorage = window.wrappedJSObject?.localStorage || window.localStorage;
        const raw =
          (pageStorage ? pageStorage.getItem('sf_enhancer_settings') : null) ||
          (pageStorage ? pageStorage.getItem('sf_appearance_settings') : null) ||
          document.documentElement?.dataset?.sfAppearance;
        if (raw) {
          applyChildFramePreloadTheme(JSON.parse(raw), forceNotify);
        }
      } catch (_) {}

      // 2) Always fetch authoritative extension storage (works across cross-origin iframes like *.my.salesforce.com)
      if (api && api.storage && api.storage.local) {
        try {
          const handleRes = (res) => {
            const loaded = res?.sf_enhancer_settings || res?.sf_appearance_settings;
            if (loaded && typeof loaded === 'object') {
              applyChildFramePreloadTheme(loaded, forceNotify);
            }
          };
          const p = api.storage.local.get(['sf_enhancer_settings', 'sf_appearance_settings'], handleRes);
          if (p && typeof p.then === 'function') p.then(handleRes).catch(() => {});
        } catch (_) {}
      }
    }

    loadChildFrameSettings(false);

    if (api && api.storage && api.storage.onChanged) {
      api.storage.onChanged.addListener((changes, area) => {
        if (area !== 'local') return;
        const nextRaw = changes.sf_enhancer_settings?.newValue || changes.sf_appearance_settings?.newValue;
        if (nextRaw && typeof nextRaw === 'object') {
          applyChildFramePreloadTheme(nextRaw, true);
        }
      });
    }

    if (api && api.runtime && api.runtime.onMessage) {
      api.runtime.onMessage.addListener((message, sender, sendResponse) => {
        if (!message || !message.action) return;
        if (message.action === 'applyEnhancerSettings' || message.action === 'applyAppearanceSettings') {
          applyChildFramePreloadTheme(message.settings, true);
          if (sendResponse) sendResponse({ ok: true });
        }
      });
    }

    window.addEventListener('message', (event) => {
      try {
        if (event.source === window && (!event.origin || event.origin === window.location.origin)) {
          if (event.data && event.data.__sfEnhancerAction === 'requestSettings') {
            loadChildFrameSettings(true);
          }
        }
      } catch (_) {}
    });

    let topConsoleState = { isConsole: false, subtabsEnabled: true };

    function isHostConsoleActive() {
      try {
        if (window.top && window.top.document) {
          return isConsoleAppInDocument(window.top.document);
        }
      } catch (_) {}
      return !!topConsoleState.isConsole;
    }

    function requestTopConsoleState() {
      try {
        window.top.postMessage({ __sfEnhancerAction: 'queryConsoleState' }, '*');
      } catch (_) {}
    }

    window.addEventListener('message', (event) => {
      try {
        if (event.source !== window.top) return;
        if (!isAllowedSalesforceOrigin(event.origin)) return;
        if (event.data && event.data.__sfEnhancerAction === 'consoleState') {
          topConsoleState.isConsole = !!event.data.isConsole;
          if (typeof event.data.subtabsEnabled === 'boolean') {
            topConsoleState.subtabsEnabled = event.data.subtabsEnabled;
          }
        }
      } catch (_) {}
    });

    requestTopConsoleState();
    setTimeout(requestTopConsoleState, 1200);
    setTimeout(requestTopConsoleState, 3000);

    const SF_ID_REGEX = /^[a-zA-Z0-9]{15,18}$/;
    const RECORD_URL_REGEX = /\/lightning\/r\/(?:[a-zA-Z0-9_]+\/)?([a-zA-Z0-9]{15,18})(?:\/view|$|\?|#)/;

    function extractTarget(event) {
      const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
      if (!path.length && event.target) {
        path.push(event.target);
      }

      for (const node of path) {
        if (!node || node.nodeType !== 1) continue;

        const idAttrs = [
          'data-recordid',
          'data-record-id',
          'data-id',
          'data-target-id',
          'data-value',
          'data-key',
          'value'
        ];
        for (const attr of idAttrs) {
          const val = node.getAttribute ? node.getAttribute(attr) : null;
          if (val && typeof val === 'string' && SF_ID_REGEX.test(val.trim())) {
            return { recordId: val.trim() };
          }
        }

        if (node.dataset) {
          for (const key of ['recordid', 'recordId', 'id', 'targetId', 'value']) {
            const val = node.dataset[key];
            if (val && typeof val === 'string' && SF_ID_REGEX.test(val.trim())) {
              return { recordId: val.trim() };
            }
          }
        }

        const urlCandidates = [];
        if (node.getAttribute) {
          const h = node.getAttribute('href');
          if (h) urlCandidates.push(h);
          const du = node.getAttribute('data-url');
          if (du) urlCandidates.push(du);
          const dh = node.getAttribute('data-href');
          if (dh) urlCandidates.push(dh);
        }
        if (typeof node.href === 'string') {
          urlCandidates.push(node.href);
        }

        for (const rawUrl of urlCandidates) {
          if (!rawUrl || typeof rawUrl !== 'string') continue;
          const trimmed = rawUrl.trim();
          if (!trimmed || trimmed.startsWith('javascript:') || trimmed === '#') continue;

          let parsed = null;
          try {
            parsed = new URL(trimmed, window.location.origin);
          } catch (_) {}

          const pathToCheck = parsed ? parsed.pathname : trimmed;
          const hashToCheck = parsed ? parsed.hash : '';

          const recordMatch = (pathToCheck + hashToCheck).match(RECORD_URL_REGEX);
          if (recordMatch && recordMatch[1]) {
            return { recordId: recordMatch[1], url: trimmed };
          }

          const classicMatch = pathToCheck.match(/^\/([a-zA-Z0-9]{15,18})(?:\/view|$|\?|#|\/|$)/);
          if (classicMatch && classicMatch[1]) {
            return { recordId: classicMatch[1], url: trimmed };
          }

          const sObjMatch = (pathToCheck + hashToCheck).match(/\/sObject\/([a-zA-Z0-9]{15,18})(?:\/view|$|\?|#|\/|$)/i);
          if (sObjMatch && sObjMatch[1]) {
            return { recordId: sObjMatch[1], url: trimmed };
          }

          if (parsed && parsed.searchParams) {
            const idParam = parsed.searchParams.get('id') || parsed.searchParams.get('recordId');
            if (idParam && SF_ID_REGEX.test(idParam)) {
              return { recordId: idParam, url: trimmed };
            }
          }

          if (pathToCheck.startsWith('/lightning/')) {
            const fullPath = parsed ? parsed.pathname + parsed.search + parsed.hash : trimmed;
            return { url: fullPath };
          }
        }
      }

      return null;
    }

    window.addEventListener(
      'click',
      (e) => {
        if (e.button !== 0) return;
        if (!topConsoleState.subtabsEnabled || !isHostConsoleActive()) return;
        const isCmdOrCtrl = e.metaKey || e.ctrlKey;
        const isAlt = e.altKey;
        if (!isAlt && !isCmdOrCtrl) return;

        try {
          window.getSelection()?.removeAllRanges();
        } catch (_) {}

        const target = extractTarget(e);
        if (!target) return;

        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();

        if (isAlt && !isCmdOrCtrl) {
          const openInBackground = e.shiftKey;
          window.top.postMessage(
            {
              __sfEnhancer: true,
              __sfSubtabOpener: true,
              action: 'openSubtab',
              target,
              options: { openInBackground }
            },
            '*'
          );
        } else if (isCmdOrCtrl && !isAlt) {
          const focus = !e.shiftKey;
          window.top.postMessage(
            {
              __sfEnhancer: true,
              __sfSubtabOpener: true,
              action: 'openPrimaryTab',
              target,
              options: { focus }
            },
            '*'
          );
        }
      },
      true
    );

    return; // Child frame work is done! No styles, observers, or page scripts.
  }

  // -------------------------------------------------------------
  // TOP WINDOW ONLY: Preload Styling, Interception & Page Script
  // -------------------------------------------------------------

  let activeEarlyMascotObs = null;
  let latestSubtabsEnabled = true;

  function getTabIconColor(rawSettings) {
    try {
      const s = rawSettings ? normalizeSettings(rawSettings) : null;
      const activeTheme = s && ThemeEngine ? ThemeEngine.resolveActiveTheme(s) : null;
      if (activeTheme && activeTheme.isFullPalette) {
        return activeTheme.textMuted || '#757575';
      }
      const otherTabs = document.querySelectorAll(
        'ul.pinnedItems > li.tabItem:not(.sf-home-tab-item), ' +
        'ul.tabBarItems > li.tabItem:not(.sf-home-tab-item), ' +
        '.navexConsoleTabContainer li.tabItem:not(.sf-home-tab-item), ' +
        'one-app-nav-bar-item-root:not(.sf-home-tab-item)'
      );
      for (const tab of otherTabs) {
        const liIcon = tab.querySelector('lightning-icon, lightning-primitive-icon');
        let shadowSvg = liIcon && liIcon.shadowRoot ? liIcon.shadowRoot.querySelector('svg') : null;
        if (!shadowSvg && liIcon && liIcon.shadowRoot) {
          const prim = liIcon.shadowRoot.querySelector('lightning-primitive-icon');
          if (prim && prim.shadowRoot) shadowSvg = prim.shadowRoot.querySelector('svg');
        }
        const icon = shadowSvg || tab.querySelector('svg, lightning-icon, lightning-primitive-icon, .slds-icon');
        if (icon) {
          const cs = window.getComputedStyle(icon);
          const col = cs.fill || cs.color;
          if (col && col !== 'none' && col !== 'transparent' && col !== 'rgba(0, 0, 0, 0)' &&
              col !== 'rgb(0, 0, 0)' && col !== 'rgb(24, 24, 24)' && col !== '#000000' && col !== '#181818') {
            return col;
          }
        }
      }
      const navMenuSvg = document.querySelector('.oneConsoleNav .navMenu svg');
      if (navMenuSvg) {
        const col = window.getComputedStyle(navMenuSvg).fill;
        if (col && col !== 'none' && col !== 'transparent' && col !== 'rgba(0, 0, 0, 0)' &&
            col !== 'rgb(0, 0, 0)' && col !== 'rgb(24, 24, 24)') {
          return col;
        }
      }
      for (const tab of otherTabs) {
        const text = tab.querySelector('.slds-truncate, a');
        if (text) {
          const cs = window.getComputedStyle(text);
          if (cs.color && cs.color !== 'rgb(0, 0, 0)' && cs.color !== 'rgb(24, 24, 24)' && cs.color !== '#000000' && cs.color !== '#181818') {
            return cs.color;
          }
        }
      }
    } catch (_) {}
    return '#757575';
  }

  function isHomeCandidateInPopupMenu(el) {
    return !!(el && el.closest && el.closest('.navMenu, section[role="dialog"], .slds-popover, .slds-dropdown, [role="menu"], [role="menuitem"], .slds-listbox, .slds-dropdown__item, .uiMenuItem, .menuItem'));
  }

  function findHomeCandidateElements() {
    const elements = new Set();
    try {
      const addIfValid = (el) => {
        if (el && !isHomeCandidateInPopupMenu(el)) elements.add(el);
      };
      document.querySelectorAll(
        '.oneConsoleNav > .appNavItems > .selectedListItem > a, ' +
        '.navexConsoleNav > .appNavItems > .selectedListItem > a, ' +
        '.tabsetHeader.slds-context-bar .slds-context-bar__object-switcher > a, ' +
        '.slds-context-bar.slds-context-bar_tabs .slds-context-bar__object-switcher > a'
      ).forEach(addIfValid);
    } catch (_) {}
    return Array.from(elements);
  }

  function syncHomeIconNavContext(rawSettings) {
    try {
      const s = rawSettings ? normalizeSettings(rawSettings) : null;
      const shouldHide = s ? ((s.modules?.subtabs !== false) && !!(s.hideAppName || s.subtabs?.hideAppName)) : false;
      const candidates = findHomeCandidateElements();
      const tabIconColor = getTabIconColor(s);

      try {
        if (document.documentElement) {
          document.documentElement.style.setProperty('--sf-tab-icon-color', tabIconColor);
          document.documentElement.style.removeProperty('--sf-home-tab-width');
        }
      } catch (_) {}

      // Defensive cleanup: never leave Home icon classes or inline overrides inside popup/dropdown menus
      try {
        document.querySelectorAll(
          '.navMenu .sf-home-tab-link, .slds-popover .sf-home-tab-link, section[role="dialog"] .sf-home-tab-link, .slds-dropdown .sf-home-tab-link, [role="menu"] .sf-home-tab-link, .menuItem .sf-home-tab-link, .slds-dropdown__item .sf-home-tab-link, .uiMenuItem .sf-home-tab-link'
        ).forEach((staleLink) => {
          staleLink.classList.remove('sf-home-tab-link');
          const staleIcon = staleLink.querySelector('.sf-home-icon');
          if (staleIcon) staleIcon.remove();
          ['display', 'align-items', 'justify-content', 'width', 'height', 'margin', 'padding', 'border', 'border-left', 'border-right', 'box-shadow', 'color', 'text-align', 'visibility', 'opacity'].forEach(p => staleLink.style.removeProperty(p));
          Array.from(staleLink.children).forEach(ch => ch.style.removeProperty('display'));
        });
      } catch (_) {}

      candidates.forEach((el) => {
        const target = el.tagName === 'A' ? el : (el.querySelector('a') || el);
        if (isHomeCandidateInPopupMenu(target)) return;
        const appNavItems = target.closest('.oneConsoleNav > .appNavItems');
        const parentItem = target.closest('.slds-context-bar__object-switcher, .slds-context-bar__item, li.tabItem, one-app-nav-bar-item-root');

        if (!shouldHide) {
          target.classList.remove('sf-home-tab-link');
          if (parentItem) parentItem.classList.remove('sf-home-tab-item');
          if (appNavItems) {
            appNavItems.classList.remove('sf-home-unified-tab');
            ['display', 'align-items', 'position', 'width', 'height', 'padding', 'margin', 'border', 'border-right'].forEach(p => appNavItems.style.removeProperty(p));
            const navMenu = appNavItems.querySelector('.navMenu');
            if (navMenu) {
              ['display', 'align-items', 'height', 'width', 'padding', 'margin', 'border', 'border-right', 'box-shadow'].forEach(p => navMenu.style.removeProperty(p));
              const nmAction = navMenu.querySelector('.slds-context-bar__icon-action');
              if (nmAction) {
                ['display', 'align-items', 'justify-content', 'width', 'height', 'padding', 'margin', 'border', 'box-shadow'].forEach(p => nmAction.style.removeProperty(p));
              }
            }
          }
          const icon = target.querySelector('.sf-home-icon');
          if (icon) icon.remove();
          ['display', 'align-items', 'justify-content', 'width', 'height', 'margin', 'padding', 'border', 'border-left', 'border-right', 'box-shadow', 'color', 'text-align', 'visibility', 'opacity'].forEach(p => target.style.removeProperty(p));
          Array.from(target.children).forEach(ch => ch.style.removeProperty('display'));
          if (parentItem) {
            parentItem.style.removeProperty('width');
            parentItem.style.removeProperty('min-width');
            parentItem.style.removeProperty('max-width');
            parentItem.style.removeProperty('flex');
            parentItem.style.removeProperty('align-self');
            parentItem.style.removeProperty('height');
            parentItem.style.removeProperty('padding');
            parentItem.style.removeProperty('margin');
            parentItem.style.removeProperty('border');
            parentItem.style.removeProperty('border-left');
            parentItem.style.removeProperty('border-right');
            parentItem.style.removeProperty('box-shadow');
            if (target.parentElement && target.parentElement !== parentItem) {
              target.parentElement.style.removeProperty('padding');
              target.parentElement.style.removeProperty('margin');
              target.parentElement.style.removeProperty('min-width');
              target.parentElement.style.removeProperty('width');
              target.parentElement.style.removeProperty('height');
              target.parentElement.style.removeProperty('display');
            }
            parentItem.querySelectorAll('button.close, button[title*="Close"], .closeButton').forEach(btn => btn.style.removeProperty('display'));
            const iconAction = parentItem.querySelector('.slds-context-bar__icon-action, .slds-context-bar__dropdown-trigger');
            if (iconAction) {
              iconAction.style.removeProperty('display');
              iconAction.style.removeProperty('border');
              iconAction.style.removeProperty('border-left');
              iconAction.style.removeProperty('border-right');
              iconAction.style.removeProperty('box-shadow');
              iconAction.style.removeProperty('background');
              iconAction.style.removeProperty('padding');
              iconAction.style.removeProperty('margin');
            }
          }
          return;
        }

        target.classList.add('sf-home-tab-link');
        target.style.setProperty('display', 'inline-flex', 'important');
        target.style.setProperty('align-items', 'center', 'important');
        target.style.setProperty('justify-content', 'center', 'important');
        target.style.setProperty('width', 'auto', 'important');
        target.style.setProperty('height', '100%', 'important');
        target.style.setProperty('margin', '0', 'important');
        target.style.setProperty('padding', '0 8px', 'important');
        target.style.setProperty('border', 'none', 'important');
        target.style.setProperty('border-left', 'none', 'important');
        target.style.setProperty('border-right', 'none', 'important');
        target.style.setProperty('box-shadow', 'none', 'important');
        target.style.setProperty('color', 'var(--sf-tab-icon-color, #757575)', 'important');
        target.style.setProperty('text-align', 'center', 'important');
        target.style.setProperty('visibility', 'visible', 'important');
        target.style.setProperty('opacity', '1', 'important');

        if (appNavItems) {
          // Lightning Console splits the active nav link (.selectedListItem) and object switcher dropdown (.navMenu) as siblings inside .appNavItems
          appNavItems.classList.add('sf-home-unified-tab');
          appNavItems.style.setProperty('display', 'inline-flex', 'important');
          appNavItems.style.setProperty('align-items', 'stretch', 'important');
          appNavItems.style.setProperty('position', 'relative', 'important');
          appNavItems.style.setProperty('width', 'auto', 'important');
          appNavItems.style.setProperty('height', '100%', 'important');
          appNavItems.style.setProperty('padding', '0 8px 0 0', 'important');
          appNavItems.style.setProperty('margin', '0', 'important');
          appNavItems.style.setProperty('border', 'none', 'important');
          appNavItems.style.setProperty('border-right', '1px solid var(--sf-nav-divider-color, rgb(201, 201, 201))', 'important');

          if (parentItem) {
            parentItem.classList.add('sf-home-tab-item');
            parentItem.style.setProperty('display', 'inline-flex', 'important');
            parentItem.style.setProperty('align-items', 'center', 'important');
            parentItem.style.setProperty('height', '100%', 'important');
            parentItem.style.setProperty('width', 'auto', 'important');
            parentItem.style.setProperty('min-width', '0', 'important');
            parentItem.style.setProperty('max-width', 'none', 'important');
            parentItem.style.setProperty('flex', '0 0 auto', 'important');
            parentItem.style.setProperty('padding', '0', 'important');
            parentItem.style.setProperty('margin', '0', 'important');
            parentItem.style.setProperty('border', 'none', 'important');
            parentItem.style.setProperty('border-left', 'none', 'important');
            parentItem.style.setProperty('border-right', 'none', 'important');
            parentItem.style.setProperty('box-shadow', 'none', 'important');
          }

          const navMenu = appNavItems.querySelector('.navMenu');
          if (navMenu) {
            navMenu.style.setProperty('display', 'inline-flex', 'important');
            navMenu.style.setProperty('align-items', 'center', 'important');
            navMenu.style.setProperty('height', '100%', 'important');
            navMenu.style.setProperty('width', 'auto', 'important');
            navMenu.style.setProperty('padding', '0', 'important');
            navMenu.style.setProperty('margin', '0', 'important');
            navMenu.style.setProperty('border', 'none', 'important');
            navMenu.style.setProperty('border-right', 'none', 'important');
            navMenu.style.setProperty('box-shadow', 'none', 'important');
            const nmAction = navMenu.querySelector('.slds-context-bar__icon-action');
            if (nmAction) {
              nmAction.style.setProperty('display', 'flex', 'important');
              nmAction.style.setProperty('align-items', 'center', 'important');
              nmAction.style.setProperty('justify-content', 'center', 'important');
              nmAction.style.setProperty('width', '24px', 'important');
              nmAction.style.setProperty('height', '100%', 'important');
              nmAction.style.setProperty('padding', '0', 'important');
              nmAction.style.setProperty('margin', '0', 'important');
              nmAction.style.setProperty('border', 'none', 'important');
              nmAction.style.setProperty('box-shadow', 'none', 'important');
            }
          }
        } else if (parentItem) {
          parentItem.classList.add('sf-home-tab-item');
          parentItem.style.setProperty('display', 'inline-flex', 'important');
          parentItem.style.setProperty('align-items', 'center', 'important');
          parentItem.style.setProperty('justify-content', 'center', 'important');
          parentItem.style.setProperty('align-self', 'stretch', 'important');
          parentItem.style.setProperty('height', '100%', 'important');
          parentItem.style.setProperty('width', 'auto', 'important');
          parentItem.style.setProperty('min-width', '0', 'important');
          parentItem.style.setProperty('max-width', 'none', 'important');
          parentItem.style.setProperty('flex', '0 0 auto', 'important');
          parentItem.style.setProperty('padding', '0 8px 0 0', 'important');
          parentItem.style.setProperty('margin', '0', 'important');
          parentItem.style.setProperty('border', 'none', 'important');
          parentItem.style.setProperty('border-left', 'none', 'important');
          parentItem.style.setProperty('border-right', '1px solid var(--sf-nav-divider-color, rgb(201, 201, 201))', 'important');
          parentItem.style.setProperty('box-shadow', 'none', 'important');
          parentItem.style.setProperty('visibility', 'visible', 'important');
          parentItem.style.setProperty('opacity', '1', 'important');
          if (target.parentElement && target.parentElement !== parentItem) {
            target.parentElement.style.setProperty('display', 'inline-flex', 'important');
            target.parentElement.style.setProperty('align-items', 'center', 'important');
            target.parentElement.style.setProperty('height', '100%', 'important');
            target.parentElement.style.setProperty('padding', '0', 'important');
            target.parentElement.style.setProperty('margin', '0', 'important');
            target.parentElement.style.setProperty('min-width', '0', 'important');
            target.parentElement.style.setProperty('width', 'auto', 'important');
          }
          parentItem.querySelectorAll('button.close, button[title*="Close"], .closeButton').forEach(btn => btn.style.setProperty('display', 'none', 'important'));

          // Integrate the dropdown arrow seamlessly into the tab with zero divider line
          const iconAction = parentItem.querySelector('.slds-context-bar__icon-action, .slds-context-bar__dropdown-trigger');
          if (iconAction) {
            iconAction.style.setProperty('display', 'inline-flex', 'important');
            iconAction.style.setProperty('align-items', 'center', 'important');
            iconAction.style.setProperty('justify-content', 'center', 'important');
            iconAction.style.setProperty('border', 'none', 'important');
            iconAction.style.setProperty('border-left', 'none', 'important');
            iconAction.style.setProperty('border-right', 'none', 'important');
            iconAction.style.setProperty('box-shadow', 'none', 'important');
            iconAction.style.setProperty('background', 'transparent', 'important');
            iconAction.style.setProperty('padding', '0', 'important');
            iconAction.style.setProperty('margin', '0 0 0 8px', 'important');
            const arrowBtn = iconAction.querySelector('button');
            if (arrowBtn) {
              arrowBtn.style.setProperty('display', 'inline-flex', 'important');
              arrowBtn.style.setProperty('border', 'none', 'important');
              arrowBtn.style.setProperty('border-left', 'none', 'important');
              arrowBtn.style.setProperty('border-right', 'none', 'important');
              arrowBtn.style.setProperty('box-shadow', 'none', 'important');
              arrowBtn.style.setProperty('background', 'transparent', 'important');
              arrowBtn.style.setProperty('padding', '0', 'important');
              arrowBtn.style.setProperty('margin', '0', 'important');
              arrowBtn.style.setProperty('color', 'var(--sf-tab-icon-color, #757575)', 'important');
            }
            const arrowSvg = iconAction.querySelector('svg');
            if (arrowSvg) {
              arrowSvg.style.setProperty('fill', 'var(--sf-tab-icon-color, #757575)', 'important');
              arrowSvg.style.setProperty('color', 'var(--sf-tab-icon-color, #757575)', 'important');
              arrowSvg.style.setProperty('width', '14px', 'important');
              arrowSvg.style.setProperty('height', '14px', 'important');
              const p = arrowSvg.querySelector('path');
              if (p) p.setAttribute('fill', 'currentColor');
            }
          }
        }

        const origLabel = (
          target.dataset.sfOrigLabel ||
          target.getAttribute('title') ||
          target.getAttribute('aria-label') ||
          (target.textContent || '').trim() ||
          'Console Navigation'
        ).trim();
        if (origLabel && !target.dataset.sfOrigLabel) {
          target.dataset.sfOrigLabel = origLabel;
        }
        if (!target.getAttribute('title')) {
          target.setAttribute('title', origLabel);
        }
        if (!target.getAttribute('aria-label')) {
          target.setAttribute('aria-label', origLabel);
        }

        // Clean up any old span icons
        target.querySelectorAll('span.sf-home-icon').forEach(sp => sp.remove());

        // Ensure single-color SVG Home icon matching tab icon color
        let svg = target.querySelector('svg.sf-home-icon');
        if (!svg) {
          const svgNs = 'http://www.w3.org/2000/svg';
          svg = document.createElementNS(svgNs, 'svg');
          svg.setAttribute('class', 'sf-home-icon');
          svg.setAttribute('viewBox', '1.5 2 21 19');
          svg.setAttribute('width', '18');
          svg.setAttribute('height', '18');
          svg.setAttribute('aria-hidden', 'true');
          svg.setAttribute('style', 'width: 18px !important; height: 18px !important; fill: var(--sf-tab-icon-color, #757575) !important; color: var(--sf-tab-icon-color, #757575) !important; display: block !important; margin: 0 !important; flex-shrink: 0 !important;');

          const path = document.createElementNS(svgNs, 'path');
          path.setAttribute('d', 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z');
          path.setAttribute('fill', 'currentColor');
          svg.appendChild(path);

          target.appendChild(svg);
        } else {
          svg.setAttribute('viewBox', '1.5 2 21 19');
          svg.setAttribute('width', '18');
          svg.setAttribute('height', '18');
          svg.style.setProperty('width', '18px', 'important');
          svg.style.setProperty('height', '18px', 'important');
          svg.style.setProperty('fill', 'var(--sf-tab-icon-color, #757575)', 'important');
          svg.style.setProperty('color', 'var(--sf-tab-icon-color, #757575)', 'important');
          svg.style.setProperty('margin', '0', 'important');
          svg.style.setProperty('display', 'block', 'important');
          const path = svg.querySelector('path');
          if (path) path.setAttribute('fill', 'currentColor');
        }

        Array.from(target.children).forEach((child) => {
          if (child !== svg) {
            child.style.setProperty('display', 'none', 'important');
          }
        });
      });
    } catch (_) {}
  }

  function generatePreloadTurboCSS(settings) {
    if (!settings || !settings.modules || settings.modules.turboMode !== true) return '';
    const t = normalizeTurboSettings(settings.turbo);
    const rules = [];
    if (t.workspaceContainment) {
      rules.push(`
        [data-sfe-turbo-inactive="true"] {
          content-visibility: hidden !important;
          contain: layout style paint !important;
        }
        [role="tabpanel"][aria-hidden="true"]:not(.oneUtilityBarPanel):not([class*="utilityBar" i]),
        .slds-tabs_default__content.slds-hide,
        .slds-tabs_scoped__content.slds-hide,
        .slds-tabs_card__content.slds-hide {
          contain: layout style paint !important;
        }
        .cuf-feedElement:not(:focus-within),
        .slds-feed__item:not(:focus-within),
        article.slds-post:not(:focus-within),
        runtime_sales_activities-activity-timeline-item:not(:focus-within) {
          content-visibility: auto;
          contain-intrinsic-size: auto 136px;
        }
      `);
    }
    if (t.instantUi) {
      rules.push(`
        html { scroll-behavior: auto !important; }
        .slds-dropdown, .slds-popover, .slds-modal, .slds-modal__container, .slds-backdrop,
        .slds-notify, li.tabItem, .tabHeader, .slds-button, button, a, input, textarea, select,
        .slds-combobox__input, .uiPanel, .forceHoverPanel {
          transition-duration: 0ms !important;
          transition-delay: 0ms !important;
        }
        .forcePlaceholder, .forcePlaceholder *, .stencil, .stencil *, .slds-stencil, .slds-stencil *,
        .loading-stencil, .loading-stencil *, [class*="PreviewStencil"] * {
          animation: none !important;
          transition: none !important;
        }
      `);
    }
    return rules.join('\n');
  }

  function injectPreloadStyles(rawSettings) {
    // Once page-script.js is live in the MAIN world, it manages all live stylesheets directly;
    // never re-inject preload <style> tags or re-run header inline mutations from content.js!
    if (document.documentElement && document.documentElement.dataset.sfMainWorldLoaded === 'true') {
      const stalePreload = document.getElementById('sf-preload-theme-style');
      if (stalePreload) stalePreload.remove();
      const staleTurbo = document.getElementById('sf-preload-turbo-style');
      if (staleTurbo) staleTurbo.remove();
      if (rawSettings && rawSettings.modules) {
        latestSubtabsEnabled = rawSettings.modules.subtabs !== false;
        latestClipboardFixEnabled = rawSettings.modules.clipboardFix !== false;
      }
      return;
    }

    let settings = rawSettings;
    try {
      if (!settings) {
        const pageStorage = window.wrappedJSObject?.localStorage || window.localStorage;
        const raw = (pageStorage ? pageStorage.getItem('sf_enhancer_settings') : null) ||
                    (pageStorage ? pageStorage.getItem('sf_appearance_settings') : null) ||
                    (document.documentElement?.dataset?.sfAppearance);
        if (raw) settings = JSON.parse(raw);
      }
    } catch (_) {}

    settings = normalizeSettings(settings);
    latestClipboardFixEnabled = settings.modules?.clipboardFix !== false;

    // 1. Loading Animation Preload (Independent of theming)
    const loadingUrl = getEffectiveLoadingUrl(settings);
    const loadingEnabled = settings.modules.loadingAnimation === true && !!loadingUrl;
    const loadingStyle = document.getElementById('sf-preload-loading-style');

    if (loadingEnabled) {
      const safeUrl = loadingUrl.replace(/"/g, '\\"');
      const loadingSize = ((settings.loadingImage && settings.loadingImage.size) || 64) + 'px';
      const loadingAnim = (settings.loadingImage && settings.loadingImage.rotate) ? 'sf-custom-spin 1.2s linear infinite' : 'none';

      if (document.documentElement) {
        document.documentElement.dataset.sfLoadingEnabled = 'true';
        document.documentElement.dataset.sfLoadingDisabled = 'false';
        document.documentElement.style.setProperty('--sf-custom-loading-img', `url("${safeUrl}")`, 'important');
        document.documentElement.style.setProperty('--sf-custom-loading-size', loadingSize, 'important');
        document.documentElement.style.setProperty('--sf-custom-loading-anim', loadingAnim, 'important');
      }

      const loadingCss = generateLoadingCSS(settings, loadingUrl);
      let el = loadingStyle;
      if (!el) {
        el = document.createElement('style');
        el.id = 'sf-preload-loading-style';
        const root = document.head || document.documentElement;
        if (root) root.appendChild(el);
      }
      if (el) el.textContent = loadingCss;
      startEarlyMascotInterceptor(loadingUrl, settings.loadingImage && settings.loadingImage.rotate);
    } else {
      if (document.documentElement) {
        document.documentElement.dataset.sfLoadingEnabled = 'false';
        document.documentElement.dataset.sfLoadingDisabled = 'true';
        document.documentElement.style.removeProperty('--sf-custom-loading-img');
        document.documentElement.style.removeProperty('--sf-custom-loading-size');
        document.documentElement.style.removeProperty('--sf-custom-loading-anim');
      }
      if (loadingStyle) loadingStyle.remove();
      if (activeEarlyMascotObs) {
        try { activeEarlyMascotObs.disconnect(); } catch (_) {}
        activeEarlyMascotObs = null;
      }
    }

    // 2. Theming Preload (Independent of loading animation)
    const themingStyle = document.getElementById('sf-preload-theme-style');
    if (settings.modules.theming === true) {
      const themeCss = generateThemeCSS(settings);
      if (themeCss) {
        let el = themingStyle;
        if (!el) {
          el = document.createElement('style');
          el.id = 'sf-preload-theme-style';
          const root = document.head || document.documentElement;
          if (root) root.appendChild(el);
        }
        if (el) el.textContent = themeCss;
      } else if (themingStyle) {
        themingStyle.remove();
      }
    } else if (themingStyle) {
      themingStyle.remove();
    }

    // 2b. Turbo Mode Preload (Zero-flash instant UI & containment before MAIN world boots)
    const turboPreloadStyle = document.getElementById('sf-preload-turbo-style');
    const turboCss = generatePreloadTurboCSS(settings);
    if (turboCss) {
      let el = turboPreloadStyle;
      if (!el) {
        el = document.createElement('style');
        el.id = 'sf-preload-turbo-style';
        const root = document.head || document.documentElement;
        if (root) root.appendChild(el);
      }
      if (el) el.textContent = turboCss;
    } else if (turboPreloadStyle) {
      turboPreloadStyle.remove();
    }

    latestSubtabsEnabled = settings.modules?.subtabs !== false;

    // 3. Compact Console Header: hide Console app label & convert Console nav item into compact icon button
    const hideAppNameStyle = document.getElementById('sf-hide-app-name-style');
    const shouldHideAppName = (settings.modules?.subtabs !== false) && !!(settings.hideAppName || settings.subtabs?.hideAppName);
    if (shouldHideAppName) {
      let el = hideAppNameStyle;
      if (!el) {
        el = document.createElement('style');
        el.id = 'sf-hide-app-name-style';
        const root = document.head || document.documentElement;
        if (root) root.appendChild(el);
      }
      if (el) {
        el.textContent = `
          /* Hide ONLY the App Name text next to App Launcher inside Lightning Console headers */
          .tabsetHeader.slds-context-bar span.slds-context-bar__app-name,
          .tabsetHeader.slds-context-bar span.appName,
          .slds-context-bar.slds-context-bar_tabs span.slds-context-bar__app-name,
          .slds-context-bar.slds-context-bar_tabs span.appName,
          .oneConsoleNav span.slds-context-bar__app-name,
          .oneConsoleNav span.appName,
          .navexConsoleNav span.slds-context-bar__app-name,
          .navexConsoleNav span.appName,
          .tabsetHeader.slds-context-bar .appName:not(a):not(button):not(:has(.appLauncher)):not(:has(button)),
          .tabsetHeader.slds-context-bar .slds-context-bar__app-name:not(a):not(button):not(:has(.appLauncher)):not(:has(button)),
          .slds-context-bar.slds-context-bar_tabs .appName:not(a):not(button):not(:has(.appLauncher)):not(:has(button)),
          .slds-context-bar.slds-context-bar_tabs .slds-context-bar__app-name:not(a):not(button):not(:has(.appLauncher)):not(:has(button)) {
            display: none !important;
          }

          /* Ensure App Launcher (waffle button) and its container remain completely visible in Console headers */
          .oneConsoleNav .appLauncher,
          .oneConsoleNav .slds-icon-waffle_container,
          .oneConsoleNav > .slds-context-bar__item:first-child,
          .tabsetHeader.slds-context-bar .slds-context-bar__primary > .slds-context-bar__item:first-child,
          .tabsetHeader.slds-context-bar .slds-context-bar__primary .slds-context-bar__item:has(.appLauncher),
          .slds-context-bar.slds-context-bar_tabs .slds-context-bar__primary > .slds-context-bar__item:first-child,
          .slds-context-bar.slds-context-bar_tabs .slds-context-bar__primary .slds-context-bar__item:has(.appLauncher) {
            display: inline-flex !important;
            visibility: visible !important;
            opacity: 1 !important;
          }

          /* Compact left spacing before App Launcher and restore crisp separation after App Launcher (Console only) */
          .tabsetHeader.slds-context-bar,
          .slds-context-bar.slds-context-bar_tabs {
            padding-left: 0 !important;
          }

          .tabsetHeader.slds-context-bar > .slds-context-bar__primary,
          .slds-context-bar.slds-context-bar_tabs > .slds-context-bar__primary {
            display: inline-flex !important;
            align-items: stretch !important;
            height: 100% !important;
            min-width: 0 !important;
            width: auto !important;
            padding: 0 !important;
            margin: 0 !important;
            border-right: none !important;
          }

          .oneConsoleNav,
          .navexConsoleNav {
            display: inline-flex !important;
            align-items: stretch !important;
            height: 100% !important;
            width: auto !important;
            padding: 0 !important;
            margin: 0 !important;
          }

          /* App Launcher item inside Lightning Console header */
          .oneConsoleNav > .slds-context-bar__item:first-child,
          .tabsetHeader.slds-context-bar .slds-context-bar__primary .slds-context-bar__item:has(.appLauncher),
          .slds-context-bar.slds-context-bar_tabs .slds-context-bar__primary .slds-context-bar__item:has(.appLauncher) {
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            flex: 0 0 auto !important;
            height: 100% !important;
            padding: 0 8px !important;
            margin: 0 !important;
            min-width: 0 !important;
            width: auto !important;
            max-width: none !important;
            border-right: 1px solid var(--sf-nav-divider-color, rgb(201, 201, 201)) !important;
          }

          .oneConsoleNav > .slds-context-bar__item:first-child .appLauncher,
          .tabsetHeader.slds-context-bar .slds-context-bar__primary .appLauncher,
          .slds-context-bar.slds-context-bar_tabs .slds-context-bar__primary .appLauncher {
            padding: 0 !important;
            margin: 0 auto !important;
            height: 100% !important;
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
          }

          .tabsetHeader.slds-context-bar .slds-context-bar__primary .slds-icon-waffle_container,
          .tabsetHeader.slds-context-bar .slds-context-bar__primary button.slds-icon-waffle_container,
          .oneConsoleNav .appLauncher button.slds-button,
          .oneConsoleNav .appLauncher .slds-context-bar__button {
            padding: 0 !important;
            margin: 0 auto !important;
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
          }

          .oneConsoleNav .slds-icon-waffle,
          .tabsetHeader.slds-context-bar .slds-icon-waffle {
            margin: 0 auto !important;
          }

          /* Lightning Console unified navigation tab wrapper (.oneConsoleNav > .appNavItems) */
          .oneConsoleNav > .appNavItems,
          .sf-home-unified-tab {
            display: inline-flex !important;
            align-items: stretch !important;
            position: relative !important;
            width: auto !important;
            height: 100% !important;
            padding: 0 8px 0 0 !important;
            margin: 0 !important;
            border: none !important;
            border-left: none !important;
            border-right: 1px solid var(--sf-nav-divider-color, rgb(201, 201, 201)) !important;
            transition: background-color 0.25s cubic-bezier(0.39, 0.575, 0.565, 1) !important;
            cursor: pointer !important;
          }

          .oneConsoleNav > .appNavItems > .selectedListItem,
          .oneConsoleNav > .appNavItems > .sf-home-tab-item {
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            height: 100% !important;
            width: auto !important;
            min-width: 0 !important;
            max-width: none !important;
            flex: 0 0 auto !important;
            padding: 0 !important;
            margin: 0 !important;
            border: none !important;
            border-left: none !important;
            border-right: none !important;
            box-shadow: none !important;
            background: transparent !important;
            position: static !important;
          }

          .oneConsoleNav > .appNavItems > .selectedListItem > a.sf-home-tab-link,
          .oneConsoleNav > .appNavItems > .selectedListItem > a {
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            height: 100% !important;
            width: auto !important;
            min-width: 0 !important;
            padding: 0 8px !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
            background: transparent !important;
          }

          .oneConsoleNav > .appNavItems > .navMenu {
            display: inline-flex !important;
            align-items: center !important;
            height: 100% !important;
            width: auto !important;
            min-width: 0 !important;
            padding: 0 !important;
            margin: 0 !important;
            border: none !important;
            border-right: none !important;
            box-shadow: none !important;
            background: transparent !important;
            position: static !important;
          }

          .oneConsoleNav > .appNavItems > .navMenu section[role="dialog"],
          .oneConsoleNav > .appNavItems > .navMenu .slds-popover,
          .sf-home-unified-tab > .navMenu section[role="dialog"],
          .sf-home-unified-tab > .navMenu .slds-popover {
            left: 0 !important;
            right: auto !important;
          }

          .oneConsoleNav > .appNavItems > .navMenu > .slds-context-bar__icon-action {
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            width: 24px !important;
            height: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
            background: transparent !important;
          }

          .oneConsoleNav > .appNavItems > .navMenu > .slds-context-bar__icon-action > button {
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            width: 24px !important;
            height: 24px !important;
            padding: 0 !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
            background: transparent !important;
            cursor: pointer !important;
          }

          .oneConsoleNav > .appNavItems > .navMenu > .slds-context-bar__icon-action > button svg {
            width: 14px !important;
            height: 14px !important;
          }

          .oneConsoleNav > .appNavItems:hover,
          .sf-home-unified-tab:hover {
            background-color: var(--sf-pinned-tab-hover-bg, var(--lwc-brandPrimaryTransparent10, rgba(109, 151, 196, 0.1))) !important;
          }

          .oneConsoleNav > .appNavItems:hover::before,
          .oneConsoleNav > .appNavItems:hover::after,
          .sf-home-unified-tab:hover::before,
          .sf-home-unified-tab:hover::after {
            display: none !important;
            content: none !important;
          }

          .oneConsoleNav > .appNavItems > .selectedListItem,
          .oneConsoleNav > .appNavItems > .selectedListItem *,
          .oneConsoleNav > .appNavItems > .navMenu,
          .oneConsoleNav > .appNavItems > .navMenu > .slds-context-bar__icon-action,
          .oneConsoleNav > .appNavItems > .navMenu > .slds-context-bar__icon-action > button,
          .oneConsoleNav > .appNavItems > .navMenu > .slds-context-bar__icon-action > button *,
          .sf-home-unified-tab > .selectedListItem,
          .sf-home-unified-tab > .selectedListItem *,
          .sf-home-unified-tab > .navMenu,
          .sf-home-unified-tab > .navMenu > .slds-context-bar__icon-action,
          .sf-home-unified-tab > .navMenu > .slds-context-bar__icon-action > button,
          .sf-home-unified-tab > .navMenu > .slds-context-bar__icon-action > button * {
            background: transparent !important;
            background-color: transparent !important;
            box-shadow: none !important;
          }

          .oneConsoleNav > .appNavItems > .selectedListItem::before,
          .oneConsoleNav > .appNavItems > .selectedListItem::after,
          .oneConsoleNav > .appNavItems > .selectedListItem *::before,
          .oneConsoleNav > .appNavItems > .selectedListItem *::after,
          .oneConsoleNav > .appNavItems > .navMenu::before,
          .oneConsoleNav > .appNavItems > .navMenu::after,
          .oneConsoleNav > .appNavItems > .navMenu > .slds-context-bar__icon-action::before,
          .oneConsoleNav > .appNavItems > .navMenu > .slds-context-bar__icon-action::after,
          .oneConsoleNav > .appNavItems > .navMenu > .slds-context-bar__icon-action > button::before,
          .oneConsoleNav > .appNavItems > .navMenu > .slds-context-bar__icon-action > button::after {
            display: none !important;
            content: none !important;
          }

          .oneConsoleObjectSwitcher,
          one-console-object-switcher {
            width: auto !important;
            min-width: 0 !important;
            height: 100% !important;
            display: inline-flex !important;
            align-items: center !important;
            padding: 0 !important;
            margin: 0 !important;
          }

          /* Console object-switcher fallback (when not inside .oneConsoleNav > .appNavItems) */
          .sf-home-tab-item:not(.selectedListItem),
          .slds-context-bar__object-switcher:not(.selectedListItem) {
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            align-self: stretch !important;
            height: 100% !important;
            min-height: 100% !important;
            width: auto !important;
            min-width: 0 !important;
            max-width: none !important;
            flex: 0 0 auto !important;
            padding: 0 8px 0 0 !important;
            margin: 0 !important;
            border: none !important;
            border-left: none !important;
            border-right: 1px solid var(--sf-nav-divider-color, rgb(201, 201, 201)) !important;
            box-shadow: none !important;
            box-sizing: border-box !important;
            visibility: visible !important;
            opacity: 1 !important;
            position: relative !important;
            cursor: pointer !important;
          }

          /* Remove dividers and pseudo-elements between Home link and dropdown arrow */
          .sf-home-tab-item:not(.selectedListItem)::before,
          .sf-home-tab-item:not(.selectedListItem)::after,
          .sf-home-tab-link::before,
          .sf-home-tab-link::after,
          .slds-context-bar__object-switcher > a::before,
          .slds-context-bar__object-switcher > a::after,
          .slds-context-bar__object-switcher > .slds-context-bar__label-action::before,
          .slds-context-bar__object-switcher > .slds-context-bar__label-action::after,
          .slds-context-bar__object-switcher > .slds-context-bar__icon-action::before,
          .slds-context-bar__object-switcher > .slds-context-bar__icon-action::after {
            display: none !important;
            content: none !important;
            border: none !important;
            box-shadow: none !important;
          }

          /* Hide close buttons in Home tab (pinned tabs do not have close buttons) */
          .sf-home-tab-item button.close,
          .sf-home-tab-item button[title*="Close"],
          .sf-home-tab-item .closeButton {
            display: none !important;
          }

          /* Integrate the dropdown arrow directly into the Home tab without divider or separate section look (fallback) */
          .sf-home-tab-item:not(.selectedListItem) .slds-context-bar__icon-action,
          .slds-context-bar__object-switcher:not(.selectedListItem) .slds-context-bar__icon-action,
          .sf-home-tab-item:not(.selectedListItem) .slds-context-bar__dropdown-trigger,
          .slds-context-bar__object-switcher:not(.selectedListItem) .slds-context-bar__dropdown-trigger,
          .sf-home-tab-item:not(.selectedListItem) one-app-nav-bar-menu-button {
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            border: none !important;
            border-left: none !important;
            border-right: none !important;
            box-shadow: none !important;
            background: transparent !important;
            background-color: transparent !important;
            padding: 0 !important;
            margin: 0 0 0 8px !important;
            height: 100% !important;
            min-height: 100% !important;
            width: 24px !important;
            min-width: 0 !important;
          }

          .sf-home-tab-item:not(.selectedListItem) .slds-context-bar__icon-action button,
          .sf-home-tab-item:not(.selectedListItem) .slds-context-bar__icon-action .slds-button,
          .slds-context-bar__object-switcher:not(.selectedListItem) .slds-context-bar__icon-action button,
          .slds-context-bar__object-switcher:not(.selectedListItem) .slds-context-bar__icon-action .slds-button,
          .sf-home-tab-item:not(.selectedListItem) button.slds-context-bar__button {
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            border: none !important;
            border-left: none !important;
            border-right: none !important;
            background: transparent !important;
            background-color: transparent !important;
            box-shadow: none !important;
            outline: none !important;
            padding: 0 !important;
            margin: 0 !important;
            width: 24px !important;
            min-width: 0 !important;
            height: 24px !important;
            color: var(--sf-tab-icon-color, #0176d3) !important;
            cursor: pointer !important;
          }

          /* Dropdown arrow icon styling: matching pinned tab chevron size */
          .sf-home-tab-item:not(.selectedListItem) .slds-context-bar__icon-action svg,
          .sf-home-tab-item:not(.selectedListItem) .slds-context-bar__icon-action lightning-primitive-icon,
          .slds-context-bar__object-switcher:not(.selectedListItem) .slds-context-bar__icon-action svg,
          .sf-home-tab-item:not(.selectedListItem) button.slds-context-bar__button svg {
            width: 14px !important;
            height: 14px !important;
            min-width: 14px !important;
            min-height: 14px !important;
            max-width: 14px !important;
            max-height: 14px !important;
            fill: var(--sf-tab-icon-color, #0176d3) !important;
            color: var(--sf-tab-icon-color, #0176d3) !important;
            display: inline-block !important;
            margin: 0 !important;
          }

          .sf-home-tab-item:not(.selectedListItem) .slds-context-bar__icon-action svg path,
          .slds-context-bar__object-switcher:not(.selectedListItem) .slds-context-bar__icon-action svg path {
            fill: var(--sf-tab-icon-color, #0176d3) !important;
          }

          /* Home tab link: inline-flex holding the icon, zero borders */
          .sf-home-tab-link,
          a.sf-home-tab-link,
          .oneConsoleNav > .appNavItems > .selectedListItem > a,
          .slds-context-bar__object-switcher > a:not(.menuItem):not([role="menuitem"]),
          .slds-context-bar__object-switcher > .slds-context-bar__label-action,
          .sf-home-tab-item > .slds-context-bar__label-action {
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            width: auto !important;
            min-width: 0 !important;
            height: 100% !important;
            padding: 0 8px !important;
            margin: 0 !important;
            border: none !important;
            border-left: none !important;
            border-right: none !important;
            box-shadow: none !important;
            box-sizing: border-box !important;
            color: var(--sf-tab-icon-color, #757575) !important;
            text-decoration: none !important;
            cursor: pointer !important;
            visibility: visible !important;
            opacity: 1 !important;
          }

          /* Hide all other children of the Home link except the home icon */
          .sf-home-tab-link > *:not(.sf-home-icon),
          .oneConsoleNav > .appNavItems > .selectedListItem > a > *:not(.sf-home-icon),
          .slds-context-bar__object-switcher > a:not(.menuItem):not([role="menuitem"]) > *:not(.sf-home-icon) {
            display: none !important;
          }

          .sf-home-tab-link::before,
          .sf-home-tab-link::after {
            display: none !important;
            content: none !important;
          }

          /* SVG Home Icon */
          .sf-home-icon,
          svg.sf-home-icon {
            width: 18px !important;
            height: 18px !important;
            min-width: 18px !important;
            min-height: 18px !important;
            max-width: 18px !important;
            max-height: 18px !important;
            display: block !important;
            margin: 0 !important;
            flex-shrink: 0 !important;
            fill: var(--sf-tab-icon-color, #757575) !important;
            color: var(--sf-tab-icon-color, #757575) !important;
          }

          .sf-home-icon path {
            fill: var(--sf-tab-icon-color, #757575) !important;
          }

          /* Unified hover state on the fallback tab container */
          .sf-home-tab-item:not(.selectedListItem):hover,
          .sf-home-tab-item:not(.selectedListItem):has(> *:hover),
          .slds-context-bar__object-switcher:not(.selectedListItem):has(> .sf-home-tab-link):hover {
            background-color: var(--sf-pinned-tab-hover-bg, var(--lwc-brandPrimaryTransparent10, rgba(109, 151, 196, 0.1))) !important;
          }

          .sf-home-tab-item > a,
          .sf-home-tab-item > a:hover,
          .sf-home-tab-item:not(.selectedListItem) > .slds-context-bar__icon-action,
          .sf-home-tab-item:not(.selectedListItem) > .slds-context-bar__icon-action:hover,
          .sf-home-tab-item:not(.selectedListItem) > .slds-context-bar__icon-action > button,
          .sf-home-tab-item:not(.selectedListItem) > .slds-context-bar__icon-action > button:hover {
            background: transparent !important;
            background-color: transparent !important;
            box-shadow: none !important;
          }
        `;
      }
      syncHomeIconNavContext(settings);
    } else if (hideAppNameStyle) {
      hideAppNameStyle.remove();
      syncHomeIconNavContext(settings);
    }
  }

  let earlyMascotStopTimer = null;

  function startEarlyMascotInterceptor(customImgUrl, shouldRotate) {
    if (activeEarlyMascotObs) {
      try { activeEarlyMascotObs.disconnect(); } catch (_) {}
      activeEarlyMascotObs = null;
    }
    clearTimeout(earlyMascotStopTimer);

    const anim = shouldRotate ? 'sf-custom-spin 1.2s linear infinite' : 'none';

    function checkImg(el) {
      const src = (el.src || el.getAttribute('src') || '').toLowerCase();
      const alt = (el.alt || el.getAttribute('alt') || '').toLowerCase();
      const title = (el.title || el.getAttribute('title') || '').toLowerCase();
      const isMascot =
        src.includes('astro') ||
        src.includes('codey') ||
        src.includes('einstein') ||
        src.includes('cloudy') ||
        src.includes('appy') ||
        src.includes('bear') ||
        src.includes('mascot') ||
        src.includes('illustration') ||
        src.includes('character') ||
        src.includes('salesforce-logo') ||
        alt.includes('loading') ||
        alt.includes('astro') ||
        title.includes('loading') ||
        (el.closest && el.closest('#auraLoadingBox, .auraLoadingBox, .slds-spinner_container, .loadingBox, .oneLoading'));

      if (isMascot && el.src !== customImgUrl) {
        el.src = customImgUrl;
        el.srcset = '';
        el.style.setProperty('object-fit', 'contain', 'important');
        el.style.setProperty('animation', anim, 'important');
        if (el.parentElement) {
          el.parentElement.style.setProperty('opacity', '1', 'important');
          el.parentElement.style.setProperty('visibility', 'visible', 'important');
        }
      }
    }

    function checkNode(el) {
      if (!el || el.nodeType !== 1) return;

      if (el.tagName === 'IMG') {
        checkImg(el);
        return;
      }

      if (el.querySelectorAll) {
        const imgs = el.querySelectorAll('img');
        for (let i = 0; i < imgs.length; i++) {
          checkImg(imgs[i]);
        }
      }

      if (
        el.id === 'auraLoadingBox' ||
        (el.classList && el.classList.contains('auraLoadingBox')) ||
        (el.classList && el.classList.contains('loadingBox')) ||
        (el.classList && el.classList.contains('oneLoading'))
      ) {
        const logo = el.querySelector ? el.querySelector('.logo, div[class*="logo"]') : null;
        if (logo) {
          logo.style.setProperty('background-image', `url("${customImgUrl}")`, 'important');
          logo.style.setProperty('background-size', 'contain', 'important');
          logo.style.setProperty('background-repeat', 'no-repeat', 'important');
          logo.style.setProperty('background-position', 'center', 'important');
          logo.style.setProperty('animation', anim, 'important');
          logo.style.setProperty('display', 'block', 'important');
          logo.style.setProperty('opacity', '1', 'important');
          logo.style.setProperty('visibility', 'visible', 'important');
        }
      }
    }

    try {
      checkNode(document.documentElement);
      activeEarlyMascotObs = new MutationObserver((mutations) => {
        for (const m of mutations) {
          for (let i = 0; i < m.addedNodes.length; i++) {
            checkNode(m.addedNodes[i]);
          }
        }
      });
      activeEarlyMascotObs.observe(document.documentElement, { childList: true, subtree: true });
      // Auto-disconnect early splash observer after initial page boot (CSS handles all runtime spinners)
      earlyMascotStopTimer = setTimeout(() => {
        if (activeEarlyMascotObs) {
          try { activeEarlyMascotObs.disconnect(); } catch (_) {}
          activeEarlyMascotObs = null;
        }
      }, 12000);
    } catch (_) {}
  }

  // Synchronously inject styles immediately at document_start in top window
  injectPreloadStyles();

  if (document.documentElement && api?.runtime?.getURL) {
    document.documentElement.dataset.sfParrotUrl = api.runtime.getURL('parrot.gif');
    document.documentElement.dataset.sfNyanUrl = api.runtime.getURL('nyan.gif');
  }

  // Inject page-script.js into the main page execution context so it can access window.$A and workspaceAPI
  function injectPageScript() {
    try {
      if (document.documentElement && document.documentElement.dataset.sfMainWorldLoaded === 'true') {
        return true;
      }
      const parent = document.head || document.documentElement;
      if (parent) {
        if (api?.runtime?.getURL) {
          parent.dataset.sfParrotUrl = api.runtime.getURL('parrot.gif');
          parent.dataset.sfNyanUrl = api.runtime.getURL('nyan.gif');
        }

        const script = document.createElement('script');
        script.async = false;
        script.src = api?.runtime?.getURL ? api.runtime.getURL('page-script.js') : 'page-script.js';
        script.dataset.parrotUrl = api?.runtime?.getURL ? api.runtime.getURL('parrot.gif') : 'parrot.gif';
        script.dataset.nyanUrl = api?.runtime?.getURL ? api.runtime.getURL('nyan.gif') : 'nyan.gif';
        script.onload = function () {
          this.remove();
        };
        parent.appendChild(script);
        return true;
      }
    } catch (_) {}
    return false;
  }

  if (!injectPageScript()) {
    const observer = new MutationObserver(() => {
      if (injectPageScript()) {
        observer.disconnect();
      }
    });
    observer.observe(document, { childList: true, subtree: true });
  }

  // Bridge between Browser Extension and Main Page Script
  function loadAndApplyStorageSettings() {
    if (!api || !api.storage || !api.storage.local) return;

    let applied = false;
    const applyFromStorage = (res) => {
      if (applied) return;
      applied = true;
      try {
        const loaded = res?.sf_enhancer_settings || res?.sf_appearance_settings;
        if (loaded) {
          const s = normalizeSettings(loaded);
          try {
            const pageStorage = window.wrappedJSObject?.localStorage || window.localStorage;
            if (pageStorage) {
              pageStorage.setItem('sf_enhancer_settings', JSON.stringify(s));
              pageStorage.setItem('sf_appearance_settings', JSON.stringify(s));
            }
          } catch (_) {}
          try {
            if (document.documentElement) {
              document.documentElement.dataset.sfAppearance = JSON.stringify(s);
            }
          } catch (_) {}
          injectPreloadStyles(s);
          window.postMessage({ __sfEnhancerAction: 'settingsUpdated', settings: s }, '*');
        } else {
          // If extension storage is completely empty (e.g. after remove+reinstall or switching unpacked/signed),
          // recover previously synced settings & installed .sfe.json plugins from Salesforce localStorage.
          try {
            const pageStorage = window.wrappedJSObject?.localStorage || window.localStorage;
            const rawLocal = pageStorage && (pageStorage.getItem('sf_enhancer_settings') || pageStorage.getItem('sf_appearance_settings'));
            if (rawLocal) {
              const parsedLocal = JSON.parse(rawLocal);
              if (parsedLocal && typeof parsedLocal === 'object') {
                const recovered = normalizeSettings(parsedLocal);
                if (document.documentElement) {
                  document.documentElement.dataset.sfAppearance = JSON.stringify(recovered);
                }
                injectPreloadStyles(recovered);
                api.storage.local.set({ sf_enhancer_settings: recovered, sf_appearance_settings: recovered }, () => {});
                window.postMessage({ __sfEnhancerAction: 'settingsUpdated', settings: recovered }, '*');
              }
            }
          } catch (_) {}
        }
      } catch (_) {}
    };

    try {
      const p = api.storage.local.get(['sf_enhancer_settings', 'sf_appearance_settings'], applyFromStorage);
      if (p && typeof p.then === 'function') {
        p.then(applyFromStorage).catch(() => {});
      }
    } catch (_) {}
  }

  loadAndApplyStorageSettings();

  let pendingContentSettings = null;
  let contentSettingsTimer = null;
  let lastBroadcastSettingsJson = '';

  function broadcastSettingsUpdated(s) {
    const serialized = JSON.stringify(s);
    if (serialized === lastBroadcastSettingsJson) return;
    lastBroadcastSettingsJson = serialized;
    pendingContentSettings = s;
    latestSubtabsEnabled = s.modules?.subtabs !== false;
    latestClipboardFixEnabled = s.modules?.clipboardFix !== false;

    try {
      const pageStorage = window.wrappedJSObject?.localStorage || window.localStorage;
      if (pageStorage) {
        pageStorage.setItem('sf_enhancer_settings', serialized);
        pageStorage.setItem('sf_appearance_settings', serialized);
      }
    } catch (_) {}
    try {
      if (document.documentElement) {
        document.documentElement.dataset.sfAppearance = serialized;
      }
    } catch (_) {}

    if (!document.documentElement || document.documentElement.dataset.sfMainWorldLoaded !== 'true') {
      injectPreloadStyles(s);
    }

    if (contentSettingsTimer) {
      clearTimeout(contentSettingsTimer);
    }
    contentSettingsTimer = setTimeout(() => {
      contentSettingsTimer = null;
      const toBroadcast = pendingContentSettings || s;
      window.postMessage({ __sfEnhancerAction: 'settingsUpdated', settings: toBroadcast }, '*');
    }, 16);
  }

  if (api && api.runtime && api.runtime.onMessage) {
    api.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (!message || !message.action) return;
      if (message.action === 'applyEnhancerSettings' || message.action === 'applyAppearanceSettings') {
        const s = normalizeSettings(message.settings);
        broadcastSettingsUpdated(s);
        if (sendResponse) sendResponse({ ok: true });
      } else if (message.action === 'linkInterceptorOpen' && message.target) {
        if (!isTopWindow) return;
        if (!isConsoleAppActive()) {
          if (sendResponse) sendResponse({ ok: false, reason: 'not-console' });
          return;
        }
        window.postMessage(
          {
            __sfEnhancerAction: 'linkInterceptorOpen',
            target: message.target
          },
          '*'
        );
        if (sendResponse) sendResponse({ ok: true });
      }
    });
  }

    if (api && api.storage && api.storage.onChanged) {
      api.storage.onChanged.addListener((changes, area) => {
        if (area !== 'local') return;
        const nextRaw = changes.sf_enhancer_settings?.newValue || changes.sf_appearance_settings?.newValue;
        if (nextRaw && typeof nextRaw === 'object') {
          const s = normalizeSettings(nextRaw);
          broadcastSettingsUpdated(s);
        }
      });
    }

  window.addEventListener('message', (event) => {
    try {
      // Respond to Console-state queries from Salesforce child frames (e.g. Visualforce / Reports)
      if (
        event.data &&
        event.data.__sfEnhancerAction === 'queryConsoleState' &&
        event.source &&
        event.source !== window &&
        isAllowedSalesforceOrigin(event.origin)
      ) {
        try {
          event.source.postMessage(
            {
              __sfEnhancerAction: 'consoleState',
              isConsole: isConsoleAppActive(),
              subtabsEnabled: latestSubtabsEnabled
            },
            event.origin || '*'
          );
        } catch (_) {}
        return;
      }

      // Security: Only accept internal configuration messages from the exact same window context
      if (event.source !== window || (event.origin && event.origin !== window.location.origin)) {
        return;
      }
      if (event.data && event.data.__sfEnhancerAction === 'saveSettings' && event.data.settings) {
        const s = normalizeSettings(event.data.settings);
        try {
          const pageStorage = window.wrappedJSObject?.localStorage || window.localStorage;
          if (pageStorage) {
            pageStorage.setItem('sf_enhancer_settings', JSON.stringify(s));
            pageStorage.setItem('sf_appearance_settings', JSON.stringify(s));
          }
        } catch (_) {}
        try {
          if (document.documentElement) {
            document.documentElement.dataset.sfAppearance = JSON.stringify(s);
          }
        } catch (_) {}
        injectPreloadStyles(s);
        if (api && api.storage && api.storage.local) {
          api.storage.local.set({ sf_enhancer_settings: s, sf_appearance_settings: s }, () => {});
        }
      } else if (event.data && event.data.__sfEnhancerAction === 'requestSettings') {
        loadAndApplyStorageSettings();
      }
    } catch (_) {}
  });
})();
