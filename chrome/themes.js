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
