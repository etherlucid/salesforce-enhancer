// ==UserScript==
// @name         Salesforce Enhancer
// @namespace    https://etherlucid.local/
// @version      1.7.0
// @description  Salesforce productivity: subtabs & tab drag-and-drop, Quick Views, Knowledge Quick Attach, Turbo Mode, declarative .sfe.json plugins, unified themes, and custom animations.
// @match        https://*.lightning.force.com/*
// @match        https://*.salesforce.com/*
// @match        https://*.force.com/*
// @match        https://*.visualforce.com/*
// @match        https://*.salesforce-setup.com/*
// @match        https://*.salesforce-communities.com/*
// @match        https://*.site.com/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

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

  if (window.__sfEnhancerInstalled || window.__sfSubtabOpenerInstalled) return;
  window.__sfEnhancerInstalled = true;
  window.__sfSubtabOpenerInstalled = true;
  if (document.documentElement) {
    document.documentElement.dataset.sfMainWorldLoaded = 'true';
  }

  // Global registry for Shadow Roots to support LWC Native Shadow DOM (Chrome & modern SF)
  const trackedShadowRoots = new Set();
  const nativeShadowRoots = new Set();
  const observedShadowRoots = new WeakSet();
  let dropdownObserver = null;

  function isRelevantObserverShadowHost(host) {
    if (!host || !host.tagName) return false;
    const tag = host.tagName.toLowerCase();
    return (
      tag.includes('list-view') ||
      tag.includes('object-home') ||
      tag.includes('combobox') ||
      tag.includes('listbox') ||
      tag.includes('picker') ||
      tag.includes('search') ||
      tag.includes('assistant') ||
      tag.includes('dialog')
    );
  }

  function pruneTrackedShadowRoots() {
    for (const sr of trackedShadowRoots) {
      if (!sr || !sr.host || !sr.host.isConnected) {
        trackedShadowRoots.delete(sr);
      }
    }
  }

  function observeShadowRoot(sr) {
    if (!sr || !dropdownObserver || observedShadowRoots.has(sr)) return;
    if (sr.host && !isRelevantObserverShadowHost(sr.host)) return;
    try {
      observedShadowRoots.add(sr);
      dropdownObserver.observe(sr, { childList: true, subtree: true });
    } catch (_) {}
  }

  function isNativeShadowRoot(sr) {
    return Boolean(sr && sr.adoptedStyleSheets !== undefined);
  }

  const origAttachShadow = Element.prototype.attachShadow;
  if (!Element.prototype._sfPatchedAttachShadow) {
    Element.prototype._sfPatchedAttachShadow = true;
    Element.prototype.attachShadow = function (...args) {
      const shadowRoot = origAttachShadow.apply(this, args);
      trackedShadowRoots.add(shadowRoot);
      const isNative = isNativeShadowRoot(shadowRoot);
      if (isNative) {
        nativeShadowRoots.add(shadowRoot);
      }
      this._sfShadowRoot = shadowRoot;
      if (isRelevantObserverShadowHost(this)) {
        observeShadowRoot(shadowRoot);
      }
      if (isNative && typeof observeContrastRoot === 'function') {
        observeContrastRoot(shadowRoot);
      }
      try {
        if (isNative) {
          const s = cachedSettings || (typeof getEnhancerSettings === 'function' ? getEnhancerSettings() : null);
          const activeTheme = window.SFEThemes ? window.SFEThemes.resolveActiveTheme(s) : null;
          if (activeTheme && activeTheme.isFullPalette && typeof syncStylesToShadowRoot === 'function') {
            syncStylesToShadowRoot(shadowRoot);
          }
          if (s && s.modules && s.modules.turboMode === true && typeof syncTurboToShadowRoot === 'function') {
            syncTurboToShadowRoot(shadowRoot, s);
          }
          if (s && s.modules && s.modules.richTextCodeBlocks === true && typeof syncRteCodeToShadowRoot === 'function') {
            syncRteCodeToShadowRoot(shadowRoot, s);
          }
        }
        if (typeof onRichTextShadowAttached === 'function') {
          onRichTextShadowAttached(this, shadowRoot);
        }
      } catch (_) {}
      return shadowRoot;
    };
  }

  const isTopWindow = window === window.top;

  let detectedParrot = (document.documentElement && document.documentElement.dataset && document.documentElement.dataset.sfParrotUrl)
    || (document.currentScript && document.currentScript.dataset && document.currentScript.dataset.parrotUrl)
    || (document.currentScript && document.currentScript.src ? document.currentScript.src.replace(/page-script\.js(?:\?.*)?$/, 'parrot.gif') : '');
  if (!detectedParrot) {
    const s = document.querySelector('script[src*="page-script.js"]');
    if (s && s.src) {
      detectedParrot = s.src.replace(/page-script\.js(?:\?.*)?$/, 'parrot.gif');
    }
  }
  const GIF_PARROT = detectedParrot || 'parrot.gif';

  let detectedNyan = (document.documentElement && document.documentElement.dataset && document.documentElement.dataset.sfNyanUrl)
    || (document.currentScript && document.currentScript.dataset && document.currentScript.dataset.nyanUrl)
    || (document.currentScript && document.currentScript.src ? document.currentScript.src.replace(/page-script\.js(?:\?.*)?$/, 'nyan.gif') : '');
  if (!detectedNyan) {
    const s = document.querySelector('script[src*="page-script.js"]');
    if (s && s.src) {
      detectedNyan = s.src.replace(/page-script\.js(?:\?.*)?$/, 'nyan.gif');
    }
  }
  const GIF_NYAN = detectedNyan || 'nyan.gif';
  const GIF_CAT = 'https://media.giphy.com/media/unQ3IJU2RG7DO/giphy.gif';
  const GIF_SPINNER = '';

  const PRESET_GIF_MAP = {
    parrot: GIF_PARROT,
    nyan: GIF_NYAN,
    cat: GIF_CAT,
    spinner: GIF_SPINNER,
    default: GIF_SPINNER
  };

  const SFEThemes = window.SFEThemes || null;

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
    // Migrate unmodified initial v1.3.2 Alt defaults to conflict-free Ctrl+Shift / Ctrl+Alt defaults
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
      if (typeof rawKeybinds[k] === 'string') {
        res[k] = rawKeybinds[k].trim();
      }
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

  const DEFAULT_SETTINGS = {
    version: '1.8.2',
    modules: {
      subtabs: true,
      quickViews: true,
      linkInterceptor: true,
      clipboardFix: true,
      richTextCodeBlocks: false,
      knowledgeQuickAttach: true,
      turboMode: false,
      inspectorMods: false,
      theming: false,
      loadingAnimation: false
    },
    subtabs: {
      hideAppName: false,
      keybinds: Object.assign({}, DEFAULT_KEYBINDS)
    },
    turbo: Object.assign({}, DEFAULT_TURBO_SETTINGS),
    knowledge: Object.assign({}, DEFAULT_KNOWLEDGE_SETTINGS),
    rteCode: Object.assign({}, DEFAULT_RTE_CODE_SETTINGS),
    hideAppName: false,
    inspectorMods: {
      mods: []
    },
    themes: {
      activeThemeId: null,
      applyToNavigation: true,
      customThemes: []
    },
    loadingImage: {
      url: GIF_PARROT,
      size: 64,
      rotate: false
    }
  };

  let cachedSettings = null;

  function normalizeSettings(raw) {
    if (!raw || typeof raw !== 'object') {
      return JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    }

    const hideAppName = raw.hideAppName !== undefined ? !!raw.hideAppName : (raw.subtabs && raw.subtabs.hideAppName !== undefined ? !!raw.subtabs.hideAppName : false);
    const keybinds = normalizeKeybinds(raw.subtabs && raw.subtabs.keybinds);
    const turbo = normalizeTurboSettings(raw.turbo);
    const knowledge = normalizeKnowledgeSettings(raw.knowledge);
    const rteCode = normalizeRteCodeSettings(raw.rteCode);
    const themes = (window.SFEThemes || SFEThemes)
      ? (window.SFEThemes || SFEThemes).normalizeThemesConfig(raw)
      : {
          activeThemeId: raw.themes && typeof raw.themes.activeThemeId === 'string' ? raw.themes.activeThemeId : null,
          applyToNavigation: raw.themes ? raw.themes.applyToNavigation !== false : true,
          customThemes: Array.isArray(raw.themes && raw.themes.customThemes) ? raw.themes.customThemes : []
        };

    const res = {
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
        theming: Boolean(themes.activeThemeId),
        loadingAnimation: raw.modules ? raw.modules.loadingAnimation === true : (raw.loadingImage ? raw.loadingImage.enabled === true : false)
      },
      subtabs: {
        hideAppName: hideAppName,
        keybinds: keybinds
      },
      turbo,
      knowledge,
      rteCode,
      hideAppName: hideAppName,
      inspectorMods: {
        mods: Array.isArray(raw.inspectorMods && raw.inspectorMods.mods)
          ? raw.inspectorMods.mods.filter((m) => m && typeof m === 'object' && m.id && m.target)
          : []
      },
      themes,
      loadingImage: {
        url: (raw.loadingImage && raw.loadingImage.url !== undefined) ? raw.loadingImage.url : (raw.loadingUrl || GIF_PARROT),
        size: (raw.loadingImage && raw.loadingImage.size) || 64,
        rotate: !!(raw.loadingImage && raw.loadingImage.rotate)
      }
    };

    return res;
  }

  function getEnhancerSettings() {
    if (cachedSettings) return cachedSettings;
    try {
      const raw = localStorage.getItem('sf_enhancer_settings') ||
                  localStorage.getItem('sf_appearance_settings') ||
                  document.documentElement?.dataset?.sfAppearance;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          cachedSettings = normalizeSettings(parsed);
          return cachedSettings;
        }
      }
    } catch (_) {}
    cachedSettings = normalizeSettings(DEFAULT_SETTINGS);
    return cachedSettings;
  }

  function saveEnhancerSettings(settings) {
    try {
      const s = normalizeSettings(settings);
      cachedSettings = s;
      localStorage.setItem('sf_enhancer_settings', JSON.stringify(s));
      localStorage.setItem('sf_appearance_settings', JSON.stringify(s));
      if (document.documentElement) {
        document.documentElement.dataset.sfAppearance = JSON.stringify(s);
      }
      window.postMessage({ __sfEnhancerAction: 'saveSettings', settings: s }, '*');
      window.postMessage({ __sfAppearanceAction: 'saveSettings', settings: s }, '*');
    } catch (_) {}
  }

  const getAppearanceSettings = getEnhancerSettings;
  const saveAppearanceSettings = saveEnhancerSettings;

  function getEffectiveAccent(settings) {
    const engine = window.SFEThemes || SFEThemes;
    if (!engine || !settings) return '#0176d3';
    const active = engine.resolveActiveTheme(settings);
    return active ? active.accent : '#0176d3';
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

  let cachedWorkspaceAPI = null;
  let lastNonSearchParentTabId = null;
  let preClickParentTabId = null;
  let preClickFocusedTabId = null;
  let preClickPrimaryTabIds = new Set();
  let preClickSubtabIds = new Set();

  // State for catching LWC Global Search instant-dropdown clicks where recordId isn't in DOM attributes
  let pendingInstantIntercept = null;
  let isInternalWorkspaceCall = false;

  const SF_ID_REGEX = /^[a-zA-Z0-9]{15,18}$/;
  const SF_CHECKSUM_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ012345';
  const RECORD_URL_REGEX = /\/lightning\/r\/(?:[a-zA-Z0-9_]+\/)?([a-zA-Z0-9]{15,18})(?:\/view|$|\?|#)/;

  /**
   * Strict Salesforce 15-char / 18-char Record ID validation.
   * Verifies the 3-char uppercase bitmask checksum on 18-char IDs so random 18-char
   * hex hashes / LWC DOM keys (like "e749965136cc4d4d9f") are never mistaken for records.
   */
  function isValidSalesforceId(str) {
    if (typeof str !== 'string') return false;
    const s = str.trim();
    if (s.length === 15) {
      return /^[a-zA-Z0-9]{5}00[a-zA-Z0-9]{8}$/.test(s);
    }
    if (s.length !== 18) return false;
    if (!/^[a-zA-Z0-9]{15}[A-Z0-5]{3}$/.test(s)) return false;
    let suffix = '';
    for (let i = 0; i < 3; i++) {
      let flags = 0;
      for (let j = 0; j < 5; j++) {
        const c = s.charCodeAt(i * 5 + j);
        if (c >= 65 && c <= 90) flags |= 1 << j;
      }
      suffix += SF_CHECKSUM_CHARS[flags];
    }
    return s.slice(15) === suffix;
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

  function isSafeTargetUrl(url) {
    if (!url || typeof url !== 'string') return true;
    const trimmed = url.trim().toLowerCase();
    if (trimmed.startsWith('javascript:') || trimmed.startsWith('data:') || trimmed.startsWith('vbscript:')) {
      return false;
    }
    return true;
  }

  function sanitizeHexColor(hex, fallback = '#8b5cf6') {
    if (!hex || typeof hex !== 'string') return fallback;
    const trimmed = hex.trim();
    return /^#[0-9a-fA-F]{3,8}$/.test(trimmed) ? trimmed : fallback;
  }

  // In the top window, listen for messages forwarded from child frames (e.g. Reports, Visualforce)
  if (isTopWindow) {
    window.addEventListener('message', (event) => {
      try {
        if (!event.origin || !isAllowedSalesforceOrigin(event.origin)) return;
        if (event.data && (event.data.__sfEnhancer === true || event.data.__sfSubtabOpener === true)) {
          const { action, target, options, command } = event.data;
          if (action === 'tabKeybind' && command) {
            executeTabKeybindCommand(command);
            return;
          }
          if (!target) return;
          if (action === 'openPrimaryTab') {
            openTargetAsPrimaryTab(target, options || {});
          } else if (action === 'openSubtab') {
            openTargetAsSubtab(target, options || {});
          }
        }
      } catch (_) {}
    });
  }

  /**
   * Show a small non-intrusive toast in the bottom-right corner
   */
  function showToast(text) {
    try {
      let toast = document.getElementById('sf-enhancer-toast') || document.getElementById('sf-subtab-opener-toast');
      if (!toast) {
        toast = document.createElement('div');
        toast.id = 'sf-enhancer-toast';
        Object.assign(toast.style, {
          position: 'fixed',
          bottom: '38px',
          right: '20px',
          zIndex: '999999',
          background: 'rgba(24, 24, 27, 0.92)',
          color: '#ffffff',
          padding: '7px 13px',
          borderRadius: '6px',
          fontSize: '12px',
          fontWeight: '500',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)',
          pointerEvents: 'none',
          transition: 'opacity 0.2s ease, transform 0.2s ease',
          opacity: '0',
          transform: 'translateY(6px)'
        });
        document.body.appendChild(toast);
      }
      toast.textContent = text;
      toast.style.opacity = '1';
      toast.style.transform = 'translateY(0)';
      clearTimeout(toast._hideTimer);
      toast._hideTimer = setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(6px)';
      }, 1600);
    } catch (_) {}
  }

  /**
   * Check whether a tab info object represents a Global Search results primary tab
   */
  function isSearchResultsTab(tabInfo) {
    if (!tabInfo) return false;
    const url = tabInfo.url || '';
    const title = (tabInfo.title || '').trim();
    return (
      url.includes('forceSearch:search') ||
      url.includes('/one/one.app#') ||
      title === 'Search' ||
      title.startsWith('Search ')
    );
  }

  /**
   * Check whether a tab cannot host subtabs (e.g. Search results or Home)
   * Note: List Views (including Knowledge, Cases, Accounts) CAN host subtabs in Console!
   */
  function isNonRecordHostTab(tabInfo) {
    if (!tabInfo) return false;
    if (isSearchResultsTab(tabInfo)) return true;
    const url = tabInfo.url || '';
    const title = (tabInfo.title || '').trim();
    return (
      url.includes('/lightning/page/home') ||
      url.includes('standard-home') ||
      title === 'Home'
    );
  }

  const CONSOLE_APP_SELECTOR =
    '.oneConsoleNav, .navexConsoleNav, .navexWorkspaceManager, .navexConsoleTabContainer, .oneConsoleTabContainer, .oneWorkspaceNavigationTabs, .oneConsoleLayoutContainer, .tabsetHeader.slds-context-bar, .slds-context-bar.slds-context-bar_tabs';

  let hostFrameIsConsole = false;

  if (!isTopWindow) {
    const queryHostConsoleState = () => {
      try {
        window.top.postMessage({ __sfEnhancerAction: 'queryConsoleState' }, '*');
      } catch (_) {}
    };
    window.addEventListener('message', (event) => {
      try {
        if (event.source !== window.top) return;
        if (!isAllowedSalesforceOrigin(event.origin)) return;
        if (event.data && event.data.__sfEnhancerAction === 'consoleState') {
          hostFrameIsConsole = !!event.data.isConsole;
        }
      } catch (_) {}
    });
    queryHostConsoleState();
    setTimeout(queryHostConsoleState, 1200);
    setTimeout(queryHostConsoleState, 3000);
  }

  /**
   * Synchronously detect whether the active Salesforce Lightning app uses Console navigation.
   */
  function isConsoleAppActive() {
    try {
      if (isTopWindow) {
        return !!document.querySelector(CONSOLE_APP_SELECTOR);
      }
      try {
        if (window.top && window.top.document) {
          return !!window.top.document.querySelector(CONSOLE_APP_SELECTOR);
        }
      } catch (_) {}
      return hostFrameIsConsole;
    } catch (_) {
      return false;
    }
  }

  /**
   * Authoritatively check Console navigation via lightning:workspaceAPI when available.
   */
  async function isConsoleNavigationActive(ws) {
    try {
      const api = ws || (await getWorkspaceAPI());
      if (api && typeof api.isConsoleNavigation === 'function') {
        const res = await api.isConsoleNavigation();
        if (typeof res === 'boolean') return res;
      }
    } catch (_) {}
    return isConsoleAppActive();
  }

  /**
   * Obtain (and cache) the Aura lightning:workspaceAPI component instance
   */
  function getWorkspaceAPI() {
    return new Promise((resolve, reject) => {
      if (cachedWorkspaceAPI && cachedWorkspaceAPI.isValid && cachedWorkspaceAPI.isValid()) {
        return resolve(cachedWorkspaceAPI);
      }
      if (!window.$A || typeof window.$A.createComponent !== 'function') {
        return reject(new Error('Aura ($A) not ready'));
      }
      window.$A.createComponent('lightning:workspaceAPI', {}, function (ws, status, error) {
        if (status === 'SUCCESS' && ws) {
          cachedWorkspaceAPI = ws;
          resolve(ws);
        } else {
          reject(new Error(error || 'Failed to create lightning:workspaceAPI'));
        }
      });
    });
  }

  /**
   * Keep track of the currently focused workspace tab so we always know
   * both the active tab and the last non-Search workspace tab.
   */
  async function snapshotTabState() {
    if (!isTopWindow || !isConsoleAppActive()) return;
    try {
      const ws = await getWorkspaceAPI();
      if (!(await isConsoleNavigationActive(ws))) return;
      const [focused, allTabs] = await Promise.all([
        ws.getFocusedTabInfo().catch(() => null),
        ws.getAllTabInfo ? ws.getAllTabInfo().catch(() => []) : Promise.resolve([])
      ]);

      if (Array.isArray(allTabs) && allTabs.length > 0) {
        preClickPrimaryTabIds = new Set(allTabs.map((t) => t.tabId));
        const nextSubIds = new Set();
        for (const t of allTabs) {
          if (t && Array.isArray(t.subtabs)) {
            for (const st of t.subtabs) {
              if (st && st.tabId) nextSubIds.add(st.tabId);
            }
          }
        }
        preClickSubtabIds = nextSubIds;
        if (typeof getStableTabOrder === 'function') {
          getStableTabOrder(allTabs, false, 'workspaces');
        }
      }

      if (focused && focused.tabId) {
        preClickFocusedTabId = focused.tabId;
        const parentId = focused.isSubtab ? focused.parentTabId : focused.tabId;
        preClickParentTabId = parentId;
        if (!isNonRecordHostTab(focused)) {
          lastNonSearchParentTabId = parentId;
        }
      }
    } catch (_) {}
  }

  /**
   * Determine the best parent workspace tab ID for opening the subtab:
   * - Normal Option+Click (⌥+Click): Opens inside the currently selected tab.
   *   If the current tab is Search or Home that cannot host subtabs,
   *   routes into the last active record tab, a pinned tab, or returns null so Salesforce
   *   can open the record under its configured parent workspace per Console Navigation Rules.
   */
  async function findTargetParentTabId(ws, preferPinnedOrPrevious = false) {
    let focused = null;
    try {
      focused = await ws.getFocusedTabInfo();
    } catch (_) {}

    const focusedIsNonRecord = isNonRecordHostTab(focused);
    const currentParentId = focused && !focusedIsNonRecord
      ? focused.isSubtab
        ? focused.parentTabId
        : focused.tabId
      : preClickParentTabId;

    if (preferPinnedOrPrevious || !currentParentId || focusedIsNonRecord) {
      try {
        const allTabs = (await ws.getAllTabInfo()) || [];

        if (lastNonSearchParentTabId && allTabs.some((t) => t.tabId === lastNonSearchParentTabId)) {
          return lastNonSearchParentTabId;
        }

        const anyPinned = allTabs.find((t) => t.pinned && !isNonRecordHostTab(t));
        if (anyPinned) return anyPinned.tabId;

        const anyRecordTab = allTabs.find((t) => !isNonRecordHostTab(t));
        if (anyRecordTab) return anyRecordTab.tabId;
      } catch (_) {}
    }

    if (currentParentId) return currentParentId;
    if (lastNonSearchParentTabId) return lastNonSearchParentTabId;
    return null;
  }

  /**
   * Open a Record ID or Lightning URL as a subtab in the target parent workspace tab
   */
  async function openTargetAsSubtab(target, { openInBackground = false, preferPinned = false, explicitParentTabId = null } = {}) {
    if (!target || (!target.recordId && !target.url && !target.pageReference)) return false;
    if (target.url && !isSafeTargetUrl(target.url)) return false;

    // Normalize recordId from url if missing and strip any stale ?ws= workspace routing param
    if (target.url) {
      let cleanUrl = String(target.url)
        .replace(/[?&]ws=[^&#]*/g, '')
        .replace(/\?&/, '?')
        .replace(/[?&]$/, '');
      try {
        if (typeof location !== 'undefined' && location.origin && cleanUrl.startsWith(location.origin + '/')) {
          cleanUrl = cleanUrl.slice(location.origin.length);
        }
      } catch (_) {}
      target.url = cleanUrl;
    }
    if (target.pageReference && target.pageReference.state && 'ws' in target.pageReference.state) {
      try {
        const cloned = JSON.parse(JSON.stringify(target.pageReference));
        if (cloned && cloned.state) delete cloned.state.ws;
        target.pageReference = cloned;
      } catch (_) {}
    }
    if (!target.recordId && target.url) {
      const m = target.url.match(RECORD_URL_REGEX);
      if (m && m[1]) target.recordId = m[1];
    }
    if (target.recordId && !target.url) {
      target.url = `/lightning/r/${target.recordId}/view`;
    }

    if (!isTopWindow) {
      window.top.postMessage(
        {
          __sfEnhancer: true,
          __sfSubtabOpener: true,
          action: 'openSubtab',
          target,
          options: { openInBackground, preferPinned, explicitParentTabId }
        },
        '*'
      );
      return true;
    }

    try {
      const ws = await getWorkspaceAPI();
      let parentTabId = explicitParentTabId || (await findTargetParentTabId(ws, preferPinned));
      try {
        const allTabs = (await ws.getAllTabInfo()) || [];
        const exists = allTabs.some((t) => t.tabId === parentTabId);
        if (!exists) {
          parentTabId = await findTargetParentTabId(ws, preferPinned);
        }
      } catch (_) {}

      try {
        const pInfo = await ws.getTabInfo({ tabId: parentTabId }).catch(() => null);
        if (pInfo && pInfo.isSubtab && pInfo.parentTabId) {
          parentTabId = pInfo.parentTabId;
        }
      } catch (_) {}

      if (!parentTabId) {
        // If there is no parent tab capable of hosting subtabs (e.g. currently viewing Search or Home),
        // route directly into ws.openTab(). Salesforce Console Navigation Rules will open the record
        // as a workspace tab or under its configured parent workspace tab.
        return await openTargetAsPrimaryTab(target, { focus: !openInBackground });
      }

      const tryOpenSubtabUnder = async (pId) => {
        const attempts = [];
        if (target.recordId) attempts.push({ parentTabId: pId, recordId: target.recordId, focus: !openInBackground });
        if (target.url) attempts.push({ parentTabId: pId, url: target.url, focus: !openInBackground });
        if (target.pageReference) attempts.push({ parentTabId: pId, pageReference: target.pageReference, focus: !openInBackground });

        let lastErr = null;
        let fallbackOtherParentId = null;
        for (const params of attempts) {
          try {
            const subId = await ws.openSubtab(params);
            if (!subId) continue;
            const info = await ws.getTabInfo({ tabId: subId }).catch(() => null);
            if (!info || !info.parentTabId || info.parentTabId === pId) {
              return subId;
            }
            // Salesforce routed it to a different workspace (e.g. an open Account workspace):
            // remember as fallback and try the next payload form (e.g. clean URL)
            fallbackOtherParentId = subId;
          } catch (err) {
            lastErr = err;
          }
        }
        if (fallbackOtherParentId) return fallbackOtherParentId;
        if (lastErr) throw lastErr;
        return null;
      };

      isInternalWorkspaceCall = true;
      try {
        const newSubtabId = await tryOpenSubtabUnder(parentTabId);
        if (!newSubtabId) throw new Error('openSubtab returned null');

        if (!openInBackground && ws.focusTab) {
          await activateWorkspaceAndSubtab(ws, parentTabId, newSubtabId);
        } else if (openInBackground && ws.focusTab) {
          const tabToPreserve = preClickFocusedTabId || explicitParentTabId;
          if (tabToPreserve) {
            await ws.focusTab({ tabId: tabToPreserve }).catch(() => {});
          }
        }
        showToast(openInBackground ? '↳ Opened in background subtab' : '↳ Opened in subtab');
        return true;
      } catch (firstErr) {
        if (preferPinned) {
          const fallbackParentId = await findTargetParentTabId(ws, true);
          if (fallbackParentId && fallbackParentId !== parentTabId) {
            try {
              const fallbackSubtabId = await tryOpenSubtabUnder(fallbackParentId);
              if (!fallbackSubtabId) throw new Error('fallback openSubtab returned null');
              if (!openInBackground && ws.focusTab) {
                await activateWorkspaceAndSubtab(ws, fallbackParentId, fallbackSubtabId);
              } else if (openInBackground && ws.focusTab) {
                const tabToPreserve = preClickFocusedTabId || explicitParentTabId;
                if (tabToPreserve) {
                  await ws.focusTab({ tabId: tabToPreserve }).catch(() => {});
                }
              }
              showToast(openInBackground ? '↳ Opened in background subtab' : '↳ Opened in workspace subtab');
              return true;
            } catch (_) {}
          }
        }

        // Essential Fallback: Records governed by Console Navigation Rules (such as child objects configured
        // to open as subtabs of a parent record) cannot be forced under an arbitrary parent workspace tab.
        // Calling ws.openTab() lets Salesforce's Console Navigation Manager locate or open the parent
        // workspace tab and place the subtab inside it.
        try {
          const primaryParams = { focus: !openInBackground };
          if (target.recordId) primaryParams.recordId = target.recordId;
          else if (target.url) primaryParams.url = target.url;
          else if (target.pageReference) primaryParams.pageReference = target.pageReference;

          const newTabId = await ws.openTab(primaryParams);
          if (newTabId) {
            if (openInBackground && ws.focusTab) {
              const tabToPreserve = preClickFocusedTabId || explicitParentTabId;
              if (tabToPreserve) {
                setTimeout(() => {
                  ws.focusTab({ tabId: tabToPreserve }).catch(() => {});
                }, 120);
              }
            } else if (!openInBackground && ws.focusTab) {
              await ws.focusTab({ tabId: newTabId }).catch(() => {});
              // If Salesforce opened a parent workspace tab, ensure the target subtab inside it is created and focused
              setTimeout(async () => {
                try {
                  const info = await ws.getTabInfo({ tabId: newTabId });
                  if (info && Array.isArray(info.subtabs) && info.subtabs.length > 0) {
                    const matchingSubtab = info.subtabs.find(
                      (s) => (target.recordId && s.recordId === target.recordId) ||
                             (target.url && s.url && s.url.includes(target.url))
                    ) || info.subtabs[info.subtabs.length - 1];
                    if (matchingSubtab && matchingSubtab.tabId) {
                      await ws.focusTab({ tabId: matchingSubtab.tabId }).catch(() => {});
                    }
                  } else if (target.recordId) {
                    // If the parent workspace tab opened without creating the subtab yet, open it directly
                    const subParams = { parentTabId: newTabId, recordId: target.recordId, focus: true };
                    const createdSubtabId = await ws.openSubtab(subParams).catch(() => null);
                    if (createdSubtabId && ws.focusTab) {
                      await ws.focusTab({ tabId: createdSubtabId }).catch(() => {});
                    }
                  }
                } catch (_) {}
              }, 80);
            }
            showToast(openInBackground ? '↳ Opened in background workspace' : '↳ Opened in parent workspace');
            return true;
          }
        } catch (tabErr) {
          // Native navigation event fallback
          if (window.$A && typeof window.$A.get === 'function') {
            if (target.recordId) {
              const navEvt = window.$A.get('e.force:navigateToSObject');
              if (navEvt) {
                navEvt.setParams({ recordId: target.recordId, slideDevName: 'detail' });
                navEvt.fire();
                showToast(openInBackground ? '↳ Opened in background' : '↳ Opened in parent workspace');
                return true;
              }
            }
            if (target.url) {
              const urlEvt = window.$A.get('e.force:navigateToURL');
              if (urlEvt) {
                urlEvt.setParams({ url: target.url });
                urlEvt.fire();
                showToast(openInBackground ? '↳ Opened in background' : '↳ Opened in parent workspace');
                return true;
              }
            }
          }
        }
        if (target.url) {
          window.location.assign(target.url);
          return true;
        }
        throw firstErr;
      } finally {
        isInternalWorkspaceCall = false;
      }
    } catch (err) {
      console.error('[SF Subtab Opener] Failed to open subtab:', err);
      if (target.url) {
        window.location.assign(target.url);
        return true;
      }
      return false;
    }
  }

  /**
   * Open a Record ID or Lightning URL as a new primary workspace tab
   */
  async function openTargetAsPrimaryTab(target, { focus = true } = {}) {
    if (!target || (!target.recordId && !target.url && !target.pageReference)) return false;
    if (target.url && !isSafeTargetUrl(target.url)) return false;

    if (!isTopWindow) {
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
      return true;
    }

    try {
      const ws = await getWorkspaceAPI();

      const buildParams = () => {
        const params = { focus, overrideNavRules: true };
        if (target.recordId) {
          params.recordId = target.recordId;
        } else if (target.url) {
          params.url = target.url;
        } else if (target.pageReference) {
          params.pageReference = target.pageReference;
        }
        return params;
      };

      isInternalWorkspaceCall = true;
      try {
        let newTabId = null;
        try {
          newTabId = await ws.openTab(buildParams());
        } catch (tabErr) {
          if (target.url && target.recordId) {
            newTabId = await ws.openTab({ url: target.url, focus, overrideNavRules: true });
          } else {
            throw tabErr;
          }
        }

        if (focus && newTabId && ws.focusTab) {
          await ws.focusTab({ tabId: newTabId }).catch(() => {});
          setTimeout(() => {
            ws.focusTab({ tabId: newTabId }).catch(() => {});
          }, 80);
        }
        showToast(focus ? '↳ Opened in workspace tab' : '↳ Opened in background workspace tab');
        return true;
      } catch (err) {
        // Fallback to native navigation event
        if (window.$A && typeof window.$A.get === 'function') {
          if (target.recordId) {
            const navEvt = window.$A.get('e.force:navigateToSObject');
            if (navEvt) {
              navEvt.setParams({ recordId: target.recordId, slideDevName: 'detail' });
              navEvt.fire();
              showToast(focus ? '↳ Opened in workspace tab' : '↳ Opened in background');
              return true;
            }
          }
          if (target.url) {
            const urlEvt = window.$A.get('e.force:navigateToURL');
            if (urlEvt) {
              urlEvt.setParams({ url: target.url });
              urlEvt.fire();
              showToast(focus ? '↳ Opened in workspace tab' : '↳ Opened in background');
              return true;
            }
          }
        }
        console.error('[SF Subtab Opener] Failed to open primary tab:', err);
        if (target.url) {
          window.location.href = target.url;
          return true;
        }
        return false;
      } finally {
        isInternalWorkspaceCall = false;
      }
    } catch (err) {
      console.error('[SF Subtab Opener] Failed to open primary tab:', err);
      return false;
    }
  }

  /**
   * Extract a Salesforce Record ID or /lightning/... URL from a DOM event's composedPath()
   */
  function extractTargetFromEvent(event) {
    const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
    if (!path.length && event.target) {
      path.push(event.target);
    }

    let rowKeyCandidate = null;
    let clickedInsideInteractiveControl = false;

    for (const node of path) {
      if (!node || node.nodeType !== 1) continue;

      const tag = node.tagName ? node.tagName.toUpperCase() : '';

      if (tag === 'INPUT' || tag === 'LIGHTNING-BUTTON-MENU' || tag === 'LIGHTNING-PRIMITIVE-CELL-CHECKBOX') {
        clickedInsideInteractiveControl = true;
      }

      // 1. Direct record ID on explicit record attributes (or generic data-* attributes on interactive elements only)
      const explicitRecordAttrs = ['data-recordid', 'data-record-id', 'data-target-id'];
      for (const attr of explicitRecordAttrs) {
        const val = node.getAttribute ? node.getAttribute(attr) : null;
        if (val && typeof val === 'string' && isValidSalesforceId(val)) {
          return { recordId: val.trim() };
        }
      }

      const role = node.getAttribute ? (node.getAttribute('role') || '').toLowerCase() : '';
      const isInteractiveEl =
        tag === 'A' ||
        tag === 'BUTTON' ||
        role === 'link' ||
        role === 'option' ||
        role === 'menuitem' ||
        tag.includes('LOOKUP') ||
        tag.includes('OUTPUT-FIELD');

      if (isInteractiveEl) {
        for (const attr of ['data-id', 'data-value', 'data-key', 'value']) {
          const val = node.getAttribute ? node.getAttribute(attr) : null;
          if (val && typeof val === 'string' && isValidSalesforceId(val)) {
            return { recordId: val.trim() };
          }
        }
      }

      const targetSel = (node.dataset && node.dataset.targetSelectionName) || (node.getAttribute ? node.getAttribute('data-target-selection-name') : null);
      if (targetSel && typeof targetSel === 'string') {
        const m = targetSel.match(/([a-zA-Z0-9]{15,18})/);
        if (m && isValidSalesforceId(m[1])) {
          return { recordId: m[1] };
        }
      }

      if (node.dataset) {
        const dsKeys = isInteractiveEl ? ['recordid', 'recordId', 'targetId', 'id', 'value'] : ['recordid', 'recordId', 'targetId'];
        for (const key of dsKeys) {
          const val = node.dataset[key];
          if (val && typeof val === 'string' && isValidSalesforceId(val)) {
            return { recordId: val.trim() };
          }
        }
      }

      // 2. Element href, data-url, or data-href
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
      } else if (node.href && typeof node.href.baseVal === 'string') {
        urlCandidates.push(node.href.baseVal);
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
        if (classicMatch && classicMatch[1] && isValidSalesforceId(classicMatch[1])) {
          return { recordId: classicMatch[1], url: trimmed };
        }

        const sObjMatch = (pathToCheck + hashToCheck).match(/\/sObject\/([a-zA-Z0-9]{15,18})(?:\/view|$|\?|#|\/|$)/i);
        if (sObjMatch && sObjMatch[1] && isValidSalesforceId(sObjMatch[1])) {
          return { recordId: sObjMatch[1], url: trimmed };
        }

        if (parsed && parsed.searchParams) {
          const idParam = parsed.searchParams.get('id') || parsed.searchParams.get('recordId');
          if (idParam && isValidSalesforceId(idParam)) {
            return { recordId: idParam, url: trimmed };
          }
        }

        if (pathToCheck.startsWith('/lightning/')) {
          const fullPath = parsed ? parsed.pathname + parsed.search + parsed.hash : trimmed;
          return { url: fullPath };
        }
      }

      // 3. lightning-datatable row key
      const rowKey = node.getAttribute ? node.getAttribute('data-row-key-value') : null;
      if (!rowKeyCandidate && rowKey && isValidSalesforceId(rowKey)) {
        rowKeyCandidate = rowKey;
      }
    }

    if (rowKeyCandidate && !clickedInsideInteractiveControl) {
      return { recordId: rowKeyCandidate };
    }

    return null;
  }

  /**
   * Disarm navigation intercept window
   */
  function disarmNavigationIntercept() {
    if (pendingInstantIntercept) {
      clearTimeout(pendingInstantIntercept.timer);
      clearInterval(pendingInstantIntercept.pollTimer);
      pendingInstantIntercept = null;
    }
  }

  /**
   * Arm a short intercept window (1.5s) when Option+Clicking an item
   * whose Record ID is hidden inside private LWC state.
   */
  function armNavigationIntercept(openInBackground = false, preferPinned = false) {
    if (!isTopWindow) return;
    disarmNavigationIntercept();

    const parentTabId = preClickParentTabId || lastNonSearchParentTabId;
    const focusedTabId = preClickFocusedTabId;
    const knownPrimaryTabs = new Set(preClickPrimaryTabIds);
    const knownSubtabIds = new Set(preClickSubtabIds);

    const state = {
      parentTabId,
      focusedTabId,
      openInBackground,
      preferPinned,
      knownPrimaryTabs,
      knownSubtabIds,
      timer: null,
      pollTimer: null
    };

    state.pollTimer = setInterval(async () => {
      if (pendingInstantIntercept !== state) return;
      try {
        const ws = await getWorkspaceAPI();
        const allTabs = (await ws.getAllTabInfo()) || [];

        // Case A: Salesforce natively opened the clicked record as a NEW subtab inside ANOTHER existing workspace
        // (e.g. an open Account workspace) instead of the user's currently focused workspace
        if (state.parentTabId && knownPrimaryTabs.size > 0) {
          let misroutedSubtab = null;
          for (const t of allTabs) {
            if (!t || t.tabId === state.parentTabId || !knownPrimaryTabs.has(t.tabId)) continue;
            const subs = Array.isArray(t.subtabs) ? t.subtabs : [];
            const newSub = subs.find((s) => s && s.tabId && !knownSubtabIds.has(s.tabId));
            if (newSub) {
              misroutedSubtab = newSub;
              break;
            }
          }
          if (misroutedSubtab) {
            disarmNavigationIntercept();
            const target = extractCleanTabTarget(misroutedSubtab);
            if (target && (target.recordId || target.url || target.pageReference)) {
              await ws.closeTab({ tabId: misroutedSubtab.tabId }).catch(() => {});
              await new Promise((r) => setTimeout(r, 60));
              await openTargetAsSubtab(target, {
                openInBackground: state.openInBackground,
                preferPinned: state.preferPinned,
                explicitParentTabId: state.preferPinned ? null : state.parentTabId
              });
            }
            return;
          }
        }

        const newPrimaryTab = allTabs.find(
          (t) =>
            !t.isSubtab &&
            t.tabId !== state.parentTabId &&
            knownPrimaryTabs.size > 0 &&
            !knownPrimaryTabs.has(t.tabId)
        );

        if (newPrimaryTab) {
          // Check if this new primary tab already has subtabs (e.g. Salesforce auto-opened a parent Account
          // workspace tab and placed the clicked Case subtab inside it per Console Navigation Rules)
          const tabInfo = await ws.getTabInfo({ tabId: newPrimaryTab.tabId }).catch(() => newPrimaryTab);
          let hasSubtabs = tabInfo && Array.isArray(tabInfo.subtabs) && tabInfo.subtabs.length > 0;
          let freshInfo = null;
          if (!hasSubtabs) {
            // Give Salesforce 100ms in case the subtab is being actively created
            await new Promise((r) => setTimeout(r, 100));
            freshInfo = await ws.getTabInfo({ tabId: newPrimaryTab.tabId }).catch(() => null);
            hasSubtabs = freshInfo && Array.isArray(freshInfo.subtabs) && freshInfo.subtabs.length > 0;
          }

          if (hasSubtabs) {
            disarmNavigationIntercept();
            const lastSub = freshInfo?.subtabs?.[freshInfo.subtabs.length - 1] || tabInfo?.subtabs?.[tabInfo.subtabs.length - 1];
            const childTarget = lastSub ? extractCleanTabTarget(lastSub) : null;
            if (state.parentTabId && childTarget && (childTarget.recordId || childTarget.url || childTarget.pageReference)) {
              // Relocate the clicked child record into the user's focused workspace and close the unwanted auto-opened parent workspace
              await ws.closeTab({ tabId: newPrimaryTab.tabId }).catch(() => {});
              await new Promise((r) => setTimeout(r, 60));
              await openTargetAsSubtab(childTarget, {
                openInBackground: state.openInBackground,
                preferPinned: state.preferPinned,
                explicitParentTabId: state.preferPinned ? null : state.parentTabId
              });
              return;
            }
            if (state.openInBackground && state.focusedTabId && ws.focusTab) {
              await ws.focusTab({ tabId: state.focusedTabId }).catch(() => {});
            } else if (!state.openInBackground && ws.focusTab) {
              await ws.focusTab({ tabId: newPrimaryTab.tabId }).catch(() => {});
              if (lastSub && lastSub.tabId) {
                await ws.focusTab({ tabId: lastSub.tabId }).catch(() => {});
              }
            }
            showToast(state.openInBackground ? '↳ Opened in background workspace' : '↳ Opened in parent workspace');
            return;
          }

          disarmNavigationIntercept();
          const target = {};
          if (newPrimaryTab.recordId) {
            target.recordId = newPrimaryTab.recordId;
          } else if (newPrimaryTab.url) {
            const m = newPrimaryTab.url.match(RECORD_URL_REGEX);
            if (m && m[1]) target.recordId = m[1];
            else target.url = newPrimaryTab.url;
          } else if (newPrimaryTab.pageReference) {
            target.pageReference = newPrimaryTab.pageReference;
          }

          const success = await openTargetAsSubtab(target, {
            openInBackground: state.openInBackground,
            preferPinned: state.preferPinned,
            explicitParentTabId: state.preferPinned ? null : state.parentTabId
          });

          // ONLY close the new primary tab if it was successfully attached as a subtab under parentTabId!
          // NEVER close it if it's the parent workspace tab that opened for this record.
          if (success && state.parentTabId && newPrimaryTab.tabId !== state.parentTabId) {
            await new Promise((r) => setTimeout(r, 100));
            const parentInfo = await ws.getTabInfo({ tabId: state.parentTabId }).catch(() => null);
            const isUnderParent = parentInfo && Array.isArray(parentInfo.subtabs) && parentInfo.subtabs.some(
              (s) => (target.recordId && s.recordId === target.recordId) ||
                     (target.url && s.url && s.url.includes(target.url))
            );
            if (isUnderParent) {
              const currentTabs = (await ws.getAllTabInfo()) || [];
              const stillExists = currentTabs.find((t) => t.tabId === newPrimaryTab.tabId);
              if (stillExists && (!Array.isArray(stillExists.subtabs) || stillExists.subtabs.length === 0)) {
                await ws.closeTab({ tabId: newPrimaryTab.tabId }).catch(() => {});
              }
            }
          }
        }
      } catch (_) {}
    }, 45);

    state.timer = setTimeout(() => {
      if (pendingInstantIntercept === state) {
        disarmNavigationIntercept();
      }
    }, 1500);

    pendingInstantIntercept = state;
  }

  /**
   * Hook Aura's Event.prototype.fire
   */
  function installAuraEventHook() {
    if (!window.$A || !window.$A.Event || !window.$A.Event.prototype || window.$A.Event.prototype.__sfSubtabHooked) {
      return false;
    }

    const origFire = window.$A.Event.prototype.fire;
    window.$A.Event.prototype.fire = function () {
      if (pendingInstantIntercept && !isInternalWorkspaceCall) {
        try {
          const params = typeof this.getParams === 'function' ? this.getParams() : null;
          if (params) {
            let target = null;
            if (params.recordId && SF_ID_REGEX.test(params.recordId)) {
              target = { recordId: params.recordId };
            } else if (params.url && typeof params.url === 'string') {
              const m = params.url.match(RECORD_URL_REGEX);
              if (m && m[1]) target = { recordId: m[1], url: params.url };
              else if (params.url.startsWith('/lightning/')) target = { url: params.url };
            } else if (params.pageReference && params.pageReference.attributes) {
              const attrs = params.pageReference.attributes;
              if (attrs.recordId && SF_ID_REGEX.test(attrs.recordId)) {
                target = { recordId: attrs.recordId };
              }
            }

            if (target) {
              const savedState = pendingInstantIntercept;
              disarmNavigationIntercept();
              openTargetAsSubtab(target, {
                openInBackground: savedState.openInBackground,
                preferPinned: savedState.preferPinned,
                explicitParentTabId: savedState.preferPinned ? null : savedState.parentTabId
              });
              return;
            }
          }
        } catch (_) {}
      }
      return origFire.apply(this, arguments);
    };
    window.$A.Event.prototype.__sfSubtabHooked = true;
    return true;
  }

  function initShadowSlotCopyFix() {
    if (window.__sfEnhancerSlotCopyFixInstalled) return;
    window.__sfEnhancerSlotCopyFixInstalled = true;

    // Capture unpatched native DOM tree getters at document_start BEFORE @lwc/synthetic-shadow
    // monkey-patches Node.prototype.childNodes / parentNode to return [] / null on LWC hosts & <slot>s.
    const rawChildNodesGetter = (() => {
      try {
        return Object.getOwnPropertyDescriptor(Node.prototype, 'childNodes')?.get || null;
      } catch (_) {
        return null;
      }
    })();
    const rawParentNodeGetter = (() => {
      try {
        return Object.getOwnPropertyDescriptor(Node.prototype, 'parentNode')?.get || null;
      } catch (_) {
        return null;
      }
    })();

    function getRawChildNodes(node) {
      if (!node) return [];
      if (rawChildNodesGetter) {
        try {
          const list = rawChildNodesGetter.call(node);
          if (list) return Array.from(list);
        } catch (_) {}
      }
      return Array.from(node.childNodes || []);
    }

    function getRawParentNode(node) {
      if (!node) return null;
      if (rawParentNodeGetter) {
        try {
          return rawParentNodeGetter.call(node) || null;
        } catch (_) {}
      }
      return node.parentNode || null;
    }

    let lastDblClickSlot = null;
    let lastDblClickEmail = '';
    let lastDblClickAt = 0;
    let lastPointerPath = [];
    let lastPointerFieldEl = null;
    let lastPointerAt = 0;
    let pointerDownX = 0;
    let pointerDownY = 0;

    const SINGLE_EMAIL_RE = /^[^\s@<>()[\]\\,;:@"]+@[^\s@<>()[\]\\,;:@"]+\.[A-Z]{2,}$/i;

    const isContentCopyFixActive = () =>
      Boolean(document.documentElement && document.documentElement.dataset.sfeContentCopyFix === 'true');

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
        const inNativeShadow = isNativeShadowRoot(rootNode);
        if (inNativeShadow && typeof node.assignedNodes === 'function') {
          try {
            const assignedFlat = node.assignedNodes({ flatten: true });
            if (assignedFlat && assignedFlat.length > 0) return Array.from(assignedFlat);
          } catch (_) {}
          try {
            const assignedDirect = node.assignedNodes();
            if (assignedDirect && assignedDirect.length > 0) return Array.from(assignedDirect);
          } catch (_) {}
        }
        // In @lwc/synthetic-shadow, slotted elements are physical light-DOM children of <slot>
        const rawSlotKids = getRawChildNodes(node);
        if (rawSlotKids.length > 0) return rawSlotKids;
        if (!inNativeShadow && typeof node.assignedNodes === 'function') {
          try {
            const assignedSyn = node.assignedNodes({ flatten: true });
            if (assignedSyn && assignedSyn.length > 0) return Array.from(assignedSyn);
          } catch (_) {}
        }
      }
      const sr = node.nodeType === 1 ? (node.shadowRoot || node._sfShadowRoot) : null;
      if (sr && isNativeShadowRoot(sr)) {
        const srKids = getRawChildNodes(sr);
        if (srKids.length > 0) return srKids;
      }
      const rawKids = getRawChildNodes(node);
      if (rawKids.length > 0) return rawKids;
      if (sr && !isNativeShadowRoot(sr)) {
        const synKids = getRawChildNodes(sr);
        if (synKids.length > 0) return synKids;
      }
      return [];
    }

    function getFlatParent(node) {
      if (!node) return null;
      if (node.assignedSlot) {
        const slotRoot = typeof node.assignedSlot.getRootNode === 'function' ? node.assignedSlot.getRootNode() : null;
        if (isNativeShadowRoot(slotRoot)) return node.assignedSlot;
      }
      const rawParent = getRawParentNode(node);
      if (rawParent) return rawParent;
      if (node.assignedSlot) return node.assignedSlot;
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

    /**
     * Collect all connected NATIVE ShadowRoots on the page.
     * Note: Selection.prototype.getComposedRanges({ shadowRoots }) strictly requires genuine
     * WebIDL ShadowRoot platform objects — passing @lwc/synthetic-shadow SyntheticShadowRoot
     * wrappers throws a WebIDL TypeError and aborts getComposedRanges!
     */
    function collectAllShadowRoots(root, priorityNodes = []) {
      const out = [];
      const seen = new Set();
      const addRoot = (sr) => {
        if (sr && isNativeShadowRoot(sr) && !seen.has(sr)) {
          seen.add(sr);
          out.push(sr);
        }
      };

      // 1. Always collect native shadow roots from priority nodes (event composedPath, recent pointer/dblclick) first
      for (const pn of priorityNodes) {
        let cur = pn;
        for (let i = 0; cur && i < 40; i++) {
          if (isNativeShadowRoot(cur)) {
            addRoot(cur);
          } else if (cur.nodeType === 1) {
            addRoot(cur.shadowRoot || cur._sfShadowRoot);
          }
          const rn = cur.getRootNode ? cur.getRootNode() : null;
          cur = getRawParentNode(cur) || (rn && rn.host) || null;
        }
      }

      // 2. Include all connected Native ShadowRoots tracked at attachShadow time
      for (const sr of nativeShadowRoots) {
        if (sr && sr.host?.isConnected !== false) addRoot(sr);
      }

      // 3. Walk visible flat-tree subtrees to catch any native ShadowRoots attached before script init
      const stack = [root || document.body || document.documentElement];
      let visited = 0;
      const walkedNodes = new WeakSet();
      while (stack.length > 0 && visited < 60000) {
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
          if (typeof isInactiveModWorkspace === 'function' && isInactiveModWorkspace(node)) {
            continue;
          }
          const sr = node.shadowRoot || node._sfShadowRoot;
          if (sr && !seen.has(sr)) {
            addRoot(sr);
          }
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
      const kids = getFlatChildren(node);
      if (kids.length === 0 && node.nodeType === 1) {
        const fallbackText = node.innerText || node.textContent || '';
        if (fallbackText.trim()) return fallbackText;
      }
      let out = '';
      for (const child of kids) {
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
        try {
          if (typeof s.setBaseAndExtent === 'function') {
            s.setBaseAndExtent(firstText, 0, lastText, endLen);
            return true;
          }
        } catch (_) {}
        try {
          if (firstText.getRootNode() === lastText.getRootNode()) {
            const range = document.createRange();
            range.setStart(firstText, 0);
            range.setEnd(lastText, endLen);
            s.removeAllRanges();
            s.addRange(range);
            return true;
          }
        } catch (_) {}
      }
      return false;
    }

    /**
     * Serialize the exact visible text between (startContainer, startOffset) and
     * (endContainer, endOffset) across the rendered flat tree (piercing Shadow DOM & <slot>s).
     */
    function serializeComposedRange(startContainer, startOffset, endContainer, endOffset) {
      if (!startContainer || !endContainer) return '';
      if (startContainer === endContainer && startContainer.nodeType === 3) {
        return normalizeCopiedText((startContainer.nodeValue || '').slice(startOffset, endOffset));
      }

      const lca = findFlatLca(startContainer, endContainer);
      if (!lca) return '';

      let state = 'before'; // 'before' | 'inside' | 'done'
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
          // Offset on an Element/ShadowRoot indexes into its real C++ DOM childNodes, EXCEPT when
          // a Native Shadow Host or Native <slot> has 0 light-DOM childNodes and renders via shadowRoot / assignedNodes.
          const domChildren = getRawChildNodes(node);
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
              // isEndEl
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
              // isEndEl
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
          tag === 'SLOT' ||
          tag === 'LIGHTNING-FORMATTED-EMAIL' ||
          tag === 'EMAILUI-FORMATTED-EMAIL-WRAPPER' ||
          tag === 'EMAILUI-FORMATTED-EMAIL-CONTACT' ||
          tag === 'LIGHTNING-FORMATTED-TEXT' ||
          tag === 'LIGHTNING-FORMATTED-NAME' ||
          tag === 'LIGHTNING-FORMATTED-PHONE' ||
          tag === 'LIGHTNING-FORMATTED-URL'
        ) {
          return node;
        }
        if (
          node.classList &&
          (node.classList.contains('test-id__field-value') ||
            node.classList.contains('fieldComponent') ||
            node.classList.contains('slds-form-element__static'))
        ) {
          return node;
        }
      }
      return null;
    }

    document.addEventListener(
      'mousedown',
      (e) => {
        try {
          if (isContentCopyFixActive()) return;
          const _modSettings = getEnhancerSettings();
          if (_modSettings.modules && _modSettings.modules.clipboardFix === false) return;
          pointerDownX = e.clientX || 0;
          pointerDownY = e.clientY || 0;
          const path = typeof e.composedPath === 'function' ? e.composedPath() : [e.target];
          if (!path || !path.length) return;
          // Disable native HTML5 link-drag on mailto: links BEFORE the browser's default mousedown drag detector runs,
          // allowing normal click-and-drag text selection across Contact Email links while preserving single-click mailto:!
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
          if (isContentCopyFixActive()) return;
          const _modSettings = getEnhancerSettings();
          if (_modSettings.modules && _modSettings.modules.clipboardFix === false) return;
          const path = typeof e.composedPath === 'function' ? e.composedPath() : [e.target];
          if (path && path.length) {
            lastPointerPath = path.slice(0, 35);
            lastPointerAt = Date.now();
            const fieldNode = findFieldValueContainerInPath(path);
            if (fieldNode) {
              lastPointerFieldEl = fieldNode;
            }
          }
          // If the user explicitly click-dragged a new selection, clear any prior double-click email override
          const draggedDist = Math.hypot((e.clientX || 0) - pointerDownX, (e.clientY || 0) - pointerDownY);
          if (draggedDist > 4) {
            lastDblClickEmail = '';
            lastDblClickSlot = null;
          }
        } catch (_) {}
      },
      true
    );

    // Belt-and-suspenders guard preventing HTML5 link-drag on mailto: email fields
    document.addEventListener(
      'dragstart',
      (e) => {
        try {
          if (isContentCopyFixActive()) return;
          const _modSettings = getEnhancerSettings();
          if (_modSettings.modules && _modSettings.modules.clipboardFix === false) return;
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
          if (isContentCopyFixActive()) return;
          const _modSettings = getEnhancerSettings();
          if (_modSettings.modules && _modSettings.modules.clipboardFix === false) return;
          const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
          const firstEl = path[0];
          if (
            firstEl &&
            firstEl.nodeType === 1 &&
            (firstEl.tagName === 'INPUT' || firstEl.tagName === 'TEXTAREA' || firstEl.isContentEditable)
          ) {
            return;
          }
          const foundSlot = findFieldValueContainerInPath(path);
          if (foundSlot) {
            lastDblClickSlot = foundSlot;
            lastDblClickAt = Date.now();
            const fullFieldText = normalizeCopiedText(readFlattenedSlotText(foundSlot));
            if (SINGLE_EMAIL_RE.test(fullFieldText)) {
              // Double-clicking an email address natively splits at '@', '.', or .word-break-ie11 line wraps
              // (selecting only "cc0001" or "m"). Expand selection to the entire email address!
              lastDblClickEmail = fullFieldText;
              selectEntireNodeContents(foundSlot);
            } else {
              lastDblClickEmail = '';
            }
          }
        } catch (_) {}
      },
      true
    );

    document.addEventListener(
      'copy',
      (e) => {
        try {
          if (isContentCopyFixActive() || e.defaultPrevented) return;
          const _modSettings = getEnhancerSettings();
          if (_modSettings.modules && _modSettings.modules.clipboardFix === false) return;
          if (!e.clipboardData) return;
          const path = typeof e.composedPath === 'function' ? e.composedPath() : [e.target];
          const firstEl = path[0];
          if (
            firstEl &&
            firstEl.nodeType === 1 &&
            (firstEl.tagName === 'INPUT' || firstEl.tagName === 'TEXTAREA' || firstEl.isContentEditable)
          ) {
            return;
          }

          const sel = window.getSelection ? window.getSelection() : null;
          const nativeText = sel ? normalizeCopiedText(sel.toString()) : '';

          // Collect all active native ShadowRoots on the page (prioritizing composedPath + recent pointer/dblclick path)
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
          const shadowRoots = collectAllShadowRoots(document.body || document.documentElement, priorityNodes);

          let composedText = '';

          // 1. Primary path: Selection.getComposedRanges() (exact Blink/Gecko flat-tree range across native shadow roots)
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

          // 3. Fallback: window Selection live range serialized through flat tree
          if (!composedText && sel && sel.rangeCount > 0) {
            const r = sel.getRangeAt(0);
            if (r && !r.collapsed) {
              composedText = serializeComposedRange(r.startContainer, r.startOffset, r.endContainer, r.endOffset);
            }
          }

          // 4. Double-clicked email field protection: if the user double-clicked an email address and the browser
          // either collapsed selection or only selected a sub-token ("cc0001", "cocentral", "com", "m"), copy full email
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

          // 5. Fallback: recent double-click, triple-click, or drag on a Shadow DOM <slot> / field value where selection collapsed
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

          // Override clipboard whenever the composed flat tree captured more text than native DOM copy
          // (fixes empty <slot></slot> copies, partial email double-clicks, and cross-shadow boundary truncations)
          if (composedText && (!nativeText || composedText.length > nativeText.length)) {
            e.clipboardData.setData('text/plain', composedText);
            e.preventDefault();
          }
        } catch (_) {}
      },
      true
    );
  }

  initShadowSlotCopyFix();

  if (isTopWindow) {
    initTabDragAndDrop();
    const initInterval = setInterval(() => {
      if (window.$A && typeof window.$A.createComponent === 'function') {
        installAuraEventHook();
        snapshotTabState();
        clearInterval(initInterval);
      }
    }, 500);
  }

  let snapshotDebounceTimer = null;
  function scheduleSnapshotTabState(delay = 250) {
    if (!isTopWindow) return;
    clearTimeout(snapshotDebounceTimer);
    snapshotDebounceTimer = setTimeout(() => {
      if (!activeTabDragState && !isInternalWorkspaceCall) {
        snapshotTabState();
      }
    }, delay);
  }

  let lastMouseDownPos = null;

  if (isTopWindow) {
    // Prevent browser text selection on modifier clicks (Lightning Console apps only)
    window.addEventListener(
      'selectstart',
      (event) => {
        const _modSettings = getEnhancerSettings();
        if (_modSettings.modules && _modSettings.modules.subtabs === false) return;
        if (!isConsoleAppActive()) return;
        if (event.altKey || event.metaKey || event.ctrlKey) {
          event.preventDefault();
        }
      },
      true
    );

    window.addEventListener(
      'mousedown',
      (event) => {
        if (event.button === 0) {
          lastMouseDownPos = {
            x: event.clientX,
            y: event.clientY,
            hadModifier: !!(event.altKey || event.metaKey || event.ctrlKey),
            at: Date.now()
          };
        }
        const _modSettings = getEnhancerSettings();
        if (_modSettings.modules && _modSettings.modules.subtabs === false) return;
        if (!isConsoleAppActive()) return;
        const isCmdOrCtrl = event.metaKey || event.ctrlKey;
        const isAlt = event.altKey;

        if ((isAlt || isCmdOrCtrl) && event.button === 0) {
          snapshotTabState();
          const target = extractTargetFromEvent(event);
          if (target) {
            event.preventDefault();
            try {
              window.getSelection()?.removeAllRanges();
            } catch (_) {}
            event.stopPropagation();
          }
        } else if (event.button === 0 && !isEditableKeyboardEvent(event)) {
          scheduleSnapshotTabState(350);
        }
      },
      true
    );

    window.addEventListener(
      'click',
      (event) => {
        if (event.button !== 0) return;
        const _modSettings = getEnhancerSettings();
        if (_modSettings.modules && _modSettings.modules.subtabs === false) return;
        if (!isConsoleAppActive()) return;

        const isCmdOrCtrl = event.metaKey || event.ctrlKey;
        const isAlt = event.altKey;

        if (!isAlt && !isCmdOrCtrl) return;

        // Ignore drag-selections (e.g. selecting text in an article and pressing Cmd slightly before releasing mouse)
        if (lastMouseDownPos && Date.now() - lastMouseDownPos.at < 10000) {
          const dx = Math.abs(event.clientX - lastMouseDownPos.x);
          const dy = Math.abs(event.clientY - lastMouseDownPos.y);
          if (dx > 6 || dy > 6 || (!lastMouseDownPos.hadModifier && isCmdOrCtrl)) {
            return;
          }
        }
        try {
          const sel = window.getSelection ? window.getSelection() : null;
          if (sel && !sel.isCollapsed && sel.toString().trim().length > 0) {
            return;
          }
        } catch (_) {}

        const target = extractTargetFromEvent(event);
        if (target) {
          try {
            window.getSelection()?.removeAllRanges();
          } catch (_) {}
        }

        // --- Scenario A: Alt / Option is held -> Open as SUBTAB ---
        if (isAlt && !isCmdOrCtrl) {
          const openInBackground = event.shiftKey;
          const preferPinned = false;

          if (target) {
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();

            if (target.recordId && !target.url) {
              target.url = `/lightning/r/${target.recordId}/view`;
            }

            openTargetAsSubtab(target, {
              openInBackground,
              preferPinned
            }).then(() => {
              setTimeout(() => {
                document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
              }, 120);
            }).catch(() => {
              if (target.url) window.location.assign(target.url);
            });
            return;
          }

          armNavigationIntercept(openInBackground, preferPinned);
          return;
        }

        // --- Scenario B: Cmd (Mac) or Ctrl (PC) is held -> Open as NEW PRIMARY WORKSPACE TAB ---
        if (isCmdOrCtrl && !isAlt) {
          if (target) {
            event.preventDefault();
            event.stopPropagation();
            event.stopImmediatePropagation();

            setTimeout(() => {
              document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
            }, 50);

            const focus = !event.shiftKey;
            openTargetAsPrimaryTab(target, { focus });
            return;
          }
        }
      },
      true
    );

    window.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Enter') return;
        const _modSettings = getEnhancerSettings();
        if (_modSettings.modules && _modSettings.modules.subtabs === false) return;
        if (!isConsoleAppActive()) return;
        const isCmdOrCtrl = event.metaKey || event.ctrlKey;
        const isAlt = event.altKey;

        if (isAlt && !isCmdOrCtrl) {
          snapshotTabState();
          const openInBackground = event.shiftKey;
          armNavigationIntercept(openInBackground, false);
        }
      },
      true
    );
  }

  /* ==========================================================================
     TAB & SUBTAB KEYBOARD SHORTCUTS (v1.3.2)
     ========================================================================== */

  const IGNORED_MODIFIER_CODES = new Set([
    'ShiftLeft', 'ShiftRight',
    'ControlLeft', 'ControlRight',
    'AltLeft', 'AltRight',
    'MetaLeft', 'MetaRight',
    'CapsLock'
  ]);

  function isEditableKeyboardEvent(event) {
    const path = typeof event.composedPath === 'function' ? event.composedPath() : [event.target];
    for (const node of path) {
      if (!node || node.nodeType !== 1) continue;
      const tag = node.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
      if (node.isContentEditable || node.getAttribute?.('contenteditable') === 'true') return true;
      const role = node.getAttribute?.('role');
      if (role === 'textbox' || role === 'combobox' || role === 'searchbox') return true;
    }
    return false;
  }

  function normalizeKeyComboFromEvent(event) {
    if (!event || !event.code || IGNORED_MODIFIER_CODES.has(event.code)) return '';
    const parts = [];
    if (event.ctrlKey) parts.push('Ctrl');
    if (event.altKey) parts.push('Alt');
    if (event.shiftKey) parts.push('Shift');
    if (event.metaKey) parts.push('Meta');
    parts.push(event.code);
    return parts.join('+');
  }

  let isKeybindCommandRunning = false;
  let isSyntheticTabReorder = false;
  const logicalTabOrderCache = new Map(); // scopeKey -> string[] (tabIds)

  function getTabBarItemsInDom(isSubtab) {
    const selector = isSubtab
      ? '.navexConsoleTabContainer[aria-label="Active Workspace Subtabs"] li.tabItem, .navexConsoleSubtabContainer li.tabItem, ul.slds-sub-tabs li.slds-sub-tabs__item, li.slds-sub-tabs__item'
      : '.navexConsoleTabContainer[aria-label="Workspaces"] li.tabItem, .navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]) li.tabItem';
    const seen = new Set();
    const out = [];
    try {
      const nodes = document.querySelectorAll(selector);
      for (const li of nodes) {
        if (!li || seen.has(li)) continue;
        if (li.classList && li.classList.contains('hidden')) continue;
        if (!isSubtab && isSubtabElement(li)) continue;
        const rect = li.getBoundingClientRect ? li.getBoundingClientRect() : null;
        if (rect && rect.width <= 0 && rect.height <= 0) continue;
        const tid = getTabIdFromElement(li);
        if (!tid) continue;
        seen.add(li);
        out.push({ li, tabId: tid });
      }
    } catch (_) {}
    return out;
  }

  function moveLogicalTabRelative(scopeKey, sourceId, targetId, delta) {
    if (!scopeKey || !sourceId || !targetId || sourceId === targetId) return;
    const order = logicalTabOrderCache.get(scopeKey);
    if (!Array.isArray(order)) return;
    const srcIdx = order.indexOf(sourceId);
    if (srcIdx < 0 || order.indexOf(targetId) < 0) return;
    const next = order.slice();
    next.splice(srcIdx, 1);
    const dstIdx = next.indexOf(targetId);
    if (dstIdx < 0) return;
    next.splice(delta < 0 ? dstIdx : dstIdx + 1, 0, sourceId);
    logicalTabOrderCache.set(scopeKey, next);
  }

  /**
   * Maintain a stable logical tab order across visible tabs and "More" overflow tabs.
   * When Salesforce focuses a tab from the "More" dropdown, Salesforce mutates both the DOM
   * and ws.getAllTabInfo() by promoting that tab into the last visible slot and pushing the
   * previous slot occupant to the top of "More". Preserving logical order makes cycling
   * through "More" tabs seamless in both directions while still respecting genuine drag reorders.
   */
  function getStableTabOrder(rawTabs, isSubtab, scopeKey = isSubtab ? 'subtabs' : 'workspaces') {
    if (!Array.isArray(rawTabs) || rawTabs.length <= 1) return rawTabs || [];

    const byId = new Map();
    const pinnedApi = [];
    const unpinnedApi = [];
    for (const t of rawTabs) {
      if (!t || !t.tabId || byId.has(t.tabId)) continue;
      byId.set(t.tabId, t);
      if (t.pinned) pinnedApi.push(t.tabId);
      else unpinnedApi.push(t.tabId);
    }

    const visibleDomIds = getTabBarItemsInDom(isSubtab)
      .map((item) => item.tabId)
      .filter((id) => byId.has(id));

    const visiblePinned = visibleDomIds.filter((id) => byId.get(id).pinned);
    const visibleUnpinned = visibleDomIds.filter((id) => !byId.get(id).pinned);

    // Pinned tabs do not overflow into "More"; always honor their live visual order
    const pinnedOrder = [
      ...visiblePinned,
      ...pinnedApi.filter((id) => !visiblePinned.includes(id))
    ];

    const prevOrder = logicalTabOrderCache.get(scopeKey);
    let unpinnedOrder;

    if (!Array.isArray(prevOrder) || prevOrder.length === 0) {
      // Initial snapshot: visible unpinned tabs left-to-right, then overflow ("More") tabs
      unpinnedOrder = [
        ...visibleUnpinned,
        ...unpinnedApi.filter((id) => !visibleUnpinned.includes(id))
      ];
    } else {
      const prevUnpinned = prevOrder.filter((id) => byId.has(id) && !byId.get(id).pinned);
      const prevSet = new Set(prevUnpinned);

      // Append newly opened unpinned tabs in their current visual/API order
      const addedUnpinned = [
        ...visibleUnpinned.filter((id) => !prevSet.has(id)),
        ...unpinnedApi.filter((id) => !prevSet.has(id) && !visibleUnpinned.includes(id))
      ];
      unpinnedOrder = [...prevUnpinned, ...addedUnpinned];

      // Under Salesforce "More" overflow swaps, visibleUnpinned always remains a strictly
      // increasing subsequence of unpinnedOrder. If not, a genuine visual reorder occurred.
      if (visibleUnpinned.length > 1) {
        let lastPos = -1;
        let isSubsequence = true;
        for (const id of visibleUnpinned) {
          const pos = unpinnedOrder.indexOf(id);
          if (pos <= lastPos) {
            isSubsequence = false;
            break;
          }
          lastPos = pos;
        }
        if (!isSubsequence) {
          const visSet = new Set(visibleUnpinned);
          unpinnedOrder = [
            ...visibleUnpinned,
            ...unpinnedOrder.filter((id) => !visSet.has(id))
          ];
        }
      }
    }

    const fullOrder = [...pinnedOrder, ...unpinnedOrder];
    logicalTabOrderCache.set(scopeKey, fullOrder);
    return fullOrder.map((id) => byId.get(id)).filter(Boolean);
  }

  async function cycleWorkspaceTab(ws, delta) {
    const [rawAllTabs, focused] = await Promise.all([
      ws.getAllTabInfo().catch(() => []),
      ws.getFocusedTabInfo().catch(() => null)
    ]);
    const allTabs = getStableTabOrder(rawAllTabs, false, 'workspaces');
    if (!Array.isArray(allTabs) || allTabs.length === 0) return;
    if (allTabs.length === 1) {
      showToast('Only one workspace tab open');
      return;
    }
    const activeWsId = focused ? (focused.isSubtab && focused.parentTabId ? focused.parentTabId : focused.tabId) : null;
    let idx = activeWsId ? allTabs.findIndex((t) => t.tabId === activeWsId) : 0;
    if (idx < 0) idx = 0;
    const nextTab = allTabs[(idx + delta + allTabs.length) % allTabs.length];
    if (nextTab && nextTab.tabId) {
      await activateWorkspaceAndSubtab(ws, nextTab.tabId, null, { preserveActiveSubtab: true });
    }
  }

  async function cycleSubtabInWorkspace(ws, delta) {
    const focused = await ws.getFocusedTabInfo().catch(() => null);
    if (!focused || !focused.tabId) return;
    const parentId = focused.isSubtab && focused.parentTabId ? focused.parentTabId : focused.tabId;
    const parentInfo = await ws.getTabInfo({ tabId: parentId }).catch(() => null);
    if (!parentInfo) return;
    const rawSubList = Array.isArray(parentInfo.subtabs) ? parentInfo.subtabs : [];
    const subList = getStableTabOrder(rawSubList, true, `subtabs:${parentId}`);
    const cycle = [parentInfo, ...subList];
    if (cycle.length <= 1) {
      showToast('No subtabs in active workspace');
      return;
    }
    let idx = cycle.findIndex((t) => t && t.tabId === focused.tabId);
    if (idx < 0) idx = 0;
    const target = cycle[(idx + delta + cycle.length) % cycle.length];
    if (!target || !target.tabId) return;
    if (target.tabId === parentId) {
      await activateWorkspaceAndSubtab(ws, parentId, null);
    } else {
      await activateWorkspaceAndSubtab(ws, parentId, target.tabId);
    }
  }

  async function reorderFocusedTab(ws, delta) {
    const [allTabs, focused] = await Promise.all([
      ws.getAllTabInfo().catch(() => []),
      ws.getFocusedTabInfo().catch(() => null)
    ]);
    if (!focused || !focused.tabId) return;

    const isSubtab = !!focused.isSubtab;
    const pinnedIds = new Set();
    if (Array.isArray(allTabs)) {
      for (const t of allTabs) {
        if (t && t.pinned && t.tabId) pinnedIds.add(t.tabId);
        if (t && Array.isArray(t.subtabs)) {
          for (const st of t.subtabs) {
            if (st && st.pinned && st.tabId) pinnedIds.add(st.tabId);
          }
        }
      }
    }

    const domItems = getTabBarItemsInDom(isSubtab);
    const sourceEntry = domItems.find((item) => item.tabId === focused.tabId);
    if (!sourceEntry || !sourceEntry.li || !sourceEntry.li.parentNode) {
      showToast('Could not locate active tab in tab bar');
      return;
    }

    const sourceLi = sourceEntry.li;
    const isNodePinned = (el, tid) =>
      !!(
        (tid && pinnedIds.has(tid)) ||
        (el && el.classList && (el.classList.contains('pinned') || el.classList.contains('isPinned')))
      );
    const isSourcePinned = isNodePinned(sourceLi, focused.tabId);
    const parentUl = sourceLi.parentNode;
    const visibleBarItems = Array.from(parentUl.children).filter((child) => {
      if (!child || child.nodeType !== 1) return false;
      if (child.classList && child.classList.contains('hidden')) return false;
      const rect = child.getBoundingClientRect ? child.getBoundingClientRect() : null;
      if (rect && rect.width <= 0 && rect.height <= 0) return false;
      return !!getTabIdFromElement(child);
    });

    // Moving the first subtab left into the workspace owner slot promotes it to become the workspace owner
    if (isSubtab && delta < 0 && focused.parentTabId && focused.tabId !== focused.parentTabId) {
      const visIdx = visibleBarItems.indexOf(sourceLi);
      const prevBarLi = visIdx > 0 ? visibleBarItems[visIdx - 1] : null;
      const prevBarTabId = prevBarLi ? getTabIdFromElement(prevBarLi) : null;
      if (prevBarTabId === focused.parentTabId) {
        await makeSubtabWorkspaceOwner(ws, focused.tabId, focused.parentTabId);
        return;
      }
    }

    const siblings = visibleBarItems.filter((child) => {
      const tid = getTabIdFromElement(child);
      if (!tid) return false;
      return isNodePinned(child, tid) === isSourcePinned;
    });

    const curIdx = siblings.indexOf(sourceLi);
    if (curIdx < 0) return;
    const targetIdx = curIdx + delta;
    if (targetIdx < 0 || targetIdx >= siblings.length) {
      showToast(
        delta < 0
          ? (isSubtab ? 'Subtab is already leftmost' : 'Tab is already leftmost')
          : (isSubtab ? 'Subtab is already rightmost' : 'Tab is already rightmost')
      );
      return;
    }

    const targetLi = siblings[targetIdx];
    const targetTabId = getTabIdFromElement(targetLi);
    const beforeDomIndex = Array.from(parentUl.children).indexOf(sourceLi);

    // 1. Try native Salesforce Console reorder via synthetic HTML5 DragEvent on neighbor's outer edge
    isSyntheticTabReorder = true;
    try {
      const srcRect = sourceLi.getBoundingClientRect();
      const dstRect = targetLi.getBoundingClientRect();
      const srcX = srcRect.left + srcRect.width / 2;
      const srcY = srcRect.top + srcRect.height / 2;
      const dstX = delta < 0 ? dstRect.left + 4 : dstRect.right - 4;
      const dstY = dstRect.top + dstRect.height / 2;
      const dt = typeof DataTransfer !== 'undefined' ? new DataTransfer() : undefined;
      const makeDrag = (type, x, y) =>
        new DragEvent(type, {
          bubbles: true,
          cancelable: true,
          composed: true,
          clientX: x,
          clientY: y,
          dataTransfer: dt
        });
      sourceLi.dispatchEvent(makeDrag('dragstart', srcX, srcY));
      targetLi.dispatchEvent(makeDrag('dragenter', dstX, dstY));
      targetLi.dispatchEvent(makeDrag('dragover', dstX, dstY));
      targetLi.dispatchEvent(makeDrag('drop', dstX, dstY));
      sourceLi.dispatchEvent(makeDrag('dragend', dstX, dstY));
    } catch (_) {
    } finally {
      isSyntheticTabReorder = false;
    }

    await new Promise((r) => setTimeout(r, 35));
    const afterDomIndex = Array.from(parentUl.children).indexOf(sourceLi);

    // 2. Fallback: swap sibling <li> nodes directly in the tab bar if native handler ignored synthetic DragEvent
    if (afterDomIndex === beforeDomIndex && sourceLi.parentNode === parentUl && targetLi.parentNode === parentUl) {
      try {
        if (delta < 0) {
          parentUl.insertBefore(sourceLi, targetLi);
        } else {
          parentUl.insertBefore(sourceLi, targetLi.nextSibling);
        }
      } catch (domErr) {
        console.warn('[Salesforce Enhancer] Could not reorder tab element:', domErr);
        showToast('Could not reorder tab');
        return;
      }
    }

    const reorderScopeKey = isSubtab ? `subtabs:${focused.parentTabId || ''}` : 'workspaces';
    moveLogicalTabRelative(reorderScopeKey, focused.tabId, targetTabId, delta);

    showToast(
      delta < 0
        ? (isSubtab ? '← Moved subtab left' : '← Moved tab left')
        : (isSubtab ? '→ Moved subtab right' : '→ Moved tab right')
    );
  }

  async function moveFocusedTabToNeighborWorkspace(ws, delta) {
    const [rawAllTabs, focused] = await Promise.all([
      ws.getAllTabInfo().catch(() => []),
      ws.getFocusedTabInfo().catch(() => null)
    ]);
    const allTabs = getStableTabOrder(rawAllTabs, false, 'workspaces');
    if (!focused || !focused.tabId || !Array.isArray(allTabs) || allTabs.length < 2) {
      showToast('Need at least 2 workspace tabs to move');
      return;
    }
    const activeWsId = focused.isSubtab && focused.parentTabId ? focused.parentTabId : focused.tabId;
    const wsIdx = allTabs.findIndex((t) => t.tabId === activeWsId);
    if (wsIdx < 0) return;
    const neighborWs = allTabs[(wsIdx + delta + allTabs.length) % allTabs.length];
    if (!neighborWs || !neighborWs.tabId || neighborWs.tabId === activeWsId) return;

    if (focused.isSubtab) {
      await moveSubtabToWorkspace(focused.tabId, neighborWs.tabId);
    } else {
      await movePrimaryTabToSubtab(activeWsId, neighborWs.tabId);
    }
  }

  async function executeTabKeybindCommand(command) {
    if (!isTopWindow || !command || isKeybindCommandRunning) return;
    if (!isConsoleAppActive()) return;
    isKeybindCommandRunning = true;
    try {
      const ws = await getWorkspaceAPI();
      if (!ws || !(await isConsoleNavigationActive(ws))) return;

      if (command === 'prevWorkspace') {
        await cycleWorkspaceTab(ws, -1);
      } else if (command === 'nextWorkspace') {
        await cycleWorkspaceTab(ws, 1);
      } else if (command === 'prevSubtab') {
        await cycleSubtabInWorkspace(ws, -1);
      } else if (command === 'nextSubtab') {
        await cycleSubtabInWorkspace(ws, 1);
      } else if (command === 'reorderTabLeft') {
        await reorderFocusedTab(ws, -1);
      } else if (command === 'reorderTabRight') {
        await reorderFocusedTab(ws, 1);
      } else if (command === 'promoteSubtab') {
        const focused = await ws.getFocusedTabInfo().catch(() => null);
        if (!focused || !focused.isSubtab) {
          showToast('Active tab is already a workspace tab');
          return;
        }
        await promoteSubtabToPrimary(focused.tabId);
      } else if (command === 'moveTabPrevWorkspace') {
        await moveFocusedTabToNeighborWorkspace(ws, -1);
      } else if (command === 'moveTabNextWorkspace') {
        await moveFocusedTabToNeighborWorkspace(ws, 1);
      } else if (command === 'closeCurrentTab') {
        const focused = await ws.getFocusedTabInfo().catch(() => null);
        if (focused && focused.tabId && ws.closeTab) {
          await ws.closeTab({ tabId: focused.tabId }).catch(() => {});
        }
      }
    } catch (err) {
      console.warn('[Salesforce Enhancer] Keybind action failed:', err);
    } finally {
      isKeybindCommandRunning = false;
    }
  }

  const MOVE_KEYBIND_COMMANDS = new Set([
    'reorderTabLeft',
    'reorderTabRight',
    'promoteSubtab',
    'moveTabPrevWorkspace',
    'moveTabNextWorkspace',
    'closeCurrentTab'
  ]);

  function initTabKeybinds() {
    window.addEventListener(
      'keydown',
      (event) => {
        if (document.getElementById('sf-enhancer-merge-modal')) return;
        const _modSettings = getEnhancerSettings();
        if (_modSettings.modules && _modSettings.modules.subtabs === false) return;
        const keybinds = _modSettings.subtabs && _modSettings.subtabs.keybinds;
        if (!keybinds || keybinds.enabled === false) return;
        if (!isConsoleAppActive()) return;
        if (isEditableKeyboardEvent(event)) return;

        const combo = normalizeKeyComboFromEvent(event);
        if (!combo) return;

        let matchedCommand = '';
        for (const cmd of Object.keys(DEFAULT_KEYBINDS)) {
          if (cmd === 'enabled') continue;
          if (keybinds[cmd] && keybinds[cmd] === combo) {
            matchedCommand = cmd;
            break;
          }
        }
        if (!matchedCommand) return;
        if (event.repeat && MOVE_KEYBIND_COMMANDS.has(matchedCommand)) {
          event.preventDefault();
          return;
        }

        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();

        if (isTopWindow) {
          executeTabKeybindCommand(matchedCommand);
        } else {
          try {
            window.top.postMessage(
              { __sfEnhancer: true, action: 'tabKeybind', command: matchedCommand },
              '*'
            );
          } catch (_) {}
        }
      },
      true
    );
  }

  initTabKeybinds();

  /* ==========================================================================
     TAB DRAG & DROP MODULE (v1.2.4)
     Bidirectional workspace / subtab drag-and-drop:
     - Drag a Primary Workspace Tab into another Primary Tab -> converts into a Subtab
     - Drag a Subtab out onto the Primary Tab Bar -> promotes into an independent Workspace Tab
     - Drag a Subtab into another Primary Tab -> moves Subtab into that Workspace
     ========================================================================== */

  let activeTabDragState = null;
  let currentDropHighlightEl = null;
  let currentDropHighlightMode = '';

  function ensureTabDragStyles() {
    if (!isTopWindow) return;
    if (document.getElementById('sf-tab-drag-style')) return;

    const styleEl = document.createElement('style');
    styleEl.id = 'sf-tab-drag-style';
    styleEl.textContent = `
      li.tabItem.sf-tab-dragging,
      li.slds-sub-tabs__item.sf-tab-dragging,
      .navexConsoleTabItem.sf-tab-dragging {
        opacity: 0.45 !important;
        cursor: grabbing !important;
      }
      li.tabItem.sf-tab-draggable,
      li.slds-sub-tabs__item.sf-tab-draggable,
      .navexConsoleTabItem.sf-tab-draggable {
        cursor: grab;
      }
      li.tabItem.sf-tab-drop-hover,
      li.slds-sub-tabs__item.sf-tab-drop-hover,
      .navexConsoleTabItem.sf-tab-drop-hover,
      [role="tab"].sf-tab-drop-hover {
        outline: 2px dashed var(--sf-theme-accent, #0176d3) !important;
        outline-offset: -2px !important;
        background-color: var(--sf-theme-accent-tint, rgba(1, 118, 211, 0.15)) !important;
        border-radius: 4px !important;
        position: relative !important;
      }
      li.tabItem.sf-tab-drop-hover::after,
      li.slds-sub-tabs__item.sf-tab-drop-hover::after,
      .navexConsoleTabItem.sf-tab-drop-hover::after,
      [role="tab"].sf-tab-drop-hover::after {
        content: "↳ Drop to convert to subtab" !important;
        display: inline-block !important;
        position: absolute !important;
        top: calc(100% + 4px) !important;
        bottom: auto !important;
        left: 50% !important;
        right: auto !important;
        transform: translateX(-50%) !important;
        width: auto !important;
        height: auto !important;
        min-height: 0 !important;
        max-width: none !important;
        background: var(--sf-theme-accent, #0176d3) !important;
        background-color: var(--sf-theme-accent, #0176d3) !important;
        color: var(--sf-theme-accent-contrast, #ffffff) !important;
        font-size: 11.5px !important;
        font-weight: 600 !important;
        line-height: 1.35 !important;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
        padding: 4px 10px !important;
        border-radius: 5px !important;
        border: 1px solid rgba(255, 255, 255, 0.22) !important;
        white-space: nowrap !important;
        pointer-events: none !important;
        opacity: 1 !important;
        visibility: visible !important;
        z-index: 999999 !important;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3) !important;
      }
      li.tabItem.sf-tab-drop-hover.sf-promote-hover::after,
      .navexConsoleTabItem.sf-tab-drop-hover.sf-promote-hover::after,
      [role="tab"].sf-tab-drop-hover.sf-promote-hover::after {
        content: "↳ Drop to promote to workspace tab" !important;
      }
      li.tabItem.sf-tab-drop-hover.sf-subtab-target-hover::after,
      .navexConsoleTabItem.sf-tab-drop-hover.sf-subtab-target-hover::after,
      [role="tab"].sf-tab-drop-hover.sf-subtab-target-hover::after {
        content: "↳ Drop to move to this workspace" !important;
      }
      li.tabItem.sf-tab-drop-hover.sf-owner-hover::after,
      li.slds-sub-tabs__item.sf-tab-drop-hover.sf-owner-hover::after,
      .navexConsoleTabItem.sf-tab-drop-hover.sf-owner-hover::after,
      [role="tab"].sf-tab-drop-hover.sf-owner-hover::after {
        content: "★ Drop to make workspace owner" !important;
        left: 0 !important;
        transform: none !important;
      }
      li.tabItem.sf-tab-drop-hover.sf-move-owner-hover::after,
      li.slds-sub-tabs__item.sf-tab-drop-hover.sf-move-owner-hover::after,
      .navexConsoleTabItem.sf-tab-drop-hover.sf-move-owner-hover::after,
      [role="tab"].sf-tab-drop-hover.sf-move-owner-hover::after {
        content: "↳ Drop to demote workspace owner" !important;
      }
      .sf-subtab-bar-drop-hover,
      .navexConsoleTabContainer[aria-label="Active Workspace Subtabs"].sf-subtab-bar-drop-hover,
      .navexConsoleSubtabContainer.sf-subtab-bar-drop-hover,
      .subTabBarContainer.sf-subtab-bar-drop-hover,
      .subTabBar.sf-subtab-bar-drop-hover,
      .slds-sub-tabs.sf-subtab-bar-drop-hover {
        outline: 2px dashed var(--sf-theme-accent, #0176d3) !important;
        outline-offset: -2px !important;
        background-color: var(--sf-theme-accent-tint, rgba(1, 118, 211, 0.15)) !important;
        border-radius: 4px !important;
        position: relative !important;
      }
      .sf-subtab-bar-drop-hover::after,
      .navexConsoleTabContainer[aria-label="Active Workspace Subtabs"].sf-subtab-bar-drop-hover::after,
      .navexConsoleSubtabContainer.sf-subtab-bar-drop-hover::after,
      .subTabBarContainer.sf-subtab-bar-drop-hover::after,
      .subTabBar.sf-subtab-bar-drop-hover::after,
      .slds-sub-tabs.sf-subtab-bar-drop-hover::after {
        content: "↳ Drop to add to this workspace as subtab" !important;
        display: inline-block !important;
        position: absolute !important;
        top: calc(100% + 4px) !important;
        bottom: auto !important;
        left: 20px !important;
        right: auto !important;
        width: auto !important;
        height: auto !important;
        background: var(--sf-theme-accent, #0176d3) !important;
        background-color: var(--sf-theme-accent, #0176d3) !important;
        color: var(--sf-theme-accent-contrast, #ffffff) !important;
        font-size: 11.5px !important;
        font-weight: 600 !important;
        line-height: 1.35 !important;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
        padding: 4px 10px !important;
        border-radius: 5px !important;
        border: 1px solid rgba(255, 255, 255, 0.22) !important;
        white-space: nowrap !important;
        pointer-events: none !important;
        opacity: 1 !important;
        visibility: visible !important;
        z-index: 999999 !important;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3) !important;
      }
      .sf-bar-drop-hover,
      .navexConsoleTabContainer[aria-label="Workspaces"].sf-bar-drop-hover,
      .navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]).sf-bar-drop-hover,
      .navCenter.tabBarContainer.sf-bar-drop-hover {
        outline: 2px dashed var(--sf-theme-accent, #0176d3) !important;
        outline-offset: -2px !important;
        background-color: var(--sf-theme-accent-tint, rgba(1, 118, 211, 0.12)) !important;
        border-radius: 4px !important;
        position: relative !important;
      }
      .sf-bar-drop-hover::after,
      .navexConsoleTabContainer[aria-label="Workspaces"].sf-bar-drop-hover::after,
      .navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]).sf-bar-drop-hover::after,
      .navCenter.tabBarContainer.sf-bar-drop-hover::after {
        content: "↳ Drop to promote to workspace tab" !important;
        display: inline-block !important;
        position: absolute !important;
        top: calc(100% + 4px) !important;
        bottom: auto !important;
        left: 20px !important;
        right: auto !important;
        width: auto !important;
        height: auto !important;
        background: var(--sf-theme-accent, #0176d3) !important;
        background-color: var(--sf-theme-accent, #0176d3) !important;
        color: var(--sf-theme-accent-contrast, #ffffff) !important;
        font-size: 11.5px !important;
        font-weight: 600 !important;
        line-height: 1.35 !important;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
        padding: 4px 10px !important;
        border-radius: 5px !important;
        border: 1px solid rgba(255, 255, 255, 0.22) !important;
        white-space: nowrap !important;
        pointer-events: none !important;
        opacity: 1 !important;
        visibility: visible !important;
        z-index: 999999 !important;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3) !important;
      }
    `;
    (document.head || document.documentElement).appendChild(styleEl);
  }

  function getElementFromTarget(target) {
    if (!target) return null;
    if (target.nodeType === 1) return target;
    return target.parentElement || null;
  }

  function getTabListItem(target) {
    const el = getElementFromTarget(target);
    if (!el || !el.closest) return null;
    // Always prefer the outer <li> tab item before falling back to [role="tab"] (which is often the inner <a>)
    return (
      el.closest('li.tabItem, li.slds-sub-tabs__item, .navexConsoleTabItem') ||
      el.closest('[role="tab"]')
    );
  }

  function getTabIdFromElement(target) {
    const el = getElementFromTarget(target);
    if (!el) return null;
    const direct = el.getAttribute?.('data-tabid') || el.dataset?.tabid;
    if (direct) return direct;
    const li = getTabListItem(el);
    if (li) {
      const liTabId = li.getAttribute?.('data-tabid') || li.dataset?.tabid;
      if (liTabId) return liTabId;
      const a = li.querySelector?.('a[data-tabid], a.tabHeader');
      if (a) return a.getAttribute('data-tabid') || a.dataset?.tabid;
    }
    const anc = el.closest?.('[data-tabid]');
    return anc ? (anc.getAttribute('data-tabid') || anc.dataset?.tabid) : null;
  }

  function isSubtabElement(target) {
    const li = getTabListItem(target);
    if (!li) return false;
    if (li.classList.contains('slds-sub-tabs__item')) return true;
    return !!li.closest(
      '.navexConsoleTabContainer[aria-label="Active Workspace Subtabs"], ' +
      '.navexConsoleSubtabContainer, ' +
      '.slds-sub-tabs, ' +
      'ul[role="tablist"].slds-sub-tabs'
    );
  }

  function getSubtabBarContainer(target) {
    const el = getElementFromTarget(target);
    if (!el || !el.closest) return null;
    return el.closest(
      '.navexConsoleTabContainer[aria-label="Active Workspace Subtabs"], ' +
      '.navexConsoleSubtabContainer, ' +
      '.slds-sub-tabs, ' +
      'ul[role="tablist"].slds-sub-tabs'
    );
  }

  function getPrimaryWorkspaceTabLi(target) {
    const el = getElementFromTarget(target);
    if (!el || !el.closest) return null;
    if (getSubtabBarContainer(el)) return null;
    const li = el.closest('li.tabItem, .navexConsoleTabItem') || el.closest('[role="tab"]');
    if (!li) return null;
    if (li.classList.contains('slds-sub-tabs__item')) return null;
    if (li.closest('.navexConsoleTabContainer[aria-label="Active Workspace Subtabs"], .navexConsoleSubtabContainer, .slds-sub-tabs')) return null;
    return li;
  }

  function isPrimaryWorkspaceDropZone(target) {
    const el = getElementFromTarget(target);
    if (!el || !el.closest) return false;
    if (isSubtabElement(el) || getSubtabBarContainer(el)) return false;
    return !!el.closest(
      '.navexConsoleTabContainer[aria-label="Workspaces"], ' +
      '.navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]), ' +
      '.oneWorkspaceNavigationTabs, ' +
      '.tabBarContainer, ' +
      '.navCenter, ' +
      '.oneConsoleHeader, ' +
      '.slds-context-bar'
    );
  }

  function isInTabCenterDropZone(clientX, tabLi) {
    if (!tabLi || typeof clientX !== 'number') return true;
    const now = performance.now();
    if (!tabLi._sfCachedRect || !tabLi._sfCachedRectTime || now - tabLi._sfCachedRectTime > 120) {
      tabLi._sfCachedRect = tabLi.getBoundingClientRect();
      tabLi._sfCachedRectTime = now;
    }
    const rect = tabLi._sfCachedRect;
    if (!rect || rect.width <= 0) return true;
    // Small 10% (6px to 12px) edge margin on far left/right allows native tab reordering
    const edgeMargin = Math.min(12, Math.max(6, Math.floor(rect.width * 0.10)));
    return clientX >= rect.left + edgeMargin && clientX <= rect.right - edgeMargin;
  }

  async function getActiveWorkspaceTabId(ws) {
    if (!ws) {
      try {
        ws = await getWorkspaceAPI();
      } catch (_) {}
    }
    if (ws) {
      try {
        const focused = await ws.getFocusedTabInfo();
        if (focused) {
          if (focused.isSubtab && focused.parentTabId) return focused.parentTabId;
          if (!focused.isSubtab && focused.tabId) return focused.tabId;
        }
      } catch (_) {}
    }

    const activeLi = document.querySelector(
      '.navexConsoleTabContainer[aria-label="Workspaces"] li.tabItem.slds-is-active, .navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]) li.tabItem.slds-is-active'
    );
    if (activeLi) {
      return getTabIdFromElement(activeLi);
    }
    return null;
  }

  function setTabDropHighlight(el, mode = '') {
    if (currentDropHighlightEl === el && currentDropHighlightMode === mode) {
      return;
    }
    if (currentDropHighlightEl && currentDropHighlightEl !== el) {
      currentDropHighlightEl.classList.remove(
        'sf-tab-drop-hover',
        'sf-promote-hover',
        'sf-subtab-target-hover',
        'sf-owner-hover',
        'sf-move-owner-hover',
        'sf-bar-drop-hover',
        'sf-subtab-bar-drop-hover'
      );
    }
    currentDropHighlightEl = el || null;
    currentDropHighlightMode = mode || '';
    if (!el) return;

    el.classList.remove(
      'sf-tab-drop-hover',
      'sf-promote-hover',
      'sf-subtab-target-hover',
      'sf-owner-hover',
      'sf-move-owner-hover',
      'sf-bar-drop-hover',
      'sf-subtab-bar-drop-hover'
    );

    if (mode === 'tab-convert') {
      el.classList.add('sf-tab-drop-hover');
    } else if (mode === 'tab-promote') {
      el.classList.add('sf-tab-drop-hover', 'sf-promote-hover');
    } else if (mode === 'tab-move-subtab') {
      el.classList.add('sf-tab-drop-hover', 'sf-subtab-target-hover');
    } else if (mode === 'subtab-make-owner') {
      el.classList.add('sf-tab-drop-hover', 'sf-owner-hover');
    } else if (mode === 'subtab-move-owner') {
      el.classList.add('sf-tab-drop-hover', 'sf-move-owner-hover');
    } else if (mode === 'bar-promote') {
      el.classList.add('sf-bar-drop-hover');
    } else if (mode === 'subtab-bar-add') {
      el.classList.add('sf-subtab-bar-drop-hover');
    }
  }

  function clearTabDropHighlights(exceptEl = null) {
    if (!exceptEl) {
      if (currentDropHighlightEl) {
        currentDropHighlightEl.classList.remove(
          'sf-tab-drop-hover',
          'sf-promote-hover',
          'sf-subtab-target-hover',
          'sf-owner-hover',
          'sf-move-owner-hover',
          'sf-bar-drop-hover',
          'sf-subtab-bar-drop-hover'
        );
        currentDropHighlightEl = null;
        currentDropHighlightMode = '';
      }
      return;
    }
    if (currentDropHighlightEl && currentDropHighlightEl !== exceptEl) {
      currentDropHighlightEl.classList.remove(
        'sf-tab-drop-hover',
        'sf-promote-hover',
        'sf-subtab-target-hover',
        'sf-owner-hover',
        'sf-move-owner-hover',
        'sf-bar-drop-hover',
        'sf-subtab-bar-drop-hover'
      );
      currentDropHighlightEl = null;
      currentDropHighlightMode = '';
    }
  }

  let activeFocusRequestSeq = 0;

  async function activateWorkspaceAndSubtab(ws, parentTabId, subtabId = null, { preserveActiveSubtab = false } = {}) {
    const mySeq = ++activeFocusRequestSeq;
    if (!ws) {
      try {
        ws = await getWorkspaceAPI();
      } catch (_) {}
    }

    const ensureFocus = async () => {
      if (mySeq !== activeFocusRequestSeq) return;
      try {
        if (ws && ws.focusTab) {
          const focused = ws.getFocusedTabInfo ? await ws.getFocusedTabInfo().catch(() => null) : null;
          if (mySeq !== activeFocusRequestSeq) return;
          if (subtabId) {
            if (focused && focused.tabId === subtabId) return;
            if (parentTabId && (!focused || (focused.tabId !== parentTabId && focused.parentTabId !== parentTabId))) {
              await ws.focusTab({ tabId: parentTabId }).catch(() => {});
            }
            if (mySeq !== activeFocusRequestSeq) return;
            await ws.focusTab({ tabId: subtabId }).catch(() => {});
          } else if (parentTabId) {
            if (
              focused &&
              (focused.tabId === parentTabId || (preserveActiveSubtab && focused.parentTabId === parentTabId))
            ) {
              return;
            }
            await ws.focusTab({ tabId: parentTabId }).catch(() => {});
          }
          return;
        }
      } catch (_) {}

      if (mySeq !== activeFocusRequestSeq) return;
      // Fallback only if Workspace API is unavailable
      const targetId = subtabId || parentTabId;
      if (targetId) {
        const el = document.querySelector(
          `li.tabItem[data-tabid="${targetId}"] a, a[data-tabid="${targetId}"], li.tabItem[data-tabid="${targetId}"]`
        );
        if (el) el.click();
      }
    };

    await ensureFocus();
    setTimeout(ensureFocus, 100);
    setTimeout(ensureFocus, 280);
  }

  function getTabDisplayTitle(tabId, tabInfo, fallbackLabel = 'Tab') {
    const infoTitle = (tabInfo && (tabInfo.title || tabInfo.customTitle || tabInfo.pageTitle)) || '';
    if (String(infoTitle).trim()) return String(infoTitle).trim();
    if (tabId) {
      try {
        const escaped = typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
          ? CSS.escape(String(tabId))
          : String(tabId).replace(/"/g, '\\"');
        const link = document.querySelector(`li[data-tabid="${escaped}"] a.tabHeader, a[data-tabid="${escaped}"]`);
        const domTitle = (link && (link.getAttribute('title') || link.textContent)) || '';
        if (domTitle.trim()) return domTitle.trim();
      } catch (_) {}
    }
    return fallbackLabel;
  }

  function promptMergeMultipleTabs({ sourceTitle, targetTitle, sourceTabId, childSubtabs }) {
    return new Promise((resolve) => {
      const existing = document.getElementById('sf-enhancer-merge-modal');
      if (existing) existing.remove();

      const totalCount = 1 + childSubtabs.length;
      const backdrop = document.createElement('div');
      backdrop.id = 'sf-enhancer-merge-modal';
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');
      backdrop.style.cssText = [
        'position:fixed',
        'inset:0',
        'z-index:2147483647',
        'background:rgba(15,23,42,0.48)',
        'display:flex',
        'align-items:center',
        'justify-content:center',
        'padding:16px',
        'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif'
      ].join(';');

      const card = document.createElement('div');
      card.style.cssText = [
        'width:100%',
        'max-width:440px',
        'background:var(--sf-theme-bg,#ffffff)',
        'color:var(--sf-theme-text,#181818)',
        'border:1px solid var(--sf-theme-border,#dddbda)',
        'border-radius:8px',
        'box-shadow:0 12px 32px rgba(0,0,0,0.28)',
        'overflow:hidden'
      ].join(';');

      const header = document.createElement('div');
      header.style.cssText = [
        'display:flex',
        'align-items:center',
        'justify-content:space-between',
        'padding:14px 18px',
        'border-bottom:1px solid var(--sf-theme-border,#e5e5e5)'
      ].join(';');

      const heading = document.createElement('h2');
      heading.textContent = 'Merge Multiple Tabs?';
      heading.style.cssText = 'margin:0;font-size:15px;font-weight:700;';

      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.textContent = '✕';
      closeBtn.setAttribute('aria-label', 'Cancel');
      closeBtn.style.cssText = [
        'border:none',
        'background:transparent',
        'color:inherit',
        'font-size:15px',
        'line-height:1',
        'cursor:pointer',
        'padding:4px 6px',
        'opacity:0.7'
      ].join(';');

      header.appendChild(heading);
      header.appendChild(closeBtn);

      const body = document.createElement('div');
      body.style.cssText = 'padding:16px 18px;font-size:13px;line-height:1.45;';

      const summary = document.createElement('p');
      summary.style.cssText = 'margin:0 0 10px 0;';
      summary.textContent =
        `Merging "${sourceTitle}" into "${targetTitle}" will move ${totalCount} tabs (1 workspace + ${childSubtabs.length} subtab${childSubtabs.length === 1 ? '' : 's'}) as subtabs.`;
      body.appendChild(summary);

      const listEl = document.createElement('div');
      listEl.style.cssText = [
        'background:var(--sf-theme-surface,#f8fafc)',
        'border:1px solid var(--sf-theme-border,#e2e8f0)',
        'border-radius:6px',
        'padding:8px 10px',
        'font-size:12px',
        'max-height:150px',
        'overflow-y:auto',
        'display:flex',
        'flex-direction:column',
        'gap:4px'
      ].join(';');

      const tabNames = [sourceTitle].concat(
        childSubtabs.map((st, idx) => getTabDisplayTitle(st.tabId, st, `Subtab ${idx + 1}`))
      );
      const maxVisible = 6;
      tabNames.slice(0, maxVisible).forEach((name, idx) => {
        const item = document.createElement('div');
        item.style.cssText = 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
        item.textContent = `${idx === 0 ? '• Workspace:' : '↳ Subtab:'} ${name}`;
        listEl.appendChild(item);
      });
      if (tabNames.length > maxVisible) {
        const more = document.createElement('div');
        more.style.cssText = 'opacity:0.75;font-style:italic;';
        more.textContent = `+ ${tabNames.length - maxVisible} more tab${tabNames.length - maxVisible === 1 ? '' : 's'}`;
        listEl.appendChild(more);
      }
      body.appendChild(listEl);

      const footer = document.createElement('div');
      footer.style.cssText = [
        'display:flex',
        'justify-content:flex-end',
        'gap:8px',
        'padding:12px 18px',
        'border-top:1px solid var(--sf-theme-border,#e5e5e5)'
      ].join(';');

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.textContent = 'Cancel';
      cancelBtn.style.cssText = [
        'padding:6px 14px',
        'border-radius:5px',
        'border:1px solid var(--sf-theme-border,#cbd5e1)',
        'background:var(--sf-theme-bg,#ffffff)',
        'color:var(--sf-theme-text,#181818)',
        'font-size:12.5px',
        'font-weight:600',
        'cursor:pointer'
      ].join(';');

      const confirmBtn = document.createElement('button');
      confirmBtn.type = 'button';
      confirmBtn.textContent = `Merge ${totalCount} Tabs`;
      confirmBtn.style.cssText = [
        'padding:6px 14px',
        'border-radius:5px',
        'border:1px solid transparent',
        'background:var(--sf-theme-accent,#0176d3)',
        'color:var(--sf-theme-accent-contrast,#ffffff)',
        'font-size:12.5px',
        'font-weight:600',
        'cursor:pointer'
      ].join(';');

      footer.appendChild(cancelBtn);
      footer.appendChild(confirmBtn);

      card.appendChild(header);
      card.appendChild(body);
      card.appendChild(footer);
      backdrop.appendChild(card);

      let settled = false;
      const cleanup = (accepted) => {
        if (settled) return;
        settled = true;
        document.removeEventListener('keydown', onKeyDown, true);
        backdrop.remove();
        resolve(accepted);
      };

      const onKeyDown = (ev) => {
        if (ev.key === 'Escape') {
          ev.preventDefault();
          ev.stopPropagation();
          cleanup(false);
        }
      };

      closeBtn.addEventListener('click', () => cleanup(false));
      cancelBtn.addEventListener('click', () => cleanup(false));
      confirmBtn.addEventListener('click', () => cleanup(true));
      backdrop.addEventListener('click', (ev) => {
        if (ev.target === backdrop) cleanup(false);
      });
      document.addEventListener('keydown', onKeyDown, true);

      (document.body || document.documentElement).appendChild(backdrop);
      confirmBtn.focus();
    });
  }

  function extractCleanTabTarget(tabInfo) {
    if (!tabInfo) return null;
    let cleanUrl = tabInfo.url || '';
    if (cleanUrl) {
      cleanUrl = cleanUrl
        .replace(/[?&]ws=[^&#]*/g, '')
        .replace(/\?&/, '?')
        .replace(/[?&]$/, '');
      try {
        if (typeof location !== 'undefined' && location.origin && cleanUrl.startsWith(location.origin + '/')) {
          cleanUrl = cleanUrl.slice(location.origin.length);
        }
      } catch (_) {}
    }
    let cleanPageRef = null;
    if (tabInfo.pageReference) {
      try {
        cleanPageRef = JSON.parse(JSON.stringify(tabInfo.pageReference));
        if (cleanPageRef && cleanPageRef.state) {
          delete cleanPageRef.state.ws;
        }
      } catch (_) {}
    }
    return {
      tabId: tabInfo.tabId || null,
      recordId: tabInfo.recordId || null,
      url: cleanUrl || null,
      pageReference: cleanPageRef,
      title: getTabDisplayTitle(tabInfo.tabId, tabInfo, 'Tab')
    };
  }

  function isLiveSessionTab(tabInfo) {
    if (!tabInfo) return false;
    const url = String(tabInfo.url || '');
    const title = String(tabInfo.title || tabInfo.customTitle || tabInfo.pageTitle || '');
    const recordId = String(tabInfo.recordId || '');
    const objApi = String((tabInfo.pageReference && tabInfo.pageReference.attributes && tabInfo.pageReference.attributes.objectApiName) || '');
    if (/MessagingSession|LiveChatTranscript|VoiceCall/i.test(url) || /MessagingSession|LiveChatTranscript|VoiceCall/i.test(objApi)) {
      return true;
    }
    if (/Messaging Session|Chat Transcript|Voice Call/i.test(title)) {
      return true;
    }
    if (/^(0Mw|570|0LQ)[a-zA-Z0-9]{12,15}$/.test(recordId)) {
      return true;
    }
    return false;
  }

  function promptMakeWorkspaceOwner({
    newOwnerTitle,
    oldOwnerTitle,
    orderedSubtabs = [],
    liveSessionTabs = [],
    isPinned = false,
    triggeredByMovingOwnerOut = false
  }) {
    return new Promise((resolve) => {
      const existing = document.getElementById('sf-enhancer-owner-modal');
      if (existing) existing.remove();

      const totalTabs = 1 + orderedSubtabs.length;
      const backdrop = document.createElement('div');
      backdrop.id = 'sf-enhancer-owner-modal';
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');
      backdrop.style.cssText = [
        'position:fixed',
        'inset:0',
        'z-index:2147483647',
        'background:rgba(15,23,42,0.48)',
        'display:flex',
        'align-items:center',
        'justify-content:center',
        'padding:16px',
        'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif'
      ].join(';');

      const card = document.createElement('div');
      card.style.cssText = [
        'width:100%',
        'max-width:460px',
        'background:var(--sf-theme-bg,#ffffff)',
        'color:var(--sf-theme-text,#181818)',
        'border:1px solid var(--sf-theme-border,#dddbda)',
        'border-radius:8px',
        'box-shadow:0 12px 32px rgba(0,0,0,0.28)',
        'overflow:hidden'
      ].join(';');

      const header = document.createElement('div');
      header.style.cssText = [
        'display:flex',
        'align-items:center',
        'justify-content:space-between',
        'padding:14px 18px',
        'border-bottom:1px solid var(--sf-theme-border,#e5e5e5)'
      ].join(';');

      const heading = document.createElement('h2');
      heading.textContent = triggeredByMovingOwnerOut
        ? 'Change Workspace Owner?'
        : 'Make Subtab Workspace Owner?';
      heading.style.cssText = 'margin:0;font-size:15px;font-weight:700;';

      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.textContent = '✕';
      closeBtn.setAttribute('aria-label', 'Cancel');
      closeBtn.style.cssText = [
        'border:none',
        'background:transparent',
        'color:inherit',
        'font-size:15px',
        'line-height:1',
        'cursor:pointer',
        'padding:4px 6px',
        'opacity:0.7'
      ].join(';');

      header.appendChild(heading);
      header.appendChild(closeBtn);

      const body = document.createElement('div');
      body.style.cssText = 'padding:16px 18px;font-size:13px;line-height:1.45;';

      const summary = document.createElement('p');
      summary.style.cssText = 'margin:0 0 10px 0;';
      if (triggeredByMovingOwnerOut) {
        summary.textContent =
          `Moving "${oldOwnerTitle}" out of the first position will make "${newOwnerTitle}" the workspace owner. All ${totalTabs} tabs in this workspace will reload.`;
      } else {
        const extraCount = Math.max(0, orderedSubtabs.length - 1);
        summary.textContent =
          `Promote "${newOwnerTitle}" to own this workspace and move "${oldOwnerTitle}"${extraCount > 0 ? ` and ${extraCount} other subtab${extraCount === 1 ? '' : 's'}` : ''} beneath it? All ${totalTabs} tabs in this workspace will reload.`;
      }
      body.appendChild(summary);

      if (Array.isArray(liveSessionTabs) && liveSessionTabs.length > 0) {
        const sessionNames = liveSessionTabs
          .slice(0, 2)
          .map((t) => getTabDisplayTitle(t.tabId, t, 'Live Session'))
          .join(', ');
        const warnBox = document.createElement('div');
        warnBox.style.cssText = [
          'margin:0 0 10px 0',
          'padding:8px 10px',
          'border-radius:6px',
          'background:rgba(245,158,11,0.14)',
          'border:1px solid rgba(217,119,6,0.45)',
          'font-size:12px',
          'line-height:1.4'
        ].join(';');
        warnBox.textContent =
          `⚠ Live session tab detected (${sessionNames}). Reloading this workspace may interrupt active Messaging/Chat/Voice sessions.`;
        body.appendChild(warnBox);
      }

      if (isPinned) {
        const pinNote = document.createElement('p');
        pinNote.style.cssText = 'margin:0 0 10px 0;font-size:12px;opacity:0.8;';
        pinNote.textContent = 'Note: This workspace is currently pinned. The rebuilt workspace tab will open unpinned.';
        body.appendChild(pinNote);
      }

      const listEl = document.createElement('div');
      listEl.style.cssText = [
        'background:var(--sf-theme-surface,#f8fafc)',
        'border:1px solid var(--sf-theme-border,#e2e8f0)',
        'border-radius:6px',
        'padding:8px 10px',
        'font-size:12px',
        'max-height:150px',
        'overflow-y:auto',
        'display:flex',
        'flex-direction:column',
        'gap:4px'
      ].join(';');

      const tabNames = [newOwnerTitle].concat(
        orderedSubtabs.map((st, idx) => getTabDisplayTitle(st.tabId, st, `Subtab ${idx + 1}`))
      );
      const maxVisible = 6;
      tabNames.slice(0, maxVisible).forEach((name, idx) => {
        const item = document.createElement('div');
        item.style.cssText = 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;' + (idx === 0 ? 'font-weight:600;' : '');
        item.textContent = `${idx === 0 ? '★ New Owner:' : '↳ Subtab:'} ${name}`;
        listEl.appendChild(item);
      });
      if (tabNames.length > maxVisible) {
        const more = document.createElement('div');
        more.style.cssText = 'opacity:0.75;font-style:italic;';
        more.textContent = `+ ${tabNames.length - maxVisible} more subtab${tabNames.length - maxVisible === 1 ? '' : 's'}`;
        listEl.appendChild(more);
      }
      body.appendChild(listEl);

      const footer = document.createElement('div');
      footer.style.cssText = [
        'display:flex',
        'justify-content:flex-end',
        'gap:8px',
        'padding:12px 18px',
        'border-top:1px solid var(--sf-theme-border,#e5e5e5)'
      ].join(';');

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.textContent = 'Cancel';
      cancelBtn.style.cssText = [
        'padding:6px 14px',
        'border-radius:5px',
        'border:1px solid var(--sf-theme-border,#cbd5e1)',
        'background:var(--sf-theme-bg,#ffffff)',
        'color:var(--sf-theme-text,#181818)',
        'font-size:12.5px',
        'font-weight:600',
        'cursor:pointer'
      ].join(';');

      const confirmBtn = document.createElement('button');
      confirmBtn.type = 'button';
      confirmBtn.textContent = triggeredByMovingOwnerOut ? 'Change Workspace Owner' : 'Make Workspace Owner';
      confirmBtn.style.cssText = [
        'padding:6px 14px',
        'border-radius:5px',
        'border:1px solid transparent',
        'background:var(--sf-theme-accent,#0176d3)',
        'color:var(--sf-theme-accent-contrast,#ffffff)',
        'font-size:12.5px',
        'font-weight:600',
        'cursor:pointer'
      ].join(';');

      footer.appendChild(cancelBtn);
      footer.appendChild(confirmBtn);

      card.appendChild(header);
      card.appendChild(body);
      card.appendChild(footer);
      backdrop.appendChild(card);

      let settled = false;
      const cleanup = (accepted) => {
        if (settled) return;
        settled = true;
        document.removeEventListener('keydown', onKeyDown, true);
        backdrop.remove();
        resolve(accepted);
      };

      const onKeyDown = (ev) => {
        if (ev.key === 'Escape') {
          ev.preventDefault();
          ev.stopPropagation();
          cleanup(false);
        }
      };

      closeBtn.addEventListener('click', () => cleanup(false));
      cancelBtn.addEventListener('click', () => cleanup(false));
      confirmBtn.addEventListener('click', () => cleanup(true));
      backdrop.addEventListener('click', (ev) => {
        if (ev.target === backdrop) cleanup(false);
      });
      document.addEventListener('keydown', onKeyDown, true);

      (document.body || document.documentElement).appendChild(backdrop);
      confirmBtn.focus();
    });
  }

  /**
   * Rebuild a workspace so that a subtab becomes the primary workspace owner tab,
   * moving the previous workspace owner and remaining subtabs beneath it in the requested order.
   */
  async function makeSubtabWorkspaceOwner(
    wsArg,
    sourceSubtabId,
    parentTabIdArg = null,
    { insertOldOwnerAfterTabId = null, focusOldOwner = false, triggeredByMovingOwnerOut = false } = {}
  ) {
    if (!sourceSubtabId) return;
    let ws = wsArg;
    let parentTabId = parentTabIdArg;
    let parentInfo = null;
    let sourceSubtabInfo = null;
    let otherSubtabs = [];

    try {
      if (!ws) ws = await getWorkspaceAPI();
      const subInfo = await ws.getTabInfo({ tabId: sourceSubtabId }).catch(() => null);
      if (!parentTabId && subInfo && subInfo.parentTabId) {
        parentTabId = subInfo.parentTabId;
      }
      if (!parentTabId || sourceSubtabId === parentTabId) return;

      parentInfo = await ws.getTabInfo({ tabId: parentTabId }).catch(() => null);
      if (!parentInfo) {
        showToast('Workspace information unavailable');
        return;
      }

      const rawSubtabs = Array.isArray(parentInfo.subtabs) ? parentInfo.subtabs : [];
      const orderedSubtabs = getStableTabOrder(rawSubtabs, true, `subtabs:${parentTabId}`);
      sourceSubtabInfo = orderedSubtabs.find((st) => st && st.tabId === sourceSubtabId) || subInfo;
      if (!sourceSubtabInfo) {
        showToast('Subtab information unavailable');
        return;
      }

      otherSubtabs = orderedSubtabs.filter(
        (st) => st && st.tabId && st.tabId !== sourceSubtabId && st.tabId !== parentTabId
      );

      let subtabsToRestore;
      if (insertOldOwnerAfterTabId && insertOldOwnerAfterTabId !== sourceSubtabId) {
        const insertIdx = otherSubtabs.findIndex((st) => st && st.tabId === insertOldOwnerAfterTabId);
        subtabsToRestore = otherSubtabs.slice();
        if (insertIdx >= 0) {
          subtabsToRestore.splice(insertIdx + 1, 0, parentInfo);
        } else {
          subtabsToRestore.push(parentInfo);
        }
      } else {
        subtabsToRestore = [parentInfo, ...otherSubtabs];
      }

      const newOwnerTitle = getTabDisplayTitle(sourceSubtabId, sourceSubtabInfo, 'Subtab');
      const oldOwnerTitle = getTabDisplayTitle(parentTabId, parentInfo, 'Workspace');
      const liveSessionTabs = [parentInfo, ...orderedSubtabs].filter(isLiveSessionTab);

      const confirmed = await promptMakeWorkspaceOwner({
        newOwnerTitle,
        oldOwnerTitle,
        orderedSubtabs: subtabsToRestore,
        liveSessionTabs,
        isPinned: !!parentInfo.pinned,
        triggeredByMovingOwnerOut
      });
      if (!confirmed) {
        showToast('Workspace owner change cancelled');
        return;
      }

      const newOwnerTarget = extractCleanTabTarget(sourceSubtabInfo);
      const oldOwnerTarget = extractCleanTabTarget(parentInfo);
      const preservedCustomTitle =
        parentInfo && typeof parentInfo.customTitle === 'string' && parentInfo.customTitle.trim()
          ? parentInfo.customTitle
          : null;
      const preservedCustomIcon =
        parentInfo && typeof parentInfo.customIcon === 'string' && parentInfo.customIcon.trim()
          ? parentInfo.customIcon
          : null;
      const preservedCustomIconAlt =
        parentInfo && typeof parentInfo.customIconAlt === 'string' && parentInfo.customIconAlt.trim()
          ? parentInfo.customIconAlt
          : parentInfo && typeof parentInfo.iconAlt === 'string' && parentInfo.iconAlt.trim()
            ? parentInfo.iconAlt
            : '';
      const applyPreservedCustomTabMeta = async (targetTabId) => {
        if (!targetTabId || (!preservedCustomTitle && !preservedCustomIcon)) return;
        const applyOnce = async () => {
          try {
            if (preservedCustomTitle && typeof ws.setTabLabel === 'function') {
              await ws.setTabLabel({ tabId: targetTabId, label: preservedCustomTitle }).catch(() => {});
            }
            if (preservedCustomIcon && typeof ws.setTabIcon === 'function') {
              const iconParams = { tabId: targetTabId, icon: preservedCustomIcon };
              if (preservedCustomIconAlt) iconParams.iconAlt = preservedCustomIconAlt;
              await ws.setTabIcon(iconParams).catch(() => {});
            }
          } catch (_) {}
        };
        await applyOnce();
        setTimeout(applyOnce, 350);
      };
      const restoreTargets = subtabsToRestore
        .map((st) => ({
          target: extractCleanTabTarget(st),
          isOldOwner: !!(st && st.tabId === parentTabId)
        }))
        .filter((entry) => entry.target && (entry.target.url || entry.target.pageReference || entry.target.recordId));

      if (!newOwnerTarget || (!newOwnerTarget.url && !newOwnerTarget.pageReference && !newOwnerTarget.recordId)) {
        showToast('Could not promote subtab (missing tab target)');
        return;
      }

      showToast('Updating workspace owner...');
      isInternalWorkspaceCall = true;
      try {
        // 1. Close the existing workspace (closes owner + all subtabs, clearing deduplication registry)
        await ws.closeTab({ tabId: parentTabId }).catch(() => false);
        let stillOpen = null;
        for (let attempt = 0; attempt < 5; attempt++) {
          await new Promise((r) => setTimeout(r, 60));
          stillOpen = await ws.getTabInfo({ tabId: parentTabId }).catch(() => null);
          if (!stillOpen || stillOpen.tabId !== parentTabId) break;
        }
        if (stillOpen && stillOpen.tabId === parentTabId) {
          showToast('Could not change workspace owner (workspace stayed open)');
          return;
        }

        logicalTabOrderCache.delete(`subtabs:${parentTabId}`);

        const openPrimaryTarget = async (target) => {
          if (!target) return null;
          if (target.recordId) {
            try {
              const id = await ws.openTab({ recordId: target.recordId, focus: true, overrideNavRules: true });
              if (id) return id;
            } catch (_) {}
          }
          if (target.url) {
            try {
              const id = await ws.openTab({ url: target.url, focus: true, overrideNavRules: true });
              if (id) return id;
            } catch (_) {}
          }
          if (target.pageReference) {
            try {
              const id = await ws.openTab({ pageReference: target.pageReference, focus: true, overrideNavRules: true });
              if (id) return id;
            } catch (_) {}
          }
          return null;
        };

        const openSubtabTarget = async (pId, target) => {
          if (!pId || !target) return null;
          if (target.recordId) {
            try {
              const id = await ws.openSubtab({ parentTabId: pId, recordId: target.recordId, focus: false });
              if (id) return id;
            } catch (_) {}
          }
          if (target.pageReference) {
            try {
              const id = await ws.openSubtab({ parentTabId: pId, pageReference: target.pageReference, focus: false });
              if (id) return id;
            } catch (_) {}
          }
          if (target.url) {
            try {
              const id = await ws.openSubtab({ parentTabId: pId, url: target.url, focus: false });
              if (id) return id;
            } catch (_) {}
          }
          return null;
        };

        // 2. Open promoted subtab as the new primary workspace tab (overriding Console Navigation Rules)
        const newPrimaryId = await openPrimaryTarget(newOwnerTarget);
        await new Promise((r) => setTimeout(r, 100));

        if (!newPrimaryId) {
          // Safety net: attempt to restore the previous workspace so tabs are not lost
          const restoredOldId = oldOwnerTarget ? await openPrimaryTarget(oldOwnerTarget) : null;
          if (restoredOldId) {
            await openSubtabTarget(restoredOldId, newOwnerTarget);
            for (const entry of restoreTargets) {
              if (!entry.isOldOwner) {
                await openSubtabTarget(restoredOldId, entry.target);
              }
            }
            await applyPreservedCustomTabMeta(restoredOldId);
            await activateWorkspaceAndSubtab(ws, restoredOldId, null);
          }
          showToast('Could not make subtab workspace owner');
          return;
        }

        const newPrimaryInfo = await ws.getTabInfo({ tabId: newPrimaryId }).catch(() => null);
        const effectiveOwnerTabId =
          newPrimaryInfo && newPrimaryInfo.isSubtab && newPrimaryInfo.parentTabId
            ? newPrimaryInfo.parentTabId
            : newPrimaryId;
        const effectiveOwnerInfo =
          effectiveOwnerTabId === newPrimaryId
            ? newPrimaryInfo
            : await ws.getTabInfo({ tabId: effectiveOwnerTabId }).catch(() => newPrimaryInfo);

        const existingRecordIds = new Set();
        const existingUrls = new Set();
        if (effectiveOwnerInfo) {
          if (effectiveOwnerInfo.recordId) existingRecordIds.add(effectiveOwnerInfo.recordId);
          const ownerClean = extractCleanTabTarget(effectiveOwnerInfo);
          if (ownerClean && ownerClean.url) existingUrls.add(ownerClean.url);
          if (Array.isArray(effectiveOwnerInfo.subtabs)) {
            for (const st of effectiveOwnerInfo.subtabs) {
              if (st && st.recordId) existingRecordIds.add(st.recordId);
              const stClean = extractCleanTabTarget(st);
              if (stClean && stClean.url) existingUrls.add(stClean.url);
            }
          }
        }

        const revertedByNavRules = !!(
          parentInfo.recordId &&
          effectiveOwnerInfo &&
          effectiveOwnerInfo.recordId === parentInfo.recordId &&
          newOwnerTarget.recordId !== parentInfo.recordId
        );

        // 3. Reopen old owner and remaining subtabs in the requested order
        let oldOwnerNewSubtabId = null;
        for (const entry of restoreTargets) {
          const target = entry.target;
          if (target.recordId && existingRecordIds.has(target.recordId)) continue;
          if (!target.recordId && target.url && existingUrls.has(target.url)) continue;
          const createdId = await openSubtabTarget(effectiveOwnerTabId, target);
          if (entry.isOldOwner && createdId) {
            oldOwnerNewSubtabId = createdId;
          }
        }

        // 4. Preserve any customized workspace tab label & icon on the rebuilt workspace
        await applyPreservedCustomTabMeta(effectiveOwnerTabId);

        // 5. Focus the moved tab (old owner in its new slot when dragged out, or new owner when promoted in)
        let focusSubtabId = null;
        if (revertedByNavRules && newPrimaryId !== effectiveOwnerTabId) {
          focusSubtabId = newPrimaryId;
        } else if (focusOldOwner && oldOwnerNewSubtabId) {
          focusSubtabId = oldOwnerNewSubtabId;
        }
        await activateWorkspaceAndSubtab(ws, effectiveOwnerTabId, focusSubtabId);

        if (revertedByNavRules) {
          showToast(`Salesforce Navigation Rules kept "${oldOwnerTitle}" as workspace owner`);
        } else {
          showToast(`★ "${newOwnerTitle}" is now the workspace owner`);
        }
      } finally {
        isInternalWorkspaceCall = false;
      }
    } catch (err) {
      console.error('[Salesforce Enhancer] Failed to make subtab workspace owner:', err);
      showToast('Could not make subtab workspace owner');
    }
  }

  /**
   * Move the current workspace owner (position 0 in the subtab bar) out of the first position,
   * making the 2nd tab (first subtab) the new workspace owner.
   */
  async function moveWorkspaceOwnerOutOfFirstPosition(wsArg, parentTabId, insertAfterTabId = '__END__') {
    if (!parentTabId) return;
    try {
      const ws = wsArg || (await getWorkspaceAPI());
      const parentInfo = await ws.getTabInfo({ tabId: parentTabId }).catch(() => null);
      if (!parentInfo) {
        showToast('Workspace information unavailable');
        return;
      }
      const rawSubtabs = Array.isArray(parentInfo.subtabs) ? parentInfo.subtabs : [];
      const orderedSubtabs = getStableTabOrder(rawSubtabs, true, `subtabs:${parentTabId}`);
      const nextOwnerSubtab = orderedSubtabs.find((st) => st && st.tabId && st.tabId !== parentTabId);
      if (!nextOwnerSubtab || !nextOwnerSubtab.tabId) {
        showToast('No subtab available to become workspace owner');
        return;
      }
      await makeSubtabWorkspaceOwner(ws, nextOwnerSubtab.tabId, parentTabId, {
        insertOldOwnerAfterTabId: insertAfterTabId || nextOwnerSubtab.tabId,
        focusOldOwner: true,
        triggeredByMovingOwnerOut: true
      });
    } catch (err) {
      console.error('[Salesforce Enhancer] Failed to move workspace owner out of first position:', err);
      showToast('Could not change workspace owner');
    }
  }

  /**
   * Move a Primary Workspace Tab into another Primary Tab as a Subtab
   */
  async function movePrimaryTabToSubtab(sourceTabId, targetTabId) {
    if (!sourceTabId || !targetTabId || sourceTabId === targetTabId) return;
    let ws;
    let sourceInfo;
    let targetInfo;
    let effectiveParentTabId;
    let targetParentInfo;
    let childSubtabs = [];

    try {
      ws = await getWorkspaceAPI();
      [sourceInfo, targetInfo] = await Promise.all([
        ws.getTabInfo({ tabId: sourceTabId }).catch(() => null),
        ws.getTabInfo({ tabId: targetTabId }).catch(() => null)
      ]);

      if (!sourceInfo || !targetInfo) {
        showToast('Tab information unavailable');
        return;
      }

      // If target is itself a subtab, nest under its parent workspace tab
      effectiveParentTabId = targetInfo.isSubtab ? targetInfo.parentTabId : targetTabId;
      if (!effectiveParentTabId || effectiveParentTabId === sourceTabId) {
        showToast('Cannot move tab into itself');
        return;
      }

      targetParentInfo =
        effectiveParentTabId === targetTabId
          ? targetInfo
          : await ws.getTabInfo({ tabId: effectiveParentTabId }).catch(() => targetInfo);

      childSubtabs = Array.isArray(sourceInfo.subtabs)
        ? sourceInfo.subtabs.filter((st) => st && st.tabId !== sourceTabId && (st.recordId || st.url || st.pageReference))
        : [];

      if (childSubtabs.length > 0) {
        const sourceTitle = getTabDisplayTitle(sourceTabId, sourceInfo, 'Workspace');
        const targetTitle = getTabDisplayTitle(effectiveParentTabId, targetParentInfo, 'Target Workspace');
        const confirmed = await promptMergeMultipleTabs({
          sourceTitle,
          targetTitle,
          sourceTabId,
          childSubtabs
        });
        if (!confirmed) {
          showToast('Tab merge cancelled');
          return;
        }
      }
    } catch (preErr) {
      console.error('[Salesforce Enhancer] Failed preparing tab merge:', preErr);
      showToast('Could not convert to subtab');
      return;
    }

    showToast('Moving workspace into subtab...');
    isInternalWorkspaceCall = true;
    try {

      // Clean URL and pageReference so Salesforce doesn't force stale workspace routing
      let cleanUrl = sourceInfo.url || '';
      if (cleanUrl) {
        cleanUrl = cleanUrl
          .replace(/[?&]ws=[^&#]*/g, '')
          .replace(/\?&/, '?')
          .replace(/[?&]$/, '');
      }

      let cleanPageRef = null;
      if (sourceInfo.pageReference) {
        try {
          cleanPageRef = JSON.parse(JSON.stringify(sourceInfo.pageReference));
          if (cleanPageRef.state) {
            delete cleanPageRef.state.ws;
          }
        } catch (_) {}
      }

      // 1. CRITICAL: Focus target parent workspace tab FIRST before closing sourceTabId!
      // When sourceTabId is the currently active primary tab, switching focus to effectiveParentTabId
      // first makes sourceTabId a background tab, preventing Salesforce Console's native
      // "active tab closed -> jump to previous tab -> jump to first workspace tab" behavior!
      if (ws.focusTab) {
        await ws.focusTab({ tabId: effectiveParentTabId }).catch(() => {});
        await new Promise((r) => setTimeout(r, 45));
      }

      // 2. Close sourceTabId BEFORE calling openSubtab so Salesforce's tab deduplication
      // never refocuses sourceTabId or blocks opening the record as a subtab.
      await ws.closeTab({ tabId: sourceTabId }).catch(() => {});
      await new Promise((r) => setTimeout(r, 40));

      // 3. Open source tab as subtab of effectiveParentTabId
      const tryOpen = async () => {
        if (sourceInfo.recordId) {
          try {
            const res = await ws.openSubtab({ parentTabId: effectiveParentTabId, recordId: sourceInfo.recordId, focus: true });
            if (res && res !== sourceTabId) return res;
          } catch (_) {}
        }
        if (cleanPageRef) {
          try {
            const res = await ws.openSubtab({ parentTabId: effectiveParentTabId, pageReference: cleanPageRef, focus: true });
            if (res && res !== sourceTabId) return res;
          } catch (_) {}
        }
        if (cleanUrl) {
          try {
            const res = await ws.openSubtab({ parentTabId: effectiveParentTabId, url: cleanUrl, focus: true });
            if (res && res !== sourceTabId) return res;
          } catch (_) {}
        }
        return null;
      };

      let newSubtabId = await tryOpen();

      // If source tab had subtabs of its own, transfer them too!
      if (childSubtabs.length > 0) {
        for (const st of childSubtabs) {
          let stUrl = st.url || '';
          if (stUrl) stUrl = stUrl.replace(/[?&]ws=[^&#]*/g, '').replace(/\?&/, '?').replace(/[?&]$/, '');
          await ws.openSubtab({
            parentTabId: effectiveParentTabId,
            recordId: st.recordId,
            pageReference: st.pageReference,
            url: stUrl || undefined,
            focus: false
          }).catch(() => {});
        }
      }

      // Find newSubtabId if not directly returned
      if (!newSubtabId) {
        try {
          const freshTargetInfo = await ws.getTabInfo({ tabId: effectiveParentTabId });
          if (freshTargetInfo && Array.isArray(freshTargetInfo.subtabs) && freshTargetInfo.subtabs.length > 0) {
            const matching = freshTargetInfo.subtabs.find(
              (st) => (sourceInfo.recordId && st.recordId === sourceInfo.recordId) ||
                      (cleanUrl && st.url && st.url.includes(cleanUrl))
            );
            newSubtabId = matching ? matching.tabId : freshTargetInfo.subtabs[freshTargetInfo.subtabs.length - 1].tabId;
          }
        } catch (_) {}
      }

      // Focus target parent workspace tab and newly opened subtab
      await activateWorkspaceAndSubtab(ws, effectiveParentTabId, newSubtabId);

      showToast('↳ Moved tab into workspace as subtab');
    } catch (err) {
      console.error('[Salesforce Enhancer] Failed to move tab to subtab:', err);
      showToast('Could not convert to subtab');
    } finally {
      isInternalWorkspaceCall = false;
    }
  }

  /**
   * Promote a Subtab to become a Primary Workspace Tab
   */
  async function promoteSubtabToPrimary(sourceSubtabId) {
    if (!sourceSubtabId) return;
    showToast('Promoting subtab to workspace...');
    isInternalWorkspaceCall = true;
    try {
      const ws = await getWorkspaceAPI();
      const subInfo = await ws.getTabInfo({ tabId: sourceSubtabId }).catch(() => null);
      if (!subInfo) {
        showToast('Subtab information unavailable');
        return;
      }

      const origParentTabId = subInfo.parentTabId || null;
      const target = extractCleanTabTarget(subInfo);
      if (!target || (!target.recordId && !target.url && !target.pageReference)) {
        showToast('Could not promote subtab (missing target)');
        return;
      }

      const closeAndWait = async (tabId) => {
        if (!tabId) return true;
        await ws.closeTab({ tabId }).catch(() => false);
        for (let attempt = 0; attempt < 5; attempt++) {
          await new Promise((r) => setTimeout(r, 60));
          const still = await ws.getTabInfo({ tabId }).catch(() => null);
          if (!still || still.tabId !== tabId) return true;
        }
        return false;
      };

      // Close the subtab first and verify it's cleared from Salesforce's tab deduplication registry
      const closed = await closeAndWait(sourceSubtabId);
      if (!closed) {
        showToast('Could not promote subtab (tab stayed open)');
        return;
      }

      const attempts = [];
      if (target.recordId) attempts.push({ recordId: target.recordId, focus: true, overrideNavRules: true });
      if (target.url) attempts.push({ url: target.url, focus: true, overrideNavRules: true });
      if (target.pageReference) attempts.push({ pageReference: target.pageReference, focus: true, overrideNavRules: true });

      let promotedTabId = null;
      let fallbackNestedTabId = null;

      for (let i = 0; i < attempts.length; i++) {
        let candidateId = null;
        try {
          candidateId = await ws.openTab(attempts[i]);
        } catch (openErr) {
          console.warn('[Salesforce Enhancer] openTab attempt failed:', openErr);
          continue;
        }
        if (!candidateId) continue;
        await new Promise((r) => setTimeout(r, 80));
        const info = await ws.getTabInfo({ tabId: candidateId }).catch(() => null);
        const isNestedBack = !!(
          (info && info.isSubtab) ||
          (origParentTabId && candidateId === origParentTabId)
        );
        if (!isNestedBack) {
          promotedTabId = candidateId;
          break;
        }
        // Salesforce nested it back under the parent workspace despite overrideNavRules:
        // if more attempts remain, close this nested subtab and try the next payload form
        if (i < attempts.length - 1 && info && info.isSubtab) {
          await closeAndWait(candidateId);
        } else {
          fallbackNestedTabId = candidateId;
        }
      }

      if (promotedTabId) {
        await activateWorkspaceAndSubtab(ws, promotedTabId, null);
        showToast('↳ Promoted subtab to workspace tab');
        return;
      }

      if (fallbackNestedTabId) {
        const info = await ws.getTabInfo({ tabId: fallbackNestedTabId }).catch(() => null);
        if (info && info.isSubtab && info.parentTabId) {
          await activateWorkspaceAndSubtab(ws, info.parentTabId, fallbackNestedTabId);
        } else {
          await activateWorkspaceAndSubtab(ws, fallbackNestedTabId, null);
        }
        showToast('Salesforce Navigation Rules kept tab in parent workspace');
        return;
      }

      // Final fallback: native Aura navigation
      if (window.$A && typeof window.$A.get === 'function') {
        if (target.url) {
          const urlEvt = window.$A.get('e.force:navigateToURL');
          if (urlEvt) {
            urlEvt.setParams({ url: target.url });
            urlEvt.fire();
            showToast('↳ Promoted subtab to workspace tab');
            return;
          }
        }
        if (target.recordId) {
          const navEvt = window.$A.get('e.force:navigateToSObject');
          if (navEvt) {
            navEvt.setParams({ recordId: target.recordId, slideDevName: 'detail' });
            navEvt.fire();
            showToast('↳ Promoted subtab to workspace tab');
            return;
          }
        }
      }

      showToast('Could not promote subtab');
    } catch (err) {
      console.error('[Salesforce Enhancer] Failed to promote subtab:', err);
      showToast('Could not promote subtab');
    } finally {
      isInternalWorkspaceCall = false;
    }
  }

  /**
   * Move a Subtab from its current workspace into a different Primary Workspace Tab
   */
  async function moveSubtabToWorkspace(sourceSubtabId, targetParentTabId) {
    if (!sourceSubtabId || !targetParentTabId) return;
    showToast('Moving subtab to workspace...');
    isInternalWorkspaceCall = true;
    try {
      const ws = await getWorkspaceAPI();
      const [subInfo, targetInfo] = await Promise.all([
        ws.getTabInfo({ tabId: sourceSubtabId }).catch(() => null),
        ws.getTabInfo({ tabId: targetParentTabId }).catch(() => null)
      ]);

      if (!subInfo || !targetInfo) {
        showToast('Tab information unavailable');
        return;
      }

      const effectiveParentTabId = targetInfo.isSubtab ? targetInfo.parentTabId : targetParentTabId;

      if (subInfo.parentTabId === effectiveParentTabId) {
        showToast('Subtab is already in this workspace');
        return;
      }

      let cleanUrl = subInfo.url || '';
      if (cleanUrl) {
        cleanUrl = cleanUrl
          .replace(/[?&]ws=[^&#]*/g, '')
          .replace(/\?&/, '?')
          .replace(/[?&]$/, '');
      }

      let cleanPageRef = null;
      if (subInfo.pageReference) {
        try {
          cleanPageRef = JSON.parse(JSON.stringify(subInfo.pageReference));
          if (cleanPageRef.state) {
            delete cleanPageRef.state.ws;
          }
        } catch (_) {}
      }

      // Focus target parent workspace first before closing source subtab
      if (ws.focusTab) {
        await ws.focusTab({ tabId: effectiveParentTabId }).catch(() => {});
        await new Promise((r) => setTimeout(r, 40));
      }

      // Close old subtab first to clear it from console deduplication registry
      await ws.closeTab({ tabId: sourceSubtabId }).catch(() => {});
      await new Promise((r) => setTimeout(r, 40));

      const tryOpen = async () => {
        if (subInfo.recordId) {
          try {
            const res = await ws.openSubtab({ parentTabId: effectiveParentTabId, recordId: subInfo.recordId, focus: true });
            if (res && res !== sourceSubtabId) return res;
          } catch (_) {}
        }
        if (cleanPageRef) {
          try {
            const res = await ws.openSubtab({ parentTabId: effectiveParentTabId, pageReference: cleanPageRef, focus: true });
            if (res && res !== sourceSubtabId) return res;
          } catch (_) {}
        }
        if (cleanUrl) {
          try {
            const res = await ws.openSubtab({ parentTabId: effectiveParentTabId, url: cleanUrl, focus: true });
            if (res && res !== sourceSubtabId) return res;
          } catch (_) {}
        }
        return null;
      };

      let newSubtabId = await tryOpen();

      if (!newSubtabId) {
        try {
          const freshTargetInfo = await ws.getTabInfo({ tabId: effectiveParentTabId });
          if (freshTargetInfo && Array.isArray(freshTargetInfo.subtabs) && freshTargetInfo.subtabs.length > 0) {
            const matching = freshTargetInfo.subtabs.find(
              (st) => (subInfo.recordId && st.recordId === subInfo.recordId) ||
                      (cleanUrl && st.url && st.url.includes(cleanUrl))
            );
            newSubtabId = matching ? matching.tabId : freshTargetInfo.subtabs[freshTargetInfo.subtabs.length - 1].tabId;
          }
        } catch (_) {}
      }

      await activateWorkspaceAndSubtab(ws, effectiveParentTabId, newSubtabId);

      showToast('↳ Moved subtab to workspace');
    } catch (err) {
      console.error('[Salesforce Enhancer] Failed to move subtab:', err);
      showToast('Could not move subtab');
    } finally {
      isInternalWorkspaceCall = false;
    }
  }

  function initTabDragAndDrop() {
    if (!isTopWindow) return;
    ensureTabDragStyles();

    // Arm tab elements on pointerdown/mousedown (no global mouseover thrashing)
    const ensureDraggableTab = (e) => {
      const _modSettings = getEnhancerSettings();
      if (_modSettings.modules && _modSettings.modules.subtabs === false) return;
      if (!isConsoleAppActive()) return;

      const el = getElementFromTarget(e.target);
      if (!el || !el.closest) return;

      const li = getTabListItem(el);
      if (!li) return;

      // Never make close buttons or action controls draggable
      if (el.closest('button, .close, .slds-button, input, textarea')) {
        if (li.getAttribute('draggable') === 'true') {
          li.setAttribute('draggable', 'false');
        }
        return;
      }

      if (li.getAttribute('draggable') !== 'true') {
        li.setAttribute('draggable', 'true');
        li.draggable = true;
        li.classList.add('sf-tab-draggable');
      }

      // Ensure child link or icon doesn't preempt tab drag with native link/image drag
      const tabLinks = li.querySelectorAll('a, img');
      for (let i = 0; i < tabLinks.length; i++) {
        if (tabLinks[i].getAttribute('draggable') !== 'false') {
          tabLinks[i].setAttribute('draggable', 'false');
        }
      }
    };

    document.addEventListener('pointerdown', ensureDraggableTab, true);
    document.addEventListener('mousedown', ensureDraggableTab, true);

    // Right-click on any Console tab opens its native dropdown menu (Shift+Right-Click keeps browser menu)
    document.addEventListener(
      'contextmenu',
      (e) => {
        if (e.shiftKey) return;
        const _modSettings = getEnhancerSettings();
        if (_modSettings.modules && _modSettings.modules.subtabs === false) return;
        if (!isConsoleAppActive()) return;
        const el = getElementFromTarget(e.target);
        if (!el || !el.closest) return;
        if (el.closest('.sfe-kb-tab-action')) return;
        const li = getTabListItem(el);
        if (!li) return;
        const triggerBtn = findConsoleTabDropdownButton(li);
        if (!triggerBtn) return;
        e.preventDefault();
        e.stopPropagation();
        triggerBtn.click();
      },
      true
    );

    // Drag start
    document.addEventListener(
      'dragstart',
      (e) => {
        if (isSyntheticTabReorder) return;
        const _modSettings = getEnhancerSettings();
        if (_modSettings.modules && _modSettings.modules.subtabs === false) return;
        if (!isConsoleAppActive()) return;

        const el = getElementFromTarget(e.target);
        if (!el || !el.closest) return;

        const li = getTabListItem(el);
        if (!li) return;

        // Disallow drag if initiated from close button or dropdown actions
        if (el.closest('button, .close, .slds-button, input, textarea')) {
          e.preventDefault();
          return;
        }

        const tabId = getTabIdFromElement(li);
        if (!tabId) return;

        const isSubtab = isSubtabElement(li);
        const activeWsEl = document.querySelector(
          '.navexConsoleTabContainer[aria-label="Workspaces"] li.tabItem.slds-is-active, .navexConsoleTabContainer[aria-label="Workspaces"] li.tabItem.active, .navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]) li.tabItem.slds-is-active, li.tabItem.slds-is-active:not(.slds-sub-tabs__item)'
        );
        const parentTabId = (activeWsEl ? getTabIdFromElement(activeWsEl) : null) || preClickParentTabId || null;
        const a = li.querySelector('a.tabHeader, a[data-tabid]');
        const title = (a ? a.getAttribute('title') : null) || li.innerText?.trim() || 'Tab';

        activeTabDragState = {
          isEnhancerTabDrag: true,
          tabId,
          isSubtab,
          parentTabId: isSubtab ? parentTabId : null,
          title,
          sourceElement: li
        };

        try {
          e.dataTransfer.setData('application/x-sf-enhancer-tab', JSON.stringify({
            tabId,
            isSubtab,
            parentTabId: isSubtab ? parentTabId : null,
            title
          }));
          e.dataTransfer.effectAllowed = 'move';
        } catch (_) {}

        li.classList.add('sf-tab-dragging');
        document.documentElement.classList.add('sf-tab-drag-active');
      },
      true
    );

    // Drag end
    document.addEventListener(
      'dragend',
      () => {
        if (activeTabDragState && activeTabDragState.sourceElement) {
          activeTabDragState.sourceElement.classList.remove('sf-tab-dragging');
        }
        clearTabDropHighlights();
        document.documentElement.classList.remove('sf-tab-drag-active');
        activeTabDragState = null;
      },
      true
    );

    // Handle drag over & drag enter
    const handleDragOverOrEnter = (e) => {
      if (!activeTabDragState || !activeTabDragState.isEnhancerTabDrag) return;

      const targetSubtabBar = getSubtabBarContainer(e.target);
      const targetTabLi = getPrimaryWorkspaceTabLi(e.target);

      // =====================================================================
      // CASE 1: Dragging a SUBTAB
      // =====================================================================
      if (activeTabDragState.isSubtab) {
        // Dragging subtab within its own workspace's subtab bar:
        // - Subtab over the workspace owner (first tab) -> MAKE WORKSPACE OWNER!
        // - Workspace owner (first tab) dragged out onto another subtab or right side -> PROMOTE 2ND TAB TO OWNER!
        // - Subtab over any other subtab -> DO NOT INTERCEPT (preserve Salesforce native subtab reordering).
        if (targetSubtabBar) {
          const hoveredSubLi = getTabListItem(getElementFromTarget(e.target));
          const hoveredSubTabId =
            hoveredSubLi && targetSubtabBar.contains(hoveredSubLi)
              ? getTabIdFromElement(hoveredSubLi)
              : null;
          if (
            hoveredSubLi &&
            hoveredSubTabId &&
            activeTabDragState.parentTabId &&
            hoveredSubTabId === activeTabDragState.parentTabId &&
            activeTabDragState.tabId !== activeTabDragState.parentTabId
          ) {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            e.dataTransfer.dropEffect = 'move';
            setTabDropHighlight(hoveredSubLi, 'subtab-make-owner');
            return;
          }
          if (
            activeTabDragState.parentTabId &&
            activeTabDragState.tabId === activeTabDragState.parentTabId &&
            hoveredSubTabId !== activeTabDragState.parentTabId
          ) {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            e.dataTransfer.dropEffect = 'move';
            if (hoveredSubLi && hoveredSubTabId) {
              setTabDropHighlight(hoveredSubLi, 'subtab-move-owner');
            } else {
              const barItems = getTabBarItemsInDom(true).filter((i) => i.tabId !== activeTabDragState.parentTabId);
              const lastSub = barItems.length > 0 ? barItems[barItems.length - 1].li : null;
              setTabDropHighlight(lastSub, lastSub ? 'subtab-move-owner' : '');
            }
            return;
          }
          setTabDropHighlight(null);
          return;
        }

        // Subtab dragged over an individual primary workspace tab
        if (targetTabLi) {
          const targetTabId = getTabIdFromElement(targetTabLi);
          if (targetTabId && targetTabId !== activeTabDragState.tabId) {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            e.dataTransfer.dropEffect = 'move';

            if (activeTabDragState.parentTabId && targetTabId === activeTabDragState.parentTabId) {
              // Dragging onto its OWN parent workspace tab -> PROMOTE!
              setTabDropHighlight(targetTabLi, 'tab-promote');
            } else {
              // Dragging onto a DIFFERENT workspace tab -> MOVE TO WORKSPACE!
              setTabDropHighlight(targetTabLi, 'tab-move-subtab');
            }
            return;
          }
        }

        // Subtab dragged over primary workspace bar / header -> PROMOTE!
        if (isPrimaryWorkspaceDropZone(e.target)) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          e.dataTransfer.dropEffect = 'move';
          const el = getElementFromTarget(e.target);
          const container = el?.closest('.navexConsoleTabContainer, .oneWorkspaceNavigationTabs, .tabBarContainer') || el;
          setTabDropHighlight(container, 'bar-promote');
          return;
        }

        setTabDropHighlight(null);
        return;
      }

      // =====================================================================
      // CASE 2: Dragging an OUTER PRIMARY WORKSPACE TAB
      // =====================================================================
      if (!activeTabDragState.isSubtab) {
        // Outer primary tab dragged over the active workspace's subtab bar -> ADD AS SUBTAB!
        if (targetSubtabBar) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          e.dataTransfer.dropEffect = 'move';
          setTabDropHighlight(targetSubtabBar, 'subtab-bar-add');
          return;
        }

        // Outer primary tab dragged over another primary workspace tab -> CONVERT TO SUBTAB!
        if (targetTabLi) {
          const targetTabId = getTabIdFromElement(targetTabLi);
          if (targetTabId && targetTabId !== activeTabDragState.tabId) {
            if (isInTabCenterDropZone(e.clientX, targetTabLi)) {
              e.preventDefault();
              e.stopPropagation();
              e.stopImmediatePropagation();
              e.dataTransfer.dropEffect = 'move';
              setTabDropHighlight(targetTabLi, 'tab-convert');
              return;
            } else {
              // In the narrow far-left/right edge margin: allow native tab reordering
              setTabDropHighlight(null);
              return;
            }
          }
        }

        setTabDropHighlight(null);
        return;
      }
    };

    document.addEventListener('dragover', handleDragOverOrEnter, true);
    document.addEventListener('dragenter', handleDragOverOrEnter, true);

    // Drag leave: only clear highlight if cursor actually leaves the browser viewport
    // (prevents child node / shadow boundary transitions inside a tab from flickering the outline)
    document.addEventListener(
      'dragleave',
      (e) => {
        if (!activeTabDragState) return;
        if (
          !e.relatedTarget &&
          (e.clientX <= 0 || e.clientY <= 0 || e.clientX >= window.innerWidth || e.clientY >= window.innerHeight)
        ) {
          setTabDropHighlight(null);
        }
      },
      true
    );

    // Drop
    document.addEventListener(
      'drop',
      async (e) => {
        if (!activeTabDragState || !activeTabDragState.isEnhancerTabDrag) return;

        const dragData = { ...activeTabDragState };
        setTabDropHighlight(null);
        if (activeTabDragState.sourceElement) {
          activeTabDragState.sourceElement.classList.remove('sf-tab-dragging');
        }
        document.documentElement.classList.remove('sf-tab-drag-active');
        activeTabDragState = null;

        const targetSubtabBar = getSubtabBarContainer(e.target);
        const targetTabLi = getPrimaryWorkspaceTabLi(e.target);

        // =====================================================================
        // CASE 1: Dropping a SUBTAB
        // =====================================================================
        if (dragData.isSubtab) {
          // Dropped within its own subtab bar:
          // - Subtab on workspace owner (first position) -> prompt to make this subtab the workspace owner
          // - Workspace owner (first position) dropped onto another subtab or empty bar area -> promote 2nd tab to owner
          // - Elsewhere in subtab bar -> allow Salesforce native subtab reordering to run
          if (targetSubtabBar) {
            const droppedSubLi = getTabListItem(getElementFromTarget(e.target));
            const droppedSubTabId =
              droppedSubLi && targetSubtabBar.contains(droppedSubLi)
                ? getTabIdFromElement(droppedSubLi)
                : null;
            if (
              droppedSubLi &&
              droppedSubTabId &&
              dragData.parentTabId &&
              droppedSubTabId === dragData.parentTabId &&
              dragData.tabId !== dragData.parentTabId
            ) {
              e.preventDefault();
              e.stopPropagation();
              e.stopImmediatePropagation();
              await makeSubtabWorkspaceOwner(null, dragData.tabId, dragData.parentTabId);
              return;
            }
            if (
              dragData.parentTabId &&
              dragData.tabId === dragData.parentTabId &&
              droppedSubTabId !== dragData.parentTabId
            ) {
              e.preventDefault();
              e.stopPropagation();
              e.stopImmediatePropagation();
              await moveWorkspaceOwnerOutOfFirstPosition(null, dragData.parentTabId, droppedSubTabId || '__END__');
              return;
            }
            return;
          }

          // Dropped on an individual primary workspace tab
          if (targetTabLi) {
            const targetTabId = getTabIdFromElement(targetTabLi);
            if (targetTabId && targetTabId !== dragData.tabId) {
              e.preventDefault();
              e.stopPropagation();
              e.stopImmediatePropagation();

              if (dragData.parentTabId && targetTabId === dragData.parentTabId) {
                // Dropped on own parent workspace tab -> PROMOTE!
                await promoteSubtabToPrimary(dragData.tabId);
                return;
              } else {
                // Dropped on different workspace tab -> MOVE TO THAT WORKSPACE!
                await moveSubtabToWorkspace(dragData.tabId, targetTabId);
                return;
              }
            }
          }

          // Dropped on primary workspace tab bar / header -> PROMOTE!
          if (isPrimaryWorkspaceDropZone(e.target)) {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            await promoteSubtabToPrimary(dragData.tabId);
            return;
          }

          return;
        }

        // =====================================================================
        // CASE 2: Dropping an OUTER PRIMARY WORKSPACE TAB
        // =====================================================================
        if (!dragData.isSubtab) {
          // Dropped into Active Workspace Subtab Bar
          if (targetSubtabBar) {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();

            const ws = await getWorkspaceAPI().catch(() => null);
            const activeWsId = await getActiveWorkspaceTabId(ws);
            if (!activeWsId) {
              showToast('No active workspace tab found');
              return;
            }

            if (dragData.tabId === activeWsId) {
              showToast('Tab is already the active workspace');
              return;
            }

            await movePrimaryTabToSubtab(dragData.tabId, activeWsId);
            return;
          }

          // Dropped onto an individual Primary Workspace Tab
          if (targetTabLi) {
            const targetTabId = getTabIdFromElement(targetTabLi);
            if (!targetTabId || targetTabId === dragData.tabId) return;

            if (!isInTabCenterDropZone(e.clientX, targetTabLi)) {
              // Dropped in far edge margin: allow native tab reordering
              return;
            }

            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            await movePrimaryTabToSubtab(dragData.tabId, targetTabId);
            return;
          }
        }
      },
      true
    );
  }

  /* ==========================================================================
     QUICK VIEWS & APPEARANCE MODULE
     Surfaces a "QUICK VIEWS" section at the top of the List View Switcher
     dropdown, with manual ordering (▲/▼), alphabetical sort (A-Z), and
     clean, flat SLDS bookmark icon buttons.
     ========================================================================== */

  let isInternalDOMUpdate = false;

  function hexToRgba(hex, alpha = 1) {
    if (!hex || typeof hex !== 'string') return `rgba(1, 118, 211, ${alpha})`;
    let c = hex.replace('#', '').trim();
    if (c.length === 3) c = c.split('').map((x) => x + x).join('');
    if (c.length !== 6) return `rgba(1, 118, 211, ${alpha})`;
    const num = parseInt(c, 16);
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function getContrastColor(hex) {
    if (!hex || typeof hex !== 'string') return '#ffffff';
    let c = hex.replace('#', '').trim();
    if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
    if (c.length !== 6) return '#ffffff';
    const r = parseInt(c.slice(0, 2), 16) / 255;
    const g = parseInt(c.slice(2, 4), 16) / 255;
    const b = parseInt(c.slice(4, 6), 16) / 255;
    const a = [r, g, b].map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
    const lum = 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
    return lum > 0.45 ? '#0f172a' : '#ffffff';
  }

  const THEME_SWITCH_COOLDOWN_MS = 220;
  let pendingAppearanceSettings = null;
  let pendingAppearanceTimer = null;
  let appearancePaintInFlight = false;
  let nextAllowedAppearanceTime = 0;
  let activeAppearanceSequence = 0;

  // Diff-tracking state so unchanged stylesheets & resize events are NEVER re-triggered
  let lastAppliedHideAppName = null;
  let lastAppliedRulesKey = '';
  let lastAppliedTokensCss = '';
  let lastAppliedLoadingSig = '';

  function flushQueuedAppearanceSettings() {
    if (appearancePaintInFlight || !pendingAppearanceSettings) return;
    const now = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
    if (now < nextAllowedAppearanceTime) {
      if (!pendingAppearanceTimer) {
        const waitMs = Math.max(16, Math.ceil(nextAllowedAppearanceTime - now));
        pendingAppearanceTimer = setTimeout(() => {
          pendingAppearanceTimer = null;
          flushQueuedAppearanceSettings();
        }, waitMs);
      }
      return;
    }

    appearancePaintInFlight = true;
    const toApply = pendingAppearanceSettings;
    pendingAppearanceSettings = null;
    activeAppearanceSequence++;
    const seq = activeAppearanceSequence;

    const runFrame = typeof requestAnimationFrame === 'function'
      ? requestAnimationFrame
      : (cb) => setTimeout(cb, 0);

    runFrame(() => {
      // If newer settings arrived before this animation frame even began, coalesce into this frame
      const latestForFrame = pendingAppearanceSettings || toApply;
      pendingAppearanceSettings = null;
      try {
        applyAppearanceSettings(latestForFrame, seq);
      } catch (_) {}

      // Wait until AFTER the browser completes style recalc, layout, and paint for this frame,
      // then enforce THEME_SWITCH_COOLDOWN_MS of idle main-thread breathing room before the next switch.
      setTimeout(() => {
        const settledAt = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
        nextAllowedAppearanceTime = settledAt + THEME_SWITCH_COOLDOWN_MS;
        appearancePaintInFlight = false;
        if (pendingAppearanceSettings) {
          flushQueuedAppearanceSettings();
        }
      }, 0);
    });
  }

  function scheduleAppearanceSettings(newSettings) {
    pendingAppearanceSettings = newSettings;
    flushQueuedAppearanceSettings();
  }

  function ensureHeadStyleElement(id) {
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement('style');
      el.id = id;
      (document.head || document.documentElement).appendChild(el);
    } else if (document.head && el.parentNode !== document.head) {
      document.head.appendChild(el);
    }
    return el;
  }

  function applyAppearanceSettings(rawSettings, seqId) {
    if (seqId === undefined) {
      activeAppearanceSequence++;
      seqId = activeAppearanceSequence;
    } else if (seqId !== activeAppearanceSequence) {
      return;
    }

    const settings = normalizeSettings(rawSettings || getEnhancerSettings());
    const preloadStyle = document.getElementById('sf-preload-theme-style');
    const preloadLoadingStyle = document.getElementById('sf-preload-loading-style');
    let hideAppNameStyle = document.getElementById('sf-hide-app-name-style');

    const themeEngine = window.SFEThemes || SFEThemes;
    const activeTheme = themeEngine ? themeEngine.resolveActiveTheme(settings) : null;
    const themingEnabled = Boolean(activeTheme);
    const loadingUrl = getEffectiveLoadingUrl(settings);
    const shouldHideAppName = isTopWindow && (settings.modules?.subtabs !== false) && !!(settings.hideAppName || settings.subtabs?.hideAppName);
    const hideAppNameChanged = isTopWindow && shouldHideAppName !== lastAppliedHideAppName;

    // 1. Compact Console Header style (Top Window Only) — ONLY rewrite & fire resize when shouldHideAppName changes!
    if (isTopWindow && hideAppNameChanged) {
      lastAppliedHideAppName = shouldHideAppName;
      if (shouldHideAppName) {
        if (!hideAppNameStyle) {
          hideAppNameStyle = document.createElement('style');
          hideAppNameStyle.id = 'sf-hide-app-name-style';
          (document.head || document.documentElement).appendChild(hideAppNameStyle);
        }
        hideAppNameStyle.textContent = `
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

        html:not(.sfe-home-tab-active) .oneConsoleNav > .appNavItems:hover,
        html:not(.sfe-home-tab-active) .sf-home-unified-tab:hover {
          background-color: var(--sf-pinned-tab-hover-bg, var(--lwc-brandPrimaryTransparent10, rgba(109, 151, 196, 0.1))) !important;
        }

        html:not(.sfe-home-tab-active) .oneConsoleNav > .appNavItems:hover::before,
        .oneConsoleNav > .appNavItems:hover::after,
        html:not(.sfe-home-tab-active) .sf-home-unified-tab:hover::before,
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
        html:not(.sfe-home-tab-active) .sf-home-tab-item:not(.selectedListItem)::before,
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
        html:not(.sfe-home-tab-active) .sf-home-tab-item:not(.selectedListItem):hover,
        html:not(.sfe-home-tab-active) .sf-home-tab-item:not(.selectedListItem):has(> *:hover),
        html:not(.sfe-home-tab-active) .slds-context-bar__object-switcher:not(.selectedListItem):has(> .sf-home-tab-link):hover {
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
        try {
          window.dispatchEvent(new Event('resize'));
        } catch (_) {}
      } else if (hideAppNameStyle) {
        hideAppNameStyle.remove();
        try {
          window.dispatchEvent(new Event('resize'));
        } catch (_) {}
      }
      syncHomeIconNavContext();
    } else if (!isTopWindow && hideAppNameStyle) {
      hideAppNameStyle.remove();
    }

    if (preloadStyle) preloadStyle.remove();

    // 2. Decoupled Static Theme Rules vs. Dynamic :root Tokens (O(1) palette switches!)
    if (!isTopWindow) {
      const strayRules = document.getElementById('sf-theme-rules-style');
      if (strayRules) strayRules.remove();
      const strayTokens = document.getElementById('sf-custom-appearance-style');
      if (strayTokens) strayTokens.remove();

      if (activeTheme && activeTheme.isFullPalette && themeEngine) {
        if (document.documentElement && document.documentElement.dataset) {
          document.documentElement.dataset.sfThemeMode = activeTheme.mode;
          document.documentElement.dataset.sfThemeId = activeTheme.id;
        }
        const iframeSig = `${activeTheme.id}|${activeTheme.bg}|${activeTheme.surface}|${activeTheme.accent}|${activeTheme.text}`;
        const iframeEl = ensureHeadStyleElement('sf-iframe-theme-style');
        if (iframeEl.dataset.sfThemeSig !== iframeSig || !iframeEl.textContent) {
          iframeEl.dataset.sfThemeSig = iframeSig;
          iframeEl.textContent = themeEngine.generateIframeThemeCSS(settings);
        }
        syncStylesToAllShadowRoots(seqId);
        syncStylesToSameOriginIframes(seqId);
        scheduleContrastAudit(activeTheme);
      } else {
        if (document.documentElement && document.documentElement.dataset) {
          delete document.documentElement.dataset.sfThemeMode;
          delete document.documentElement.dataset.sfThemeId;
        }
        const iframeEl = document.getElementById('sf-iframe-theme-style');
        if (iframeEl) iframeEl.remove();
        removeAllShadowThemeStyles(seqId);
        removeAllIframeThemeStyles(seqId);
        clearAllContrastFixes();
      }
    } else if (themingEnabled && themeEngine) {
      if (document.documentElement && document.documentElement.dataset) {
        document.documentElement.dataset.sfThemeMode = activeTheme.mode;
        document.documentElement.dataset.sfThemeId = activeTheme.id;
      }
      const nextRulesKey = `${activeTheme.mode}|${activeTheme.applyToNavigation !== false ? 'nav' : 'nonav'}`;
      const rulesEl = ensureHeadStyleElement('sf-theme-rules-style');
      if (lastAppliedRulesKey !== nextRulesKey || !rulesEl.textContent) {
        rulesEl.textContent = themeEngine.generateThemeRulesCSS
          ? themeEngine.generateThemeRulesCSS(activeTheme.mode, activeTheme.applyToNavigation)
          : themeEngine.generateMainThemeCSS(settings);
        lastAppliedRulesKey = nextRulesKey;
      }

      const nextTokensCss = themeEngine.generateThemeTokensCSS
        ? themeEngine.generateThemeTokensCSS(settings)
        : '';
      const tokensEl = ensureHeadStyleElement('sf-custom-appearance-style');
      if (lastAppliedTokensCss !== nextTokensCss || !tokensEl.textContent) {
        tokensEl.textContent = nextTokensCss;
        lastAppliedTokensCss = nextTokensCss;
      }

      if (activeTheme.isFullPalette) {
        syncStylesToAllShadowRoots(seqId);
        syncStylesToSameOriginIframes(seqId);
        scheduleContrastAudit(activeTheme);
      } else {
        removeAllShadowThemeStyles(seqId);
        removeAllIframeThemeStyles(seqId);
        clearAllContrastFixes();
      }
    } else {
      if (document.documentElement && document.documentElement.dataset) {
        delete document.documentElement.dataset.sfThemeMode;
        delete document.documentElement.dataset.sfThemeId;
      }
      const rulesEl = document.getElementById('sf-theme-rules-style');
      if (rulesEl) rulesEl.remove();
      const tokensEl = document.getElementById('sf-custom-appearance-style');
      if (tokensEl) tokensEl.remove();
      lastAppliedRulesKey = '';
      lastAppliedTokensCss = '';
      removeAllShadowThemeStyles(seqId);
      removeAllIframeThemeStyles(seqId);
      clearAllContrastFixes();
    }

    // Update --sf-tab-icon-color AFTER theme stylesheets are added/removed so turning theme off restores native color!
    if (isTopWindow && document.documentElement) {
      try {
        const updateTabIconVar = () => {
          try {
            if (document.documentElement) {
              document.documentElement.style.setProperty('--sf-tab-icon-color', getTabIconColor());
            }
          } catch (_) {}
        };
        updateTabIconVar();
        if (!themingEnabled || !activeTheme?.isFullPalette) {
          requestAnimationFrame(updateTabIconVar);
        }
      } catch (_) {}
    }

    // 3. Independent Loading Animation Stylesheet (Top Window Only; never touched during theme switches!)
    if (!isTopWindow) {
      if (preloadLoadingStyle) preloadLoadingStyle.remove();
      const loadingEl = document.getElementById('sf-loading-appearance-style');
      if (loadingEl) loadingEl.remove();
      return;
    }
    const nextLoadingSig = loadingUrl
      ? `${loadingUrl}|${(settings.loadingImage && settings.loadingImage.size) || 64}|${!!(settings.loadingImage && settings.loadingImage.rotate)}`
      : '';

    if (document.documentElement) {
      document.documentElement.dataset.sfLoadingEnabled = loadingUrl ? 'true' : 'false';
      document.documentElement.dataset.sfLoadingDisabled = loadingUrl ? 'false' : 'true';
    }

    if (loadingUrl) {
      const loadingEl = ensureHeadStyleElement('sf-loading-appearance-style');
      if (lastAppliedLoadingSig !== nextLoadingSig || !loadingEl.textContent) {
        lastAppliedLoadingSig = nextLoadingSig;
        const loadingSize = ((settings.loadingImage && settings.loadingImage.size) || 64) + 'px';
        const loadingAnim = (settings.loadingImage && settings.loadingImage.rotate) ? 'sf-custom-spin 1.2s linear infinite' : 'none';
        loadingEl.textContent = `
          :root {
            --sf-custom-loading-img: url("${loadingUrl.replace(/"/g, '\\"')}") !important;
            --sf-custom-loading-size: ${loadingSize} !important;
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
            content: url("${loadingUrl.replace(/"/g, '\\"')}") !important;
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
            background-image: var(--sf-custom-loading-img) !important;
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
            background-image: var(--sf-custom-loading-img) !important;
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
        interceptAndReplaceMascot();
      }
    } else {
      lastAppliedLoadingSig = '';
      const loadingEl = document.getElementById('sf-loading-appearance-style');
      if (loadingEl) loadingEl.remove();
      if (preloadLoadingStyle) preloadLoadingStyle.remove();
    }

    // 4. Built-in Turbo Mode Performance Engine (Live-toggleable Light DOM, Shadow DOM, Iframes & Telemetry)
    if (typeof applyTurboSettings === 'function') {
      applyTurboSettings(settings);
    }
  }

  let hasScannedInitialNativeShadows = false;

  function scanInitialNativeShadows(root = document.documentElement) {
    if (!root) return;
    if (root.shadowRoot) {
      trackedShadowRoots.add(root.shadowRoot);
      if (isNativeShadowRoot(root.shadowRoot)) {
        nativeShadowRoots.add(root.shadowRoot);
        observeShadowRoot(root.shadowRoot);
        if (typeof observeContrastRoot === 'function') {
          observeContrastRoot(root.shadowRoot);
        }
        scanInitialNativeShadows(root.shadowRoot);
      } else if (isRelevantObserverShadowHost(root)) {
        observeShadowRoot(root.shadowRoot);
      }
    }
    const children = root.children || [];
    for (let i = 0; i < children.length; i++) {
      scanInitialNativeShadows(children[i]);
    }
  }

  // Constructable CSSStyleSheet shared across all Native ShadowRoots for O(1) CSS variable-driven updates
  let sfeShadowThemeSheet = null;
  let sfeShadowThemeSheetMode = '';
  const adoptedShadowRoots = new WeakSet();

  function getSharedShadowSheet() {
    if (sfeShadowThemeSheet) return sfeShadowThemeSheet;
    try {
      if (typeof CSSStyleSheet === 'function' && 'replaceSync' in CSSStyleSheet.prototype) {
        sfeShadowThemeSheet = new CSSStyleSheet();
        return sfeShadowThemeSheet;
      }
    } catch (_) {}
    return null;
  }

  function ensureSharedShadowSheetContent(mode) {
    const engine = window.SFEThemes || SFEThemes;
    if (!engine) return '';
    const css = engine.generateShadowThemeCSS(mode);
    const sheet = getSharedShadowSheet();
    if (sheet && sfeShadowThemeSheetMode !== mode) {
      try {
        sheet.replaceSync(css);
        sfeShadowThemeSheetMode = mode;
      } catch (_) {}
    }
    return css;
  }

  function clearSharedShadowSheetContent() {
    if (sfeShadowThemeSheet && sfeShadowThemeSheetMode !== '') {
      try {
        sfeShadowThemeSheet.replaceSync('');
        sfeShadowThemeSheetMode = '';
      } catch (_) {}
    }
  }

  function attachShadowSheetToRoot(shadowRoot) {
    if (!shadowRoot || shadowRoot.adoptedStyleSheets === undefined) return;
    const sheet = getSharedShadowSheet();
    if (!sheet) return;
    try {
      if (!adoptedShadowRoots.has(shadowRoot) || !shadowRoot.adoptedStyleSheets.includes(sheet)) {
        shadowRoot.adoptedStyleSheets = [...shadowRoot.adoptedStyleSheets, sheet];
        adoptedShadowRoots.add(shadowRoot);
      }
    } catch (_) {}
  }

  function syncStylesToShadowRoot(shadowRoot) {
    if (!shadowRoot || shadowRoot.adoptedStyleSheets === undefined) return;
    const engine = window.SFEThemes || SFEThemes;
    const settings = getEnhancerSettings();
    const activeTheme = engine ? engine.resolveActiveTheme(settings) : null;
    if (!activeTheme || !activeTheme.isFullPalette) return;
    ensureSharedShadowSheetContent(activeTheme.mode);
    attachShadowSheetToRoot(shadowRoot);
    observeContrastRoot(shadowRoot);
    queueContrastAuditRoot(shadowRoot);
  }

  function syncStylesToAllShadowRoots(seqId) {
    if (seqId && seqId !== activeAppearanceSequence) return;
    const engine = window.SFEThemes || SFEThemes;
    const settings = getEnhancerSettings();
    const activeTheme = engine ? engine.resolveActiveTheme(settings) : null;

    if (!activeTheme || !activeTheme.isFullPalette) {
      clearSharedShadowSheetContent();
      return;
    }

    // Update the single shared CSSStyleSheet in O(1) (~0.01ms)
    ensureSharedShadowSheetContent(activeTheme.mode);

    // Only walk the DOM once if page-script loaded after some native ShadowRoots already existed
    if (!hasScannedInitialNativeShadows && document.body) {
      hasScannedInitialNativeShadows = true;
      scanInitialNativeShadows();
    }

    for (const sr of nativeShadowRoots) {
      if (!sr || sr.host?.isConnected === false) {
        nativeShadowRoots.delete(sr);
        continue;
      }
      attachShadowSheetToRoot(sr);
    }
  }

  function removeAllShadowThemeStyles() {
    // O(1): clearing the shared Constructable CSSStyleSheet clears all adopted ShadowRoots instantaneously!
    clearSharedShadowSheetContent();
  }

  function collectAllIframes(root = document, out = []) {
    if (!root || !root.querySelectorAll) return out;
    try {
      const frames = root.querySelectorAll('iframe');
      for (let i = 0; i < frames.length; i++) {
        out.push(frames[i]);
      }
    } catch (_) {}
    return out;
  }

  function syncStylesToIframe(iframe) {
    if (!iframe) return;
    if (!iframe._sfThemeLoadHooked) {
      iframe._sfThemeLoadHooked = true;
      try {
        iframe.addEventListener('load', () => {
          try { syncStylesToIframe(iframe); } catch (_) {}
        });
      } catch (_) {}
      setTimeout(() => {
        try { syncStylesToIframe(iframe); } catch (_) {}
      }, 250);
    }

    let fDoc;
    try {
      fDoc = iframe.contentDocument;
    } catch (_) {
      return;
    }
    if (!fDoc || (!fDoc.head && !fDoc.documentElement)) return;
    const childOwnPageScript = Boolean(
      fDoc.documentElement &&
      fDoc.documentElement.dataset &&
      fDoc.documentElement.dataset.sfMainWorldLoaded === 'true'
    );

    const engine = window.SFEThemes || SFEThemes;
    const settings = getEnhancerSettings();
    const activeTheme = engine ? engine.resolveActiveTheme(settings) : null;

    if (!childOwnPageScript && typeof syncTurboStyleToIframeDoc === 'function') {
      syncTurboStyleToIframeDoc(fDoc, settings);
    }

    let style = fDoc.getElementById('sf-iframe-theme-style');
    if (!activeTheme || !activeTheme.isFullPalette) {
      if (style) {
        try { style.remove(); } catch (_) {}
      }
      return;
    }

    const themeSig = `${activeTheme.id}|${activeTheme.bg}|${activeTheme.surface}|${activeTheme.accent}|${activeTheme.text}`;
    if (!style || style.dataset.sfThemeSig !== themeSig || !style.isConnected) {
      if (!style) {
        style = fDoc.createElement('style');
        style.id = 'sf-iframe-theme-style';
        const parent = fDoc.head || fDoc.documentElement;
        if (parent) {
          try { parent.appendChild(style); } catch (_) {}
        }
      }
      if (style) {
        style.dataset.sfThemeSig = themeSig;
        style.textContent = engine.generateIframeThemeCSS(settings);
      }
    }

    if (!childOwnPageScript && fDoc.body) {
      observeContrastRoot(fDoc.body);
      queueContrastAuditRoot(fDoc.body);
    }
  }

  /* ==========================================================================
     INCREMENTAL RUNTIME CONTRAST GUARD
     Time-sliced WCAG contrast self-healer for Light DOM, Shadow DOM & iframes.
     Neutralizes stray white containers in dark mode and repairs unreadable
     text/icons (< 2.7:1) using CSS variables so palette switches stay O(1)!
     ========================================================================== */

  const CONTRAST_SKIP_TAGS = new Set([
    'SCRIPT', 'STYLE', 'LINK', 'META', 'NOSCRIPT', 'HEAD', 'BASE', 'TITLE',
    'TEMPLATE', 'IMG', 'VIDEO', 'AUDIO', 'CANVAS', 'IFRAME', 'OBJECT',
    'EMBED', 'HR', 'BR', 'WBR', 'INPUT', 'TEXTAREA', 'SELECT', 'OPTION', 'OPTGROUP'
  ]);
  const CONTRAST_BG_TAGS = new Set([
    'DIV', 'SECTION', 'HEADER', 'FOOTER', 'MAIN', 'ASIDE', 'ARTICLE', 'NAV',
    'FORM', 'TABLE', 'THEAD', 'TBODY', 'TFOOT', 'TR', 'TH', 'TD',
    'UL', 'OL', 'LI', 'DD', 'DT', 'DL', 'FIELDSET'
  ]);
  const CONTRAST_MIN_TEXT_RATIO = 3.6;
  const CONTRAST_MIN_ICON_RATIO = 2.5;
  const CONTRAST_BUDGET_MS = 4.5;

  let contrastState = null;
  let contrastWorkStack = [];
  let contrastPendingRoots = new Set();
  let contrastTimer = null;
  let contrastSweepTimer = null;
  let contrastIdleId = null;
  let contrastLastMode = '';
  let contrastLastPaletteSig = '';
  let contrastObserver = null;
  const contrastObservedRoots = new WeakSet();

  function ensureContrastObserver() {
    if (contrastObserver || typeof MutationObserver !== 'function') return contrastObserver;
    contrastObserver = new MutationObserver((mutations) => {
      if (!contrastState) return;
      for (let i = 0; i < mutations.length; i++) {
        const added = mutations[i].addedNodes;
        for (let j = 0; j < added.length; j++) {
          const n = added[j];
          if (n && n.nodeType === 1 && !isExtensionOwnedNode(n)) {
            contrastPendingRoots.add(n);
          }
        }
      }
      if (contrastPendingRoots.size > 0) {
        scheduleContrastSlice();
      }
    });
    return contrastObserver;
  }

  function observeContrastRoot(root) {
    if (!root || contrastObservedRoots.has(root)) return;
    // Never observe LWC Synthetic ShadowRoots — their children live in Light DOM
    // and are already covered by document.documentElement.
    if (root.nodeType === 11 && !isNativeShadowRoot(root)) return;
    const obs = ensureContrastObserver();
    if (!obs) return;
    try {
      contrastObservedRoots.add(root);
      obs.observe(root, { childList: true, subtree: true });
    } catch (_) {}
  }

  function cancelPendingContrastWork() {
    if (contrastTimer) {
      clearTimeout(contrastTimer);
      contrastTimer = null;
    }
    if (contrastSweepTimer) {
      clearTimeout(contrastSweepTimer);
      contrastSweepTimer = null;
    }
    if (contrastIdleId !== null && typeof cancelIdleCallback === 'function') {
      try { cancelIdleCallback(contrastIdleId); } catch (_) {}
      contrastIdleId = null;
    }
  }

  function buildContrastState(activeTheme) {
    const engine = window.SFEThemes || SFEThemes;
    if (!engine || !activeTheme || !activeTheme.isFullPalette) return null;
    const toRgb = engine.hexToRgb;
    return {
      mode: activeTheme.mode,
      paletteSig: `${activeTheme.id}|${activeTheme.bg}|${activeTheme.surface}|${activeTheme.text}|${activeTheme.accent}|${activeTheme.link}`,
      themeRgbs: {
        bg: toRgb(activeTheme.bg),
        surface: toRgb(activeTheme.surface),
        surfaceAlt: toRgb(activeTheme.surfaceAlt),
        text: toRgb(activeTheme.text),
        textMuted: toRgb(activeTheme.textMuted),
        accent: toRgb(activeTheme.accent),
        link: toRgb(activeTheme.link),
        accentContrast: toRgb(activeTheme.contrast || '#ffffff')
      },
      engine
    };
  }

  function isNearColor(c1, c2) {
    if (!c1 || !c2) return false;
    return (
      Math.abs(c1.r - c2.r) +
      Math.abs(c1.g - c2.g) +
      Math.abs(c1.b - c2.b)
    ) <= 20;
  }

  function isThemeIntentionalColor(fg, themeRgbs) {
    return (
      isNearColor(fg, themeRgbs.text) ||
      isNearColor(fg, themeRgbs.textMuted) ||
      isNearColor(fg, themeRgbs.accent) ||
      isNearColor(fg, themeRgbs.link) ||
      isNearColor(fg, themeRgbs.accentContrast)
    );
  }

  function clearContrastFixesInRoot(root) {
    if (!root || !root.querySelectorAll) return;
    try {
      delete root._sfeContrastSig;
      delete root._sfeContrastBgSig;
      delete root._sfeContrastMode;
      const fixed = root.querySelectorAll('[data-sfe-contrast-fix]');
      for (let i = 0; i < fixed.length; i++) {
        const el = fixed[i];
        const kind = el.dataset.sfeContrastFix;
        if (kind === 'color') el.style.removeProperty('color');
        else if (kind === 'svg-fill') el.style.removeProperty('fill');
        else if (kind === 'svg-stroke') el.style.removeProperty('stroke');
        delete el.dataset.sfeContrastFix;
        delete el._sfeContrastMode;
        delete el._sfeContrastSig;
      }
      const fixedBg = root.querySelectorAll('[data-sfe-contrast-bg-fix]');
      for (let i = 0; i < fixedBg.length; i++) {
        const el = fixedBg[i];
        el.style.removeProperty('background-color');
        delete el.dataset.sfeContrastBgFix;
        delete el._sfeContrastBgSig;
      }
      const descendants = root.children && root.children.length <= 64 ? root.querySelectorAll('*') : null;
      if (descendants) {
        for (let i = 0; i < descendants.length; i++) {
          delete descendants[i]._sfeContrastSig;
          delete descendants[i]._sfeContrastBgSig;
        }
      }
    } catch (_) {}
  }

  function clearAllContrastFixes() {
    cancelPendingContrastWork();
    contrastWorkStack = [];
    contrastPendingRoots.clear();
    contrastState = null;
    contrastLastMode = '';
    contrastLastPaletteSig = '';
    if (document.body) clearContrastFixesInRoot(document.body);
    for (const sr of nativeShadowRoots) {
      if (sr && sr.host?.isConnected !== false) clearContrastFixesInRoot(sr);
    }
    const frames = collectAllIframes(document, []);
    for (let i = 0; i < frames.length; i++) {
      try {
        if (frames[i].contentDocument?.body) {
          clearContrastFixesInRoot(frames[i].contentDocument.body);
        }
      } catch (_) {}
    }
  }

  function isExtensionOwnedNode(el) {
    if (!el) return true;
    const id = el.id;
    if (id && id.startsWith('sf-')) return true;
    const cls = typeof el.className === 'string' ? el.className : '';
    if (cls && (cls.includes('sf-quick-views') || cls.includes('sf-modal') || cls.includes('sf-home-'))) {
      return true;
    }
    return false;
  }

  function hasDirectVisibleText(el) {
    const children = el.childNodes;
    for (let i = 0; i < children.length; i++) {
      const n = children[i];
      if (n.nodeType === 3 && n.nodeValue && n.nodeValue.trim().length > 0) {
        return true;
      }
    }
    return false;
  }

  function getEffectiveBgRgb(el, bgCache, defaultSurfaceRgb, engine) {
    if (bgCache.has(el)) return bgCache.get(el);
    const overlays = [];
    let cur = el;
    let base = defaultSurfaceRgb;
    let hasBgImage = false;

    for (let depth = 0; cur && depth < 42; depth++) {
      if (cur.nodeType !== 1) {
        cur = cur.parentElement || (cur.getRootNode && cur.getRootNode().host) || null;
        continue;
      }
      let cachedCur = bgCache.get(cur);
      if (cachedCur) {
        if (cachedCur.hasBgImage) {
          hasBgImage = true;
        } else {
          base = cachedCur;
        }
        break;
      }
      const cs = window.getComputedStyle(cur);
      const bg = engine.parseCssColorToRgb(cs.backgroundColor);
      // Check opaque backgroundColor BEFORE backgroundImage so decorative SF ancestor url() backdrops don't mask solid cards/cells!
      if (bg && bg.a >= 0.88) {
        base = { r: bg.r, g: bg.g, b: bg.b };
        break;
      }
      if (depth <= 2 && cs.backgroundImage && cs.backgroundImage !== 'none' && cs.backgroundImage.includes('url(')) {
        hasBgImage = true;
        break;
      }
      if (bg && bg.a > 0.05 && overlays.length < 4) {
        overlays.push(bg);
      }
      cur = cur.parentElement || (cur.getRootNode && cur.getRootNode().host) || null;
    }

    if (hasBgImage) {
      const res = { hasBgImage: true };
      bgCache.set(el, res);
      return res;
    }

    let r = base.r;
    let g = base.g;
    let b = base.b;
    for (let i = overlays.length - 1; i >= 0; i--) {
      const ov = overlays[i];
      const a = ov.a;
      r = Math.round(ov.r * a + r * (1 - a));
      g = Math.round(ov.g * a + g * (1 - a));
      b = Math.round(ov.b * a + b * (1 - a));
    }
    const result = { r, g, b };
    bgCache.set(el, result);
    return result;
  }

  function isInsideActiveToggle(el) {
    try {
      const btn = el.closest && el.closest('button, .slds-button');
      if (!btn) return false;
      return (
        btn.classList.contains('slds-is-selected') ||
        btn.classList.contains('ql-active') ||
        btn.classList.contains('slds-button_brand') ||
        btn.getAttribute('aria-pressed') === 'true'
      );
    } catch (_) {
      return false;
    }
  }

  function isSkippableSvg(svg) {
    try {
      let cur = svg;
      for (let depth = 0; cur && depth < 8; depth++) {
        if (cur.nodeType === 1) {
          const cls = typeof cur.className === 'string' ? cur.className : '';
          if (
            cls.includes('slds-icon-standard-') ||
            cls.includes('slds-icon-custom-') ||
            cls.includes('slds-icon-action-') ||
            cls.includes('slds-icon-doctype-') ||
            cls.includes('slds-avatar') ||
            cls.includes('recharts-wrapper') ||
            cls.includes('highcharts-container')
          ) {
            return true;
          }
          const iconName = cur.getAttribute ? cur.getAttribute('icon-name') : '';
          if (iconName && (iconName.startsWith('standard:') || iconName.startsWith('custom:') || iconName.startsWith('action:') || iconName.startsWith('doctype:'))) {
            return true;
          }
        }
        cur = cur.parentElement || (cur.getRootNode && cur.getRootNode().host) || null;
      }
      const isUiControlIcon = Boolean(
        svg.classList.contains('slds-button__icon') ||
        svg.classList.contains('slds-icon') ||
        svg.closest('button, .slds-button, .ql-toolbar, lightning-button-icon, lightning-primitive-icon')
      );
      if (!isUiControlIcon) return true;
      return false;
    } catch (_) {
      return true;
    }
  }

  function auditContainerBackground(el, cs, state, bgCache) {
    if (state.mode !== 'dark') return;
    if (!CONTRAST_BG_TAGS.has(el.tagName)) return;
    if (el.dataset.sfeContrastBgFix) {
      bgCache.set(el, el.dataset.sfeContrastBgFix === 'surface-alt' ? state.themeRgbs.surfaceAlt : state.themeRgbs.surface);
      return;
    }
    if (el.hasAttribute('data-value')) return;
    const cls = typeof el.className === 'string' ? el.className : '';
    if (cls && cls.includes('ql-picker-item')) return;
    if (cs.backgroundImage && cs.backgroundImage !== 'none' && cs.backgroundImage.includes('url(')) return;

    const bg = state.engine.parseCssColorToRgb(cs.backgroundColor);
    if (!bg || bg.a < 0.85) return;

    const lum = state.engine.getRgbLuminance(bg.r, bg.g, bg.b);
    const chroma = Math.max(bg.r, bg.g, bg.b) - Math.min(bg.r, bg.g, bg.b);
    if (lum < 0.72 || chroma > 18) return;

    try {
      if (el.closest('.ql-picker-options, .ql-color-picker, .ql-background, .slds-color-picker, .recharts-wrapper, .highcharts-container, .slds-avatar, .slds-badge, .slds-pill')) {
        return;
      }
    } catch (_) {}

    const isHeader =
      el.tagName === 'TH' ||
      el.tagName === 'THEAD' ||
      el.tagName === 'HEADER' ||
      el.getAttribute('role') === 'columnheader' ||
      (cls && (cls.includes('header') || cls.includes('Header')));

    el.style.setProperty('background-color', isHeader ? 'var(--sfe-surface-alt)' : 'var(--sfe-surface)', 'important');
    el.dataset.sfeContrastBgFix = isHeader ? 'surface-alt' : 'surface';
    bgCache.set(el, isHeader ? state.themeRgbs.surfaceAlt : state.themeRgbs.surface);
  }

  function auditElementContrast(el, state, bgCache) {
    if (!el || el.nodeType !== 1 || !el.isConnected) return false;
    const tag = el.tagName;
    if (CONTRAST_SKIP_TAGS.has(tag)) return false;
    if (isExtensionOwnedNode(el)) return false;

    const cls = typeof el.className === 'string' ? el.className : '';
    if (cls && (cls.includes('slds-assistive-text') || cls.includes('assistiveText') || cls.includes('sr-only'))) {
      return false;
    }

    const sig = state.paletteSig;
    const isSvg = tag === 'svg' || tag === 'SVG';
    const hasText = !isSvg && hasDirectVisibleText(el);
    const needsBgCheck = state.mode === 'dark' && !isSvg && CONTRAST_BG_TAGS.has(tag) && el._sfeContrastBgSig !== sig;
    const needsFgCheck = (isSvg || hasText) && el._sfeContrastSig !== sig;
    if (!needsBgCheck && !needsFgCheck) return !isSvg;

    const cs = window.getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.15) {
      return false;
    }

    if (needsBgCheck) {
      auditContainerBackground(el, cs, state, bgCache);
      el._sfeContrastBgSig = sig;
    }

    if (!needsFgCheck) return !isSvg;

    const { engine, themeRgbs } = state;

    if (isSvg) {
      el._sfeContrastSig = sig;
      if (isSkippableSvg(el)) return false;
      const bg = getEffectiveBgRgb(el, bgCache, themeRgbs.surface, engine);
      if (!bg || bg.hasBgImage) return false;

      const fillRgb = engine.parseCssColorToRgb(cs.fill);
      const strokeRgb = engine.parseCssColorToRgb(cs.stroke);
      const bgLum = engine.getRgbLuminance(bg.r, bg.g, bg.b);
      const activeToggle = isInsideActiveToggle(el);
      const targetColor = bgLum < 0.35
        ? (activeToggle ? 'var(--sfe-accent-contrast)' : 'var(--sfe-text)')
        : '#181818';

      if (fillRgb && fillRgb.a >= 0.25) {
        if (!isThemeIntentionalColor(fillRgb, themeRgbs) && engine.getRgbContrastRatio(fillRgb, bg) < CONTRAST_MIN_ICON_RATIO) {
          el.style.setProperty('fill', targetColor, 'important');
          el.dataset.sfeContrastFix = 'svg-fill';
          el._sfeContrastMode = state.mode;
        }
      } else if (strokeRgb && strokeRgb.a >= 0.25) {
        if (!isThemeIntentionalColor(strokeRgb, themeRgbs) && engine.getRgbContrastRatio(strokeRgb, bg) < CONTRAST_MIN_ICON_RATIO) {
          el.style.setProperty('stroke', targetColor, 'important');
          el.dataset.sfeContrastFix = 'svg-stroke';
          el._sfeContrastMode = state.mode;
        }
      }
      return false;
    }

    el._sfeContrastSig = sig;
    const fg = engine.parseCssColorToRgb(cs.color);
    if (!fg || fg.a < 0.15) return true;
    if (isThemeIntentionalColor(fg, themeRgbs)) return true;

    const bg = getEffectiveBgRgb(el, bgCache, themeRgbs.surface, engine);
    if (!bg || bg.hasBgImage) return true;

    const ratio = engine.getRgbContrastRatio(fg, bg);
    if (ratio >= CONTRAST_MIN_TEXT_RATIO) {
      el._sfeContrastMode = state.mode;
      return true;
    }

    const bgLum = engine.getRgbLuminance(bg.r, bg.g, bg.b);
    let target = '#181818';
    if (bgLum < 0.35) {
      const isLink = tag === 'A' || Boolean(el.closest && el.closest('a:not(.slds-button)'));
      if (isLink && engine.getRgbContrastRatio(themeRgbs.link, bg) >= 3.0) {
        target = 'var(--sfe-link)';
      } else if (isInsideActiveToggle(el) && engine.getRgbContrastRatio(themeRgbs.accentContrast, bg) >= 3.0) {
        target = 'var(--sfe-accent-contrast)';
      } else if (engine.getRgbContrastRatio(themeRgbs.text, bg) >= 3.0) {
        target = 'var(--sfe-text)';
      } else {
        target = '#f8fafc';
      }
    }

    el.style.setProperty('color', target, 'important');
    el.dataset.sfeContrastFix = 'color';
    el._sfeContrastMode = state.mode;
    return true;
  }

  function scheduleContrastSlice() {
    if (contrastIdleId !== null || contrastTimer) return;
    if (document.hidden) return;
    const run = () => {
      contrastIdleId = null;
      contrastTimer = null;
      processContrastSlice();
    };
    if (typeof requestIdleCallback === 'function') {
      contrastIdleId = requestIdleCallback(run, { timeout: 220 });
    } else {
      contrastTimer = setTimeout(run, 32);
    }
  }

  function processContrastSlice() {
    const state = contrastState;
    if (!state) return;

    if (contrastWorkStack.length === 0 && contrastPendingRoots.size > 0) {
      for (const root of contrastPendingRoots) {
        if (root && root.isConnected !== false) {
          if (root.nodeType === 1) {
            contrastWorkStack.push(root);
          } else if (root.children) {
            for (let i = root.children.length - 1; i >= 0; i--) {
              contrastWorkStack.push(root.children[i]);
            }
          }
        }
      }
      contrastPendingRoots.clear();
    }

    if (contrastWorkStack.length === 0) return;

    const CONTRAST_MAX_STACK = 4000;
    const bgCache = new WeakMap();
    const seenInSlice = new WeakSet();
    const start = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    let count = 0;

    while (contrastWorkStack.length > 0) {
      const el = contrastWorkStack.pop();
      if (!el || el.nodeType !== 1 || !el.isConnected) continue;
      if (seenInSlice.has(el)) continue;
      seenInSlice.add(el);
      if (CONTRAST_SKIP_TAGS.has(el.tagName) || isExtensionOwnedNode(el)) continue;

      const descend = auditElementContrast(el, state, bgCache);
      // Only traverse/observe Native ShadowRoots; LWC Synthetic ShadowRoots expose
      // the exact same Light DOM children already walked via el.children below.
      if (el.shadowRoot && isNativeShadowRoot(el.shadowRoot)) {
        nativeShadowRoots.add(el.shadowRoot);
        attachShadowSheetToRoot(el.shadowRoot);
        observeContrastRoot(el.shadowRoot);
        contrastPendingRoots.add(el.shadowRoot);
      }
      if (descend && el.children && el.children.length > 0 && contrastWorkStack.length < CONTRAST_MAX_STACK) {
        for (let i = el.children.length - 1; i >= 0; i--) {
          contrastWorkStack.push(el.children[i]);
        }
      }
      count++;
      if ((count & 15) === 0) {
        const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
        if (now - start >= CONTRAST_BUDGET_MS) break;
      }
    }

    if (contrastWorkStack.length > 0 || contrastPendingRoots.size > 0) {
      scheduleContrastSlice();
    }
  }

  function queueContrastAuditRoot(root) {
    if (!contrastState || !root) return;
    contrastPendingRoots.add(root);
    scheduleContrastSlice();
  }

  // Passive re-check when clicking stateful toggle buttons/toolbars or scrolling virtualized grids
  if (!window._sfContrastClickBound) {
    window._sfContrastClickBound = true;
    document.addEventListener('click', (e) => {
      if (!contrastState || !e.target) return;
      try {
        const btn = e.target.closest && e.target.closest('.ql-toolbar button, [aria-pressed], .slds-button_stateful, .ql-active, .slds-is-selected');
        if (!btn) return;
        const container = btn.closest('.ql-toolbar') || btn;
        setTimeout(() => {
          if (!contrastState || !container.isConnected) return;
          clearContrastFixesInRoot(container);
          queueContrastAuditRoot(container);
        }, 45);
      } catch (_) {}
    }, { capture: true, passive: true });

    let scrollAuditTimer = null;
    let lastScrollTarget = null;
    document.addEventListener('scroll', (e) => {
      if (!contrastState) return;
      const t = e.target;
      // Only audit inner virtualized scroll containers (never re-queue document/body on window scroll)
      if (!t || t === document || t === document.body || t === document.documentElement) return;
      if (t.nodeType === 1 && !isExtensionOwnedNode(t)) {
        lastScrollTarget = t;
      } else {
        return;
      }
      if (scrollAuditTimer) return;
      scrollAuditTimer = setTimeout(() => {
        scrollAuditTimer = null;
        if (!contrastState || !lastScrollTarget || !lastScrollTarget.isConnected) return;
        queueContrastAuditRoot(lastScrollTarget);
      }, 180);
    }, { capture: true, passive: true });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && contrastState && (contrastWorkStack.length > 0 || contrastPendingRoots.size > 0)) {
        scheduleContrastSlice();
      }
    });

    let popupAuditTimer = null;
    const scheduleOpenPopupAudit = () => {
      if (!contrastState || popupAuditTimer) return;
      popupAuditTimer = setTimeout(() => {
        popupAuditTimer = null;
        if (!contrastState) return;
        try {
          const popups = document.querySelectorAll('[role="listbox"], .uiAutocompleteList, .slds-dropdown, .listContent');
          for (let i = 0; i < popups.length; i++) {
            const pop = popups[i];
            if (pop.offsetWidth > 0 && pop.offsetHeight > 0) {
              queueContrastAuditRoot(pop);
            }
          }
        } catch (_) {}
      }, 160);
    };
    document.addEventListener('input', scheduleOpenPopupAudit, { capture: true, passive: true });
    document.addEventListener('focusin', scheduleOpenPopupAudit, { capture: true, passive: true });
  }

  function scheduleContrastAudit(activeTheme) {
    const nextState = buildContrastState(activeTheme);
    if (!nextState) {
      clearAllContrastFixes();
      return;
    }

    const modeChanged = contrastLastMode !== '' && contrastLastMode !== nextState.mode;
    const sameModePaletteSwitch =
      contrastLastMode === nextState.mode &&
      contrastLastPaletteSig !== '' &&
      contrastLastPaletteSig !== nextState.paletteSig;

    contrastState = nextState;
    contrastLastMode = nextState.mode;
    contrastLastPaletteSig = nextState.paletteSig;

    if (modeChanged) {
      clearAllContrastFixes();
      contrastState = nextState;
      contrastLastMode = nextState.mode;
      contrastLastPaletteSig = nextState.paletteSig;
    }

    const queueAll = () => {
      if (!contrastState) return;
      observeContrastRoot(document.documentElement || document.body);
      if (document.body) contrastPendingRoots.add(document.body);
      for (const sr of nativeShadowRoots) {
        if (sr && sr.host?.isConnected !== false) {
          observeContrastRoot(sr);
          contrastPendingRoots.add(sr);
        }
      }
      const frames = collectAllIframes(document, []);
      for (let i = 0; i < frames.length; i++) {
        try {
          const fDoc = frames[i].contentDocument;
          if (fDoc && fDoc.body && fDoc.documentElement?.dataset?.sfMainWorldLoaded !== 'true') {
            observeContrastRoot(fDoc.body);
            contrastPendingRoots.add(fDoc.body);
          }
        } catch (_) {}
      }
      scheduleContrastSlice();
    };

    if (sameModePaletteSwitch) {
      // Existing var(--sfe-*) contrast fixes update in 0.01ms CSS variable time;
      // defer optional verification until well after cooldown so palette switches feel instant.
      cancelPendingContrastWork();
      contrastTimer = setTimeout(() => {
        contrastTimer = null;
        queueAll();
      }, 450);
    } else {
      queueAll();
      // Catch delayed XHR-populated Report grids / Aura widgets on initial load
      if (!contrastSweepTimer) {
        contrastSweepTimer = setTimeout(() => {
          contrastSweepTimer = null;
          queueAll();
        }, 1200);
      }
    }
  }

  function syncStylesToSameOriginIframes(seqId) {
    if (seqId && seqId !== activeAppearanceSequence) return;
    // Native C++ document.querySelectorAll('iframe') already finds iframes inside LWC Synthetic Shadow DOM!
    // Only iterate the tiny nativeShadowRoots set (~12 roots), NEVER 2,000+ synthetic shadow roots.
    const frames = collectAllIframes(document, []);
    for (const sr of nativeShadowRoots) {
      if (sr && sr.host?.isConnected !== false) {
        collectAllIframes(sr, frames);
      }
    }
    for (let i = 0; i < frames.length; i++) {
      if (seqId && seqId !== activeAppearanceSequence) return;
      try {
        syncStylesToIframe(frames[i]);
      } catch (_) {}
    }
  }

  function removeAllIframeThemeStyles(seqId) {
    if (seqId && seqId !== activeAppearanceSequence) return;
    const frames = collectAllIframes(document, []);
    for (const sr of nativeShadowRoots) {
      if (sr && sr.host?.isConnected !== false) {
        collectAllIframes(sr, frames);
      }
    }
    for (let i = 0; i < frames.length; i++) {
      if (seqId && seqId !== activeAppearanceSequence) return;
      try {
        const fDoc = frames[i].contentDocument;
        const style = fDoc && fDoc.getElementById('sf-iframe-theme-style');
        if (style) style.remove();
      } catch (_) {}
    }
  }

  /* ==========================================================================
     BUILT-IN TURBO MODE ENGINE (v1.6.0)
     Toggleable, zero-hack performance acceleration across 4 orthogonal pillars:
     1. workspaceContainment: Isolates inactive Console tabs & virtualizes off-screen Case Feeds
     2. instantUi: 0ms snappy dropdowns/modals/tabs & stops infinite 60fps stencil shimmers
     3. blockTelemetry: Short-circuits fire-and-forget AILTN/O11Y beacons & CTI [DEB] log floods
     4. idleGovernor: Freezes hidden tab iframe painting & pauses background animations/sweeps
     ========================================================================== */

  let lastAppliedTurboSig = '';
  let sfeShadowTurboSheet = null;
  let sfeShadowTurboSig = '';
  const adoptedTurboShadowRoots = new WeakSet();
  let turboWorkspaceObserver = null;
  let turboWorkspaceBindTimer = null;
  let turboWorkspaceSyncScheduled = false;
  let turboWorkspaceContainmentActive = false;
  let turboTelemetryActive = false;
  let turboTelemetryHooksInstalled = false;
  const CTI_IFRAME_SELECTOR =
    'iframe[src*="five9" i], iframe[src*="cti" i], iframe[src*="softphone" i], iframe[src*="omni" i], ' +
    'iframe[src*="genesys" i], iframe[src*="talkdesk" i], iframe[src*="ringcentral" i], iframe[src*="amazonconnect" i], ' +
    'iframe[name*="softphone" i], iframe[name*="cti" i], iframe[title*="softphone" i], iframe[title*="phone" i]';

  function generateTurboLightCSS(turboCfg, isChildFrame = false) {
    const rules = [];
    if (turboCfg.workspaceContainment && !isChildFrame) {
      rules.push(`
        /* Isolate inactive Console workspaces & tab panels from layout, style, and paint */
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
        /* Virtualize off-screen Case Feed & Activity Timeline items while preserving overhanging menus on focus */
        .cuf-feedElement:not(:focus-within),
        .slds-feed__item:not(:focus-within),
        article.slds-post:not(:focus-within),
        runtime_sales_activities-activity-timeline-item:not(:focus-within) {
          content-visibility: auto;
          contain-intrinsic-size: auto 136px;
        }
        .cuf-feedElement:focus-within,
        .slds-feed__item:focus-within,
        article.slds-post:focus-within,
        runtime_sales_activities-activity-timeline-item:focus-within {
          content-visibility: visible !important;
          contain: none !important;
        }
        /* Style recalculation boundary isolation on record detail sections & related list cards */
        records-record-layout-section,
        lst-related-list-single-container,
        force-related-list-single-container {
          contain: style;
        }
      `);
    }
    if (turboCfg.instantUi) {
      rules.push(`
        html {
          scroll-behavior: auto !important;
        }
        .slds-dropdown,
        .slds-popover,
        .slds-modal,
        .slds-modal__container,
        .slds-backdrop,
        .slds-notify,
        .slds-tabs_default__item,
        .slds-tabs_scoped__item,
        .slds-sub-tabs__item,
        li.tabItem,
        .tabHeader,
        .slds-button,
        button,
        a,
        input,
        textarea,
        select,
        .slds-combobox__input,
        .slds-accordion__content,
        .slds-section__content,
        .slds-is-open,
        .uiPanel,
        .forceHoverPanel {
          transition-duration: 0ms !important;
          transition-delay: 0ms !important;
        }
        .slds-modal,
        .slds-modal__container,
        .slds-backdrop,
        .slds-popover,
        .slds-dropdown,
        .uiPanel {
          animation-duration: 0ms !important;
          animation-delay: 0ms !important;
          backdrop-filter: none !important;
          -webkit-backdrop-filter: none !important;
        }
        /* Eliminate continuous 60fps GPU compositing from background skeleton stencils */
        .forcePlaceholder,
        .forcePlaceholder *,
        .stencil,
        .stencil *,
        .slds-stencil,
        .slds-stencil *,
        .loading-stencil,
        .loading-stencil *,
        [class*="PreviewStencil"] * {
          animation: none !important;
          transition: none !important;
        }
      `);
    }
    if (turboCfg.idleGovernor && !isChildFrame) {
      rules.push(`
        [data-sfe-turbo-inactive="true"] *,
        [role="tabpanel"][aria-hidden="true"]:not(.oneUtilityBarPanel) *,
        .slds-hide * {
          animation-play-state: paused !important;
        }
        [data-sfe-turbo-inactive="true"] iframe {
          visibility: hidden !important;
          pointer-events: none !important;
        }
      `);
    }
    return rules.join('\n');
  }

  function generateTurboShadowCSS(turboCfg) {
    const rules = [];
    if (turboCfg.instantUi) {
      rules.push(`
        .slds-dropdown,
        .slds-popover,
        .slds-modal,
        .slds-modal__container,
        .slds-backdrop,
        .slds-button,
        button,
        a,
        input,
        textarea,
        select,
        .slds-combobox__input,
        .slds-accordion__content,
        .slds-section__content {
          transition-duration: 0ms !important;
          transition-delay: 0ms !important;
        }
        .slds-dropdown,
        .slds-popover,
        .slds-modal,
        .slds-modal__container,
        .slds-backdrop {
          animation-duration: 0ms !important;
          animation-delay: 0ms !important;
          backdrop-filter: none !important;
          -webkit-backdrop-filter: none !important;
        }
        .stencil,
        .stencil *,
        .slds-stencil,
        .slds-stencil * {
          animation: none !important;
          transition: none !important;
        }
      `);
    }
    if (turboCfg.workspaceContainment) {
      rules.push(`
        [role="tabpanel"][aria-hidden="true"],
        .slds-tabs_default__content.slds-hide,
        .slds-tabs_scoped__content.slds-hide {
          contain: layout style paint !important;
        }
      `);
    }
    return rules.join('\n');
  }

  function getSharedTurboShadowSheet() {
    if (sfeShadowTurboSheet) return sfeShadowTurboSheet;
    try {
      if (typeof CSSStyleSheet === 'function' && 'replaceSync' in CSSStyleSheet.prototype) {
        sfeShadowTurboSheet = new CSSStyleSheet();
        return sfeShadowTurboSheet;
      }
    } catch (_) {}
    return null;
  }

  function attachTurboShadowSheetToRoot(shadowRoot) {
    if (!shadowRoot || shadowRoot.adoptedStyleSheets === undefined) return;
    const sheet = getSharedTurboShadowSheet();
    if (!sheet) return;
    try {
      if (!adoptedTurboShadowRoots.has(shadowRoot) || !shadowRoot.adoptedStyleSheets.includes(sheet)) {
        shadowRoot.adoptedStyleSheets = [...shadowRoot.adoptedStyleSheets, sheet];
        adoptedTurboShadowRoots.add(shadowRoot);
      }
    } catch (_) {}
  }

  function syncTurboToShadowRoot(shadowRoot, settings) {
    if (!shadowRoot || shadowRoot.adoptedStyleSheets === undefined) return;
    const s = settings || getEnhancerSettings();
    if (!s || !s.modules || s.modules.turboMode !== true) return;
    const t = normalizeTurboSettings(s.turbo);
    const sig = `${t.workspaceContainment ? 1 : 0}|${t.instantUi ? 1 : 0}`;
    const sheet = getSharedTurboShadowSheet();
    if (sheet && sfeShadowTurboSig !== sig) {
      try {
        sheet.replaceSync(generateTurboShadowCSS(t));
        sfeShadowTurboSig = sig;
      } catch (_) {}
    }
    attachTurboShadowSheetToRoot(shadowRoot);
  }

  function syncTurboToAllShadowRoots(settings) {
    const enabled = Boolean(settings && settings.modules && settings.modules.turboMode === true);
    const sheet = getSharedTurboShadowSheet();
    if (!enabled) {
      if (sheet && sfeShadowTurboSig !== '') {
        try {
          sheet.replaceSync('');
          sfeShadowTurboSig = '';
        } catch (_) {}
      }
      return;
    }
    const t = normalizeTurboSettings(settings.turbo);
    const sig = `${t.workspaceContainment ? 1 : 0}|${t.instantUi ? 1 : 0}`;
    if (sheet && sfeShadowTurboSig !== sig) {
      try {
        sheet.replaceSync(generateTurboShadowCSS(t));
        sfeShadowTurboSig = sig;
      } catch (_) {}
    }
    if (!hasScannedInitialNativeShadows && document.body) {
      hasScannedInitialNativeShadows = true;
      scanInitialNativeShadows();
    }
    for (const sr of nativeShadowRoots) {
      if (!sr || sr.host?.isConnected === false) {
        nativeShadowRoots.delete(sr);
        continue;
      }
      attachTurboShadowSheetToRoot(sr);
    }
  }

  function syncTurboStyleToIframeDoc(fDoc, settings) {
    if (!fDoc || (!fDoc.head && !fDoc.documentElement)) return;
    const enabled = Boolean(settings && settings.modules && settings.modules.turboMode === true);
    let st = fDoc.getElementById('sfe-iframe-turbo-style');
    if (!enabled) {
      if (st) {
        try { st.remove(); } catch (_) {}
      }
      return;
    }
    const t = normalizeTurboSettings(settings.turbo);
    const sig = `${t.instantUi ? 1 : 0}`;
    const css = generateTurboLightCSS(t, true);
    if (!css) {
      if (st) {
        try { st.remove(); } catch (_) {}
      }
      return;
    }
    if (!st || st.dataset.sfeTurboSig !== sig || !st.isConnected) {
      if (!st) {
        st = fDoc.createElement('style');
        st.id = 'sfe-iframe-turbo-style';
        const parent = fDoc.head || fDoc.documentElement;
        if (parent) {
          try { parent.appendChild(st); } catch (_) {}
        }
      }
      if (st) {
        st.dataset.sfeTurboSig = sig;
        st.textContent = css;
      }
    }
  }

  function syncTurboToSameOriginIframes(settings) {
    const frames = collectAllIframes(document, []);
    for (const sr of nativeShadowRoots) {
      if (sr && sr.host?.isConnected !== false) {
        collectAllIframes(sr, frames);
      }
    }
    for (let i = 0; i < frames.length; i++) {
      try {
        const fDoc = frames[i].contentDocument;
        if (fDoc && fDoc.documentElement?.dataset?.sfMainWorldLoaded !== 'true') {
          syncTurboStyleToIframeDoc(fDoc, settings);
        }
      } catch (_) {}
    }
  }

  function panelContainsProtectedCtiIframe(panel) {
    if (!panel || !panel.querySelector) return false;
    try {
      if (panel.closest && panel.closest('.oneUtilityBar, .oneUtilityBarPanel, [class*="utilityBar" i]')) {
        return true;
      }
      return Boolean(panel.querySelector(CTI_IFRAME_SELECTOR));
    } catch (_) {
      return false;
    }
  }

  function syncTurboWorkspaces() {
    if (!isTopWindow) return;
    if (!turboWorkspaceContainmentActive) {
      document.querySelectorAll('[data-sfe-turbo-inactive]').forEach((el) => {
        el.removeAttribute('data-sfe-turbo-inactive');
      });
      return;
    }
    try {
      // Group 1: .oneWorkspace panels inside Console Workspace Manager
      const wsContainers = document.querySelectorAll('.navexWorkspaceManager, .oneWorkspaceManager');
      wsContainers.forEach((mgr) => {
        const panels = Array.from(mgr.querySelectorAll(':scope > .oneWorkspace, :scope > div > .oneWorkspace'));
        if (panels.length <= 1) {
          panels.forEach((p) => p.removeAttribute('data-sfe-turbo-inactive'));
          return;
        }
        const hasExplicitActive = panels.some(
          (p) => p.classList.contains('active') || p.classList.contains('slds-is-active')
        );
        for (let i = 0; i < panels.length; i++) {
          const panel = panels[i];
          const isExplicitlyHidden =
            panel.getAttribute('aria-hidden') === 'true' ||
            panel.classList.contains('slds-hide') ||
            panel.classList.contains('hidden') ||
            (hasExplicitActive && !panel.classList.contains('active') && !panel.classList.contains('slds-is-active'));

          if (isExplicitlyHidden && !panelContainsProtectedCtiIframe(panel)) {
            if (panel.getAttribute('data-sfe-turbo-inactive') !== 'true') {
              panel.setAttribute('data-sfe-turbo-inactive', 'true');
            }
          } else if (panel.hasAttribute('data-sfe-turbo-inactive')) {
            panel.removeAttribute('data-sfe-turbo-inactive');
          }
        }
      });

      // Group 2: Console subtab / workspace section.tabContent panels
      const tabsets = document.querySelectorAll('.wsTabset, .navexWorkspace');
      tabsets.forEach((ts) => {
        const sections = Array.from(ts.querySelectorAll(':scope > section.tabContent'));
        if (sections.length <= 1) {
          sections.forEach((s) => s.removeAttribute('data-sfe-turbo-inactive'));
          return;
        }
        const hasExplicitActive = sections.some(
          (s) => s.classList.contains('active') || s.classList.contains('slds-is-active')
        );
        for (let i = 0; i < sections.length; i++) {
          const sec = sections[i];
          const isExplicitlyHidden =
            sec.getAttribute('aria-hidden') === 'true' ||
            sec.classList.contains('slds-hide') ||
            sec.classList.contains('hidden') ||
            (hasExplicitActive && !sec.classList.contains('active') && !sec.classList.contains('slds-is-active'));

          if (isExplicitlyHidden && !panelContainsProtectedCtiIframe(sec)) {
            if (sec.getAttribute('data-sfe-turbo-inactive') !== 'true') {
              sec.setAttribute('data-sfe-turbo-inactive', 'true');
            }
          } else if (sec.hasAttribute('data-sfe-turbo-inactive')) {
            sec.removeAttribute('data-sfe-turbo-inactive');
          }
        }
      });
    } catch (_) {}
  }

  function scheduleTurboWorkspaceSync() {
    if (!isTopWindow || !turboWorkspaceContainmentActive || turboWorkspaceSyncScheduled) return;
    turboWorkspaceSyncScheduled = true;
    requestAnimationFrame(() => {
      turboWorkspaceSyncScheduled = false;
      syncTurboWorkspaces();
    });
  }

  const turboObservedContainers = new WeakSet();

  function attachTurboObserverToWorkspaceContainers() {
    if (!isTopWindow || !turboWorkspaceContainmentActive) return false;
    if (!turboWorkspaceObserver && typeof MutationObserver === 'function') {
      turboWorkspaceObserver = new MutationObserver((mutations) => {
        if (!turboWorkspaceContainmentActive) return;
        for (let i = 0; i < mutations.length; i++) {
          const m = mutations[i];
          if (m.type === 'childList' && m.addedNodes && m.addedNodes.length > 0) {
            attachTurboObserverToWorkspaceContainers();
          }
        }
        scheduleTurboWorkspaceSync();
      });
    }
    if (!turboWorkspaceObserver) return false;

    const containers = document.querySelectorAll(
      '.navexWorkspaceManager, .oneWorkspaceManager, .wsTabset, .navexWorkspace, .oneWorkspace, section.tabContent'
    );
    if (!containers.length) return false;

    containers.forEach((el) => {
      if (turboObservedContainers.has(el)) return;
      try {
        turboObservedContainers.add(el);
        const isHostMgr =
          el.classList.contains('navexWorkspaceManager') ||
          el.classList.contains('oneWorkspaceManager') ||
          el.classList.contains('wsTabset') ||
          el.classList.contains('navexWorkspace');
        turboWorkspaceObserver.observe(el, {
          attributes: true,
          attributeFilter: ['class', 'aria-hidden'],
          childList: isHostMgr,
          subtree: false
        });
      } catch (_) {}
    });
    return true;
  }

  function startTurboWorkspaceContainment() {
    if (!isTopWindow) return;
    turboWorkspaceContainmentActive = true;
    const bound = attachTurboObserverToWorkspaceContainers();
    syncTurboWorkspaces();
    if (!bound && !turboWorkspaceBindTimer) {
      let attempts = 0;
      turboWorkspaceBindTimer = setInterval(() => {
        attempts++;
        if (!turboWorkspaceContainmentActive || attachTurboObserverToWorkspaceContainers() || attempts >= 15) {
          clearInterval(turboWorkspaceBindTimer);
          turboWorkspaceBindTimer = null;
          if (turboWorkspaceContainmentActive) syncTurboWorkspaces();
        }
      }, 800);
    }
    if (!window._sfeTurboTabClickBound) {
      window._sfeTurboTabClickBound = true;
      document.addEventListener(
        'click',
        (e) => {
          if (!turboWorkspaceContainmentActive || !e.target || !e.target.closest) return;
          if (e.target.closest('li.tabItem, .slds-sub-tabs__item, [role="tab"], .navexConsoleTabContainer')) {
            scheduleTurboWorkspaceSync();
            setTimeout( () => {
              attachTurboObserverToWorkspaceContainers();
              scheduleTurboWorkspaceSync();
            }, 90);
          }
        },
        { capture: true, passive: true }
      );
    }
  }

  function stopTurboWorkspaceContainment() {
    turboWorkspaceContainmentActive = false;
    if (turboWorkspaceBindTimer) {
      clearInterval(turboWorkspaceBindTimer);
      turboWorkspaceBindTimer = null;
    }
    if (turboWorkspaceObserver) {
      try { turboWorkspaceObserver.disconnect(); } catch (_) {}
      turboWorkspaceObserver = null;
    }
    try {
      document.querySelectorAll('[data-sfe-turbo-inactive]').forEach((el) => {
        el.removeAttribute('data-sfe-turbo-inactive');
      });
    } catch (_) {}
  }

  function isStandaloneTelemetryEndpoint(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return false;
    const lower = rawUrl.toLowerCase();
    return (
      lower.includes('/_spe/') ||
      lower.includes('/o11y/') ||
      lower.includes('/qa/instrumentation') ||
      lower.includes('/support/console/instrumentation') ||
      lower.includes('/visualforce/instrumentation') ||
      lower.includes('browser-intake-datadoghq.com') ||
      /\/services\/data\/v[0-9.]+\/instrumentation\b/.test(lower)
    );
  }

  function isFireAndForgetTelemetryBeacon(rawUrl, payload) {
    if (isStandaloneTelemetryEndpoint(rawUrl)) return true;
    if (!rawUrl || typeof rawUrl !== 'string') return false;
    const lower = rawUrl.toLowerCase();
    if (
      lower.includes('ui-instrumentation-components-beacon.instrumentationbeacon.senddata') ||
      lower.includes('aura.tag=ailtn') ||
      lower.includes('o11y')
    ) {
      return true;
    }
    if (lower.includes('/aura') && typeof payload === 'string') {
      return (
        payload.includes('InstrumentationBeacon') &&
        !payload.includes('RecordUiController') &&
        !payload.includes('ListUiController') &&
        !payload.includes('ApexActionController')
      );
    }
    return false;
  }

  function isNoisyTelemetryConsoleLog(args) {
    if (!args || args.length === 0) return false;
    const first = args[0];
    if (typeof first === 'string') {
      if (first === 'O11Y Error' || first.startsWith('ComponentProfiler:')) return true;
      // Five9 / CTI softphone high-frequency [DEB] JSON debug dumps
      if (first.length < 96 && first.includes(' [DEB]')) return true;
      return false;
    }
    if (first && typeof first === 'object' && !Array.isArray(first)) {
      try {
        for (const k in first) {
          if (Object.prototype.hasOwnProperty.call(first, k)) {
            return k.startsWith('InstrumentationResult :') || k.includes('O11yInstrumentationResult');
          }
        }
      } catch (_) {}
    }
    return false;
  }

  function installTurboTelemetryHooks() {
    if (turboTelemetryHooksInstalled) return;
    turboTelemetryHooksInstalled = true;

    // 1. navigator.sendBeacon (100% fire-and-forget telemetry)
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        const origBeacon = navigator.sendBeacon.bind(navigator);
        navigator.sendBeacon = function (url, data) {
          if (turboTelemetryActive && isFireAndForgetTelemetryBeacon(String(url || ''), data)) {
            return true;
          }
          return origBeacon(url, data);
        };
      }
    } catch (_) {}

    // 2. Standalone non-Aura telemetry fetch endpoints (never alters stateful /aura?r= AuraClientService queues)
    try {
      const prevFetch = window.fetch;
      if (typeof prevFetch === 'function') {
        window.fetch = function (input, init) {
          if (turboTelemetryActive) {
            const urlStr = typeof input === 'string' ? input : (input && input.url ? String(input.url) : '');
            if (isStandaloneTelemetryEndpoint(urlStr)) {
              return Promise.resolve(
                new Response('{}', {
                  status: 200,
                  headers: { 'Content-Type': 'application/json' }
                })
              );
            }
          }
          return prevFetch.apply(this, arguments);
        };
      }
    } catch (_) {}

    // 3. Standalone non-Aura telemetry XHR endpoints
    try {
      const origOpen = XMLHttpRequest.prototype.open;
      const origSend = XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.open = function (method, url) {
        this._sfeStandaloneTelemetry = Boolean(turboTelemetryActive && isStandaloneTelemetryEndpoint(String(url || '')));
        return origOpen.apply(this, arguments);
      };
      XMLHttpRequest.prototype.send = function () {
        if (turboTelemetryActive && this._sfeStandaloneTelemetry) {
          const xhr = this;
          setTimeout(() => {
            try {
              Object.defineProperty(xhr, 'readyState', { value: 4, configurable: true });
              Object.defineProperty(xhr, 'status', { value: 200, configurable: true });
              Object.defineProperty(xhr, 'responseText', { value: '{}', configurable: true });
              Object.defineProperty(xhr, 'response', { value: '{}', configurable: true });
              xhr.dispatchEvent(new Event('readystatechange'));
              xhr.dispatchEvent(new Event('load'));
              xhr.dispatchEvent(new Event('loadend'));
            } catch (_) {}
          }, 0);
          return;
        }
        return origSend.apply(this, arguments);
      };
    } catch (_) {}

    // 4. Console Flood Guard for multi-kilobyte background O11Y / CTI [DEB] JSON dumps
    try {
      for (const method of ['debug', 'log', 'info']) {
        const origFn = console[method];
        if (typeof origFn === 'function') {
          console[method] = function () {
            if (turboTelemetryActive && isNoisyTelemetryConsoleLog(arguments)) {
              return;
            }
            return origFn.apply(this, arguments);
          };
        }
      }
    } catch (_) {}
  }

  function applyTurboSettings(rawSettings) {
    const s = rawSettings || getEnhancerSettings();
    const preloadTurbo = document.getElementById('sf-preload-turbo-style');
    const enabled = Boolean(s && s.modules && s.modules.turboMode === true);
    const t = normalizeTurboSettings(s && s.turbo);
    const sig = enabled
      ? `on|${t.workspaceContainment ? 1 : 0}|${t.instantUi ? 1 : 0}|${t.blockTelemetry ? 1 : 0}|${t.idleGovernor ? 1 : 0}`
      : 'off';

    if (document.documentElement && document.documentElement.dataset) {
      if (enabled) {
        document.documentElement.dataset.sfeTurbo = 'true';
      } else {
        delete document.documentElement.dataset.sfeTurbo;
      }
    }

    if (sig !== lastAppliedTurboSig) {
      lastAppliedTurboSig = sig;
      if (enabled) {
        const css = generateTurboLightCSS(t, !isTopWindow);
        if (css) {
          const st = ensureHeadStyleElement('sfe-turbo-style');
          st.textContent = css;
        } else {
          const st = document.getElementById('sfe-turbo-style');
          if (st) st.remove();
        }
      } else {
        const st = document.getElementById('sfe-turbo-style');
        if (st) st.remove();
      }
      if (preloadTurbo) preloadTurbo.remove();

      syncTurboToAllShadowRoots(s);
      if (isTopWindow) {
        syncTurboToSameOriginIframes(s);
      }
    } else if (preloadTurbo) {
      preloadTurbo.remove();
    }

    // Sub-pillar: Active Console Workspace Containment & Idle Governor
    if (isTopWindow) {
      if (enabled && (t.workspaceContainment || t.idleGovernor)) {
        startTurboWorkspaceContainment();
      } else if (turboWorkspaceContainmentActive) {
        stopTurboWorkspaceContainment();
      }
    }

    // Sub-pillar: Telemetry & Debug Log Flood Short-Circuit
    if (enabled && t.blockTelemetry) {
      installTurboTelemetryHooks();
      turboTelemetryActive = true;
    } else {
      turboTelemetryActive = false;
    }
  }

  function syncQuickViewsStyleToRoot(root) {
    if (!root) return;
    const engine = window.SFEThemes || SFEThemes;
    const settings = getEnhancerSettings();
    const activeTheme = engine ? engine.resolveActiveTheme(settings) : null;
    const accent = activeTheme ? activeTheme.accent : '#0176d3';
    const isFull = Boolean(activeTheme && activeTheme.isFullPalette);
    const qvBg = isFull ? activeTheme.surface : '#ffffff';
    const qvBorder = isFull ? activeTheme.border : '#dddbda';
    const qvText = isFull ? activeTheme.text : '#181818';
    const qvMuted = isFull ? activeTheme.textMuted : '#706e6b';
    const qvHover = isFull ? activeTheme.hoverBg : (activeTheme ? activeTheme.accentTint : '#f3f3f3');

    const qvSig = `${activeTheme ? activeTheme.id : 'native'}|${qvBg}|${accent}|${qvText}`;
    let style = root.querySelector ? root.querySelector('#sf-quick-views-shadow-style') : null;
    if (style && style.dataset.sfQvSig === qvSig && style.isConnected) {
      return;
    }
    if (!style) {
      style = document.createElement('style');
      style.id = 'sf-quick-views-shadow-style';
      try {
        root.appendChild(style);
      } catch (_) {}
    }
    if (style) {
      style.dataset.sfQvSig = qvSig;
    }

    style.textContent = `
      .sf-quick-views-wrapper,
      .sf-quick-views-wrapper:hover,
      .sf-quick-views-wrapper:focus,
      .sf-quick-views-wrapper:focus-within {
        display: block !important;
        border-bottom: 1px solid ${qvBorder} !important;
        margin-bottom: 4px !important;
        padding-bottom: 4px !important;
        background: ${qvBg} !important;
        background-color: ${qvBg} !important;
        list-style: none !important;
        font-family: inherit !important;
      }
      .sf-quick-header-row,
      .sf-quick-header-row:hover {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        padding: 8px 12px 4px 12px !important;
        user-select: none !important;
        font-family: inherit !important;
        background: ${qvBg} !important;
        background-color: ${qvBg} !important;
      }
      .sf-quick-header-title {
        font-size: 11px !important;
        font-weight: 700 !important;
        color: ${qvMuted} !important;
        letter-spacing: 0.0625rem !important;
        text-transform: uppercase !important;
        display: flex !important;
        align-items: center !important;
        gap: 6px !important;
        font-family: inherit !important;
        line-height: 1.25 !important;
      }
      .sf-quick-count {
        font-size: 11px !important;
        font-weight: 600 !important;
        color: ${qvMuted} !important;
        font-family: inherit !important;
      }
      .sf-quick-list,
      .sf-quick-list:hover {
        list-style: none !important;
        margin: 0 !important;
        padding: 0 !important;
        font-family: inherit !important;
        background: ${qvBg} !important;
        background-color: ${qvBg} !important;
      }
      .sf-quick-item {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        padding: 6px 12px !important;
        margin: 0 !important;
        cursor: pointer !important;
        border-radius: 0 !important;
        transition: background 0.1s ease !important;
        font-family: inherit !important;
        background: ${qvBg} !important;
        background-color: ${qvBg} !important;
      }
      .sf-quick-item:hover,
      .sf-quick-item.slds-is-selected {
        background: ${qvHover} !important;
        background-color: ${qvHover} !important;
      }
      .sf-quick-item.slds-is-selected .sf-quick-item-label {
        font-weight: 700 !important;
        color: ${qvText} !important;
      }
      .sf-quick-item-icon {
        margin-right: 8px !important;
        flex: 0 0 auto !important;
        display: flex !important;
        align-items: center !important;
      }
      .sf-quick-item-label {
        font-size: 13px !important;
        font-weight: 400 !important;
        color: ${qvText} !important;
        overflow: hidden !important;
        text-overflow: ellipsis !important;
        white-space: nowrap !important;
        flex: 1 1 auto !important;
        margin-right: 8px !important;
        font-family: inherit !important;
        line-height: 1.5 !important;
      }
      .sf-quick-item-controls {
        display: none !important;
        align-items: center !important;
        gap: 2px !important;
        flex: 0 0 auto !important;
      }
      .sf-quick-item:hover .sf-quick-item-controls {
        display: flex !important;
      }
      .sf-quick-control-btn {
        background: transparent !important;
        border: none !important;
        border-radius: 3px !important;
        cursor: pointer !important;
        font-size: 10px !important;
        padding: 2px 4px !important;
        color: ${qvMuted} !important;
        line-height: 1 !important;
        font-family: inherit !important;
      }
      .sf-quick-control-btn:hover {
        background: rgba(0, 0, 0, 0.08) !important;
        color: ${accent} !important;
      }
      .sf-quick-remove-btn:hover {
        color: #ba0517 !important;
        background: #fedfe0 !important;
      }
      .sf-native-bookmark-btn {
        position: absolute !important;
        right: 6px !important;
        top: 50% !important;
        transform: translateY(-50%) !important;
        z-index: 9999 !important;
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        width: 24px !important;
        height: 24px !important;
        background: transparent !important;
        border: none !important;
        border-radius: 4px !important;
        cursor: pointer !important;
        box-shadow: none !important;
        padding: 0 !important;
        margin: 0 !important;
        opacity: 0.75 !important;
        visibility: visible !important;
        pointer-events: auto !important;
        transition: background 0.12s ease !important;
      }
      .sf-native-bookmark-btn:hover {
        background: rgba(0, 0, 0, 0.08) !important;
        opacity: 1 !important;
      }
      .sf-native-bookmark-btn svg path {
        stroke: ${qvMuted} !important;
      }
      .sf-native-bookmark-btn:hover svg path {
        stroke: ${accent} !important;
      }
      .sf-native-bookmark-btn.is-bookmarked {
        opacity: 1 !important;
        background: transparent !important;
      }
      .sf-native-bookmark-btn.is-bookmarked svg path {
        stroke: ${accent} !important;
      }
      .sf-native-bookmark-btn.is-bookmarked:hover {
        background: ${hexToRgba(accent, 0.12)} !important;
      }
      .sf-native-bookmark-btn svg,
      .sf-quick-item-icon svg {
        pointer-events: none !important;
      }
    `;
  }

  function setupSearchHoverHandler() {
    // Pure CSS :hover manages hover states natively and reverts cleanly on unhover.
  }

  function interceptAndReplaceMascot() {
    const settings = getEnhancerSettings();
    const customImgUrl = getEffectiveLoadingUrl(settings);
    if (!customImgUrl || !document.body) return;

    const anim = (settings.loadingImage && settings.loadingImage.rotate) ? 'sf-custom-spin 1.2s linear infinite' : 'none';

    try {
      const candidates = document.body.querySelectorAll(
        'img[src*="astro" i], img[src*="codey" i], img[src*="einstein" i], img[src*="cloudy" i], img[src*="appy" i], img[src*="mascot" i], #auraLoadingBox, .auraLoadingBox, .loadingBox, .oneLoading'
      );
      for (let i = 0; i < candidates.length; i++) {
        const el = candidates[i];
        if (el.tagName === 'IMG') {
          if (el.src !== customImgUrl) {
            el.dataset.origSrc = el.dataset.origSrc || el.src;
            el.src = customImgUrl;
            el.srcset = '';
            el.style.backgroundImage = 'none';
            el.style.animation = anim;
            el.style.objectFit = 'contain';
          }
        } else {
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
    } catch (_) {}
  }

  function getBookmarkSVG(isBookmarked) {
    const settings = getEnhancerSettings();
    const accent = getEffectiveAccent(settings);
    if (isBookmarked) {
      return `<svg viewBox="0 0 24 24" width="13" height="13" fill="${accent}" stroke="${accent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block;"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`;
    }
    return `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="#706e6b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block;"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`;
  }

  function getCheckmarkSVG() {
    const settings = getEnhancerSettings();
    const accent = getEffectiveAccent(settings);
    return `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="${accent}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="display:block;"><polyline points="20 6 9 17 4 12"/></svg>`;
  }

    function getCurrentObjectName() {
      const oMatch = window.location.pathname.match(/\/lightning\/o\/([a-zA-Z0-9_]+)\/(?:list|home)/);
      if (oMatch && oMatch[1]) return oMatch[1];

      const rMatch = window.location.pathname.match(/\/lightning\/r\/([a-zA-Z0-9_]+)\//);
      if (rMatch && rMatch[1] && rMatch[1] !== 'Report' && rMatch[1] !== 'Dashboard') {
        return rMatch[1];
      }

      const objHome = document.querySelector('lst-object-home, force-object-home');
      if (objHome && objHome.objectApiName && typeof objHome.objectApiName === 'string') {
        return objHome.objectApiName;
      }

      const entityEl = document.querySelector(
        '.slds-breadcrumb .entityName, .entityName, [data-aura-class="forceEntityIcon"]'
      );
      if (entityEl && entityEl.textContent) {
        const text = entityEl.textContent.trim();
        if (text) return text;
      }

      return null;
    }

    function getQuickViews(objectName) {
      if (!objectName) return [];
      try {
        const oldKey = `sf_pinned_views_${objectName}`;
        const newKey = `sf_quick_views_${objectName}`;
        const existingNew = localStorage.getItem(newKey);

        if (!existingNew) {
          const old = localStorage.getItem(oldKey);
          if (old) {
            localStorage.setItem(newKey, old);
            localStorage.removeItem(oldKey);
            return JSON.parse(old);
          }
        }

        if (existingNew) {
          const parsed = JSON.parse(existingNew);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch (_) {}
      return [];
    }

    function saveQuickViews(objectName, views) {
      try {
        localStorage.setItem(`sf_quick_views_${objectName}`, JSON.stringify(views));
      } catch (_) {}
    }

    function toggleBookmarkView(viewData) {
      const objectName = viewData.objectName || getCurrentObjectName();
      if (!objectName) return;
      let views = getQuickViews(objectName);
      const existingIdx = views.findIndex(
        (v) => v.name === viewData.name || (viewData.id && v.id === viewData.id)
      );

      if (existingIdx >= 0) {
        views.splice(existingIdx, 1);
        saveQuickViews(objectName, views);
        showToast(`Removed '${viewData.name}' from Quick Views`);
      } else {
        views.push({
          id: viewData.id || viewData.name,
          name: viewData.name,
          url: viewData.url
        });
        saveQuickViews(objectName, views);
        showToast(`Saved '${viewData.name}' to Quick Views`);
      }

      refreshQuickViewsUI();
    }

    function removeQuickView(viewName, objectName) {
      let views = getQuickViews(objectName);
      views = views.filter((v) => v.name !== viewName);
      saveQuickViews(objectName, views);
      showToast(`Removed '${viewName}' from Quick Views`);
      refreshQuickViewsUI();
    }

    function moveQuickViewUp(index, objectName) {
      const views = getQuickViews(objectName);
      if (index > 0 && index < views.length) {
        const temp = views[index];
        views[index] = views[index - 1];
        views[index - 1] = temp;
        saveQuickViews(objectName, views);
        refreshQuickViewsUI();
      }
    }

    function moveQuickViewDown(index, objectName) {
      const views = getQuickViews(objectName);
      if (index >= 0 && index < views.length - 1) {
        const temp = views[index];
        views[index] = views[index + 1];
        views[index + 1] = temp;
        saveQuickViews(objectName, views);
        refreshQuickViewsUI();
      }
    }

    function sortQuickViewsAlphabetically(objectName) {
      const views = getQuickViews(objectName);
      views.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
      saveQuickViews(objectName, views);
      refreshQuickViewsUI();
      showToast('Sorted Quick Views A-Z');
    }

    function closeDropdown() {
      setTimeout(() => {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      }, 40);
    }

    /**
     * Dispatch full native pointer and mouse sequence to trigger Salesforce LWC/Aura option selection
     */
    function simulateNativeSelection(targetEl) {
      if (!targetEl) return;
      try {
        if (typeof targetEl.focus === 'function') {
          targetEl.focus();
        }
      } catch (_) {}

      const rect = targetEl.getBoundingClientRect();
      const clientX = rect.left + rect.width / 2;
      const clientY = rect.top + rect.height / 2;
      const eventInit = {
        bubbles: true,
        cancelable: true,
        composed: true,
        view: window,
        clientX,
        clientY,
        button: 0,
        buttons: 1
      };

      try {
        targetEl.dispatchEvent(new PointerEvent('pointerdown', eventInit));
        targetEl.dispatchEvent(new MouseEvent('mousedown', eventInit));
        targetEl.dispatchEvent(new PointerEvent('pointerup', { ...eventInit, buttons: 0 }));
        targetEl.dispatchEvent(new MouseEvent('mouseup', { ...eventInit, buttons: 0 }));
        targetEl.dispatchEvent(new MouseEvent('click', { ...eventInit, buttons: 0 }));
        if (typeof targetEl.click === 'function') {
          targetEl.click();
        }
      } catch (_) {}
    }

    /**
     * Extract the authentic 15/18-character Salesforce List View ID (00B...) or developer name
     */
    function extractListViewId(container) {
      if (!container) return null;

      // 1. Direct attribute check walking up ancestors
      let curr = container;
      while (curr && curr !== document.body && curr !== document.documentElement) {
        if (curr.getAttribute) {
          const dv = curr.getAttribute('data-value');
          if (dv && (dv.startsWith('00B') || dv === 'Recent' || /^[a-zA-Z0-9_]{3,40}$/.test(dv))) {
            if (!dv.includes(' ')) return dv;
          }
          for (const attr of ['data-id', 'data-filterid', 'data-key', 'data-recordid', 'data-record-id']) {
            const val = curr.getAttribute(attr);
            if (val) {
              const m = val.match(/00B[a-zA-Z0-9]{12,15}/);
              if (m) return m[0];
            }
          }
          const href = curr.getAttribute('href');
          if (href) {
            const m = href.match(/filterName=([^&#]+)/);
            if (m && m[1]) {
              const decoded = decodeURIComponent(m[1]);
              if (!decoded.includes(' ')) return decoded;
            }
            const m00B = href.match(/00B[a-zA-Z0-9]{12,15}/);
            if (m00B) return m00B[0];
          }
        }
        if (curr.classList && (curr.classList.contains('slds-dropdown') || curr.classList.contains('slds-popover'))) {
          break;
        }
        curr = curr.parentElement;
      }

      // 2. Check Shadow DOM host element if applicable
      try {
        const host = container.getRootNode?.()?.host;
        if (host && host.getAttribute) {
          const dv = host.getAttribute('data-value');
          if (dv && (dv.startsWith('00B') || dv === 'Recent' || /^[a-zA-Z0-9_]{3,40}$/.test(dv))) {
            if (!dv.includes(' ')) return dv;
          }
        }
      } catch (_) {}

      // 3. Scan descendants
      try {
        const allDescendants = [container, ...(container.querySelectorAll ? container.querySelectorAll('*') : [])];
        for (const el of allDescendants) {
          if (el.getAttribute) {
            const dv = el.getAttribute('data-value');
            if (dv && (dv.startsWith('00B') || dv === 'Recent' || /^[a-zA-Z0-9_]{3,40}$/.test(dv))) {
              if (!dv.includes(' ')) return dv;
            }
            for (const attr of ['data-id', 'data-filterid', 'data-key', 'data-recordid', 'data-record-id', 'id', 'href']) {
              const val = el.getAttribute(attr);
              if (val) {
                const m = val.match(/00B[a-zA-Z0-9]{12,15}/);
                if (m) return m[0];
              }
            }
          }
        }
      } catch (_) {}

      // 4. Check Aura component state if available
      if (window.$A && typeof window.$A.getComponent === 'function') {
        let auraEl = container;
        while (auraEl && auraEl !== document.body) {
          try {
            const cmp = window.$A.getComponent(auraEl);
            if (cmp && cmp.isValid && cmp.isValid()) {
              const item = cmp.get('v.item') || cmp.get('v.listView') || cmp.get('v.value') || cmp.get('v.filterId') || cmp.get('v.id');
              if (typeof item === 'string') {
                const m = item.match(/00B[a-zA-Z0-9]{12,15}/);
                if (m) return m[0];
                if (item === 'Recent' || /^[a-zA-Z0-9_]{3,40}$/.test(item)) return item;
              } else if (item && typeof item === 'object') {
                const id = item.id || item.value || item.developerName || item.filterId;
                if (id && typeof id === 'string') {
                  const m = id.match(/00B[a-zA-Z0-9]{12,15}/);
                  if (m) return m[0];
                  if (id === 'Recent' || /^[a-zA-Z0-9_]{3,40}$/.test(id)) return id;
                }
              }
            }
          } catch (_) {}
          if (auraEl.classList && (auraEl.classList.contains('slds-dropdown') || auraEl.classList.contains('slds-popover'))) {
            break;
          }
          auraEl = auraEl.parentElement;
        }
      }

      return null;
    }

    function onQuickViewItemClick(view, event, objectName, popover) {
      const isCmdOrCtrl = event.metaKey || event.ctrlKey;
      const isAlt = event.altKey;

      const doClose = () => {
        closeDropdown();
      };

      // 1. Locate the native option in the dropdown and all active shadow roots
      const findNativeOption = () => {
        const rootsToSearch = new Set();
        if (popover) {
          rootsToSearch.add(popover);
          const pRoot = popover.getRootNode ? popover.getRootNode() : null;
          if (pRoot) rootsToSearch.add(pRoot);
          const host = pRoot?.host;
          if (host?.shadowRoot) rootsToSearch.add(host.shadowRoot);
        }
        if (typeof trackedShadowRoots !== 'undefined') {
          for (const sr of trackedShadowRoots) {
            if (sr && sr.isConnected !== false) {
              const hTag = (sr.host?.tagName || '').toLowerCase();
              if (hTag.includes('combobox') || hTag.includes('picker') || hTag.includes('list')) {
                rootsToSearch.add(sr);
              }
            }
          }
        }
        rootsToSearch.add(document);

        const cleanStr = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '').trim();
        const targetClean = cleanStr(view.name);

        for (const root of rootsToSearch) {
          try {
            const candidates = root.querySelectorAll(
              'lightning-base-combobox-item, [role="option"], li.slds-listbox__item, div.slds-listbox__option, li.uiMenuItem'
            );
            for (let i = 0; i < candidates.length; i++) {
              const el = candidates[i];
              if (el.closest && el.closest('.sf-quick-views-wrapper')) continue;

              // 1. Match by authentic Salesforce 00B ID or DeveloperName
              if (view.id) {
                const dataVal = el.getAttribute('data-value');
                if (dataVal && dataVal === view.id) return el;

                const dataItemId = el.getAttribute('data-item-id');
                if (dataItemId && dataItemId === view.id) return el;

                if (view.id.startsWith('00B')) {
                  const rowId = extractListViewId(el);
                  if (rowId === view.id) return el;
                }
              }

              // 2. Match by exact or clean label
              const rawTxt = (el.innerText || el.textContent || '').trim();
              if (rawTxt) {
                const line1 = rawTxt.split('\n')[0].replace(/[✕▲▼].*$/, '').trim();
                if (line1 === view.name || line1.toLowerCase() === view.name.toLowerCase()) {
                  return el;
                }
                if (targetClean && cleanStr(line1) === targetClean) {
                  return el;
                }
              }
            }
          } catch (_) {}
        }
        return null;
      };

      let nativeOption = findNativeOption();

      // If we found the native option, update view with real ID if it was missing
      if (nativeOption && (!view.id || !view.id.startsWith('00B'))) {
        const realId = extractListViewId(nativeOption);
        if (realId && realId.startsWith('00B')) {
          view.id = realId;
          view.url = `/lightning/o/${objectName}/list?filterName=${encodeURIComponent(realId)}`;
          const currentViews = getQuickViews(objectName);
          const idx = currentViews.findIndex((v) => v.name === view.name);
          if (idx >= 0) {
            currentViews[idx].id = realId;
            currentViews[idx].url = view.url;
            saveQuickViews(objectName, currentViews);
          }
        }
      }

      // Modifier Clicks (Console: Cmd/Ctrl = new workspace tab, Alt = subtab; Standard Nav: Cmd/Ctrl = new browser tab)
      if (isCmdOrCtrl || isAlt) {
        const inConsole = isConsoleAppActive();
        if (inConsole || (isCmdOrCtrl && !isAlt)) {
          event.preventDefault();
          event.stopPropagation();
          doClose();

          // Ensure we only navigate to valid IDs or safe URLs
          let targetUrl = view.url;
          if (!targetUrl || targetUrl.includes('%20') || (view.id && view.id.includes(' '))) {
            if (view.id && (view.id.startsWith('00B') || /^[a-zA-Z0-9_]{3,40}$/.test(view.id))) {
              targetUrl = `/lightning/o/${objectName}/list?filterName=${encodeURIComponent(view.id)}`;
            } else {
              showToast(`Could not determine list view ID for '${view.name}'`);
              return;
            }
          }

          if (!inConsole) {
            window.open(targetUrl, '_blank', 'noopener');
          } else if (isCmdOrCtrl && !isAlt) {
            openTargetAsPrimaryTab({ url: targetUrl }, { focus: !event.shiftKey });
          } else if (isAlt && !isCmdOrCtrl) {
            openTargetAsSubtab({ url: targetUrl }, { openInBackground: event.shiftKey });
          }
          return;
        }
      }

      // Immediately reflect selection in Quick Views UI
      const quickScope = popover?.getRootNode ? popover.getRootNode() : document;
      const allQuickItems = quickScope.querySelectorAll ? quickScope.querySelectorAll('.sf-quick-item') : [];
      for (let i = 0; i < allQuickItems.length; i++) {
        const it = allQuickItems[i];
        const isMatch = it.dataset.viewName === view.name;
        if (isMatch) {
          it.classList.add('slds-is-selected');
          it.setAttribute('aria-selected', 'true');
          const ic = it.querySelector('.sf-quick-item-icon');
          if (ic) ic.innerHTML = getCheckmarkSVG();
        } else {
          it.classList.remove('slds-is-selected');
          it.setAttribute('aria-selected', 'false');
          const ic = it.querySelector('.sf-quick-item-icon');
          if (ic) ic.innerHTML = `<span style="display:inline-block; width:14px; height:14px;"></span>`;
        }
      }

      // Normal click: 1. Trigger native selection directly in the open dropdown
      if (nativeOption) {
        event.preventDefault();
        event.stopPropagation();

        const clickTarget = nativeOption.matches('[role="option"], lightning-base-combobox-item')
          ? nativeOption
          : nativeOption.querySelector('[role="option"], lightning-base-combobox-item, a, button') || nativeOption;

        simulateNativeSelection(clickTarget);
        setTimeout(doClose, 250);
        return;
      }

      // Normal click: 2. If not visible in rendered items, search the dropdown's combobox input
      let searchInput = null;
      const searchRoots = [
        popover?.getRootNode?.(),
        popover?.getRootNode?.()?.host?.shadowRoot,
        popover,
        document
      ].filter(Boolean);

      for (const sr of searchRoots) {
        try {
          searchInput = sr.querySelector(
            'input.slds-combobox__input, input[placeholder*="Search lists" i], input[placeholder*="Search this list" i], input[type="search"].slds-input, input.slds-input'
          );
          if (searchInput) break;
        } catch (_) {}
      }

      if (searchInput) {
        event.preventDefault();
        event.stopPropagation();

        searchInput.focus();
        try {
          const valueSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
          if (valueSetter) {
            valueSetter.call(searchInput, view.name);
          } else {
            searchInput.value = view.name;
          }
        } catch (_) {
          searchInput.value = view.name;
        }
        searchInput.dispatchEvent(new Event('input', { bubbles: true, cancelable: true, composed: true }));
        searchInput.dispatchEvent(new Event('change', { bubbles: true, cancelable: true, composed: true }));
        searchInput.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, cancelable: true, composed: true, key: 'Enter' }));

        setTimeout(() => {
          const searchedOption = findNativeOption();
          if (searchedOption) {
            const clickTarget = searchedOption.matches('[role="option"], lightning-base-combobox-item')
              ? searchedOption
              : searchedOption.querySelector('[role="option"], lightning-base-combobox-item, a, button') || searchedOption;
            simulateNativeSelection(clickTarget);
            setTimeout(doClose, 250);
          } else {
            fallbackUrlNavigate();
          }
        }, 180);
        return;
      }

      fallbackUrlNavigate();

      function fallbackUrlNavigate() {
        doClose();

        let filterId = view.id;
        if (!filterId || filterId.includes(' ') || filterId === view.name) {
          showToast(`Please select '${view.name}' from the list below once to refresh its link`);
          return;
        }

        const is00B = typeof filterId === 'string' && /^00B[a-zA-Z0-9]{12,15}$/.test(filterId);

        if (window.$A && window.$A.get) {
          const listEvt = window.$A.get('e.force:navigateToList');
          if (listEvt) {
            listEvt.setParams({
              listViewId: is00B ? filterId : null,
              listViewName: !is00B ? filterId : null,
              scope: objectName
            });
            listEvt.fire();
            return;
          }
          const targetUrl = `/lightning/o/${objectName}/list?filterName=${encodeURIComponent(filterId)}`;
          const urlEvt = window.$A.get('e.force:navigateToURL');
          if (urlEvt) {
            urlEvt.setParams({ url: targetUrl });
            urlEvt.fire();
            return;
          }
        }

        const targetUrl = `/lightning/o/${objectName}/list?filterName=${encodeURIComponent(filterId)}`;
        window.location.assign(targetUrl);
      }
    }

    function findRecentListViewsHeader(root = null) {
      const isHeaderTxt = (txt) => {
        if (!txt) return false;
        const lower = txt.replace(/\s+/g, ' ').trim().toLowerCase();
        return (
          lower === 'recent list views' ||
          lower === 'pinned list view' ||
          lower === 'pinned list views' ||
          lower === 'list views' ||
          lower === 'other list views' ||
          lower.includes('recent list views') ||
          lower.includes('pinned list view')
        );
      };

      const rootsToSearch = [];
      if (root) {
        rootsToSearch.push(root);
      } else {
        rootsToSearch.push(document);
        if (typeof trackedShadowRoots !== 'undefined') {
          for (const sr of trackedShadowRoots) {
            if (sr && sr.isConnected !== false) rootsToSearch.push(sr);
          }
        }
      }

      for (let rIdx = 0; rIdx < rootsToSearch.length; rIdx++) {
        const r = rootsToSearch[rIdx];
        try {
          const candidateHeaders = r.querySelectorAll(
            '.slds-listbox__option-header, .slds-dropdown__header, [role="presentation"], [data-value*="header"], h2, h3, span, div'
          );
          for (let i = 0; i < candidateHeaders.length; i++) {
            const el = candidateHeaders[i];
            if (el.closest && el.closest('.sf-quick-views-wrapper, .sf-pinned-section-wrapper')) continue;
            const txt = (el.textContent || '').trim();
            if (isHeaderTxt(txt)) {
              return el;
            }
          }
        } catch (_) {}

        if (r.createTreeWalker) {
          try {
            const walker = r.createTreeWalker(r.body || r, NodeFilter.SHOW_TEXT, null, false);
            let node;
            while ((node = walker.nextNode())) {
              const txt = (node.nodeValue || '').trim();
              if (isHeaderTxt(txt)) {
                const parent = node.parentElement;
                if (parent && (!parent.closest || !parent.closest('.sf-quick-views-wrapper, .sf-pinned-section-wrapper'))) {
                  return parent;
                }
              }
            }
          } catch (_) {}
        }
      }

      return null;
    }

    function getDropdownObjectName(popover) {
      if (!popover) return null;

      let curr = popover;
      let depth = 0;
      while (curr && curr !== document.body && curr !== document.documentElement && depth < 30) {
        if (curr.objectApiName && typeof curr.objectApiName === 'string') {
          return curr.objectApiName;
        }
        if (curr.getAttribute) {
          const apiName = curr.getAttribute('object-api-name') || curr.getAttribute('data-object-api-name');
          if (apiName) return apiName;
        }

        const tag = (curr.tagName || '').toLowerCase();
        if (tag === 'lst-list-view-picker' || tag === 'force-list-view-picker' || tag === 'lst-list-view-manager' || tag === 'force-list-view-manager') {
          const chevron = (curr.shadowRoot && curr.shadowRoot.querySelector('lightning-button-icon.pickerChevron, button[title*="Select a List View" i]')) ||
                          (curr.querySelector && curr.querySelector('lightning-button-icon.pickerChevron, button[title*="Select a List View" i]'));
          if (chevron) {
            const title = chevron.title || (chevron.getAttribute && chevron.getAttribute('title')) || '';
            const m = title.match(/Select a List View:\s*(.+)/i);
            if (m && m[1]) {
              const label = m[1].trim();
              if (label.endsWith('ies')) return label.slice(0, -3) + 'y';
              if (label.endsWith('es') && !label.endsWith('ses')) return label.slice(0, -2);
              if (label.endsWith('s') && !label.endsWith('ss')) return label.slice(0, -1);
              return label;
            }
          }
          const assistive = (curr.shadowRoot && curr.shadowRoot.querySelector('.slds-page-header__name-title .slds-assistive-text')) ||
                            (curr.querySelector && curr.querySelector('.slds-page-header__name-title .slds-assistive-text'));
          if (assistive && assistive.textContent) {
            const label = assistive.textContent.trim();
            if (label) {
              if (label.endsWith('ies')) return label.slice(0, -3) + 'y';
              if (label.endsWith('es') && !label.endsWith('ses')) return label.slice(0, -2);
              if (label.endsWith('s') && !label.endsWith('ss')) return label.slice(0, -1);
              return label;
            }
          }
        }

        if (!curr.parentElement && curr.getRootNode) {
          try {
            const r = curr.getRootNode();
            if (r && r.host) {
              curr = r.host;
              continue;
            }
          } catch (_) {}
        }
        curr = curr.parentElement;
        depth++;
      }

      const listMatch = window.location.pathname.match(/\/lightning\/o\/([a-zA-Z0-9_]+)\/list/);
      if (listMatch && listMatch[1]) {
        return listMatch[1];
      }

      const objHome = document.querySelector('lst-object-home, force-object-home');
      if (objHome && objHome.objectApiName) {
        return objHome.objectApiName;
      }

      return null;
    }

    function findListViewDropdownContext() {
      // 1. Direct path check (instant O(1) in modern Salesforce Lightning)
      try {
        const objHome = document.querySelector('lst-object-home, force-object-home');
        const directEl = objHome
          ?.shadowRoot?.querySelector('lst-list-view-manager, force-list-view-manager')
          ?.shadowRoot?.querySelector('lst-common-list-internal, force-common-list-internal')
          ?.shadowRoot?.querySelector('lst-list-view-manager-header, force-list-view-manager-header')
          ?.shadowRoot?.querySelector('lst-list-view-picker, force-list-view-picker')
          ?.shadowRoot?.querySelector('lst-list-view-picker-dropdown, force-list-view-picker-dropdown')
          ?.shadowRoot?.querySelector('lightning-grouped-combobox')
          ?.shadowRoot?.querySelector('lightning-base-combobox')
          ?.shadowRoot?.querySelector('.slds-dropdown, [role="listbox"], .slds-listbox');

        function getValidListContainer(pop) {
          if (!pop) return null;
          const candidates = pop.querySelectorAll ? pop.querySelectorAll('ul, ol, [role="listbox"], .slds-listbox') : [];
          for (let i = 0; i < candidates.length; i++) {
            const cand = candidates[i];
            if (!cand.closest || !cand.closest('.sf-quick-views-wrapper')) {
              return cand;
            }
          }
          return pop;
        }

        function getValidItemWrapper(innerHeader, listContainer) {
          if (!innerHeader || !listContainer) return null;
          let itemWrapper = innerHeader;
          while (itemWrapper && itemWrapper.parentElement && itemWrapper.parentElement !== listContainer) {
            itemWrapper = itemWrapper.parentElement;
          }
          return (itemWrapper && itemWrapper.parentElement === listContainer) ? itemWrapper : null;
        }

        const isComboboxOpen = (el) => {
          if (!el || !el.isConnected) return false;
          if (el.offsetWidth <= 0 || el.offsetHeight <= 0) return false;
          const rootHost = el.getRootNode ? el.getRootNode().host : null;
          const hostCombobox = (el.closest && el.closest('.slds-combobox, lightning-base-combobox')) || rootHost;
          if (hostCombobox) {
            if (hostCombobox.classList && hostCombobox.classList.contains('slds-is-open')) return true;
            const searchScope = hostCombobox.shadowRoot || hostCombobox;
            const inputOrBtn = searchScope.querySelector ? searchScope.querySelector('[aria-expanded]') : null;
            if (inputOrBtn) {
              return inputOrBtn.getAttribute('aria-expanded') === 'true';
            }
            if (hostCombobox.getAttribute && hostCombobox.getAttribute('aria-expanded') === 'true') {
              return true;
            }
          }
          return false;
        };

        if (directEl && isComboboxOpen(directEl)) {
          const listContainer = getValidListContainer(directEl);
          const innerHeader = findRecentListViewsHeader(directEl);
          const itemWrapper = getValidItemWrapper(innerHeader, listContainer);
          const listRoot = listContainer.getRootNode ? listContainer.getRootNode() : null;
          if (listRoot && listRoot !== document) {
            syncQuickViewsStyleToRoot(listRoot);
          }
          const objectName = (objHome && objHome.objectApiName) || getDropdownObjectName(directEl) || 'Case';
          return { popover: directEl, listContainer, itemWrapper, headerEl: innerHeader, objectName };
        }
      } catch (_) {}

      // 2. Targeted shadow root lookup (ONLY relevant list-view/combobox/picker shadow roots, NEVER a full-DOM crawl)
      const rootsToSearch = [document];
      if (typeof trackedShadowRoots !== 'undefined') {
        pruneTrackedShadowRoots();
        for (const sr of trackedShadowRoots) {
          if (sr && sr.host && sr.host.isConnected && isRelevantObserverShadowHost(sr.host)) {
            rootsToSearch.push(sr);
          }
        }
      }

      // Check whether an element belongs to record details/fields (Cluster, Status, Account, etc.)
      const isRecordDetailComponent = (el) => {
        if (!el) return false;
        let curr = el;
        let depth = 0;
        while (curr && curr !== document.body && curr !== document.documentElement && depth < 25) {
          const tag = (curr.tagName || '').toLowerCase();
          const cls = typeof curr.className === 'string' ? curr.className.toLowerCase() : '';
          if (
            tag.includes('record-layout') ||
            tag.includes('record-form') ||
            tag.includes('detail-panel') ||
            tag.includes('form-picklist') ||
            tag === 'force-lookup' ||
            tag.includes('quick-action') ||
            cls.includes('recordlayout') ||
            cls.includes('records-form') ||
            (cls.includes('slds-form-element') && !cls.includes('forcelistviewpicker') && !tag.includes('list-view'))
          ) {
            if (curr.closest && curr.closest('lst-object-home, lst-list-view-manager, force-list-view-manager')) {
              return false;
            }
            return true;
          }
          if (!curr.parentElement && curr.getRootNode) {
            try {
              const r = curr.getRootNode();
              if (r && r.host) {
                curr = r.host;
                continue;
              }
            } catch (_) {}
          }
          curr = curr.parentElement;
          depth++;
        }
        return false;
      };

      const isListViewPickerComponent = (el) => {
        if (!el) return false;
        let curr = el;
        let depth = 0;
        while (curr && curr !== document.body && curr !== document.documentElement && depth < 20) {
          const tag = (curr.tagName || '').toLowerCase();
          const cls = typeof curr.className === 'string' ? curr.className.toLowerCase() : '';
          if (
            tag === 'lst-list-view-picker' ||
            tag === 'force-list-view-picker' ||
            tag === 'lst-list-view-picker-dropdown' ||
            tag === 'force-list-view-picker-dropdown' ||
            cls.includes('forcelistviewpicker') ||
            cls.includes('listviewpicker') ||
            (curr.getAttribute && curr.getAttribute('data-component-id')?.toLowerCase().includes('listviewpicker'))
          ) {
            return true;
          }
          // Explicitly reject search dialogs, global search, and record layout elements
          if (
            tag.includes('search_assistant') ||
            tag.includes('search_dialog') ||
            tag.includes('force-search') ||
            cls.includes('searchassistant') ||
            cls.includes('search_dialog') ||
            tag.includes('record-') ||
            cls.includes('record-')
          ) {
            return false;
          }
          if (!curr.parentElement && curr.getRootNode) {
            try {
              const r = curr.getRootNode();
              if (r && r.host) {
                curr = r.host;
                continue;
              }
            } catch (_) {}
          }
          curr = curr.parentElement;
          depth++;
        }
        return false;
      };

      const isCandidateVisible = (el) => {
        if (!el || el.isConnected === false) return false;
        if (el.offsetWidth <= 0 || el.offsetHeight <= 0) return false;
        const rootHost = el.getRootNode ? el.getRootNode().host : null;
        const hostCombobox = (el.closest && el.closest('.slds-combobox, lightning-base-combobox')) || rootHost;
        if (hostCombobox) {
          if (hostCombobox.classList && hostCombobox.classList.contains('slds-is-open')) return true;
          const searchScope = hostCombobox.shadowRoot || hostCombobox;
          const inputOrBtn = searchScope.querySelector ? searchScope.querySelector('[aria-expanded]') : null;
          if (inputOrBtn) {
            return inputOrBtn.getAttribute('aria-expanded') === 'true';
          }
          if (hostCombobox.getAttribute && hostCombobox.getAttribute('aria-expanded') === 'true') {
            return true;
          }
          return false;
        }
        return false;
      };

      // 1. Search for visible dropdowns strictly belonging to list view pickers
      for (let rIdx = 0; rIdx < rootsToSearch.length; rIdx++) {
        const root = rootsToSearch[rIdx];
        try {
          const candidates = root.querySelectorAll(
            '.slds-dropdown, [role="listbox"], .slds-listbox, div[id*="dropdown-element"]'
          );
          for (let i = 0; i < candidates.length; i++) {
            const pop = candidates[i];
            if (!isCandidateVisible(pop)) continue;
            if (pop.closest && pop.closest('search_assistant-assistant-dialog, force-search-assistant, [class*="searchAssistant" i]')) continue;
            if (pop.closest && pop.closest('one-app-launcher-modal, .slds-app-launcher, one-notifications-flyout')) continue;
            if (isRecordDetailComponent(pop)) continue;

            const isPicker = isListViewPickerComponent(pop);
            if (!isPicker) continue;

            const innerHeader = findRecentListViewsHeader(pop);
            const hasListSearchInput = pop.querySelector ? pop.querySelector('input[placeholder*="Search lists" i], input[aria-label*="Search lists" i]') : null;

            if (innerHeader || hasListSearchInput || (pop.closest && pop.closest('lst-list-view-picker, force-list-view-picker'))) {
              const objectName = getDropdownObjectName(pop);
              if (!objectName) continue;

              const listContainer = getValidListContainer(pop);
              const itemWrapper = getValidItemWrapper(innerHeader, listContainer);
              const listRoot = listContainer.getRootNode ? listContainer.getRootNode() : null;
              if (listRoot && listRoot !== document) {
                syncQuickViewsStyleToRoot(listRoot);
              }
              return { popover: pop, listContainer, itemWrapper, headerEl: innerHeader, objectName };
            }
          }
        } catch (_) {}
      }

      // 2. Locate via active trigger button with aria-expanded="true"
      for (let rIdx = 0; rIdx < rootsToSearch.length; rIdx++) {
        const root = rootsToSearch[rIdx];
        try {
          const triggers = root.querySelectorAll(
            'button[title*="Select a List View" i], a[title*="Select a List View" i], button[aria-label*="Select a List View" i], .forceListViewPickerDesktop button, .forceListViewPicker button'
          );
          for (let i = 0; i < triggers.length; i++) {
            const btn = triggers[i];
            const isExpanded = btn.getAttribute('aria-expanded') === 'true' ||
                               btn.closest?.('.slds-is-open, .slds-dropdown-trigger_click.slds-is-open');
            if (isExpanded) {
              const controlsId = btn.getAttribute('aria-controls');
              let pop = null;
              if (controlsId) {
                for (const r of rootsToSearch) {
                  pop = r.querySelector ? r.querySelector('#' + CSS.escape(controlsId)) : null;
                  if (pop) break;
                }
              }
              if (!pop) {
                const hostCombobox = btn.closest ? btn.closest('lightning-base-combobox, force-list-view-picker, lst-list-view-picker, .slds-combobox') : null;
                if (hostCombobox) {
                  const sr = hostCombobox.shadowRoot || hostCombobox._sfShadowRoot;
                  pop = (sr ? sr.querySelector('.slds-dropdown, [role="listbox"]') : null) || hostCombobox.querySelector('.slds-dropdown, [role="listbox"]');
                }
              }
              if (pop && isCandidateVisible(pop) && !isRecordDetailComponent(pop)) {
                const objectName = getDropdownObjectName(pop) || getDropdownObjectName(btn);
                if (!objectName) continue;

                const listContainer = getValidListContainer(pop);
                const innerHeader = findRecentListViewsHeader(pop);
                const itemWrapper = getValidItemWrapper(innerHeader, listContainer);
                const listRoot = listContainer.getRootNode ? listContainer.getRootNode() : null;
                if (listRoot && listRoot !== document) {
                  syncQuickViewsStyleToRoot(listRoot);
                }
                return { popover: pop, listContainer, itemWrapper, headerEl: innerHeader, objectName };
              }
            }
          }
        } catch (_) {}
      }

      return null;
    }


        /**
     * Find list view rows in the dropdown with STRICT 1-per-entry deduplication
     */
    function findDropdownRows(popover, headerEl) {
      const rows = [];
      const processedLabels = new Set();
      const seenElements = new Set();

      function evaluateCandidate(el) {
        if (!el || seenElements.has(el)) return;
        seenElements.add(el);

        if (el.closest && (el.closest('.sf-quick-views-wrapper, .sf-pinned-section-wrapper'))) return;
        if (headerEl && (el === headerEl || el.contains(headerEl) || headerEl.contains(el))) return;
        if (el.querySelector && el.querySelector('.slds-listbox__option-header, [data-value*="header"]')) return;
        if (el.classList && el.classList.contains('slds-listbox__option-header')) return;

        let rawTxt = (el.innerText || el.textContent || '').trim();
        const sr = el.shadowRoot || el._sfShadowRoot;
        if (!rawTxt && sr) {
          rawTxt = (sr.innerText || sr.textContent || '').trim();
        }
        if (!rawTxt) return;

        let label = rawTxt.split('\n')[0].trim();
        label = label.replace(/[✕▲▼].*$/, '').trim();

        const lowerLabel = label.toLowerCase();
        if (
          !label ||
          lowerLabel === 'recent list views' ||
          lowerLabel === 'recent views' ||
          lowerLabel === 'all other lists' ||
          lowerLabel === 'other lists' ||
          lowerLabel === 'other list views' ||
          lowerLabel === 'pinned list view' ||
          lowerLabel === 'pinned list views' ||
          lowerLabel.includes('other lists') ||
          lowerLabel.includes('recent list views') ||
          lowerLabel.startsWith('quick views') ||
          lowerLabel.startsWith('pinned views') ||
          lowerLabel.startsWith('new ') ||
          lowerLabel.includes('new list view') ||
          label.length > 90
        ) {
          return;
        }

        // If an entry with this label was already gathered, skip duplicate wrappers
        if (processedLabels.has(label)) {
          return;
        }

        // Skip container wrappers that hold multiple row items
        const childRows = el.querySelectorAll ? el.querySelectorAll('li, [role="option"], [role="menuitem"], a.select') : [];
        if (childRows.length > 1) {
          for (const cr of childRows) evaluateCandidate(cr);
          return;
        }

        const targetRow = (el.closest && (el.closest('li.slds-listbox__item') || el.closest('lightning-base-combobox-item'))) || el;
        processedLabels.add(label);
        rows.push({ row: targetRow, label });
      }

      // 1. Siblings after header
      if (headerEl) {
        let itemWrapper = headerEl;
        while (itemWrapper.parentElement && itemWrapper.parentElement.childElementCount <= 1) {
          itemWrapper = itemWrapper.parentElement;
        }
        let sib = itemWrapper.nextElementSibling;
        while (sib) {
          if (sib.children && sib.children.length > 1 && !sib.matches('li, [role="option"]')) {
            for (const child of sib.children) evaluateCandidate(child);
          } else {
            evaluateCandidate(sib);
          }
          sib = sib.nextElementSibling;
        }
      }

      // 2. Selectors across popover (handles search results and different SLDS templates)
      if (popover) {
        const candidates = popover.querySelectorAll(
          'li.slds-listbox__item, lightning-base-combobox-item, li, [role="option"], [role="menuitem"], .slds-dropdown__item, .uiMenuItem, a[role="menuitem"]'
        );
        for (let i = 0; i < candidates.length; i++) {
          const c = candidates[i];
          const sr = c.shadowRoot || c._sfShadowRoot;
          if (sr) {
            const innerOptions = sr.querySelectorAll('[role="option"], .slds-listbox__option, .slds-media, a, li');
            for (let j = 0; j < innerOptions.length; j++) {
              evaluateCandidate(innerOptions[j]);
            }
          }
          const container = c.closest ? (c.closest('li.slds-listbox__item, lightning-base-combobox-item, [role="option"]') || c) : c;
          evaluateCandidate(container);
        }
      }

      return rows;
    }

    function ensureQuickViewsStylesInjected() {
      const settings = getEnhancerSettings();
      const accent = getEffectiveAccent(settings);
      let style = document.getElementById('sf-quick-views-style');
      if (!style) {
        style = document.createElement('style');
        style.id = 'sf-quick-views-style';
        (document.head || document.documentElement).appendChild(style);
      }
      style.textContent = `
        .sf-quick-views-wrapper,
        .sf-quick-views-wrapper:hover,
        .sf-quick-views-wrapper:focus,
        .sf-quick-views-wrapper:focus-within {
          border-bottom: 1px solid var(--sf-qv-border, #dddbda) !important;
          margin-bottom: 4px !important;
          padding-bottom: 4px !important;
          background: var(--sf-qv-bg, #ffffff) !important;
          background-color: var(--sf-qv-bg, #ffffff) !important;
          list-style: none !important;
          font-family: inherit !important;
        }
        .sf-quick-header-row,
        .sf-quick-header-row:hover {
          display: flex !important;
          align-items: center !important;
          justify-content: space-between !important;
          padding: 8px 12px 4px 12px !important;
          user-select: none !important;
          font-family: inherit !important;
          background: var(--sf-qv-bg, #ffffff) !important;
          background-color: var(--sf-qv-bg, #ffffff) !important;
        }
        .sf-quick-header-title {
          font-size: 11px !important;
          font-weight: 700 !important;
          color: var(--sf-qv-muted, #706e6b) !important;
          letter-spacing: 0.0625rem !important;
          text-transform: uppercase !important;
          display: flex !important;
          align-items: center !important;
          gap: 6px !important;
          font-family: inherit !important;
          line-height: 1.25 !important;
        }
        .sf-quick-count {
          font-size: 11px !important;
          font-weight: 600 !important;
          color: var(--sf-qv-muted, #706e6b) !important;
          font-family: inherit !important;
        }
        .sf-quick-list,
        .sf-quick-list:hover {
          list-style: none !important;
          margin: 0 !important;
          padding: 0 !important;
          font-family: inherit !important;
          background: var(--sf-qv-bg, #ffffff) !important;
          background-color: var(--sf-qv-bg, #ffffff) !important;
        }
          padding: 0 !important;
          font-family: inherit !important;
          background: var(--sf-qv-bg, #ffffff) !important;
        }
        .sf-quick-item {
          display: flex !important;
          align-items: center !important;
          justify-content: space-between !important;
          padding: 6px 12px !important;
          margin: 0 !important;
          cursor: pointer !important;
          border-radius: 0 !important;
          transition: background 0.1s ease !important;
          font-family: inherit !important;
          background: var(--sf-qv-bg, #ffffff) !important;
        }
        .sf-quick-item:hover {
          background: var(--sf-qv-hover, #f3f3f3) !important;
        }
        .sf-quick-item.slds-is-selected {
          background: var(--sf-qv-hover, #f3f3f3) !important;
        }
        .sf-quick-item.slds-is-selected .sf-quick-item-label {
          font-weight: 700 !important;
          color: var(--sf-qv-text, #181818) !important;
        }
        .sf-quick-item.slds-is-selected:hover {
          background: var(--sf-qv-hover, #e8eaec) !important;
        }
        .sf-quick-item-icon {
          margin-right: 8px !important;
          flex: 0 0 auto !important;
          display: flex !important;
          align-items: center !important;
        }
        .sf-quick-item-label {
          font-size: 13px !important;
          font-weight: 400 !important;
          color: var(--sf-qv-text, #181818) !important;
          overflow: hidden !important;
          text-overflow: ellipsis !important;
          white-space: nowrap !important;
          flex: 1 1 auto !important;
          margin-right: 8px !important;
          font-family: inherit !important;
          line-height: 1.5 !important;
        }
        .sf-quick-item-controls {
          display: none !important;
          align-items: center !important;
          gap: 2px !important;
          flex: 0 0 auto !important;
        }
        .sf-quick-item:hover .sf-quick-item-controls {
          display: flex !important;
        }
        .sf-quick-control-btn {
          background: transparent !important;
          border: none !important;
          border-radius: 3px !important;
          cursor: pointer !important;
          font-size: 10px !important;
          padding: 2px 4px !important;
          color: var(--sf-qv-muted, #706e6b) !important;
          line-height: 1 !important;
          font-family: inherit !important;
        }
        .sf-quick-control-btn:hover {
          background: rgba(0, 0, 0, 0.08) !important;
          color: #0176d3 !important;
        }
        .sf-quick-remove-btn:hover {
          color: #ba0517 !important;
          background: #fedfe0 !important;
        }
        /* Native, flat, non-intrusive Salesforce SLDS icon button */
        .sf-native-bookmark-btn {
          position: absolute !important;
          right: 6px !important;
          top: 50% !important;
          transform: translateY(-50%) !important;
          z-index: 9999 !important;
          display: inline-flex !important;
          align-items: center !important;
          justify-content: center !important;
          width: 24px !important;
          height: 24px !important;
          background: transparent !important;
          border: none !important;
          border-radius: 4px !important;
          cursor: pointer !important;
          box-shadow: none !important;
          padding: 0 !important;
          margin: 0 !important;
          opacity: 0.75 !important;
          visibility: visible !important;
          pointer-events: auto !important;
          transition: background 0.12s ease !important;
        }
        .sf-native-bookmark-btn:hover {
          background: rgba(0, 0, 0, 0.06) !important;
          opacity: 1 !important;
        }
        .sf-native-bookmark-btn:hover svg path {
          stroke: ${accent} !important;
        }
        .sf-native-bookmark-btn.is-bookmarked {
          opacity: 1 !important;
          background: transparent !important;
        }
        .sf-native-bookmark-btn.is-bookmarked:hover {
          background: rgba(1, 118, 211, 0.1) !important;
        }
        .sf-native-bookmark-btn svg,
        .sf-quick-item-icon svg {
          pointer-events: none !important;
        }
      `;
      (document.head || document.documentElement).appendChild(style);
    }

    function bindQuickControl(btn, action) {
      let triggered = false;
      const run = (e) => {
        if (triggered) return;
        triggered = true;
        setTimeout(() => {
          triggered = false;
        }, 250);
        if (e) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
        }
        action();
      };

      btn.addEventListener(
        'pointerdown',
        (e) => {
          e.stopPropagation();
          e.stopImmediatePropagation();
        },
        true
      );

      btn.addEventListener(
        'mousedown',
        (e) => {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
        },
        true
      );

      btn.addEventListener(
        'mouseup',
        (e) => {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          run(e);
        },
        true
      );

      btn.addEventListener(
        'click',
        (e) => {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          run(e);
        },
        true
      );
    }

    function bindBookmarkButtonEvents(btn, container, label, objectName) {
      btn._container = container;
      btn._label = label;
      btn._objectName = objectName;

      if (btn._eventsBound) return;
      btn._eventsBound = true;

      let triggered = false;
      const runToggle = (e) => {
        if (triggered) return;
        triggered = true;
        setTimeout(() => {
          triggered = false;
        }, 250);

        if (e) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
        }

        const curContainer = btn._container || container;
        const curLabel = btn._label || label;
        const curObjectName = btn._objectName || objectName;

        let filterId = extractListViewId(curContainer);
        let rawUrl = null;

        if (filterId) {
          rawUrl = `/lightning/o/${curObjectName}/list?filterName=${encodeURIComponent(filterId)}`;
        } else if (window.location.search.includes('filterName=')) {
          const m = window.location.search.match(/filterName=([^&#]+)/);
          if (m && m[1]) {
            const currentFilter = decodeURIComponent(m[1]);
            const headerEl = document.querySelector('.slds-page-header__title, .entityName, h1');
            const headerTxt = (headerEl ? headerEl.textContent : '').trim();
            if (headerTxt.includes(curLabel)) {
              filterId = currentFilter;
              rawUrl = `/lightning/o/${curObjectName}/list?filterName=${encodeURIComponent(filterId)}`;
            }
          }
        }

        if (!filterId) {
          filterId = curLabel;
          rawUrl = `/lightning/o/${curObjectName}/list?filterName=${encodeURIComponent(filterId)}`;
        }

        toggleBookmarkView({
          id: filterId,
          name: curLabel,
          url: rawUrl,
          objectName: curObjectName
        });
      };

      // Suppress pointerdown bubbling to native row
      btn.addEventListener(
        'pointerdown',
        (e) => {
          e.stopPropagation();
          e.stopImmediatePropagation();
        },
        true
      );

      // Prevent mousedown from stealing focus (prevents search box blur and menu auto-closing)
      btn.addEventListener(
        'mousedown',
        (e) => {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
        },
        true
      );

      // Trigger on mouseup in capture phase so native option selection handler never runs
      btn.addEventListener(
        'mouseup',
        (e) => {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          runToggle(e);
        },
        true
      );

      // Also trigger on click (deduplicated)
      btn.addEventListener(
        'click',
        (e) => {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          runToggle(e);
        },
        true
      );
    }

    function getPageListViewId() {
      // 1. Check window.location query/hash/href
      for (const urlStr of [window.location.search, window.location.href, window.location.hash]) {
        if (!urlStr) continue;
        const m = urlStr.match(/filterName=([^&#]+)/);
        if (m && m[1]) {
          const decoded = decodeURIComponent(m[1]);
          if (decoded.startsWith('00B') || decoded === 'Recent' || /^[a-zA-Z0-9_]{3,40}$/.test(decoded)) {
            if (!decoded.includes(' ')) return decoded;
          }
        }
        const m00B = urlStr.match(/00B[a-zA-Z0-9]{12,15}/);
        if (m00B) return m00B[0];
      }
      return null;
    }

    function getPageListViewTitle(objectName) {
      const normObj = (objectName || '').toLowerCase().trim();

      const rootsToSearch = [document];
      if (typeof trackedShadowRoots !== 'undefined') {
        for (const sr of trackedShadowRoots) {
          if (sr && sr.isConnected !== false) {
            const hTag = (sr.host?.tagName || '').toLowerCase();
            if (hTag.includes('picker') || hTag.includes('header') || hTag.includes('combobox')) {
              rootsToSearch.push(sr);
            }
          }
        }
      }

      for (const root of rootsToSearch) {
        try {
          // 1. Dropdown trigger button title attribute: e.g. "Select a List View: All Open Cases"
          const btnTriggers = root.querySelectorAll(
            'button[title*="Select a List View" i], a[title*="Select a List View" i], button[aria-label*="Select a List View" i], a[aria-label*="Select a List View" i]'
          );
          for (const btn of btnTriggers) {
            const titleAttr = btn.getAttribute('title') || btn.getAttribute('aria-label') || '';
            const m = titleAttr.match(/Select a List View:\s*(.+)/i);
            if (m && m[1]) {
              const name = m[1].trim();
              if (name && name.toLowerCase() !== normObj && name.toLowerCase() !== `${normObj}s`) {
                return name;
              }
            }
          }

          // 2. Trigger text inside the header
          const triggerEls = root.querySelectorAll(
            '.slds-page-header .triggerLinkText, .forceListViewPicker .triggerLinkText, button.slds-button .triggerLinkText, .slds-page-header__title .triggerLinkText, .slds-page-header__name-title .slds-page-header__title, .listViewPicker .slds-button__label'
          );
          for (const el of triggerEls) {
            const txt = (el.innerText || el.textContent || '').trim();
            if (txt && txt.toLowerCase() !== normObj && txt.toLowerCase() !== `${normObj}s` && !txt.startsWith('Select a List View')) {
              return txt;
            }
          }
        } catch (_) {}
      }

      // 3. Document title (Salesforce standard format: "<ListViewName> | <ObjectName> | Salesforce")
      if (document.title && document.title.includes('|')) {
        const parts = document.title.split('|').map((s) => s.trim());
        if (parts.length >= 2) {
          const firstPart = parts[0];
          if (firstPart && firstPart.toLowerCase() !== normObj && firstPart.toLowerCase() !== `${normObj}s` && firstPart !== 'Salesforce') {
            return firstPart;
          }
        }
      }

      return null;
    }

    function getCurrentActiveListView(objectName, popover) {
      let label = null;
      let id = null;

      // 1. Check if a native option in the dropdown is marked as selected
      if (popover) {
        const nativeSelected = popover.querySelector(
          '.slds-listbox__item [aria-selected="true"], .slds-listbox__item [aria-checked="true"], .slds-listbox__item .slds-is-selected, [role="option"][aria-selected="true"], [role="option"][aria-checked="true"], [role="option"].slds-is-selected, lightning-base-combobox-item[aria-checked="true"], lightning-base-combobox-item[aria-selected="true"]'
        );
        if (nativeSelected && !nativeSelected.closest('.sf-quick-views-wrapper')) {
          label = (nativeSelected.innerText || nativeSelected.textContent || '').trim().split('\n')[0].trim();
          label = label.replace(/[✕▲▼].*$/, '').trim();
          id = extractListViewId(nativeSelected);
        }
      }

      // 2. Fallbacks for label
      if (!label) {
        label = getPageListViewTitle(objectName);
      }

      // 3. Fallbacks for id
      if (!id) {
        id = getPageListViewId();
      }

      return { label: label || null, id: id || null };
    }

    function isQuickViewSelected(view, activeView) {
      if (!activeView) return false;
      if (activeView.id && view.id && (activeView.id === view.id || view.id.startsWith(activeView.id))) {
        return true;
      }
      if (activeView.label && view.name) {
        const vName = view.name.toLowerCase().trim();
        const aLabel = activeView.label.toLowerCase().trim();
        if (vName === aLabel) return true;
        if (vName.startsWith(aLabel) || aLabel.startsWith(vName)) return true;
        const cleanV = vName.replace(/[^a-z0-9]/g, '');
        const cleanA = aLabel.replace(/[^a-z0-9]/g, '');
        if (cleanV && cleanA && (cleanV === cleanA || cleanV.startsWith(cleanA) || cleanA.startsWith(cleanV))) return true;
      }
      return false;
    }

    function renderQuickViewsSection(container, quickViews, objectName, popover) {
      container.style.display = '';

      const activeView = getCurrentActiveListView(objectName, popover);
      const dataSignature = JSON.stringify(quickViews) + '|' + (activeView.id || '') + '|' + (activeView.label || '');
      if (container._lastSignature === dataSignature) {
        return;
      }
      container._lastSignature = dataSignature;

      container.innerHTML = '';

      const headerRow = document.createElement('div');
      headerRow.className = 'sf-quick-header-row';

      const headerLeft = document.createElement('div');
      headerLeft.className = 'sf-quick-header-title';
      headerLeft.innerHTML = `<span>${getBookmarkSVG(true)}</span><span>QUICK VIEWS</span> <span class="sf-quick-count">(${quickViews.length})</span>`;

      headerRow.appendChild(headerLeft);
      container.appendChild(headerRow);

      if (quickViews.length === 0) {
        const emptyHint = document.createElement('div');
        emptyHint.className = 'sf-quick-empty-hint';
        emptyHint.style.cssText = 'padding: 8px 12px; font-size: 11px; color: var(--sf-qv-muted, #706e6b); font-style: italic; user-select: none; line-height: 1.4;';
        emptyHint.innerHTML = `Click the bookmark icon <span style="display:inline-flex; vertical-align:middle; margin:0 2px;">${getBookmarkSVG(false)}</span> on any list view below to pin it here.`;
        container.appendChild(emptyHint);
        return;
      }

      const ul = document.createElement('ul');
      ul.className = 'sf-quick-list';
      ul.setAttribute('role', 'presentation');

      quickViews.forEach((view, index) => {
        const isSelected = isQuickViewSelected(view, activeView);

        const li = document.createElement('li');
        li.className = 'sf-quick-item' + (isSelected ? ' slds-is-selected' : '');
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', isSelected ? 'true' : 'false');
        li.dataset.viewName = view.name;

        const icon = document.createElement('span');
        icon.className = 'sf-quick-item-icon';
        if (isSelected) {
          icon.innerHTML = getCheckmarkSVG();
        } else {
          icon.innerHTML = `<span style="display:inline-block; width:14px; height:14px;"></span>`;
        }

        const label = document.createElement('span');
        label.className = 'sf-quick-item-label';
        label.title = view.name;
        label.textContent = view.name;

        const controls = document.createElement('div');
        controls.className = 'sf-quick-item-controls';

        if (index > 0) {
          const upBtn = document.createElement('button');
          upBtn.className = 'sf-quick-control-btn sf-quick-move-up';
          upBtn.title = 'Move up';
          upBtn.textContent = '▲';
          bindQuickControl(upBtn, () => moveQuickViewUp(index, objectName));
          controls.appendChild(upBtn);
        }

        if (index < quickViews.length - 1) {
          const downBtn = document.createElement('button');
          downBtn.className = 'sf-quick-control-btn sf-quick-move-down';
          downBtn.title = 'Move down';
          downBtn.textContent = '▼';
          bindQuickControl(downBtn, () => moveQuickViewDown(index, objectName));
          controls.appendChild(downBtn);
        }

        const removeBtn = document.createElement('button');
        removeBtn.className = 'sf-quick-control-btn sf-quick-remove-btn';
        removeBtn.title = 'Remove from Quick Views';
        removeBtn.textContent = '✕';
        bindQuickControl(removeBtn, () => removeQuickView(view.name, objectName));
        controls.appendChild(removeBtn);

        li.appendChild(icon);
        li.appendChild(label);
        li.appendChild(controls);

        li.addEventListener('click', (e) => {
          onQuickViewItemClick(view, e, objectName, popover);
        });

        ul.appendChild(li);
      });

      container.appendChild(ul);
    }

    /**
     * Attach exactly one flat, native bookmark button per unique view entry
     */
    function attachNativeBookmarkButtons(rowsWithLabels, quickViews, objectName, popover) {
      const bookmarkedIds = new Set(
        quickViews.map((v) => v.id).filter((id) => id && (id.startsWith('00B') || id === 'Recent'))
      );
      const bookmarkedNames = new Set(quickViews.map((v) => v.name));

      for (const { row, label } of rowsWithLabels) {
        const rowId = extractListViewId(row);
        const isBookmarked = (rowId && bookmarkedIds.has(rowId)) || bookmarkedNames.has(label);

        // Target the row's own distinct list item container so the button positions relative to THAT row
        const hostEl = (row.closest && (row.closest('li.slds-listbox__item') || row.closest('lightning-base-combobox-item'))) || row.parentElement || row;

        // Ensure shadow root styles for Quick Views are synced to this row's root
        const rootNode = hostEl.getRootNode ? hostEl.getRootNode() : null;
        if (rootNode && rootNode !== document) {
          syncQuickViewsStyleToRoot(rootNode);
        }

        // Check if button for this view already exists anywhere in hostEl
        let existingBtn = hostEl.querySelector ? hostEl.querySelector(`.sf-native-bookmark-btn[data-view-label="${CSS.escape(label)}"]`) : null;
        if (!existingBtn) {
          const directBtn = hostEl.querySelector ? hostEl.querySelector('.sf-native-bookmark-btn') : null;
          if (directBtn && directBtn.dataset.viewLabel === label) existingBtn = directBtn;
        }

        if (existingBtn) {
          existingBtn.dataset.viewLabel = label;
          existingBtn.innerHTML = getBookmarkSVG(isBookmarked);
          existingBtn.title = isBookmarked ? `Remove '${label}' from Quick Views` : `Save '${label}' to Quick Views`;
          if (isBookmarked) existingBtn.classList.add('is-bookmarked');
          else existingBtn.classList.remove('is-bookmarked');
          bindBookmarkButtonEvents(existingBtn, hostEl, label, objectName);
          continue;
        }

        // Attach a single clean, flat SLDS bookmark button
        const bookmarkBtn = document.createElement('button');
        bookmarkBtn.className = 'sf-native-bookmark-btn' + (isBookmarked ? ' is-bookmarked' : '');
        bookmarkBtn.type = 'button';
        bookmarkBtn.dataset.viewLabel = label;
        bookmarkBtn.title = isBookmarked ? `Remove '${label}' from Quick Views` : `Save '${label}' to Quick Views`;
        bookmarkBtn.innerHTML = getBookmarkSVG(isBookmarked);

        if (hostEl.style) {
          hostEl.style.setProperty('position', 'relative', 'important');
          hostEl.style.setProperty('padding-right', '36px', 'important');
        }

        hostEl.appendChild(bookmarkBtn);
        bindBookmarkButtonEvents(bookmarkBtn, hostEl, label, objectName);
      }
    }

    function setupSearchInputFilter(popover, listContainer, objectName) {
      const hostCombobox = popover.closest ? popover.closest('lightning-base-combobox, lst-list-view-picker, lst-list-view-picker-dropdown, .slds-combobox') : null;
      const searchContext = hostCombobox || popover;

      const inputs = searchContext.querySelectorAll ? searchContext.querySelectorAll(
        'input[placeholder*="Search lists" i], input[aria-label*="Search lists" i], input.slds-combobox__input'
      ) : [];

      inputs.forEach((searchInput) => {
        if (searchInput._sfFilterBound) return;
        searchInput._sfFilterBound = true;

        const onSearch = () => {
          const query = (searchInput.value || '').trim().toLowerCase();
          const rootNode = popover.getRootNode ? popover.getRootNode() : null;
          const quickWrapper = searchContext.querySelector?.('.sf-quick-views-wrapper') ||
                               popover.querySelector?.('.sf-quick-views-wrapper') ||
                               (rootNode && rootNode.querySelector ? rootNode.querySelector('.sf-quick-views-wrapper') : null) ||
                               document.querySelector('.sf-quick-views-wrapper');
          if (quickWrapper) {
            const currentViews = getQuickViews(objectName || getCurrentObjectName());
            if (currentViews.length === 0) {
              quickWrapper.style.display = 'none';
            } else if (!query) {
              quickWrapper.style.display = '';
              const items = quickWrapper.querySelectorAll('.sf-quick-item');
              items.forEach((it) => (it.style.display = ''));
            } else {
              let matchCount = 0;
              const items = quickWrapper.querySelectorAll('.sf-quick-item');
              items.forEach((it) => {
                const name = (it.dataset.viewName || '').toLowerCase();
                if (name.includes(query)) {
                  it.style.display = 'flex';
                  matchCount++;
                } else {
                  it.style.display = 'none';
                }
              });
              quickWrapper.style.display = matchCount > 0 ? '' : 'none';
            }
          }

          // Search results re-rendered: attach buttons with debounce
          scheduleQuickViewsCheck(50);
        };

        searchInput.addEventListener('input', onSearch);
        searchInput.addEventListener('keyup', onSearch);
      });
    }

    /**
     * Complete synchronization & reconciliation for List View renames and ID migrations
     */
    function syncAndReconcileQuickViews(objectName, popover, rowsWithLabels = []) {
      if (!objectName) return false;
      const quickViews = getQuickViews(objectName);
      if (quickViews.length === 0) return false;

      let viewsChanged = false;
      const activeView = getCurrentActiveListView(objectName, popover);

      // 1. Synchronize from current active page view (URL & Page Title)
      if (activeView.id && (activeView.id.startsWith('00B') || activeView.id === 'Recent') && activeView.label) {
        const qvById = quickViews.find((v) => v.id === activeView.id);
        if (qvById) {
          if (qvById.name !== activeView.label) {
            qvById.name = activeView.label;
            qvById.url = `/lightning/o/${objectName}/list?filterName=${encodeURIComponent(activeView.id)}`;
            viewsChanged = true;
          }
        } else {
          // Check if a quick view has this URL or was bookmarked with matching URL
          const qvByUrl = quickViews.find((v) => v.url && v.url.includes(activeView.id));
          if (qvByUrl) {
            qvByUrl.id = activeView.id;
            qvByUrl.name = activeView.label;
            qvByUrl.url = `/lightning/o/${objectName}/list?filterName=${encodeURIComponent(activeView.id)}`;
            viewsChanged = true;
          }
        }
      }

      // 2. Synchronize from visible native rows in dropdown
      const matchedNativeIds = new Set();
      const matchedNativeLabels = new Set();
      const claimedQvIndices = new Set();

      for (const { row, label } of rowsWithLabels) {
        const realId = extractListViewId(row);
        if (realId && (realId.startsWith('00B') || realId === 'Recent' || /^[a-zA-Z0-9_]{3,40}$/.test(realId))) {
          // Exact ID match: rename sync!
          const qvIdx = quickViews.findIndex((v) => v.id && v.id === realId);
          if (qvIdx >= 0) {
            claimedQvIndices.add(qvIdx);
            matchedNativeIds.add(realId);
            matchedNativeLabels.add(label);
            if (quickViews[qvIdx].name !== label) {
              quickViews[qvIdx].name = label;
              quickViews[qvIdx].url = `/lightning/o/${objectName}/list?filterName=${encodeURIComponent(realId)}`;
              viewsChanged = true;
            }
          } else {
            // Label match: upgrade legacy view missing authentic 00B ID
            const qvLabelIdx = quickViews.findIndex((v) => v.name === label);
            if (qvLabelIdx >= 0) {
              claimedQvIndices.add(qvLabelIdx);
              matchedNativeIds.add(realId);
              matchedNativeLabels.add(label);
              if (!quickViews[qvLabelIdx].id || !quickViews[qvLabelIdx].id.startsWith('00B') || quickViews[qvLabelIdx].id.includes(' ')) {
                quickViews[qvLabelIdx].id = realId;
                quickViews[qvLabelIdx].url = `/lightning/o/${objectName}/list?filterName=${encodeURIComponent(realId)}`;
                viewsChanged = true;
              }
            }
          }
        }
      }

      // 3. Reconcile Orphaned Quick Views against Unclaimed Native Rows
      // If a view was renamed, its old name no longer matches any native row.
      if (rowsWithLabels.length > 0) {
        const orphanedQuickViews = [];
        quickViews.forEach((v, idx) => {
          if (!claimedQvIndices.has(idx)) {
            const existsInNative = rowsWithLabels.some((r) => r.label === v.name);
            if (!existsInNative) {
              orphanedQuickViews.push({ view: v, index: idx });
            }
          }
        });

        const unclaimedNativeRows = rowsWithLabels.filter(({ row, label }) => {
          const realId = extractListViewId(row);
          return !matchedNativeLabels.has(label) && (!realId || !matchedNativeIds.has(realId));
        });

        // If active view is in unclaimed native rows and we have orphaned quick views:
        if (activeView.label && orphanedQuickViews.length > 0) {
          const activeUnclaimed = unclaimedNativeRows.find((r) => r.label === activeView.label);
          if (activeUnclaimed) {
            const targetOrphan = orphanedQuickViews[0];
            const realId = extractListViewId(activeUnclaimed.row) || activeView.id || activeView.label;
            targetOrphan.view.id = realId;
            targetOrphan.view.name = activeUnclaimed.label;
            targetOrphan.view.url = `/lightning/o/${objectName}/list?filterName=${encodeURIComponent(realId)}`;
            viewsChanged = true;
            claimedQvIndices.add(targetOrphan.index);
            matchedNativeLabels.add(activeUnclaimed.label);
          }
        }

        // If 1-to-1 correspondence remains:
        if (orphanedQuickViews.length === 1 && unclaimedNativeRows.length === 1) {
          const targetOrphan = orphanedQuickViews[0];
          if (!claimedQvIndices.has(targetOrphan.index)) {
            const unclaimed = unclaimedNativeRows[0];
            const realId = extractListViewId(unclaimed.row) || unclaimed.label;
            targetOrphan.view.id = realId;
            targetOrphan.view.name = unclaimed.label;
            targetOrphan.view.url = `/lightning/o/${objectName}/list?filterName=${encodeURIComponent(realId)}`;
            viewsChanged = true;
          }
        }
      }

      if (viewsChanged) {
        saveQuickViews(objectName, quickViews);
      }

      return viewsChanged;
    }

    /**
     * Intercept and observe native Salesforce Rename List View modal
     */
    function setupRenameModalListener() {
      document.addEventListener(
        'click',
        (e) => {
          const targetEl = e.target && e.target.nodeType === 1 ? e.target : e.target?.parentElement;
          const btn = targetEl?.closest ? targetEl.closest('button, input[type="submit"]') : null;
          if (!btn) return;
          const btnTxt = (btn.innerText || btn.textContent || btn.value || '').trim().toLowerCase();
          if (btnTxt !== 'save' && btnTxt !== 'done') return;

          const modal = btn.closest('[role="dialog"], .slds-modal, .panelContent, .modal-container');
          if (!modal) return;

          const modalTitleEl = modal.querySelector('.slds-modal__header, h2, .title');
          const modalTitle = (modalTitleEl ? modalTitleEl.textContent : '').toLowerCase();
          const isRenameModal =
            modalTitle.includes('rename') ||
            modalTitle.includes('list view') ||
            modalTitle.includes('edit');

          if (!isRenameModal) return;

          const nameInput = modal.querySelector('input[type="text"].slds-input, input[name="name"], input[name="label"], input.slds-input');
          if (!nameInput || !nameInput.value) return;

          const newName = nameInput.value.trim();
          const objectName = getCurrentObjectName();
          if (!objectName) return;
          const active = getCurrentActiveListView(objectName);
          const oldName = active.label;

          if (newName && oldName && newName !== oldName) {
            const qvs = getQuickViews(objectName);
            let updated = false;
            qvs.forEach((v) => {
              if (v.name === oldName || (active.id && v.id === active.id)) {
                v.name = newName;
                if (active.id) {
                  v.id = active.id;
                  v.url = `/lightning/o/${objectName}/list?filterName=${encodeURIComponent(active.id)}`;
                }
                updated = true;
              }
            });
            if (updated) {
              saveQuickViews(objectName, qvs);
              refreshQuickViewsUI();
            }
          }
        },
        true
      );
    }

    let quickViewsHasInjectedDom = false;
    let quickViewsInteractionUntil = 0;

    function checkAndInjectQuickViews() {
      if (!isTopWindow) return;
      const _settings = getEnhancerSettings();
      if (_settings.modules && _settings.modules.quickViews === false) {
        if (!quickViewsHasInjectedDom) return;
        quickViewsHasInjectedDom = false;
        const existingWrapper = document.querySelector('.sf-quick-views-wrapper');
        if (existingWrapper) existingWrapper.remove();
        document.querySelectorAll('.sf-native-bookmark-btn').forEach((btn) => btn.remove());
        const qvStyle = document.getElementById('sf-quick-views-style');
        if (qvStyle) qvStyle.remove();
        if (typeof trackedShadowRoots !== 'undefined') {
          for (const sr of trackedShadowRoots) {
            try {
              const srWrapper = sr.querySelector ? sr.querySelector('.sf-quick-views-wrapper') : null;
              if (srWrapper) srWrapper.remove();
              sr.querySelectorAll ? sr.querySelectorAll('.sf-native-bookmark-btn').forEach((btn) => btn.remove()) : null;
              const srStyle = sr.querySelector ? sr.querySelector('#sf-quick-views-shadow-style') : null;
              if (srStyle) srStyle.remove();
            } catch (_) {}
          }
        }
        return;
      }
      const ctx = findListViewDropdownContext();
      if (!ctx || !ctx.objectName) return;

      quickViewsHasInjectedDom = true;

      const { popover, listContainer, itemWrapper, headerEl, objectName } = ctx;
      if (popover) {
        observeShadowRoot(popover);
      }

      ensureQuickViewsStylesInjected();

      isInternalDOMUpdate = true;
      try {
        const oldWrapper = document.querySelector('.sf-pinned-section-wrapper');
        if (oldWrapper) oldWrapper.remove();

        // 1. Scan dropdown rows
        const rowsWithLabels = findDropdownRows(popover, headerEl);

        // 2. Auto-sync renames and repair any invalid IDs
        syncAndReconcileQuickViews(objectName, popover, rowsWithLabels);

        // Re-read quickViews after sync so UI always displays latest
        const quickViews = getQuickViews(objectName);

        // 3. Inject and render Quick Views section (guarantee strictly 1 wrapper across the entire popover/document)
        const existingInPopover = popover.querySelectorAll ? Array.from(popover.querySelectorAll('.sf-quick-views-wrapper')) : [];
        const popoverRoot = popover.getRootNode ? popover.getRootNode() : null;
        const existingInRoot = (popoverRoot && popoverRoot !== document && popoverRoot.querySelectorAll)
          ? Array.from(popoverRoot.querySelectorAll('.sf-quick-views-wrapper'))
          : [];
        const existingInDoc = Array.from(document.querySelectorAll('.sf-quick-views-wrapper'));
        const allExisting = Array.from(new Set([...existingInPopover, ...existingInRoot, ...existingInDoc]));

        // Prune any wrapper that is invalid or is an ancestor of / equal to listContainer
        for (let i = allExisting.length - 1; i >= 0; i--) {
          const el = allExisting[i];
          if (!el || (listContainer && (el.contains(listContainer) || el === listContainer))) {
            try { el.remove(); } catch (_) {}
            allExisting.splice(i, 1);
          }
        }

        let quickWrapper = null;
        if (allExisting.length > 0) {
          const inContainer = allExisting.find((el) => listContainer && listContainer.contains(el));
          quickWrapper = inContainer || allExisting[0];
          for (let i = 0; i < allExisting.length; i++) {
            if (allExisting[i] !== quickWrapper) {
              try { allExisting[i].remove(); } catch (_) {}
            }
          }
        }

        if (listContainer) {
          let insertBeforeEl = (itemWrapper && itemWrapper.parentElement === listContainer) ? itemWrapper : listContainer.firstElementChild;
          if (insertBeforeEl === quickWrapper) {
            insertBeforeEl = quickWrapper.nextElementSibling;
          }
          if (insertBeforeEl && insertBeforeEl.parentElement !== listContainer) {
            insertBeforeEl = null;
          }

          try {
            if (!quickWrapper) {
              const isUl = listContainer.tagName === 'UL' || listContainer.tagName === 'OL';
              quickWrapper = document.createElement(isUl ? 'li' : 'div');
              quickWrapper.className = 'sf-quick-views-wrapper';
              quickWrapper.setAttribute('role', 'presentation');
              listContainer.insertBefore(quickWrapper, insertBeforeEl);
            } else if (quickWrapper.parentElement !== listContainer) {
              if (!quickWrapper.contains(listContainer) && listContainer !== quickWrapper) {
                listContainer.insertBefore(quickWrapper, insertBeforeEl);
              }
            }
            if (quickWrapper && quickWrapper.classList) {
              quickWrapper.classList.remove('slds-listbox__item');
            }
          } catch (insertErr) {
            console.warn('[Salesforce Enhancer] Could not insert quick views wrapper:', insertErr);
            return;
          }
          renderQuickViewsSection(quickWrapper, quickViews, objectName, popover);
        }

        // 4. Attach buttons strictly 1 per unique view entry
        attachNativeBookmarkButtons(rowsWithLabels, quickViews, objectName, popover);

        setupSearchInputFilter(popover, listContainer, objectName);
      } finally {
        isInternalDOMUpdate = false;
      }
    }

    function refreshQuickViewsUI() {
      const quickWrapper = document.querySelector('.sf-quick-views-wrapper');
      if (quickWrapper) {
        quickWrapper._lastSignature = null;
      }
      checkAndInjectQuickViews();
    }

    // Observer on DOM mutations ignoring internal updates and tab drag operations
    let checkScheduled = false;
    let quickViewsDebounceTimer = null;

    function scheduleQuickViewsCheck(delay = 50) {
      if (activeTabDragState || isInternalWorkspaceCall || isInternalDOMUpdate) return;
      clearTimeout(quickViewsDebounceTimer);
      quickViewsDebounceTimer = setTimeout(() => {
        if (!activeTabDragState && !isInternalWorkspaceCall && !isInternalDOMUpdate) {
          checkAndInjectQuickViews();
        }
      }, delay);
    }

    let pendingQvMutation = false;
    let pendingHeaderMutation = false;
    let pendingIframeMutation = false;

    function isHeaderRelatedNode(node) {
      if (!node || node.nodeType !== 1) return false;
      const cls = typeof node.className === 'string' ? node.className : '';
      if (
        cls.includes('oneConsoleNav') ||
        cls.includes('navexConsoleNav') ||
        cls.includes('appNavItems') ||
        cls.includes('slds-context-bar') ||
        cls.includes('tabsetHeader') ||
        cls.includes('tabBarItems') ||
        cls.includes('pinnedItems')
      ) {
        return true;
      }
      return Boolean(
        node.closest &&
        node.closest('.oneConsoleNav, .navexConsoleNav, .tabsetHeader.slds-context-bar, .slds-context-bar.slds-context-bar_tabs')
      );
    }

    function isListViewMutationNode(node) {
      if (!node || node.nodeType !== 1) return false;
      const tag = (node.tagName || '').toLowerCase();
      if (
        tag.includes('list-view') ||
        tag.includes('object-home') ||
        tag.includes('combobox') ||
        tag.includes('listbox')
      ) {
        return true;
      }
      const cls = typeof node.className === 'string' ? node.className.toLowerCase() : '';
      if (
        cls.includes('slds-dropdown') ||
        cls.includes('slds-listbox') ||
        cls.includes('listviewpicker')
      ) {
        return true;
      }
      const role = node.getAttribute ? node.getAttribute('role') : '';
      if (role === 'listbox' || role === 'option') return true;
      if (node.closest && node.closest('lst-list-view-picker, force-list-view-picker, lst-object-home, force-object-home')) {
        return true;
      }
      return Boolean(
        node.childElementCount > 0 &&
        node.querySelector &&
        node.querySelector('lst-list-view-picker, force-list-view-picker, .forceListViewPicker')
      );
    }

    if (isTopWindow) {
      dropdownObserver = new MutationObserver((mutations) => {
        if (isInternalDOMUpdate || activeTabDragState || isInternalWorkspaceCall) return;

        const qvActiveWindow = Date.now() < quickViewsInteractionUntil;

        for (let i = 0; i < mutations.length; i++) {
          const m = mutations[i];
          const added = m.addedNodes;
          if (!added || added.length === 0) continue;

          if (!pendingHeaderMutation && m.target && isHeaderRelatedNode(m.target)) {
            pendingHeaderMutation = true;
          }
          if (!pendingQvMutation && (qvActiveWindow || (m.target && isListViewMutationNode(m.target)))) {
            pendingQvMutation = true;
          }

          for (let j = 0; j < added.length; j++) {
            const n = added[j];
            if (n.nodeType !== 1) continue;
            if (n.classList?.contains('sf-native-bookmark-btn') || n.closest?.('.sf-quick-views-wrapper')) {
              continue;
            }
            if (!pendingIframeMutation) {
              if (n.tagName === 'IFRAME' || (n.childElementCount > 0 && n.querySelector && n.querySelector('iframe'))) {
                pendingIframeMutation = true;
              }
            }
            if (!pendingHeaderMutation && isHeaderRelatedNode(n)) {
              pendingHeaderMutation = true;
            }
            if (!pendingQvMutation && (qvActiveWindow || isListViewMutationNode(n))) {
              pendingQvMutation = true;
            }
          }
        }

        if (!pendingQvMutation && !pendingHeaderMutation && !pendingIframeMutation) return;
        if (checkScheduled) return;
        checkScheduled = true;
        requestAnimationFrame(() => {
          checkScheduled = false;
          const runQv = pendingQvMutation;
          const runHeader = pendingHeaderMutation;
          const runIframe = pendingIframeMutation;
          pendingQvMutation = false;
          pendingHeaderMutation = false;
          pendingIframeMutation = false;

          if (activeTabDragState || isInternalWorkspaceCall || isInternalDOMUpdate) return;
          if (runQv) {
            checkAndInjectQuickViews();
          }
          if (runHeader) {
            syncHomeIconNavContext();
          }
          if (runIframe) {
            const _s = getEnhancerSettings();
            const _activeTheme = (window.SFEThemes || SFEThemes)?.resolveActiveTheme(_s);
            if (_activeTheme && _activeTheme.isFullPalette) {
              syncStylesToSameOriginIframes();
            }
          }
        });
      });

      const targetToObserve = document.documentElement || document.body;
      if (targetToObserve) {
        try {
          dropdownObserver.observe(targetToObserve, { childList: true, subtree: true });
        } catch (_) {}
      }
      if (typeof trackedShadowRoots !== 'undefined') {
        pruneTrackedShadowRoots();
        for (const sr of trackedShadowRoots) {
          observeShadowRoot(sr);
        }
      }
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
          if (typeof trackedShadowRoots !== 'undefined') {
            pruneTrackedShadowRoots();
            for (const sr of trackedShadowRoots) {
              observeShadowRoot(sr);
            }
          }
          checkAndInjectQuickViews();
        });
      }
    }

    function isListViewOrSearchInteraction(e) {
      const path = typeof e.composedPath === 'function' ? e.composedPath() : [e.target];
      for (let i = 0; i < path.length && i < 15; i++) {
        const node = path[i];
        if (!node || node.nodeType !== 1) continue;
        const tag = (node.tagName || '').toLowerCase();
        const cls = typeof node.className === 'string' ? node.className.toLowerCase() : '';
        const title = (node.getAttribute?.('title') || node.getAttribute?.('aria-label') || '').toLowerCase();
        const placeholder = (node.getAttribute?.('placeholder') || '').toLowerCase();

        // Specific to the list view switcher dropdown/picker
        if (
          tag.includes('list-view-picker') ||
          tag.includes('forcelistviewpicker') ||
          cls.includes('forcelistviewpicker') ||
          cls.includes('listviewpicker') ||
          cls.includes('triggerlink') ||
          title.includes('select a list view') ||
          title.includes('search lists') ||
          placeholder.includes('search lists')
        ) {
          return 'listview';
        }

        // Search inputs/containers (global search, table search like "Search this list...", etc.)
        if (
          tag === 'input' ||
          tag.includes('search') ||
          cls.includes('search') ||
          placeholder.includes('search')
        ) {
          return 'search';
        }
      }
      return null;
    }

    // Targeted click & focus handlers (only run when interacting with list view pickers in top window)
    if (isTopWindow) {
      window.addEventListener(
        'click',
        (e) => {
          if (activeTabDragState) return;
          const interactionType = isListViewOrSearchInteraction(e);
          if (interactionType === 'listview') {
            quickViewsInteractionUntil = Date.now() + 1800;
            scheduleQuickViewsCheck(40);
            setTimeout(() => scheduleQuickViewsCheck(10), 180);
          }
        },
        true
      );

      window.addEventListener(
        'focusin',
        (e) => {
          if (activeTabDragState) return;
          const interactionType = isListViewOrSearchInteraction(e);
          if (interactionType === 'listview') {
            quickViewsInteractionUntil = Date.now() + 1800;
            scheduleQuickViewsCheck(40);
            setTimeout(() => scheduleQuickViewsCheck(10), 180);
          }
        },
        true
      );

      setupRenameModalListener();
    }

    // Listen for actions from extension popup / content script
    window.addEventListener('message', (event) => {
      try {
        if (!event.data) return;
        if (
          event.data.__sfEnhancerAction === 'linkInterceptorOpen' &&
          event.data.target &&
          (event.source === window || (event.origin && isAllowedSalesforceOrigin(event.origin)))
        ) {
          if (!isConsoleAppActive()) return;
          openTargetAsPrimaryTab(event.data.target, { focus: true });
          return;
        }
        if (
          (event.data.__sfEnhancerAction === 'settingsUpdated' || event.data.__sfAppearanceAction === 'applySettings') &&
          event.data.settings
        ) {
          const prev = cachedSettings;
          const s = normalizeSettings(event.data.settings);
          cachedSettings = s;
          const serialized = JSON.stringify(s);
          try {
            localStorage.setItem('sf_enhancer_settings', serialized);
            localStorage.setItem('sf_appearance_settings', serialized);
          } catch (_) {}
          try {
            if (document.documentElement) {
              document.documentElement.dataset.sfAppearance = serialized;
            }
          } catch (_) {}

          if (typeof applyTurboSettings === 'function') {
            applyTurboSettings(s);
          }
          if (typeof applyKnowledgeQuickAttachSettings === 'function') {
            applyKnowledgeQuickAttachSettings(s);
          }
          if (typeof applyRichTextCodeBlocksSettings === 'function') {
            applyRichTextCodeBlocksSettings(s);
          }
          scheduleAppearanceSettings(s);

          // Only re-scan Quick Views if Quick Views state changed or a Quick Views list is currently open
          const qvChanged = !prev || prev.modules?.quickViews !== s.modules?.quickViews;
          if (qvChanged || document.querySelector('.sf-quick-views-wrapper')) {
            refreshQuickViewsUI();
          }

          // Only re-scan Inspector Mods if custom plugins actually changed (never during theme switches!)
          const modsChanged =
            !prev ||
            prev.modules?.inspectorMods !== s.modules?.inspectorMods ||
            JSON.stringify(prev.inspectorMods) !== JSON.stringify(s.inspectorMods);
          if (modsChanged && typeof refreshInspectorMods === 'function') {
            refreshInspectorMods();
          }
        }
      } catch (_) {}
    });

    

    // Initial appearance settings apply
    applyAppearanceSettings(getEnhancerSettings());
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        for (const id of ['sf-theme-rules-style', 'sf-custom-appearance-style', 'sf-iframe-theme-style', 'sf-loading-appearance-style', 'sfe-turbo-style']) {
          const st = document.getElementById(id);
          if (st && document.head && st.parentNode !== document.head) {
            document.head.appendChild(st);
          }
        }
        applyAppearanceSettings(getEnhancerSettings());
      });
    }

    // Request fresh settings from extension storage in case localStorage was not primed
    window.postMessage({ __sfEnhancerAction: 'requestSettings', __sfAppearanceAction: 'requestSettings' }, '*');

    let cachedNativeTabIconColor = '';
    let homeIconWasApplied = false;

    function getTabIconColor() {
      try {
        const s = getEnhancerSettings();
        const activeTheme = (window.SFEThemes || SFEThemes)?.resolveActiveTheme(s);
        if (activeTheme && activeTheme.isFullPalette) {
          return activeTheme.textMuted || '#757575';
        }
      } catch (_) {}

      if (cachedNativeTabIconColor) return cachedNativeTabIconColor;

      try {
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
              cachedNativeTabIconColor = col;
              return col;
            }
          }
        }
        const navMenuSvg = document.querySelector('.oneConsoleNav .navMenu svg');
        if (navMenuSvg) {
          const col = window.getComputedStyle(navMenuSvg).fill;
          if (col && col !== 'none' && col !== 'transparent' && col !== 'rgba(0, 0, 0, 0)' &&
              col !== 'rgb(0, 0, 0)' && col !== 'rgb(24, 24, 24)') {
            cachedNativeTabIconColor = col;
            return col;
          }
        }
        for (const tab of otherTabs) {
          const text = tab.querySelector('.slds-truncate, a');
          if (text) {
            const cs = window.getComputedStyle(text);
            if (cs.color && cs.color !== 'rgb(0, 0, 0)' && cs.color !== 'rgb(24, 24, 24)' && cs.color !== '#000000' && cs.color !== '#181818') {
              cachedNativeTabIconColor = cs.color;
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

    let homeTabClickHint = null;

    function ensureConsoleHomeActiveStyle() {
      if (!isTopWindow || document.getElementById('sfe-console-home-active-style')) return;
      const st = document.createElement('style');
      st.id = 'sfe-console-home-active-style';
      st.textContent = `
        .oneConsoleNav > .appNavItems,
        .navexConsoleNav > .appNavItems {
          position: relative;
        }
        /* Native-theme fallback when custom themes are off: style Home tab as active & clear stale workspace tab highlight */
        html.sfe-home-tab-active:not([data-sfe-theme-mode]) .oneConsoleNav > .appNavItems,
        html.sfe-home-tab-active:not([data-sfe-theme-mode]) .navexConsoleNav > .appNavItems,
        html.sfe-home-tab-active:not([data-sfe-theme-mode]) .sf-home-unified-tab,
        html.sfe-home-tab-active:not([data-sfe-theme-mode]) .tabsetHeader .slds-context-bar__object-switcher,
        html.sfe-home-tab-active:not([data-sfe-theme-mode]) .slds-context-bar_tabs .slds-context-bar__object-switcher {
          background-color: var(--lwc-colorBackgroundAlt, #ffffff) !important;
          --sf-tab-icon-color: var(--lwc-colorTextDefault, #181818) !important;
        }
        html.sfe-home-tab-active:not([data-sfe-theme-mode]) .oneConsoleNav > .appNavItems::before,
        html.sfe-home-tab-active:not([data-sfe-theme-mode]) .navexConsoleNav > .appNavItems::before,
        html.sfe-home-tab-active:not([data-sfe-theme-mode]) .sf-home-unified-tab::before,
        html.sfe-home-tab-active:not([data-sfe-theme-mode]) .tabsetHeader .slds-context-bar__object-switcher::before,
        html.sfe-home-tab-active:not([data-sfe-theme-mode]) .slds-context-bar_tabs .slds-context-bar__object-switcher::before {
          content: "" !important;
          display: block !important;
          position: absolute !important;
          top: 0 !important;
          left: 0 !important;
          right: 0 !important;
          height: 3px !important;
          background-color: var(--sfe-accent, var(--lwc-brandNavigationBarActive, var(--lwc-brandPrimary, #0176d3))) !important;
          pointer-events: none !important;
          z-index: 3 !important;
        }
        html.sfe-home-tab-active:not([data-sfe-theme-mode]) .navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]) ul.tabBarItems > li.tabItem.slds-is-active,
        html.sfe-home-tab-active:not([data-sfe-theme-mode]) .navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]) ul.tabBarItems > li.tabItem.active,
        html.sfe-home-tab-active:not([data-sfe-theme-mode]) .navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]) ul.pinnedItems > li.tabItem.slds-is-active,
        html.sfe-home-tab-active:not([data-sfe-theme-mode]) .navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]) ul.pinnedItems > li.tabItem.active {
          background-color: transparent !important;
          font-weight: 400 !important;
        }
        html.sfe-home-tab-active:not([data-sfe-theme-mode]) .navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]) ul.tabBarItems > li.tabItem::before,
        html.sfe-home-tab-active:not([data-sfe-theme-mode]) .navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]) ul.tabBarItems > li.tabItem::after,
        html.sfe-home-tab-active:not([data-sfe-theme-mode]) .navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]) ul.pinnedItems > li.tabItem::before,
        html.sfe-home-tab-active:not([data-sfe-theme-mode]) .navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]) ul.pinnedItems > li.tabItem::after {
          display: none !important;
          content: none !important;
          background-color: transparent !important;
        }
        html.sfe-home-tab-active .navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]) ul.tabBarItems > li.tabItem,
        html.sfe-home-tab-active .navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]) ul.tabBarItems > li.tabItem a.tabHeader,
        html.sfe-home-tab-active .navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]) ul.pinnedItems > li.tabItem,
        html.sfe-home-tab-active .navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]) ul.pinnedItems > li.tabItem a.tabHeader {
          box-shadow: none !important;
          outline: none !important;
        }
      `;
      (document.head || document.documentElement).appendChild(st);
    }

    function computeIsConsoleHomeTabActive() {
      if (!isTopWindow || !isConsoleAppActive()) return false;
      const homeNav = document.querySelector(
        '.oneConsoleNav > .appNavItems, .navexConsoleNav > .appNavItems, .tabsetHeader .slds-context-bar__object-switcher, .slds-context-bar_tabs .slds-context-bar__object-switcher'
      );
      if (!homeNav) return false;

      // 1. Authoritative Home nav active marker (cleared immediately when any Pinned or Workspace tab is clicked)
      const selectedNav = document.querySelector(
        '.oneConsoleNav > .appNavItems > .selectedListItem, ' +
        '.navexConsoleNav > .appNavItems > .selectedListItem, ' +
        '.tabsetHeader .slds-context-bar__object-switcher, ' +
        '.slds-context-bar_tabs .slds-context-bar__object-switcher'
      );
      if (selectedNav && selectedNav.classList.contains('slds-is-active')) {
        return true;
      }

      // 2. Authoritative active Pinned or Workspace tab marker (ignores stale `.active` without `.slds-is-active` or `aria-selected="true"`)
      const primaryTabs = Array.from(
        document.querySelectorAll(
          '.navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]) ul.pinnedItems > li.tabItem:not(.sf-home-tab-item), ' +
          '.navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]) ul.tabBarItems > li.tabItem:not(.sf-home-tab-item)'
        )
      );
      const anyAuthoritativeTab = primaryTabs.some((li) => {
        if (li.classList.contains('slds-is-active')) return true;
        const tabAnchor = li.querySelector('a.tabHeader[aria-selected="true"]');
        return Boolean(tabAnchor);
      });
      if (anyAuthoritativeTab) {
        return false;
      }

      // 3. Brief click-transition hint before Aura finishes updating DOM classes
      if (homeTabClickHint && Date.now() < homeTabClickHint.until) {
        return homeTabClickHint.active;
      }

      // 4. Visible Workspace / Pinned panel check (.oneWorkspace.active has width > 0 only when a tab is open)
      const wsManagers = document.querySelectorAll('.navexWorkspaceManager, .oneWorkspaceManager');
      if (wsManagers.length > 0) {
        let anyVisibleWorkspace = false;
        for (const mgr of wsManagers) {
          if (mgr.classList.contains('slds-hide') || mgr.classList.contains('hidden')) continue;
          const mr = mgr.getBoundingClientRect();
          if (!mr || mr.width <= 0 || mr.height <= 0) continue;
          const panels = mgr.querySelectorAll('.oneWorkspace, .wsTabset, section.tabContent');
          if (panels.length === 0) {
            anyVisibleWorkspace = true;
            break;
          }
          for (const p of panels) {
            if (p.classList.contains('slds-hide') || p.classList.contains('hidden') || p.getAttribute('aria-hidden') === 'true') continue;
            const pr = p.getBoundingClientRect();
            if (pr && pr.width > 0 && pr.height > 0) {
              anyVisibleWorkspace = true;
              break;
            }
          }
          if (anyVisibleWorkspace) break;
        }
        return !anyVisibleWorkspace;
      }

      const path = String(location.pathname || '');
      if (/^\/lightning\/(?:o\/[^/]+\/(?:list|home)|page\/home)(?:\/|$)/i.test(path)) {
        return true;
      }
      return primaryTabs.length === 0;
    }

    function syncConsoleHomeActiveState() {
      if (!isTopWindow || !document.documentElement) return;
      try {
        ensureConsoleHomeActiveStyle();
        const homeActive = computeIsConsoleHomeTabActive();
        const root = document.documentElement;
        if (homeActive !== root.classList.contains('sfe-home-tab-active')) {
          root.classList.toggle('sfe-home-tab-active', homeActive);
        }
        if (homeActive) {
          const ae = document.activeElement;
          if (ae && ae.closest && ae.closest('.navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]) li.tabItem:not(.sf-home-tab-item)')) {
            try { ae.blur(); } catch (_) {}
          }
        }
      } catch (_) {}
    }

    function syncHomeIconNavContext() {
      if (!isTopWindow) return;
      syncConsoleHomeActiveState();
      try {
        const s = getEnhancerSettings();
        const shouldHide = (s.modules && s.modules.subtabs !== false) && !!(s.hideAppName || s.subtabs?.hideAppName);
        if (!shouldHide && !homeIconWasApplied) {
          try {
            if (document.documentElement) {
              document.documentElement.style.removeProperty('--sf-tab-icon-color');
            }
          } catch (_) {}
          return;
        }
        homeIconWasApplied = shouldHide;
        const candidates = findHomeCandidateElements();
        const tabIconColor = getTabIconColor();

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

    // Initial page load context sync (top window only)
    function syncPageContextPeriodically() {
      if (!isTopWindow) return;
      try {
        syncHomeIconNavContext();
        const objectName = getCurrentObjectName();
        if (objectName) {
          syncAndReconcileQuickViews(objectName, null, []);
        }
        if (typeof scheduleModDomScan === 'function' && getActiveInspectorMods().length > 0) {
          scheduleModDomScan(60);
        }
      } catch (_) {}
    }

    if (isTopWindow) {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', syncPageContextPeriodically);
      } else {
        syncPageContextPeriodically();
      }
      window.addEventListener('popstate', syncPageContextPeriodically);
      setTimeout(syncPageContextPeriodically, 600);
      setTimeout(syncPageContextPeriodically, 1800);

      // Instant Home tab vs Workspace tab focus state sync on clicks & SPA route changes
      document.addEventListener(
        'click',
        (e) => {
          if (!isConsoleAppActive()) return;
          const el = getElementFromTarget(e.target);
          if (!el || !el.closest) return;
          // Clicked Home tab link or selected an object from the Home/Object Switcher dropdown
          const inHomeLink = el.closest(
            '.oneConsoleNav > .appNavItems > .selectedListItem, ' +
            '.navexConsoleNav > .appNavItems > .selectedListItem, ' +
            '.sf-home-tab-link, ' +
            '.slds-context-bar__object-switcher > a'
          );
          const inNavMenuItem = el.closest(
            '.oneConsoleNav .navMenu [role="menuitem"], ' +
            '.oneConsoleNav .navMenu a.menuItem, ' +
            '.slds-context-bar__object-switcher [role="menuitem"]'
          );
          if (inHomeLink || inNavMenuItem) {
            homeTabClickHint = { active: true, until: Date.now() + 450 };
            syncConsoleHomeActiveState();
            setTimeout(syncConsoleHomeActiveState, 90);
            setTimeout(syncConsoleHomeActiveState, 480);
            return;
          }
          // Clicked an outer Pinned or Workspace tab (excluding close button or tab dropdown)
          const wsTabLi = el.closest(
            '.navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]) ul.pinnedItems > li.tabItem:not(.sf-home-tab-item), ' +
            '.navexConsoleTabContainer:not([aria-label="Active Workspace Subtabs"]) ul.tabBarItems > li.tabItem:not(.sf-home-tab-item)'
          );
          if (wsTabLi && !el.closest('button, .close, .sfe-kb-tab-action, .uiMenuList, .slds-dropdown')) {
            homeTabClickHint = { active: false, until: Date.now() + 450 };
            syncConsoleHomeActiveState();
            setTimeout(syncConsoleHomeActiveState, 90);
            setTimeout(syncConsoleHomeActiveState, 480);
          }
        },
        true
      );

      try {
        for (const fnName of ['pushState', 'replaceState']) {
          const orig = history[fnName];
          if (typeof orig === 'function' && !orig._sfeWrapped) {
            const wrapped = function () {
              const res = orig.apply(this, arguments);
              try {
                homeTabClickHint = null;
                syncConsoleHomeActiveState();
                setTimeout(syncConsoleHomeActiveState, 60);
                if (typeof scheduleKbUiRefresh === 'function') scheduleKbUiRefresh(90);
                if (typeof hasConfiguredInspectorMods === 'function' && hasConfiguredInspectorMods() && typeof scheduleModDomScan === 'function') {
                  scheduleModDomScan(60);
                }
              } catch (_) {}
              return res;
            };
            wrapped._sfeWrapped = true;
            history[fnName] = wrapped;
          }
        }
      } catch (_) {}
    }

    // =========================================================================
    // COMPOSABLE DECLARATIVE PLUGIN ENGINE v2 (.sfe.json, schemaVersion: 2)
    // Executes declarative JSON plugin definitions with zero eval() or dynamic JS.
    // =========================================================================
    const modAuraCapture = { token: null, context: null };
    const modTargetCaches = new Map(); // pluginId -> Map<recordId, ctx>
    const modParentCaches = new Map(); // pluginId -> Map<contextId, { targetId, cachedAt }>
    const modInFlight = new Map(); // `${pluginId}:${recordId}` -> Promise
    const modParentInFlight = new Map(); // `${pluginId}:${contextId}` -> Promise
    const modErrorMap = new Map(); // `${pluginId}:${id}` -> { error, cachedAt }
    const modExpandedScopes = new Set();
    const modPendingQueue = [];
    let modActiveFetches = 0;
    const MOD_MAX_CONCURRENT = 3;
    const MOD_CACHE_TTL_MS = 10 * 60 * 1000;
    const MOD_PARENT_TTL_MS = 25 * 1000;
    const MOD_PARENT_NULL_TTL_MS = 4 * 1000;
    const MOD_ERROR_TTL_MS = 10 * 1000;
    const SFE_CACHE_VERSION = 'v2';

    let modMutationInvalidateTimer1 = null;
    let modMutationInvalidateTimer2 = null;
    function scheduleModMutationRefresh() {
      const doInvalidate = () => {
        for (const pMap of modParentCaches.values()) {
          for (const [k, entry] of pMap.entries()) {
            if (entry) entry.cachedAt = 0;
          }
        }
        // Stale-while-revalidate: refresh cached targets in place without blanking mounted UI
        const activeById = new Map(getActiveInspectorMods().map((m) => [m.id, m]));
        for (const [modId, tMap] of modTargetCaches.entries()) {
          const plugin = activeById.get(modId);
          if (plugin) {
            for (const targetId of Array.from(tMap.keys())) {
              refreshModTargetDataInPlace(plugin, targetId);
            }
          } else {
            tMap.clear();
          }
        }
        modErrorMap.clear();
        if (typeof scheduleModDomScan === 'function') scheduleModDomScan(50);
      };
      if (modMutationInvalidateTimer1) clearTimeout(modMutationInvalidateTimer1);
      if (modMutationInvalidateTimer2) clearTimeout(modMutationInvalidateTimer2);
      modMutationInvalidateTimer1 = setTimeout(() => {
        modMutationInvalidateTimer1 = null;
        doInvalidate();
      }, 900);
      modMutationInvalidateTimer2 = setTimeout(() => {
        modMutationInvalidateTimer2 = null;
        doInvalidate();
      }, 2400);
    }

    function getModError(key) {
      const entry = modErrorMap.get(key);
      if (!entry) return null;
      if (Date.now() - entry.cachedAt >= MOD_ERROR_TTL_MS) {
        modErrorMap.delete(key);
        return null;
      }
      return entry.error;
    }

    const SFE_DEFAULT_ICON_SVG =
      'M832 160H168c-40 0-72 32-72 72v536c0 40 32 72 72 72h664c40 0 72-32 72-72V232c0-40-32-72-72-72zM300 320h400c18 0 32 14 32 32s-14 32-32 32H300c-18 0-32-14-32-32s14-32 32-32zm0 148h400c18 0 32 14 32 32s-14 32-32 32H300c-18 0-32-14-32-32s14-32 32-32zm0 148h260c18 0 32 14 32 32s-14 32-32 32H300c-18 0-32-14-32-32s14-32 32-32z';

    let hadActiveInspectorMods = false;

    function hasConfiguredInspectorMods() {
      if (!isTopWindow) return false;
      const s = cachedSettings || getEnhancerSettings();
      const mods = s && s.inspectorMods && Array.isArray(s.inspectorMods.mods) ? s.inspectorMods.mods : null;
      return Boolean(mods && mods.some((m) => m && m.enabled !== false && m.schemaVersion === 2));
    }

    function extractModAuraAuthFromBody(rawBody) {
      if (!isTopWindow || typeof rawBody !== 'string') return;
      // Always capture aura.token & aura.context once (O(1) boolean check thereafter) so early boot XHRs
      // aren't missed before extension storage sync finishes hydrating inspectorMods.
      if ((!modAuraCapture.token || !modAuraCapture.context) && rawBody.includes('aura.token=')) {
        try {
          const params = new URLSearchParams(rawBody);
          const t = params.get('aura.token');
          const c = params.get('aura.context');
          if (t && t.includes('.')) modAuraCapture.token = t;
          if (c && c.startsWith('{')) modAuraCapture.context = c;
        } catch (_) {}
      }
      if (!hasConfiguredInspectorMods()) return;
      // Invalidate plugin caches whenever Salesforce saves/updates/creates/deletes a record or attaches/detaches an article
      if (/ACTION(?:\$|%24)(?:updateRecord|createRecord|deleteRecord|saveRecord|attachArticle|detachArticle)/i.test(rawBody)) {
        scheduleModMutationRefresh();
      }
    }

    try {
      const origXhrOpen = XMLHttpRequest.prototype.open;
      XMLHttpRequest.prototype.open = function (method, url) {
        try {
          const rawUrl = typeof url === 'string' ? url : (url && typeof url.toString === 'function' ? url.toString() : '');
          this._sfeRawUrl = rawUrl;
          this._sfeMethod = typeof method === 'string' ? method.toUpperCase() : 'GET';
          this._sfeReqUrl = rawUrl.includes('/aura') ? rawUrl : '';
          this._sfeIsRecordApiUrl = /\/aura\b|\/ui-api\/records\b|\/sobjects\b/i.test(rawUrl);
          this._sfeRespRawCache = undefined;
          this._sfeRespTransformedCache = undefined;
          this._sfeRespJsonTransformed = false;
        } catch (_) {}
        return origXhrOpen.apply(this, arguments);
      };

      const origXhrSend = XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.send = function (body) {
        let nextBody = body;
        try {
          if (typeof transformOutgoingRichTextBody === 'function') {
            nextBody = transformOutgoingRichTextBody(body, this._sfeRawUrl || '');
          }
          if (typeof nextBody === 'string') {
            extractModAuraAuthFromBody(nextBody);
            if (typeof onKbAuraXhrSend === 'function') {
              onKbAuraXhrSend(this, nextBody);
            }
            if (typeof sfeAttachCaseArticleXhrHarvester === 'function') {
              sfeAttachCaseArticleXhrHarvester(this, nextBody);
            }
          }
        } catch (_) {}
        if (nextBody !== body) {
          return origXhrSend.call(this, nextBody);
        }
        return origXhrSend.apply(this, arguments);
      };

      const xhrRespTextDesc = Object.getOwnPropertyDescriptor(XMLHttpRequest.prototype, 'responseText');
      if (xhrRespTextDesc && typeof xhrRespTextDesc.get === 'function' && xhrRespTextDesc.configurable) {
        const origGetRespText = xhrRespTextDesc.get;
        Object.defineProperty(XMLHttpRequest.prototype, 'responseText', {
          configurable: true,
          enumerable: xhrRespTextDesc.enumerable,
          get: function () {
            const raw = origGetRespText.call(this);
            try {
              if (
                this._sfeIsRecordApiUrl &&
                this.readyState === 4 &&
                typeof raw === 'string' &&
                (raw.includes('code') || raw.includes('`')) &&
                typeof transformIncomingRichTextResponseText === 'function'
              ) {
                if (this._sfeRespRawCache === raw) {
                  return this._sfeRespTransformedCache;
                }
                const transformed = transformIncomingRichTextResponseText(raw);
                this._sfeRespRawCache = raw;
                this._sfeRespTransformedCache = transformed;
                return transformed;
              }
            } catch (_) {}
            return raw;
          }
        });
      }

      const xhrRespDesc = Object.getOwnPropertyDescriptor(XMLHttpRequest.prototype, 'response');
      if (xhrRespDesc && typeof xhrRespDesc.get === 'function' && xhrRespDesc.configurable) {
        const origGetResp = xhrRespDesc.get;
        Object.defineProperty(XMLHttpRequest.prototype, 'response', {
          configurable: true,
          enumerable: xhrRespDesc.enumerable,
          get: function () {
            const raw = origGetResp.call(this);
            try {
              if (this._sfeIsRecordApiUrl && this.readyState === 4) {
                const rType = this.responseType || '';
                if ((rType === '' || rType === 'text') && typeof raw === 'string' && (raw.includes('code') || raw.includes('`'))) {
                  if (typeof transformIncomingRichTextResponseText === 'function') {
                    if (this._sfeRespRawCache === raw) {
                      return this._sfeRespTransformedCache;
                    }
                    const transformed = transformIncomingRichTextResponseText(raw);
                    this._sfeRespRawCache = raw;
                    this._sfeRespTransformedCache = transformed;
                    return transformed;
                  }
                } else if (
                  rType === 'json' &&
                  raw &&
                  typeof raw === 'object' &&
                  !this._sfeRespJsonTransformed &&
                  typeof transformIncomingRecordFieldsInObject === 'function' &&
                  typeof isRichTextCodeBlocksEnabled === 'function' &&
                  isRichTextCodeBlocksEnabled()
                ) {
                  this._sfeRespJsonTransformed = true;
                  transformIncomingRecordFieldsInObject(raw, 0);
                }
              }
            } catch (_) {}
            return raw;
          }
        });
      }
    } catch (_) {}

    try {
      const origFetch = window.fetch;
      if (typeof origFetch === 'function') {
        window.fetch = function (input, init) {
          let nextInit = init;
          let urlStr = '';
          let isRecordApi = false;
          try {
            urlStr = typeof input === 'string' ? input : (input && input.url ? String(input.url) : '');
            isRecordApi = /\/aura\b|\/ui-api\/records\b|\/sobjects\b/i.test(urlStr);
            if (init && init.body !== undefined && typeof transformOutgoingRichTextBody === 'function') {
              const transformedBody = transformOutgoingRichTextBody(init.body, urlStr);
              if (transformedBody !== init.body) {
                nextInit = Object.assign({}, init, { body: transformedBody });
              }
            }
            if (nextInit && typeof nextInit.body === 'string') {
              extractModAuraAuthFromBody(nextInit.body);
            }
            const method = (nextInit && nextInit.method ? String(nextInit.method) : (input && input.method ? String(input.method) : 'GET')).toUpperCase();
            if ((method === 'PATCH' || method === 'POST' || method === 'DELETE') && /\/ui-api\/records\b/i.test(urlStr)) {
              scheduleModMutationRefresh();
            }
          } catch (_) {}

          const fetchPromise = nextInit !== init
            ? origFetch.call(this, input, nextInit)
            : origFetch.apply(this, arguments);

          try {
            const rawFetchBody = nextInit && typeof nextInit.body === 'string' ? nextInit.body : '';
            if (
              rawFetchBody &&
              typeof sfeShouldHarvestCaseArticleTraffic === 'function' &&
              sfeShouldHarvestCaseArticleTraffic(urlStr, rawFetchBody)
            ) {
              fetchPromise
                .then((res) => {
                  if (res && typeof res.clone === 'function') {
                    res
                      .clone()
                      .text()
                      .then((txt) => {
                        if (typeof sfeHarvestCaseArticlesFromAuraExchange === 'function') {
                          sfeHarvestCaseArticlesFromAuraExchange(rawFetchBody, txt);
                        }
                      })
                      .catch(() => {});
                  }
                })
                .catch(() => {});
            }
          } catch (_) {}

          if (
            isRecordApi &&
            typeof isRichTextCodeBlocksEnabled === 'function' &&
            isRichTextCodeBlocksEnabled() &&
            typeof transformIncomingRichTextResponseText === 'function'
          ) {
            return fetchPromise.then(async (res) => {
              try {
                if (!res || !res.clone || !isRichTextCodeBlocksEnabled()) return res;
                const ct = (res.headers && res.headers.get && res.headers.get('content-type')) || '';
                if (ct && !/json|javascript|text/i.test(ct)) return res;
                const rawText = await res.clone().text();
                if (!rawText || (!rawText.includes('code') && !rawText.includes('`'))) return res;
                const nextText = transformIncomingRichTextResponseText(rawText);
                if (nextText !== rawText) {
                  return new Response(nextText, {
                    status: res.status,
                    statusText: res.statusText,
                    headers: res.headers
                  });
                }
              } catch (_) {}
              return res;
            });
          }

          return fetchPromise;
        };
      }
    } catch (_) {}

    function resolveModAuraAuth() {
      let token = modAuraCapture.token;
      let context = modAuraCapture.context;
      const pageA = window.$A;

      if ((!token || !context) && pageA) {
        if (!token && pageA.clientService) {
          try {
            for (const k of Object.getOwnPropertyNames(pageA.clientService)) {
              const v = pageA.clientService[k];
              if (typeof v === 'string' && v.startsWith('eyJ') && v.includes('..')) {
                token = v;
                modAuraCapture.token = v;
                break;
              }
            }
          } catch (_) {}
        }
        if (!context && typeof pageA.getContext === 'function') {
          try {
            const ctxObj = pageA.getContext();
            if (ctxObj) {
              let fwuid = '';
              try {
                const scripts = document.querySelectorAll('script[src*="/auraFW/javascript/"]');
                for (const s of scripts) {
                  const m = (s.getAttribute('src') || '').match(/\/auraFW\/javascript\/([^/]+)\//);
                  if (m && m[1]) {
                    fwuid = m[1];
                    break;
                  }
                }
              } catch (_) {}
              if (!fwuid) {
                for (const k of Object.getOwnPropertyNames(ctxObj)) {
                  const v = ctxObj[k];
                  if (
                    typeof v === 'string' &&
                    v.length > 20 &&
                    v.length < 120 &&
                    /^[A-Za-z0-9_=-]+$/.test(v) &&
                    v !== 'PROD' &&
                    v !== 'one:one'
                  ) {
                    fwuid = v;
                    break;
                  }
                }
              }
              const loadedPlain = {};
              if (ctxObj.loaded && typeof ctxObj.loaded === 'object') {
                for (const k of Object.keys(ctxObj.loaded)) {
                  if (typeof ctxObj.loaded[k] === 'string') loadedPlain[k] = ctxObj.loaded[k];
                }
              }
              context = JSON.stringify({
                mode: typeof ctxObj.mode === 'string' ? ctxObj.mode : 'PROD',
                fwuid,
                app: 'one:one',
                loaded: loadedPlain,
                dn: [],
                globals: {},
                uad: true
              });
              modAuraCapture.context = context;
            }
          } catch (_) {}
        }
      }
      return { token, context };
    }

    async function modAuraCall(descriptor, params, callingDescriptor = 'UNKNOWN') {
      const { token, context } = resolveModAuraAuth();
      if (!token || !context) {
        throw new Error('Aura session token/context not ready yet');
      }
      const message = JSON.stringify({
        actions: [{ id: '1;a', descriptor, callingDescriptor: callingDescriptor || 'UNKNOWN', params }]
      });
      const body = new URLSearchParams({
        message,
        'aura.context': context,
        'aura.pageURI': location.pathname + location.search,
        'aura.token': token
      });
      const res = await window.fetch(new URL('/aura?r=1', location.origin).href, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
        body: body.toString()
      });
      if (!res.ok) throw new Error(`Aura HTTP ${res.status}`);
      const json = await res.json();
      const action = json && json.actions && json.actions[0];
      if (!action || action.state !== 'SUCCESS') {
        const errMsg =
          (action && action.error && action.error[0] && action.error[0].message) ||
          `Aura state ${action ? action.state : 'UNKNOWN'}`;
        throw new Error(errMsg);
      }
      return action.returnValue;
    }

    // -------------------------------------------------------------------------
    // CaseArticles Composite Resolver (GraphQL + Live /aura Harvester + DOM)
    // Salesforce's RelatedListUiController (UI API) rejects `CaseArticles`; this
    // org-agnostic fallback resolves attached Case articles reliably across
    // GraphQL, native Lightning Knowledge / Related List Aura traffic, and DOM.
    // -------------------------------------------------------------------------
    let modCaseArticlesGqlUnsupported = false;
    const modCaseArticleState = new Map(); // caseKey15 -> { ids: Set<string>, minCount: number }

    function sfeNormCaseKey15(id) {
      if (!id || typeof id !== 'string') return '';
      const m = id.trim().match(/^(500[a-zA-Z0-9]{12})/);
      return m ? m[1] : '';
    }

    function sfeGetCaseArticleBucket(caseId, createIfMissing = false) {
      const k = sfeNormCaseKey15(caseId);
      if (!k) return null;
      let b = modCaseArticleState.get(k);
      if (!b && createIfMissing) {
        b = { ids: new Set(), minCount: 0 };
        modCaseArticleState.set(k, b);
      }
      return b || null;
    }

    function sfeCanonicalArticleKey(rawId) {
      const id = String(rawId || '').trim();
      if (!id) return '';
      if (typeof kbMetaById !== 'undefined' && kbMetaById && kbMetaById.has(id)) {
        const meta = kbMetaById.get(id);
        if (meta && meta.knowledgeArticleId) return meta.knowledgeArticleId;
      }
      return id;
    }

    function sfeRecordCaseArticleHit(caseId, rawArtId) {
      const b = sfeGetCaseArticleBucket(caseId, true);
      const key = sfeCanonicalArticleKey(rawArtId);
      if (!b || !key) return false;
      const before = Math.max(b.ids.size, b.minCount);
      b.ids.add(key);
      return Math.max(b.ids.size, b.minCount) !== before;
    }

    function sfeRemoveCaseArticleHit(caseId, rawArtId) {
      if (typeof kbAttachedByCase !== 'undefined' && kbAttachedByCase) {
        const k15 = sfeNormCaseKey15(caseId);
        for (const [cid, set] of kbAttachedByCase.entries()) {
          if (sfeNormCaseKey15(cid) === k15 && set) {
            if (rawArtId) {
              set.delete(String(rawArtId).trim());
              set.delete(sfeCanonicalArticleKey(rawArtId));
            } else {
              set.clear();
            }
          }
        }
      }
      const b = sfeGetCaseArticleBucket(caseId, false);
      if (!b) return false;
      const before = Math.max(b.ids.size, b.minCount);
      if (rawArtId) {
        const raw = String(rawArtId).trim();
        b.ids.delete(raw);
        b.ids.delete(sfeCanonicalArticleKey(raw));
      } else {
        b.ids.clear();
      }
      if (b.minCount > b.ids.size) {
        b.minCount = Math.max(0, b.minCount - 1);
      }
      return Math.max(b.ids.size, b.minCount) !== before;
    }

    function sfeRecordCaseArticleCount(caseId, count, isExact = false) {
      if (typeof count !== 'number' || !Number.isFinite(count) || count < 0) return false;
      const b = sfeGetCaseArticleBucket(caseId, true);
      if (!b) return false;
      const before = Math.max(b.ids.size, b.minCount);
      if (isExact && count === 0) {
        b.ids.clear();
        b.minCount = 0;
      } else if (isExact) {
        b.minCount = count;
      } else if (count > b.minCount) {
        b.minCount = count;
      }
      return Math.max(b.ids.size, b.minCount) !== before;
    }

    function sfeGetKnownCaseArticleCount(caseId) {
      const b = sfeGetCaseArticleBucket(caseId, false);
      return b ? Math.max(b.ids.size, b.minCount) : 0;
    }

    function sfeBuildSynthesizedCaseArticleRecords(caseId) {
      const b = sfeGetCaseArticleBucket(caseId, false);
      if (!b) return [];
      const keys = Array.from(b.ids);
      const total = Math.max(keys.length, b.minCount);
      const out = [];
      for (let i = 0; i < total; i++) {
        const key = keys[i] || `synthesized-ca-${i + 1}`;
        const isKa0 = /^ka0/i.test(key);
        const isKa1 = /^ka1/i.test(key);
        const meta = typeof kbMetaById !== 'undefined' && kbMetaById ? kbMetaById.get(key) : null;
        const ka0 = isKa0 ? key : (meta && meta.knowledgeArticleId) || (isKa1 ? key : '');
        const ka1 = isKa1 ? key : (meta && meta.kavId) || ka0;
        const recId = /^03g/i.test(key) ? key : `03g000000000${String(i + 1).padStart(3, '0')}AAA`;
        out.push({
          id: recId,
          fields: {
            Id: { value: recId },
            CaseId: { value: caseId },
            KnowledgeArticleId: { value: ka0 || recId },
            KnowledgeArticleVersionId: { value: ka1 || ka0 || recId }
          }
        });
      }
      return out;
    }

    function sfePluginUsesCaseArticles(plugin) {
      if (!plugin || !Array.isArray(plugin.data)) return [];
      return plugin.data
        .filter((s) => s && s.type === 'relatedList' && String(s.relatedListId || '').toLowerCase() === 'casearticles')
        .map((s) => s.id)
        .filter(Boolean);
    }

    const modLastCaseArticleSyncedCount = new Map(); // `${modId}:${targetId}` -> last refreshed knownCount

    function refreshModTargetDataInPlace(plugin, targetId) {
      if (!plugin || !targetId) return null;
      const baseKey = `${plugin.id}:${targetId}`;
      const refreshKey = `${plugin.id}:refresh:${targetId}`;
      if (modInFlight.has(baseKey) || modInFlight.has(refreshKey)) {
        return modInFlight.get(refreshKey) || modInFlight.get(baseKey);
      }
      const p = executePluginPipelineUncached(plugin, targetId)
        .then((data) => {
          getModTargetCache(plugin.id).set(targetId, data);
          saveModTargetCache(plugin.id);
          modErrorMap.delete(baseKey);
          scheduleModDomScan(30);
          return data;
        })
        .catch(() => null)
        .finally(() => {
          modInFlight.delete(refreshKey);
        });
      modInFlight.set(refreshKey, p);
      return p;
    }

    function sfeInvalidateCaseArticlePluginsIfDrifted(caseIdOrKey15) {
      const key15 = sfeNormCaseKey15(caseIdOrKey15);
      if (!key15 || !hasConfiguredInspectorMods()) return;
      const knownCount = sfeGetKnownCaseArticleCount(key15);
      const activeMods = getActiveInspectorMods();

      for (const mod of activeMods) {
        const stepIds = sfePluginUsesCaseArticles(mod);
        if (!stepIds.length) continue;
        const cacheMap = modTargetCaches.get(mod.id);
        if (!cacheMap) continue;
        for (const [targetId, ctx] of Array.from(cacheMap.entries())) {
          if (sfeNormCaseKey15(targetId) !== key15) continue;
          const drifted = stepIds.some((sid) => {
            const arr = ctx && Array.isArray(ctx[sid]) ? ctx[sid] : null;
            return arr !== null && arr.length !== knownCount;
          });
          if (!drifted) {
            modLastCaseArticleSyncedCount.set(`${mod.id}:${targetId}`, knownCount);
            continue;
          }
          const syncKey = `${mod.id}:${targetId}`;
          if (modLastCaseArticleSyncedCount.get(syncKey) === knownCount) continue;
          modLastCaseArticleSyncedCount.set(syncKey, knownCount);
          // Revalidate in background while keeping current UI mounted (zero blank flicker or eviction loop!)
          refreshModTargetDataInPlace(mod, targetId);
        }
      }
    }

    function sfeShouldHarvestCaseArticleTraffic(url, rawBody) {
      if (!isTopWindow || typeof rawBody !== 'string') return false;
      if (!String(url || '').includes('/aura') && !rawBody.includes('aura.token=')) return false;
      if (rawBody.includes('SfeCaseArticles')) return false;
      return /CaseArticle|KbResultStencil|AssistantSuggestions|ScopedResults|RelatedList|attachArticle|detachArticle/i.test(
        `${url || ''} ${rawBody}`
      );
    }

    function sfeAttachCaseArticleXhrHarvester(xhr, rawBody) {
      const url = (xhr && (xhr._sfeReqUrl || xhr._sfeRawUrl)) || '';
      if (!sfeShouldHarvestCaseArticleTraffic(url, rawBody)) return;
      try {
        xhr.addEventListener(
          'load',
          () => {
            try {
              if (xhr.status >= 200 && xhr.status < 300 && typeof xhr.responseText === 'string') {
                sfeHarvestCaseArticlesFromAuraExchange(rawBody, xhr.responseText);
              }
            } catch (_) {}
          },
          { once: true }
        );
      } catch (_) {}
    }

    function sfeFindIdByPrefixInObject(obj, prefixRe, depth = 0) {
      if (!obj || depth > 4) return '';
      if (typeof obj === 'string') {
        const m = obj.match(prefixRe);
        return m ? m[1] : '';
      }
      if (Array.isArray(obj)) {
        for (const it of obj) {
          const hit = sfeFindIdByPrefixInObject(it, prefixRe, depth + 1);
          if (hit) return hit;
        }
        return '';
      }
      if (typeof obj === 'object') {
        for (const v of Object.values(obj)) {
          const hit = sfeFindIdByPrefixInObject(v, prefixRe, depth + 1);
          if (hit) return hit;
        }
      }
      return '';
    }

    function sfeHarvestCaseArticlesFromAuraExchange(rawBody, rawResponseText) {
      if (typeof rawBody !== 'string' || typeof rawResponseText !== 'string') return;
      let msgStr = '';
      try {
        msgStr = new URLSearchParams(rawBody).get('message') || '';
      } catch (_) {}
      if (!msgStr) return;

      let reqMsg;
      let resMsg;
      try {
        reqMsg = JSON.parse(msgStr);
        let cleaned = rawResponseText.trim();
        if (cleaned.startsWith('while(1);')) cleaned = cleaned.slice(9);
        resMsg = JSON.parse(cleaned);
      } catch (_) {
        return;
      }

      const reqById = new Map();
      for (const a of (reqMsg && reqMsg.actions) || []) {
        if (a && a.id) reqById.set(a.id, a);
      }

      const CASE_ID_RE = /(?:^|\/|\b)(500[a-zA-Z0-9]{12,15})(?:\b|\/|$)/;
      const KA_ID_RE = /(?:^|\/|\b)(ka[01][a-zA-Z0-9]{12,15})(?:\b|\/|$)/i;
      const touchedCases = new Set();

      for (const resAct of (resMsg && resMsg.actions) || []) {
        if (!resAct || resAct.state !== 'SUCCESS') continue;
        const reqAct = reqById.get(resAct.id);
        const desc = String((reqAct && reqAct.descriptor) || '');
        const params = (reqAct && reqAct.params) || {};
        const reqCaseId = sfeFindIdByPrefixInObject(
          [params.caseId, params.parentRecordId, params.targetEntityId, params.contextId, params.recordId, params],
          CASE_ID_RE
        );
        const reqArtId = sfeFindIdByPrefixInObject(
          [params.articleId, params.kavId, params.knowledgeArticleId, params.recordId, params],
          KA_ID_RE
        );

        if (/detachArticle/i.test(desc) && reqCaseId) {
          if (sfeRemoveCaseArticleHit(reqCaseId, reqArtId)) touchedCases.add(sfeNormCaseKey15(reqCaseId));
          continue;
        }
        if (/attachArticle/i.test(desc) && reqCaseId) {
          if (sfeRecordCaseArticleHit(reqCaseId, reqArtId || 'attached-via-action')) {
            touchedCases.add(sfeNormCaseKey15(reqCaseId));
          }
          continue;
        }
        if (/getStencilRowActions|KbResultStencil/i.test(desc) && reqCaseId) {
          let rvJson = '';
          try { rvJson = JSON.stringify(resAct.returnValue || ''); } catch (_) {}
          if (/DetachKnowledgeArticleVersion|DetachArticle/i.test(rvJson)) {
            if (sfeRecordCaseArticleHit(reqCaseId, reqArtId || `stencil-${resAct.id}`)) {
              touchedCases.add(sfeNormCaseKey15(reqCaseId));
            }
          } else if (reqArtId && /AttachKnowledgeArticleVersion|AttachArticle/i.test(rvJson)) {
            if (sfeRemoveCaseArticleHit(reqCaseId, reqArtId)) {
              touchedCases.add(sfeNormCaseKey15(reqCaseId));
            }
          }
        }

        const walkRv = (node, depth) => {
          if (!node || typeof node !== 'object' || depth > 7) return;
          if (Array.isArray(node)) {
            for (const item of node) walkRv(item, depth + 1);
            return;
          }

          // 1. RelatedList metadata / summary / records for CaseArticles
          const rlId = String(node.relatedListId || node.relatedListApiName || '');
          if (rlId.toLowerCase() === 'casearticles') {
            const cid = sfeFindIdByPrefixInObject(node, CASE_ID_RE) || reqCaseId;
            if (cid) {
              if (typeof node.count === 'number') {
                if (sfeRecordCaseArticleCount(cid, node.count, !node.hasMore)) {
                  touchedCases.add(sfeNormCaseKey15(cid));
                }
              }
              if (Array.isArray(node.records)) {
                for (const r of node.records) {
                  const aid =
                    sfeFindIdByPrefixInObject(r, KA_ID_RE) ||
                    (r && (r.id || r.Id)) ||
                    '';
                  if (aid && sfeRecordCaseArticleHit(cid, aid)) {
                    touchedCases.add(sfeNormCaseKey15(cid));
                  }
                }
              }
            }
          }

          // 2. Direct CaseArticle SObject records (keyPrefix `03g`)
          const recId = typeof (node.id || node.Id) === 'string' ? String(node.id || node.Id) : '';
          const apiName = String(node.apiName || node.sobjectType || (node.attributes && node.attributes.type) || '');
          if (apiName === 'CaseArticle' || /^03g[a-zA-Z0-9]{12,15}$/.test(recId)) {
            const cid = sfeFindIdByPrefixInObject(node.fields || node, CASE_ID_RE) || reqCaseId;
            const aid = sfeFindIdByPrefixInObject(node.fields || node, KA_ID_RE) || recId;
            if (cid && aid && sfeRecordCaseArticleHit(cid, aid)) {
              touchedCases.add(sfeNormCaseKey15(cid));
            }
          }

          // 3. Knowledge suggestion / search item with attached boolean flag
          if (
            reqCaseId &&
            (node.isAttached === true || node.isAttachedToCase === true || node.attachedToCase === true)
          ) {
            const aid = sfeFindIdByPrefixInObject(node, KA_ID_RE);
            if (aid && sfeRecordCaseArticleHit(reqCaseId, aid)) {
              touchedCases.add(sfeNormCaseKey15(reqCaseId));
            }
          }

          for (const val of Object.values(node)) {
            if (val && typeof val === 'object') walkRv(val, depth + 1);
          }
        };

        walkRv(resAct.returnValue, 0);
      }

      for (const k15 of touchedCases) {
        sfeInvalidateCaseArticlePluginsIfDrifted(k15);
      }
    }

    function sfeHarvestCaseArticlesFromDom(caseId) {
      const key15 = sfeNormCaseKey15(caseId);
      if (!key15 || !document.body) return 0;

      // Sync any articles recorded in Knowledge Quick Attach's kbAttachedByCase map
      if (typeof kbAttachedByCase !== 'undefined' && kbAttachedByCase) {
        for (const [cid, set] of kbAttachedByCase.entries()) {
          if (sfeNormCaseKey15(cid) === key15 && set) {
            for (const aid of set) sfeRecordCaseArticleHit(caseId, aid);
          }
        }
      }

      const KA_IN_STR_RE = /(ka[01][a-zA-Z0-9]{12,15})/i;
      const CASE_IN_STR_RE = /(500[a-zA-Z0-9]{12,15})/;

      forEachModRoot((root) => {
        if (!root || !root.querySelectorAll) return;

        // 1. Related List Quick Links & Card Headers pointing to CaseArticles (e.g. `Articles (2)` or `Articles (3+)`)
        const rlLinks = root.querySelectorAll('a[href*="CaseArticles"]');
        for (const a of rlLinks) {
          if (isModElementInInactiveWorkspace(a)) continue;
          const href = a.getAttribute('href') || '';
          const hrefCase = href.match(CASE_IN_STR_RE);
          const ownerCase = hrefCase ? hrefCase[1] : readContextRecordIdByPrefix(a, '500');
          if (sfeNormCaseKey15(ownerCase) !== key15) continue;

          const textPool = `${a.textContent || ''} ${(a.parentElement && a.parentElement.textContent) || ''}`;
          const countMatch = textPool.match(/\((\d+)(\+)?\)/);
          if (countMatch) {
            sfeRecordCaseArticleCount(caseId, parseInt(countMatch[1], 10), !countMatch[2]);
          }
        }

        // 2. Knowledge Sidebar / Results Rows marked as attached to the active Case
        const attachedIndicators = root.querySelectorAll(
          'button[title="Article attached"], span[title="Article attached"], [aria-label="Article attached"], ' +
            '[class*="-actionMenuItem-DetachKnowledgeArticleVersion"], a[title="Detach Article"], button[title="Detach Article"]'
        );
        for (const ind of attachedIndicators) {
          if (isModElementInInactiveWorkspace(ind)) continue;
          const ownerCase = readContextRecordIdByPrefix(ind, '500');
          if (sfeNormCaseKey15(ownerCase) !== key15) continue;

          const row =
            (ind.closest &&
              ind.closest(
                '.kbResultStencilItemContainer, article, li, tr, [data-recordid], [data-record-id]'
              )) ||
            ind.parentElement ||
            ind;

          let artId = '';
          const classHit = String(ind.className || '').match(KA_IN_STR_RE);
          if (classHit) artId = classHit[1];
          if (!artId && row && row.querySelector) {
            const lookup = row.querySelector(
              'force-lookup[data-recordid], [data-recordid^="ka"], [data-record-id^="ka"], a[href*="/ka0"], a[href*="/ka1"]'
            );
            if (lookup) {
              artId =
                lookup.getAttribute('data-recordid') ||
                lookup.getAttribute('data-record-id') ||
                (lookup.getAttribute('href') || '').match(KA_IN_STR_RE)?.[1] ||
                '';
            }
          }
          if (!artId) {
            artId = `dom-attached-${getModHostUid(row, true) || 'row'}`;
          }
          sfeRecordCaseArticleHit(caseId, artId);
        }
      });

      return sfeGetKnownCaseArticleCount(caseId);
    }

    async function modFetchCaseArticlesComposite(caseId, pageSize = 100) {
      const domCount = sfeHarvestCaseArticlesFromDom(caseId);

      if (!modCaseArticlesGqlUnsupported && /^500[a-zA-Z0-9]{12,15}$/.test(String(caseId || ''))) {
        const safeId = String(caseId).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
        const gql = `query SfeCaseArticles { uiapi { query { CaseArticle(where: { CaseId: { eq: "${safeId}" } }, first: ${pageSize}) { edges { node { Id KnowledgeArticleId { value } KnowledgeArticleVersionId { value } } } } } } }`;
        const gqlDescriptors = [
          'aura://RecordUiController/ACTION$executeGraphQL',
          'aura://GraphqlController/ACTION$executeGraphql'
        ];
        let gqlSucceeded = false;
        for (const desc of gqlDescriptors) {
          try {
            const rv = await modAuraCall(desc, {
              queryInput: { operationName: 'SfeCaseArticles', query: gql, variables: {} }
            });
            if (rv && Array.isArray(rv.errors) && rv.errors.length > 0) {
              continue;
            }
            const conn = rv?.data?.uiapi?.query?.CaseArticle || rv?.uiapi?.query?.CaseArticle;
            if (conn && Array.isArray(conn.edges)) {
              if (conn.edges.length === 0 && domCount > 0) {
                // GraphQL returned 0 rows even though the page DOM / Aura traffic shows attached articles;
                // disable GraphQL for CaseArticles and union with harvested records instead of wiping them!
                modCaseArticlesGqlUnsupported = true;
                break;
              }
              gqlSucceeded = true;
              for (const edge of conn.edges) {
                const n = edge && edge.node;
                if (!n || !n.Id) continue;
                const ka0 = n.KnowledgeArticleId?.value || '';
                const ka1 = n.KnowledgeArticleVersionId?.value || ka0;
                sfeRecordCaseArticleHit(caseId, ka0 || ka1 || n.Id);
              }
              break;
            }
          } catch (_) {}
        }
        if (!gqlSucceeded) {
          modCaseArticlesGqlUnsupported = true;
        }
      }

      return sfeBuildSynthesizedCaseArticleRecords(caseId);
    }

    async function modFetchRelatedRecords(parentRecordId, relatedListId, fields, pageSize = 100) {
      if (String(relatedListId || '').trim().toLowerCase() === 'casearticles') {
        return modFetchCaseArticlesComposite(parentRecordId, pageSize);
      }
      const res = await modAuraCall('aura://RelatedListUiController/ACTION$postRelatedListRecords', {
        parentRecordId,
        relatedListId,
        listRecordsQuery: {
          fields: Array.isArray(fields) ? fields : [],
          includeColumnLabels: false,
          optionalFields: [],
          pageSize,
          sortBy: [],
          where: ''
        }
      });
      return (res && res.records) || [];
    }

    function readAuraFieldPath(fieldsObj, path, useDisplayValue = false) {
      if (!fieldsObj || !path) return null;
      if (fieldsObj[path] && typeof fieldsObj[path] === 'object' && ('value' in fieldsObj[path] || 'displayValue' in fieldsObj[path])) {
        return useDisplayValue
          ? fieldsObj[path].displayValue ?? fieldsObj[path].value
          : fieldsObj[path].value ?? fieldsObj[path].displayValue;
      }
      const parts = String(path).split('.');
      let cur = fieldsObj;
      for (let i = 0; i < parts.length; i++) {
        if (!cur || typeof cur !== 'object') return null;
        const entry = cur[parts[i]];
        if (!entry) return null;
        if (i === parts.length - 1) {
          if (typeof entry === 'object' && ('value' in entry || 'displayValue' in entry)) {
            return useDisplayValue ? entry.displayValue ?? entry.value : entry.value ?? entry.displayValue;
          }
          return entry;
        }
        cur = (entry.value && entry.value.fields) || entry.fields || entry;
      }
      return null;
    }

    function flattenAuraFields(fieldsObj) {
      const out = {};
      if (!fieldsObj || typeof fieldsObj !== 'object') return out;
      for (const [key, entry] of Object.entries(fieldsObj)) {
        if (!entry || typeof entry !== 'object') {
          out[key] = entry;
          continue;
        }
        if (entry.value && typeof entry.value === 'object' && entry.value.fields) {
          out[key] = flattenAuraFields(entry.value.fields);
          if (entry.value.id) out[key].id = entry.value.id;
          if (entry.displayValue != null) out[`${key}__display`] = entry.displayValue;
        } else {
          out[key] = entry.value !== undefined ? entry.value : entry.displayValue ?? null;
          if (entry.displayValue != null) out[`${key}__display`] = entry.displayValue;
        }
      }
      return out;
    }

    function flattenAuraRecord(rec, fieldMap) {
      const rawFields = (rec && rec.fields) || {};
      const flat = flattenAuraFields(rawFields);
      if (rec && rec.id && !flat.id) flat.id = rec.id;
      if (rec && rec.id && !flat.Id) flat.Id = rec.id;
      if (fieldMap && typeof fieldMap === 'object') {
        for (const [alias, spec] of Object.entries(fieldMap)) {
          if (typeof spec === 'string') {
            flat[alias] = readAuraFieldPath(rawFields, spec, false);
          } else if (spec && typeof spec === 'object') {
            let val = null;
            if (Array.isArray(spec.paths)) {
              for (const p of spec.paths) {
                const candidate = readAuraFieldPath(rawFields, p, !!spec.display);
                if (candidate !== null && candidate !== undefined && candidate !== '') {
                  val = candidate;
                  break;
                }
              }
            } else if (spec.path) {
              val = readAuraFieldPath(rawFields, spec.path, !!spec.display);
            }
            if ((val === null || val === undefined || val === '') && spec.fallbackPath) {
              val = readAuraFieldPath(rawFields, spec.fallbackPath, spec.fallbackDisplay !== false);
            }
            if ((val === null || val === undefined || val === '') && spec.default !== undefined) {
              val = spec.default;
            }
            flat[alias] = val;
          }
        }
      }
      return flat;
    }

    function qualifyAuraFields(objectApiName, fields) {
      if (!Array.isArray(fields)) return [];
      const seen = new Set();
      const out = [];
      for (const raw of fields) {
        if (typeof raw !== 'string') continue;
        const f = raw.trim();
        if (!f) continue;
        const qualified = objectApiName && !f.startsWith(`${objectApiName}.`) ? `${objectApiName}.${f}` : f;
        if (!seen.has(qualified)) {
          seen.add(qualified);
          out.push(qualified);
        }
      }
      return out;
    }

    // -------------------------------------------------------------------------
    // Safe Path Resolution, Formatting, Interpolation & Condition Engine
    // -------------------------------------------------------------------------
    function getModLocalTodayIso() {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    function sfeFormatLocalIsoDate(d) {
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    function sfeParseDateSafe(raw) {
      if (raw === null || raw === undefined || raw === '') return null;
      if (raw instanceof Date) return Number.isNaN(raw.getTime()) ? null : raw;
      const s = String(raw).trim();
      if (!s) return null;
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
        const dLocal = new Date(`${s}T00:00:00`);
        return Number.isNaN(dLocal.getTime()) ? null : dLocal;
      }
      // Normalize Salesforce +0000 timezone offsets without colon (e.g. 2026-12-31T02:15:00.000+0000)
      const norm = s.replace(/([+-]\d{2})(\d{2})$/, '$1:$2');
      const d = new Date(norm);
      return Number.isNaN(d.getTime()) ? null : d;
    }

    function sfeToLocalIsoDate(raw) {
      if (raw === null || raw === undefined || raw === '') return '';
      const s = String(raw).trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
      const d = sfeParseDateSafe(s);
      return d ? sfeFormatLocalIsoDate(d) : s.slice(0, 10);
    }

    function diffModDaysIso(laterIso, earlierIso) {
      if (!laterIso || !earlierIso) return null;
      const s1 = sfeToLocalIsoDate(laterIso);
      const s2 = sfeToLocalIsoDate(earlierIso);
      const a = new Date(`${s1}T00:00:00`);
      const b = new Date(`${s2}T00:00:00`);
      if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return null;
      return Math.round((a.getTime() - b.getTime()) / 86400000);
    }

    function countModBizDaysIso(targetIso, todayIso, opts) {
      if (!targetIso || !todayIso) return null;
      const sTarget = sfeToLocalIsoDate(targetIso);
      const sToday = sfeToLocalIsoDate(todayIso);
      const dTarget = new Date(`${sTarget}T00:00:00`);
      const dToday = new Date(`${sToday}T00:00:00`);
      if (Number.isNaN(dTarget.getTime()) || Number.isNaN(dToday.getTime())) return null;
      const includeToday = !opts || opts.includeToday !== false;
      const sign = dTarget.getTime() < dToday.getTime() ? -1 : 1;
      const start = sign < 0 ? new Date(dTarget) : new Date(dToday);
      const end = sign < 0 ? new Date(dToday) : new Date(dTarget);
      if (!includeToday) {
        start.setDate(start.getDate() + 1);
      }
      let count = 0;
      const cur = new Date(start);
      while (cur <= end) {
        const dow = cur.getDay();
        if (dow !== 0 && dow !== 6) count++;
        cur.setDate(cur.getDate() + 1);
      }
      let res = opts && opts.abs ? count : count * sign;
      if (opts && typeof opts.min === 'number' && res < opts.min) {
        res = opts.min;
      }
      return res;
    }

    function sfeResolvePath(scope, path) {
      if (!scope || !path || typeof path !== 'string') return undefined;
      const trimmed = path.trim();
      if (!trimmed) return undefined;
      if (trimmed in scope) return scope[trimmed];
      const parts = trimmed.split('.');
      let cur = scope;
      for (let i = 0; i < parts.length; i++) {
        if (cur === null || cur === undefined) return undefined;
        const seg = parts[i];
        if (seg === '__proto__' || seg === 'constructor' || seg === 'prototype') return undefined;
        cur = cur[seg];
      }
      return cur;
    }

    function sfeUnquotePipeArg(raw) {
      if (typeof raw !== 'string' || raw.length < 2) return raw;
      const first = raw[0];
      const last = raw[raw.length - 1];
      if ((first === "'" && last === "'") || (first === '"' && last === '"')) {
        return raw.slice(1, -1);
      }
      return raw;
    }

    function sfeIsSafeRegexPattern(pattern, maxLen = 512) {
      if (typeof pattern !== 'string' || pattern.length === 0 || pattern.length > maxLen) return false;
      // Reject common nested-quantifier catastrophic backtracking shapes such as (a+)+ or (.*)*
      if (/\([^()]*[+*][^()]*\)[+*?]/.test(pattern)) return false;
      return true;
    }

    function sfeApplySinglePipe(val, rawPipeExpr) {
      const pipeExpr = String(rawPipeExpr || '');
      if (!pipeExpr.trim()) return val;
      const colonIdx = pipeExpr.indexOf(':');
      const fmt = (colonIdx >= 0 ? pipeExpr.slice(0, colonIdx) : pipeExpr).trim().toLowerCase();
      const rawArg = colonIdx >= 0 ? pipeExpr.slice(colonIdx + 1) : '';
      const arg = sfeUnquotePipeArg(rawArg);

      if (fmt === 'default') {
        const isEmpty =
          val === null ||
          val === undefined ||
          val === '' ||
          (Array.isArray(val) && val.length === 0);
        return isEmpty ? arg : val;
      }
      if (fmt === 'count') {
        return Array.isArray(val) ? val.length : 0;
      }
      if (val === null || val === undefined || val === '') return '';

      if (fmt === 'trim') return String(val).trim();
      if (fmt === 'upper') return String(val).toUpperCase();
      if (fmt === 'lower') return String(val).toLowerCase();
      if (fmt === 'truncate') {
        const maxLen = parseInt(arg.trim(), 10);
        const s = String(val);
        return Number.isFinite(maxLen) && maxLen > 0 && s.length > maxLen ? `${s.slice(0, maxLen)}…` : s;
      }
      if (fmt === 'date') {
        return sfeToLocalIsoDate(val);
      }
      if (fmt === 'datetime') {
        const d = sfeParseDateSafe(val);
        if (!d) return String(val);
        try {
          return new Intl.DateTimeFormat(undefined, {
            dateStyle: 'short',
            timeStyle: 'short'
          }).format(d);
        } catch (_) {
          return `${sfeFormatLocalIsoDate(d)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        }
      }
      if (fmt === 'currency') {
        const n = Number(val);
        if (Number.isFinite(n)) {
          try {
            return new Intl.NumberFormat(undefined, {
              style: 'currency',
              currency: arg.trim() || 'USD',
              maximumFractionDigits: 0
            }).format(n);
          } catch (_) {
            return `$${n.toLocaleString()}`;
          }
        }
        return String(val);
      }
      if (fmt === 'number') {
        const n = Number(val);
        if (!Number.isFinite(n)) return String(val);
        const decRaw = arg.trim();
        if (decRaw !== '') {
          const dec = parseInt(decRaw, 10);
          if (Number.isFinite(dec) && dec >= 0 && dec <= 20) {
            return n.toLocaleString(undefined, {
              minimumFractionDigits: dec,
              maximumFractionDigits: dec
            });
          }
        }
        return n.toLocaleString();
      }
      if (fmt === 'join') {
        const sep = colonIdx >= 0 && arg !== '' ? arg : ', ';
        return Array.isArray(val)
          ? val.filter((x) => x !== null && x !== undefined && x !== '').join(sep)
          : String(val);
      }
      if (fmt === 'replace') {
        const sepIdx = rawArg.indexOf(':');
        const search = sfeUnquotePipeArg(sepIdx >= 0 ? rawArg.slice(0, sepIdx) : rawArg);
        const replacement = sfeUnquotePipeArg(sepIdx >= 0 ? rawArg.slice(sepIdx + 1) : '');
        if (!search) return String(val);
        return String(val).split(search).join(replacement);
      }
      return val;
    }

    function sfeFormatValue(val, fmtExpr) {
      if (fmtExpr) {
        const pipes = String(fmtExpr)
          .split(/ ?(?<!\|)\|(?!\|) ?/)
          .filter((p) => p.trim().length > 0);
        let cur = val;
        for (const p of pipes) {
          cur = sfeApplySinglePipe(cur, p);
        }
        if (cur === null || cur === undefined) return '';
        if (Array.isArray(cur)) return cur.join(', ');
        return String(cur);
      }
      if (val === null || val === undefined) return '';
      if (Array.isArray(val)) return val.join(', ');
      return String(val);
    }

    function sfeInterpolate(template, scope) {
      if (template === null || template === undefined) return '';
      const str = String(template);
      if (!str.includes('{{')) return str;
      return str.replace(/\{\{([^}]+?)\}\}/g, (_, rawInner) => {
        const rawExpr =
          rawInner.startsWith(' ') && rawInner.endsWith(' ') && rawInner.length >= 2
            ? rawInner.slice(1, -1)
            : rawInner.replace(/^\s+/, '');
        // Split chained format pipes (single `|`, not `||`), consuming at most one padding space around `|`
        const segments = rawExpr.split(/ ?(?<!\|)\|(?!\|) ?/);
        const exprPart = (segments[0] || '').trim();
        const fmtPart = segments.length > 1 ? segments.slice(1).join(' | ') : '';
        const candidates = exprPart.split('||').map((s) => s.trim()).filter(Boolean);
        let val = undefined;
        for (const p of candidates) {
          const v = sfeResolvePath(scope, p);
          if (v !== null && v !== undefined && v !== '') {
            val = v;
            break;
          }
        }
        return sfeFormatValue(val, fmtPart);
      });
    }

    function sfeInterpolateDeep(obj, scope) {
      if (typeof obj === 'string') return sfeInterpolate(obj, scope);
      if (Array.isArray(obj)) return obj.map((v) => sfeInterpolateDeep(v, scope));
      if (obj && typeof obj === 'object') {
        const out = {};
        for (const [k, v] of Object.entries(obj)) {
          out[k] = sfeInterpolateDeep(v, scope);
        }
        return out;
      }
      return obj;
    }

    function sfeIsPresent(val) {
      if (val === null || val === undefined || val === '') return false;
      if (Array.isArray(val)) return val.length > 0;
      return true;
    }

    function sfeEvalCondition(cond, scope) {
      if (cond === null || cond === undefined) return true;
      if (typeof cond === 'boolean') return cond;
      if (typeof cond !== 'object') return !!cond;
      if (Array.isArray(cond.all)) return cond.all.every((c) => sfeEvalCondition(c, scope));
      if (Array.isArray(cond.any)) return cond.any.some((c) => sfeEvalCondition(c, scope));
      if (cond.not !== undefined) return !sfeEvalCondition(cond.not, scope);

      const actual = sfeResolvePath(scope, cond.path);
      const expected = cond.valuePath !== undefined ? sfeResolvePath(scope, cond.valuePath) : cond.value;
      const op = String(cond.op || 'exists').toLowerCase();

      if (op === 'exists') return sfeIsPresent(actual);
      if (op === 'empty') return !sfeIsPresent(actual);
      if (op === 'istrue') return actual === true;
      if (op === 'isfalse') return !actual;
      if (op === 'eq' || op === 'neq') {
        let equal;
        if (cond.ignoreCase && typeof actual === 'string' && typeof expected === 'string') {
          equal = actual.toLowerCase() === expected.toLowerCase();
        } else {
          equal = actual === expected;
        }
        return op === 'eq' ? equal : !equal;
      }
      if (op === 'gt' || op === 'gte' || op === 'lt' || op === 'lte') {
        if (actual === null || actual === undefined || expected === null || expected === undefined || actual === '' || expected === '') {
          return false;
        }
        const na = Number(actual);
        const nb = Number(expected);
        const cmp =
          typeof actual !== 'boolean' && typeof expected !== 'boolean' && Number.isFinite(na) && Number.isFinite(nb)
            ? na - nb
            : String(actual).localeCompare(String(expected));
        if (op === 'gt') return cmp > 0;
        if (op === 'gte') return cmp >= 0;
        if (op === 'lt') return cmp < 0;
        return cmp <= 0;
      }
      if (op === 'in' || op === 'notin') {
        const list = Array.isArray(expected) ? expected : [];
        const hit = cond.ignoreCase && typeof actual === 'string'
          ? list.some((v) => typeof v === 'string' && v.toLowerCase() === actual.toLowerCase())
          : list.includes(actual);
        return op === 'in' ? hit : !hit;
      }
      if (op === 'contains' || op === 'notcontains') {
        let hit = false;
        if (Array.isArray(actual)) {
          hit = actual.includes(expected);
        } else if (actual !== null && actual !== undefined && expected !== null && expected !== undefined) {
          const aStr = String(actual);
          const eStr = String(expected);
          hit = cond.caseSensitive ? aStr.includes(eStr) : aStr.toLowerCase().includes(eStr.toLowerCase());
        }
        return op === 'contains' ? hit : !hit;
      }
      if (op === 'regex') {
        if (actual === null || actual === undefined || !expected) return false;
        try {
          return new RegExp(String(expected), cond.caseSensitive ? '' : 'i').test(String(actual));
        } catch (_) {
          return false;
        }
      }
      if (op === 'hasall') {
        const arr = Array.isArray(actual) ? actual : [];
        const req = Array.isArray(expected) ? expected : [];
        return req.length > 0 && req.every((k) => arr.includes(k));
      }
      if (op === 'hasany') {
        const arr = Array.isArray(actual) ? actual : [];
        const req = Array.isArray(expected) ? expected : [];
        return req.some((k) => arr.includes(k));
      }
      return false;
    }

    // -------------------------------------------------------------------------
    // Composable Data Pipeline Executor
    // -------------------------------------------------------------------------
    function sfeClassifyDateBucket(item, cfg, today) {
      const startDate = sfeResolvePath(item, cfg.startDateField || 'StartDate') || null;
      const endDate = sfeResolvePath(item, cfg.endDateField || 'EndDate') || null;
      const st = String(sfeResolvePath(item, cfg.statusField || 'Status') || '').toLowerCase();
      const sNorm = startDate ? String(startDate).slice(0, 10) : null;
      const eNorm = endDate ? String(endDate).slice(0, 10) : null;
      const inWindow = !!(sNorm && eNorm && sNorm <= today && eNorm >= today);
      let bucket = 'EXPIRED';
      if (st === 'active' || (inWindow && st !== 'expired')) bucket = 'ACTIVE';
      else if (sNorm && sNorm > today && st !== 'expired') bucket = 'UPCOMING';
      const refDate = bucket === 'UPCOMING' ? sNorm : eNorm;
      const daysRemaining = refDate ? diffModDaysIso(refDate, today) : null;
      const soonDays = typeof cfg.soonDays === 'number' ? cfg.soonDays : 30;
      const isExpiringSoon = bucket === 'ACTIVE' && typeof daysRemaining === 'number' && daysRemaining >= 0 && daysRemaining <= soonDays;
      return { dateBucket: bucket, startDate: sNorm, endDate: eNorm, daysRemaining, isExpiringSoon };
    }

    function sfeSortArray(arr, sortSpec, scope) {
      if (!Array.isArray(arr) || !Array.isArray(sortSpec) || !sortSpec.length) return arr;
      return arr.slice().sort((a, b) => {
        for (const s of sortSpec) {
          if (!s) continue;
          let rankMap = s.rankMap || null;
          if (!rankMap && Array.isArray(s.conditionalRankMaps)) {
            for (const crm of s.conditionalRankMaps) {
              if (!crm.when || sfeEvalCondition(crm.when, scope)) {
                rankMap = crm.rankMap || null;
                break;
              }
            }
          }
          const va = sfeResolvePath(a, s.field);
          const vb = sfeResolvePath(b, s.field);
          let cmp = 0;
          if (rankMap) {
            const ra = rankMap[va] ?? 999;
            const rb = rankMap[vb] ?? 999;
            cmp = ra - rb;
          } else {
            const missingA = va === null || va === undefined || va === '';
            const missingB = vb === null || vb === undefined || vb === '';
            if (missingA && missingB) cmp = 0;
            else if (missingA) cmp = 1;
            else if (missingB) cmp = -1;
            else {
              const na = Number(va);
              const nb = Number(vb);
              if (typeof va !== 'boolean' && typeof vb !== 'boolean' && Number.isFinite(na) && Number.isFinite(nb)) {
                cmp = na - nb;
              } else {
                cmp = String(va).localeCompare(String(vb));
              }
            }
          }
          if (cmp !== 0) {
            return String(s.dir || 'asc').toLowerCase() === 'desc' ? -cmp : cmp;
          }
        }
        return 0;
      });
    }

    function sfeEvalComputeOp(spec, ctx, currentObj) {
      const scope = Object.assign({}, ctx, currentObj ? { _self: currentObj } : null);
      if (!spec || typeof spec !== 'object') return spec;
      const op = spec.op;

      const getFilteredList = () => {
        const raw = sfeResolvePath(scope, spec.from);
        if (!Array.isArray(raw)) return [];
        if (!spec.where) return raw;
        return raw.filter((item) => sfeEvalCondition(spec.where, Object.assign({}, scope, { item })));
      };

      if (op === 'count') {
        return getFilteredList().length;
      }
      if (op === 'sum' || op === 'min' || op === 'max' || op === 'first' || op === 'last') {
        const list = getFilteredList();
        const vals = spec.field
          ? list.map((item) => sfeResolvePath(item, spec.field)).filter((v) => v !== null && v !== undefined && v !== '')
          : list.filter((v) => v !== null && v !== undefined && v !== '');
        if (!vals.length) return spec.default !== undefined ? spec.default : null;
        if (op === 'first') return vals[0];
        if (op === 'last') return vals[vals.length - 1];
        if (op === 'sum') return vals.reduce((acc, v) => acc + (Number(v) || 0), 0);
        const allNum = vals.every((v) => typeof v !== 'boolean' && Number.isFinite(Number(v)));
        if (allNum) {
          const nums = vals.map(Number);
          return op === 'min' ? Math.min(...nums) : Math.max(...nums);
        }
        const sorted = vals.map(String).sort();
        return op === 'min' ? sorted[0] : sorted[sorted.length - 1];
      }
      if (op === 'unique' || op === 'uniqueJoin') {
        const list = getFilteredList();
        const set = new Set();
        for (const item of list) {
          const v = spec.field ? sfeResolvePath(item, spec.field) : item;
          if (spec.flatten && Array.isArray(v)) {
            for (const sub of v) {
              if (sub !== null && sub !== undefined && sub !== '') set.add(sub);
            }
          } else if (v !== null && v !== undefined && v !== '') {
            set.add(v);
          }
        }
        const arr = Array.from(set);
        return op === 'unique' ? arr : arr.join(spec.sep !== undefined ? spec.sep : ', ');
      }
      if (op === 'daysFromToday') {
        const rawDate = sfeResolvePath(scope, spec.path);
        return rawDate ? diffModDaysIso(rawDate, ctx.$today) : null;
      }
      if (op === 'bizDaysFromToday') {
        const rawDate = sfeResolvePath(scope, spec.path);
        return rawDate ? countModBizDaysIso(rawDate, ctx.$today, spec) : null;
      }
      if (op === 'hoursFromNow') {
        const rawDate = sfeResolvePath(scope, spec.path);
        const d = sfeParseDateSafe(rawDate);
        if (!d) return null;
        let hrs = (d.getTime() - Date.now()) / 3600000;
        if (spec.abs) hrs = Math.abs(hrs);
        const dec = typeof spec.decimals === 'number' && spec.decimals >= 0 && spec.decimals <= 8 ? spec.decimals : 2;
        const factor = Math.pow(10, dec);
        return Math.round(hrs * factor) / factor;
      }
      if (op === 'dateDiff') {
        const startRaw = spec.startPath !== undefined ? sfeResolvePath(scope, spec.startPath) : (spec.start ?? ctx.$today);
        const endRaw = spec.endPath !== undefined ? sfeResolvePath(scope, spec.endPath) : (spec.end ?? ctx.$today);
        if (!startRaw || !endRaw) return null;
        const unit = String(spec.unit || 'days').toLowerCase();
        if (unit === 'bizdays') {
          return countModBizDaysIso(endRaw, startRaw, spec);
        }
        if (unit === 'hours') {
          const dStart = sfeParseDateSafe(startRaw);
          const dEnd = sfeParseDateSafe(endRaw);
          if (!dStart || !dEnd) return null;
          let hrs = (dEnd.getTime() - dStart.getTime()) / 3600000;
          if (spec.abs) hrs = Math.abs(hrs);
          const dec = typeof spec.decimals === 'number' && spec.decimals >= 0 && spec.decimals <= 8 ? spec.decimals : 2;
          const factor = Math.pow(10, dec);
          return Math.round(hrs * factor) / factor;
        }
        let days = diffModDaysIso(endRaw, startRaw);
        if (days !== null && spec.abs) days = Math.abs(days);
        return days;
      }
      if (op === 'formatDate') {
        const rawDate = spec.path ? sfeResolvePath(scope, spec.path) : spec.value;
        if (rawDate === null || rawDate === undefined || rawDate === '') return '';
        const s = String(rawDate).trim();
        const style = String(spec.style || 'iso').toLowerCase();
        if (style === 'iso') {
          return sfeToLocalIsoDate(s);
        }
        const d = sfeParseDateSafe(s);
        if (!d) return s;
        if (style === 'short') {
          try {
            return new Intl.DateTimeFormat(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric'
            }).format(d);
          } catch (_) {
            return sfeFormatLocalIsoDate(d);
          }
        }
        if (style === 'relative') {
          if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
            const days = diffModDaysIso(s, ctx.$today || getModLocalTodayIso());
            if (days === 0) return 'today';
            if (days === 1) return 'tomorrow';
            if (days === -1) return 'yesterday';
            return days > 1 ? `in ${days}d` : `${Math.abs(days)}d ago`;
          }
          const diffSec = Math.round((d.getTime() - Date.now()) / 1000);
          const absSec = Math.abs(diffSec);
          if (absSec < 60) return 'just now';
          if (absSec < 3600) {
            const m = Math.round(absSec / 60);
            return diffSec > 0 ? `in ${m}m` : `${m}m ago`;
          }
          if (absSec < 86400) {
            const h = Math.round(absSec / 3600);
            return diffSec > 0 ? `in ${h}h` : `${h}h ago`;
          }
          const days = Math.round(absSec / 86400);
          return diffSec > 0 ? `in ${days}d` : `${days}d ago`;
        }
        return sfeFormatLocalIsoDate(d);
      }
      if (op === 'math') {
        const lRaw =
          spec.leftPath !== undefined
            ? sfeResolvePath(scope, spec.leftPath)
            : spec.path !== undefined
            ? sfeResolvePath(scope, spec.path)
            : spec.left !== undefined
            ? spec.left
            : spec.value;
        const rRaw = spec.rightPath !== undefined ? sfeResolvePath(scope, spec.rightPath) : spec.right;
        const l = Number(lRaw) || 0;
        const r = Number(rRaw) || 0;
        const fn = String(spec.fn || 'add').toLowerCase();
        const hasDecimals = typeof spec.decimals === 'number' && spec.decimals >= 0 && spec.decimals <= 8;
        const factor = hasDecimals ? Math.pow(10, spec.decimals) : 1;

        let val = l;
        if (fn === 'add') val = l + r;
        else if (fn === 'sub') val = l - r;
        else if (fn === 'mul') val = l * r;
        else if (fn === 'div') val = r !== 0 ? l / r : 0;
        else if (fn === 'mod') val = r !== 0 ? l % r : 0;
        else if (fn === 'min') val = Math.min(l, r);
        else if (fn === 'max') val = Math.max(l, r);
        else if (fn === 'abs') val = Math.abs(l);
        else if (fn === 'floor') val = hasDecimals ? Math.floor(l * factor) / factor : Math.floor(l);
        else if (fn === 'ceil') val = hasDecimals ? Math.ceil(l * factor) / factor : Math.ceil(l);
        else if (fn === 'round') val = hasDecimals ? Math.round(l * factor) / factor : Math.round(l);
        else if (fn === 'clamp') val = l;

        const minBound = spec.minPath !== undefined ? Number(sfeResolvePath(scope, spec.minPath)) : spec.min;
        const maxBound = spec.maxPath !== undefined ? Number(sfeResolvePath(scope, spec.maxPath)) : spec.max;
        if (typeof minBound === 'number' && Number.isFinite(minBound)) val = Math.max(minBound, val);
        if (typeof maxBound === 'number' && Number.isFinite(maxBound)) val = Math.min(maxBound, val);

        if (hasDecimals && fn !== 'floor' && fn !== 'ceil') {
          val = Math.round(val * factor) / factor;
        }
        return val;
      }
      if (op === 'coalesce') {
        const paths = Array.isArray(spec.paths) ? spec.paths : [];
        for (const p of paths) {
          const v = sfeResolvePath(scope, p);
          if (sfeIsPresent(v)) return v;
        }
        return spec.default !== undefined ? spec.default : null;
      }
      if (op === 'replace') {
        const rawVal = spec.path ? sfeResolvePath(scope, spec.path) : spec.value;
        if (rawVal === null || rawVal === undefined) return '';
        let out = String(rawVal);
        const steps = [];
        if (spec.pattern !== undefined) {
          steps.push({
            pattern: spec.pattern,
            replacement: spec.replacement,
            flags: spec.flags
          });
        }
        if (Array.isArray(spec.replacements)) {
          for (const r of spec.replacements) {
            if (r && r.pattern !== undefined) steps.push(r);
          }
        }
        for (const step of steps) {
          const pat = String(step.pattern || '');
          if (!pat || pat.length > 1024) continue;
          try {
            const rx = new RegExp(pat, step.flags !== undefined ? String(step.flags) : 'g');
            out = out.replace(rx, String(step.replacement !== undefined ? step.replacement : ''));
          } catch (_) {}
        }
        return spec.trim === false ? out : out.trim();
      }
      if (op === 'trim') {
        const rawVal = spec.path ? sfeResolvePath(scope, spec.path) : spec.value;
        return rawVal === null || rawVal === undefined ? '' : String(rawVal).trim();
      }
      if (op === 'lower' || op === 'upper') {
        const rawVal = spec.path ? sfeResolvePath(scope, spec.path) : spec.value;
        if (rawVal === null || rawVal === undefined) return '';
        return op === 'lower' ? String(rawVal).toLowerCase() : String(rawVal).toUpperCase();
      }
      if (op === 'split') {
        const rawVal = spec.path ? sfeResolvePath(scope, spec.path) : spec.value;
        if (rawVal === null || rawVal === undefined || rawVal === '') return [];
        const sep = spec.sep !== undefined ? String(spec.sep) : ';';
        let parts = Array.isArray(rawVal)
          ? rawVal.map((v) => String(v ?? ''))
          : String(rawVal).split(sep);
        if (spec.trim !== false) {
          parts = parts.map((s) => s.trim());
        }
        if (spec.filterEmpty !== false) {
          parts = parts.filter((s) => s.length > 0);
        }
        if (Array.isArray(spec.exclude) && spec.exclude.length > 0) {
          if (spec.ignoreCase) {
            const exLower = new Set(spec.exclude.map((x) => String(x).toLowerCase()));
            parts = parts.filter((s) => !exLower.has(s.toLowerCase()));
          } else {
            const exSet = new Set(spec.exclude.map((x) => String(x)));
            parts = parts.filter((s) => !exSet.has(s));
          }
        }
        return parts;
      }
      if (op === 'slice') {
        const rawVal = spec.path
          ? sfeResolvePath(scope, spec.path)
          : spec.from
          ? sfeResolvePath(scope, spec.from)
          : spec.value;
        if (rawVal === null || rawVal === undefined) {
          return spec.default !== undefined ? spec.default : null;
        }
        const start = typeof spec.start === 'number' ? spec.start : 0;
        const end = typeof spec.end === 'number' ? spec.end : undefined;
        if (Array.isArray(rawVal)) return rawVal.slice(start, end);
        return String(rawVal).slice(start, end);
      }
      if (op === 'match') {
        const rawVal = spec.path ? sfeResolvePath(scope, spec.path) : spec.value;
        if (rawVal === null || rawVal === undefined || rawVal === '') {
          return spec.default !== undefined ? spec.default : null;
        }
        const pat = String(spec.pattern || '');
        if (!sfeIsSafeRegexPattern(pat, 512)) {
          return spec.default !== undefined ? spec.default : null;
        }
        const input = String(rawVal).slice(0, 16384);
        const grp = typeof spec.group === 'number' && spec.group >= 0 ? spec.group : 0;
        const rawFlags = spec.flags !== undefined ? String(spec.flags) : '';
        try {
          if (spec.all) {
            const flagsWithG = rawFlags.includes('g') ? rawFlags : `${rawFlags}g`;
            const rx = new RegExp(pat, flagsWithG);
            return Array.from(input.matchAll(rx), (m) => (m[grp] !== undefined ? m[grp] : m[0]));
          }
          const cleanFlags = rawFlags.replace(/g/g, '');
          const rx = new RegExp(pat, cleanFlags);
          const m = rx.exec(input);
          if (!m || m[grp] === undefined) {
            return spec.default !== undefined ? spec.default : null;
          }
          return m[grp];
        } catch (_) {
          return spec.default !== undefined ? spec.default : null;
        }
      }
      if (op === 'filter') {
        const list = getFilteredList();
        return typeof spec.limit === 'number' && spec.limit > 0 ? list.slice(0, spec.limit) : list;
      }
      if (op === 'map') {
        const list = getFilteredList();
        let mapped;
        if (typeof spec.template === 'string') {
          mapped = list.map((item) => sfeInterpolate(spec.template, Object.assign({}, scope, { item })));
        } else if (spec.field) {
          mapped = list.map((item) => sfeResolvePath(item, spec.field));
        } else {
          mapped = list.slice();
        }
        if (spec.filterEmpty) {
          mapped = mapped.filter((v) => v !== null && v !== undefined && v !== '');
        }
        return mapped;
      }
      if (op === 'any' || op === 'all') {
        const raw = sfeResolvePath(scope, spec.from);
        if (!Array.isArray(raw) || raw.length === 0) {
          if (op === 'all' && spec.emptyValue !== undefined) return !!spec.emptyValue;
          return false;
        }
        if (op === 'any') {
          return spec.where
            ? raw.some((item) => sfeEvalCondition(spec.where, Object.assign({}, scope, { item })))
            : raw.some(sfeIsPresent);
        }
        return spec.where
          ? raw.every((item) => sfeEvalCondition(spec.where, Object.assign({}, scope, { item })))
          : raw.every(sfeIsPresent);
      }
      if (op === 'diff') {
        const l = Number(sfeResolvePath(scope, spec.leftPath)) || 0;
        const r = Number(sfeResolvePath(scope, spec.rightPath)) || 0;
        return l - r;
      }
      if (op === 'cond') {
        return sfeEvalCondition(spec.when, scope);
      }
      if (op === 'template') {
        return sfeInterpolate(spec.text || '', scope);
      }
      if (op === 'joinParts') {
        const parts = Array.isArray(spec.parts) ? spec.parts : [];
        const out = [];
        for (const p of parts) {
          if (!p) continue;
          if (typeof p === 'string') {
            const txt = sfeInterpolate(p, scope).trim();
            if (txt) out.push(txt);
          } else if (!p.when || sfeEvalCondition(p.when, scope)) {
            const txt = sfeInterpolate(p.text || '', scope).trim();
            if (txt) out.push(txt);
          }
        }
        return out.join(spec.sep !== undefined ? spec.sep : ' · ');
      }
      if (op === 'cases') {
        const cases = Array.isArray(spec.cases) ? spec.cases : [];
        for (const c of cases) {
          if (c && (!c.when || sfeEvalCondition(c.when, scope))) {
            return sfeInterpolateDeep(c.value, scope);
          }
        }
        return spec.default !== undefined ? sfeInterpolateDeep(spec.default, scope) : null;
      }
      return null;
    }

    const modCurrentUserCache = {
      id: null,
      name: '',
      firstName: '',
      lastName: '',
      inFlight: null,
      attempted: false
    };

    function getModLocalNowParts() {
      const d = new Date();
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const h24 = d.getHours();
      const min = String(d.getMinutes()).padStart(2, '0');
      const ampm = h24 >= 12 ? 'PM' : 'AM';
      const h12 = h24 % 12 || 12;
      const date = `${yyyy}-${mm}-${dd}`;
      const time = `${h12}:${min} ${ampm}`;
      const time24 = `${String(h24).padStart(2, '0')}:${min}`;
      return {
        date,
        time,
        time24,
        dateTime: `${date} ${time}`,
        dateTime24: `${date} ${time24}`
      };
    }

    function readSyncSfCurrentUser() {
      try {
        if (window.$A && typeof window.$A.get === 'function') {
          const id = window.$A.get('$SObjectType.CurrentUser.Id');
          if (id && typeof id === 'string') modCurrentUserCache.id = id;
          const fn = window.$A.get('$SObjectType.CurrentUser.FirstName');
          const ln = window.$A.get('$SObjectType.CurrentUser.LastName');
          const full = window.$A.get('$SObjectType.CurrentUser.Name');
          if (fn && typeof fn === 'string') modCurrentUserCache.firstName = fn.trim();
          if (ln && typeof ln === 'string') modCurrentUserCache.lastName = ln.trim();
          const combined = [modCurrentUserCache.firstName, modCurrentUserCache.lastName].filter(Boolean).join(' ').trim();
          if (combined) modCurrentUserCache.name = combined;
          else if (full && typeof full === 'string' && full.trim()) modCurrentUserCache.name = full.trim();
        }
      } catch (_) {}
      if (!modCurrentUserCache.name) {
        try {
          const candidates = document.querySelectorAll(
            '.oneUserProfileCardTrigger img[title], .oneUserProfileCardTrigger img[alt], button.branding-userProfile-button img[title], button.branding-userProfile-button img[alt], .profileTrigger img[title]'
          );
          for (const img of candidates) {
            const val = (img.getAttribute('title') || img.getAttribute('alt') || '').trim();
            if (val && !/^(?:user|profile|view profile|avatar)$/i.test(val) && val.includes(' ')) {
              modCurrentUserCache.name = val;
              break;
            }
          }
        } catch (_) {}
      }
      return modCurrentUserCache;
    }

    function ensureModCurrentUserLoaded() {
      readSyncSfCurrentUser();
      if (modCurrentUserCache.name || modCurrentUserCache.inFlight || modCurrentUserCache.attempted) {
        return modCurrentUserCache.inFlight;
      }
      const userId = modCurrentUserCache.id;
      if (!userId) return null;
      const { token, context } = resolveModAuraAuth();
      if (!token || !context) return null;
      modCurrentUserCache.attempted = true;
      modCurrentUserCache.inFlight = modAuraCall('aura://RecordUiController/ACTION$getRecordWithFields', {
        recordId: userId,
        fields: ['User.Name', 'User.FirstName', 'User.LastName']
      })
        .then((rec) => {
          const flat = flattenAuraRecord(rec);
          const fn = String(flat.FirstName || '').trim();
          const ln = String(flat.LastName || '').trim();
          const full = String(flat.Name || '').trim();
          if (fn) modCurrentUserCache.firstName = fn;
          if (ln) modCurrentUserCache.lastName = ln;
          const combined = [fn, ln].filter(Boolean).join(' ').trim() || full;
          if (combined) {
            modCurrentUserCache.name = combined;
            scheduleModDomScan(60);
          }
        })
        .catch(() => {})
        .finally(() => {
          modCurrentUserCache.inFlight = null;
        });
      return modCurrentUserCache.inFlight;
    }

    function resolveLiveCopyTokens(str) {
      if (!str || typeof str !== 'string') return '';
      const now = getModLocalNowParts();
      const u = readSyncSfCurrentUser();
      return str
        .replace(/__SFE_LIVE_TODAY__/g, now.date)
        .replace(/__SFE_LIVE_NOWTIME__/g, now.time)
        .replace(/__SFE_LIVE_NOWTIME24__/g, now.time24)
        .replace(/__SFE_LIVE_NOWDATETIME__/g, now.dateTime)
        .replace(/__SFE_LIVE_NOWDATETIME24__/g, now.dateTime24)
        .replace(/__SFE_LIVE_USERNAME__/g, u.name || '')
        .replace(/__SFE_LIVE_USERFIRST__/g, u.firstName || '')
        .replace(/__SFE_LIVE_USERLAST__/g, u.lastName || '')
        .replace(/\s+by\s+(?=<\/b>|$)/gi, '');
    }

    async function executePluginPipelineUncached(plugin, targetId) {
      const nowParts = getModLocalNowParts();
      const today = getModLocalTodayIso();
      const curUser = readSyncSfCurrentUser();
      ensureModCurrentUserLoaded();
      const targetCfg = plugin.target || {};
      const ctx = {
        $targetId: targetId,
        $targetObject: targetCfg.objectApiName || '',
        $today: today,
        $nowTime: nowParts.time,
        $nowTime24: nowParts.time24,
        $nowDateTime: nowParts.dateTime,
        $nowDateTime24: nowParts.dateTime24,
        $currentUserName: curUser.name || '',
        $currentUserFirstName: curUser.firstName || '',
        $currentUserLastName: curUser.lastName || '',
        _meta: {
          targetId,
          targetName: targetId,
          dataHash: getModDataFingerprint(plugin),
          cachedAt: Date.now()
        }
      };

      const steps = Array.isArray(plugin.data) ? plugin.data : [];
      const categoryRegistry = new Map(); // stepId -> categories[]

      for (const step of steps) {
        if (!step || !step.type) continue;
        if (step.when && !sfeEvalCondition(step.when, ctx)) continue;

        if (step.type === 'record') {
          const objName = step.objectApiName || targetCfg.objectApiName;
          const optFields = qualifyAuraFields(objName, step.fields || ['Id', 'Name']);
          if (step.forEach) {
            const srcList = sfeResolvePath(ctx, step.forEach);
            const idList = Array.isArray(srcList)
              ? Array.from(new Set(srcList.map((it) => sfeResolvePath(it, step.idField || 'id')).filter(Boolean)))
              : [];
            const fetched = await Promise.all(
              idList.map((recId) =>
                modAuraCall('aura://RecordUiController/ACTION$getRecordWithFields', {
                  recordId: recId,
                  optionalFields: optFields
                })
                  .then((r) => (r ? flattenAuraRecord(r, step.map) : { id: recId, Id: recId }))
                  .catch(() => ({ id: recId, Id: recId }))
              )
            );
            ctx[step.id] = fetched;
            const byId = {};
            for (const rec of fetched) {
              if (rec && rec.id) byId[rec.id] = rec;
            }
            ctx[`${step.id}ById`] = byId;
          } else {
            const recId = step.recordIdPath ? sfeResolvePath(ctx, step.recordIdPath) : targetId;
            if (!recId) {
              ctx[step.id] = null;
              continue;
            }
            const raw = await modAuraCall('aura://RecordUiController/ACTION$getRecordWithFields', {
              recordId: recId,
              optionalFields: optFields
            }).catch(() => null);
            const flat = raw ? flattenAuraRecord(raw, step.map) : { id: recId, Id: recId };
            ctx[step.id] = flat;
            if (step.id === 'target' || step.isTarget) {
              const nameField = targetCfg.nameField || 'Name';
              const resolvedName = sfeResolvePath(flat, nameField);
              if (resolvedName) ctx._meta.targetName = String(resolvedName);
            }
          }
          continue;
        }

        if (step.type === 'relatedList') {
          const relFields = step.objectApiName
            ? qualifyAuraFields(step.objectApiName, step.fields || [])
            : step.fields || [];
          const pageSize = typeof step.pageSize === 'number' ? step.pageSize : 100;

          const processRows = (rawRecs, parentMeta) => {
            let rows = rawRecs.map((r) => {
              const flat = flattenAuraRecord(r, step.map);
              if (parentMeta) {
                flat._parentId = parentMeta.id;
                flat._parentName = parentMeta.Name || parentMeta.name || parentMeta.id;
              }
              return flat;
            });
            if (step.where) {
              rows = rows.filter((item) => sfeEvalCondition(step.where, Object.assign({}, ctx, { item })));
            }
            if (step.sort) {
              rows = sfeSortArray(rows, step.sort, ctx);
            }
            if (typeof step.limit === 'number' && step.limit > 0) {
              rows = rows.slice(0, step.limit);
            }
            return rows;
          };

          if (step.forEach) {
            const parents = sfeResolvePath(ctx, step.forEach);
            const parentArr = Array.isArray(parents) ? parents : [];
            const allRows = [];
            const results = await Promise.all(
              parentArr.map((p) => {
                const pid = sfeResolvePath(p, step.parentIdField || 'id');
                if (!pid) return Promise.resolve([]);
                return modFetchRelatedRecords(pid, step.relatedListId, relFields, pageSize).catch(() => []);
              })
            );
            results.forEach((rawRecs, idx) => {
              const parentObj = parentArr[idx];
              const rows = processRows(rawRecs, parentObj);
              if (step.attachAs && parentObj && typeof parentObj === 'object') {
                parentObj[step.attachAs] = rows;
              }
              allRows.push(...rows);
            });
            ctx[step.id] = allRows;
          } else {
            const parentId = step.parentIdPath ? sfeResolvePath(ctx, step.parentIdPath) : targetId;
            if (!parentId) {
              ctx[step.id] = [];
              continue;
            }
            const rawRecs = await modFetchRelatedRecords(parentId, step.relatedListId, relFields, pageSize).catch(() => []);
            ctx[step.id] = processRows(rawRecs, null);
          }
          continue;
        }

        if (step.type === 'dateStatus') {
          const src = sfeResolvePath(ctx, step.from);
          const arr = Array.isArray(src) ? src : [];
          const active = [];
          const upcoming = [];
          const expired = [];
          for (const item of arr) {
            const res = sfeClassifyDateBucket(item, step, today);
            Object.assign(item, res);
            if (res.dateBucket === 'ACTIVE') active.push(item);
            else if (res.dateBucket === 'UPCOMING') upcoming.push(item);
            else expired.push(item);
          }
          if (step.id) ctx[step.id] = arr;

          if (step.pickPrimaryBucketAs) {
            let bucket = 'NONE';
            let chosen = [];
            if (active.length) {
              bucket = 'ACTIVE';
              chosen = active.slice();
            } else if (upcoming.length) {
              bucket = 'UPCOMING';
              upcoming.sort((a, b) => (a.startDate || '').localeCompare(b.startDate || ''));
              const earliestStart = upcoming[0].startDate;
              chosen = upcoming.filter((e) => e.startDate === earliestStart);
            } else if (expired.length) {
              bucket = 'EXPIRED';
              expired.sort((a, b) => (b.endDate || '').localeCompare(a.endDate || ''));
              const latestEnd = expired[0].endDate;
              chosen = expired.filter((e) => e.endDate === latestEnd);
            }
            const sortedUpcoming = upcoming.slice().sort((a, b) => (b.endDate || '').localeCompare(a.endDate || ''));
            ctx[step.pickPrimaryBucketAs] = {
              bucket,
              items: chosen,
              activeItems: active,
              upcomingItems: sortedUpcoming,
              expiredItems: expired,
              nextUpcoming: sortedUpcoming[0] || null
            };
          }
          continue;
        }

        if (step.type === 'classify') {
          const src = sfeResolvePath(ctx, step.from);
          const arr = Array.isArray(src) ? src : [];
          const categories = Array.isArray(step.categories) ? step.categories : [];
          if (step.id) categoryRegistry.set(step.id, categories);
          const textFields = Array.isArray(step.textFields) ? step.textFields : ['name', 'code', 'family'];
          const defaultTag = step.defaultTag || { key: 'other', tag: 'ITEM', tone: 'neutral' };

          for (const item of arr) {
            const hay = textFields
              .map((tf) => String(sfeResolvePath(item, tf) || '').trim())
              .filter(Boolean)
              .join(' ')
              .toLowerCase();
            const matchedKeys = [];
            const matchedTags = [];
            let primaryTag = null;

            for (const cat of categories) {
              if (!cat || !cat.key) continue;
              if (Array.isArray(cat.excludeIfMatched) && cat.excludeIfMatched.some((k) => matchedKeys.includes(k))) {
                continue;
              }
              let hit = false;
              if (cat.fieldEquals && typeof cat.fieldEquals === 'object') {
                for (const [fPath, expectedVals] of Object.entries(cat.fieldEquals)) {
                  const val = String(sfeResolvePath(item, fPath) || '').trim();
                  if (Array.isArray(expectedVals) && expectedVals.includes(val)) {
                    hit = true;
                    break;
                  }
                }
              }
              if (!hit && cat.fieldPatterns && typeof cat.fieldPatterns === 'object') {
                for (const [fPath, patterns] of Object.entries(cat.fieldPatterns)) {
                  const val = String(sfeResolvePath(item, fPath) || '').trim();
                  if (
                    Array.isArray(patterns) &&
                    patterns.some((p) => {
                      try { return new RegExp(p, 'i').test(val); } catch (_) { return false; }
                    })
                  ) {
                    hit = true;
                    break;
                  }
                }
              }
              if (!hit && Array.isArray(cat.textPatterns)) {
                hit = cat.textPatterns.some((p) => {
                  try { return new RegExp(p, 'i').test(hay); } catch (_) { return false; }
                });
              }
              if (hit) {
                matchedKeys.push(cat.key);
                const tagObj = {
                  key: cat.key,
                  tag: cat.tag || cat.key.toUpperCase(),
                  tone: cat.tone || 'neutral',
                  showInRollup: cat.showInRollup !== false
                };
                matchedTags.push(tagObj);
                if (!primaryTag) primaryTag = tagObj;
                if (step.stopOnFirstMatch || cat.stopOnMatch) break;
              }
            }
            item.matchedKeys = matchedKeys;
            item.matchedTags = matchedTags;
            item.primaryTag = primaryTag || defaultTag;
          }
          if (step.id) ctx[step.id] = arr;
          continue;
        }

        if (step.type === 'filter') {
          const src = sfeResolvePath(ctx, step.from);
          const arr = Array.isArray(src) ? src : [];
          let filtered = step.where
            ? arr.filter((item) => sfeEvalCondition(step.where, Object.assign({}, ctx, { item })))
            : arr.slice();
          if (!filtered.length && step.fallbackToAll) {
            filtered = arr.slice();
          }
          ctx[step.id] = filtered;
          continue;
        }

        if (step.type === 'dedupe') {
          const src = sfeResolvePath(ctx, step.from);
          const arr = Array.isArray(src) ? src : [];
          const fields = Array.isArray(step.by) ? step.by : ['id'];
          const seen = new Set();
          const out = [];
          for (const item of arr) {
            const key = fields.map((f) => String(sfeResolvePath(item, f) ?? '')).join('|');
            if (!seen.has(key)) {
              seen.add(key);
              out.push(item);
            }
          }
          ctx[step.id] = out;
          continue;
        }

        if (step.type === 'rollup') {
          const parents = sfeResolvePath(ctx, step.from);
          const arr = Array.isArray(parents) ? parents : [];
          const soonDays = typeof step.soonDays === 'number' ? step.soonDays : 30;
          const joinCfg = step.joinTags || null;
          const cats = (joinCfg && joinCfg.classifyStep && categoryRegistry.get(joinCfg.classifyStep)) || null;

          for (const parent of arr) {
            const rawChildren = Array.isArray(parent[step.childrenField]) ? parent[step.childrenField] : [];
            const active = rawChildren.filter((c) => c.dateBucket === 'ACTIVE');
            const upcoming = rawChildren.filter((c) => c.dateBucket === 'UPCOMING');
            const expired = rawChildren.filter((c) => c.dateBucket === 'EXPIRED');

            let status = 'NONE';
            let chosen = [];
            if (active.length) {
              status = 'ACTIVE';
              active.sort((a, b) => (b.endDate || '').localeCompare(a.endDate || ''));
              chosen = active;
            } else if (upcoming.length) {
              status = 'UPCOMING';
              upcoming.sort((a, b) => (a.startDate || '').localeCompare(b.startDate || ''));
              chosen = upcoming;
            } else if (expired.length) {
              status = 'EXPIRED';
              expired.sort((a, b) => (b.endDate || '').localeCompare(a.endDate || ''));
              chosen = expired;
            }

            const primary = chosen[0] || null;
            const endDates = chosen.map((c) => c.endDate).filter(Boolean).sort();
            const resolvedEnd = status === 'UPCOMING' ? (primary ? primary.endDate : null) : endDates[endDates.length - 1] || null;
            const resolvedStart = primary ? primary.startDate : null;
            const daysRemaining = resolvedEnd ? diffModDaysIso(resolvedEnd, today) : null;
            const isExpiringSoon = status === 'ACTIVE' && typeof daysRemaining === 'number' && daysRemaining >= 0 && daysRemaining <= soonDays;

            parent.status = status;
            parent.startDate = resolvedStart;
            parent.endDate = resolvedEnd;
            parent.daysRemaining = daysRemaining;
            parent.isExpiringSoon = isExpiringSoon;

            if (step.collect && typeof step.collect === 'object') {
              for (const [outKey, childField] of Object.entries(step.collect)) {
                parent[outKey] = Array.from(
                  new Set(chosen.map((c) => sfeResolvePath(c, childField)).filter(Boolean))
                );
              }
            }

            if (joinCfg) {
              const mapObj = sfeResolvePath(ctx, joinCfg.fromMap) || {};
              const ids = Array.isArray(parent[joinCfg.idListField]) ? parent[joinCfg.idListField] : [];
              const tagKeys = new Set();
              const allTagKeys = new Set();
              const tagMap = new Map();
              for (const jid of ids) {
                const linked = mapObj[jid];
                if (!linked) continue;
                let linkedItems = Array.isArray(linked[joinCfg.itemsField]) ? linked[joinCfg.itemsField] : [];
                if (joinCfg.itemWhere && (!joinCfg.applyItemWhereWhen || sfeEvalCondition(joinCfg.applyItemWhereWhen, ctx))) {
                  const filtered = linkedItems.filter((item) =>
                    sfeEvalCondition(joinCfg.itemWhere, Object.assign({}, ctx, { item }))
                  );
                  if (filtered.length) linkedItems = filtered;
                }
                for (const li of linkedItems) {
                  for (const k of li.matchedKeys || []) {
                    if (k) allTagKeys.add(k);
                  }
                  for (const t of li.matchedTags || []) {
                    if (t && t.key) allTagKeys.add(t.key);
                    if (t && t.showInRollup !== false && !tagKeys.has(t.key)) {
                      tagKeys.add(t.key);
                      tagMap.set(t.key, { tag: t.tag, tone: t.tone || 'neutral' });
                    }
                  }
                }
              }
              parent.tagKeys = Array.from(allTagKeys);
              if (cats) {
                parent.tags = cats
                  .filter((c) => c && c.showInRollup !== false && tagKeys.has(c.key) && c.tag)
                  .map((c) => ({ tag: c.tag, tone: c.tone || 'neutral' }));
              } else {
                parent.tags = Array.from(tagMap.values());
              }
            }

            if (Array.isArray(step.statusBadgeCases)) {
              const itemScope = Object.assign({}, ctx, { item: parent });
              let chosenBadge = null;
              for (const c of step.statusBadgeCases) {
                if (c && (!c.when || sfeEvalCondition(c.when, itemScope))) {
                  chosenBadge = sfeInterpolateDeep(c.value, itemScope);
                  break;
                }
              }
              parent.statusBadge = chosenBadge || { text: status, tone: 'neutral' };
            }
          }
          if (step.id) ctx[step.id] = arr;
          continue;
        }

        if (step.type === 'sort') {
          const src = sfeResolvePath(ctx, step.from);
          if (Array.isArray(src)) {
            ctx[step.id || step.from] = sfeSortArray(src, step.by || step.sort, ctx);
          }
          continue;
        }

        if (step.type === 'compute') {
          const out = {};
          ctx[step.id] = out;
          if (step.fields && typeof step.fields === 'object') {
            for (const [k, spec] of Object.entries(step.fields)) {
              out[k] = sfeEvalComputeOp(spec, ctx, out);
            }
          }
          continue;
        }
      }

      ctx._meta.cachedAt = Date.now();
      return ctx;
    }

    // -------------------------------------------------------------------------
    // Cache & Concurrency Queue
    // -------------------------------------------------------------------------
    const modActiveDataHashes = new Map(); // pluginId -> hash of version + data pipeline

    function getModDataFingerprint(plugin) {
      if (!plugin) return '';
      if (plugin._sfeDataHash) return plugin._sfeDataHash;
      let str = '';
      try {
        str = JSON.stringify([plugin.version || '', plugin.data || []]);
      } catch (_) {
        str = String(plugin.version || '');
      }
      let h = 2166136261;
      for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      const out = (h >>> 0).toString(36);
      try { plugin._sfeDataHash = out; } catch (_) {}
      return out;
    }

    function getModTargetCache(modId) {
      const expectedHash = modActiveDataHashes.get(modId) || '';
      if (!modTargetCaches.has(modId)) {
        const map = new Map();
        try {
          const raw = sessionStorage.getItem(`sfe_plugin_cache_${SFE_CACHE_VERSION}_${modId}`);
          if (raw) {
            const parsed = JSON.parse(raw);
            const now = Date.now();
            for (const [k, v] of Object.entries(parsed)) {
              if (
                v &&
                v._meta &&
                typeof v._meta.cachedAt === 'number' &&
                now - v._meta.cachedAt < MOD_CACHE_TTL_MS &&
                (!expectedHash || v._meta.dataHash === expectedHash)
              ) {
                map.set(k, v);
              }
            }
          }
        } catch (_) {}
        modTargetCaches.set(modId, map);
      }
      return modTargetCaches.get(modId);
    }

    function saveModTargetCache(modId) {
      try {
        const map = modTargetCaches.get(modId);
        if (!map) return;
        const now = Date.now();
        const obj = {};
        for (const [k, v] of map.entries()) {
          if (v && v._meta && now - v._meta.cachedAt < MOD_CACHE_TTL_MS) obj[k] = v;
        }
        sessionStorage.setItem(`sfe_plugin_cache_${SFE_CACHE_VERSION}_${modId}`, JSON.stringify(obj));
      } catch (_) {}
    }

    function getCachedModTarget(modId, targetId) {
      const map = getModTargetCache(modId);
      const entry = map.get(targetId);
      if (!entry || !entry._meta) return null;
      const expectedHash = modActiveDataHashes.get(modId) || '';
      if (expectedHash && entry._meta.dataHash !== expectedHash) {
        map.delete(targetId);
        return null;
      }
      if (Date.now() - entry._meta.cachedAt >= MOD_CACHE_TTL_MS) {
        map.delete(targetId);
        return null;
      }
      return entry;
    }

    function fetchModTargetData(plugin, targetId) {
      const cached = getCachedModTarget(plugin.id, targetId);
      if (cached) return Promise.resolve(cached);
      const key = `${plugin.id}:${targetId}`;
      if (modInFlight.has(key)) return modInFlight.get(key);

      const p = new Promise((resolve, reject) => {
        modPendingQueue.push({ plugin, targetId, key, resolve, reject });
        drainModQueue();
      });
      modInFlight.set(key, p);
      return p;
    }

    function drainModQueue() {
      while (modActiveFetches < MOD_MAX_CONCURRENT && modPendingQueue.length > 0) {
        const job = modPendingQueue.shift();
        const cached = getCachedModTarget(job.plugin.id, job.targetId);
        if (cached) {
          modInFlight.delete(job.key);
          job.resolve(cached);
          continue;
        }
        modActiveFetches++;
        executePluginPipelineUncached(job.plugin, job.targetId)
          .then((data) => {
            getModTargetCache(job.plugin.id).set(job.targetId, data);
            saveModTargetCache(job.plugin.id);
            modErrorMap.delete(job.key);
            job.resolve(data);
            scheduleModDomScan(30);
          })
          .catch((err) => {
            modErrorMap.set(job.key, { error: err, cachedAt: Date.now() });
            job.reject(err);
            scheduleModDomScan(30);
          })
          .finally(() => {
            modActiveFetches--;
            modInFlight.delete(job.key);
            drainModQueue();
          });
      }
    }

    // -------------------------------------------------------------------------
    // Declarative SLDS View Renderer
    // -------------------------------------------------------------------------
    function getSldsToneColors(tone) {
      switch (tone) {
        case 'success':
          return { bg: '#ebf7e6', fg: '#194e31', border: '#91db8b' };
        case 'warning':
          return { bg: '#fcf3e0', fg: '#5f3e00', border: '#f9be69' };
        case 'orange':
          return { bg: '#fff1e6', fg: '#8c3100', border: '#f7924a' };
        case 'error':
          return { bg: '#fef1ee', fg: '#8e030f', border: '#f7b9b2' };
        case 'info':
          return { bg: '#eef4ff', fg: '#00396b', border: '#b0d0ff' };
        default:
          return {
            bg: 'var(--lwc-colorBackground, #f3f2f2)',
            fg: 'var(--lwc-colorTextLabel, #444444)',
            border: 'var(--lwc-colorBorder, #dddbda)'
          };
      }
    }

    function escapeModHtml(str) {
      return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    const SFE_SPACE_TOKENS = {
      none: '0',
      xxs: '0.125rem',
      '2xs': '0.125rem',
      xs: '0.25rem',
      sm: '0.5rem',
      md: '0.75rem',
      lg: '1rem',
      xl: '1.5rem'
    };

    const SFE_GAP_TOKENS = {
      none: '0px',
      xs: '4px',
      sm: '6px',
      md: '10px',
      lg: '16px'
    };

    const SFE_ALIGN_TOKENS = {
      start: 'flex-start',
      center: 'center',
      end: 'flex-end',
      between: 'space-between'
    };

    function sfeLookupSpaceToken(raw) {
      if (typeof raw !== 'string') return null;
      const key = raw.trim().toLowerCase();
      return Object.prototype.hasOwnProperty.call(SFE_SPACE_TOKENS, key) ? SFE_SPACE_TOKENS[key] : null;
    }

    function sfeResolveBoxSpacingSpec(spec, propPrefix) {
      const out = { top: null, right: null, bottom: null, left: null };
      if (!spec) return out;
      if (typeof spec === 'string') {
        const tok = sfeLookupSpaceToken(spec);
        if (tok !== null) {
          out.top = tok;
          out.right = tok;
          out.bottom = tok;
          out.left = tok;
        }
        return out;
      }
      if (typeof spec === 'object') {
        const allTok = sfeLookupSpaceToken(spec[propPrefix]);
        if (allTok !== null) {
          out.top = allTok;
          out.right = allTok;
          out.bottom = allTok;
          out.left = allTok;
        }
        const xTok = sfeLookupSpaceToken(spec.x ?? spec[`${propPrefix}X`]);
        if (xTok !== null) {
          out.left = xTok;
          out.right = xTok;
        }
        const yTok = sfeLookupSpaceToken(spec.y ?? spec[`${propPrefix}Y`]);
        if (yTok !== null) {
          out.top = yTok;
          out.bottom = yTok;
        }
        const topTok = sfeLookupSpaceToken(spec.top ?? spec[`${propPrefix}Top`]);
        if (topTok !== null) out.top = topTok;
        const rightTok = sfeLookupSpaceToken(spec.right ?? spec[`${propPrefix}Right`]);
        if (rightTok !== null) out.right = rightTok;
        const bottomTok = sfeLookupSpaceToken(spec.bottom ?? spec[`${propPrefix}Bottom`]);
        if (bottomTok !== null) out.bottom = bottomTok;
        const leftTok = sfeLookupSpaceToken(spec.left ?? spec[`${propPrefix}Left`]);
        if (leftTok !== null) out.left = leftTok;
      }
      return out;
    }

    function sfeBuildBlockLayoutCss(block, bi, opts = {}) {
      const parts = [];
      const mSpec = sfeResolveBoxSpacingSpec(block.margin, 'margin');
      const pSpec = sfeResolveBoxSpacingSpec(block.padding, 'padding');

      const mTop = mSpec.top !== null ? mSpec.top : (block.dividerTop || bi > 0 ? '6px' : null);
      if (mTop !== null) parts.push(`margin-top:${mTop};`);
      if (mSpec.right !== null) parts.push(`margin-right:${mSpec.right};`);
      if (mSpec.bottom !== null) parts.push(`margin-bottom:${mSpec.bottom};`);
      if (mSpec.left !== null) parts.push(`margin-left:${mSpec.left};`);

      const pTop = pSpec.top !== null ? pSpec.top : (block.dividerTop ? '6px' : opts.defaultPadY || null);
      const pRight = pSpec.right !== null ? pSpec.right : opts.defaultPadX || null;
      const pBottom = pSpec.bottom !== null ? pSpec.bottom : (block.dividerBottom ? '6px' : opts.defaultPadY || null);
      const pLeft = pSpec.left !== null ? pSpec.left : opts.defaultPadX || null;

      if (pTop !== null) parts.push(`padding-top:${pTop};`);
      if (pRight !== null) parts.push(`padding-right:${pRight};`);
      if (pBottom !== null) parts.push(`padding-bottom:${pBottom};`);
      if (pLeft !== null) parts.push(`padding-left:${pLeft};`);

      if (block.dividerTop) parts.push('border-top:1px solid var(--lwc-colorBorder, #dddbda);');
      if (block.dividerBottom) parts.push('border-bottom:1px solid var(--lwc-colorBorder, #dddbda);');

      if (opts.isFlex) {
        parts.push('display:flex;');
        parts.push(`flex-wrap:${block.wrap === false ? 'nowrap' : 'wrap'};`);
        parts.push(`align-items:${opts.alignItems || 'center'};`);
        if (typeof block.align === 'string') {
          const alignCss = SFE_ALIGN_TOKENS[block.align.trim().toLowerCase()];
          if (alignCss) parts.push(`justify-content:${alignCss};`);
        }
        const gapKey = typeof block.gap === 'string' ? block.gap.trim().toLowerCase() : '';
        const gapCss = (gapKey && SFE_GAP_TOKENS[gapKey]) || opts.defaultGap || '6px';
        parts.push(`gap:${gapCss};`);
      }

      return parts.join(' ');
    }

    function sfeBadgeStyle(tone, size = 'sm') {
      const c = getSldsToneColors(tone);
      const sz = typeof size === 'string' ? size.trim().toLowerCase() : 'sm';
      const sizeCss =
        sz === 'xs'
          ? 'gap:3px; padding:1px 6px; font-size:11px; font-weight:700; line-height:1.2;'
          : sz === 'md'
          ? 'gap:5px; padding:3px 10px; font-size:0.8125rem; font-weight:700; line-height:1.3;'
          : 'gap:4px; padding:2px 8px; font-size:0.75rem; font-weight:700; line-height:1.25;';
      return `display:inline-flex; align-items:center; border-radius:15rem; ${sizeCss} background:${c.bg}; color:${c.fg}; border:1px solid ${c.border};`;
    }

    function sfeSmallTagHtml(tagText, tone) {
      const tc = getSldsToneColors(tone);
      return `<span style="flex:0 0 auto; font-size:10px; font-weight:700; padding:0 5px; border-radius:0.125rem; background:${tc.bg}; color:${tc.fg}; border:1px solid ${tc.border};">${escapeModHtml(
        tagText
      )}</span>`;
    }

    function sfeResolveTone(spec, scope, fallback = 'neutral') {
      if (!spec) return fallback;
      if (spec.tonePath) {
        const dyn = sfeResolvePath(scope, spec.tonePath);
        if (dyn) return String(dyn);
      }
      return spec.tone || fallback;
    }

    function sfeBuildDrawerParts(block, scope, mode, scopeKey) {
      const rawItems = sfeResolvePath(scope, block.itemsPath);
      const items = Array.isArray(rawItems) ? rawItems : [];
      const drawerScopeKey = `${scopeKey}:${block.id || 'drawer'}`;
      const expanded = modExpandedScopes.has(drawerScopeKey);
      const chevron = expanded ? '▾' : '▸';

      const toggleLabel = sfeInterpolate(
        block.toggleLabel || `${items.length} Items`,
        Object.assign({}, scope, { _count: items.length })
      );
      const toggleTone = sfeResolveTone(block, scope, '');
      const btnColors = toggleTone
        ? getSldsToneColors(toggleTone)
        : {
            bg: 'var(--lwc-buttonColorBackgroundPrimary, var(--lwc-colorBackgroundAlt, #ffffff))',
            fg: 'var(--lwc-colorTextLink, #0176d3)',
            border: 'var(--lwc-buttonColorBorderPrimary, var(--lwc-colorBorder, #dddbda))'
          };
      const isEmphasized = toggleTone === 'orange' || toggleTone === 'error' || toggleTone === 'warning';

      const toggleHtml = items.length > 0
        ? `<button type="button" class="sfe-mod-nodes-toggle" data-sfe-scope="${escapeModHtml(
            drawerScopeKey
          )}" aria-expanded="${expanded ? 'true' : 'false'}" style="display:inline-flex; align-items:center; gap:5px; padding:2px 8px; border-radius:var(--lwc-borderRadiusMedium, 0.25rem); font-family:var(--lwc-fontFamily, inherit); font-size:0.75rem; font-weight:${
            isEmphasized ? '600' : '400'
          }; line-height:1.35; cursor:pointer; background:${btnColors.bg}; color:${btnColors.fg}; border:1px solid ${
            btnColors.border
          }; text-align:left;">
            <span class="sfe-mod-chevron" style="font-size:10px;">${chevron}</span>
            <span>${escapeModHtml(toggleLabel)}</span>
          </button>`
        : `<span style="font-size:0.75rem; color:var(--lwc-colorTextWeak, #706e6b);">${escapeModHtml(
            sfeInterpolate(block.emptyText || '0 Records', scope)
          )}</span>`;

      const itemCfg = block.item || {};
      const rowsHtml = items
        .map((item) => {
          const itemScope = Object.assign({}, scope, { item });
          const title = sfeInterpolate(itemCfg.title || '{{item.Name}}', itemScope);
          const recId = itemCfg.recordIdPath ? sfeResolvePath(itemScope, itemCfg.recordIdPath) : item.id;
          const objName = itemCfg.objectApiName || '';
          const href = recId ? (objName ? `/lightning/r/${objName}/${recId}/view` : `/lightning/r/${recId}/view`) : '';

          const titleEl = href
            ? `<a class="sfe-mod-record-link" data-record-id="${escapeModHtml(recId)}" href="${escapeModHtml(
                href
              )}" style="color:var(--lwc-colorTextLink, #0176d3); text-decoration:none; font-size:0.75rem; font-weight:600; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;" title="${escapeModHtml(
                title
              )}">${escapeModHtml(title)}</a>`
            : `<span style="font-size:0.75rem; font-weight:600; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeModHtml(
                title
              )}</span>`;

          let badgeHtml = '';
          if (itemCfg.badge && (!itemCfg.badge.when || sfeEvalCondition(itemCfg.badge.when, itemScope))) {
            const bText = itemCfg.badge.textPath
              ? String(sfeResolvePath(itemScope, itemCfg.badge.textPath) || '')
              : sfeInterpolate(itemCfg.badge.text || '', itemScope);
            if (bText) {
              const bc = getSldsToneColors(sfeResolveTone(itemCfg.badge, itemScope, 'neutral'));
              badgeHtml = `<span style="flex:0 0 auto; font-size:10px; font-weight:700; padding:1px 6px; border-radius:15rem; background:${bc.bg}; color:${bc.fg}; border:1px solid ${bc.border}; white-space:nowrap;">${escapeModHtml(
                bText
              )}</span>`;
            }
          }

          let tagsHtml = '';
          if (itemCfg.tagsPath) {
            const tags = sfeResolvePath(itemScope, itemCfg.tagsPath);
            if (Array.isArray(tags) && tags.length) {
              tagsHtml = tags
                .map((t) => {
                  const tc = getSldsToneColors((t && t.tone) || 'neutral');
                  return `<span style="font-size:9px; font-weight:700; padding:0 4px; border-radius:0.125rem; background:${tc.bg}; color:${tc.fg}; border:1px solid ${tc.border};">${escapeModHtml(
                    (t && t.tag) || ''
                  )}</span>`;
                })
                .join('');
            }
          }

          const metaBits = [];
          if (Array.isArray(itemCfg.meta)) {
            for (const m of itemCfg.meta) {
              if (!m) continue;
              if (typeof m === 'string') {
                const txt = sfeInterpolate(m, itemScope).trim();
                if (txt) metaBits.push(txt);
              } else if (!m.when || sfeEvalCondition(m.when, itemScope)) {
                const txt = sfeInterpolate(m.text || '', itemScope).trim();
                if (txt) metaBits.push(txt);
              }
            }
          }

          return `
            <div style="padding:6px 8px; border-radius:var(--lwc-borderRadiusMedium, 0.25rem); background:var(--lwc-cardColorBackground, var(--lwc-colorBackgroundAlt, #ffffff)); border:1px solid var(--lwc-colorBorder, #dddbda); display:flex; flex-direction:column; gap:2px;">
              <div style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
                ${titleEl}
                ${badgeHtml}
              </div>
              ${
                tagsHtml || metaBits.length
                  ? `<div style="display:flex; flex-wrap:wrap; align-items:center; gap:4px; font-size:11px; color:var(--lwc-colorTextWeak, #706e6b); line-height:1.3;">${tagsHtml}${
                      metaBits.length ? `<span>${escapeModHtml(metaBits.join(' · '))}</span>` : ''
                    }</div>`
                  : ''
              }
            </div>
          `;
        })
        .join('');

      const gridLayout =
        mode === 'highlights'
          ? 'display:grid; grid-template-columns:repeat(auto-fill, minmax(245px, 1fr)); gap:6px;'
          : 'display:flex; flex-direction:column; gap:5px;';

      const drawerHtml = items.length
        ? `<div class="sfe-mod-nodes-drawer" data-sfe-scope="${escapeModHtml(drawerScopeKey)}" style="display:${
            expanded ? 'block' : 'none'
          }; margin-top:8px; padding:8px; border-radius:var(--lwc-borderRadiusMedium, 0.25rem); border:1px solid var(--lwc-colorBorder, #dddbda); background:var(--lwc-colorBackground, #f3f2f2);">
            <div style="${gridLayout}">${rowsHtml}</div>
          </div>`
        : '';

      return { toggleHtml, drawerHtml, drawerScopeKey };
    }

    function sfeCopyButtonHtml(cfg, scope) {
      if (!cfg || (cfg.when && !sfeEvalCondition(cfg.when, scope))) return '';
      const liveCopyScope = Object.assign({}, scope, {
        $today: '__SFE_LIVE_TODAY__',
        $nowTime: '__SFE_LIVE_NOWTIME__',
        $nowTime24: '__SFE_LIVE_NOWTIME24__',
        $nowDateTime: '__SFE_LIVE_NOWDATETIME__',
        $nowDateTime24: '__SFE_LIVE_NOWDATETIME24__',
        $currentUserName: '__SFE_LIVE_USERNAME__',
        $currentUserFirstName: '__SFE_LIVE_USERFIRST__',
        $currentUserLastName: '__SFE_LIVE_USERLAST__'
      });
      const rawText = cfg.copyTextPath !== undefined
        ? String(sfeResolvePath(liveCopyScope, cfg.copyTextPath) ?? '')
        : sfeInterpolate(cfg.copyText || '', liveCopyScope);
      const copyText = rawText.trim();
      if (!copyText) return '';
      const rawHtml = cfg.copyHtmlPath !== undefined
        ? String(sfeResolvePath(liveCopyScope, cfg.copyHtmlPath) ?? '')
        : cfg.copyHtml
        ? sfeInterpolate(cfg.copyHtml, liveCopyScope)
        : '';
      const copyHtmlAttr = rawHtml ? ` data-sfe-copy-html="${escapeModHtml(rawHtml)}"` : '';
      const label = sfeInterpolate(cfg.label || 'Copy', scope).trim() || 'Copy';
      const tooltip = sfeInterpolate(cfg.tooltip || `Copy ${label}`, scope).trim();
      const tone = sfeResolveTone(cfg, scope, 'neutral');
      const styleMap = {
        success: 'background:#e8f5e9; color:#1b5e20; border:1px solid #a5d6a7;',
        warning: 'background:#fff4e5; color:#8d4004; border:1px solid #ffcc80;',
        error: 'background:#ffebee; color:#b71c1c; border:1px solid #ef9a9a;',
        info: 'background:#e8f4fd; color:#014486; border:1px solid #90caf9;',
        neutral: 'background:var(--lwc-colorBackgroundAlt, #ffffff); color:var(--lwc-colorTextDefault, #181818); border:1px solid var(--lwc-colorBorder, #c9c7c5);'
      };
      const toneStyle = styleMap[tone] || styleMap.neutral;
      return `<button type="button" class="sfe-mod-copy-btn" data-sfe-copy-text="${escapeModHtml(copyText)}"${copyHtmlAttr} data-sfe-copy-label="${escapeModHtml(label)}" title="${escapeModHtml(tooltip)}" style="display:inline-flex; align-items:center; gap:4px; padding:2px 8px; border-radius:4px; font-size:0.72rem; font-weight:600; line-height:1.3; cursor:pointer; white-space:nowrap; ${toneStyle}"><span class="sfe-mod-copy-icon" aria-hidden="true">⧉</span><span class="sfe-mod-copy-text">${escapeModHtml(label)}</span></button>`;
    }

    function sfeResolveViewBlocksForMount(plugin, mode, explicitViewName) {
      const viewCfg = plugin.view || {};
      if (explicitViewName && Array.isArray(viewCfg[explicitViewName])) {
        return viewCfg[explicitViewName];
      }
      if (mode === 'banner' || mode === 'recordBanner') {
        return viewCfg.banner || viewCfg.recordBanner || null;
      }
      if (mode === 'highlights' || mode === 'highlightsPanel') {
        return viewCfg.highlights || viewCfg.highlightsPanel || viewCfg.hover || null;
      }
      if (mode === 'centerPane') {
        return viewCfg.centerPane || viewCfg.highlights || viewCfg.hover || null;
      }
      if (mode === 'subheader') {
        return viewCfg.subheader || viewCfg.banner || viewCfg.centerPane || viewCfg.highlights || viewCfg.hover || null;
      }
      if (mode === 'leftPane') {
        return viewCfg.leftPane || viewCfg.rightPane || viewCfg.hover || null;
      }
      if (mode === 'rightPane') {
        return viewCfg.rightPane || viewCfg.hover || null;
      }
      if (mode === 'hover' || mode === 'hoverPanel') {
        return viewCfg.hover || viewCfg.hoverPanel || null;
      }
      return (mode && Array.isArray(viewCfg[mode]) ? viewCfg[mode] : null) || viewCfg.hover || null;
    }

    function sfeBuildViewScope(plugin, targetId, data, mode) {
      const pageRecMatch = (location.pathname || '').match(/\/lightning\/r\/(?:[^/]+\/)?([a-zA-Z0-9]{15,18})(?:\/|$|\?)/i);
      const pageRecId = pageRecMatch ? pageRecMatch[1] : null;
      const isDifferentRecordPage = !!(
        pageRecId && extractModRecordIdByPrefix(pageRecId, plugin.target.keyPrefix) !== targetId
      );

      const targetObjName = plugin.target?.objectApiName || '';
      const targetUrl = targetObjName
        ? `${location.origin}/lightning/r/${targetObjName}/${targetId}/view`
        : `${location.origin}/lightning/r/${targetId}/view`;
      const cleanPageUrl = `${location.origin}${location.pathname || ''}`;

      const nowParts = getModLocalNowParts();
      const curUser = readSyncSfCurrentUser();
      ensureModCurrentUserLoaded();

      return Object.assign({}, data || {}, {
        $today: (data && data.$today) || getModLocalTodayIso(),
        $nowTime: nowParts.time,
        $nowTime24: nowParts.time24,
        $nowDateTime: nowParts.dateTime,
        $nowDateTime24: nowParts.dateTime24,
        $currentUserName: curUser.name || '',
        $currentUserFirstName: curUser.firstName || '',
        $currentUserLastName: curUser.lastName || '',
        $mode: mode,
        $isDifferentRecordPage: isDifferentRecordPage,
        $targetId: targetId,
        $targetName: (data && data._meta && data._meta.targetName) || targetId,
        $targetUrl: targetUrl,
        $cleanPageUrl: cleanPageUrl,
        $headerTitle: plugin.target?.headerTitle || plugin.target?.objectApiName || plugin.name
      });
    }

    function renderSfeViewBlocks(plugin, targetId, data, error, mode, scopeKey, viewOpts = null) {
      const viewCfg = plugin.view || {};
      const showLoading = viewOpts && typeof viewOpts.showLoading === 'boolean' ? viewOpts.showLoading : mode !== 'banner';
      if (error) {
        const prefix = viewCfg.errorPrefix || 'Plugin lookup failed:';
        return `<div style="font-size:0.75rem; color:var(--lwc-colorTextError, #ea001e); font-weight:600;">${escapeModHtml(
          prefix
        )} ${escapeModHtml(error.message || String(error))}</div>`;
      }
      if (!data) {
        if (!showLoading) return '';
        const loadingText = viewCfg.loadingText || `Loading ${plugin.target?.headerTitle || plugin.name}…`;
        return `<div style="font-size:0.75rem; color:var(--lwc-colorTextWeak, #706e6b);">${escapeModHtml(loadingText)}</div>`;
      }

      const explicitViewName = viewOpts && viewOpts.viewName ? viewOpts.viewName : '';
      const blocks = sfeResolveViewBlocksForMount(plugin, mode, explicitViewName);

      if (!Array.isArray(blocks) || !blocks.length) return '';

      const scope = (viewOpts && viewOpts.precomputedScope) || sfeBuildViewScope(plugin, targetId, data, mode);
      if (viewOpts && viewOpts.when && !sfeEvalCondition(viewOpts.when, scope)) {
        return '';
      }

      // Pre-build named drawers so fieldGrid or metaRow blocks can embed their toggle buttons cleanly
      const drawerRegistry = new Map();
      for (const b of blocks) {
        if (b && b.type === 'drawer' && b.id && (!b.when || sfeEvalCondition(b.when, scope))) {
          drawerRegistry.set(b.id, sfeBuildDrawerParts(b, scope, mode, scopeKey));
        }
      }

      const labelStyle = 'font-size:0.75rem; line-height:1.25; color:var(--lwc-colorTextLabel, #444444); font-weight:400;';
      const renderedBlocks = [];

      for (let bi = 0; bi < blocks.length; bi++) {
        const block = blocks[bi];
        if (!block || !block.type) continue;
        if (block.when && !sfeEvalCondition(block.when, scope)) continue;

        if (block.type === 'badgeRow') {
          const rowSize = block.size || 'sm';
          const badges = (Array.isArray(block.badges) ? block.badges : [])
            .filter((b) => b && (!b.when || sfeEvalCondition(b.when, scope)))
            .map((b) => {
              const icon = b.iconPath ? String(sfeResolvePath(scope, b.iconPath) || '') : sfeInterpolate(b.icon || '', scope);
              const text = b.textPath ? String(sfeResolvePath(scope, b.textPath) || '') : sfeInterpolate(b.text || '', scope);
              const full = [icon, text].filter(Boolean).join(' ').trim();
              if (!full) return '';
              const tone = sfeResolveTone(b, scope, 'neutral');
              return `<span style="${sfeBadgeStyle(tone, b.size || rowSize)}">${escapeModHtml(full)}</span>`;
            })
            .filter(Boolean);
          if (badges.length) {
            const layoutCss = sfeBuildBlockLayoutCss(block, bi, {
              isFlex: true,
              defaultGap: '6px',
              alignItems: 'center'
            });
            renderedBlocks.push(`<div style="${layoutCss}">${badges.join('')}</div>`);
          }
          continue;
        }

        if (block.type === 'actionRow') {
          const btns = (Array.isArray(block.actions) ? block.actions : [])
            .map((a) => (a && (!a.type || a.type === 'copy') ? sfeCopyButtonHtml(a, scope) : ''))
            .filter(Boolean);
          if (btns.length) {
            const layoutCss = sfeBuildBlockLayoutCss(block, bi, {
              isFlex: true,
              defaultGap: '6px',
              alignItems: 'center'
            });
            renderedBlocks.push(`<div style="${layoutCss}">${btns.join('')}</div>`);
          }
          continue;
        }

        if (block.type === 'fieldGrid') {
          const items = Array.isArray(block.items) ? block.items : [];
          const cols = [];
          for (const item of items) {
            if (!item || (item.when && !sfeEvalCondition(item.when, scope))) continue;
            const label = sfeInterpolate(item.label || '', scope);
            let valueHtml = '';

            if (item.drawerToggle && drawerRegistry.has(item.drawerToggle)) {
              valueHtml = `<div>${drawerRegistry.get(item.drawerToggle).toggleHtml}</div>`;
            } else if (item.copy) {
              const btnHtml = sfeCopyButtonHtml(item.copy, scope);
              if (btnHtml) valueHtml = `<div>${btnHtml}</div>`;
            } else if (item.badge) {
              const icon = item.badge.iconPath
                ? String(sfeResolvePath(scope, item.badge.iconPath) || '')
                : sfeInterpolate(item.badge.icon || '', scope);
              const text = item.badge.textPath
                ? String(sfeResolvePath(scope, item.badge.textPath) || '')
                : sfeInterpolate(item.badge.text || '', scope);
              const full = [icon, text].filter(Boolean).join(' ').trim();
              if (full) {
                valueHtml = `<div><span style="${sfeBadgeStyle(
                  sfeResolveTone(item.badge, scope, 'neutral'),
                  item.badge.size || block.size || 'sm'
                )}">${escapeModHtml(full)}</span></div>`;
              }
            } else if (item.link) {
              const recId = item.link.recordIdPath ? sfeResolvePath(scope, item.link.recordIdPath) : targetId;
              const objName = item.link.objectApiName || plugin.target?.objectApiName || '';
              const linkText = sfeInterpolate(item.link.text || '', scope);
              if (recId && linkText) {
                const href = objName ? `/lightning/r/${objName}/${recId}/view` : `/lightning/r/${recId}/view`;
                valueHtml = `<a class="sfe-mod-record-link" data-record-id="${escapeModHtml(recId)}" href="${escapeModHtml(
                  href
                )}" style="font-size:0.8125rem; font-weight:700; color:var(--lwc-colorTextLink, #0176d3); text-decoration:none;">${escapeModHtml(
                  linkText
                )}</a>`;
              }
            } else if (item.inlineItems) {
              const arr = sfeResolvePath(scope, item.inlineItems.itemsPath);
              if (Array.isArray(arr) && arr.length) {
                const max = typeof item.inlineItems.maxItems === 'number' ? item.inlineItems.maxItems : arr.length;
                const spans = arr.slice(0, max).map((el) => {
                  const iscope = Object.assign({}, scope, { item: el });
                  const tagText = item.inlineItems.tag?.textPath
                    ? String(sfeResolvePath(iscope, item.inlineItems.tag.textPath) || '')
                    : sfeInterpolate(item.inlineItems.tag?.text || '', iscope);
                  const tagTone = sfeResolveTone(item.inlineItems.tag, iscope, 'neutral');
                  const txt = sfeInterpolate(item.inlineItems.text || '', iscope);
                  const showSuf = !item.inlineItems.suffixWhen || sfeEvalCondition(item.inlineItems.suffixWhen, iscope);
                  const suffix = showSuf && item.inlineItems.suffix ? sfeInterpolate(item.inlineItems.suffix, iscope) : '';
                  return `<span style="display:inline-flex; align-items:center; gap:4px; margin-right:8px; font-size:0.8125rem; color:var(--lwc-colorTextDefault, #181818);">${
                    tagText ? sfeSmallTagHtml(tagText, tagTone) : ''
                  }<span>${escapeModHtml(txt)}</span>${
                    suffix ? `<span style="color:var(--lwc-colorTextWeak, #706e6b); font-size:0.75rem;">${escapeModHtml(suffix)}</span>` : ''
                  }</span>`;
                });
                valueHtml = `<div style="display:flex; flex-wrap:wrap; align-items:center;">${spans.join('')}</div>`;
              }
            } else {
              const val = sfeInterpolate(item.value || '', scope).trim();
              if (val) {
                const colorStyle =
                  item.tone === 'link' || item.tone === 'info'
                    ? 'color:var(--lwc-colorTextLink, #0176d3); font-weight:600;'
                    : item.tone === 'error'
                    ? 'color:var(--lwc-colorTextError, #ea001e); font-weight:600;'
                    : 'color:var(--lwc-colorTextDefault, #181818);';
                const truncStyle = item.truncate
                  ? 'white-space:nowrap; overflow:hidden; text-overflow:ellipsis;'
                  : '';
                valueHtml = `<span style="font-size:0.8125rem; ${colorStyle} ${truncStyle}" title="${escapeModHtml(
                  val
                )}">${escapeModHtml(val)}</span>`;
              }
            }

            if (!valueHtml) continue;
            if (item.copyAction) {
              const copyBtnHtml = sfeCopyButtonHtml(item.copyAction, scope);
              if (copyBtnHtml) {
                valueHtml = `<div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px;">${valueHtml}${copyBtnHtml}</div>`;
              }
            }
            const safeMaxW =
              typeof item.maxWidth === 'string' && /^\d+(?:\.\d+)?(?:px|rem|em|%|ch)$/i.test(item.maxWidth.trim())
                ? `max-width:${escapeModHtml(item.maxWidth.trim())};`
                : '';
            cols.push(
              `<div style="display:flex; flex-direction:column; gap:2px; ${safeMaxW}">
                 ${label ? `<span style="${labelStyle}">${escapeModHtml(label)}</span>` : ''}
                 ${valueHtml}
               </div>`
            );
          }

          if (cols.length) {
            const defaultGridGap = mode === 'highlights' ? '0.75rem 1.5rem' : '0.5rem 1rem';
            const layoutCss = sfeBuildBlockLayoutCss(block, bi, {
              isFlex: true,
              defaultGap: defaultGridGap,
              alignItems: 'flex-start'
            });
            renderedBlocks.push(`<div style="${layoutCss}">${cols.join('')}</div>`);
          }
          continue;
        }

        if (block.type === 'metaRow') {
          const parts = [];
          if (block.drawerToggle && drawerRegistry.has(block.drawerToggle)) {
            parts.push(drawerRegistry.get(block.drawerToggle).toggleHtml);
          }
          const showVal = !block.valueWhen || sfeEvalCondition(block.valueWhen, scope);
          const label = showVal && block.label ? sfeInterpolate(block.label, scope).trim() : '';
          const value = showVal && block.value ? sfeInterpolate(block.value, scope).trim() : '';
          if (label && value) {
            parts.push(
              `<span>${escapeModHtml(label)} <span style="color:var(--lwc-colorTextDefault, #181818);">${escapeModHtml(value)}</span></span>`
            );
          } else if (value) {
            const toneColor =
              block.tone === 'link' || block.tone === 'info'
                ? 'color:var(--lwc-colorTextLink, #0176d3); font-weight:600;'
                : block.tone === 'error'
                ? 'color:var(--lwc-colorTextError, #ea001e); font-weight:600;'
                : '';
            parts.push(`<span style="${toneColor}">${escapeModHtml(value)}</span>`);
          }
          if (block.copyAction) {
            const copyBtn = sfeCopyButtonHtml(block.copyAction, scope);
            if (copyBtn) parts.push(copyBtn);
          }
          if (Array.isArray(block.actions)) {
            for (const a of block.actions) {
              if (a && (!a.type || a.type === 'copy')) {
                const copyBtn = sfeCopyButtonHtml(a, scope);
                if (copyBtn) parts.push(copyBtn);
              }
            }
          }
          if (parts.length) {
            const layoutCss = sfeBuildBlockLayoutCss(block, bi, {
              isFlex: true,
              defaultGap: '6px',
              alignItems: 'center'
            });
            renderedBlocks.push(
              `<div style="${layoutCss} font-size:0.75rem; color:var(--lwc-colorTextWeak, #706e6b);">${parts.join('')}</div>`
            );
          }
          continue;
        }

        if (block.type === 'drawer') {
          const built = (block.id && drawerRegistry.get(block.id)) || sfeBuildDrawerParts(block, scope, mode, scopeKey);
          if (block.hideToggle) {
            if (built.drawerHtml) renderedBlocks.push(built.drawerHtml);
          } else {
            const layoutCss = sfeBuildBlockLayoutCss(block, bi, { isFlex: false });
            renderedBlocks.push(`<div style="${layoutCss}">${built.toggleHtml}${built.drawerHtml}</div>`);
          }
          continue;
        }

        if (block.type === 'list') {
          const rawItems = sfeResolvePath(scope, block.itemsPath);
          const items = Array.isArray(rawItems) ? rawItems : [];
          const maxItems = typeof block.maxItems === 'number' && block.maxItems > 0 ? block.maxItems : items.length;
          const visible = items.slice(0, maxItems);
          if (!visible.length && !block.emptyText) continue;

          const layoutCss = sfeBuildBlockLayoutCss(block, bi, { isFlex: false });
          const titleHtml = block.title
            ? `<div style="font-size:11px; font-weight:700; color:var(--lwc-colorTextLabel, #444444); margin-bottom:4px;">${escapeModHtml(
                sfeInterpolate(block.title, scope)
              )}</div>`
            : '';

          if (!visible.length) {
            renderedBlocks.push(
              `<div style="${layoutCss}">${titleHtml}<div style="font-size:0.75rem; color:var(--lwc-colorTextWeak, #706e6b);">${escapeModHtml(
                sfeInterpolate(block.emptyText, scope)
              )}</div></div>`
            );
            continue;
          }

          const itemCfg = block.item || {};
          const rowGap = (typeof block.gap === 'string' && SFE_GAP_TOKENS[block.gap.trim().toLowerCase()]) || '5px';
          const rows = visible.map((el, rIdx) => {
            const iscope = Object.assign({}, scope, { item: el });
            let tagHtml = '';
            if (itemCfg.tag) {
              const tText = itemCfg.tag.textPath
                ? String(sfeResolvePath(iscope, itemCfg.tag.textPath) || '')
                : sfeInterpolate(itemCfg.tag.text || '', iscope);
              if (tText) tagHtml = sfeSmallTagHtml(tText, sfeResolveTone(itemCfg.tag, iscope, 'neutral'));
            }
            const titleText = sfeInterpolate(itemCfg.title || '{{item.Name}}', iscope);
            const showSuffix = !itemCfg.titleSuffixWhen || sfeEvalCondition(itemCfg.titleSuffixWhen, iscope);
            const titleMuted = showSuffix && itemCfg.titleSuffix ? sfeInterpolate(itemCfg.titleSuffix, iscope).trim() : '';
            const recId = itemCfg.recordIdPath ? sfeResolvePath(iscope, itemCfg.recordIdPath) : null;
            const objName = itemCfg.objectApiName || '';
            const titleNode = recId
              ? `<a class="sfe-mod-record-link" data-record-id="${escapeModHtml(recId)}" href="${escapeModHtml(
                  objName ? `/lightning/r/${objName}/${recId}/view` : `/lightning/r/${recId}/view`
                )}" style="color:var(--lwc-colorTextLink, #0176d3); text-decoration:none; font-weight:600;">${escapeModHtml(titleText)}</a>`
              : `<span>${escapeModHtml(titleText)}</span>`;
            let subtext = '';
            if (Array.isArray(itemCfg.subtextParts)) {
              const sParts = [];
              for (const sp of itemCfg.subtextParts) {
                if (!sp) continue;
                if (typeof sp === 'string') {
                  const t = sfeInterpolate(sp, iscope).trim();
                  if (t) sParts.push(t);
                } else if (!sp.when || sfeEvalCondition(sp.when, iscope)) {
                  const t = sfeInterpolate(sp.text || '', iscope).trim();
                  if (t) sParts.push(t);
                }
              }
              subtext = sParts.join(' · ');
            } else if (itemCfg.subtext) {
              subtext = sfeInterpolate(itemCfg.subtext, iscope).trim();
            }

            return `
              <div style="display:flex; align-items:flex-start; gap:6px; margin-top:${rIdx === 0 && !block.title ? '0px' : rowGap};">
                ${tagHtml ? `<div style="margin-top:1px;">${tagHtml}</div>` : ''}
                <div style="min-width:0; flex:1; font-size:0.75rem; line-height:1.35; color:var(--lwc-colorTextDefault, #181818);">
                  <div>${titleNode}${
              titleMuted ? ` <span style="color:var(--lwc-colorTextWeak, #706e6b);">${escapeModHtml(titleMuted)}</span>` : ''
            }</div>
                  ${
                    subtext
                      ? `<div style="font-size:11px; color:var(--lwc-colorTextWeak, #706e6b);">${escapeModHtml(subtext)}</div>`
                      : ''
                  }
                </div>
              </div>
            `;
          });
          renderedBlocks.push(`<div style="${layoutCss}">${titleHtml}${rows.join('')}</div>`);
          continue;
        }

        if (block.type === 'alert') {
          const c = getSldsToneColors(sfeResolveTone(block, scope, 'info'));
          const icon = sfeInterpolate(block.icon || '', scope);
          const title = sfeInterpolate(block.title || '', scope);
          const text = sfeInterpolate(block.text || '', scope);
          if (!title && !text) continue;
          const layoutCss = sfeBuildBlockLayoutCss(block, bi, {
            isFlex: true,
            defaultGap: '8px',
            alignItems: 'flex-start',
            defaultPadX: '12px',
            defaultPadY: '8px'
          });
          renderedBlocks.push(
            `<div style="${layoutCss} border-radius:var(--lwc-borderRadiusMedium, 0.25rem); background:${
              c.bg
            }; color:${c.fg}; border:1px solid ${c.border}; font-size:0.8125rem; line-height:1.35;">
              ${icon ? `<span style="flex:0 0 auto; font-weight:700;">${escapeModHtml(icon)}</span>` : ''}
              <div style="min-width:0; flex:1;">
                ${title ? `<strong>${escapeModHtml(title)}</strong>` : ''}
                ${title && text ? ' — ' : ''}
                ${text ? `<span>${escapeModHtml(text)}</span>` : ''}
              </div>
            </div>`
          );
          continue;
        }
      }

      if (!renderedBlocks.length) return '';
      return `<div style="font-family:var(--lwc-fontFamily, inherit); color:var(--lwc-colorTextDefault, #181818);">${renderedBlocks.join(
        ''
      )}</div>`;
    }

    // -------------------------------------------------------------------------
    // Event Binding & Console-Aware Navigation
    // -------------------------------------------------------------------------
    function bindModContainerEvents(container) {
      if (!container) return;
      container.querySelectorAll('.sfe-mod-nodes-toggle').forEach((btn) => {
        if (btn.dataset.sfeBound === '1') return;
        btn.dataset.sfeBound = '1';
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          const scopeKey = btn.dataset.sfeScope;
          if (!scopeKey) return;
          const next = !modExpandedScopes.has(scopeKey);
          if (next) modExpandedScopes.add(scopeKey);
          else modExpandedScopes.delete(scopeKey);
          btn.setAttribute('aria-expanded', next ? 'true' : 'false');
          const chev = btn.querySelector('.sfe-mod-chevron');
          if (chev) chev.textContent = next ? '▾' : '▸';
          const drawer = container.querySelector(`.sfe-mod-nodes-drawer[data-sfe-scope="${scopeKey}"]`) ||
                         container.querySelector('.sfe-mod-nodes-drawer');
          if (drawer) drawer.style.display = next ? 'block' : 'none';
        });
      });

      container.querySelectorAll('.sfe-mod-inferred-toggle').forEach((btn) => {
        if (btn.dataset.sfeBound === '1') return;
        btn.dataset.sfeBound = '1';
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          const scopeKey = btn.dataset.sfeScope;
          if (!scopeKey) return;
          const next = !modExpandedScopes.has(scopeKey);
          if (next) modExpandedScopes.add(scopeKey);
          else modExpandedScopes.delete(scopeKey);
          btn.setAttribute('aria-expanded', next ? 'true' : 'false');
          btn.textContent = next ? 'Hide ▴' : 'Show ▾';
          const body = container.querySelector('.sfe-mod-inferred-body');
          if (body) body.style.display = next ? 'block' : 'none';
        });
      });

      container.querySelectorAll('.sfe-mod-collapse-toggle').forEach((btn) => {
        if (btn.dataset.sfeBound === '1') return;
        btn.dataset.sfeBound = '1';
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          const scopeKey = btn.dataset.sfeScope;
          if (!scopeKey) return;
          const defaultCollapsed = btn.dataset.sfeDefaultCollapsed === '1';
          let nextExpanded;
          if (defaultCollapsed) {
            nextExpanded = !modExpandedScopes.has(scopeKey);
            if (nextExpanded) modExpandedScopes.add(scopeKey);
            else modExpandedScopes.delete(scopeKey);
          } else {
            const wasCollapsed = modCollapsedScopes.has(scopeKey);
            nextExpanded = wasCollapsed;
            if (nextExpanded) modCollapsedScopes.delete(scopeKey);
            else modCollapsedScopes.add(scopeKey);
          }
          btn.setAttribute('aria-expanded', nextExpanded ? 'true' : 'false');
          btn.textContent = nextExpanded ? 'Hide ▴' : 'Show ▾';
          const body = container.querySelector('.sfe-mod-collapsible-body');
          if (body) body.style.display = nextExpanded ? 'block' : 'none';
        });
      });

      container.querySelectorAll('.sfe-mod-copy-btn').forEach((btn) => {
        if (btn.dataset.sfeBound === '1') return;
        btn.dataset.sfeBound = '1';
        btn.addEventListener('click', async (e) => {
          e.preventDefault();
          e.stopPropagation();
          const text = resolveLiveCopyTokens(btn.dataset.sfeCopyText || '');
          const html = resolveLiveCopyTokens(btn.dataset.sfeCopyHtml || '');
          if (!text && !html) return;
          let copied = false;
          if (html && navigator.clipboard && typeof navigator.clipboard.write === 'function' && typeof ClipboardItem === 'function') {
            try {
              await navigator.clipboard.write([
                new ClipboardItem({
                  'text/html': new Blob([html], { type: 'text/html' }),
                  'text/plain': new Blob([text || html.replace(/<[^>]*>/g, '')], { type: 'text/plain' })
                })
              ]);
              copied = true;
            } catch (_) {}
          }
          if (!copied && text) {
            try {
              if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                await navigator.clipboard.writeText(text);
                copied = true;
              }
            } catch (_) {}
          }
          if (!copied) {
            try {
              const ta = document.createElement('textarea');
              ta.value = text;
              ta.setAttribute('readonly', '');
              ta.style.cssText = 'position:fixed; left:-9999px; top:-9999px; opacity:0;';
              document.body.appendChild(ta);
              ta.select();
              copied = document.execCommand('copy');
              ta.remove();
            } catch (_) {}
          }
          const lblEl = btn.querySelector('.sfe-mod-copy-text');
          const iconEl = btn.querySelector('.sfe-mod-copy-icon');
          const origLabel = btn.dataset.sfeCopyLabel || 'Copy';
          if (lblEl) lblEl.textContent = copied ? 'Copied' : 'Copy failed';
          if (iconEl) iconEl.textContent = copied ? '✓' : '!';
          if (btn._sfeCopyTimer) clearTimeout(btn._sfeCopyTimer);
          btn._sfeCopyTimer = setTimeout(() => {
            btn._sfeCopyTimer = null;
            if (lblEl) lblEl.textContent = origLabel;
            if (iconEl) iconEl.textContent = '⧉';
          }, 1500);
        });
      });

      container.querySelectorAll('.sfe-mod-record-link').forEach((link) => {
        if (link.dataset.sfeBound === '1') return;
        link.dataset.sfeBound = '1';
        link.addEventListener('click', (e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          const recordId = link.dataset.recordId;
          const href = link.getAttribute('href');
          if (!recordId || !href) return;
          e.preventDefault();
          e.stopPropagation();
          if (isConsoleAppActive()) {
            openTargetAsSubtab({ recordId, url: href });
            return;
          }
          if (window.$A && typeof window.$A.get === 'function') {
            const navEvt = window.$A.get('e.force:navigateToSObject');
            if (navEvt) {
              navEvt.setParams({ recordId, slideDevName: 'detail' });
              navEvt.fire();
              return;
            }
          }
          window.location.assign(href);
        });
      });
    }

    // -------------------------------------------------------------------------
    // Shadow DOM Mounting, Cross-Object Resolution & Lifecycle
    // -------------------------------------------------------------------------
    const MOD_WALK_SKIP_TAGS = new Set([
      'SCRIPT', 'STYLE', 'LINK', 'META', 'NOSCRIPT', 'TEMPLATE',
      'SVG', 'PATH', 'G', 'DEFS', 'USE', 'SYMBOL', 'IMG', 'BR', 'HR',
      'INPUT', 'TEXTAREA', 'SELECT', 'OPTION', 'CANVAS', 'VIDEO', 'AUDIO', 'IFRAME'
    ]);

    // Leaf LWC widgets that never host records-highlights2, right-pane columns, or record lookup links.
    const MOD_LEAF_SHADOW_HOST_RE =
      /^lightning-(?:primitive-|icon$|button|formatted-(?!url$|lookup$|rich-text$)|input|textarea|combobox|helptext|badge|spinner|avatar|pill|breadcrumb|progress|slider|radio|checkbox|select|dual-listbox|timepicker|datepicker|calendar|menu-item|tab-bar|overlay)/i;

    function isInactiveModWorkspace(el) {
      if (!el || !el.classList) return false;
      if (el.getAttribute && el.getAttribute('data-sfe-turbo-inactive') === 'true') return true;
      if (el.classList.contains('slds-hide')) return true;
      const isWorkspacePanel =
        el.classList.contains('oneWorkspace') ||
        (el.tagName === 'SECTION' && el.classList.contains('tabContent'));
      if (!isWorkspacePanel) return false;
      if (el.getAttribute && el.getAttribute('aria-hidden') === 'true') return true;
      if (el.classList.contains('active') || el.classList.contains('slds-is-active')) return false;
      // Only treat as inactive if a sibling in the same container is explicitly active
      const parent = el.parentElement;
      if (parent) {
        for (let sib = parent.firstElementChild; sib; sib = sib.nextElementSibling) {
          if (sib !== el && sib.classList && (sib.classList.contains('active') || sib.classList.contains('slds-is-active'))) {
            return true;
          }
        }
      }
      return false;
    }

    // Targeted Shadow DOM walker for custom .sfe.json plugins:
    // - Only runs when at least one v2 plugin is active (0ms overhead when none are configured)
    // - Traverses both LWC Synthetic ShadowRoots (whose elements @lwc/synthetic-shadow hides from
    //   document.querySelectorAll) and Native ShadowRoots, while pruning inactive console tabs
    //   and leaf lightning-* widgets without allocating querySelectorAll('*') arrays.
    function forEachModRoot(visitor, { includeInactiveTabs = false } = {}) {
      const visitedRoots = new WeakSet();
      const stack = [];

      const enqueueRoot = (root) => {
        if (!root || visitedRoots.has(root)) return;
        visitedRoots.add(root);
        visitor(root);
        const start = root === document ? document.body : root;
        if (start && start.firstElementChild) {
          stack.push(start.firstElementChild);
        }
      };

      enqueueRoot(document);

      while (stack.length > 0) {
        let el = stack.pop();
        while (el) {
          const next = el.nextElementSibling;
          const tag = el.tagName;
          if (tag && !MOD_WALK_SKIP_TAGS.has(tag)) {
            if (includeInactiveTabs || !isInactiveModWorkspace(el)) {
              if (el.firstElementChild) {
                stack.push(el.firstElementChild);
              }
              if (el.localName && el.localName.includes('-')) {
                const sr = el.shadowRoot || el._sfShadowRoot;
                if (sr && !visitedRoots.has(sr) && !MOD_LEAF_SHADOW_HOST_RE.test(el.localName)) {
                  enqueueRoot(sr);
                }
              }
            }
          }
          el = next;
        }
      }

      for (const sr of nativeShadowRoots) {
        if (sr && !visitedRoots.has(sr) && sr.host?.isConnected !== false) {
          visitedRoots.add(sr);
          visitor(sr);
        }
      }
    }

    function getActiveInspectorMods() {
      const s = getEnhancerSettings();
      if (!s) return [];
      const mods = (s.inspectorMods && Array.isArray(s.inspectorMods.mods)) ? s.inspectorMods.mods : [];
      return mods.filter(
        (m) =>
          m &&
          m.enabled !== false &&
          m.schemaVersion === 2 &&
          m.id &&
          m.target &&
          m.target.keyPrefix &&
          Array.isArray(m.data) &&
          m.view &&
          typeof m.view === 'object' &&
          Object.values(m.view).some((v) => Array.isArray(v) && v.length > 0)
      );
    }

    const modMountedByUid = new Map(); // `${mountKey}:${uid}` -> Element
    const modVisibleMounts = new Map(); // `${mountKey}:${consoleScope}:${contextId}` -> Element
    const modCollapsedScopes = new Set();
    let nextModMountUid = 1;

    function ensureModGlobalStyles() {
      if (document.getElementById('sfe-inspector-mod-styles')) return;
      const st = document.createElement('style');
      st.id = 'sfe-inspector-mod-styles';
      st.textContent = `
        .forceHoverPanel .container {
          height: auto !important;
          overflow-y: auto !important;
        }
      `;
      (document.head || document.documentElement).appendChild(st);
    }

    function getModHostUid(hostEl, createIfMissing) {
      if (!hostEl || typeof hostEl.getAttribute !== 'function') return null;
      try {
        let uid = hostEl.getAttribute('data-sfe-mount-uid');
        if (!uid && createIfMissing) {
          uid = `sfe_${nextModMountUid++}`;
          hostEl.setAttribute('data-sfe-mount-uid', uid);
        }
        return uid;
      } catch (_) {
        return null;
      }
    }

    function trackModMountedElement(mountKey, hostKey, el) {
      const uid = getModHostUid(hostKey, true);
      if (uid && el) modMountedByUid.set(`${mountKey}:${uid}`, el);
    }

    function clearModMountedElement(mountKey, hostKey) {
      const uid = getModHostUid(hostKey, false);
      if (uid) modMountedByUid.delete(`${mountKey}:${uid}`);
    }

    function findModMountedChild(mountKey, hostKey, container, className) {
      const uid = getModHostUid(hostKey, false);
      const tracked = uid ? modMountedByUid.get(`${mountKey}:${uid}`) : null;
      const children = [];
      try {
        for (const n of container.childNodes || []) {
          if (
            n &&
            n.nodeType === 1 &&
            n.classList &&
            (n.classList.contains(className) || n.classList.contains('sfe-mod-mount')) &&
            n.dataset.sfeModId === mountKey
          ) {
            children.push(n);
          }
        }
      } catch (_) {}
      if (!children.length && typeof container.querySelector === 'function') {
        try {
          const q = container.querySelector(`[data-sfe-mod-id="${CSS && CSS.escape ? CSS.escape(mountKey) : mountKey}"]`);
          if (q) children.push(q);
        } catch (_) {}
      }

      let kept = null;
      if (tracked && tracked.isConnected && tracked.dataset && tracked.dataset.sfeModId === mountKey) {
        kept = tracked;
      } else if (children.length) {
        kept = children[0];
      }

      for (const extra of children) {
        if (extra !== kept) {
          try { extra.remove(); } catch (_) {}
        }
      }
      if (kept) trackModMountedElement(mountKey, hostKey, kept);
      return kept;
    }

    const ALL_MOD_MOUNT_SELECTOR =
      '.sfe-mod-mount, .sfe-mod-hover-box, .sfe-mod-highlights-bar, .sfe-mod-banner, .sfe-mod-rightpane-card, .sfe-mod-leftpane-card, .sfe-mod-centerpane-strip, .sfe-mod-subheader-strip';

    function clearAllModInjectedNodes() {
      for (const el of modMountedByUid.values()) {
        try { if (el && el.remove) el.remove(); } catch (_) {}
      }
      modMountedByUid.clear();
      modVisibleMounts.clear();
      forEachModRoot((root) => {
        if (!root.querySelectorAll) return;
        root.querySelectorAll(ALL_MOD_MOUNT_SELECTOR).forEach((el) => el.remove());
      }, { includeInactiveTabs: true });
    }

    function pruneStaleModNodes(activeMountKeys) {
      for (const [uidKey, el] of Array.from(modMountedByUid.entries())) {
        const mKey = el && el.dataset ? el.dataset.sfeModId : '';
        if (!el || !el.isConnected || (mKey && !activeMountKeys.has(mKey))) {
          try { if (el && el.isConnected) el.remove(); } catch (_) {}
          modMountedByUid.delete(uidKey);
        }
      }
      for (const [visKey, el] of Array.from(modVisibleMounts.entries())) {
        const mKey = el && el.dataset ? el.dataset.sfeModId : '';
        if (!el || !isModElementVisiblyRendered(el) || (mKey && !activeMountKeys.has(mKey))) {
          modVisibleMounts.delete(visKey);
        }
      }
      forEachModRoot((root) => {
        if (!root.querySelectorAll) return;
        root.querySelectorAll(ALL_MOD_MOUNT_SELECTOR).forEach((el) => {
          const mKey = el.dataset && el.dataset.sfeModId;
          if (!mKey || !activeMountKeys.has(mKey)) {
            try { el.remove(); } catch (_) {}
          }
        });
      }, { includeInactiveTabs: true });
    }

    function isModElementInInactiveWorkspace(el) {
      let cur = el;
      for (let i = 0; cur && i < 32; i++) {
        if (cur.nodeType === 1 && isInactiveModWorkspace(cur)) return true;
        const rn = cur.getRootNode ? cur.getRootNode() : null;
        cur = cur.parentElement || (rn && rn.host) || null;
      }
      return false;
    }

    function isModElementVisiblyRendered(el) {
      if (!el || !el.isConnected) return false;
      if (isModElementInInactiveWorkspace(el)) return false;
      const r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
      return !!(r && r.width > 0 && r.height > 0);
    }

    function getActiveConsoleScopeUid(el) {
      let cur = el;
      let workspaceEl = null;
      for (let i = 0; cur && i < 32; i++) {
        if (cur.nodeType === 1 && cur.classList) {
          if (cur.tagName === 'SECTION' && cur.classList.contains('tabContent')) {
            return getModHostUid(cur, true) || 'subtab';
          }
          if (!workspaceEl && cur.classList.contains('oneWorkspace')) {
            workspaceEl = cur;
          }
        }
        const rn = cur.getRootNode ? cur.getRootNode() : null;
        cur = cur.parentElement || (rn && rn.host) || null;
      }
      if (workspaceEl) return getModHostUid(workspaceEl, true) || 'ws';
      return 'std';
    }

    function extractAnyRecordIdFromText(str) {
      if (!str || typeof str !== 'string') return null;
      const m = str.match(/(?:^|\/|\b|outputLookupLink-)([a-zA-Z0-9]{15}|[a-zA-Z0-9]{18})(?:\b|\/|$|\?)/);
      if (!m) return null;
      const candidate = m[1];
      return /^[a-zA-Z0-9]{3}0[a-zA-Z0-9]{11,14}$/.test(candidate) ? candidate : null;
    }

    function extractModRecordIdByPrefix(str, prefix) {
      if (!str || !prefix) return null;
      const re = new RegExp(`(?:^|/|\\b|outputLookupLink-)(${prefix}[a-zA-Z0-9]{12,15})(?:\\b|/|$|\\?)`, 'i');
      const m = String(str).match(re);
      return m ? m[1] : null;
    }

    function readContextRecordIdByPrefix(el, prefix) {
      const pLower = String(prefix || '').toLowerCase();
      let cur = el;
      for (let i = 0; cur && i < 28; i++) {
        if (cur.nodeType === 1 && isInactiveModWorkspace(cur)) {
          return null;
        }
        try {
          if (typeof cur.recordId === 'string') {
            const matched = extractModRecordIdByPrefix(cur.recordId, prefix);
            if (matched) return matched;
            const anyId = extractAnyRecordIdFromText(cur.recordId);
            if (anyId && !anyId.toLowerCase().startsWith(pLower)) return null;
          }
          const attr = cur.getAttribute && (cur.getAttribute('data-record-id') || cur.getAttribute('record-id'));
          if (attr) {
            const matched = extractModRecordIdByPrefix(attr, prefix);
            if (matched) return matched;
            const anyId = extractAnyRecordIdFromText(attr);
            if (anyId && !anyId.toLowerCase().startsWith(pLower)) return null;
          }
        } catch (_) {}
        const rn = cur.getRootNode ? cur.getRootNode() : null;
        cur = cur.parentElement || (rn && rn.host) || null;
      }

      const path = location.pathname || '';
      const urlMatched = extractModRecordIdByPrefix(path, prefix);
      if (urlMatched) return urlMatched;
      const urlRecordMatch = path.match(/\/lightning\/r\/(?:[^/]+\/)?([a-zA-Z0-9]{15,18})(?:\/|$|\?)/i);
      if (urlRecordMatch && !urlRecordMatch[1].toLowerCase().startsWith(pLower)) {
        return null;
      }

      try {
        const subtabLinks = document.querySelectorAll(
          'li.slds-sub-tabs__item.slds-is-active a[href*="/lightning/r/"], li.slds-sub-tabs__item a[aria-selected="true"][href*="/lightning/r/"]'
        );
        for (const a of subtabLinks) {
          const href = a.getAttribute('href') || '';
          const m = extractModRecordIdByPrefix(href, prefix);
          if (m) return m;
          if (/\/lightning\/r\//i.test(href)) return null;
        }
        const activeTabLinks = document.querySelectorAll(
          `li.active a[href*="${prefix}"], li.slds-is-active a[href*="${prefix}"], a[aria-selected="true"][href*="${prefix}"]`
        );
        for (const a of activeTabLinks) {
          const m = extractModRecordIdByPrefix(a.getAttribute('href'), prefix);
          if (m) return m;
        }
      } catch (_) {}
      return null;
    }

    function sfeGetResolverCacheBucketKey(plugin, mountDesc) {
      return `${plugin.id}:${mountDesc.resolverHash || mountDesc.mountKey}`;
    }

    async function resolveCrossObjectTargetId(plugin, mountDesc, contextId, { force = false } = {}) {
      if (!mountDesc || !mountDesc.isCrossObject) return contextId;
      const keyPrefix = plugin.target.keyPrefix;
      const bucketKey = sfeGetResolverCacheBucketKey(plugin, mountDesc);
      const cacheKey = `${bucketKey}:${contextId}`;
      if (!modParentCaches.has(bucketKey)) modParentCaches.set(bucketKey, new Map());
      const pMap = modParentCaches.get(bucketKey);
      const cached = pMap.get(contextId);
      const ttl = cached && cached.targetId ? MOD_PARENT_TTL_MS : MOD_PARENT_NULL_TTL_MS;
      if (!force && cached && Date.now() - cached.cachedAt < ttl) {
        return cached.targetId;
      }
      if (modParentInFlight.has(cacheKey)) return modParentInFlight.get(cacheKey);

      const p = (async () => {
        const resolverSteps = Array.isArray(mountDesc.resolveTarget) ? mountDesc.resolveTarget : [];
        const ctxObjName = mountDesc.onObject.objectApiName;
        const stepRecords = {};
        const stepSourceRoots = {};
        let ctxRecFlat = null;

        const cleanApiLabel = (name) =>
          String(name || '')
            .replace(/__(?:c|r)$/i, '')
            .replace(/_/g, ' ')
            .trim();

        const deriveSourceLabel = (rs) => {
          if (rs && typeof rs.sourceLabel === 'string') {
            return rs.sourceLabel.trim() || null;
          }
          if (!rs || rs.type === 'recordField') return null;
          if (rs.type === 'followLookup') {
            const rootName = (rs.fromStep && stepSourceRoots[rs.fromStep]) || rs.objectApiName || rs.viaField;
            const cleaned = cleanApiLabel(rootName);
            return cleaned ? `via ${cleaned}` : null;
          }
          if (rs.type === 'relatedList') {
            const cleaned = cleanApiLabel(rs.relatedListId || rs.objectApiName);
            return cleaned ? `via ${cleaned}` : null;
          }
          return null;
        };

        const isStepInferred = (rs) => {
          if (rs && typeof rs.inferred === 'boolean') return rs.inferred;
          if (mountDesc && typeof mountDesc.inferred === 'boolean') return mountDesc.inferred;
          if (rs && rs.confidence === 'high') return false;
          if (rs && rs.confidence === 'low') return true;
          return !!(rs && rs.type !== 'recordField');
        };

        const ctxFieldSet = new Set(['Id']);
        for (const rs of resolverSteps) {
          if (rs.type === 'recordField' && Array.isArray(rs.fields)) {
            rs.fields.forEach((f) => ctxFieldSet.add(f));
          } else if (rs.type === 'followLookup' && !rs.fromStep && rs.viaField) {
            ctxFieldSet.add(rs.viaField);
          }
        }

        const ensureContextRecord = async () => {
          if (ctxRecFlat) return ctxRecFlat;
          const optFields = qualifyAuraFields(ctxObjName, Array.from(ctxFieldSet));
          const raw = await modAuraCall('aura://RecordUiController/ACTION$getRecordWithFields', {
            recordId: contextId,
            optionalFields: optFields
          }).catch(() => null);
          ctxRecFlat = raw ? flattenAuraRecord(raw) : { id: contextId };
          return ctxRecFlat;
        };

        for (const rs of resolverSteps) {
          if (!rs || !rs.type) continue;

          if (rs.type === 'recordField') {
            const rec = await ensureContextRecord();
            for (const f of rs.fields || []) {
              const m = extractModRecordIdByPrefix(sfeResolvePath(rec, f), keyPrefix);
              if (m) {
                pMap.set(contextId, { targetId: m, sourceLabel: deriveSourceLabel(rs), isInferred: isStepInferred(rs), cachedAt: Date.now() });
                return m;
              }
            }
          } else if (rs.type === 'followLookup') {
            const sourceRec = rs.fromStep ? stepRecords[rs.fromStep] : await ensureContextRecord();
            if (!sourceRec) continue;
            const linkedId = sfeResolvePath(sourceRec, rs.viaField);
            if (!linkedId || typeof linkedId !== 'string') continue;
            const directMatch = extractModRecordIdByPrefix(linkedId, keyPrefix);
            if (directMatch) {
              pMap.set(contextId, { targetId: directMatch, sourceLabel: deriveSourceLabel(rs), isInferred: isStepInferred(rs), cachedAt: Date.now() });
              return directMatch;
            }
            const optFields = qualifyAuraFields(rs.objectApiName, ['Id', ...(rs.readFields || [])]);
            const raw = await modAuraCall('aura://RecordUiController/ACTION$getRecordWithFields', {
              recordId: linkedId,
              optionalFields: optFields
            }).catch(() => null);
            const flat = raw ? flattenAuraRecord(raw) : null;
            if (rs.as && flat) {
              stepRecords[rs.as] = flat;
              stepSourceRoots[rs.as] = (rs.fromStep && stepSourceRoots[rs.fromStep]) || rs.objectApiName || rs.viaField;
            }
            if (flat) {
              for (const rf of rs.readFields || []) {
                const m = extractModRecordIdByPrefix(sfeResolvePath(flat, rf), keyPrefix);
                if (m) {
                  pMap.set(contextId, { targetId: m, sourceLabel: deriveSourceLabel(rs), isInferred: isStepInferred(rs), cachedAt: Date.now() });
                  return m;
                }
              }
            }
          } else if (rs.type === 'relatedList' && rs.relatedListId) {
            const relFields = rs.objectApiName
              ? qualifyAuraFields(rs.objectApiName, rs.fields || [])
              : rs.fields || [];
            const rels = await modFetchRelatedRecords(contextId, rs.relatedListId, relFields).catch(() => []);
            for (const r of rels) {
              const flat = flattenAuraRecord(r);
              const val = sfeResolvePath(flat, rs.lookupField);
              const m = extractModRecordIdByPrefix(val, keyPrefix);
              if (m) {
                pMap.set(contextId, { targetId: m, sourceLabel: deriveSourceLabel(rs), isInferred: isStepInferred(rs), cachedAt: Date.now() });
                return m;
              }
            }
          }
        }

        pMap.set(contextId, { targetId: null, sourceLabel: null, isInferred: false, cachedAt: Date.now() });
        return null;
      })();

      modParentInFlight.set(cacheKey, p);
      p.finally(() => modParentInFlight.delete(cacheKey));
      return p;
    }

    const modObjectThemeCache = new Map();
    const modObjectThemeInFlight = new Set();

    function getModObjectThemeInfo(objectApiName) {
      if (!objectApiName) return null;
      if (modObjectThemeCache.has(objectApiName)) return modObjectThemeCache.get(objectApiName);
      if (!modObjectThemeInFlight.has(objectApiName)) {
        modObjectThemeInFlight.add(objectApiName);
        modAuraCall('aura://RecordUiController/ACTION$getObjectInfo', { objectApiName })
          .then((info) => {
            if (info && info.themeInfo) {
              modObjectThemeCache.set(objectApiName, info.themeInfo);
              scheduleModDomScan(30);
            }
          })
          .catch(() => {})
          .finally(() => {
            modObjectThemeInFlight.delete(objectApiName);
          });
      }
      return null;
    }

    // -------------------------------------------------------------------------
    // Unified Declarative Mount Engine (Priority 1)
    // -------------------------------------------------------------------------
    const SFE_REGION_SELECTORS = {
      leftPane:
        'flexipage-record-home-scrollable-column.left-col, ' +
        '[id^="leftColumn"], ' +
        '.region-sidebar-left, ' +
        'flexipage-record-home-three-col-template-desktop2 .left-col, ' +
        'flexipage-record-home-pinned-left-sidebar-template-desktop2 .left-col',
      centerPane:
        'flexipage-record-home-scrollable-column.main-col, ' +
        '[id^="mainColumn"], ' +
        '.region-main, ' +
        'flexipage-record-home-template-desktop2 .main, ' +
        'flexipage-record-home-with-subheader-template-desktop2 .main, ' +
        'flexipage-record-home-three-col-template-desktop2 .main-col',
      rightPane:
        'flexipage-record-home-scrollable-column.right-col, ' +
        '[id^="rightColumn"], ' +
        '.region-sidebar-right, ' +
        'flexipage-record-home-template-desktop2 .sidebar, ' +
        'flexipage-record-home-three-col-template-desktop2 .right-col',
      subheader:
        '.region-subheader, ' +
        'flexipage-record-home-with-subheader-template-desktop2 [slot="subheader"], ' +
        'flexipage-record-home-pinned-header-template-desktop2 [slot="header"]'
    };

    const SFE_REGION_DEFAULTS = {
      leftPane: {
        shortKey: 'lp',
        mode: 'leftPane',
        position: 'regionStart',
        chrome: 'card',
        legacyClass: 'sfe-mod-leftpane-card'
      },
      centerPane: {
        shortKey: 'cp',
        mode: 'centerPane',
        position: 'betweenSections',
        sectionIndex: 0,
        chrome: 'strip',
        legacyClass: 'sfe-mod-centerpane-strip'
      },
      rightPane: {
        shortKey: 'rp',
        mode: 'rightPane',
        position: 'regionStart',
        chrome: 'card',
        legacyClass: 'sfe-mod-rightpane-card'
      },
      subheader: {
        shortKey: 'sh',
        mode: 'subheader',
        position: 'regionStart',
        chrome: 'strip',
        legacyClass: 'sfe-mod-subheader-strip'
      },
      highlightsPanel: {
        shortKey: 'hl',
        mode: 'highlights',
        position: 'regionEnd',
        chrome: 'cardFooter',
        legacyClass: 'sfe-mod-highlights-bar'
      },
      recordBanner: {
        shortKey: 'bn',
        mode: 'banner',
        position: 'regionStart',
        chrome: 'strip',
        legacyClass: 'sfe-mod-banner'
      },
      hoverPanel: {
        shortKey: 'hv',
        mode: 'hover',
        position: 'regionEnd',
        chrome: 'cardFooter',
        legacyClass: 'sfe-mod-hover-box'
      }
    };

    const SFE_VALID_POSITIONS = new Set([
      'regionStart',
      'regionEnd',
      'beforeSection',
      'afterSection',
      'betweenSections',
      'sectionStart',
      'sectionEnd'
    ]);

    const SFE_VALID_CHROMES = new Set(['card', 'strip', 'cardFooter', 'cardHeader', 'subtle']);

    function sfeShortHash(str) {
      let h = 2166136261;
      for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      return (h >>> 0).toString(36);
    }

    function sfeNormalizePosition(rawPos, fallbackPos) {
      if (!rawPos || typeof rawPos !== 'string') return fallbackPos;
      const p = rawPos.trim();
      if (p === 'top') return 'regionStart';
      if (p === 'bottom') return 'regionEnd';
      if (p === 'bottomOfTopSection') return 'sectionEnd';
      if (p === 'between') return 'betweenSections';
      return SFE_VALID_POSITIONS.has(p) ? p : fallbackPos;
    }

    function sfeParseSectionGapSide(raw) {
      if (typeof raw === 'number' && Number.isFinite(raw)) {
        return { kind: 'factor', value: Math.min(3, Math.max(0, raw)) };
      }
      if (typeof raw === 'string') {
        const s = raw.trim().toLowerCase();
        if (!s) return null;
        if (s === 'raw' || s === 'off') return { kind: 'raw' };
        if (s === 'none' || s === '0') return { kind: 'px', value: 0 };
        if (s === 'tight' || s === 'quarter') return { kind: 'factor', value: 0.25 };
        if (s === 'half' || s === 'split') return { kind: 'factor', value: 0.5 };
        if (s === 'three-quarters' || s === 'comfy') return { kind: 'factor', value: 0.75 };
        if (s === 'full' || s === 'match' || s === 'equal' || s === 'normal') return { kind: 'factor', value: 1 };
        const tok = sfeLookupSpaceToken(s);
        if (tok !== null) return { kind: 'css', value: tok };
        if (/^\d+(?:\.\d+)?$/.test(s)) {
          return { kind: 'factor', value: Math.min(3, Math.max(0, parseFloat(s))) };
        }
      }
      return null;
    }

    function sfeNormalizeSectionGap(rawSectionGap, centerBetweenFlag) {
      if (centerBetweenFlag === false || rawSectionGap === false) {
        return { mode: 'raw', top: null, bottom: null };
      }
      const defaultSide = { kind: 'factor', value: 0.5 };
      if (rawSectionGap === undefined || rawSectionGap === null || rawSectionGap === true) {
        return { mode: 'auto', top: defaultSide, bottom: defaultSide };
      }
      if (typeof rawSectionGap === 'number' || typeof rawSectionGap === 'string') {
        const parsed = sfeParseSectionGapSide(rawSectionGap);
        if (parsed && parsed.kind === 'raw') return { mode: 'raw', top: null, bottom: null };
        const side = parsed || defaultSide;
        return { mode: 'auto', top: side, bottom: side };
      }
      if (typeof rawSectionGap === 'object' && !Array.isArray(rawSectionGap)) {
        const topRaw = rawSectionGap.top ?? rawSectionGap.y;
        const botRaw = rawSectionGap.bottom ?? rawSectionGap.y;
        const topP = topRaw !== undefined ? sfeParseSectionGapSide(topRaw) : defaultSide;
        const botP = botRaw !== undefined ? sfeParseSectionGapSide(botRaw) : defaultSide;
        if ((topP && topP.kind === 'raw') || (botP && botP.kind === 'raw')) {
          return { mode: 'raw', top: null, bottom: null };
        }
        return {
          mode: 'auto',
          top: topP || defaultSide,
          bottom: botP || defaultSide
        };
      }
      return { mode: 'auto', top: defaultSide, bottom: defaultSide };
    }

    function sfeResolveGapSidePx(sideSpec, explicitMarginCss, baseNativeGapPx) {
      if (explicitMarginCss !== null) return sfeCssLenToPx(explicitMarginCss);
      if (!sideSpec) return Math.max(3, Math.round(baseNativeGapPx * 0.5));
      if (sideSpec.kind === 'px') return sideSpec.value;
      if (sideSpec.kind === 'css') return sfeCssLenToPx(sideSpec.value);
      if (sideSpec.kind === 'factor') {
        return sideSpec.value === 0 ? 0 : Math.round(baseNativeGapPx * sideSpec.value);
      }
      return Math.max(3, Math.round(baseNativeGapPx * 0.5));
    }

    function sfeNormalizeSingleMount(plugin, region, rawCfg, mountKey) {
      const def = SFE_REGION_DEFAULTS[region];
      if (!def || !rawCfg) return null;
      if (typeof rawCfg === 'object' && rawCfg.enabled === false) return null;
      const cfg = typeof rawCfg === 'object' ? rawCfg : {};

      const rawChrome = typeof cfg.chrome === 'string' ? cfg.chrome.trim() : '';
      const chrome = SFE_VALID_CHROMES.has(rawChrome) ? rawChrome : def.chrome;
      const implicitFallbackPos =
        region === 'centerPane' && !cfg.position
          ? chrome === 'cardFooter'
            ? 'sectionEnd'
            : chrome === 'cardHeader'
            ? 'sectionStart'
            : 'betweenSections'
          : def.position;
      const position = sfeNormalizePosition(cfg.position, implicitFallbackPos);
      const sectionGap = sfeNormalizeSectionGap(cfg.sectionGap, cfg.centerBetweenSections);
      const centerBetweenSections = sectionGap.mode !== 'raw';
      const rawFallback = typeof cfg.fallbackPosition === 'string' ? cfg.fallbackPosition.trim() : '';
      const fallbackPosition =
        rawFallback === 'regionEnd' || rawFallback === 'none' || rawFallback === 'regionStart'
          ? rawFallback
          : 'regionStart';
      const sectionIndex =
        typeof cfg.sectionIndex === 'number' && Number.isInteger(cfg.sectionIndex)
          ? cfg.sectionIndex
          : def.sectionIndex !== undefined
          ? def.sectionIndex
          : 0;
      const sectionMatch = cfg.sectionMatch && typeof cfg.sectionMatch === 'object' ? cfg.sectionMatch : null;
      const showHeader = typeof cfg.showHeader === 'boolean' ? cfg.showHeader : chrome === 'card';
      const collapsible = Boolean(cfg.collapsible);
      const defaultCollapsed = Boolean(cfg.defaultCollapsed);
      const spacing = cfg.spacing && typeof cfg.spacing === 'object' ? cfg.spacing : null;
      const when = cfg.when || null;
      const viewName = typeof cfg.view === 'string' ? cfg.view.trim() : '';
      const onObject = cfg.onObject && typeof cfg.onObject === 'object' && cfg.onObject.keyPrefix ? cfg.onObject : null;
      const resolveTarget = Array.isArray(cfg.resolveTarget) ? cfg.resolveTarget : [];
      const isCrossObject = Boolean(onObject && onObject.keyPrefix);
      const showLoading =
        typeof cfg.showLoading === 'boolean'
          ? cfg.showLoading
          : region === 'hoverPanel' || (chrome === 'card' && !when);
      const resolverHash = isCrossObject
        ? sfeShortHash(JSON.stringify([onObject, resolveTarget, cfg.inferred]))
        : '';
      const configSig = sfeShortHash(
        JSON.stringify([
          region,
          viewName,
          position,
          sectionIndex,
          sectionMatch,
          fallbackPosition,
          chrome,
          showHeader,
          collapsible,
          defaultCollapsed,
          spacing,
          sectionGap,
          centerBetweenSections,
          when,
          showLoading,
          resolverHash
        ])
      );

      return {
        pluginId: plugin.id,
        mountKey,
        region,
        mode: def.mode,
        legacyClass: def.legacyClass,
        viewName,
        position,
        sectionIndex,
        sectionMatch,
        fallbackPosition,
        chrome,
        showHeader,
        collapsible,
        defaultCollapsed,
        spacing,
        sectionGap,
        centerBetweenSections,
        when,
        onObject,
        resolveTarget,
        inferred: typeof cfg.inferred === 'boolean' ? cfg.inferred : undefined,
        isCrossObject,
        resolverHash,
        showLoading,
        configSig
      };
    }

    function sfeNormalizePluginMounts(plugin) {
      const mounts = (plugin && plugin.mounts && typeof plugin.mounts === 'object') ? plugin.mounts : {};
      const out = [];
      for (const region of [
        'hoverPanel',
        'recordBanner',
        'highlightsPanel',
        'subheader',
        'leftPane',
        'centerPane',
        'rightPane'
      ]) {
        if (mounts[region]) {
          const mKey = region === 'rightPane' ? plugin.id : `${plugin.id}:${SFE_REGION_DEFAULTS[region].shortKey}`;
          const desc = sfeNormalizeSingleMount(plugin, region, mounts[region], mKey);
          if (desc) out.push(desc);
        }
      }
      if (Array.isArray(mounts.placements)) {
        mounts.placements.forEach((pl, idx) => {
          if (!pl || typeof pl !== 'object' || pl.enabled === false) return;
          const region = String(pl.region || pl.mount || 'centerPane').trim();
          if (!SFE_REGION_DEFAULTS[region]) return;
          const plId = typeof pl.id === 'string' && pl.id.trim() ? pl.id.trim() : String(idx);
          const desc = sfeNormalizeSingleMount(plugin, region, pl, `${plugin.id}:pl:${plId}`);
          if (desc) out.push(desc);
        });
      }
      return out;
    }

    function sfeCollectSectionTextAndTags(rootNode, maxDepth = 3) {
      const tags = new Set();
      const headerChunks = [];
      const textChunks = [];
      const HEADER_SEL = '.slds-card__header-title, .slds-page-header__title, h1, h2, h3, [role="heading"]';

      const walk = (node, depth) => {
        if (!node || depth > maxDepth) return;
        if (node.nodeType === 1) {
          if (node.classList && node.classList.contains('sfe-mod-mount')) return;
          if (node.localName) tags.add(node.localName.toLowerCase());
          try {
            if (node.matches && node.matches(HEADER_SEL)) {
              const t = (node.textContent || '').trim();
              if (t) headerChunks.push(t);
            }
          } catch (_) {}
          const sr = node.shadowRoot || node._sfShadowRoot;
          if (sr) walk(sr, depth + 1);
        }
        for (let c = node.firstChild; c; c = c.nextSibling) {
          if (c.nodeType === 3) {
            const t = (c.nodeValue || '').trim();
            if (t) textChunks.push(t);
          } else if (c.nodeType === 1) {
            walk(c, depth);
          }
        }
      };

      walk(rootNode, 0);
      return {
        tags,
        headerText: headerChunks.join(' ').toLowerCase(),
        fullText: textChunks.join(' ').toLowerCase()
      };
    }

    function sfeHasActiveSectionMatchCriteria(matchCfg) {
      if (!matchCfg || typeof matchCfg !== 'object') return false;
      return Boolean(
        (typeof matchCfg.tag === 'string' && matchCfg.tag.trim()) ||
        (typeof matchCfg.componentId === 'string' && matchCfg.componentId.trim()) ||
        (typeof matchCfg.headerContains === 'string' && matchCfg.headerContains.trim()) ||
        (typeof matchCfg.textContains === 'string' && matchCfg.textContains.trim())
      );
    }

    function sfeDoesSectionMatch(sec, matchCfg) {
      const wantTag = typeof matchCfg.tag === 'string' ? matchCfg.tag.trim().toLowerCase() : '';
      const wantCid = typeof matchCfg.componentId === 'string' ? matchCfg.componentId.trim().toLowerCase() : '';
      const wantHdr = typeof matchCfg.headerContains === 'string' ? matchCfg.headerContains.trim().toLowerCase() : '';
      const wantTxt = typeof matchCfg.textContains === 'string' ? matchCfg.textContains.trim().toLowerCase() : '';

      if (wantCid) {
        const directCid = (
          (sec.getAttribute && (sec.getAttribute('data-component-id') || sec.getAttribute('data-target-selection-name'))) ||
          ''
        ).toLowerCase();
        let cidHit = directCid === wantCid || (directCid && directCid.includes(wantCid));
        if (!cidHit && sec.querySelector) {
          const sub = sec.querySelector('[data-component-id], [data-target-selection-name]');
          if (sub) {
            const subCid = (sub.getAttribute('data-component-id') || sub.getAttribute('data-target-selection-name') || '').toLowerCase();
            cidHit = subCid === wantCid || (subCid && subCid.includes(wantCid));
          }
        }
        if (!cidHit) return false;
      }

      if (wantTag || wantHdr || wantTxt) {
        const info = sfeCollectSectionTextAndTags(sec, 3);
        if (wantTag && !info.tags.has(wantTag)) return false;
        if (wantHdr && !info.headerText.includes(wantHdr)) return false;
        if (wantTxt && !info.fullText.includes(wantTxt)) return false;
      }

      return true;
    }

    function sfeEnsureHighlightsAutoHeight(host, sr, container) {
      if (host && sr && !host.hasAttribute('data-sfe-highlights-styled')) {
        host.setAttribute('data-sfe-highlights-styled', '1');
        const srStyle = document.createElement('style');
        srStyle.className = 'sfe-highlights-shadow-style';
        srStyle.textContent = `
          .highlights.slds-page-header {
            height: auto !important;
            min-height: 51.5px !important;
          }
        `;
        sr.appendChild(srStyle);
      }
      if (container && container.style && container.style.height !== 'auto') {
        container.style.height = 'auto';
      }
    }

    function sfeFindSectionCardSurface(sectionEl) {
      if (!sectionEl || !sectionEl.querySelector) return null;
      const direct = sectionEl.querySelector(
        ':scope > .slds-card, :scope > article.slds-card, :scope > .highlights.slds-page-header'
      );
      if (direct) return direct;
      for (const child of sectionEl.children || []) {
        if (!child || (child.classList && child.classList.contains('sfe-mod-mount'))) continue;
        if (child.localName === 'records-highlights2') {
          const sr = child.shadowRoot || child._sfShadowRoot || child;
          const hl = sr.querySelector && sr.querySelector('.highlights.slds-page-header');
          if (hl) {
            sfeEnsureHighlightsAutoHeight(child, sr, hl);
            return hl;
          }
        }
        const sr = child.shadowRoot || child._sfShadowRoot;
        if (sr && sr.querySelector) {
          const innerCard = sr.querySelector(':scope > .slds-card, :scope > article.slds-card');
          if (innerCard) return innerCard;
        }
      }
      return null;
    }

    function sfeCollectVisibleSections(regionCol, includeNestedFlexi = false) {
      const allComps = Array.from(regionCol.querySelectorAll('flexipage-component2'));
      const visibleComps = allComps.filter((comp) => {
        if (comp.closest && comp.closest('.sfe-mod-mount')) return false;
        if (!includeNestedFlexi) {
          let p = comp.parentElement;
          while (p && p !== regionCol) {
            if (p.localName === 'flexipage-component2') return false;
            p = p.parentElement;
          }
        }
        const r = comp.getBoundingClientRect ? comp.getBoundingClientRect() : null;
        return !!(r && r.width > 0 && r.height > 0);
      });
      if (visibleComps.length > 0) return visibleComps;

      const directChildren = [];
      for (const child of regionCol.children || []) {
        if (!child || child.nodeType !== 1) continue;
        if (
          (child.classList && child.classList.contains('sfe-mod-mount')) ||
          (child.dataset && child.dataset.sfeModId)
        ) {
          continue;
        }
        const r = child.getBoundingClientRect ? child.getBoundingClientRect() : null;
        if (r && r.width > 0 && r.height > 0) directChildren.push(child);
      }
      return directChildren;
    }

    function sfeResolveRegionAnchor(regionCol, mountDesc) {
      const pos = mountDesc.position;
      if (pos === 'regionStart' || pos === 'regionEnd') {
        return {
          action: pos === 'regionStart' ? 'prepend' : 'append',
          parent: regionCol,
          refNode: null,
          insideCard: false,
          betweenSections:
            mountDesc.centerBetweenSections !== false &&
            (mountDesc.region === 'subheader' || (pos === 'regionStart' && mountDesc.chrome !== 'card'))
        };
      }

      const hasMatch = sfeHasActiveSectionMatchCriteria(mountDesc.sectionMatch);
      let candidates = sfeCollectVisibleSections(regionCol, false);
      let matchedSections = hasMatch
        ? candidates.filter((sec) => sfeDoesSectionMatch(sec, mountDesc.sectionMatch))
        : candidates;

      if (hasMatch && !matchedSections.length) {
        const deepCandidates = sfeCollectVisibleSections(regionCol, true);
        matchedSections = deepCandidates.filter((sec) => sfeDoesSectionMatch(sec, mountDesc.sectionMatch));
      }

      let chosenSection = null;
      let chosenIdx = -1;
      if (matchedSections.length > 0) {
        const rawIdx = hasMatch && typeof mountDesc.sectionIndex !== 'number' ? 0 : mountDesc.sectionIndex;
        const normIdx = rawIdx < 0 ? matchedSections.length + rawIdx : rawIdx;
        if (normIdx >= 0 && normIdx < matchedSections.length) {
          chosenSection = matchedSections[normIdx];
          chosenIdx = normIdx;
        }
      }

      if (!chosenSection) {
        if (mountDesc.fallbackPosition === 'none') return null;
        return {
          action: mountDesc.fallbackPosition === 'regionEnd' ? 'append' : 'prepend',
          parent: regionCol,
          refNode: null,
          insideCard: false,
          betweenSections: mountDesc.centerBetweenSections !== false && mountDesc.chrome !== 'card'
        };
      }

      if (pos === 'betweenSections') {
        // When a column only has a single tall feed/tabset section and a Header/Highlights region sits above it,
        // place before Section 0 so the mount centers between the Header above and Section 0 below.
        let action = 'after';
        if (!hasMatch && chosenIdx === 0 && candidates.length === 1) {
          const secRect = chosenSection.getBoundingClientRect ? chosenSection.getBoundingClientRect() : null;
          const headerAbove = secRect ? sfeFindVisualNeighborAbove(regionCol, secRect) : null;
          if (headerAbove && secRect && secRect.height > 260) {
            action = 'before';
          }
        }
        return {
          action,
          parent: chosenSection.parentNode || chosenSection.parentElement || regionCol,
          refNode: chosenSection,
          insideCard: false,
          betweenSections: mountDesc.centerBetweenSections !== false
        };
      }

      if (pos === 'beforeSection' || pos === 'afterSection') {
        return {
          action: pos === 'beforeSection' ? 'before' : 'after',
          parent: chosenSection.parentNode || chosenSection.parentElement || regionCol,
          refNode: chosenSection,
          insideCard: false,
          betweenSections: mountDesc.centerBetweenSections !== false
        };
      }

      const cardSurface = sfeFindSectionCardSurface(chosenSection);
      return {
        action: pos === 'sectionStart' ? 'prepend' : 'append',
        parent: cardSurface || chosenSection,
        refNode: null,
        insideCard: Boolean(cardSurface),
        betweenSections: false
      };
    }

    function sfeSyncMountSlotAttr(el, refNode, copySlot) {
      if (!el || typeof el.setAttribute !== 'function') return;
      if (copySlot && refNode && typeof refNode.getAttribute === 'function') {
        const refSlot = refNode.getAttribute('slot');
        if (refSlot) {
          if (el.getAttribute('slot') !== refSlot) el.setAttribute('slot', refSlot);
          return;
        }
      }
      if (typeof el.hasAttribute === 'function' && el.hasAttribute('slot')) {
        el.removeAttribute('slot');
      }
    }

    function sfePlaceMountedElement(el, anchor) {
      if (!el || !anchor || !anchor.parent) return;
      if (anchor.action === 'prepend') {
        sfeSyncMountSlotAttr(el, null, false);
        if (el.parentNode !== anchor.parent || anchor.parent.firstElementChild !== el) {
          try {
            if (typeof anchor.parent.prepend === 'function') anchor.parent.prepend(el);
            else anchor.parent.insertBefore(el, anchor.parent.firstChild || null);
          } catch (_) {}
        }
        return;
      }
      if (anchor.action === 'append') {
        sfeSyncMountSlotAttr(el, null, false);
        if (el.parentNode !== anchor.parent || anchor.parent.lastElementChild !== el) {
          try {
            anchor.parent.appendChild(el);
          } catch (_) {}
        }
        return;
      }
      if ((anchor.action === 'before' || anchor.action === 'after') && anchor.refNode) {
        const ref = anchor.refNode;
        const actualParent = ref.parentNode || anchor.parent;
        if (!actualParent) return;
        sfeSyncMountSlotAttr(el, ref, true);

        const siblings = actualParent.childNodes ? Array.from(actualParent.childNodes) : [];
        const refIdx = siblings.indexOf(ref);

        if (refIdx >= 0) {
          if (anchor.action === 'before') {
            if (el.parentNode === actualParent && refIdx > 0 && siblings[refIdx - 1] === el) return;
            try {
              actualParent.insertBefore(el, ref);
              return;
            } catch (_) {}
          } else {
            if (el.parentNode === actualParent && siblings[refIdx + 1] === el) return;
            const nextRef = siblings[refIdx + 1] || null;
            try {
              actualParent.insertBefore(el, nextRef);
              return;
            } catch (_) {}
          }
        }

        // Fallback 1: Element.insertAdjacentElement handles some @lwc/synthetic-shadow slot projections
        if (typeof ref.insertAdjacentElement === 'function') {
          try {
            ref.insertAdjacentElement(anchor.action === 'before' ? 'beforebegin' : 'afterend', el);
            if (el.parentNode) return;
          } catch (_) {}
        }

        // Fallback 2: Mount safely inside refNode itself so synthetic-shadow owner boundaries never throw
        sfeSyncMountSlotAttr(el, null, false);
        try {
          if (anchor.action === 'before') {
            if (el.parentNode !== ref || ref.firstElementChild !== el) {
              if (typeof ref.prepend === 'function') ref.prepend(el);
              else ref.insertBefore(el, ref.firstChild || null);
            }
          } else if (el.parentNode !== ref || ref.lastElementChild !== el) {
            ref.appendChild(el);
          }
        } catch (_) {}
      }
    }

    function sfeCssLenToPx(cssVal) {
      if (!cssVal || cssVal === '0') return 0;
      const s = String(cssVal).trim().toLowerCase();
      const n = parseFloat(s);
      if (!Number.isFinite(n)) return 0;
      if (s.endsWith('rem') || s.endsWith('em')) {
        let rootPx = 16;
        try {
          if (window.getComputedStyle && document.documentElement) {
            const fs = parseFloat(window.getComputedStyle(document.documentElement).fontSize);
            if (Number.isFinite(fs) && fs > 0) rootPx = fs;
          }
        } catch (_) {}
        return Math.round(n * rootPx);
      }
      return Math.round(n);
    }

    function sfeGetVisualSectionBounds(rootEl) {
      if (!rootEl || !rootEl.getBoundingClientRect) return null;
      if (rootEl.classList && rootEl.classList.contains('sfe-mod-mount')) {
        const inner = rootEl.firstElementChild || rootEl;
        const r = inner.getBoundingClientRect ? inner.getBoundingClientRect() : null;
        return r && r.width > 0 && r.height > 0 ? { top: r.top, bottom: r.bottom, left: r.left, right: r.right } : null;
      }

      const SURFACE_SEL =
        '.slds-card, article.slds-card, .highlights.slds-page-header, .slds-tabs_card, .slds-tabs_default, .slds-panel, .slds-box, .forcePageBlock';
      const surfaceRects = [];
      const blockRects = [];

      const walk = (node, depth) => {
        if (!node || depth > 5) return;
        if (node.nodeType === 1) {
          if (
            (node.classList && (node.classList.contains('sfe-mod-mount') || node.classList.contains('slds-hide'))) ||
            (node.dataset && node.dataset.sfeModId)
          ) {
            return;
          }
          let disp = '';
          let pos = '';
          try {
            if (window.getComputedStyle) {
              const cs = window.getComputedStyle(node);
              disp = cs ? cs.display || '' : '';
              pos = cs ? cs.position || '' : '';
            }
          } catch (_) {}
          if (disp === 'none' || pos === 'fixed' || pos === 'absolute') return;

          const r = node.getBoundingClientRect ? node.getBoundingClientRect() : null;
          const hasBox = Boolean(r && r.width > 0 && r.height > 0);
          if (hasBox) {
            let isSurface = false;
            try {
              isSurface = Boolean(node.matches && node.matches(SURFACE_SEL));
            } catch (_) {}
            if (isSurface) {
              surfaceRects.push(r);
              return;
            }
            if (disp !== 'inline' && disp !== 'contents') {
              blockRects.push(r);
            }
          }
          const sr = node.shadowRoot || node._sfShadowRoot;
          if (sr) walk(sr, depth + 1);
        }
        for (let c = node.firstElementChild; c; c = c.nextElementSibling) {
          walk(c, depth + 1);
        }
      };

      walk(rootEl, 0);
      const chosen = surfaceRects.length > 0 ? surfaceRects : blockRects;
      if (chosen.length > 0) {
        let top = Infinity;
        let bottom = -Infinity;
        let left = Infinity;
        let right = -Infinity;
        for (const r of chosen) {
          if (r.top < top) top = r.top;
          if (r.bottom > bottom) bottom = r.bottom;
          if (r.left !== undefined && r.left < left) left = r.left;
          if (r.right !== undefined && r.right > right) right = r.right;
        }
        if (bottom > top) return { top, bottom, left, right };
      }

      const fallback = rootEl.getBoundingClientRect();
      return fallback && fallback.width > 0 && fallback.height > 0
        ? { top: fallback.top, bottom: fallback.bottom, left: fallback.left, right: fallback.right }
        : null;
    }

    function sfeFindVisualNeighborAbove(containerEl, refRect) {
      if (!containerEl || !refRect || refRect.width <= 0) return null;
      let scopeRoot = containerEl;
      let cur = containerEl;
      for (let i = 0; cur && i < 24; i++) {
        if (cur.nodeType === 1 && cur.classList && (cur.classList.contains('tabContent') || cur.classList.contains('oneWorkspace'))) {
          scopeRoot = cur;
          break;
        }
        const rn = cur.getRootNode ? cur.getRootNode() : null;
        cur = cur.parentElement || (rn && rn.host) || null;
      }
      if (!cur && document.body) scopeRoot = document.body;

      let best = null;
      const HEADER_CANDIDATES = 'records-highlights2, .region-subheader, .region-header, [slot="header"], [slot="subheader"]';
      const checkRoot = (rNode) => {
        if (!rNode || !rNode.querySelectorAll) return;
        for (const cand of rNode.querySelectorAll(HEADER_CANDIDATES)) {
          if (cand === containerEl || cand.contains(containerEl) || containerEl.contains(cand)) continue;
          if (isModElementInInactiveWorkspace(cand)) continue;
          const b = sfeGetVisualSectionBounds(cand);
          if (!b) continue;
          const horizOverlap =
            b.left === undefined || refRect.left === undefined || (b.right > refRect.left + 16 && b.left < refRect.right - 16);
          if (!horizOverlap) continue;
          const dist = refRect.top - b.bottom;
          if (dist >= -4 && dist <= 36) {
            if (!best || b.bottom > best.bottom) best = b;
          }
        }
      };

      forEachModRoot((root) => {
        if (scopeRoot === document.body || root === document || (root.host && scopeRoot.contains && scopeRoot.contains(root.host))) {
          checkRoot(root);
        }
      });
      return best;
    }

    function sfeFindVisualNeighborBelow(containerEl, refRect) {
      if (!containerEl || !refRect || refRect.width <= 0) return null;
      let best = null;
      const COL_CANDIDATES = `${SFE_REGION_SELECTORS.centerPane}, flexipage-component2`;
      forEachModRoot((root) => {
        if (!root || !root.querySelectorAll) return;
        for (const cand of root.querySelectorAll(COL_CANDIDATES)) {
          if (cand === containerEl || cand.contains(containerEl) || containerEl.contains(cand)) continue;
          if (isModElementInInactiveWorkspace(cand)) continue;
          const b = sfeGetVisualSectionBounds(cand);
          if (!b) continue;
          const horizOverlap =
            b.left === undefined || refRect.left === undefined || (b.right > refRect.left + 16 && b.left < refRect.right - 16);
          if (!horizOverlap) continue;
          const dist = b.top - refRect.bottom;
          if (dist >= -4 && dist <= 36) {
            if (!best || b.top < best.top) best = b;
          }
        }
      });
      return best;
    }

    function sfeBalanceInterSectionGap(wrapper, mountDesc, anchor, baseWrapperCss) {
      if (!wrapper || !anchor || !anchor.betweenSections || !wrapper.isConnected) return false;
      wrapper.style.cssText = baseWrapperCss;

      const wrapRect = wrapper.getBoundingClientRect ? wrapper.getBoundingClientRect() : null;
      if (!wrapRect || wrapRect.width <= 0 || wrapRect.height <= 0) return false;

      const horizMatches = (b) =>
        b &&
        (b.left === undefined ||
          wrapRect.left === undefined ||
          (b.right > wrapRect.left + 16 && b.left < wrapRect.right - 16));

      let prevSib = wrapper.previousElementSibling;
      let prevBounds = null;
      while (prevSib) {
        const candBounds = sfeGetVisualSectionBounds(prevSib);
        if (horizMatches(candBounds)) {
          prevBounds = candBounds;
          break;
        }
        prevSib = prevSib.previousElementSibling;
      }
      // If synthetic-shadow fallback placed wrapper at the start of refNode, check refNode's previous sibling
      if (!prevBounds && anchor.refNode && wrapper.parentNode === anchor.refNode) {
        let outerPrev = anchor.refNode.previousElementSibling;
        while (outerPrev) {
          const candBounds = sfeGetVisualSectionBounds(outerPrev);
          if (horizMatches(candBounds)) {
            prevBounds = candBounds;
            break;
          }
          outerPrev = outerPrev.previousElementSibling;
        }
      }
      if (!prevBounds) {
        prevBounds = sfeFindVisualNeighborAbove(anchor.parent, wrapRect);
      }

      let nextSib = wrapper.nextElementSibling;
      let nextBounds = null;
      while (nextSib) {
        const candBounds = sfeGetVisualSectionBounds(nextSib);
        if (horizMatches(candBounds)) {
          nextBounds = candBounds;
          break;
        }
        nextSib = nextSib.nextElementSibling;
      }
      // If synthetic-shadow fallback placed wrapper at the end of refNode, check refNode's next sibling
      if (!nextBounds && anchor.refNode && wrapper.parentNode === anchor.refNode) {
        let outerNext = anchor.refNode.nextElementSibling;
        while (outerNext) {
          const candBounds = sfeGetVisualSectionBounds(outerNext);
          if (horizMatches(candBounds)) {
            nextBounds = candBounds;
            outerNext = null;
            break;
          }
          outerNext = outerNext.nextElementSibling;
        }
      }
      if (!nextBounds && mountDesc.region === 'subheader') {
        nextBounds = sfeFindVisualNeighborBelow(anchor.parent, wrapRect);
      }

      const mSpec = mountDesc.spacing ? sfeResolveBoxSpacingSpec(mountDesc.spacing, 'margin') : { top: null, bottom: null };
      const pSpec = mountDesc.spacing ? sfeResolveBoxSpacingSpec(mountDesc.spacing, 'padding') : { top: null, bottom: null };
      const basePadTopPx = pSpec.top !== null ? sfeCssLenToPx(pSpec.top) : 0;
      const basePadBottomPx = pSpec.bottom !== null ? sfeCssLenToPx(pSpec.bottom) : 0;
      const gapCfg = mountDesc.sectionGap || { top: { kind: 'factor', value: 0.5 }, bottom: { kind: 'factor', value: 0.5 } };

      // Single-sided edge (e.g. only previous section above or only next section below)
      if (!prevBounds || !nextBounds) {
        if (prevBounds && !nextBounds && wrapRect.top >= prevBounds.bottom - 4) {
          const intrinsicAbove = Math.round(wrapRect.top - prevBounds.bottom);
          const wantTop = sfeResolveGapSidePx(gapCfg.top, mSpec.top, 12);
          const deltaTop = Math.round(wantTop - intrinsicAbove);
          if (mountDesc.chrome === 'strip' && deltaTop > 0) {
            wrapper.style.paddingTop = `${basePadTopPx + deltaTop}px`;
          } else if (deltaTop !== 0) {
            wrapper.style.marginTop = `${deltaTop}px`;
          }
        } else if (!prevBounds && nextBounds && nextBounds.top >= wrapRect.bottom - 4) {
          const intrinsicBelow = Math.round(nextBounds.top - wrapRect.bottom);
          const wantBottom = sfeResolveGapSidePx(gapCfg.bottom, mSpec.bottom, 12);
          const deltaBottom = Math.round(wantBottom - intrinsicBelow);
          if (mountDesc.chrome === 'strip' && deltaBottom > 0) {
            wrapper.style.paddingBottom = `${basePadBottomPx + deltaBottom}px`;
          } else if (deltaBottom !== 0) {
            wrapper.style.marginBottom = `${deltaBottom}px`;
          }
        }
        return false;
      }

      // Guard non-stacked / non-layout mock coordinates
      if (
        prevBounds.top >= nextBounds.top ||
        wrapRect.top < prevBounds.bottom - 4 ||
        nextBounds.top < wrapRect.bottom - 4
      ) {
        const fbTopPx = sfeResolveGapSidePx(gapCfg.top, mSpec.top, 12);
        const fbBotPx = sfeResolveGapSidePx(gapCfg.bottom, mSpec.bottom, 12);
        if (mSpec.top === null) wrapper.style.marginTop = `${fbTopPx}px`;
        if (mSpec.bottom === null) wrapper.style.marginBottom = `${fbBotPx}px`;
        return false;
      }

      const intrinsicAbove = Math.max(0, Math.round(wrapRect.top - prevBounds.bottom));
      const intrinsicBelow = Math.max(0, Math.round(nextBounds.top - wrapRect.bottom));
      const nativeGap = Math.max(intrinsicAbove, intrinsicBelow);
      const baseNativeGapPx = nativeGap > 0 ? Math.min(28, nativeGap) : 12;

      const targetTopPx = sfeResolveGapSidePx(gapCfg.top, mSpec.top, baseNativeGapPx);
      const targetBottomPx = sfeResolveGapSidePx(gapCfg.bottom, mSpec.bottom, baseNativeGapPx);

      const deltaTop = Math.round(targetTopPx - intrinsicAbove);
      const deltaBottom = Math.round(targetBottomPx - intrinsicBelow);

      if (mountDesc.chrome === 'strip') {
        if (deltaTop > 0) {
          wrapper.style.paddingTop = `${basePadTopPx + deltaTop}px`;
        } else if (deltaTop < 0) {
          wrapper.style.marginTop = `${deltaTop}px`;
        }
        if (deltaBottom > 0) {
          wrapper.style.paddingBottom = `${basePadBottomPx + deltaBottom}px`;
        } else if (deltaBottom < 0) {
          wrapper.style.marginBottom = `${deltaBottom}px`;
        }
      } else {
        if (deltaTop !== 0) wrapper.style.marginTop = `${deltaTop}px`;
        if (deltaBottom !== 0) wrapper.style.marginBottom = `${deltaBottom}px`;
        // Compensate if block margin-collapse absorbed part of a positive margin
        const afterWrap = wrapper.getBoundingClientRect();
        if (deltaTop > 0 && afterWrap) {
          const actualTop = Math.round(afterWrap.top - prevBounds.bottom);
          if (actualTop < targetTopPx) {
            wrapper.style.marginTop = `${deltaTop + (targetTopPx - actualTop)}px`;
          }
        }
        const afterNext = nextSib ? sfeGetVisualSectionBounds(nextSib) : nextBounds;
        const afterWrap2 = wrapper.getBoundingClientRect();
        if (deltaBottom > 0 && afterWrap2 && afterNext) {
          const actualBottom = Math.round(afterNext.top - afterWrap2.bottom);
          if (actualBottom < targetBottomPx) {
            wrapper.style.marginBottom = `${deltaBottom + (targetBottomPx - actualBottom)}px`;
          }
        }
      }
      return true;
    }

    function sfeBuildMountWrapperCss(mountDesc, anchor, isInferred) {
      const chrome = mountDesc.chrome;
      const pos = mountDesc.position;
      const region = mountDesc.region;
      const insideCard = Boolean(anchor && anchor.insideCard);
      const betweenSections = Boolean(anchor && anchor.betweenSections);

      let mTop = '0';
      let mRight = '0';
      let mBottom = '0';
      let mLeft = '0';

      if (!betweenSections) {
        if (region === 'highlightsPanel') {
          mTop = '0.5rem';
        } else if (region === 'recordBanner') {
          mBottom = '0.5rem';
        } else if (chrome === 'card') {
          if (pos === 'sectionEnd' || pos === 'afterSection') mTop = '0.5rem';
          if (pos === 'regionStart' || pos === 'beforeSection' || pos === 'afterSection') mBottom = '0.75rem';
        } else if (chrome === 'subtle') {
          if (pos === 'sectionEnd' || pos === 'afterSection') mTop = '0.4rem';
          if (pos === 'regionStart' || pos === 'beforeSection' || pos === 'afterSection') mBottom = '0.5rem';
        } else if (chrome === 'cardFooter') {
          mTop = insideCard ? '0.5rem' : '0.35rem';
        } else if (chrome === 'cardHeader') {
          mBottom = '0.5rem';
        } else {
          // strip
          if (pos === 'regionStart' || pos === 'beforeSection') mBottom = '0.5rem';
          else mTop = '0.35rem';
        }
      }

      let pTop = '0';
      let pRight = '0';
      let pBottom = '0';
      let pLeft = '0';
      let surfaceCss = 'border:none; background:transparent; box-shadow:none;';

      if (isInferred) {
        pTop = '0.45rem';
        pBottom = '0.45rem';
        pLeft = '0.7rem';
        pRight = '0.7rem';
        surfaceCss =
          'border-radius:var(--lwc-borderRadiusMedium, 0.25rem); border:1px dashed var(--lwc-colorBorder, #c9c7c5); background:var(--lwc-colorBackground, #f8f9fb); box-shadow:none;';
      } else if (chrome === 'card') {
        pTop = '0.75rem';
        pBottom = '0.75rem';
        pLeft = '1rem';
        pRight = '1rem';
        surfaceCss =
          'border-radius:var(--lwc-borderRadiusMedium, 0.25rem); border:1px solid var(--lwc-cardColorBorder, var(--lwc-colorBorder, #dddbda)); background:var(--lwc-cardColorBackground, var(--lwc-colorBackgroundAlt, #ffffff)); box-shadow:var(--lwc-cardShadow, 0 2px 2px 0 rgba(0, 0, 0, 0.10));';
      } else if (chrome === 'subtle') {
        pTop = '0.5rem';
        pBottom = '0.5rem';
        pLeft = '0.75rem';
        pRight = '0.75rem';
        surfaceCss =
          'border-radius:var(--lwc-borderRadiusMedium, 0.25rem); border:1px solid var(--lwc-colorBorder, #dddbda); background:var(--lwc-colorBackground, #f8f9fb); box-shadow:none;';
      } else if (chrome === 'cardFooter') {
        if (region === 'highlightsPanel') {
          pTop = '0.625rem';
        } else if (insideCard) {
          pTop = '0.4rem';
          pBottom = '0.4rem';
          pLeft = '0.75rem';
          pRight = '0.75rem';
        } else {
          pTop = '0.4rem';
        }
        surfaceCss = 'border-top:1px solid var(--lwc-colorBorder, #dddbda); background:transparent; box-shadow:none;';
      } else if (chrome === 'cardHeader') {
        if (insideCard) {
          pTop = '0.4rem';
          pBottom = '0.45rem';
          pLeft = '0.75rem';
          pRight = '0.75rem';
        } else {
          pBottom = '0.45rem';
        }
        surfaceCss = 'border-bottom:1px solid var(--lwc-colorBorder, #dddbda); background:transparent; box-shadow:none;';
      }

      if (mountDesc.spacing) {
        const mSpec = sfeResolveBoxSpacingSpec(mountDesc.spacing, 'margin');
        const pSpec = sfeResolveBoxSpacingSpec(mountDesc.spacing, 'padding');
        if (!betweenSections) {
          if (mSpec.top !== null) mTop = mSpec.top;
          if (mSpec.bottom !== null) mBottom = mSpec.bottom;
        }
        if (mSpec.right !== null) mRight = mSpec.right;
        if (mSpec.left !== null) mLeft = mSpec.left;
        if (pSpec.top !== null) pTop = pSpec.top;
        if (pSpec.right !== null) pRight = pSpec.right;
        if (pSpec.bottom !== null) pBottom = pSpec.bottom;
        if (pSpec.left !== null) pLeft = pSpec.left;
      }

      return [
        'display:block',
        'width:100%',
        'box-sizing:border-box',
        'text-align:left',
        `margin:${mTop} ${mRight} ${mBottom} ${mLeft}`,
        `padding:${pTop} ${pRight} ${pBottom} ${pLeft}`,
        surfaceCss
      ].join('; ');
    }

    function sfeSanitizeIconColor(raw, fallback = '#0176d3') {
      if (typeof raw !== 'string') return fallback;
      const t = raw.trim();
      return /^(?:#[0-9a-fA-F]{3,8}|(?:rgb|hsl)a?\([^;{}()]+\)|var\(--[a-zA-Z0-9_-]+(?:,\s*#[0-9a-fA-F]{3,8})?\))$/.test(t)
        ? t
        : fallback;
    }

    function sfeSanitizeIconUrl(raw) {
      if (typeof raw !== 'string') return '';
      const t = raw.trim();
      if (!t) return '';
      if (t.startsWith('/') && !t.startsWith('//')) return t;
      if (/^https:\/\//i.test(t)) return t;
      return '';
    }

    function sfeRenderMountInnerHtml(plugin, mountDesc, contextId, resolvedTargetId, resolvedSourceLabel, resolvedIsInferred, tData, tErr, precomputedScope) {
      const targetUrl = `/lightning/r/${plugin.target.objectApiName}/${resolvedTargetId}/view`;
      const targetLabel = (tData && tData._meta && tData._meta.targetName) || resolvedTargetId;
      const headerTitle = plugin.target.headerTitle || plugin.target.objectApiName;
      const themeInfo = (mountDesc.chrome === 'card' || resolvedIsInferred || mountDesc.showHeader)
        ? getModObjectThemeInfo(plugin.target.objectApiName)
        : null;
      const iconCfg = (plugin.target && plugin.target.icon) || {};
      const iconBg = sfeSanitizeIconColor(
        iconCfg.backgroundColor ||
          (themeInfo && themeInfo.color ? `#${String(themeInfo.color).replace(/^#/, '')}` : '#0176d3')
      );
      const iconSvgPath = iconCfg.svgPath || SFE_DEFAULT_ICON_SVG;
      const iconSvgViewBox = iconCfg.svgViewBox || '0 0 1000 1000';
      const iconImgUrl = (!iconCfg.svgPath && sfeSanitizeIconUrl(iconCfg.iconUrl || (themeInfo && themeInfo.iconUrl))) || '';

      const scopeKey = `${mountDesc.mode}:${mountDesc.mountKey}:${contextId}:${resolvedTargetId}`;
      const bodyBlocksHtml = renderSfeViewBlocks(plugin, resolvedTargetId, tData, tErr, mountDesc.mode, scopeKey, {
        viewName: mountDesc.viewName,
        showLoading: mountDesc.showLoading,
        when: mountDesc.when,
        precomputedScope
      });

      if (!bodyBlocksHtml) {
        return { html: '', iconBg, iconImgUrl, stateSig: 'empty' };
      }

      if (resolvedIsInferred) {
        const inferredScopeKey = `inferred:${mountDesc.mountKey}:${contextId}:${resolvedTargetId}`;
        const isInferredExpanded = modExpandedScopes.has(inferredScopeKey);
        const smallIconHtml = iconImgUrl
          ? `<img src="${escapeModHtml(iconImgUrl)}" alt="" style="width:13px; height:13px; display:block;">`
          : `<svg viewBox="${escapeModHtml(iconSvgViewBox)}" width="13" height="13" fill="#ffffff" aria-hidden="true"><path d="${escapeModHtml(iconSvgPath)}"/></svg>`;
        const ctxObjLabel = ((mountDesc.onObject && mountDesc.onObject.objectApiName) || 'record')
          .replace(/__(?:c|r)$/i, '')
          .replace(/_/g, ' ');
        const targetObjLabel = ((plugin.target && plugin.target.objectApiName) || 'Record')
          .replace(/__(?:c|r)$/i, '')
          .replace(/_/g, ' ');
        const srcText = resolvedSourceLabel ? ` (${resolvedSourceLabel})` : '';
        const disclaimerText = `${targetObjLabel} not directly assigned on this ${ctxObjLabel}.`;

        const html = `
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
            <div style="display:flex; align-items:center; gap:0.4rem; min-width:0;">
              <span style="flex:0 0 auto; width:18px; height:18px; opacity:0.72; border-radius:var(--lwc-borderRadiusSmall, 0.2rem); background:${escapeModHtml(
                iconBg
              )}; display:inline-flex; align-items:center; justify-content:center;">
                ${smallIconHtml}
              </span>
              <div title="${escapeModHtml(disclaimerText)}" style="font-size:0.78rem; font-weight:600; line-height:1.3; color:var(--lwc-colorTextWeak, #5c5a58); min-width:0; word-break:break-word;">
                <span>Possible ${escapeModHtml(headerTitle)}: </span>
                <a class="sfe-mod-record-link" data-record-id="${escapeModHtml(resolvedTargetId)}" href="${escapeModHtml(
                  targetUrl
                )}" style="color:var(--lwc-colorTextLink, #0176d3); text-decoration:none; font-weight:600;">${escapeModHtml(
                  targetLabel
                )}</a><span style="font-weight:500; font-size:0.72rem; opacity:0.85;">${escapeModHtml(srcText)}</span>
              </div>
            </div>
            <button type="button" class="sfe-mod-inferred-toggle" data-sfe-scope="${escapeModHtml(
              inferredScopeKey
            )}" aria-expanded="${isInferredExpanded ? 'true' : 'false'}" style="flex:0 0 auto; border:1px solid var(--lwc-colorBorder, #dddbda); background:var(--lwc-colorBackgroundAlt, #ffffff); color:var(--lwc-colorTextWeak, #5c5a58); border-radius:4px; padding:1px 6px; font-size:0.7rem; font-weight:600; cursor:pointer; white-space:nowrap;">${
              isInferredExpanded ? 'Hide ▴' : 'Show ▾'
            }</button>
          </div>
          <div class="sfe-mod-inferred-body" style="display:${isInferredExpanded ? 'block' : 'none'}; margin-top:0.5rem; padding-top:0.45rem; border-top:1px dashed var(--lwc-colorBorder, #dddbda);">
            <div style="font-size:0.7rem; color:#7c4a03; background:#fcf3e0; border:1px solid #f3cf8a; border-radius:4px; padding:4px 7px; margin-bottom:0.5rem; line-height:1.35;">
              ⚠ ${escapeModHtml(disclaimerText)}
            </div>
            ${bodyBlocksHtml}
          </div>
        `;
        return { html, iconBg, iconImgUrl, stateSig: isInferredExpanded ? 'inf1' : 'inf0' };
      }

      if (!mountDesc.showHeader && !mountDesc.collapsible) {
        return { html: bodyBlocksHtml, iconBg: '', iconImgUrl: '', stateSig: 'plain' };
      }

      const collapseScopeKey = `collapse:${mountDesc.mountKey}:${contextId}:${resolvedTargetId}`;
      const isExpanded = mountDesc.collapsible
        ? (mountDesc.defaultCollapsed ? modExpandedScopes.has(collapseScopeKey) : !modCollapsedScopes.has(collapseScopeKey))
        : true;

      const sourceTagHtml = resolvedSourceLabel
        ? ` <span style="font-size:0.75rem; font-weight:500; color:var(--lwc-colorTextWeak, #706e6b);">(${escapeModHtml(
            resolvedSourceLabel
          )})</span>`
        : '';

      const headerLinkHtml = mountDesc.isCrossObject
        ? `<span>${escapeModHtml(headerTitle)}: </span>
           <a class="sfe-mod-record-link" data-record-id="${escapeModHtml(resolvedTargetId)}" href="${escapeModHtml(
            targetUrl
          )}" style="color:var(--lwc-colorTextLink, #0176d3); text-decoration:none; font-weight:700;">${escapeModHtml(
            targetLabel
          )}</a>${sourceTagHtml}`
        : `<span>${escapeModHtml(headerTitle)}</span>`;

      const showCardIcon = mountDesc.chrome === 'card';
      const iconInnerHtml = iconImgUrl
        ? `<img src="${escapeModHtml(iconImgUrl)}" alt="" style="width:18px; height:18px; display:block;">`
        : `<svg viewBox="${escapeModHtml(iconSvgViewBox)}" width="18" height="18" fill="#ffffff" aria-hidden="true"><path d="${escapeModHtml(iconSvgPath)}"/></svg>`;
      const iconBadgeHtml = showCardIcon
        ? `<span style="flex:0 0 auto; width:24px; height:24px; border-radius:var(--lwc-borderRadiusMedium, 0.25rem); background:${escapeModHtml(
            iconBg
          )}; display:inline-flex; align-items:center; justify-content:center;">${iconInnerHtml}</span>`
        : '';

      const collapseBtnHtml = mountDesc.collapsible
        ? `<button type="button" class="sfe-mod-collapse-toggle" data-sfe-scope="${escapeModHtml(
            collapseScopeKey
          )}" data-sfe-default-collapsed="${mountDesc.defaultCollapsed ? '1' : '0'}" aria-expanded="${
            isExpanded ? 'true' : 'false'
          }" style="flex:0 0 auto; border:1px solid var(--lwc-colorBorder, #dddbda); background:var(--lwc-colorBackgroundAlt, #ffffff); color:var(--lwc-colorTextWeak, #5c5a58); border-radius:4px; padding:1px 6px; font-size:0.7rem; font-weight:600; cursor:pointer; white-space:nowrap;">${
            isExpanded ? 'Hide ▴' : 'Show ▾'
          }</button>`
        : '';

      const headerFontSize = showCardIcon ? '0.875rem' : '0.8125rem';
      const headerMarginBottom = isExpanded ? (showCardIcon ? '0.625rem' : '0.4rem') : '0';
      const html = `
        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:${headerMarginBottom};">
          <div style="display:flex; align-items:center; gap:0.5rem; min-width:0;">
            ${iconBadgeHtml}
            <div style="font-size:${headerFontSize}; font-weight:700; line-height:1.3; color:var(--lwc-colorTextDefault, #181818); min-width:0; word-break:break-word;">
              ${headerLinkHtml}
            </div>
          </div>
          ${collapseBtnHtml}
        </div>
        <div class="sfe-mod-collapsible-body" style="display:${isExpanded ? 'block' : 'none'};">
          ${bodyBlocksHtml}
        </div>
      `;
      return { html, iconBg, iconImgUrl, stateSig: isExpanded ? 'hdr1' : 'hdr0' };
    }

    function sfeUnmountHostInstance(mountDesc, hostEl, existingEl, visKey) {
      if (existingEl) {
        try { existingEl.remove(); } catch (_) {}
      }
      clearModMountedElement(mountDesc.mountKey, hostEl);
      if (visKey && modVisibleMounts.get(visKey) === existingEl) {
        modVisibleMounts.delete(visKey);
      }
    }

    function sfeMountIntoResolvedContainer(plugin, mountDesc, hostEl, searchRootEl, anchorResolver) {
      const prefix = plugin.target.keyPrefix;
      const contextPrefix = mountDesc.isCrossObject ? mountDesc.onObject.keyPrefix : prefix;
      const existingEl = findModMountedChild(mountDesc.mountKey, hostEl, searchRootEl, mountDesc.legacyClass);

      const contextId = readContextRecordIdByPrefix(hostEl, contextPrefix);
      if (!contextId) {
        sfeUnmountHostInstance(mountDesc, hostEl, existingEl, null);
        return;
      }

      const consoleScope = getActiveConsoleScopeUid(hostEl);
      const visKey = `${mountDesc.mountKey}:${consoleScope}:${contextId}`;
      const prevVisible = modVisibleMounts.get(visKey);
      if (
        !existingEl &&
        prevVisible &&
        prevVisible !== existingEl &&
        isModElementVisiblyRendered(prevVisible) &&
        prevVisible.dataset.sfeContextId === contextId
      ) {
        return;
      }

      let resolvedTargetId = contextId;
      let resolvedSourceLabel = null;
      let resolvedIsInferred = false;

      if (mountDesc.isCrossObject) {
        const bucketKey = sfeGetResolverCacheBucketKey(plugin, mountDesc);
        const pMap = modParentCaches.get(bucketKey);
        const parentEntry = pMap ? pMap.get(contextId) : null;
        const parentTtl = parentEntry && parentEntry.targetId ? MOD_PARENT_TTL_MS : MOD_PARENT_NULL_TTL_MS;
        const isParentStale = !parentEntry || Date.now() - parentEntry.cachedAt >= parentTtl;

        if (isParentStale) {
          resolveCrossObjectTargetId(plugin, mountDesc, contextId, { force: true })
            .then((tid) => {
              if (tid) fetchModTargetData(plugin, tid).catch(() => {});
              scheduleModDomScan(30);
            })
            .catch(() => {});
        }

        if (parentEntry && !parentEntry.targetId) {
          sfeUnmountHostInstance(mountDesc, hostEl, existingEl, visKey);
          return;
        }

        if (!parentEntry) {
          if (!mountDesc.showLoading) {
            sfeUnmountHostInstance(mountDesc, hostEl, existingEl, visKey);
            return;
          }
          const anchor = anchorResolver();
          if (!anchor) {
            sfeUnmountHostInstance(mountDesc, hostEl, existingEl, visKey);
            return;
          }
          let loadingEl = existingEl;
          if (!loadingEl) {
            loadingEl = document.createElement('div');
            trackModMountedElement(mountDesc.mountKey, hostEl, loadingEl);
          }
          loadingEl.className = `sfe-mod-mount ${mountDesc.legacyClass}${mountDesc.chrome === 'card' ? ' slds-card' : ''}`;
          loadingEl.dataset.sfeModId = mountDesc.mountKey;
          loadingEl.dataset.sfePluginId = plugin.id;
          loadingEl.dataset.sfeContextId = contextId;
          loadingEl.style.cssText = sfeBuildMountWrapperCss(mountDesc, anchor, false);
          sfePlaceMountedElement(loadingEl, anchor);
          modVisibleMounts.set(visKey, loadingEl);
          const checkStamp = `checking|${contextId}|${mountDesc.configSig}`;
          if (loadingEl.dataset.sfeStamp !== checkStamp) {
            loadingEl.dataset.sfeStamp = checkStamp;
            loadingEl.innerHTML = `<div style="font-size:0.75rem; color:var(--lwc-colorTextWeak, #706e6b);">Checking associated ${escapeModHtml(
              plugin.target.headerTitle || plugin.target.objectApiName
            )}…</div>`;
          }
          return;
        }

        resolvedTargetId = parentEntry.targetId;
        resolvedSourceLabel = parentEntry.sourceLabel || null;
        resolvedIsInferred = Boolean(parentEntry.isInferred);
      }

      const tData = getCachedModTarget(plugin.id, resolvedTargetId);
      const tErr = getModError(`${plugin.id}:${resolvedTargetId}`);
      if (!tData && !tErr) {
        fetchModTargetData(plugin, resolvedTargetId).catch(() => {});
        if (!mountDesc.showLoading) {
          sfeUnmountHostInstance(mountDesc, hostEl, existingEl, visKey);
          return;
        }
      }

      const precomputedScope = tData ? sfeBuildViewScope(plugin, resolvedTargetId, tData, mountDesc.mode) : null;
      if (tData && mountDesc.when && !sfeEvalCondition(mountDesc.when, precomputedScope)) {
        sfeUnmountHostInstance(mountDesc, hostEl, existingEl, visKey);
        return;
      }

      const anchor = anchorResolver();
      if (!anchor) {
        sfeUnmountHostInstance(mountDesc, hostEl, existingEl, visKey);
        return;
      }

      const rendered = sfeRenderMountInnerHtml(
        plugin,
        mountDesc,
        contextId,
        resolvedTargetId,
        resolvedSourceLabel,
        resolvedIsInferred,
        tData,
        tErr,
        precomputedScope
      );

      if (!rendered.html) {
        sfeUnmountHostInstance(mountDesc, hostEl, existingEl, visKey);
        return;
      }

      let wrapper = existingEl;
      if (!wrapper) {
        wrapper = document.createElement('div');
        trackModMountedElement(mountDesc.mountKey, hostEl, wrapper);
      }

      const wantClassName = `sfe-mod-mount ${mountDesc.legacyClass}${
        mountDesc.chrome === 'card' && !resolvedIsInferred ? ' slds-card' : ''
      }`;
      if (wrapper.className !== wantClassName) wrapper.className = wantClassName;
      wrapper.dataset.sfeModId = mountDesc.mountKey;
      wrapper.dataset.sfePluginId = plugin.id;
      wrapper.dataset.sfeContextId = contextId;

      const wrapperCss = sfeBuildMountWrapperCss(mountDesc, anchor, resolvedIsInferred);
      const stamp = `${mountDesc.configSig}|${anchor.action}|${anchor.insideCard ? 'in1' : 'in0'}|${
        anchor.betweenSections ? 'bw1' : 'bw0'
      }|${contextId}|${resolvedTargetId}|${resolvedSourceLabel || ''}|${rendered.stateSig}|${
        tData && tData._meta ? tData._meta.cachedAt : ''
      }|${tErr ? tErr.message : ''}|${rendered.iconBg}|${rendered.iconImgUrl}`;

      const prevParent = wrapper.parentNode;
      sfePlaceMountedElement(wrapper, anchor);
      const movedParent = wrapper.parentNode !== prevParent;
      modVisibleMounts.set(visKey, wrapper);

      if (wrapper.dataset.sfeStamp !== stamp) {
        wrapper.dataset.sfeStamp = stamp;
        wrapper.style.cssText = wrapperCss;
        wrapper.innerHTML = rendered.html;
        bindModContainerEvents(wrapper);
        if (anchor.betweenSections) {
          const balanced = sfeBalanceInterSectionGap(wrapper, mountDesc, anchor, wrapperCss);
          wrapper.dataset.sfeGapBalanced = balanced ? '1' : '0';
        } else {
          delete wrapper.dataset.sfeGapBalanced;
        }
      } else if (anchor.betweenSections && (movedParent || wrapper.dataset.sfeGapBalanced !== '1')) {
        const balanced = sfeBalanceInterSectionGap(wrapper, mountDesc, anchor, wrapperCss);
        wrapper.dataset.sfeGapBalanced = balanced ? '1' : '0';
      }
    }

    function sfeFilterInnermostVisibleContainers(nodeList) {
      const visible = [];
      for (const el of nodeList) {
        if (!el || isModElementInInactiveWorkspace(el)) continue;
        const r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
        if (r && r.width > 0 && r.height > 0) visible.push(el);
      }
      if (visible.length <= 1) return visible;
      return visible.filter((el) => !visible.some((other) => other !== el && el.contains(other)));
    }

    function runInspectorModOnRoot(plugin, root, normalizedMounts) {
      if (!root || !root.querySelectorAll) return;
      const prefix = plugin.target.keyPrefix;
      const mountList = normalizedMounts || sfeNormalizePluginMounts(plugin);

      // 1. Prefetch hover links when hoverPanel is enabled
      if (mountList.some((m) => m.region === 'hoverPanel')) {
        const links = root.querySelectorAll(`a[href*="${prefix}"]`);
        for (const a of links) {
          const tid = extractModRecordIdByPrefix(a.getAttribute('href'), prefix);
          if (tid && !getCachedModTarget(plugin.id, tid) && !modInFlight.has(`${plugin.id}:${tid}`)) {
            fetchModTargetData(plugin, tid).catch(() => {});
          }
        }
      }

      // 2. Highlights Panel & Record Banner mounts inside records-highlights2
      const hlMounts = mountList.filter((m) => m.region === 'highlightsPanel' || m.region === 'recordBanner');
      if (hlMounts.length > 0) {
        const highlights = root.querySelectorAll('records-highlights2');
        for (const host of highlights) {
          if (isModElementInInactiveWorkspace(host)) continue;
          const rect = host.getBoundingClientRect();
          if (!rect || rect.width <= 0 || rect.height <= 0) continue;

          const sr =
            host.shadowRoot ||
            host._sfShadowRoot ||
            (host.querySelector('.highlights.slds-page-header') ? host : null);
          const container = sr ? sr.querySelector('.highlights.slds-page-header') : null;
          if (!sr || !container) continue;

          for (const mDesc of hlMounts) {
            sfeMountIntoResolvedContainer(plugin, mDesc, host, container, () => {
              sfeEnsureHighlightsAutoHeight(host, sr, container);
              return {
                action: mDesc.region === 'recordBanner' || mDesc.position === 'regionStart' ? 'prepend' : 'append',
                parent: container,
                refNode: null,
                insideCard: false
              };
            });
          }
        }
      }

      // 3. Unified Region Mounts (leftPane, centerPane, rightPane, subheader)
      for (const region of ['subheader', 'leftPane', 'centerPane', 'rightPane']) {
        const regionMounts = mountList.filter((m) => m.region === region);
        if (!regionMounts.length) continue;
        const selector = SFE_REGION_SELECTORS[region];
        const cols = sfeFilterInnermostVisibleContainers(root.querySelectorAll(selector));
        for (const regionCol of cols) {
          for (const mDesc of regionMounts) {
            sfeMountIntoResolvedContainer(plugin, mDesc, regionCol, regionCol, () =>
              sfeResolveRegionAnchor(regionCol, mDesc)
            );
          }
        }
      }
    }

    function runInspectorModOnHoverPanels(plugin, normalizedMounts) {
      const mountList = (normalizedMounts || sfeNormalizePluginMounts(plugin)).filter((m) => m.region === 'hoverPanel');
      if (!mountList.length) return;
      const prefix = plugin.target.keyPrefix;
      const panels = document.querySelectorAll('.forceHoverPanel, .uiPanel--preview');
      for (const panel of panels) {
        let tid = null;
        for (const a of panel.querySelectorAll('a')) {
          tid =
            extractModRecordIdByPrefix(a.className, prefix) ||
            extractModRecordIdByPrefix(a.getAttribute('href'), prefix) ||
            extractModRecordIdByPrefix(a.getAttribute('data-recordid'), prefix);
          if (tid) break;
        }
        const mountTarget =
          panel.querySelector('.forceHighlightsPreviewStencil.forceRecordLayout') ||
          panel.querySelector('header.forceHighlightsPanel') ||
          panel.querySelector('.panel-content') ||
          panel.querySelector('.HoverPanel.forceRecordLayout') ||
          panel.querySelector('.panelContent');
        for (const mDesc of mountList) {
          const existingBox =
            (mountTarget && findModMountedChild(mDesc.mountKey, panel, mountTarget, 'sfe-mod-hover-box')) ||
            panel.querySelector(`[data-sfe-mod-id="${CSS && CSS.escape ? CSS.escape(mDesc.mountKey) : mDesc.mountKey}"]`);
          if (!tid) {
            if (existingBox) existingBox.remove();
            clearModMountedElement(mDesc.mountKey, panel);
            continue;
          }
          if (!mountTarget) continue;
          const cached = getCachedModTarget(plugin.id, tid);
          const err = getModError(`${plugin.id}:${tid}`);
          if (!cached && !err) {
            fetchModTargetData(plugin, tid).catch(() => {});
            if (!mDesc.showLoading) {
              if (existingBox) existingBox.remove();
              clearModMountedElement(mDesc.mountKey, panel);
              continue;
            }
          }
          const precomputedScope = cached ? sfeBuildViewScope(plugin, tid, cached, 'hover') : null;
          const html = renderSfeViewBlocks(plugin, tid, cached, err, 'hover', `hover:${mDesc.mountKey}:${tid}`, {
            viewName: mDesc.viewName,
            showLoading: mDesc.showLoading,
            when: mDesc.when,
            precomputedScope
          });
          if (!html) {
            if (existingBox) existingBox.remove();
            clearModMountedElement(mDesc.mountKey, panel);
            continue;
          }
          let box = existingBox;
          if (!box) {
            box = document.createElement('div');
            box.className = 'sfe-mod-mount sfe-mod-hover-box';
            box.dataset.sfeModId = mDesc.mountKey;
            box.dataset.sfePluginId = plugin.id;
            box.style.cssText =
              'margin-top:8px; padding:8px 4px 4px 4px; box-sizing:border-box; width:100%; border-top:1px solid var(--lwc-colorBorder, #dddbda); text-align:left;';
            trackModMountedElement(mDesc.mountKey, panel, box);
            mountTarget.appendChild(box);
          }
          const stamp = `${mDesc.configSig}|${tid}|${cached && cached._meta ? cached._meta.cachedAt : ''}|${
            err ? err.message : ''
          }`;
          if (box.dataset.sfeStamp !== stamp) {
            box.dataset.sfeStamp = stamp;
            box.innerHTML = html;
            bindModContainerEvents(box);
          }
        }
      }
    }

    let modScanTimer = null;
    function scheduleModDomScan(delayMs = 100) {
      if (modScanTimer) return;
      modScanTimer = setTimeout(() => {
        modScanTimer = null;
        refreshInspectorMods();
      }, delayMs);
    }

    let lastActiveMountKeysSignature = '';

    function refreshInspectorMods({ forceCleanup = false } = {}) {
      if (!isTopWindow || !document.body) return;
      if (document.hidden && !forceCleanup) return;
      const activeMods = getActiveInspectorMods();
      if (!activeMods.length) {
        if (!hadActiveInspectorMods && !forceCleanup) return;
        hadActiveInspectorMods = false;
        lastActiveMountKeysSignature = '';
        clearAllModInjectedNodes();
        if (document.documentElement) {
          for (const attr of Array.from(document.documentElement.attributes)) {
            if (attr.name.startsWith('data-sfe-inspector-mod-')) {
              document.documentElement.removeAttribute(attr.name);
            }
          }
        }
        return;
      }

      hadActiveInspectorMods = true;

      // Normalize mounts and prune any orphaned nodes from disabled/relocated mounts
      ensureModGlobalStyles();
      const mountsByPlugin = new Map();
      const activeMountKeys = new Set();
      const sigParts = [];

      for (const mod of activeMods) {
        const nextHash = getModDataFingerprint(mod);
        if (modActiveDataHashes.get(mod.id) !== nextHash) {
          modActiveDataHashes.set(mod.id, nextHash);
          modTargetCaches.delete(mod.id);
        }
        const prefix = String(mod.target.keyPrefix || '').toLowerCase();
        if (prefix && document.documentElement) {
          document.documentElement.setAttribute(`data-sfe-inspector-mod-${prefix}`, 'active');
        }
        const normMounts = sfeNormalizePluginMounts(mod);
        mountsByPlugin.set(mod.id, normMounts);
        for (const m of normMounts) {
          activeMountKeys.add(m.mountKey);
          sigParts.push(`${m.mountKey}@${m.region}:${m.configSig}`);
        }
      }

      const nextMountKeysSig = sigParts.join('|');
      if (lastActiveMountKeysSignature && lastActiveMountKeysSignature !== nextMountKeysSig) {
        // When mount regions/keys change (e.g. moving a plugin from centerPane to leftPane in Custom Plugins),
        // clean up any previously mounted wrappers whose mountKey or region changed.
        pruneStaleModNodes(activeMountKeys);
      }
      lastActiveMountKeysSignature = nextMountKeysSig;

      // Always drop hidden/disconnected entries from modVisibleMounts so background Console tabs never block foreground rendering
      for (const [visKey, el] of Array.from(modVisibleMounts.entries())) {
        if (!el || !isModElementVisiblyRendered(el)) {
          modVisibleMounts.delete(visKey);
        }
      }

      const { token, context } = resolveModAuraAuth();
      if (!token || !context) {
        scheduleModDomScan(350);
        return;
      }

      for (const mod of activeMods) {
        if (sfePluginUsesCaseArticles(mod).length > 0) {
          const activeCaseId = readContextRecordIdByPrefix(document.body, '500');
          if (activeCaseId) {
            sfeHarvestCaseArticlesFromDom(activeCaseId);
            sfeInvalidateCaseArticlePluginsIfDrifted(activeCaseId);
          }
          break;
        }
      }

      for (const mod of activeMods) {
        runInspectorModOnHoverPanels(mod, mountsByPlugin.get(mod.id));
      }
      forEachModRoot((root) => {
        for (const mod of activeMods) {
          runInspectorModOnRoot(mod, root, mountsByPlugin.get(mod.id));
        }
      });
    }

    if (isTopWindow) {
      setInterval(refreshInspectorMods, 2200);
      setTimeout(refreshInspectorMods, 400);
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && hasConfiguredInspectorMods()) {
          scheduleModDomScan(80);
        }
      });
    }

    // =========================================================================
    // BUILT-IN PLUGIN: KNOWLEDGE QUICK ATTACH (In-Place Native UI Enhancements)
    // Enhances Salesforce's native Knowledge search typeahead, finished search
    // rows (pre-load instant attach), and open Knowledge__kav article headers.
    // =========================================================================
    let kbObjectName = 'Knowledge__kav';
    let kbObjectFieldsPromise = null;
    let kbObjectFieldsCache = null;
    let kbCapturedAttachActionTemplate = null;
    let kbCapturedSearchActionTemplate = null;
    let kbCapturedScopeMap = null;
    let kbCaseArticlesUnsupported = false;

    const kbMetaById = new Map();
    const kbTitleToKavId = new Map();
    const kbFullArticleCache = new Map();
    const kbIdQueryCache = new Map();
    const kbIdInFlight = new Map();
    const kbBoundSearchInputs = new WeakSet();
    let kbIdInputDebounceTimer = null;
    const kbAttachedByCase = new Map();
    const kbAttachedFetchedAt = new Map();
    const kbObservedNativeWidgets = new WeakSet();
    let kbNativeWidgetObserver = null;
    let kbRefreshTimer = null;
    let kbRafScheduled = false;
    let kbMutatingDom = false;
    let kbPreviewPopoverEl = null;
    let kbHoverOpenTimer = null;
    let kbHoverCloseTimer = null;
    let kbPreviewCurrentKavId = '';

    const KB_ICONS = {
      attach: '<svg class="sfe-kb-svg" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>',
      attached: '<svg class="sfe-kb-svg" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
      open: '<svg class="sfe-kb-svg" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
      close: '<svg class="sfe-kb-svg" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
      caret: '<svg class="sfe-kb-svg" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>',
      knowledge: '<svg class="sfe-kb-svg" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M12 5.4c-1.7-1.1-4.1-1.6-6.8-1.4-.7.1-1.2.6-1.2 1.3v12.1c0 .8.6 1.4 1.4 1.3 2.3-.2 4.4.3 5.9 1.3.4.3 1 .3 1.4 0 1.5-1 3.6-1.5 5.9-1.3.8.1 1.4-.5 1.4-1.3V5.3c0-.7-.5-1.2-1.2-1.3-2.7-.2-5.1.3-6.8 1.4zm-1 12.1c-1.5-.8-3.3-1.1-5.2-1V6c1.9-.1 3.7.3 5.2 1.2v10.3zm7.2-1c-1.9-.1-3.7.2-5.2 1V7.2C14.5 6.3 16.3 5.9 18.2 6v10.5z"/></svg>'
    };

    function getKbSettings() {
      const s = cachedSettings || getEnhancerSettings();
      const enabled = !!(isTopWindow && (!s || !s.modules || s.modules.knowledgeQuickAttach !== false));
      const cfg = normalizeKnowledgeSettings(s && s.knowledge);
      return { enabled, cfg };
    }

    function isKnowledgeQuickAttachEnabled() {
      return getKbSettings().enabled;
    }

    function isKbDarkThemeActive() {
      try {
        if (document.documentElement?.dataset?.sfeThemeDark === 'true') return true;
        const s = cachedSettings || getEnhancerSettings();
        const activeTheme = (window.SFEThemes || SFEThemes)?.resolveActiveTheme?.(s);
        return Boolean(activeTheme && activeTheme.isDark);
      } catch (_) {
        return false;
      }
    }

    function detectKbObjectNameFromUrl(url) {
      const m = String(url || '').match(/\/lightning\/r\/([A-Za-z0-9_]+__kav)\//i);
      if (m && m[1]) kbObjectName = m[1];
      return kbObjectName;
    }

    function mergeKbMeta(raw) {
      if (!raw || typeof raw !== 'object') return {};
      const kavId = raw.kavId || (typeof raw.Id === 'string' && raw.Id.startsWith('ka1') ? raw.Id : (typeof raw.id === 'string' && raw.id.startsWith('ka1') ? raw.id : ''));
      const ka0Id = raw.knowledgeArticleId || raw.KnowledgeArticleId || (typeof raw.Id === 'string' && raw.Id.startsWith('ka0') ? raw.Id : '');
      const existing = (kavId && kbMetaById.get(kavId)) || (ka0Id && kbMetaById.get(ka0Id)) || {};
      const sobjectType = raw.sobjectType || existing.sobjectType || kbObjectName;
      if (sobjectType && /__kav$/i.test(sobjectType)) kbObjectName = sobjectType;
      const merged = {
        kavId: kavId || existing.kavId || '',
        knowledgeArticleId: ka0Id || existing.knowledgeArticleId || '',
        articleNumber: String(raw.articleNumber || raw.ArticleNumber || existing.articleNumber || '').trim(),
        title: String(raw.title || raw.Title || existing.title || '').trim(),
        summary: String(raw.summary || raw.Article_Summary__c || raw.Summary || existing.summary || '').trim(),
        urlName: String(raw.urlName || raw.UrlName || existing.urlName || '').trim(),
        publishStatus: String(raw.publishStatus || raw.PublishStatus__l || raw.PublishStatus || existing.publishStatus || '').trim(),
        lastPublishedDate: String(raw.lastPublishedDate || raw.LastPublishedDate || existing.lastPublishedDate || '').trim(),
        sobjectType
      };
      if (merged.kavId) kbMetaById.set(merged.kavId, merged);
      if (merged.knowledgeArticleId) kbMetaById.set(merged.knowledgeArticleId, merged);
      if (merged.title && merged.kavId) {
        kbTitleToKavId.set(merged.title.toLowerCase(), merged.kavId);
      }
      return merged;
    }

    function getAttachedSetForCase(caseId) {
      if (!caseId) return new Set();
      let set = kbAttachedByCase.get(caseId);
      if (!set) {
        set = new Set();
        kbAttachedByCase.set(caseId, set);
      }
      return set;
    }

    function isKbAttachedToCase(caseId, itemOrId) {
      if (!caseId || !itemOrId) return false;
      const set = kbAttachedByCase.get(caseId);
      if (!set || !set.size) return false;
      if (typeof itemOrId === 'string') {
        if (set.has(itemOrId)) return true;
        const m = kbMetaById.get(itemOrId);
        return Boolean(m && ((m.kavId && set.has(m.kavId)) || (m.knowledgeArticleId && set.has(m.knowledgeArticleId))));
      }
      return Boolean(
        (itemOrId.kavId && set.has(itemOrId.kavId)) ||
        (itemOrId.knowledgeArticleId && set.has(itemOrId.knowledgeArticleId))
      );
    }

    function markKbAttachedToCase(caseId, itemOrId) {
      if (!caseId || !itemOrId) return;
      const set = getAttachedSetForCase(caseId);
      if (typeof itemOrId === 'string') {
        set.add(itemOrId);
        const m = kbMetaById.get(itemOrId);
        if (m) {
          if (m.kavId) set.add(m.kavId);
          if (m.knowledgeArticleId) set.add(m.knowledgeArticleId);
        }
      } else {
        if (itemOrId.kavId) set.add(itemOrId.kavId);
        if (itemOrId.knowledgeArticleId) set.add(itemOrId.knowledgeArticleId);
      }
    }

    function harvestKbAuraResponseJson(url, text) {
      if (!text || typeof text !== 'string') return;
      let cleaned = text.trim();
      if (cleaned.startsWith('while(1);')) cleaned = cleaned.slice(9);
      let parsed;
      try {
        parsed = JSON.parse(cleaned);
      } catch (_) {
        return;
      }
      const actions = parsed && Array.isArray(parsed.actions) ? parsed.actions : [];
      let harvested = 0;
      for (const act of actions) {
        if (!act || act.state !== 'SUCCESS' || !act.returnValue) continue;
        const rv = act.returnValue;
        if (Array.isArray(rv.answers)) {
          for (const ans of rv.answers) {
            const sm = ans && ans.data && ans.data.scopeMap;
            if (sm && typeof sm === 'object' && (/^ka/i.test(sm.keyPrefix || '') || /__kav$/i.test(sm.name || sm.id || ''))) {
              kbCapturedScopeMap = {
                id: String(sm.id || sm.name || kbObjectName),
                name: String(sm.name || sm.id || kbObjectName),
                keyPrefix: String(sm.keyPrefix || 'ka1'),
                nameField: String(sm.nameField || 'Title')
              };
            }
            const recs = ans && ans.data && Array.isArray(ans.data.records) ? ans.data.records : [];
            for (const entry of recs) {
              const rec = entry && entry.record ? entry.record : entry;
              if (rec && rec.Id && /^ka[01]/i.test(rec.Id)) {
                mergeKbMeta(rec);
                harvested++;
              }
            }
          }
        }
        const resultArr = Array.isArray(rv.result) ? rv.result : (Array.isArray(rv.records) ? rv.records : null);
        if (resultArr) {
          for (const entry of resultArr) {
            const rec = (entry && entry.record) || entry;
            const id = (entry && entry.recordId) || (rec && rec.Id) || '';
            if (id && /^ka[01]/i.test(id)) {
              mergeKbMeta(Object.assign({}, rec, { kavId: id }));
              harvested++;
            }
          }
        }
        if (rv && rv.record && rv.record.Id && /^ka[01]/i.test(rv.record.Id)) {
          mergeKbMeta(rv.record);
          harvested++;
        }
      }
      if (harvested > 0) scheduleKbUiRefresh(60);
    }

    function onKbAuraXhrSend(xhr, rawBody) {
      if (!isKnowledgeQuickAttachEnabled()) return;
      const reqUrl = (xhr && xhr._sfeReqUrl) || '';

      // Capture ScopedResultsDataProvider only when it carries an actual search term (ignore Suggested Articles calls on load)
      if (rawBody.includes('ScopedResultsDataProvider') && !(kbCapturedSearchActionTemplate && kbCapturedSearchActionTemplate.termPaths && kbCapturedSearchActionTemplate.termPaths.length)) {
        try {
          const msgStr = new URLSearchParams(rawBody).get('message');
          if (msgStr) {
            const msg = JSON.parse(msgStr);
            const actions = msg && Array.isArray(msg.actions) ? msg.actions : [];
            for (const a of actions) {
              if (!a || typeof a.descriptor !== 'string') continue;
              if (a.descriptor.includes('ScopedResultsDataProvider') && a.params) {
                const params = JSON.parse(JSON.stringify(a.params));
                const sm = params.scopeMap;
                if (sm && typeof sm === 'object' && (/^ka/i.test(sm.keyPrefix || '') || /__kav$/i.test(sm.name || sm.id || ''))) {
                  kbCapturedScopeMap = {
                    id: String(sm.id || sm.name || kbObjectName),
                    name: String(sm.name || sm.id || kbObjectName),
                    keyPrefix: String(sm.keyPrefix || 'ka1'),
                    nameField: String(sm.nameField || 'Title')
                  };
                }
                const directTerm = typeof params.term === 'string' ? params.term.trim() : '';
                const inputEl = document.querySelector('.forceKnowledgeArticleSearchDesktop input.uiInputTextForAutocomplete');
                const typed = inputEl ? String(inputEl.value || '').trim() : '';
                let termPaths = directTerm ? [['term']] : [];
                if (!termPaths.length && typed) {
                  termPaths = collectKbTermPaths(params, typed);
                }
                if (termPaths.length) {
                  kbCapturedSearchActionTemplate = {
                    descriptor: a.descriptor,
                    callingDescriptor: a.callingDescriptor || 'UNKNOWN',
                    params,
                    termPaths
                  };
                  kbDebug('captured user search template', a.descriptor, Object.keys(params), termPaths);
                  break;
                }
              }
            }
          }
        } catch (_) {}
      }

      if (/AttachArticle|attachArticle/i.test(rawBody) && !kbCapturedAttachActionTemplate) {
        try {
          const msgStr = new URLSearchParams(rawBody).get('message');
          if (msgStr) {
            const msg = JSON.parse(msgStr);
            const actions = msg && Array.isArray(msg.actions) ? msg.actions : [];
            for (const a of actions) {
              if (a && typeof a.descriptor === 'string' && /attachArticle/i.test(a.descriptor)) {
                kbCapturedAttachActionTemplate = {
                  descriptor: a.descriptor,
                  callingDescriptor: a.callingDescriptor || 'UNKNOWN',
                  params: a.params ? JSON.parse(JSON.stringify(a.params)) : {}
                };
                break;
              }
            }
          }
        } catch (_) {}
      }

      if (
        reqUrl &&
        (reqUrl.includes('AssistantSuggestionsDataProvider.getSuggestions') ||
          reqUrl.includes('ScopedResultsDataProvider.getItems') ||
          reqUrl.includes('KbResultStencilDesktop.getStencilRowActions'))
      ) {
        try {
          xhr.addEventListener(
            'load',
            () => {
              try {
                if (xhr.status >= 200 && xhr.status < 300 && typeof xhr.responseText === 'string') {
                  harvestKbAuraResponseJson(reqUrl, xhr.responseText);
                }
              } catch (_) {}
            },
            { once: true }
          );
        } catch (_) {}
      }
    }

    async function ensureKbObjectFields() {
      if (kbObjectFieldsCache) return kbObjectFieldsCache;
      if (kbObjectFieldsPromise) return kbObjectFieldsPromise;
      detectKbObjectNameFromUrl(location.pathname);

      kbObjectFieldsPromise = (async () => {
        const defaultCore = [
          `${kbObjectName}.Id`,
          `${kbObjectName}.KnowledgeArticleId`,
          `${kbObjectName}.ArticleNumber`,
          `${kbObjectName}.Title`,
          `${kbObjectName}.Summary`,
          `${kbObjectName}.PublishStatus`,
          `${kbObjectName}.LastPublishedDate`
        ];
        try {
          const info = await modAuraCall('aura://RecordUiController/ACTION$getObjectInfo', {
            objectApiName: kbObjectName
          });
          const fieldsMap = (info && info.fields) || {};
          if (!Object.keys(fieldsMap).length) {
            kbObjectFieldsCache = { coreFields: defaultCore, bodyFields: [], fieldLabels: {} };
            return kbObjectFieldsCache;
          }
          const coreCandidates = [
            'Id', 'KnowledgeArticleId', 'ArticleNumber', 'Title',
            'Summary', 'UrlName', 'PublishStatus', 'LastPublishedDate'
          ];
          const coreFields = coreCandidates
            .filter((k) => Boolean(fieldsMap[k]))
            .map((k) => `${kbObjectName}.${k}`);

          const fieldLabels = {};
          const bodyScored = [];
          for (const [k, def] of Object.entries(fieldsMap)) {
            if (!def) continue;
            fieldLabels[k] = def.label || k.replace(/__c$/i, '').replace(/_/g, ' ');
            if (coreCandidates.includes(k)) continue;
            const dt = String(def.dataType || '');
            const extra = String(def.extraTypeInfo || '');
            if (dt === 'TextArea' || /RichTextArea|PlainTextArea/i.test(extra)) {
              let score = 1;
              if (/summary/i.test(k)) score += 6;
              if (/solution|body|content|answer|resolution|details|description|article/i.test(k)) score += 5;
              if (/RichTextArea/i.test(extra)) score += 3;
              bodyScored.push({ key: k, score });
            }
          }
          bodyScored.sort((a, b) => b.score - a.score);
          kbObjectFieldsCache = {
            coreFields: coreFields.length ? coreFields : defaultCore,
            bodyFields: bodyScored.slice(0, 6).map((x) => `${kbObjectName}.${x.key}`),
            fieldLabels
          };
          return kbObjectFieldsCache;
        } catch (_) {
          kbObjectFieldsCache = { coreFields: defaultCore, bodyFields: [], fieldLabels: {} };
          return kbObjectFieldsCache;
        } finally {
          kbObjectFieldsPromise = null;
        }
      })();
      return kbObjectFieldsPromise;
    }

    async function hydrateKbArticleMeta(kavId) {
      if (!kavId) return null;
      const existing = kbMetaById.get(kavId);
      if (existing && existing.knowledgeArticleId && existing.articleNumber && existing.title) {
        return existing;
      }
      try {
        const schema = await ensureKbObjectFields();
        const raw = await modAuraCall('aura://RecordUiController/ACTION$getRecordWithFields', {
          recordId: kavId,
          fields: schema.coreFields
        });
        return mergeKbMeta(Object.assign({}, flattenAuraRecord(raw), { kavId }));
      } catch (_) {
        return existing || { kavId };
      }
    }

    async function hydrateKbArticlesBatch(items, limit = 6) {
      const toFetch = items
        .slice(0, limit)
        .filter((it) => it && it.kavId && (!it.articleNumber || !it.knowledgeArticleId));
      if (!toFetch.length) return items;
      let idx = 0;
      const worker = async () => {
        while (idx < toFetch.length) {
          const item = toFetch[idx++];
          const updated = await hydrateKbArticleMeta(item.kavId);
          if (updated) Object.assign(item, updated);
        }
      };
      await Promise.all(Array.from({ length: Math.min(4, toFetch.length) }, worker));
      return items;
    }

    function extractAuraFieldDisplay(fieldObj, fieldMeta) {
      if (!fieldObj) return '';
      if (fieldObj.displayValue !== undefined && fieldObj.displayValue !== null && String(fieldObj.displayValue).trim() !== '') {
        return String(fieldObj.displayValue).trim();
      }
      const v = fieldObj.value;
      if (v === undefined || v === null) return '';
      if (typeof v === 'boolean') return v ? 'Yes' : 'No';
      if (typeof v === 'object') {
        if (v.fields && v.fields.Name) {
          return String(v.fields.Name.displayValue || v.fields.Name.value || '').trim();
        }
        return '';
      }
      return String(v).trim();
    }

    function walkRecordUiLayout(layoutView, recFields, objFields) {
      const items = [];
      if (!layoutView || !Array.isArray(layoutView.sections)) return items;
      for (const sec of layoutView.sections) {
        const secHeading = String(sec.heading || '').trim();
        for (const row of sec.layoutRows || []) {
          for (const item of row.layoutItems || []) {
            for (const comp of item.layoutComponents || []) {
              if (comp.componentType !== 'Field' || !comp.apiName) continue;
              const apiName = comp.apiName;
              const meta = (objFields && objFields[apiName]) || {};
              const label = item.label || meta.label || apiName.replace(/__c$/i, '').replace(/_/g, ' ');
              const fieldObj = recFields && recFields[apiName];
              const rawVal = fieldObj ? fieldObj.value : undefined;
              const displayVal = extractAuraFieldDisplay(fieldObj, meta);
              const extra = String(meta.extraTypeInfo || '');
              const dataType = String(meta.dataType || '');
              const isRichText = /RichTextArea/i.test(extra) || meta.htmlFormatted === true;
              const isTextArea = dataType === 'TextArea' || /PlainTextArea|RichTextArea/i.test(extra) || isRichText;
              items.push({
                sectionHeading: secHeading,
                apiName,
                label,
                rawVal,
                displayVal,
                dataType,
                isRichText,
                isTextArea
              });
            }
          }
        }
      }
      return items;
    }

    async function fetchKbFullPreview(kavId) {
      if (!kavId) return null;
      if (kbFullArticleCache.has(kavId)) return kbFullArticleCache.get(kavId);

      // Primary path: 100% org-agnostic RecordUiController.getRecordUi (Compact + Full View layouts)
      try {
        const ui = await modAuraCall('aura://RecordUiController/ACTION$getRecordUi', {
          recordIds: [kavId],
          layoutTypes: ['Compact', 'Full'],
          modes: ['View']
        });
        const rec = ui && ui.records && ui.records[kavId];
        if (rec && rec.fields) {
          const apiName = rec.apiName || kbObjectName;
          const objInfo = (ui.objectInfos && ui.objectInfos[apiName]) || {};
          const objFields = objInfo.fields || {};
          const themeInfo = objInfo.themeInfo || {};
          const objLayouts = (ui.layouts && ui.layouts[apiName]) || {};
          const rtId =
            (rec.recordTypeId && objLayouts[rec.recordTypeId] && rec.recordTypeId) ||
            Object.keys(objLayouts)[0] ||
            null;
          const layoutBundle = (rtId && objLayouts[rtId]) || {};
          const compactView = layoutBundle.Compact && layoutBundle.Compact.View;
          const fullView = layoutBundle.Full && layoutBundle.Full.View;

          const flat = flattenAuraRecord(rec);
          const meta = mergeKbMeta(Object.assign({}, flat, { kavId, sobjectType: apiName }));

          const compactItems = walkRecordUiLayout(compactView, rec.fields, objFields);
          const compactFields = [];
          const seenCompact = new Set(['Title']);
          for (const it of compactItems) {
            if (seenCompact.has(it.apiName)) continue;
            let val = it.displayVal;
            if (!val && it.apiName === 'RecordTypeId' && rec.recordTypeInfo && rec.recordTypeInfo.name) {
              val = rec.recordTypeInfo.name;
            }
            if (!val) continue;
            seenCompact.add(it.apiName);
            compactFields.push({ apiName: it.apiName, label: it.label, value: val });
          }

          // Fallback header fields only if the org's Compact Layout is sparse
          if (compactFields.length < 2) {
            const fallbackOrder = [
              ['ArticleNumber', 'Article Number'],
              ['PublishStatus', 'Publication Status'],
              ['LastPublishedDate', 'Last Published Date']
            ];
            for (const [fKey, fLabel] of fallbackOrder) {
              if (seenCompact.has(fKey)) continue;
              const val = extractAuraFieldDisplay(rec.fields[fKey], objFields[fKey]);
              if (val) {
                seenCompact.add(fKey);
                compactFields.push({
                  apiName: fKey,
                  label: (objFields[fKey] && objFields[fKey].label) || fLabel,
                  value: val
                });
              }
            }
          }

          const systemFields = new Set([
            'Id', 'KnowledgeArticleId', 'Title', 'UrlName', 'Language', 'VersionNumber',
            'IsLatestVersion', 'IsMasterLanguage', 'CreatedById', 'CreatedDate',
            'LastModifiedById', 'LastModifiedDate', 'SystemModstamp', 'OwnerId',
            'ArchivedById', 'ArchivedDate', 'FirstPublishedDate',
            'ArticleCreatedById', 'ArticleCreatedDate', 'ArticleArchivedById',
            'ArticleArchivedDate', 'ArticleMasterLanguage', 'MigratedToFromArticleVersion',
            'IsVisibleInApp', 'IsVisibleInPkb', 'IsVisibleInCsp', 'IsVisibleInPrm'
          ]);

          const fullItems = walkRecordUiLayout(fullView, rec.fields, objFields);
          const sections = [];
          const seenBody = new Set();
          for (const it of fullItems) {
            if (seenBody.has(it.apiName) || systemFields.has(it.apiName)) continue;
            if (!it.isTextArea) continue;
            const rawStr = typeof it.rawVal === 'string' ? it.rawVal.trim() : it.displayVal;
            if (!rawStr) continue;
            seenBody.add(it.apiName);
            sections.push({
              label: it.label,
              html: rawStr,
              isHtml: it.isRichText || /<[a-z][\s\S]*>/i.test(rawStr)
            });
          }

          // Include Summary if present on record but omitted from Full layout
          if (meta.summary && !seenBody.has('Summary')) {
            sections.unshift({
              label: (objFields.Summary && objFields.Summary.label) || 'Summary',
              html: meta.summary,
              isHtml: /<[a-z][\s\S]*>/i.test(meta.summary)
            });
          }

          // Compute optional standard channel visibility badge (org-agnostic standard Knowledge fields)
          const chApp = rec.fields.IsVisibleInApp && rec.fields.IsVisibleInApp.value === true;
          const chCsp = rec.fields.IsVisibleInCsp && rec.fields.IsVisibleInCsp.value === true;
          const chPkb = rec.fields.IsVisibleInPkb && rec.fields.IsVisibleInPkb.value === true;
          const chPrm = rec.fields.IsVisibleInPrm && rec.fields.IsVisibleInPrm.value === true;
          let channelNote = '';
          if (chApp && !chCsp && !chPkb && !chPrm) {
            channelNote = 'Internal App Only';
          } else if (chPkb) {
            channelNote = 'Public';
          } else if (chCsp || chPrm) {
            const parts = [];
            if (chApp) parts.push('Internal');
            if (chCsp) parts.push('Customer');
            if (chPrm) parts.push('Partner');
            channelNote = parts.join(' · ');
          }

          const recordTypeName =
            rec.recordTypeInfo && rec.recordTypeInfo.name && rec.recordTypeInfo.name !== 'Master'
              ? rec.recordTypeInfo.name
              : '';

          const full = Object.assign({}, meta, {
            objectLabel: objInfo.label || 'Knowledge',
            recordTypeName,
            channelNote,
            themeColor: themeInfo.color || '',
            iconUrl: themeInfo.iconUrl || '',
            compactFields,
            sections
          });
          kbFullArticleCache.set(kavId, full);
          return full;
        }
      } catch (_) {
        // Fall through to getRecordWithFields fallback below
      }

      const schema = await ensureKbObjectFields();
      const allFields = Array.from(new Set([...schema.coreFields, ...schema.bodyFields]));
      const raw = await modAuraCall('aura://RecordUiController/ACTION$getRecordWithFields', {
        recordId: kavId,
        fields: allFields
      });
      const flat = flattenAuraRecord(raw);
      const meta = mergeKbMeta(Object.assign({}, flat, { kavId }));
      const compactFields = [];
      if (meta.articleNumber) compactFields.push({ apiName: 'ArticleNumber', label: 'Article Number', value: meta.articleNumber });
      if (meta.publishStatus) compactFields.push({ apiName: 'PublishStatus', label: 'Status', value: meta.publishStatus });
      const sections = [];
      if (meta.summary) {
        sections.push({ label: 'Summary', html: meta.summary, isHtml: /<[a-z][\s\S]*>/i.test(meta.summary) });
      }
      for (const fFull of schema.bodyFields) {
        const key = fFull.includes('.') ? fFull.split('.').slice(1).join('.') : fFull;
        const val = flat[key];
        if (typeof val === 'string' && val.trim() && val.trim() !== meta.summary) {
          sections.push({
            label: (schema.fieldLabels && schema.fieldLabels[key]) || key.replace(/__c$/i, '').replace(/_/g, ' '),
            html: val.trim(),
            isHtml: /<[a-z][\s\S]*>/i.test(val)
          });
        }
      }
      const full = Object.assign({}, meta, {
        objectLabel: 'Knowledge',
        recordTypeName: '',
        channelNote: '',
        themeColor: '',
        iconUrl: '',
        compactFields,
        sections
      });
      kbFullArticleCache.set(kavId, full);
      return full;
    }

    function sanitizeKbPreviewHtml(rawHtml, isDark) {
      if (!rawHtml || typeof rawHtml !== 'string') return '';
      let html = rawHtml
        .replace(/<\s*(script|iframe|object|embed|form|style|link|meta|base)\b[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, '')
        .replace(/<\s*(script|iframe|object|embed|form|style|link|meta|base)\b[^>]*\/?>/gi, '')
        .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1=$2#$2');
      if (isDark) {
        html = html
          .replace(/color\s*:\s*(?:#(?:0{3,6}|1[0-9a-f]{5}|2[0-9a-f]{5}|3[0-9a-f]{5})|rgb\(\s*[0-6]\d?\s*,\s*[0-6]\d?\s*,\s*[0-6]\d?\s*\)|black)\s*;?/gi, '')
          .replace(/background(?:-color)?\s*:\s*(?:#(?:f[0-9a-f]{5}|e[0-9a-f]{5}|fff)|rgb\(\s*2[2-5]\d\s*,\s*2[2-5]\d\s*,\s*2[2-5]\d\s*\)|white)\s*;?/gi, 'background-color: var(--sfe-surface-elevated, rgba(255,255,255,0.06));');
      }
      return html;
    }

    function extractCaseIdFromUrl(url) {
      const m = String(url || '').match(/\/lightning\/r\/Case\/(500[a-zA-Z0-9]{12,15})(?:\/|$|\?)/i);
      return m ? m[1] : null;
    }

    function extractKavIdFromUrl(url) {
      const m = String(url || '').match(/\/lightning\/r\/[^/]*__kav\/(ka[01][a-zA-Z0-9]{12,15})(?:\/|$|\?)/i);
      return m ? m[1] : null;
    }

    function harvestAttachedFromDom(caseId) {
      if (!caseId) return;
      document.querySelectorAll('.kbResultStencilItemContainer').forEach((row) => {
        if (!row.querySelector('button[title="Article attached"]')) return;
        const lookup = row.querySelector('force-lookup[data-recordid], a[href*="/ka"]');
        const kavId =
          (lookup && lookup.getAttribute('data-recordid')) ||
          (lookup && (lookup.getAttribute('href') || '').match(/\/(ka[01][a-zA-Z0-9]{12,15})(?:\/|$|\?)/)?.[1]) ||
          '';
        if (kavId) markKbAttachedToCase(caseId, kavId);
      });
    }

    async function refreshAttachedArticlesForCase(caseId) {
      if (!caseId || !/^500/i.test(caseId)) return;
      harvestAttachedFromDom(caseId);
      if (kbCaseArticlesUnsupported) return;
      const last = kbAttachedFetchedAt.get(caseId) || 0;
      if (Date.now() - last < 30000) return;
      kbAttachedFetchedAt.set(caseId, Date.now());
      try {
        const recs = await modFetchRelatedRecords(
          caseId,
          'CaseArticles',
          ['CaseArticle.Id', 'CaseArticle.KnowledgeArticleId', 'CaseArticle.KnowledgeArticleVersionId'],
          100
        );
        for (const r of recs) {
          const flat = flattenAuraRecord(r);
          if (flat.KnowledgeArticleId) markKbAttachedToCase(caseId, flat.KnowledgeArticleId);
          if (flat.KnowledgeArticleVersionId) markKbAttachedToCase(caseId, flat.KnowledgeArticleVersionId);
        }
        scheduleKbUiRefresh(40);
      } catch (_) {
        kbCaseArticlesUnsupported = true;
      }
    }

    async function resolveCaseTargetsForKnowledge() {
      let primaryCase = null;
      const openCasesMap = new Map();
      const addCase = (caseId, label) => {
        if (!caseId || !/^500/i.test(caseId)) return;
        const cleanLabel = String(label || '').trim();
        const existing = openCasesMap.get(caseId);
        if (!existing || (!existing.label && cleanLabel)) {
          openCasesMap.set(caseId, { caseId, label: cleanLabel || existing?.label || caseId });
        }
      };

      const directCaseId = extractCaseIdFromUrl(location.pathname);
      if (directCaseId) {
        addCase(directCaseId, '');
        primaryCase = openCasesMap.get(directCaseId);
      }

      try {
        const wsParam = new URLSearchParams(location.search || '').get('ws') || '';
        const wsCaseId = extractCaseIdFromUrl(decodeURIComponent(wsParam));
        if (wsCaseId) {
          addCase(wsCaseId, '');
          if (!primaryCase) primaryCase = openCasesMap.get(wsCaseId);
        }
      } catch (_) {}

      if (isConsoleAppActive()) {
        try {
          const ws = await getWorkspaceAPI();
          if (ws) {
            const [allTabs, focused] = await Promise.all([
              ws.getAllTabInfo().catch(() => []),
              ws.getFocusedTabInfo().catch(() => null)
            ]);
            const tabList = Array.isArray(allTabs) ? allTabs : [];
            const visitTab = (t) => {
              if (!t) return;
              const cid = (t.recordId && /^500/i.test(t.recordId) ? t.recordId : null) || extractCaseIdFromUrl(t.url);
              if (cid) addCase(cid, t.title || t.customTitle || '');
              if (Array.isArray(t.subtabs)) t.subtabs.forEach(visitTab);
            };
            tabList.forEach(visitTab);

            if (focused) {
              const fCid = (focused.recordId && /^500/i.test(focused.recordId) ? focused.recordId : null) || extractCaseIdFromUrl(focused.url);
              if (fCid) {
                addCase(fCid, focused.title || '');
                primaryCase = openCasesMap.get(fCid);
              } else {
                const parentWsId = focused.isSubtab ? focused.parentTabId : focused.tabId;
                const parentWs = tabList.find((t) => t && t.tabId === parentWsId);
                if (parentWs) {
                  const pCid = (parentWs.recordId && /^500/i.test(parentWs.recordId) ? parentWs.recordId : null) || extractCaseIdFromUrl(parentWs.url);
                  if (pCid) {
                    addCase(pCid, parentWs.title || '');
                    primaryCase = openCasesMap.get(pCid);
                  } else if (Array.isArray(parentWs.subtabs)) {
                    for (const st of parentWs.subtabs) {
                      const sCid = (st.recordId && /^500/i.test(st.recordId) ? st.recordId : null) || extractCaseIdFromUrl(st.url);
                      if (sCid) {
                        addCase(sCid, st.title || '');
                        primaryCase = openCasesMap.get(sCid);
                        break;
                      }
                    }
                  }
                }
              }
            }
          }
        } catch (_) {}
      }

      try {
        document.querySelectorAll('.tabBarItems a[href*="/lightning/r/Case/500"], li.navexConsoleTabItem a[href*="/lightning/r/Case/500"]').forEach((a) => {
          const cid = extractCaseIdFromUrl(a.getAttribute('href'));
          if (cid) {
            const title = (a.getAttribute('title') || a.textContent || '').replace(/Close\s+.*/i, '').trim();
            addCase(cid, title);
          }
        });
      } catch (_) {}

      const openCases = Array.from(openCasesMap.values());
      if (!primaryCase && openCases.length === 1) primaryCase = openCases[0];
      return { primaryCase, openCases };
    }

    function attachViaAuraActionComponent(caseId, ka0Id, kavId) {
      return new Promise((resolve, reject) => {
        if (!window.$A || typeof window.$A.createComponent !== 'function') {
          return reject(new Error('$A unavailable'));
        }
        const attrs = {
          targetEntityId: caseId,
          recordId: ka0Id || kavId,
          kavId: kavId || ka0Id
        };
        const runCreate = () => {
          window.$A.createComponent(
            'markup://forceKnowledge:KnowledgeArticleVersionAttachArticleAction',
            attrs,
            (cmp, status, errMsg) => {
              if (status !== 'SUCCESS' || !cmp) {
                return reject(new Error(errMsg || `createComponent ${status}`));
              }
              const cleanup = () => {
                setTimeout(() => { try { cmp.destroy(); } catch (_) {} }, 1500);
              };
              try {
                const methodNames = ['execute', 'invoke', 'run', 'doAction'];
                try {
                  const mDefs = cmp.getDef && cmp.getDef().getMethodDefs && cmp.getDef().getMethodDefs();
                  if (mDefs && typeof mDefs === 'object') {
                    for (const k of Object.keys(mDefs)) {
                      if (!methodNames.includes(k)) methodNames.push(k);
                    }
                  }
                } catch (_) {}

                let enqueued = false;
                const origEnqueue = window.$A.enqueueAction;
                if (typeof origEnqueue === 'function') {
                  window.$A.enqueueAction = function () {
                    enqueued = true;
                    return origEnqueue.apply(this, arguments);
                  };
                }
                try {
                  for (const m of methodNames) {
                    if (typeof cmp[m] === 'function') {
                      cmp[m]();
                      if (enqueued) break;
                    }
                  }
                } finally {
                  if (typeof origEnqueue === 'function') window.$A.enqueueAction = origEnqueue;
                }

                if (enqueued) {
                  cleanup();
                  return resolve(true);
                }

                let serverAction = null;
                const candidateActions = ['c.attachArticle', 'c.attachArticles', 'c.attachArticleToCase', 'c.execute'];
                try {
                  const ctrlDef = cmp.getDef && cmp.getDef().getControllerDef && cmp.getDef().getControllerDef();
                  const actionDefs = ctrlDef && (ctrlDef.getActionDefs ? ctrlDef.getActionDefs() : ctrlDef.$actionDefs$);
                  if (actionDefs && typeof actionDefs === 'object') {
                    for (const name of Object.keys(actionDefs)) {
                      if (/attach/i.test(name) && !candidateActions.includes(`c.${name}`)) {
                        candidateActions.unshift(`c.${name}`);
                      }
                    }
                  }
                } catch (_) {}

                for (const actName of candidateActions) {
                  try {
                    const a = cmp.get(actName);
                    if (a && typeof a.setParams === 'function') {
                      serverAction = a;
                      break;
                    }
                  } catch (_) {}
                }

                if (serverAction) {
                  serverAction.setParams({
                    targetEntityId: caseId,
                    recordId: ka0Id || kavId,
                    kavId: kavId || ka0Id,
                    caseId,
                    articleId: ka0Id || kavId
                  });
                  serverAction.setCallback(cmp, (resp) => {
                    cleanup();
                    if (resp && resp.getState && resp.getState() === 'SUCCESS') {
                      resolve(true);
                    } else {
                      const errs = resp && resp.getError ? resp.getError() : null;
                      reject(new Error((errs && errs[0] && errs[0].message) || 'Aura attach failed'));
                    }
                  });
                  window.$A.enqueueAction(serverAction);
                  return;
                }

                cleanup();
                reject(new Error('No executable attach method on Aura component'));
              } catch (err) {
                cleanup();
                reject(err);
              }
            }
          );
        };
        if (typeof window.$A.getCallback === 'function') {
          window.$A.getCallback(runCreate)();
        } else {
          runCreate();
        }
      });
    }

    async function attachArticleToCase(caseId, articleInput) {
      if (!caseId || !/^500/i.test(caseId)) throw new Error('No target Case selected');
      const base = typeof articleInput === 'string'
        ? mergeKbMeta(articleInput.startsWith('ka0') ? { knowledgeArticleId: articleInput } : { kavId: articleInput })
        : mergeKbMeta(articleInput);

      let meta = base;
      if (meta.kavId && !meta.knowledgeArticleId) {
        meta = (await hydrateKbArticleMeta(meta.kavId)) || meta;
      }
      if (isKbAttachedToCase(caseId, meta)) {
        showToast('Article is already attached to this Case');
        scheduleKbUiRefresh(40);
        return { alreadyAttached: true, meta };
      }

      let attached = false;
      let lastErr = null;

      if (meta.kavId && extractCaseIdFromUrl(location.pathname) === caseId) {
        try {
          const escId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(meta.kavId) : meta.kavId;
          const nativeBtn = document.querySelector(
            `.forceKnowledgeArticleSearchDesktop button.${escId}-actionMenuItem-AttachKnowledgeArticleVersion:not([disabled])`
          );
          if (nativeBtn && nativeBtn.offsetParent !== null) {
            nativeBtn.click();
            attached = true;
          }
        } catch (_) {}
      }

      if (!attached) {
        try {
          await attachViaAuraActionComponent(caseId, meta.knowledgeArticleId, meta.kavId);
          attached = true;
        } catch (err) {
          lastErr = err;
        }
      }

      if (!attached && kbCapturedAttachActionTemplate) {
        try {
          const p = JSON.parse(JSON.stringify(kbCapturedAttachActionTemplate.params || {}));
          if ('targetEntityId' in p) p.targetEntityId = caseId;
          if ('caseId' in p) p.caseId = caseId;
          if ('recordId' in p) p.recordId = meta.knowledgeArticleId || meta.kavId;
          if ('kavId' in p) p.kavId = meta.kavId || meta.knowledgeArticleId;
          if ('articleId' in p) p.articleId = meta.knowledgeArticleId || meta.kavId;
          await modAuraCall(
            kbCapturedAttachActionTemplate.descriptor,
            p,
            kbCapturedAttachActionTemplate.callingDescriptor
          );
          attached = true;
        } catch (err) {
          lastErr = err;
        }
      }

      if (!attached) {
        const ka0 = meta.knowledgeArticleId || meta.kavId;
        try {
          await modAuraCall('aura://RecordUiController/ACTION$createRecord', {
            recordInput: {
              apiName: 'CaseArticle',
              fields: { CaseId: caseId, KnowledgeArticleId: ka0 }
            }
          });
          attached = true;
        } catch (err1) {
          try {
            await modAuraCall('aura://RecordUiController/ACTION$createRecord', {
              apiName: 'CaseArticle',
              fields: { CaseId: caseId, KnowledgeArticleId: ka0 }
            });
            attached = true;
          } catch (err2) {
            lastErr = err2 || err1;
          }
        }
      }

      if (!attached) throw lastErr || new Error('Failed to attach Knowledge article');

      markKbAttachedToCase(caseId, meta);
      sfeRecordCaseArticleHit(caseId, meta.knowledgeArticleId || meta.kavId);
      sfeInvalidateCaseArticlePluginsIfDrifted(caseId);
      scheduleKbUiRefresh(40);
      const label = meta.articleNumber ? `#${meta.articleNumber}` : (meta.title || meta.kavId);
      showToast(`Attached ${label} to Case`);
      try {
        const refreshEvt = window.$A && window.$A.get && window.$A.get('e.force:refreshView');
        if (refreshEvt) refreshEvt.fire();
      } catch (_) {}
      return { attached: true, meta };
    }

    function ensureKbStyles() {
      if (document.getElementById('sfe-kb-styles')) return;
      const st = document.createElement('style');
      st.id = 'sfe-kb-styles';
      st.textContent = `
        .sfe-kb-svg {
          display: inline-block;
          vertical-align: middle;
          flex-shrink: 0;
        }
        .sfe-kb-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          height: 24px;
          padding: 0 8px;
          border-radius: var(--lwc-borderRadiusMedium, 0.25rem);
          border: 1px solid var(--lwc-colorBorder, #c9c7c5);
          background: var(--sfe-surface, var(--lwc-colorBackgroundAlt, #ffffff));
          color: var(--lwc-colorTextIconDefault, var(--lwc-colorTextWeak, #706e6b));
          font-family: var(--lwc-fontFamily, 'Salesforce Sans', Arial, sans-serif);
          font-size: 0.75rem;
          line-height: 1;
          cursor: pointer;
          white-space: nowrap;
        }
        .sfe-kb-btn:hover {
          background: var(--sfe-surface-elevated, var(--lwc-colorBackgroundRowHover, #f3f3f3));
          color: var(--lwc-brandAccessible, #0176d3);
        }
        .sfe-kb-btn-icon {
          padding: 0;
          width: 24px;
          min-width: 24px;
          height: 24px;
          box-sizing: border-box;
        }
        .sfe-kb-btn-attached {
          color: #2e844a;
          cursor: default;
        }
        .sfe-kb-btn-attached:hover {
          background: var(--sfe-surface, var(--lwc-colorBackgroundAlt, #ffffff));
          color: #2e844a;
        }
        .sfe-kb-inline-actions {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          margin-left: auto;
          flex-shrink: 0;
          padding-left: 6px;
        }
        /* Hide Salesforce's slow native Attach button & row spinner; keep our fast Attach button + native dropdown */
        .kbResultStencilItemContainer .kbStencilRowAction .slds-spinner_container,
        .kbResultStencilItemContainer .kbStencilRowAction li:has(button[title="Attach Article"], button[title="Article attached"]) {
          display: none !important;
        }
        .kbResultStencilItemContainer .kbStencilRowAction .slds-grid {
          align-items: center;
        }
        .kbResultStencilItemContainer .kbStencilRowAction:has(.oneActionsDropDown) .sfe-kb-row-caret-placeholder {
          display: none !important;
        }
        .sfe-kb-row-caret-placeholder {
          margin-left: -1px !important;
          border-top-left-radius: 0 !important;
          border-bottom-left-radius: 0 !important;
        }
        .kbResultStencilItemContainer .kbStencilRowAction:has(.sfe-kb-row-caret-placeholder, .oneActionsDropDown) .sfe-kb-row-attach {
          border-top-right-radius: 0 !important;
          border-bottom-right-radius: 0 !important;
        }
        .kbResultStencilItemContainer .kbStencilRowAction:has(.sfe-kb-row-attach) .oneActionsRibbon {
          margin-left: 0 !important;
        }
        .kbResultStencilItemContainer .kbStencilRowAction:has(.sfe-kb-row-attach) .oneActionsDropDown {
          margin-left: -1px !important;
          border-top-left-radius: 0 !important;
          border-bottom-left-radius: 0 !important;
        }
        #sfe-kb-preview-popover {
          position: fixed;
          z-index: 10001;
          width: min(460px, calc(100vw - 24px));
          max-height: 460px;
          display: flex;
          flex-direction: column;
          border-radius: var(--lwc-borderRadiusMedium, 0.25rem);
          border: 1px solid var(--lwc-colorBorder, #dddbda);
          background: var(--sfe-surface, var(--lwc-colorBackgroundAlt, #ffffff));
          color: var(--lwc-colorTextDefault, #181818);
          box-shadow: 0 2px 3px 0 rgba(0, 0, 0, 0.16);
          overflow: hidden;
          font-family: var(--lwc-fontFamily, 'Salesforce Sans', Arial, sans-serif);
        }
        .sfe-kb-popover-header {
          padding: 12px 14px 10px;
          border-bottom: 1px solid var(--lwc-colorBorder, #dddbda);
          background: var(--sfe-surface-elevated, var(--lwc-colorBackground, #f3f3f3));
          flex-shrink: 0;
        }
        .sfe-kb-popover-media {
          display: flex;
          align-items: flex-start;
          gap: 10px;
        }
        .sfe-kb-popover-icon {
          width: 24px;
          height: 24px;
          border-radius: var(--lwc-borderRadiusMedium, 0.25rem);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          margin-top: 2px;
          background: var(--slds-c-icon-color-background, #eb7092);
          color: #ffffff;
          overflow: hidden;
        }
        .sfe-kb-popover-icon img {
          width: 24px;
          height: 24px;
          display: block;
        }
        .sfe-kb-popover-kicker {
          font-size: 0.7rem;
          line-height: 1.2;
          color: var(--lwc-colorTextWeak, #706e6b);
          margin-bottom: 2px;
        }
        .sfe-kb-popover-title {
          display: inline-block;
          font-size: 0.9375rem;
          font-weight: 700;
          line-height: 1.3;
          color: var(--lwc-colorTextLink, #0176d3);
          text-decoration: none;
          word-break: break-word;
        }
        .sfe-kb-popover-title:hover {
          text-decoration: underline;
        }
        .sfe-kb-popover-actions {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          flex-shrink: 0;
          margin-left: auto;
        }
        .sfe-kb-popover-close {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 22px;
          height: 22px;
          padding: 0;
          border: none;
          border-radius: var(--lwc-borderRadiusMedium, 0.25rem);
          background: transparent;
          color: var(--lwc-colorTextIconDefault, var(--lwc-colorTextWeak, #706e6b));
          cursor: pointer;
        }
        .sfe-kb-popover-close:hover {
          background: rgba(127, 127, 127, 0.14);
          color: var(--lwc-colorTextDefault, #181818);
        }
        .sfe-kb-compact-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 6px 14px;
          margin-top: 10px;
          padding-top: 8px;
          border-top: 1px solid var(--lwc-colorBorder, #dddbda);
        }
        .sfe-kb-compact-label {
          font-size: 0.75rem;
          line-height: 1.25;
          color: var(--lwc-colorTextLabel, var(--lwc-colorTextWeak, #444444));
        }
        .sfe-kb-compact-val {
          font-size: 0.8125rem;
          line-height: 1.3;
          color: var(--lwc-colorTextDefault, #181818);
          word-break: break-word;
        }
        .sfe-kb-preview-body {
          padding: 12px 14px;
          overflow-y: auto;
          flex: 1;
          min-height: 0;
          font-size: 0.8125rem;
          line-height: 1.5;
          color: var(--lwc-colorTextDefault, #181818);
        }
        .sfe-kb-preview-section {
          margin-bottom: 12px;
        }
        .sfe-kb-preview-section:last-child {
          margin-bottom: 0;
        }
        .sfe-kb-preview-section-label {
          font-size: 0.75rem;
          font-weight: 700;
          color: var(--lwc-colorTextLabel, var(--lwc-colorTextWeak, #444444));
          margin-bottom: 4px;
        }
        .sfe-kb-preview-body img {
          max-width: 100%;
          height: auto;
          border-radius: 0.25rem;
        }
        .sfe-kb-preview-body a {
          color: var(--lwc-colorTextLink, #0176d3);
        }
        /* Bare inline paperclip attach button on open Knowledge Console tabs (matches native ▾ and ×) */
        .sfe-kb-tab-action {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          padding: 0 !important;
        }
        .sfe-kb-tab-action:has(+ .slds-col--bump-left),
        .sfe-kb-tab-action:has(+ .slds-col_bump-left) {
          margin-left: auto !important;
        }
        .sfe-kb-tab-action + .slds-col--bump-left,
        .sfe-kb-tab-action + .slds-col_bump-left {
          margin-left: 0 !important;
        }
        button.sfe-kb-tab-attach-btn {
          display: inline-flex !important;
          align-items: center !important;
          justify-content: center !important;
          width: 20px !important;
          height: 20px !important;
          min-width: 20px !important;
          padding: 0 !important;
          margin: 0 !important;
          border: none !important;
          border-radius: var(--lwc-borderRadiusMedium, 0.25rem) !important;
          background: transparent !important;
          box-shadow: none !important;
          color: var(--sfe-text-muted, var(--lwc-colorTextIconDefault, #706e6b)) !important;
          cursor: pointer !important;
        }
        button.sfe-kb-tab-attach-btn:hover {
          background: var(--sfe-hover-bg, rgba(127, 127, 127, 0.14)) !important;
          color: var(--sfe-text, var(--lwc-colorTextDefault, #181818)) !important;
        }
        li.tabItem button.sfe-kb-tab-attach-btn.is-attached,
        li.slds-sub-tabs__item button.sfe-kb-tab-attach-btn.is-attached,
        button.sfe-kb-tab-attach-btn.is-attached {
          color: #2e844a !important;
        }
        button.sfe-kb-tab-attach-btn .sfe-kb-svg {
          width: 12px;
          height: 12px;
        }
        .sfe-kb-case-picker {
          position: fixed;
          z-index: 10002;
          min-width: 220px;
          max-width: 320px;
          border-radius: var(--lwc-borderRadiusMedium, 0.25rem);
          border: 1px solid var(--lwc-colorBorder, #dddbda);
          background: var(--sfe-surface, var(--lwc-colorBackgroundAlt, #ffffff));
          color: var(--lwc-colorTextDefault, #181818);
          box-shadow: 0 2px 3px 0 rgba(0, 0, 0, 0.16);
          padding: 4px 0;
        }
        .sfe-kb-case-picker button {
          display: block;
          width: 100%;
          text-align: left;
          padding: 7px 12px;
          border: none;
          background: transparent;
          color: var(--lwc-colorTextDefault, #181818);
          font-size: 0.8125rem;
          cursor: pointer;
        }
        .sfe-kb-case-picker button:hover {
          background: var(--sfe-surface-elevated, var(--lwc-colorBackgroundRowHover, #f3f3f3));
        }
        .sfe-kb-deferred-menu {
          position: fixed;
          z-index: 10002;
          min-width: 140px;
          padding: 4px 0;
          border-radius: var(--lwc-borderRadiusMedium, 0.25rem);
          border: 1px solid var(--lwc-colorBorder, #dddbda);
          background: var(--sfe-surface, var(--lwc-colorBackgroundAlt, #ffffff));
          color: var(--lwc-colorTextWeak, #706e6b);
          box-shadow: 0 2px 3px 0 rgba(0, 0, 0, 0.16);
          font-family: var(--lwc-fontFamily, 'Salesforce Sans', Arial, sans-serif);
          font-size: 0.8125rem;
        }
        .sfe-kb-deferred-menu-item {
          padding: 6px 12px;
          color: var(--lwc-colorTextWeak, #706e6b);
          user-select: none;
        }
        .sfe-kb-pinned-list {
          display: block !important;
          width: 100% !important;
          margin: 0 !important;
          padding: 0 !important;
          list-style: none !important;
        }
        .sfe-kb-id-match-item {
          width: 100% !important;
          border-bottom: 1px solid var(--lwc-colorBorder, #dddbda);
        }
        .sfe-kb-id-match-item > a[role="option"] {
          display: flex !important;
          align-items: center !important;
          gap: 8px !important;
          padding: 6px 10px !important;
          text-decoration: none !important;
          cursor: pointer !important;
        }
        .sfe-kb-id-match-item > a[role="option"]:hover {
          background-color: var(--sfe-hover-bg, var(--lwc-colorBackgroundRowHover, #f3f3f3)) !important;
        }
        .sfe-kb-id-match-icon {
          width: 24px;
          height: 24px;
          min-width: 24px;
          border-radius: var(--lwc-borderRadiusMedium, 0.25rem);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          background: var(--slds-c-icon-color-background, #eb7092);
          color: #ffffff;
          overflow: hidden;
        }
        .sfe-kb-id-match-icon img {
          width: 24px;
          height: 24px;
          display: block;
        }
      `;
      (document.head || document.documentElement).appendChild(st);
    }

    function openKbArticleInSubtab(meta) {
      if (!meta || !meta.kavId) return;
      const obj = meta.sobjectType || kbObjectName;
      const url = `/lightning/r/${obj}/${meta.kavId}/view`;
      if (isConsoleAppActive()) {
        openTargetAsSubtab({ recordId: meta.kavId, url });
      } else {
        window.open(url, '_blank');
      }
    }

    function stopNativeTypeaheadEvent(e) {
      e.preventDefault();
      e.stopPropagation();
      if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
    }

    // Hover-Triggered SLDS Article Preview Popover for Typeahead Suggestions
    function cancelKbHoverTimers() {
      if (kbHoverOpenTimer) { clearTimeout(kbHoverOpenTimer); kbHoverOpenTimer = null; }
      if (kbHoverCloseTimer) { clearTimeout(kbHoverCloseTimer); kbHoverCloseTimer = null; }
    }

    function closeKbPreviewPopover() {
      cancelKbHoverTimers();
      kbPreviewCurrentKavId = '';
      if (kbPreviewPopoverEl) {
        kbPreviewPopoverEl.remove();
        kbPreviewPopoverEl = null;
      }
    }

    function scheduleKbPreviewClose(delayMs = 180) {
      if (kbHoverOpenTimer) { clearTimeout(kbHoverOpenTimer); kbHoverOpenTimer = null; }
      if (kbHoverCloseTimer) clearTimeout(kbHoverCloseTimer);
      kbHoverCloseTimer = setTimeout(() => {
        kbHoverCloseTimer = null;
        closeKbPreviewPopover();
      }, delayMs);
    }

    function scheduleKbHoverPreview(anchorEl, kavId, caseId) {
      if (kbHoverCloseTimer) { clearTimeout(kbHoverCloseTimer); kbHoverCloseTimer = null; }
      if (kbPreviewPopoverEl && kbPreviewCurrentKavId === kavId) return;
      if (kbHoverOpenTimer) clearTimeout(kbHoverOpenTimer);
      kbHoverOpenTimer = setTimeout(() => {
        kbHoverOpenTimer = null;
        if (!anchorEl || !anchorEl.isConnected) return;
        openKbPreviewPopover(anchorEl, kavId, caseId);
      }, 240);
    }

    function bindKbHoverPreviewTarget(el, kavId, caseId) {
      if (!el || el.dataset.sfeHoverBound === kavId) return;
      el.dataset.sfeHoverBound = kavId;
      el.addEventListener('mouseenter', () => scheduleKbHoverPreview(el, kavId, caseId));
      el.addEventListener('mouseleave', () => scheduleKbPreviewClose(180));
    }

    async function renderKbPreviewIntoElement(popEl, kavId, caseId) {
      popEl.innerHTML = `
        <div class="sfe-kb-popover-header">
          <div class="sfe-kb-popover-media">
            <div style="flex:1; font-size:0.8125rem; color:var(--lwc-colorTextWeak, #706e6b);">Loading preview…</div>
            <button type="button" class="sfe-kb-popover-close" data-sfe-kb-close="1" title="Close preview">${KB_ICONS.close}</button>
          </div>
        </div>
      `;
      const bindClose = () => {
        const closeBtn = popEl.querySelector('[data-sfe-kb-close="1"]');
        if (closeBtn) {
          closeBtn.addEventListener('mousedown', stopNativeTypeaheadEvent, true);
          closeBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            closeKbPreviewPopover();
          });
        }
      };
      bindClose();

      try {
        const full = await fetchKbFullPreview(kavId);
        if (!popEl.isConnected || kbPreviewCurrentKavId !== kavId) return;
        if (!full) {
          popEl.innerHTML = `
            <div class="sfe-kb-popover-header">
              <div class="sfe-kb-popover-media">
                <div style="flex:1; font-size:0.8125rem; color:var(--lwc-colorTextWeak, #706e6b);">Preview unavailable.</div>
                <button type="button" class="sfe-kb-popover-close" data-sfe-kb-close="1" title="Close preview">${KB_ICONS.close}</button>
              </div>
            </div>
          `;
          bindClose();
          return;
        }

        const dark = isKbDarkThemeActive();
        const attached = caseId && isKbAttachedToCase(caseId, full);
        const kickerParts = [full.recordTypeName || full.objectLabel || 'Knowledge', full.channelNote].filter(Boolean);
        let nativeImgSrc = '';
        let nativeBg = '';
        try {
          const nativeIconImg = document.querySelector(
            '.forceKnowledgeArticleSearchDesktop .forceEntityIcon img, .slds-icon-standard-knowledge img, li.lookup__item.MRU_SCOPED .forceEntityIcon img'
          );
          if (nativeIconImg && nativeIconImg.getAttribute('src')) {
            nativeImgSrc = nativeIconImg.getAttribute('src');
            const holder = nativeIconImg.closest('.forceEntityIcon, .slds-icon_container');
            if (holder) {
              const bg = getComputedStyle(holder).backgroundColor;
              if (bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)') nativeBg = bg;
            }
          }
        } catch (_) {}
        const resolvedIconUrl = nativeImgSrc || full.iconUrl || '';
        const iconStyle = nativeBg
          ? ` style="background:${escapeModHtml(nativeBg)};"`
          : (full.themeColor && /^[0-9a-f]{3,6}$/i.test(full.themeColor)
              ? ` style="background:#${escapeModHtml(full.themeColor)};"`
              : '');
        const iconHtml = resolvedIconUrl
          ? `<span class="sfe-kb-popover-icon slds-icon_container slds-icon-standard-knowledge"${iconStyle}><img src="${escapeModHtml(resolvedIconUrl)}" alt=""></span>`
          : `<span class="sfe-kb-popover-icon slds-icon_container slds-icon-standard-knowledge"${iconStyle}>${KB_ICONS.knowledge}</span>`;

        const compactHtml = (full.compactFields || []).length
          ? `<div class="sfe-kb-compact-grid">
              ${full.compactFields
                .map(
                  (f) => `<div>
                    <div class="sfe-kb-compact-label">${escapeModHtml(f.label)}</div>
                    <div class="sfe-kb-compact-val">${escapeModHtml(f.value)}</div>
                  </div>`
                )
                .join('')}
            </div>`
          : '';

        const sectionsHtml = (full.sections || [])
          .map((sec) => {
            const body = sec.isHtml
              ? sanitizeKbPreviewHtml(sec.html, dark)
              : `<p style="margin:0; white-space:pre-wrap;">${escapeModHtml(sec.html)}</p>`;
            return `<div class="sfe-kb-preview-section">
              <div class="sfe-kb-preview-section-label">${escapeModHtml(sec.label)}</div>
              <div>${body}</div>
            </div>`;
          })
          .join('');

        const articleUrl = `/lightning/r/${full.sobjectType || kbObjectName}/${full.kavId}/view`;
        popEl.innerHTML = `
          <div class="sfe-kb-popover-header">
            <div class="sfe-kb-popover-media">
              ${iconHtml}
              <div style="min-width:0; flex:1;">
                <div class="sfe-kb-popover-kicker">${escapeModHtml(kickerParts.join(' · '))}</div>
                <a class="sfe-kb-popover-title" href="${escapeModHtml(articleUrl)}" data-sfe-kb-open="1">${escapeModHtml(full.title || full.kavId)}</a>
              </div>
              <div class="sfe-kb-popover-actions">
                ${caseId ? `<button type="button" class="sfe-kb-btn sfe-kb-btn-icon ${attached ? 'sfe-kb-btn-attached' : ''}" data-sfe-kb-act="attach" title="${attached ? 'Article attached' : 'Attach Article'}" aria-label="${attached ? 'Article attached' : 'Attach Article'}">${attached ? KB_ICONS.attached : KB_ICONS.attach}</button>` : ''}
                <button type="button" class="sfe-kb-popover-close" data-sfe-kb-close="1" title="Close preview" aria-label="Close preview">${KB_ICONS.close}</button>
              </div>
            </div>
            ${compactHtml}
          </div>
          <div class="sfe-kb-preview-body">
            ${sectionsHtml || '<div style="color:var(--lwc-colorTextWeak, #706e6b);">No summary or body text fields found on this article.</div>'}
          </div>
        `;
        bindClose();

        const titleLink = popEl.querySelector('[data-sfe-kb-open="1"]');
        if (titleLink) {
          titleLink.addEventListener('mousedown', stopNativeTypeaheadEvent, true);
          titleLink.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            closeKbPreviewPopover();
            openKbArticleInSubtab(full);
          });
        }

        const attachBtn = popEl.querySelector('button[data-sfe-kb-act="attach"]');
        if (attachBtn) {
          attachBtn.addEventListener('mousedown', stopNativeTypeaheadEvent, true);
          attachBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!caseId || isKbAttachedToCase(caseId, full)) return;
            attachBtn.disabled = true;
            try {
              await attachArticleToCase(caseId, full);
              attachBtn.className = 'sfe-kb-btn sfe-kb-btn-icon sfe-kb-btn-attached';
              attachBtn.title = 'Article attached';
              attachBtn.setAttribute('aria-label', 'Article attached');
              attachBtn.innerHTML = KB_ICONS.attached;
            } catch (err) {
              attachBtn.disabled = false;
              showToast(`Attach failed: ${err.message || err}`);
            }
          });
        }
      } catch (err) {
        if (!popEl.isConnected || kbPreviewCurrentKavId !== kavId) return;
        popEl.innerHTML = `
          <div class="sfe-kb-popover-header">
            <div class="sfe-kb-popover-media">
              <div style="flex:1; font-size:0.8125rem; color:var(--lwc-colorTextError, #ea001e);">Preview failed: ${escapeModHtml(err.message || String(err))}</div>
              <button type="button" class="sfe-kb-popover-close" data-sfe-kb-close="1" title="Close preview">${KB_ICONS.close}</button>
            </div>
          </div>
        `;
        bindClose();
      }
    }

    function openKbPreviewPopover(anchorEl, kavId, caseId) {
      ensureKbStyles();
      if (kbPreviewPopoverEl && kbPreviewCurrentKavId === kavId) return;
      closeKbPreviewPopover();
      kbPreviewCurrentKavId = kavId;
      const pop = document.createElement('div');
      pop.id = 'sfe-kb-preview-popover';
      pop.setAttribute('role', 'dialog');
      pop.setAttribute('aria-label', 'Knowledge Article Preview');
      document.body.appendChild(pop);
      kbPreviewPopoverEl = pop;

      const rect = anchorEl && anchorEl.getBoundingClientRect ? anchorEl.getBoundingClientRect() : { left: 200, top: 120, right: 240, bottom: 140 };
      const popW = Math.min(460, window.innerWidth - 24);
      let left = rect.left - popW - 8;
      if (left < 12) left = Math.min(window.innerWidth - popW - 12, Math.max(12, rect.right + 8));
      let top = Math.max(16, Math.min(window.innerHeight - 476, rect.top - 16));
      pop.style.left = `${Math.round(left)}px`;
      pop.style.top = `${Math.round(top)}px`;

      pop.addEventListener('mouseenter', () => {
        if (kbHoverCloseTimer) { clearTimeout(kbHoverCloseTimer); kbHoverCloseTimer = null; }
      });
      pop.addEventListener('mouseleave', () => scheduleKbPreviewClose(180));
      pop.addEventListener('mousedown', (e) => {
        if (!e.target.closest('a')) e.preventDefault();
      });
      renderKbPreviewIntoElement(pop, kavId, caseId);
    }

    // Surface 1: Native Knowledge Sidebar Typeahead (Instant ID Priority + Attach) & Pre-Load Row Attach
    function stripKbLeadingZeros(val) {
      return String(val || '').trim().replace(/^0+/, '');
    }

    function detectOrgArticleNumberPadLength() {
      for (const m of kbMetaById.values()) {
        const num = m && m.articleNumber ? String(m.articleNumber).trim() : '';
        if (/^\d{5,12}$/.test(num)) return num.length;
      }
      return 9;
    }

    function parseKbArticleIdQuery(rawInput) {
      const s = String(rawInput || '').trim();
      if (!s) return null;

      // 1. Salesforce Knowledge Record ID (ka1... KnowledgeArticleVersion or ka0... KnowledgeArticle) or full URL containing one
      const sfIdMatch = s.match(/(?:^|\/|\b)(ka[01][a-zA-Z0-9]{12,15})(?:\/|\?|$|\b)/);
      if (sfIdMatch) {
        const id = sfIdMatch[1];
        const kind = id.slice(0, 3).toLowerCase() === 'ka0' ? 'ka0' : 'ka1';
        return { kind, id, cacheKey: `${kind}:${id}` };
      }

      // 2. Pasted /articles/<Channel>/<UrlName> link
      const urlNameMatch = s.match(/\/articles\/[^/]+\/([A-Za-z0-9_-]{3,})(?:[/?#]|$)/i);
      if (urlNameMatch) {
        const urlName = urlNameMatch[1];
        return { kind: 'urlName', urlName, cacheKey: `url:${urlName.toLowerCase()}` };
      }

      // 3. Numeric Article Number (e.g. "000005100", "5100", "#000005100", "KB 5100", "KB#000005100", "KB-5100")
      const numMatch = s.match(/^(?:#|kb\s*[-#:]?\s*|article\s*[-#:]?\s*)?(\d{3,10})$/i);
      if (numMatch) {
        const digits = numMatch[1];
        if (/^0+$/.test(digits)) return null;
        const stripped = stripKbLeadingZeros(digits);
        if (!stripped) return null;
        const isZeroPrefixed = digits.startsWith('00');
        return {
          kind: 'articleNumber',
          digits,
          stripped,
          isZeroPrefixed,
          cacheKey: `num:${digits}`
        };
      }

      return null;
    }

    function idsMatchSf(a, b) {
      if (!a || !b) return false;
      if (a === b) return true;
      if (a.length === 18 && b.length === 18) return a.toLowerCase() === b.toLowerCase();
      if ((a.length === 15 || b.length === 15) && a.slice(0, 15) === b.slice(0, 15)) return true;
      return false;
    }

    function filterAndRankKbIdCandidates(candidates, parsed) {
      if (!parsed || !Array.isArray(candidates)) return [];
      const exact = [];
      const prefix = [];
      const seen = new Set();
      const padLen = detectOrgArticleNumberPadLength();

      for (const item of candidates) {
        if (!item || !item.kavId || !item.title || seen.has(item.kavId)) continue;
        if (parsed.kind === 'ka1' || parsed.kind === 'ka0') {
          if (idsMatchSf(item.kavId, parsed.id) || idsMatchSf(item.knowledgeArticleId, parsed.id)) {
            seen.add(item.kavId);
            exact.push(item);
          }
        } else if (parsed.kind === 'urlName') {
          if (item.urlName && item.urlName.toLowerCase() === parsed.urlName.toLowerCase()) {
            seen.add(item.kavId);
            exact.push(item);
          }
        } else if (parsed.kind === 'articleNumber') {
          const artNum = String(item.articleNumber || '').trim();
          if (!artNum) continue;
          if (stripKbLeadingZeros(artNum) === parsed.stripped) {
            seen.add(item.kavId);
            exact.push(item);
          } else if (parsed.isZeroPrefixed && parsed.digits.length < padLen && artNum.startsWith(parsed.digits)) {
            seen.add(item.kavId);
            prefix.push(item);
          }
        }
      }
      if (exact.length > 0) return exact;
      return prefix.slice(0, 2);
    }

    function getResolvedKbIdMatchesSync(parsed) {
      if (!parsed) return [];
      if (kbIdQueryCache.has(parsed.cacheKey)) {
        const cached = kbIdQueryCache.get(parsed.cacheKey);
        if (Array.isArray(cached) && cached.length > 0) return cached;
      }
      return filterAndRankKbIdCandidates(Array.from(kbMetaById.values()), parsed);
    }

    const KB_TERM_KEY_RE = /(?:^|_)(?:q|term|searchstring|query|searchterm|userquery|keyword|keywords|searchtext|text)$/i;

    function kbDebug(...args) {
      try {
        if (window.__SFE_KB_DEBUG__ || localStorage.getItem('sfeKbDebug') === '1') {
          console.debug('[SFE Knowledge]', ...args);
        }
      } catch (_) {}
    }

    function collectKbTermPaths(obj, needle, path = [], out = []) {
      if (!obj || typeof obj !== 'object' || !needle) return out;
      for (const key of Object.keys(obj)) {
        const val = obj[key];
        if (typeof val === 'string') {
          const v = val.trim().toLowerCase();
          const n = needle.trim().toLowerCase();
          if (v && n && (v === n || v === `${n}*` || v === `*${n}*` || v.replace(/\*/g, '') === n)) {
            out.push(path.concat(key));
          }
        } else if (val && typeof val === 'object') {
          collectKbTermPaths(val, needle, path.concat(key), out);
        }
      }
      return out;
    }

    function setKbPath(obj, path, value) {
      let cur = obj;
      for (let i = 0; i < path.length - 1; i++) {
        cur = cur && cur[path[i]];
        if (!cur || typeof cur !== 'object') return false;
      }
      const last = path[path.length - 1];
      const prev = cur[last];
      const wild = typeof prev === 'string' && prev.endsWith('*') && !String(value).endsWith('*');
      cur[last] = wild ? `${value}*` : value;
      return true;
    }

    function replaceKbSearchTermInTemplate(obj, newTerm, caseId, termPaths) {
      if (!obj || typeof obj !== 'object') return false;
      // Preferred: exact paths learned from a native search that used the typed text
      if (Array.isArray(termPaths) && termPaths.length) {
        let ok = false;
        for (const p of termPaths) {
          if (setKbPath(obj, p, newTerm)) ok = true;
        }
        if (ok) {
          return true;
        }
      }
      let replaced = false;
      for (const key of Object.keys(obj)) {
        const val = obj[key];
        if (typeof val === 'string' && KB_TERM_KEY_RE.test(key)) {
          obj[key] = newTerm;
          replaced = true;
        } else if (caseId && typeof val === 'string' && /^(?:recordId|entityId|sourceRecordId)$/i.test(key) && /^500/i.test(val)) {
          obj[key] = caseId;
        } else if (val && typeof val === 'object') {
          if (replaceKbSearchTermInTemplate(val, newTerm, caseId, null)) replaced = true;
        }
      }
      return replaced;
    }

    function extractKbRecordsFromAuraSearch(rv) {
      const out = [];
      const seen = new Set();
      const pushRec = (rec, fallbackId) => {
        const id = fallbackId || (rec && (rec.Id || rec.id)) || '';
        if (!id || !/^ka[01]/i.test(id) || seen.has(id)) return;
        seen.add(id);
        out.push(mergeKbMeta(Object.assign({}, rec || {}, { kavId: id })));
      };
      if (!rv) return out;
      const arr = Array.isArray(rv.result) ? rv.result : (Array.isArray(rv.records) ? rv.records : (Array.isArray(rv) ? rv : []));
      for (const entry of arr) {
        if (!entry) continue;
        pushRec(entry.record || entry, entry.recordId);
      }
      if (Array.isArray(rv.answers)) {
        for (const ans of rv.answers) {
          const recs = ans && ans.data && Array.isArray(ans.data.records) ? ans.data.records : [];
          for (const e of recs) pushRec(e && e.record ? e.record : e);
        }
      }
      return out;
    }

    async function tryQueryKbViaGraphql(whereField, eqVal, useLike = false) {
      if (!whereField || !eqVal) return [];
      const safeVal = String(eqVal).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      const op = useLike ? 'like' : 'eq';
      const whereClauses = [
        `{ PublishStatus: { eq: "Online" }, ${whereField}: { ${op}: "${safeVal}" } }`,
        `{ ${whereField}: { ${op}: "${safeVal}" } }`
      ];
      const gqlDescriptors = [
        'aura://RecordUiController/ACTION$executeGraphQL',
        'aura://GraphqlController/ACTION$executeGraphql'
      ];
      for (const whereExpr of whereClauses) {
        const gql = `query KbExactId { uiapi { query { ${kbObjectName}(where: ${whereExpr}, first: 5) { edges { node { Id ArticleNumber { value } Title { value } Summary { value } UrlName { value } KnowledgeArticleId { value } } } } } } }`;
        for (const desc of gqlDescriptors) {
          try {
            const rv = await modAuraCall(desc, {
              queryInput: { operationName: 'KbExactId', query: gql, variables: {} }
            });
            const edges =
              rv?.data?.uiapi?.query?.[kbObjectName]?.edges ||
              rv?.uiapi?.query?.[kbObjectName]?.edges ||
              [];
            if (!edges.length) continue;
            const out = [];
            for (const edge of edges) {
              const n = edge && edge.node;
              if (!n || !n.Id) continue;
              out.push(
                mergeKbMeta({
                  kavId: n.Id,
                  articleNumber: n.ArticleNumber?.value || '',
                  title: n.Title?.value || '',
                  summary: n.Summary?.value || '',
                  urlName: n.UrlName?.value || '',
                  knowledgeArticleId: n.KnowledgeArticleId?.value || ''
                })
              );
            }
            if (out.length) {
              kbDebug('graphql hit', desc, whereExpr, out.length);
              return out;
            }
          } catch (err) {
            kbDebug('graphql failed', desc, whereExpr, err && err.message);
          }
        }
      }
      return [];
    }

    async function runKbLookupSearchTerm(term, caseId) {
      const q = String(term || '').trim();
      if (!q) return [];
      const collected = [];
      const seen = new Set();
      const addAll = (arr) => {
        for (const it of arr) {
          if (it && it.kavId && !seen.has(it.kavId)) {
            seen.add(it.kavId);
            collected.push(it);
          }
        }
      };

      if (kbCapturedSearchActionTemplate && kbCapturedSearchActionTemplate.termPaths && kbCapturedSearchActionTemplate.termPaths.length) {
        try {
          const cloned = JSON.parse(JSON.stringify(kbCapturedSearchActionTemplate.params));
          if (replaceKbSearchTermInTemplate(cloned, q, caseId, kbCapturedSearchActionTemplate.termPaths)) {
            const rv = await modAuraCall(
              kbCapturedSearchActionTemplate.descriptor,
              cloned,
              kbCapturedSearchActionTemplate.callingDescriptor
            );
            const got = extractKbRecordsFromAuraSearch(rv);
            kbDebug('template replay', q, got.length);
            addAll(got);
          }
        } catch (err) {
          kbDebug('template replay failed', err && err.message);
        }
      }

      const prefix = 'serviceComponent://ui.search.components.forcesearch.scopedresultsdataprovider.ScopedResultsDataProviderController/ACTION$';
      const scopeMap = kbCapturedScopeMap || {
        id: kbObjectName,
        name: kbObjectName,
        keyPrefix: 'ka1',
        nameField: 'Title'
      };

      // Primary: ScopedResultsDataProviderController/ACTION$getItems using exact server pa schema
      if (!collected.length) {
        const getItemsVariants = [
          {
            scopeMap,
            term: q,
            pageSize: 12,
            currentPage: 1,
            sortBy: null,
            enableRowActions: false,
            context: { searchSource: 'COMPONENT', disableSpellCorrection: false },
            withSpellCorrection: true,
            withSearchContext: [kbObjectName],
            configurationName: 'KnowledgeComponentSearch'
          },
          {
            scopeMap,
            term: q,
            pageSize: 12,
            currentPage: 1,
            sortBy: [],
            enableRowActions: false,
            context: {},
            withSpellCorrection: true,
            withSearchContext: [kbObjectName],
            configurationName: ''
          }
        ];
        for (const payload of getItemsVariants) {
          try {
            const rv = await modAuraCall(`${prefix}getItems`, payload);
            const got = extractKbRecordsFromAuraSearch(rv);
            kbDebug('getItems direct', q, got.length);
            addAll(got);
            if (collected.length) break;
          } catch (err) {
            kbDebug('getItems direct failed', q, err && err.message);
          }
        }
      }

      // Secondary: ScopedResultsDataProviderController/ACTION$getLookupItems using exact server pa schema
      if (!collected.length) {
        const lookupTerms = Array.from(new Set([q, q.endsWith('*') ? q : `${q}*`]));
        for (const t of lookupTerms) {
          try {
            const rv = await modAuraCall(`${prefix}getLookupItems`, {
              scope: kbObjectName,
              term: t,
              pageSize: 12,
              currentPage: 1,
              sortBy: null,
              enableRowActions: false,
              source: '',
              field: '',
              recordId: caseId || '',
              contextId: caseId || '',
              additionalFields: ['ArticleNumber', 'Summary', 'KnowledgeArticleId', 'UrlName'],
              dependentFieldBindings: {},
              additionalContext: {}
            });
            const got = extractKbRecordsFromAuraSearch(rv);
            kbDebug('getLookupItems direct', t, got.length);
            addAll(got);
            if (collected.length) break;
          } catch (err) {
            kbDebug('getLookupItems direct failed', t, err && err.message);
          }
        }
      }

      return collected;
    }

    async function lookupKbArticlesByIdentifier(parsed, caseId) {
      if (!parsed) return [];
      if (kbIdQueryCache.has(parsed.cacheKey)) {
        const cached = kbIdQueryCache.get(parsed.cacheKey);
        if (Array.isArray(cached) && cached.length) return cached;
      }
      if (kbIdInFlight.has(parsed.cacheKey)) return kbIdInFlight.get(parsed.cacheKey);

      const memExact = filterAndRankKbIdCandidates(Array.from(kbMetaById.values()), parsed);
      if (
        memExact.length > 0 &&
        (parsed.kind !== 'articleNumber' || stripKbLeadingZeros(memExact[0].articleNumber) === parsed.stripped)
      ) {
        kbIdQueryCache.set(parsed.cacheKey, memExact);
        return memExact;
      }

      const promise = (async () => {
        try {
          if (parsed.kind === 'ka1') {
            const meta = await hydrateKbArticleMeta(parsed.id);
            const matched = meta && meta.kavId && meta.title ? [meta] : [];
            if (matched.length) kbIdQueryCache.set(parsed.cacheKey, matched);
            return matched;
          }

          if (parsed.kind === 'ka0') {
            const gqlHits = await tryQueryKbViaGraphql('KnowledgeArticleId', parsed.id);
            const matched = filterAndRankKbIdCandidates([...gqlHits, ...Array.from(kbMetaById.values())], parsed);
            if (matched.length) kbIdQueryCache.set(parsed.cacheKey, matched);
            return matched;
          }

          if (parsed.kind === 'urlName') {
            const [gqlHits, soslHits] = await Promise.all([
              tryQueryKbViaGraphql('UrlName', parsed.urlName),
              runKbLookupSearchTerm(parsed.urlName.replace(/[-_]+/g, ' '), caseId)
            ]);
            const combined = [...gqlHits, ...soslHits];
            await hydrateKbArticlesBatch(combined, 8);
            let matched = filterAndRankKbIdCandidates(combined, parsed);
            if (!matched.length && combined.length === 1 && combined[0].title) matched = [combined[0]];
            if (matched.length) kbIdQueryCache.set(parsed.cacheKey, matched);
            return matched;
          }

          if (parsed.kind === 'articleNumber') {
            const padLen = detectOrgArticleNumberPadLength();
            const padded = parsed.stripped.padStart(padLen, '0');
            const terms = new Set();
            const tasks = [tryQueryKbViaGraphql('ArticleNumber', padded)];
            if (parsed.isZeroPrefixed && parsed.digits.length < padLen) {
              tasks.push(tryQueryKbViaGraphql('ArticleNumber', `${parsed.digits}%`, true));
              terms.add(`${parsed.digits}*`);
              terms.add(padded);
            } else {
              terms.add(padded);
              if (parsed.digits !== padded) terms.add(parsed.digits);
            }

            for (const t of terms) tasks.push(runKbLookupSearchTerm(t, caseId));
            const settled = await Promise.all(tasks);
            const combined = [];
            const seen = new Set();
            for (const group of settled) {
              for (const item of group || []) {
                if (item && item.kavId && !seen.has(item.kavId)) {
                  seen.add(item.kavId);
                  combined.push(item);
                }
              }
            }
            if (combined.length) {
              await hydrateKbArticlesBatch(combined, 10);
            }
            const matched = filterAndRankKbIdCandidates([...combined, ...Array.from(kbMetaById.values())], parsed);
            if (matched.length) kbIdQueryCache.set(parsed.cacheKey, matched);
            return matched;
          }

          return [];
        } finally {
          kbIdInFlight.delete(parsed.cacheKey);
        }
      })();

      kbIdInFlight.set(parsed.cacheKey, promise);
      return promise;
    }

    function getKbSuggestionTileIconHtml() {
      try {
        const nativeIconImg = document.querySelector(
          '.forceKnowledgeArticleSearchDesktop .forceEntityIcon img, .slds-icon-standard-knowledge img, li.lookup__item.MRU_SCOPED .forceEntityIcon img'
        );
        if (nativeIconImg && nativeIconImg.getAttribute('src')) {
          const holder = nativeIconImg.closest('.forceEntityIcon, .slds-icon_container');
          const bg = holder ? getComputedStyle(holder).backgroundColor : '';
          const styleAttr = bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)'
            ? ` style="background:${escapeModHtml(bg)};"`
            : '';
          return `<span class="sfe-kb-id-match-icon slds-icon_container slds-icon-standard-knowledge"${styleAttr}><img src="${escapeModHtml(nativeIconImg.getAttribute('src'))}" alt=""></span>`;
        }
      } catch (_) {}
      return `<span class="sfe-kb-id-match-icon slds-icon_container slds-icon-standard-knowledge">${KB_ICONS.knowledge}</span>`;
    }

    function dismissForcedKbAutocomplete(widget) {
      if (!widget) return;
      const acList = widget.querySelector('.uiAutocompleteList');
      if (acList && acList.dataset.sfeForcedVisible === '1') {
        acList.dataset.sfeForcedVisible = '';
        acList.classList.remove('visible');
        acList.classList.add('invisible');
      }
    }

    function syncKbPinnedIdSuggestions(widget, caseId) {
      if (!widget) return;
      const input = widget.querySelector('input.uiInputTextForAutocomplete');
      const acList = widget.querySelector('.uiAutocompleteList');
      if (!input || !acList) return;

      const listContent = acList.querySelector('.listContent') || acList;
      const nativeUl = acList.querySelector('ul.lookup__list:not(.sfe-kb-pinned-list)');
      const parsed = parseKbArticleIdQuery(input.value);
      const matches = parsed ? getResolvedKbIdMatchesSync(parsed) : [];

      // Restore any previously deduped native rows whose article is no longer pinned
      const pinnedIds = new Set(matches.map((m) => m.kavId));
      const pinnedTitles = new Set(matches.map((m) => (m.title || '').trim().toLowerCase()).filter(Boolean));
      if (nativeUl) {
        nativeUl.querySelectorAll('li.lookup__item.MRU_SCOPED').forEach((li) => {
          const nameSpan = li.querySelector('span.mruName');
          const tLower = ((nameSpan && (nameSpan.getAttribute('title') || nameSpan.textContent)) || '').trim().toLowerCase();
          const rowKavId = tLower ? kbTitleToKavId.get(tLower) : '';
          const isDup = (rowKavId && pinnedIds.has(rowKavId)) || (tLower && pinnedTitles.has(tLower));
          if (isDup) {
            li.dataset.sfeKbDeduped = '1';
            li.style.display = 'none';
          } else if (li.dataset.sfeKbDeduped === '1') {
            li.dataset.sfeKbDeduped = '';
            li.style.removeProperty('display');
          }
        });
      }

      let pinnedUl = listContent.querySelector(':scope > ul.sfe-kb-pinned-list');
      if (!parsed || !matches.length) {
        if (pinnedUl) pinnedUl.remove();
        dismissForcedKbAutocomplete(widget);
        return;
      }

      if (!pinnedUl) {
        pinnedUl = document.createElement('ul');
        pinnedUl.className = 'lookup__list sfe-kb-pinned-list';
        pinnedUl.setAttribute('role', 'listbox');
        listContent.insertBefore(pinnedUl, listContent.firstChild);
      } else if (listContent.firstElementChild !== pinnedUl) {
        listContent.insertBefore(pinnedUl, listContent.firstChild);
      }

      const stamp = matches
        .map((m) => `${m.kavId}|${m.articleNumber || ''}|${m.title || ''}|${caseId}|${caseId && isKbAttachedToCase(caseId, m) ? 1 : 0}`)
        .join(';;');

      if (pinnedUl.dataset.sfeStamp !== stamp) {
        pinnedUl.dataset.sfeStamp = stamp;
        pinnedUl.innerHTML = '';
        const iconHtml = getKbSuggestionTileIconHtml();

        for (const item of matches) {
          const li = document.createElement('li');
          li.className = 'lookup__item default uiAutocompleteOption forceSearchInputDesktopOption sfe-kb-id-match-item';
          li.setAttribute('role', 'presentation');
          const attached = Boolean(caseId && isKbAttachedToCase(caseId, item));
          const subText = item.articleNumber ? `#${item.articleNumber}` : item.kavId;

          li.innerHTML = `
            <a role="option" href="javascript:void(0);" tabindex="-1">
              ${iconHtml}
              <div style="min-width:0; flex:1;">
                <div class="slds-grid"><span class="mruName slds-truncate" style="font-size:0.8125rem; line-height:1.3;" title="${escapeModHtml(item.title || item.kavId)}">${escapeModHtml(item.title || item.kavId)}</span></div>
                <div class="secondaryLabel mruDescription slds-truncate" style="font-size:0.75rem; line-height:1.25;">${escapeModHtml(subText)}</div>
              </div>
              ${caseId ? `<span class="sfe-kb-inline-actions" data-sfe-kb-kav-id="${escapeModHtml(item.kavId)}"><button type="button" class="sfe-kb-btn sfe-kb-btn-icon ${attached ? 'sfe-kb-btn-attached' : ''}" data-sfe-ta-act="attach" title="${attached ? 'Article attached' : 'Attach Article'}">${attached ? KB_ICONS.attached : KB_ICONS.attach}</button></span>` : ''}
            </a>
          `;

          bindKbHoverPreviewTarget(li, item.kavId, caseId);

          const anchor = li.querySelector('a[role="option"]');
          anchor.addEventListener('mousedown', (e) => {
            if (!e.target.closest('button')) e.preventDefault();
          });
          anchor.addEventListener('click', (e) => {
            if (e.target.closest('button')) return;
            stopNativeTypeaheadEvent(e);
            closeKbPreviewPopover();
            dismissForcedKbAutocomplete(widget);
            try { input.blur(); } catch (_) {}
            openKbArticleInSubtab(item);
          });

          const attBtn = li.querySelector('[data-sfe-ta-act="attach"]');
          if (attBtn) {
            attBtn.addEventListener('mousedown', stopNativeTypeaheadEvent, true);
            attBtn.addEventListener('click', async (e) => {
              stopNativeTypeaheadEvent(e);
              if (!caseId || isKbAttachedToCase(caseId, item)) return;
              attBtn.disabled = true;
              attBtn.textContent = '…';
              try {
                await attachArticleToCase(caseId, item);
                attBtn.className = 'sfe-kb-btn sfe-kb-btn-icon sfe-kb-btn-attached';
                attBtn.title = 'Article attached';
                attBtn.innerHTML = KB_ICONS.attached;
              } catch (err) {
                attBtn.disabled = false;
                attBtn.innerHTML = KB_ICONS.attach;
                showToast(`Attach failed: ${err.message || err}`);
              }
            }, true);
          }

          pinnedUl.appendChild(li);
        }
      }

      // Ensure dropdown container is visible if input is focused and native typeahead returned 0 items
      if (document.activeElement === input && (acList.classList.contains('invisible') || acList.classList.contains('slds-hide'))) {
        acList.dataset.sfeForcedVisible = '1';
        acList.classList.remove('invisible', 'slds-hide');
        acList.classList.add('visible');
      }
    }

    const kbInputTriggerFns = new WeakMap();

    function bindKbSearchInputForIdPriority(widget) {
      if (!widget) return;
      const input = widget.querySelector('input.uiInputTextForAutocomplete');
      if (!input || kbBoundSearchInputs.has(input)) return;
      kbBoundSearchInputs.add(input);

      const triggerLookup = () => {
        if (!isKnowledgeQuickAttachEnabled()) return;
        const caseId = extractCaseIdFromUrl(location.pathname) || '';
        kbMutatingDom = true;
        try {
          syncKbPinnedIdSuggestions(widget, caseId);
        } finally {
          kbMutatingDom = false;
        }
        const parsed = parseKbArticleIdQuery(input.value);
        if (!parsed) return;
        const cached = kbIdQueryCache.get(parsed.cacheKey);
        if (Array.isArray(cached) && cached.length) return;

        if (kbIdInputDebounceTimer) clearTimeout(kbIdInputDebounceTimer);
        kbIdInputDebounceTimer = setTimeout(async () => {
          kbIdInputDebounceTimer = null;
          const currentParsed = parseKbArticleIdQuery(input.value);
          if (!currentParsed || currentParsed.cacheKey !== parsed.cacheKey) return;
          const liveCaseId = extractCaseIdFromUrl(location.pathname) || '';
          const found = await lookupKbArticlesByIdentifier(currentParsed, liveCaseId);
          if (!widget.isConnected || !found.length) return;
          const afterParsed = parseKbArticleIdQuery(input.value);
          if (!afterParsed || afterParsed.cacheKey !== currentParsed.cacheKey) return;
          kbMutatingDom = true;
          try {
            syncKbPinnedIdSuggestions(widget, extractCaseIdFromUrl(location.pathname) || '');
          } finally {
            kbMutatingDom = false;
          }
        }, 65);
      };

      kbInputTriggerFns.set(input, triggerLookup);
      input.addEventListener('input', triggerLookup);
      input.addEventListener('focus', triggerLookup);
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          dismissForcedKbAutocomplete(widget);
        }
      });
      input.addEventListener('blur', () => {
        setTimeout(() => {
          if (document.activeElement !== input) {
            dismissForcedKbAutocomplete(widget);
          }
        }, 160);
      });

      if (String(input.value || '').trim()) {
        triggerLookup();
      }
    }

    function enhanceNativeKnowledgeRows(widget, caseId) {
      const { cfg } = getKbSettings();
      if (!cfg.enhanceNativeSearch) return;

      bindKbSearchInputForIdPriority(widget);
      syncKbPinnedIdSuggestions(widget, caseId);

      // 1a. Live typeahead suggestions (hover preview + monocolor paperclip attach)
      const list = widget.querySelector('.uiAutocompleteList ul.lookup__list:not(.sfe-kb-pinned-list)');
      if (list) {
        list.querySelectorAll('li.lookup__item.MRU_SCOPED').forEach((li) => {
          const nameSpan = li.querySelector('span.mruName');
          const title = ((nameSpan && (nameSpan.getAttribute('title') || nameSpan.textContent)) || '').trim();
          const kavId = title ? kbTitleToKavId.get(title.toLowerCase()) : '';
          if (!kavId) return;

          const anchor = li.querySelector('a[role="option"]');
          if (!anchor) return;
          bindKbHoverPreviewTarget(li, kavId, caseId);

          if (!caseId) return;
          let cluster = anchor.querySelector('.sfe-kb-inline-actions');
          const attached = isKbAttachedToCase(caseId, kavId);
          if (!cluster) {
            anchor.style.display = 'flex';
            anchor.style.alignItems = 'center';
            cluster = document.createElement('span');
            cluster.className = 'sfe-kb-inline-actions';
            cluster.dataset.sfeKbKavId = kavId;
            cluster.innerHTML = `<button type="button" class="sfe-kb-btn sfe-kb-btn-icon ${attached ? 'sfe-kb-btn-attached' : ''}" data-sfe-ta-act="attach" title="${attached ? 'Article attached' : 'Attach Article'}">${attached ? KB_ICONS.attached : KB_ICONS.attach}</button>`;
            const attBtn = cluster.querySelector('[data-sfe-ta-act="attach"]');
            attBtn.addEventListener('mousedown', stopNativeTypeaheadEvent, true);
            attBtn.addEventListener('click', async (e) => {
              stopNativeTypeaheadEvent(e);
              if (!caseId || isKbAttachedToCase(caseId, kavId)) return;
              attBtn.disabled = true;
              attBtn.textContent = '…';
              try {
                await attachArticleToCase(caseId, { kavId, title });
                attBtn.className = 'sfe-kb-btn sfe-kb-btn-icon sfe-kb-btn-attached';
                attBtn.title = 'Article attached';
                attBtn.innerHTML = KB_ICONS.attached;
              } catch (err) {
                attBtn.disabled = false;
                attBtn.innerHTML = KB_ICONS.attach;
                showToast(`Attach failed: ${err.message || err}`);
              }
            }, true);
            anchor.appendChild(cluster);
          } else {
            const attBtn = cluster.querySelector('[data-sfe-ta-act="attach"]');
            if (attBtn && attached) {
              attBtn.className = 'sfe-kb-btn sfe-kb-btn-icon sfe-kb-btn-attached';
              attBtn.title = 'Article attached';
              attBtn.innerHTML = KB_ICONS.attached;
            }
          }
        });
      }

      // 1b. Finished search result rows: permanent instant paperclip Attach button paired cleanly with native dropdown
      widget.querySelectorAll('.kbResultStencilItemContainer').forEach((row) => {
        const lookup = row.querySelector('force-lookup[data-recordid], a[href*="/ka"]');
        const kavId =
          (lookup && lookup.getAttribute('data-recordid')) ||
          (lookup && (lookup.getAttribute('href') || '').match(/\/(ka[01][a-zA-Z0-9]{12,15})(?:\/|$|\?)/)?.[1]) ||
          '';
        if (!kavId) return;
        const titleEl = row.querySelector('h3.titleHeading a, .itemTitle');
        const title = (titleEl && titleEl.textContent || '').trim();
        if (title) mergeKbMeta({ kavId, title });
        if (!caseId) return;
        if (row.querySelector('button[title="Article attached"]')) {
          markKbAttachedToCase(caseId, kavId);
        }

        const attached = isKbAttachedToCase(caseId, kavId);
        const dropDownLi = row.querySelector('.kbStencilRowAction .oneActionsDropDown');
        const targetH = (dropDownLi && dropDownLi.offsetHeight > 16 ? dropDownLi.offsetHeight : 24);
        const actionSlot = row.querySelector('.kbStencilRowAction .slds-grid') || row.querySelector('.kbStencilRowAction') || row;
        let btn = row.querySelector('.sfe-kb-row-attach');
        let caretBtn = row.querySelector('.sfe-kb-row-caret-placeholder');

        if (!btn) {
          btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `sfe-kb-btn sfe-kb-btn-icon sfe-kb-row-attach ${attached ? 'sfe-kb-btn-attached' : ''}`;
          btn.dataset.sfeKbKavId = kavId;
          btn.title = attached ? 'Article attached' : 'Attach Article';
          btn.innerHTML = attached ? KB_ICONS.attached : KB_ICONS.attach;
          btn.style.height = `${targetH}px`;
          btn.style.width = `${targetH}px`;
          btn.style.minWidth = `${targetH}px`;
          btn.addEventListener('click', async (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!caseId || isKbAttachedToCase(caseId, kavId)) return;
            btn.disabled = true;
            btn.textContent = '…';
            try {
              await attachArticleToCase(caseId, { kavId, title });
              btn.classList.add('sfe-kb-btn-attached');
              btn.title = 'Article attached';
              btn.innerHTML = KB_ICONS.attached;
            } catch (err) {
              btn.disabled = false;
              btn.innerHTML = KB_ICONS.attach;
              showToast(`Attach failed: ${err.message || err}`);
            }
          });
          actionSlot.prepend(btn);
        } else {
          if (btn.style.height !== `${targetH}px`) {
            btn.style.height = `${targetH}px`;
            btn.style.width = `${targetH}px`;
            btn.style.minWidth = `${targetH}px`;
          }
          if (attached && !btn.classList.contains('sfe-kb-btn-attached')) {
            btn.classList.add('sfe-kb-btn-attached');
            btn.title = 'Article attached';
            btn.innerHTML = KB_ICONS.attached;
          }
        }

        if (!dropDownLi && !caretBtn) {
          caretBtn = document.createElement('button');
          caretBtn.type = 'button';
          caretBtn.className = 'sfe-kb-btn sfe-kb-btn-icon sfe-kb-row-caret-placeholder';
          caretBtn.title = 'Show more actions';
          caretBtn.innerHTML = KB_ICONS.caret;
          caretBtn.style.height = `${targetH}px`;
          caretBtn.style.width = `${targetH}px`;
          caretBtn.style.minWidth = `${targetH}px`;
          caretBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const existingMenu = document.querySelector('.sfe-kb-deferred-menu');
            if (existingMenu) {
              existingMenu.remove();
              if (caretBtn.dataset.sfeWaiting === '1') {
                caretBtn.dataset.sfeWaiting = '';
                return;
              }
            }
            const nativeNow = row.querySelector('.kbStencilRowAction .oneActionsDropDown a[role="button"], .kbStencilRowAction .oneActionsDropDown button');
            if (nativeNow) {
              caretBtn.remove();
              nativeNow.click();
              return;
            }

            caretBtn.dataset.sfeWaiting = '1';
            const menu = document.createElement('div');
            menu.className = 'sfe-kb-deferred-menu';
            menu.setAttribute('role', 'menu');
            menu.innerHTML = '<div class="sfe-kb-deferred-menu-item" role="menuitem" aria-disabled="true">Loading…</div>';
            document.body.appendChild(menu);

            const rect = caretBtn.getBoundingClientRect();
            const menuW = menu.offsetWidth || 140;
            const left = Math.max(8, Math.min(window.innerWidth - menuW - 8, rect.right - menuW));
            const top = Math.min(window.innerHeight - 48, rect.bottom + 2);
            menu.style.left = `${Math.round(left)}px`;
            menu.style.top = `${Math.round(top)}px`;

            const started = Date.now();
            const poll = () => {
              if (!menu.isConnected) {
                caretBtn.dataset.sfeWaiting = '';
                return;
              }
              const nativeTrigger = row.querySelector('.kbStencilRowAction .oneActionsDropDown a[role="button"], .kbStencilRowAction .oneActionsDropDown button');
              if (nativeTrigger) {
                menu.remove();
                caretBtn.remove();
                nativeTrigger.click();
                return;
              }
              if (Date.now() - started > 5000 || !row.isConnected) {
                const item = menu.querySelector('.sfe-kb-deferred-menu-item');
                if (item) item.textContent = 'No actions available';
                caretBtn.dataset.sfeWaiting = '';
                return;
              }
              setTimeout(poll, 80);
            };
            poll();
          });
          btn.insertAdjacentElement('afterend', caretBtn);
        } else if (dropDownLi && caretBtn) {
          caretBtn.remove();
        }
      });
    }

    function observeNativeKnowledgeWidget(widget) {
      if (!widget || kbObservedNativeWidgets.has(widget) || typeof MutationObserver !== 'function') return;
      if (!kbNativeWidgetObserver) {
        kbNativeWidgetObserver = new MutationObserver(() => {
          if (kbMutatingDom || !isKnowledgeQuickAttachEnabled() || kbRafScheduled) return;
          kbRafScheduled = true;
          requestAnimationFrame(() => {
            kbRafScheduled = false;
            if (!isKnowledgeQuickAttachEnabled()) return;
            const activeCaseId = extractCaseIdFromUrl(location.pathname) || '';
            kbMutatingDom = true;
            try {
              document.querySelectorAll('.forceKnowledgeArticleSearchDesktop').forEach((w) => {
                enhanceNativeKnowledgeRows(w, activeCaseId);
              });
            } finally {
              kbMutatingDom = false;
            }
          });
        });
      }
      try {
        kbObservedNativeWidgets.add(widget);
        kbNativeWidgetObserver.observe(widget, { childList: true, subtree: true });
      } catch (_) {}
    }

    // Surface 2: "Attach to Case" Button on Open Knowledge__kav Pages/Subtabs
    function closeKbCasePicker() {
      document.querySelectorAll('.sfe-kb-case-picker, .sfe-kb-deferred-menu').forEach((el) => el.remove());
    }

    function openKbCasePicker(anchorEl, openCases, kavId, onAttached) {
      closeKbCasePicker();
      const picker = document.createElement('div');
      picker.className = 'sfe-kb-case-picker';
      const header = document.createElement('div');
      header.style.cssText = 'padding:5px 12px; font-size:0.7rem; font-weight:700; color:var(--lwc-colorTextWeak, #706e6b); border-bottom:1px solid var(--lwc-colorBorder, #dddbda);';
      header.textContent = 'Attach to open Case';
      picker.appendChild(header);

      for (const c of openCases) {
        const btn = document.createElement('button');
        const att = isKbAttachedToCase(c.caseId, kavId);
        const rawLbl = String(c.label || c.caseId).trim();
        const displayLbl = /^case\b/i.test(rawLbl) ? rawLbl : `Case ${rawLbl}`;
        btn.style.cssText = `display:flex; align-items:center; gap:6px;${att ? ' color:#2e844a;' : ''}`;
        btn.innerHTML = `${att ? KB_ICONS.attached : KB_ICONS.attach}<span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeModHtml(displayLbl)}</span>`;
        btn.addEventListener('click', async (e) => {
          e.preventDefault();
          e.stopPropagation();
          closeKbCasePicker();
          try {
            await attachArticleToCase(c.caseId, kavId);
            if (typeof onAttached === 'function') onAttached(c.caseId);
          } catch (err) {
            showToast(`Attach failed: ${err.message || err}`);
          }
        });
        picker.appendChild(btn);
      }

      document.body.appendChild(picker);
      const rect = anchorEl.getBoundingClientRect();
      const tabLi = getTabListItem(anchorEl);
      const tabRect = tabLi ? tabLi.getBoundingClientRect() : null;
      const pickerW = picker.offsetWidth || 240;
      const pickerH = picker.offsetHeight || 160;
      const desiredLeft = rect.right - pickerW;
      const desiredTop = tabRect ? tabRect.bottom : rect.bottom + 4;
      picker.style.left = `${Math.round(Math.max(8, Math.min(window.innerWidth - pickerW - 8, desiredLeft)))}px`;
      picker.style.top = `${Math.round(Math.max(8, Math.min(window.innerHeight - pickerH - 8, desiredTop)))}px`;
    }

    async function enhanceOpenKnowledgeArticleHeader() {
      const { enabled, cfg } = getKbSettings();
      if (!enabled || !cfg.articlePageButton) {
        forEachModRoot((root) => {
          root.querySelectorAll?.('.sfe-kb-article-header-action').forEach((el) => el.remove());
        });
        return;
      }

      const kavId = extractKavIdFromUrl(location.pathname);
      if (!kavId) return;
      detectKbObjectNameFromUrl(location.pathname);

      const { primaryCase, openCases } = await resolveCaseTargetsForKnowledge();
      if (primaryCase) refreshAttachedArticlesForCase(primaryCase.caseId);

      forEachModRoot((root) => {
        if (!root.querySelectorAll) return;
        const hosts = root.querySelectorAll('records-highlights2');
        for (const host of hosts) {
          const rect = host.getBoundingClientRect();
          if (!rect || rect.width <= 0 || rect.height <= 0 || rect.top < 0 || rect.top > 280) continue;
          const sr = host.shadowRoot || host._sfShadowRoot || (host.querySelector('.highlights.slds-page-header') ? host : null);
          if (!sr) continue;
          const actionsUl = sr.querySelector('.actionsContainer ul.slds-button-group-list') || sr.querySelector('ul.slds-button-group-list');
          if (!actionsUl) continue;

          const targetCase = primaryCase || (openCases.length === 1 ? openCases[0] : null);
          const attached = targetCase && isKbAttachedToCase(targetCase.caseId, kavId);
          const caseShort = targetCase && targetCase.label ? targetCase.label.slice(0, 18) : '';

          let li = actionsUl.querySelector('.sfe-kb-article-header-action');
          if (!li) {
            li = document.createElement('li');
            li.className = 'visible sfe-kb-article-header-action';
            li.setAttribute('role', 'presentation');
            li.style.cssText = 'display:inline-flex; align-items:center;';
            actionsUl.appendChild(li);
          }

          const stamp = `${kavId}|${targetCase ? targetCase.caseId : ''}|${openCases.length}|${attached ? 1 : 0}`;
          if (li.dataset.sfeStamp === stamp) continue;
          li.dataset.sfeStamp = stamp;

          const attachLabel = targetCase
            ? (attached ? `Attached${caseShort ? ` (${caseShort})` : ''}` : `Attach to Case${caseShort ? ` ${caseShort}` : ''}`)
            : 'Attach to Case';
          const attachIcon = attached ? KB_ICONS.attached : KB_ICONS.attach;

          li.innerHTML = `
            <button type="button" class="slds-button ${attached ? 'slds-button_success' : 'slds-button_neutral'}" data-sfe-art-act="attach" style="display:inline-flex; align-items:center; gap:5px;" ${!targetCase && !openCases.length ? 'disabled title="Open a Case tab to attach"' : ''}>${attachIcon}<span>${escapeModHtml(attachLabel)}</span>${!targetCase && openCases.length > 1 ? KB_ICONS.caret : ''}</button>
            ${targetCase && openCases.length > 1 ? `<button type="button" class="slds-button slds-button_neutral" data-sfe-art-act="pick" title="Choose another open Case" style="display:inline-flex; align-items:center; padding:0 6px; margin-left:-1px;">${KB_ICONS.caret}</button>` : ''}
          `;

          const attachBtn = li.querySelector('[data-sfe-art-act="attach"]');
          const pickBtn = li.querySelector('[data-sfe-art-act="pick"]');

          if (attachBtn) {
            attachBtn.addEventListener('click', async (e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!targetCase && openCases.length > 1) {
                openKbCasePicker(attachBtn, openCases, kavId, () => enhanceOpenKnowledgeArticleHeader());
                return;
              }
              if (!targetCase || isKbAttachedToCase(targetCase.caseId, kavId)) return;
              attachBtn.disabled = true;
              attachBtn.textContent = 'Attaching…';
              try {
                await attachArticleToCase(targetCase.caseId, kavId);
                li.dataset.sfeStamp = '';
                enhanceOpenKnowledgeArticleHeader();
              } catch (err) {
                attachBtn.disabled = false;
                attachBtn.innerHTML = `${attachIcon}<span>${escapeModHtml(attachLabel)}</span>`;
                showToast(`Attach failed: ${err.message || err}`);
              }
            });
          }
          if (pickBtn) {
            pickBtn.addEventListener('click', (e) => {
              e.preventDefault();
              e.stopPropagation();
              openKbCasePicker(pickBtn, openCases, kavId, () => enhanceOpenKnowledgeArticleHeader());
            });
          }
        }
      });
    }

    // =========================================================================
    // Surface 3: Workspace-Aware Inline Attach Icon on Open Knowledge Tabs
    // Places a bare monocolor paperclip icon ([ 📎 ]) directly on open Knowledge
    // Console tabs beside ▾ and ×. 1-click attaches to the Case in the same
    // workspace (or sole open Case); pops a compact Case picker only when
    // cross-workspace target Case is ambiguous (or Alt-clicked / right-clicked).
    // =========================================================================
    function findConsoleTabDropdownButton(li) {
      if (!li) return null;
      const direct = li.querySelector(
        'button[title^="Actions for"]:not(.sfe-kb-tab-attach-btn), ' +
        'button[aria-haspopup="true"]:not([title^="Close"]):not(.sfe-kb-tab-attach-btn), ' +
        'button[aria-haspopup="menu"]:not([title^="Close"]):not(.sfe-kb-tab-attach-btn), ' +
        '.tabActions button:not([title^="Close"]):not(.closeButton):not(.sfe-kb-tab-attach-btn), ' +
        '.slds-dropdown-trigger button:not([title^="Close"]):not(.sfe-kb-tab-attach-btn)'
      );
      if (direct) return direct;
      const lbm = li.querySelector('lightning-button-menu');
      const sr = lbm && (lbm.shadowRoot || lbm._sfShadowRoot);
      if (sr) {
        const srBtn = sr.querySelector('button[aria-haspopup], button');
        if (srBtn) return srBtn;
      }
      return null;
    }

    let kbTabBarObserver = null;
    let kbObservedNavEl = null;
    let kbTabBarRefreshTimer = null;
    let kbMutatingTabBarDom = false;
    let kbTabEnhanceInFlight = false;

    function formatConsoleCaseLabel(rawTitle, fallbackId) {
      const cleaned = String(rawTitle || '')
        .replace(/\s*\|\s*Case\s*\|\s*Salesforce\s*$/i, '')
        .replace(/\s*\|\s*Salesforce\s*$/i, '')
        .replace(/^Close\s+/i, '')
        .trim();
      return cleaned || fallbackId;
    }

    async function buildKbConsoleWorkspaceSnapshot() {
      const kbByTabId = new Map();
      const allCasesMap = new Map();
      const focusedCaseIds = new Set();
      let activeWorkspaceCases = [];
      let activeScreenCase = null;

      const registerCase = (cid, title, isFocusedWs) => {
        if (!cid || !/^500/i.test(cid)) return null;
        const label = formatConsoleCaseLabel(title, cid);
        if (!allCasesMap.has(cid)) {
          allCasesMap.set(cid, { caseId: cid, label });
        } else if (label && label !== cid && allCasesMap.get(cid).label === cid) {
          allCasesMap.get(cid).label = label;
        }
        if (isFocusedWs) focusedCaseIds.add(cid);
        return allCasesMap.get(cid);
      };

      if (isConsoleAppActive()) {
        try {
          const ws = await getWorkspaceAPI();
          if (ws && ws.getAllTabInfo) {
            const allTabs = await ws.getAllTabInfo().catch(() => []);
            if (Array.isArray(allTabs)) {
              for (const wsTab of allTabs) {
                if (!wsTab) continue;
                const subtabs = Array.isArray(wsTab.subtabs) ? wsTab.subtabs : [];
                const wsFocused = Boolean(wsTab.focused || subtabs.some((st) => st && st.focused));
                const wsCasesMap = new Map();

                const collectCase = (t, isActiveLeaf) => {
                  if (!t) return;
                  const cid = (t.recordId && /^500/i.test(t.recordId) ? t.recordId : null) || extractCaseIdFromUrl(t.url);
                  if (cid) {
                    const cObj = registerCase(cid, t.title || t.customTitle || '', wsFocused);
                    if (cObj && !wsCasesMap.has(cid)) wsCasesMap.set(cid, cObj);
                    if (cObj && isActiveLeaf) activeScreenCase = cObj;
                  }
                };
                const focusedSub = subtabs.find((st) => st && st.focused) || null;
                collectCase(wsTab, Boolean(wsFocused && !focusedSub));
                subtabs.forEach((st) => collectCase(st, st === focusedSub));

                const wsCases = Array.from(wsCasesMap.values());
                if (wsFocused) activeWorkspaceCases = wsCases;

                const collectKb = (t) => {
                  if (!t || !t.tabId) return;
                  const kid = (t.recordId && /^ka[01]/i.test(t.recordId) ? t.recordId : null) || extractKavIdFromUrl(t.url);
                  if (kid) {
                    kbByTabId.set(t.tabId, {
                      tabId: t.tabId,
                      kavId: kid,
                      workspaceCases: wsCases
                    });
                  }
                };
                collectKb(wsTab);
                subtabs.forEach(collectKb);
              }
            }
          }
        } catch (_) {}
      }

      // DOM fallback for any Case tabs not yet reflected in Workspace API
      const urlCaseId = extractCaseIdFromUrl(location.pathname);
      if (urlCaseId) {
        const cObj = registerCase(urlCaseId, document.title || '', true);
        if (cObj) {
          activeScreenCase = cObj;
          if (!activeWorkspaceCases.some((c) => c.caseId === urlCaseId)) {
            activeWorkspaceCases = [cObj, ...activeWorkspaceCases];
          }
        }
      }
      try {
        document.querySelectorAll('.navexConsoleTabContainer li.tabItem, .oneConsoleTabContainer li.tabItem, li.slds-sub-tabs__item').forEach((li) => {
          const a = li.querySelector('a.tabHeader, a[data-tabid], a[href]');
          const href = (a && a.getAttribute('href')) || '';
          const cid = extractCaseIdFromUrl(href);
          if (!cid) return;
          const isActive = li.classList.contains('slds-is-active') || li.classList.contains('active');
          const title = (a && (a.getAttribute('title') || a.textContent)) || '';
          const cObj = registerCase(cid, title, isActive);
          if (cObj && isSubtabElement(li) && !activeWorkspaceCases.some((c) => c.caseId === cid)) {
            activeWorkspaceCases.push(cObj);
          }
        });
      } catch (_) {}

      const allOpenCases = [
        ...(activeScreenCase ? [activeScreenCase] : []),
        ...Array.from(allCasesMap.values()).filter(
          (c) => (!activeScreenCase || c.caseId !== activeScreenCase.caseId) && focusedCaseIds.has(c.caseId)
        ),
        ...Array.from(allCasesMap.values()).filter(
          (c) => (!activeScreenCase || c.caseId !== activeScreenCase.caseId) && !focusedCaseIds.has(c.caseId)
        )
      ];

      return { kbByTabId, allOpenCases, activeWorkspaceCases, activeScreenCase };
    }

    function resolveDirectCaseForKbTab(workspaceCases, allOpenCases, activeScreenCase) {
      if (workspaceCases.length === 1) return workspaceCases[0];
      if (
        activeScreenCase &&
        (workspaceCases.length === 0 || workspaceCases.some((c) => c.caseId === activeScreenCase.caseId))
      ) {
        return activeScreenCase;
      }
      if (workspaceCases.length === 0 && allOpenCases.length === 1) return allOpenCases[0];
      return null;
    }

    function findTabIconActionAnchor(li) {
      const ddBtn = findConsoleTabDropdownButton(li);
      if (ddBtn) {
        let node = ddBtn;
        while (node && node.parentElement && node.parentElement !== li) {
          if (
            node.classList &&
            (node.classList.contains('slds-context-bar__icon-action') || node.classList.contains('tabActions'))
          ) {
            return node;
          }
          node = node.parentElement;
        }
        return node;
      }
      const closeBtn = li.querySelector('button[title^="Close"]');
      if (closeBtn) {
        let node = closeBtn;
        while (node && node.parentElement && node.parentElement !== li) {
          if (
            node.classList &&
            (node.classList.contains('slds-context-bar__icon-action') || node.classList.contains('close'))
          ) {
            return node;
          }
          node = node.parentElement;
        }
        return node;
      }
      return null;
    }

    async function enhanceKnowledgeConsoleTabs() {
      if (!isTopWindow || !isConsoleAppActive() || kbTabEnhanceInFlight) return;
      const { enabled } = getKbSettings();
      if (!enabled) return;

      kbTabEnhanceInFlight = true;
      try {
        const { kbByTabId, allOpenCases, activeWorkspaceCases, activeScreenCase } =
          await buildKbConsoleWorkspaceSnapshot();
        if (!isKnowledgeQuickAttachEnabled()) return;

        // Prime attached-articles cache for open Cases (internally throttled per Case)
        for (const c of allOpenCases.slice(0, 4)) {
          refreshAttachedArticlesForCase(c.caseId);
        }

        const tabItems = document.querySelectorAll(
          '.navexConsoleTabContainer li.tabItem, .oneConsoleTabContainer li.tabItem, li.slds-sub-tabs__item'
        );

        kbMutatingTabBarDom = true;
        try {
          for (const li of tabItems) {
            const tabId = getTabIdFromElement(li);
            let kbEntry = tabId ? kbByTabId.get(tabId) : null;
            if (!kbEntry) {
              const a = li.querySelector('a.tabHeader, a[data-tabid], a[href]');
              const kid = extractKavIdFromUrl((a && a.getAttribute('href')) || '');
              if (kid) {
                kbEntry = {
                  tabId: tabId || '',
                  kavId: kid,
                  workspaceCases: isSubtabElement(li) ? activeWorkspaceCases : []
                };
              }
            }

            const existingWrap = li.querySelector(':scope > .sfe-kb-tab-action') || li.querySelector('.sfe-kb-tab-action');
            if (!kbEntry || !allOpenCases.length) {
              if (existingWrap) existingWrap.remove();
              continue;
            }

            const { kavId, workspaceCases } = kbEntry;
            if (kavId && /^ka1/i.test(kavId) && (!kbMetaById.get(kavId) || !kbMetaById.get(kavId).knowledgeArticleId)) {
              hydrateKbArticleMeta(kavId).then(() => scheduleKbTabBarRefresh(40)).catch(() => {});
            }
            const directCase = resolveDirectCaseForKbTab(
              workspaceCases,
              allOpenCases,
              activeScreenCase
            );

            const orderedCases = workspaceCases.length
              ? [...workspaceCases, ...allOpenCases.filter((c) => !workspaceCases.some((wc) => wc.caseId === c.caseId))]
              : allOpenCases;

            const attached = directCase
              ? isKbAttachedToCase(directCase.caseId, kavId)
              : false;

            const anchor = findTabIconActionAnchor(li);
            if (!anchor || !anchor.parentElement) continue;

            let wrap = existingWrap;
            if (!wrap) {
              wrap = document.createElement('div');
              wrap.className = 'slds-context-bar__icon-action slds-p-left_none sfe-kb-tab-action';
              anchor.parentElement.insertBefore(wrap, anchor);
            } else if (wrap.nextElementSibling !== anchor) {
              anchor.parentElement.insertBefore(wrap, anchor);
            }

            const otherCasesExist = allOpenCases.length > 1;
            const tooltip = directCase
              ? (attached
                  ? `Attached to Case ${directCase.label}${otherCasesExist ? ' (click to attach to another Case)' : ''}`
                  : `Attach to Case ${directCase.label}${otherCasesExist ? ' (Alt-click or right-click to choose Case)' : ''}`)
              : 'Attach Knowledge article to an open Case…';

            const stamp = `${kavId}|${directCase ? directCase.caseId : 'PICK'}|${allOpenCases.length}|${attached ? 1 : 0}|${tooltip}`;
            if (wrap.dataset.sfeStamp === stamp) continue;
            wrap.dataset.sfeStamp = stamp;

            wrap.innerHTML = `
              <button type="button" draggable="false" class="slds-button slds-button_icon slds-button_icon-x-small slds-button_icon-container sfe-kb-tab-attach-btn ${attached ? 'is-attached' : ''}" title="${escapeModHtml(tooltip)}" aria-label="${escapeModHtml(tooltip)}">
                ${attached ? KB_ICONS.attached : KB_ICONS.attach}
              </button>
            `;

            const btn = wrap.querySelector('button.sfe-kb-tab-attach-btn');
            if (!btn) continue;

            const stopTabActivate = (ev) => {
              ev.stopPropagation();
            };
            btn.addEventListener('mousedown', stopTabActivate);
            btn.addEventListener('pointerdown', stopTabActivate);

            const openPickerForTab = async () => {
              const snap = await buildKbConsoleWorkspaceSnapshot();
              const freshEntry = (tabId && snap.kbByTabId.get(tabId)) || kbEntry;
              const freshWsCases = (freshEntry && freshEntry.workspaceCases) || [];
              const freshOrdered = freshWsCases.length
                ? [...freshWsCases, ...snap.allOpenCases.filter((c) => !freshWsCases.some((wc) => wc.caseId === c.caseId))]
                : snap.allOpenCases;
              if (!freshOrdered.length) {
                showToast('No open Case tabs found');
                return;
              }
              openKbCasePicker(btn, freshOrdered, kavId, () => {
                wrap.dataset.sfeStamp = '';
                scheduleKbTabBarRefresh(30);
              });
            };

            btn.addEventListener('contextmenu', (ev) => {
              ev.preventDefault();
              ev.stopPropagation();
              openPickerForTab();
            });

            btn.addEventListener('click', async (ev) => {
              ev.preventDefault();
              ev.stopPropagation();

              if (ev.altKey && allOpenCases.length > 1) {
                await openPickerForTab();
                return;
              }

              // Re-check live currently viewed Case at click time in case the user just switched tabs
              const liveUrlCaseId = extractCaseIdFromUrl(location.pathname);
              let targetCase = directCase;
              if (
                liveUrlCaseId &&
                (workspaceCases.length !== 1 || workspaceCases[0].caseId === liveUrlCaseId)
              ) {
                targetCase =
                  allOpenCases.find((c) => c.caseId === liveUrlCaseId) || {
                    caseId: liveUrlCaseId,
                    label: formatConsoleCaseLabel(document.title || '', liveUrlCaseId)
                  };
              }

              if (!targetCase) {
                await openPickerForTab();
                return;
              }

              if (isKbAttachedToCase(targetCase.caseId, kavId)) {
                if (allOpenCases.length > 1) {
                  await openPickerForTab();
                } else {
                  showToast(`Already attached to Case ${targetCase.label}`);
                }
                return;
              }

              btn.disabled = true;
              try {
                await attachArticleToCase(targetCase.caseId, kavId);
                wrap.dataset.sfeStamp = '';
                scheduleKbTabBarRefresh(30);
              } catch (err) {
                btn.disabled = false;
                showToast(`Attach failed: ${err.message || err}`);
              }
            });
          }
        } finally {
          kbMutatingTabBarDom = false;
        }
      } finally {
        kbTabEnhanceInFlight = false;
      }
    }

    function scheduleKbTabBarRefresh(delayMs = 100) {
      if (kbTabBarRefreshTimer) return;
      kbTabBarRefreshTimer = setTimeout(() => {
        kbTabBarRefreshTimer = null;
        enhanceKnowledgeConsoleTabs();
      }, delayMs);
    }

    function ensureKbTabBarObserver() {
      if (!isTopWindow || !isConsoleAppActive()) return;
      const nav = document.querySelector('.oneConsoleNav') || document.querySelector('.navexConsoleTabContainer');
      if (!nav || nav === kbObservedNavEl) return;
      if (kbTabBarObserver) {
        try { kbTabBarObserver.disconnect(); } catch (_) {}
      }
      kbObservedNavEl = nav;
      kbTabBarObserver = new MutationObserver(() => {
        if (kbMutatingTabBarDom || !isKnowledgeQuickAttachEnabled()) return;
        scheduleKbTabBarRefresh(110);
      });
      kbTabBarObserver.observe(nav, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', 'aria-selected']
      });
    }

    function teardownKnowledgeQuickAttachUI() {
      closeKbPreviewPopover();
      closeKbCasePicker();
      if (kbNativeWidgetObserver) {
        try { kbNativeWidgetObserver.disconnect(); } catch (_) {}
      }
      if (kbTabBarObserver) {
        try { kbTabBarObserver.disconnect(); } catch (_) {}
        kbTabBarObserver = null;
        kbObservedNavEl = null;
      }
      const st = document.getElementById('sfe-kb-styles');
      if (st) st.remove();
      document.querySelectorAll('.sfe-kb-pinned-list, .sfe-kb-tab-action, .sfe-kb-row-attach, .sfe-kb-row-caret-placeholder, .sfe-kb-preload-attach, .sfe-kb-inline-actions[data-sfe-kb-kav-id]').forEach((el) => el.remove());
      document.querySelectorAll('li[data-sfe-kb-deduped="1"]').forEach((li) => {
        li.dataset.sfeKbDeduped = '';
        li.style.removeProperty('display');
      });
      document.querySelectorAll('.uiAutocompleteList[data-sfe-forced-visible="1"]').forEach((ac) => {
        ac.dataset.sfeForcedVisible = '';
        ac.classList.remove('visible');
        ac.classList.add('invisible');
      });
      forEachModRoot((root) => {
        root.querySelectorAll?.('.sfe-kb-article-header-action').forEach((el) => el.remove());
      }, { includeInactiveTabs: true });
    }

    function refreshKnowledgeQuickAttach() {
      if (!isTopWindow || !document.body || document.hidden) return;
      const { enabled, cfg } = getKbSettings();
      if (!enabled) {
        teardownKnowledgeQuickAttachUI();
        return;
      }
      ensureKbStyles();

      if (isConsoleAppActive()) {
        ensureKbTabBarObserver();
        enhanceKnowledgeConsoleTabs();
      }

      const activeCaseId = extractCaseIdFromUrl(location.pathname) || '';
      if (activeCaseId) {
        refreshAttachedArticlesForCase(activeCaseId);
      }
      document.querySelectorAll('.forceKnowledgeArticleSearchDesktop').forEach((w) => {
        const rect = w.getBoundingClientRect();
        if (!rect || rect.width <= 0 || rect.height <= 0) return;
        observeNativeKnowledgeWidget(w);
        enhanceNativeKnowledgeRows(w, activeCaseId);
      });

      if (cfg.articlePageButton && extractKavIdFromUrl(location.pathname)) {
        enhanceOpenKnowledgeArticleHeader();
      }
    }

    function scheduleKbUiRefresh(delayMs = 80) {
      if (kbRefreshTimer) return;
      kbRefreshTimer = setTimeout(() => {
        kbRefreshTimer = null;
        refreshKnowledgeQuickAttach();
      }, delayMs);
    }

    function applyKnowledgeQuickAttachSettings(s) {
      if (!isTopWindow) return;
      const enabled = !s || !s.modules || s.modules.knowledgeQuickAttach !== false;
      if (!enabled) {
        teardownKnowledgeQuickAttachUI();
      } else {
        scheduleKbUiRefresh(50);
      }
    }

    if (isTopWindow) {
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          closeKbPreviewPopover();
          closeKbCasePicker();
        }
      }, true);

      document.addEventListener('mousedown', (e) => {
        if (kbPreviewPopoverEl && !kbPreviewPopoverEl.contains(e.target)) {
          closeKbPreviewPopover();
        }
        if (!e.target.closest?.('.sfe-kb-case-picker, .sfe-kb-tab-attach-btn, .sfe-kb-deferred-menu, .sfe-kb-row-caret-placeholder, [data-sfe-art-act="pick"], [data-sfe-art-act="attach"]')) {
          closeKbCasePicker();
        }
      });

      document.addEventListener('focusin', (e) => {
        const target = e.target;
        if (!target || !target.matches || !target.matches('input.uiInputTextForAutocomplete')) return;
        const { enabled, cfg } = getKbSettings();
        if (!enabled || !cfg.enhanceNativeSearch) return;
        const widget = target.closest('.forceKnowledgeArticleSearchDesktop');
        if (widget) {
          observeNativeKnowledgeWidget(widget);
          bindKbSearchInputForIdPriority(widget);
          scheduleKbUiRefresh(60);
        }
      }, true);

      document.addEventListener('input', (e) => {
        const target = e.target;
        if (!target || !target.matches || !target.matches('input.uiInputTextForAutocomplete')) return;
        const { enabled, cfg } = getKbSettings();
        if (!enabled || !cfg.enhanceNativeSearch) return;
        const widget = target.closest('.forceKnowledgeArticleSearchDesktop');
        if (!widget) return;
        observeNativeKnowledgeWidget(widget);
        if (!kbBoundSearchInputs.has(target)) {
          bindKbSearchInputForIdPriority(widget);
        } else {
          const fn = kbInputTriggerFns.get(target);
          if (fn) fn();
        }
      }, true);

      window.addEventListener('popstate', () => scheduleKbUiRefresh(200));
      setInterval(refreshKnowledgeQuickAttach, 2500);
      setTimeout(refreshKnowledgeQuickAttach, 700);
    }

    // =========================================================================
    // BUILT-IN PLUGIN: RICH TEXT CODE BLOCKS
    // 1. Network round-trip bridge (<pre class="ql-syntax"> <-> multi-line <code>)
    //    so Quill's native multi-line code blocks save cleanly into Rich Text Area
    //    fields and Chatter FeedItem.RawBody triggers, and re-hydrate losslessly.
    // 2. SLDS-native joined 2-button "Inline Code" + "Code Block" toolbar group
    //    inside lightning-input-rich-text and Aura rich-text editors.
    // =========================================================================
    const RTE_PRE_TO_CODE_RE =
      /<p(?:\s[^>]*)?>\s*<pre\b[^>]*>([\s\S]*?)<\/pre>\s*<\/p>|<pre\b[^>]*>([\s\S]*?)<\/pre>/gi;
    const RTE_INLINE_CODE_OUTSIDE_PRE_RE =
      /<pre\b[^>]*>[\s\S]*?<\/pre>|<code(?:\s[^>]*)?>([\s\S]*?)<\/code>/gi;
    const RTE_PROTECTED_OR_BACKTICK_RE =
      /<pre\b[^>]*>[\s\S]*?<\/pre>|<code\b[^>]*>[\s\S]*?<\/code>|<[^>]+>|`([^`<>\r\n]{1,200})`/gi;
    const RTE_MULTILINE_CODE_TO_PRE_RE =
      /<pre\b[^>]*>[\s\S]*?<\/pre>|<p(?:\s[^>]*)?>\s*<code(?:\s[^>]*)?>([\s\S]*?)<\/code>\s*<\/p>|<code(?:\s[^>]*)?>([\s\S]*?)<\/code>/gi;

    // Pure fill="currentColor" closed <path> silhouettes (immune to global fill:currentColor!important rules)
    const RTE_INLINE_CODE_ICON_SVG =
      '<svg class="slds-button__icon" viewBox="0 0 24 24" width="17" height="17" fill="currentColor" focusable="false" aria-hidden="true"><path d="M6.99 7.38L2.46 12.00L6.99 16.62A0.82 0.82 0 0 1 5.81 17.78L0.71 12.58A0.82 0.82 0 0 1 0.71 11.42L5.81 6.22A0.82 0.82 0 0 1 6.99 7.38Z M14.60 5.10L11.00 19.30A0.82 0.82 0 0 1 9.40 18.90L13.00 4.70A0.82 0.82 0 0 1 14.60 5.10Z M18.19 6.22L23.29 11.42A0.82 0.82 0 0 1 23.29 12.58L18.19 17.78A0.82 0.82 0 0 1 17.01 16.62L21.54 12.00L17.01 7.38A0.82 0.82 0 0 1 18.19 6.22Z"/></svg>';
    const RTE_CODE_BLOCK_ICON_SVG =
      '<svg class="slds-button__icon" viewBox="0 0 24 24" width="17" height="17" fill="currentColor" focusable="false" aria-hidden="true"><path d="M4.30 2.80H19.70A3.00 3.00 0 0 1 22.70 5.80V18.20A3.00 3.00 0 0 1 19.70 21.20H4.30A3.00 3.00 0 0 1 1.30 18.20V5.80A3.00 3.00 0 0 1 4.30 2.80ZM4.30 4.45A1.35 1.35 0 0 0 2.95 5.80V18.20A1.35 1.35 0 0 0 4.30 19.55H19.70A1.35 1.35 0 0 0 21.05 18.20V5.80A1.35 1.35 0 0 0 19.70 4.45Z M6.97 8.20L10.47 11.50A0.82 0.82 0 0 1 10.47 12.70L6.97 16.00A0.82 0.82 0 0 1 5.83 14.80L8.70 12.10L5.83 9.40A0.82 0.82 0 0 1 6.97 8.20Z M12.30 14.48L17.20 14.48A0.82 0.82 0 0 1 17.20 16.12L12.30 16.12A0.82 0.82 0 0 1 12.30 14.48Z"/></svg>';

    const RTE_SKIP_INCOMING_KEYS = new Set([
      'segments',
      'messageSegments',
      'feedElements',
      'feedElement',
      'chatterFeed',
      'RawBody'
    ]);

    const rteLastRangeByEditor = new WeakMap();
    const rteBoundEditors = new WeakSet();
    const rteKnownRoots = new Set();
    let rteIsDispatchingSyntheticPaste = false;
    let sfeRteCodeShadowSheet = null;
    let sfeRteCodeShadowReady = false;
    let rteScanTimer = null;

    function getRteCodeSettings() {
      const s = cachedSettings || getEnhancerSettings();
      const enabled = Boolean(s && s.modules && s.modules.richTextCodeBlocks === true);
      const cfg = normalizeRteCodeSettings(s && s.rteCode);
      return { enabled, cfg };
    }

    function isRichTextCodeBlocksEnabled() {
      return getRteCodeSettings().enabled;
    }

    function isRteChatterSaveBridgeEnabled() {
      const { enabled, cfg } = getRteCodeSettings();
      return enabled && cfg.chatterSaveBridge !== false;
    }

    function useEditorInlineCodeBlots() {
      const { enabled, cfg } = getRteCodeSettings();
      return enabled && cfg.inlineBacktickPills !== false && cfg.chatterSaveBridge !== false;
    }

    function escapeRteHtml(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    }

    function convertInlineCodeToBackticks(html) {
      if (typeof html !== 'string' || !/<code\b/i.test(html)) return html;
      return html.replace(RTE_INLINE_CODE_OUTSIDE_PRE_RE, (match, codeInner) => {
        if (codeInner === undefined) return match; // Inside <pre>...</pre> -> leave intact
        if (/[\r\n]|<br\s*\/?>/i.test(codeInner)) return match; // Multi-line code -> leave intact
        const cleaned = codeInner
          .replace(/<[^>]+>/g, '')
          .replace(/\u200B|&#8203;/gi, '');
        if (!cleaned) return '';
        if (cleaned.startsWith('`') && cleaned.endsWith('`') && cleaned.length >= 2) {
          return cleaned;
        }
        return '`' + cleaned + '`';
      });
    }

    function convertPreToMultilineCode(html, { convertInlineToBackticks = true } = {}) {
      if (typeof html !== 'string') return html;
      let out = html;
      // 1. Convert single-line inline <code> (outside <pre>) to `backticks` BEFORE converting <pre> -> <p><code>
      if (convertInlineToBackticks && /<code\b/i.test(out)) {
        out = convertInlineCodeToBackticks(out);
      }
      // 2. Convert <pre> blocks -> <p><code>...</code></p>
      if (/<pre\b/i.test(out)) {
        out = out.replace(RTE_PRE_TO_CODE_RE, (_match, pInner, bareInner) => {
          let inner = pInner !== undefined ? pInner : bareInner;
          const wrappedCode = inner.match(/^\s*<code\b[^>]*>([\s\S]*?)<\/code>\s*$/i);
          if (wrappedCode) {
            inner = wrappedCode[1];
          }
          inner = inner
            .replace(/<br\s*\/?>/gi, '\n')
            .replace(/<\/?span\b[^>]*>/gi, '')
            .replace(/\u200B|&#8203;/gi, '')
            .replace(/\r\n|\r/g, '\n')
            .replace(/\n$/, '');
          if (!inner) return '<p><br></p>';
          return `<p><code>${inner}</code></p>`;
        });
      }
      if (/\u200B|&#8203;/i.test(out)) {
        out = out
          .replace(/<code(?:\s[^>]*)?>(?:\u200B|&#8203;)*<\/code>/gi, '')
          .replace(/\u200B|&#8203;/gi, '');
      }
      return out;
    }

    function convertBackticksToInlineCode(html) {
      if (typeof html !== 'string') return html;
      const firstBt = html.indexOf('`');
      if (firstBt === -1 || html.indexOf('`', firstBt + 1) === -1) return html;
      return html.replace(RTE_PROTECTED_OR_BACKTICK_RE, (match, btInner) => {
        if (btInner === undefined) return match; // Protected <pre>, <code>, or HTML tag
        if (!btInner.trim()) return match;
        return `<code>${btInner}</code>`;
      });
    }

    function convertMultilineCodeToPre(html, { hydrateBackticksToCode = false } = {}) {
      if (typeof html !== 'string') return html;
      let out = html;
      if (/<\/code>/i.test(out) && /[\r\n]/.test(out)) {
        out = out.replace(RTE_MULTILINE_CODE_TO_PRE_RE, (match, pInner, bareInner) => {
          if (pInner === undefined && bareInner === undefined) {
            return match; // Already inside <pre>
          }
          const inner = pInner !== undefined ? pInner : bareInner;
          if (!/[\r\n]/.test(inner)) {
            return match; // Single-line inline <code>foo</code> -> leave untouched
          }
          const normalized = inner.replace(/\r\n|\r/g, '\n');
          return `<pre class="ql-syntax" spellcheck="false">${normalized}</pre>`;
        });
      }
      if (hydrateBackticksToCode && out.includes('`')) {
        out = convertBackticksToInlineCode(out);
      }
      return out;
    }

    function isEmailOutgoingNode(node) {
      if (!node || typeof node !== 'object') return false;
      const descriptor = typeof node.descriptor === 'string' ? node.descriptor : '';
      if (/email/i.test(descriptor)) return true;
      const objType = String(node.apiName || node.sobjectType || node.entityApiName || '');
      if (/^EmailMessage$/i.test(objType)) return true;
      const actionName = String(node.actionName || node.quickActionApiName || node.quickActionName || node.targetName || '');
      if (/email/i.test(actionName)) return true;
      if (
        Object.prototype.hasOwnProperty.call(node, 'HtmlBody') ||
        Object.prototype.hasOwnProperty.call(node, 'htmlBody') ||
        Object.prototype.hasOwnProperty.call(node, 'emailBody') ||
        Object.prototype.hasOwnProperty.call(node, 'ToAddress') ||
        Object.prototype.hasOwnProperty.call(node, 'toAddress') ||
        Object.prototype.hasOwnProperty.call(node, 'FromAddress') ||
        Object.prototype.hasOwnProperty.call(node, 'fromAddress')
      ) {
        return true;
      }
      return false;
    }

    function walkOutgoingRichTextPayload(node, depth, opts) {
      if (!node || typeof node !== 'object' || depth > 28) return false;
      // Never rewrite HTML inside outgoing Email drafts or sent EmailMessage actions
      if (!Array.isArray(node) && isEmailOutgoingNode(node)) return false;
      const options = opts || { convertInlineToBackticks: true };
      let modified = false;
      if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i++) {
          const item = node[i];
          if (typeof item === 'string') {
            if (/<(?:pre|code)\b|\u200B|&#8203;/i.test(item)) {
              const trimmed = item.trim();
              if (
                (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
                (trimmed.startsWith('[') && trimmed.endsWith(']'))
              ) {
                try {
                  const innerObj = JSON.parse(item);
                  if (walkOutgoingRichTextPayload(innerObj, depth + 1, options)) {
                    node[i] = JSON.stringify(innerObj);
                    modified = true;
                    continue;
                  }
                } catch (_) {}
              }
              const next = convertPreToMultilineCode(item, options);
              if (next !== item) {
                node[i] = next;
                modified = true;
              }
            }
          } else if (item && typeof item === 'object') {
            if (isEmailOutgoingNode(item)) continue;
            if (walkOutgoingRichTextPayload(item, depth + 1, options)) modified = true;
          }
        }
        return modified;
      }

      for (const key of Object.keys(node)) {
        if (/^(?:htmlBody|HtmlBody|emailBody|EmailBody)$/i.test(key)) continue;
        const val = node[key];
        if (typeof val === 'string') {
          if (/<(?:pre|code)\b|\u200B|&#8203;/i.test(val)) {
            const trimmed = val.trim();
            if (
              (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
              (trimmed.startsWith('[') && trimmed.endsWith(']'))
            ) {
              try {
                const innerObj = JSON.parse(val);
                if (walkOutgoingRichTextPayload(innerObj, depth + 1, options)) {
                  node[key] = JSON.stringify(innerObj);
                  modified = true;
                  continue;
                }
              } catch (_) {}
            }
            const next = convertPreToMultilineCode(val, options);
            if (next !== val) {
              node[key] = next;
              modified = true;
            }
          }
        } else if (val && typeof val === 'object') {
          if (walkOutgoingRichTextPayload(val, depth + 1, options)) modified = true;
        }
      }
      return modified;
    }

    function transformOutgoingRichTextBody(body, urlStr) {
      if (!isRteChatterSaveBridgeEnabled() || !body) return body;
      if (/EmailMessage|sendEmail/i.test(urlStr || '')) return body;
      const { cfg } = getRteCodeSettings();
      const opts = { convertInlineToBackticks: cfg.inlineBacktickPills !== false };

      if (typeof FormData !== 'undefined' && body instanceof FormData) {
        try {
          if (body.has('message')) {
            const msgStr = body.get('message');
            if (typeof msgStr === 'string' && /<(?:pre|code)\b|ql-syntax|\u200B|&#8203;/i.test(msgStr)) {
              const msgObj = JSON.parse(msgStr);
              if (walkOutgoingRichTextPayload(msgObj, 0, opts)) {
                body.set('message', JSON.stringify(msgObj));
              }
            }
          }
        } catch (_) {}
        return body;
      }

      if (typeof body !== 'string') return body;
      if (!/(?:<|%3C)(?:pre|code)\b|ql-syntax|\u200B|%E2%80%8B|&#8203;|%26%238203%3B/i.test(body)) return body;

      // 1. Aura form-urlencoded payload (message=%7B...)
      if (body.includes('message=')) {
        try {
          const params = new URLSearchParams(body);
          const msgStr = params.get('message');
          if (msgStr && /<(?:pre|code)\b|\u200B|&#8203;/i.test(msgStr)) {
            const msgObj = JSON.parse(msgStr);
            if (walkOutgoingRichTextPayload(msgObj, 0, opts)) {
              const encodedMsg = encodeURIComponent(JSON.stringify(msgObj));
              if (/(?:^|&)message=[^&]*/.test(body)) {
                return body.replace(/(^|&)message=[^&]*/, `$1message=${encodedMsg}`);
              }
              params.set('message', JSON.stringify(msgObj));
              return params.toString();
            }
          }
        } catch (_) {}
      }

      // 2. JSON payload (/services/data/.../ui-api/records, /sobjects/, etc.)
      const trimmed = body.trim();
      if (
        (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
        /\/(?:ui-api\/records|sobjects)\b/i.test(urlStr || '')
      ) {
        try {
          const parsed = JSON.parse(body);
          if (walkOutgoingRichTextPayload(parsed, 0, opts)) {
            return JSON.stringify(parsed);
          }
        } catch (_) {}
      }

      return body;
    }

    function shouldHydrateIncomingRichTextString(str, hydrateBackticks) {
      if (typeof str !== 'string') return false;
      if (str.includes('code>') && /[\r\n]/.test(str)) return true;
      if (hydrateBackticks) {
        const i1 = str.indexOf('`');
        if (i1 !== -1 && str.indexOf('`', i1 + 1) !== -1) return true;
      }
      return false;
    }

    function transformIncomingRecordFieldsInObject(node, depth, opts) {
      if (!node || typeof node !== 'object' || depth > 28) return false;
      const options = opts || { hydrateBackticksToCode: useEditorInlineCodeBlots() };
      const hydrateBt = Boolean(options.hydrateBackticksToCode);
      let modified = false;

      if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i++) {
          const item = node[i];
          if (item && typeof item === 'object') {
            if (transformIncomingRecordFieldsInObject(item, depth + 1, options)) modified = true;
          }
        }
        return modified;
      }

      // Never touch Chatter FeedItem / FeedComment records or ConnectApi markup segments
      const objType = node.apiName || node.sobjectType || '';
      if (objType === 'FeedItem' || objType === 'FeedComment') return false;
      if (
        typeof node.markupType === 'string' ||
        node.type === 'MarkupBegin' ||
        node.type === 'MarkupEnd'
      ) {
        return false;
      }

      for (const key of Object.keys(node)) {
        if (RTE_SKIP_INCOMING_KEYS.has(key)) continue;
        const val = node[key];
        if (!val) continue;

        if (key === 'fields' && typeof val === 'object' && !Array.isArray(val)) {
          for (const fKey of Object.keys(val)) {
            if (fKey === 'RawBody') continue;
            const fEntry = val[fKey];
            if (typeof fEntry === 'string') {
              if (shouldHydrateIncomingRichTextString(fEntry, hydrateBt)) {
                const next = convertMultilineCodeToPre(fEntry, options);
                if (next !== fEntry) {
                  val[fKey] = next;
                  modified = true;
                }
              }
            } else if (fEntry && typeof fEntry === 'object') {
              if (shouldHydrateIncomingRichTextString(fEntry.value, hydrateBt)) {
                const nextVal = convertMultilineCodeToPre(fEntry.value, options);
                if (nextVal !== fEntry.value) {
                  fEntry.value = nextVal;
                  modified = true;
                }
              }
              if (shouldHydrateIncomingRichTextString(fEntry.displayValue, hydrateBt)) {
                const nextDisp = convertMultilineCodeToPre(fEntry.displayValue, options);
                if (nextDisp !== fEntry.displayValue) {
                  fEntry.displayValue = nextDisp;
                  modified = true;
                }
              }
            }
          }
          continue;
        }

        if (typeof val === 'string') {
          if ((/__c$/i.test(key) || key === 'Description') && shouldHydrateIncomingRichTextString(val, hydrateBt)) {
            const next = convertMultilineCodeToPre(val, options);
            if (next !== val) {
              node[key] = next;
              modified = true;
            }
          }
        } else if (typeof val === 'object') {
          if (
            (/__c$/i.test(key) || key === 'Description') &&
            shouldHydrateIncomingRichTextString(val.value, hydrateBt)
          ) {
            const next = convertMultilineCodeToPre(val.value, options);
            if (next !== val.value) {
              val.value = next;
              modified = true;
            }
          }
          if (transformIncomingRecordFieldsInObject(val, depth + 1, options)) modified = true;
        }
      }

      return modified;
    }

    function transformIncomingRichTextResponseText(rawText) {
      if (!isRteChatterSaveBridgeEnabled() || typeof rawText !== 'string') return rawText;
      const hydrateBt = useEditorInlineCodeBlots();
      const hasCodeWithNewline =
        rawText.includes('code') &&
        (rawText.includes('\\n') || rawText.includes('\n') || rawText.includes('\\r'));
      const firstBt = hydrateBt ? rawText.indexOf('`') : -1;
      const hasBackticks = firstBt !== -1 && rawText.indexOf('`', firstBt + 1) !== -1;
      if (!hasCodeWithNewline && !hasBackticks) {
        return rawText;
      }

      let prefix = '';
      let suffix = '';
      let jsonBody = rawText;

      if (!jsonBody.startsWith('{') && !jsonBody.startsWith('[')) {
        const firstBrace = jsonBody.indexOf('{');
        if (firstBrace > 0 && firstBrace <= 32) {
          prefix = jsonBody.slice(0, firstBrace);
          jsonBody = jsonBody.slice(firstBrace);
        } else {
          return rawText;
        }
      }
      if (jsonBody.endsWith('*/')) {
        const lastBrace = jsonBody.lastIndexOf('}');
        if (lastBrace > 0) {
          suffix = jsonBody.slice(lastBrace + 1);
          jsonBody = jsonBody.slice(0, lastBrace + 1);
        }
      }

      try {
        const parsed = JSON.parse(jsonBody);
        if (transformIncomingRecordFieldsInObject(parsed, 0, { hydrateBackticksToCode: hydrateBt })) {
          return prefix + JSON.stringify(parsed) + suffix;
        }
      } catch (_) {}
      return rawText;
    }

    function patchLightningInputRichTextPrototype(hostEl) {
      if (!hostEl || typeof hostEl !== 'object') return;
      try {
        let proto = Object.getPrototypeOf(hostEl);
        let steps = 0;
        while (proto && proto !== HTMLElement.prototype && steps < 8) {
          if (proto._sfePatchedRichTextValue) return;
          const desc = Object.getOwnPropertyDescriptor(proto, 'value');
          if (desc && typeof desc.set === 'function' && desc.configurable) {
            const origSet = desc.set;
            const origGet = desc.get;
            Object.defineProperty(proto, 'value', {
              configurable: true,
              enumerable: desc.enumerable,
              get: origGet,
              set: function (v) {
                let next = v;
                try {
                  const hydrateBt = useEditorInlineCodeBlots();
                  if (
                    isRteChatterSaveBridgeEnabled() &&
                    shouldHydrateIncomingRichTextString(v, hydrateBt)
                  ) {
                    next = convertMultilineCodeToPre(v, { hydrateBackticksToCode: hydrateBt });
                  }
                } catch (_) {}
                return origSet.call(this, next);
              }
            });
            Object.defineProperty(proto, '_sfePatchedRichTextValue', {
              value: true,
              configurable: true,
              enumerable: false
            });
            return;
          }
          proto = Object.getPrototypeOf(proto);
          steps++;
        }
      } catch (_) {}
    }

    function generateRteCodeCSS() {
      return `
        .ql-editor pre.ql-syntax,
        .slds-rich-text-editor__textarea pre.ql-syntax,
        [part="formatted-rich-text"] pre,
        .slds-rich-text-editor__output pre,
        .forceOutputRichText pre,
        .uiOutputRichText pre,
        .outputRichText pre {
          display: block !important;
          white-space: pre-wrap !important;
          overflow-wrap: break-word !important;
          word-break: break-word !important;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace !important;
          font-size: 0.8125rem !important;
          line-height: 1.5 !important;
          padding: 0.5rem 0.75rem !important;
          margin: 0.375rem 0 !important;
          border-radius: 0.25rem !important;
          background-color: var(--sfe-surface-alt, #f3f3f3) !important;
          color: var(--sfe-text, #181818) !important;
          border: 1px solid var(--sfe-border, #dddbda) !important;
          tab-size: 4 !important;
        }
        .ql-editor :not(pre) > code,
        .slds-rich-text-editor__textarea :not(pre) > code,
        [part="formatted-rich-text"] :not(pre) > code,
        .slds-rich-text-editor__output :not(pre) > code,
        .forceOutputRichText :not(pre) > code,
        .uiOutputRichText :not(pre) > code,
        .outputRichText :not(pre) > code {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace !important;
          font-size: 0.85em !important;
          padding: 0.1rem 0.32rem !important;
          border-radius: 0.25rem !important;
          background-color: var(--sfe-surface-alt, #f3f3f3) !important;
          color: var(--sfe-text, #181818) !important;
          border: 1px solid var(--sfe-border, #dddbda) !important;
          white-space: pre-wrap !important;
          overflow-wrap: break-word !important;
        }
        code.sfe-inline-code-pill {
          display: inline !important;
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace !important;
          font-size: 0.85em !important;
          line-height: inherit !important;
          padding: 0.08rem 0.34rem !important;
          margin: 0 0.06rem !important;
          border-radius: 0.25rem !important;
          background-color: var(--sfe-surface-alt, rgba(27, 31, 36, 0.07)) !important;
          color: var(--sfe-text, #181818) !important;
          border: 1px solid var(--sfe-border, rgba(27, 31, 36, 0.14)) !important;
          white-space: break-spaces !important;
          vertical-align: baseline !important;
        }
        .slds-rich-text-editor__toolbar {
          padding-left: 0.5rem !important;
          padding-right: 0.5rem !important;
        }
        [data-sfe-rte-fontfamily="1"] {
          width: 8.25rem !important;
          max-width: 8.25rem !important;
          min-width: 0 !important;
        }
        [data-sfe-rte-fontsize="1"] {
          width: 4.5rem !important;
          max-width: 4.5rem !important;
          min-width: 0 !important;
        }
        button[data-sfe-rte-compact-combo="1"] {
          min-width: 0 !important;
          padding-left: 0.5rem !important;
          padding-right: 1.5rem !important;
        }
        li[data-sfe-rte-prev-last="1"],
        li[data-sfe-rte-prev-last="1"] > * {
          --slds-c-button-radius-border: 0px !important;
          --sds-c-button-radius-border: 0px !important;
        }
        li[data-sfe-rte-prev-last="1"] button,
        button[data-sfe-rte-joined-mid="1"] {
          border-top-right-radius: 0 !important;
          border-bottom-right-radius: 0 !important;
        }
        .sfe-rte-code-group {
          display: inline-flex !important;
          align-items: center !important;
          list-style: none !important;
          margin: 0 0.25rem 0.25rem 0 !important;
          padding: 0 !important;
          vertical-align: middle !important;
        }
        li.sfe-rte-code-item {
          display: inline-flex !important;
          margin: 0 !important;
          padding: 0 !important;
        }
        button[data-sfe-inline-code="1"],
        button[data-sfe-code-block="1"] {
          width: 2rem !important;
          height: 2rem !important;
          padding: 0 !important;
          display: inline-flex !important;
          align-items: center !important;
          justify-content: center !important;
          border: 1px solid var(--sfe-border, var(--lwc-colorBorderButtonDefault, #dddbda)) !important;
          background-color: var(--sfe-surface, var(--lwc-buttonColorBackgroundPrimary, #ffffff)) !important;
          color: var(--sfe-text, var(--lwc-colorTextIconDefault, #706e6b)) !important;
          cursor: pointer !important;
          transition: background-color 0.1s ease, color 0.1s ease, border-color 0.1s ease !important;
        }
        ul.slds-button-group-list > li.sfe-rte-code-item:not(:first-child) button {
          margin-left: -1px !important;
        }
        ul.slds-button-group-list > li.sfe-rte-code-item:not(:last-child) button {
          border-radius: 0 !important;
        }
        ul.slds-button-group-list > li.sfe-rte-code-item:first-child:last-child button {
          border-radius: 0.25rem !important;
        }
        ul.slds-button-group-list > li.sfe-rte-code-item:first-child:not(:last-child) button {
          border-radius: 0.25rem 0 0 0.25rem !important;
        }
        ul.slds-button-group-list > li.sfe-rte-code-item:last-child:not(:first-child) button {
          border-radius: 0 0.25rem 0.25rem 0 !important;
        }
        button[data-sfe-inline-code="1"]:hover,
        button[data-sfe-code-block="1"]:hover {
          background-color: var(--sfe-surface-alt, #f3f3f3) !important;
          color: var(--sfe-text, #181818) !important;
          position: relative !important;
          z-index: 1 !important;
        }
        button[data-sfe-inline-code="1"].slds-is-selected,
        button[data-sfe-inline-code="1"][aria-pressed="true"],
        button[data-sfe-code-block="1"].slds-is-selected,
        button[data-sfe-code-block="1"][aria-pressed="true"] {
          background-color: var(--sfe-accent, #0176d3) !important;
          border-color: var(--sfe-accent, #0176d3) !important;
          color: var(--sfe-accent-contrast, #ffffff) !important;
          position: relative !important;
          z-index: 2 !important;
        }
        button[data-sfe-inline-code="1"] svg.slds-button__icon,
        button[data-sfe-code-block="1"] svg.slds-button__icon {
          width: 1.0625rem !important;
          height: 1.0625rem !important;
          fill: currentColor !important;
          stroke: none !important;
          pointer-events: none !important;
        }
      `;
    }

    function getSharedRteCodeShadowSheet() {
      if (sfeRteCodeShadowSheet) return sfeRteCodeShadowSheet;
      try {
        if (typeof CSSStyleSheet === 'function' && CSSStyleSheet.prototype.replaceSync) {
          sfeRteCodeShadowSheet = new CSSStyleSheet();
        }
      } catch (_) {}
      return sfeRteCodeShadowSheet;
    }

    function ensureRteCodeLightDomStyles() {
      if (!document.head && !document.documentElement) return;
      let st = document.getElementById('sfe-rte-code-styles');
      if (!isRichTextCodeBlocksEnabled()) {
        if (st) st.remove();
        return;
      }
      if (!st) {
        st = document.createElement('style');
        st.id = 'sfe-rte-code-styles';
        st.textContent = generateRteCodeCSS();
        (document.head || document.documentElement).appendChild(st);
      }
    }

    function syncRteCodeToShadowRoot(shadowRoot, settings) {
      if (!shadowRoot || shadowRoot.adoptedStyleSheets === undefined) return;
      const s = settings || cachedSettings || getEnhancerSettings();
      if (!s || !s.modules || s.modules.richTextCodeBlocks !== true) return;
      const sheet = getSharedRteCodeShadowSheet();
      if (!sheet) return;
      if (!sfeRteCodeShadowReady) {
        try {
          sheet.replaceSync(generateRteCodeCSS());
          sfeRteCodeShadowReady = true;
        } catch (_) {}
      }
      try {
        const current = shadowRoot.adoptedStyleSheets;
        if (Array.isArray(current) && !current.includes(sheet)) {
          shadowRoot.adoptedStyleSheets = [...current, sheet];
        }
      } catch (_) {}
    }

    function syncRteCodeToAllShadowRoots(settings) {
      const enabled = Boolean(settings && settings.modules && settings.modules.richTextCodeBlocks === true);
      ensureRteCodeLightDomStyles();
      const sheet = getSharedRteCodeShadowSheet();
      if (!enabled) {
        if (sheet && sfeRteCodeShadowReady) {
          try {
            sheet.replaceSync('');
            sfeRteCodeShadowReady = false;
          } catch (_) {}
        }
        return;
      }
      if (sheet && !sfeRteCodeShadowReady) {
        try {
          sheet.replaceSync(generateRteCodeCSS());
          sfeRteCodeShadowReady = true;
        } catch (_) {}
      }
      for (const sr of nativeShadowRoots) {
        if (!sr || sr.host?.isConnected === false) continue;
        syncRteCodeToShadowRoot(sr, settings);
      }
    }

    function findClosestInEditor(node, tagLower, qlEditor) {
      let cur = node && node.nodeType === 3 ? node.parentElement : node;
      while (cur && cur !== qlEditor) {
        if (cur.nodeType === 1 && cur.tagName && cur.tagName.toLowerCase() === tagLower) {
          return cur;
        }
        cur = cur.parentElement;
      }
      return null;
    }

    function findDirectEditorChild(node, qlEditor) {
      let cur = node && node.nodeType === 3 ? node.parentElement : node;
      while (cur && cur.parentElement && cur.parentElement !== qlEditor) {
        cur = cur.parentElement;
      }
      return cur && cur.parentElement === qlEditor ? cur : null;
    }

    function findQuillInstance(rteContainer, qlEditor) {
      const qlContainer = (qlEditor && qlEditor.closest('.ql-container')) || (rteContainer && rteContainer.querySelector('.ql-container'));
      const candidates = [qlContainer, qlEditor, rteContainer];
      for (const el of candidates) {
        if (!el) continue;
        if (el.__quill && typeof el.__quill.format === 'function') return el.__quill;
        if (el.quill && typeof el.quill.format === 'function') return el.quill;
      }
      if (window.Quill && typeof window.Quill.find === 'function' && qlContainer) {
        try {
          const q = window.Quill.find(qlContainer);
          if (q && typeof q.format === 'function') return q;
        } catch (_) {}
      }
      return null;
    }

    function getLiveRangeInEditor(qlEditor) {
      if (!qlEditor || !qlEditor.isConnected) return null;
      const root = typeof qlEditor.getRootNode === 'function' ? qlEditor.getRootNode() : document;

      // 1. ShadowRoot.prototype.getSelection() (Chromium Shadow DOM)
      if (root && root !== document && typeof root.getSelection === 'function') {
        try {
          const shadowSel = root.getSelection();
          if (shadowSel && shadowSel.rangeCount > 0) {
            const r = shadowSel.getRangeAt(0);
            if (r && qlEditor.contains(r.commonAncestorContainer)) {
              return r.cloneRange();
            }
          }
        } catch (_) {}
      }

      // 2. Selection.prototype.getComposedRanges() (Cross-browser Shadow DOM standard)
      const docSel = window.getSelection ? window.getSelection() : null;
      if (docSel && typeof docSel.getComposedRanges === 'function') {
        try {
          const composed =
            typeof ShadowRoot !== 'undefined' && root instanceof ShadowRoot
              ? docSel.getComposedRanges({ shadowRoots: [root] })
              : docSel.getComposedRanges();
          if (composed && composed.length > 0) {
            const sr = composed[0];
            if (
              sr &&
              sr.startContainer &&
              sr.endContainer &&
              qlEditor.contains(sr.startContainer) &&
              qlEditor.contains(sr.endContainer)
            ) {
              const live = document.createRange();
              live.setStart(sr.startContainer, sr.startOffset);
              live.setEnd(sr.endContainer, sr.endOffset);
              return live;
            }
          }
        } catch (_) {}
      }

      // 3. Standard document Selection (Light DOM / Aura / LWC Synthetic Shadow)
      if (docSel && docSel.rangeCount > 0) {
        try {
          const r = docSel.getRangeAt(0);
          if (r && qlEditor.contains(r.commonAncestorContainer)) {
            return r.cloneRange();
          }
        } catch (_) {}
      }

      // 4. Cached last range inside this editor
      const cached = rteLastRangeByEditor.get(qlEditor);
      if (cached && cached.startContainer && qlEditor.contains(cached.startContainer)) {
        try {
          return cached.cloneRange();
        } catch (_) {}
      }
      return null;
    }

    function applySelectionRangeInEditor(qlEditor, range) {
      if (!qlEditor || !range) return;
      try {
        qlEditor.focus({ preventScroll: true });
      } catch (_) {
        try {
          qlEditor.focus();
        } catch (__) {}
      }
      const root = typeof qlEditor.getRootNode === 'function' ? qlEditor.getRootNode() : document;
      let applied = false;
      if (root && root !== document && typeof root.getSelection === 'function') {
        try {
          const shadowSel = root.getSelection();
          if (shadowSel && typeof shadowSel.removeAllRanges === 'function') {
            shadowSel.removeAllRanges();
            shadowSel.addRange(range);
            applied = true;
          }
        } catch (_) {}
      }
      try {
        const docSel = window.getSelection ? window.getSelection() : null;
        if (docSel && (!applied || root === document)) {
          docSel.removeAllRanges();
          docSel.addRange(range);
        }
      } catch (_) {}
      rteLastRangeByEditor.set(qlEditor, range.cloneRange());
    }

    function extractMultilineTextFromFragment(frag) {
      const BLOCK_SET = new Set(['P', 'DIV', 'PRE', 'LI', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE']);
      const lines = [];
      let currentLine = '';

      const flushLine = () => {
        lines.push(currentLine);
        currentLine = '';
      };

      const walk = (node) => {
        if (!node) return;
        if (node.nodeType === 3) {
          currentLine += node.nodeValue || '';
          return;
        }
        if (node.nodeType !== 1 && node.nodeType !== 11) return;
        const tag = node.tagName ? node.tagName.toUpperCase() : '';
        if (tag === 'BR') {
          flushLine();
          return;
        }
        const isBlock = BLOCK_SET.has(tag);
        for (let child = node.firstChild; child; child = child.nextSibling) {
          walk(child);
        }
        if (isBlock) {
          // Avoid double newline when an empty <p><br></p> already flushed on <br>
          if (!(node.childNodes.length === 1 && node.firstChild.nodeName === 'BR')) {
            flushLine();
          }
        }
      };

      walk(frag);
      if (currentLine) lines.push(currentLine);
      if (lines.length > 1 && lines[lines.length - 1] === '') {
        lines.pop();
      }
      return lines.join('\n').replace(/\u200B/g, '');
    }

    function dispatchSyntheticEditorPaste(qlEditor, htmlStr, plainStr) {
      const dt = new DataTransfer();
      dt.setData('text/html', htmlStr);
      dt.setData('text/plain', plainStr);
      let evt;
      try {
        evt = new ClipboardEvent('paste', {
          bubbles: true,
          cancelable: true,
          composed: true,
          clipboardData: dt
        });
      } catch (_) {
        evt = new Event('paste', { bubbles: true, cancelable: true, composed: true });
      }
      if (!evt.clipboardData) {
        try {
          Object.defineProperty(evt, 'clipboardData', { value: dt, configurable: true });
        } catch (_) {}
      }
      rteIsDispatchingSyntheticPaste = true;
      try {
        qlEditor.dispatchEvent(evt);
      } finally {
        rteIsDispatchingSyntheticPaste = false;
      }
    }

    function findEnclosingBacktickSpan(textNode, offset) {
      if (!textNode || textNode.nodeType !== 3) return null;
      const val = textNode.nodeValue || '';
      if (!val.includes('`')) return null;
      const re = /`([^`\r\n]*)`/g;
      let m;
      while ((m = re.exec(val)) !== null) {
        const start = m.index;
        const end = start + m[0].length;
        // Cursor strictly inside `...` (between opening ` and closing `)
        if (offset > start && offset < end) {
          return { start, end, inner: m[1] };
        }
      }
      return null;
    }

    function syncCodeButtonsState(toolbar, rteContainer, qlEditor) {
      if (!toolbar || !qlEditor) return;
      const inlineBtn = toolbar.querySelector('button[data-sfe-inline-code="1"]');
      const blockBtn = toolbar.querySelector('button[data-sfe-code-block="1"]');
      let isInlineActive = false;
      let isBlockActive = false;

      const quill = findQuillInstance(rteContainer, qlEditor);
      if (quill && typeof quill.getFormat === 'function') {
        try {
          const sel = quill.getSelection();
          if (sel) {
            const fmt = quill.getFormat(sel) || {};
            isBlockActive = Boolean(fmt['code-block']);
            if (!isBlockActive && fmt.code) isInlineActive = true;
          }
        } catch (_) {}
      }
      const r = getLiveRangeInEditor(qlEditor);
      if (r) {
        if (!isBlockActive) {
          isBlockActive = Boolean(findClosestInEditor(r.startContainer, 'pre', qlEditor));
        }
        if (!isBlockActive && !isInlineActive) {
          if (findClosestInEditor(r.startContainer, 'code', qlEditor)) {
            isInlineActive = true;
          } else if (r.collapsed) {
            isInlineActive = Boolean(findEnclosingBacktickSpan(r.startContainer, r.startOffset));
          } else {
            const selTxt = r.toString().replace(/\u200B/g, '');
            if (selTxt.length >= 2 && selTxt.startsWith('`') && selTxt.endsWith('`')) {
              isInlineActive = true;
            } else if (
              r.startContainer === r.endContainer &&
              r.startContainer.nodeType === 3 &&
              r.startOffset > 0 &&
              r.startContainer.nodeValue[r.startOffset - 1] === '`' &&
              r.startContainer.nodeValue[r.endOffset] === '`'
            ) {
              isInlineActive = true;
            }
          }
        }
      }

      if (inlineBtn && inlineBtn.isConnected) {
        inlineBtn.classList.toggle('slds-is-selected', isInlineActive);
        inlineBtn.classList.toggle('ql-active', isInlineActive);
        inlineBtn.setAttribute('aria-pressed', isInlineActive ? 'true' : 'false');
      }
      if (blockBtn && blockBtn.isConnected) {
        blockBtn.classList.toggle('slds-is-selected', isBlockActive);
        blockBtn.classList.toggle('ql-active', isBlockActive);
        blockBtn.setAttribute('aria-pressed', isBlockActive ? 'true' : 'false');
      }
    }

    function insertInlineTextInEditor(qlEditor, text) {
      let ok = false;
      try {
        if (text === '') {
          ok = Boolean(document.execCommand && document.execCommand('delete', false));
        } else {
          ok = Boolean(document.execCommand && document.execCommand('insertText', false, text));
        }
      } catch (_) {
        ok = false;
      }
      if (!ok) {
        const html = text ? `<span>${escapeRteHtml(text)}</span>` : '';
        dispatchSyntheticEditorPaste(qlEditor, html, text);
      }
      return ok;
    }

    function toggleRichTextInlineCode(toolbar, rteContainer, qlEditor, capturedRange) {
      if (!qlEditor) return;

      // When Chatter save bridge + inline pills are enabled, render real inline <code> pills inside
      // Quill's editor (monospace pill, zero visible backticks) and let the save bridge convert
      // inline <code> <-> `backticks` transparently on Save / Load.
      if (useEditorInlineCodeBlots()) {
        const quill = findQuillInstance(rteContainer, qlEditor);
        if (quill && typeof quill.format === 'function' && typeof quill.getFormat === 'function') {
          try {
            quill.focus();
            const fmt = quill.getFormat() || {};
            if (fmt['code-block']) {
              quill.format('code-block', false, 'user');
            }
            quill.format('code', !fmt.code, 'user');
            syncCodeButtonsState(toolbar, rteContainer, qlEditor);
            return;
          } catch (_) {}
        }

        let range = capturedRange || getLiveRangeInEditor(qlEditor);
        if (!range) {
          range = document.createRange();
          if (qlEditor.lastChild) {
            range.selectNodeContents(qlEditor.lastChild);
            range.collapse(false);
          } else {
            range.selectNodeContents(qlEditor);
            range.collapse(false);
          }
        }

        const activePre = findClosestInEditor(range.startContainer, 'pre', qlEditor);
        if (activePre) {
          const rawCode = (activePre.textContent || '')
            .replace(/\u200B/g, '')
            .replace(/\r\n|\r/g, '\n')
            .replace(/\n$/, '');
          const lines = rawCode.split('\n');
          const paragraphsHtml = lines
            .map((ln) => `<p>${ln ? `<code>${escapeRteHtml(ln)}</code>` : '<br>'}</p>`)
            .join('');
          const selectPreRange = document.createRange();
          if (activePre.nextSibling) {
            selectPreRange.setStart(activePre, 0);
            selectPreRange.setEnd(activePre.nextSibling, 0);
          } else {
            selectPreRange.selectNode(activePre);
          }
          applySelectionRangeInEditor(qlEditor, selectPreRange);
          dispatchSyntheticEditorPaste(qlEditor, paragraphsHtml, lines.join('\n'));
        } else {
          const startCode = findClosestInEditor(range.startContainer, 'code', qlEditor);
          const endCode = findClosestInEditor(range.endContainer, 'code', qlEditor);
          const activeCode = startCode && (!endCode || startCode === endCode) ? startCode : null;

          if (activeCode) {
            const beforeRange = document.createRange();
            beforeRange.selectNodeContents(activeCode);
            beforeRange.setEnd(range.startContainer, range.startOffset);

            const afterRange = document.createRange();
            afterRange.selectNodeContents(activeCode);
            afterRange.setStart(range.endContainer, range.endOffset);

            const beforeText = beforeRange.toString().replace(/\u200B/g, '');
            const selText = range.toString().replace(/\u200B/g, '');
            const afterText = afterRange.toString().replace(/\u200B/g, '');

            const codeNodeRange = document.createRange();
            codeNodeRange.selectNode(activeCode);
            applySelectionRangeInEditor(qlEditor, codeNodeRange);

            if (!range.collapsed) {
              const nextHtml =
                (beforeText ? `<code>${escapeRteHtml(beforeText)}</code>` : '') +
                `<span>${escapeRteHtml(selText)}</span>` +
                (afterText ? `<code>${escapeRteHtml(afterText)}</code>` : '');
              dispatchSyntheticEditorPaste(qlEditor, nextHtml, beforeText + selText + afterText);
            } else if (!beforeText && !afterText) {
              dispatchSyntheticEditorPaste(qlEditor, '<span>&#8203;</span>', '\u200B');
            } else if (!afterText) {
              dispatchSyntheticEditorPaste(
                qlEditor,
                `<code>${escapeRteHtml(beforeText)}</code><span>&#8203;</span>`,
                `${beforeText}\u200B`
              );
            } else {
              const fullPlain = beforeText + afterText;
              dispatchSyntheticEditorPaste(qlEditor, `<span>${escapeRteHtml(fullPlain)}</span>`, fullPlain);
            }
          } else if (!range.collapsed) {
            const targetRange = range.cloneRange();
            const fragText = extractMultilineTextFromFragment(targetRange.cloneContents());
            applySelectionRangeInEditor(qlEditor, targetRange);
            if (fragText.includes('\n')) {
              const lines = fragText.split('\n');
              const multiHtml = lines
                .map((ln) => `<p>${ln ? `<code>${escapeRteHtml(ln)}</code>` : '<br>'}</p>`)
                .join('');
              dispatchSyntheticEditorPaste(qlEditor, multiHtml, fragText);
            } else {
              const singleText = targetRange.toString().replace(/\u200B/g, '') || fragText;
              const unwrapped =
                singleText.length >= 2 && singleText.startsWith('`') && singleText.endsWith('`')
                  ? singleText.slice(1, -1)
                  : singleText;
              dispatchSyntheticEditorPaste(
                qlEditor,
                `<code>${escapeRteHtml(unwrapped)}</code>`,
                unwrapped
              );
            }
          } else {
            applySelectionRangeInEditor(qlEditor, range);
            dispatchSyntheticEditorPaste(qlEditor, '<code>&#8203;</code>', '\u200B');
          }
        }

        setTimeout(() => {
          const updatedRange = getLiveRangeInEditor(qlEditor);
          if (updatedRange) rteLastRangeByEditor.set(qlEditor, updatedRange);
          syncCodeButtonsState(toolbar, rteContainer, qlEditor);
        }, 25);
        return;
      }

      // Fallback when Chatter save bridge is disabled: wrap/unwrap literal `backticks` inline
      let range = capturedRange || getLiveRangeInEditor(qlEditor);
      if (!range) {
        range = document.createRange();
        if (qlEditor.lastChild) {
          range.selectNodeContents(qlEditor.lastChild);
          range.collapse(false);
        } else {
          range.selectNodeContents(qlEditor);
          range.collapse(false);
        }
      }

      const activePre = findClosestInEditor(range.startContainer, 'pre', qlEditor);
      if (activePre) {
        // Convert code block lines into inline backtick paragraphs
        const rawCode = (activePre.textContent || '')
          .replace(/\u200B/g, '')
          .replace(/\r\n|\r/g, '\n')
          .replace(/\n$/, '');
        const lines = rawCode.split('\n');
        const paragraphsHtml = lines
          .map((ln) => `<p>${ln ? escapeRteHtml('`' + ln + '`') : '<br>'}</p>`)
          .join('');
        const selectPreRange = document.createRange();
        if (activePre.nextSibling) {
          selectPreRange.setStart(activePre, 0);
          selectPreRange.setEnd(activePre.nextSibling, 0);
        } else {
          selectPreRange.selectNode(activePre);
        }
        applySelectionRangeInEditor(qlEditor, selectPreRange);
        dispatchSyntheticEditorPaste(
          qlEditor,
          paragraphsHtml,
          lines.map((ln) => (ln ? '`' + ln + '`' : '')).join('\n')
        );
      } else if (!range.collapsed) {
        const targetRange = range.cloneRange();
        const fragText = extractMultilineTextFromFragment(targetRange.cloneContents());
        if (fragText.includes('\n')) {
          applySelectionRangeInEditor(qlEditor, targetRange);
          const lines = fragText.split('\n');
          const multiHtml = lines
            .map((ln) => `<p>${ln ? escapeRteHtml('`' + ln + '`') : '<br>'}</p>`)
            .join('');
          dispatchSyntheticEditorPaste(
            qlEditor,
            multiHtml,
            lines.map((ln) => (ln ? '`' + ln + '`' : '')).join('\n')
          );
        } else {
          const singleText = targetRange.toString().replace(/\u200B/g, '') || fragText;
          let nextPlain;
          if (singleText.length >= 2 && singleText.startsWith('`') && singleText.endsWith('`')) {
            // Unwrap selected `text`
            nextPlain = singleText.slice(1, -1);
          } else if (
            targetRange.startContainer === targetRange.endContainer &&
            targetRange.startContainer.nodeType === 3 &&
            targetRange.startOffset > 0 &&
            targetRange.startContainer.nodeValue[targetRange.startOffset - 1] === '`' &&
            targetRange.startContainer.nodeValue[targetRange.endOffset] === '`'
          ) {
            // Selection is strictly inside surrounding `...` -> expand and unwrap
            targetRange.setStart(targetRange.startContainer, targetRange.startOffset - 1);
            targetRange.setEnd(targetRange.endContainer, targetRange.endOffset + 1);
            nextPlain = singleText;
          } else {
            // Wrap selection in inline backticks
            nextPlain = '`' + singleText + '`';
          }
          applySelectionRangeInEditor(qlEditor, targetRange);
          insertInlineTextInEditor(qlEditor, nextPlain);
        }
      } else {
        // Collapsed caret: check if inside an existing `...` backtick span
        const span = findEnclosingBacktickSpan(range.startContainer, range.startOffset);
        if (span) {
          if (span.inner === '') {
            // Empty `` -> remove both backticks
            const delRange = document.createRange();
            delRange.setStart(range.startContainer, span.start);
            delRange.setEnd(range.startContainer, span.end);
            applySelectionRangeInEditor(qlEditor, delRange);
            insertInlineTextInEditor(qlEditor, '');
          } else if (range.startOffset === span.end - 1) {
            // Caret is right before closing ` (e.g. `sc-status|`) -> step outside closing `
            const outRange = document.createRange();
            outRange.setStart(range.startContainer, span.end);
            outRange.collapse(true);
            applySelectionRangeInEditor(qlEditor, outRange);
            syncCodeButtonsState(toolbar, rteContainer, qlEditor);
            return;
          } else {
            // Caret in middle of `wo|rd` -> unwrap backticks
            const spanRange = document.createRange();
            spanRange.setStart(range.startContainer, span.start);
            spanRange.setEnd(range.startContainer, span.end);
            applySelectionRangeInEditor(qlEditor, spanRange);
            insertInlineTextInEditor(qlEditor, span.inner);
          }
        } else {
          // Insert `` and position caret between the two backticks
          applySelectionRangeInEditor(qlEditor, range);
          insertInlineTextInEditor(qlEditor, '``');
          const moveCaretBetween = () => {
            try {
              const afterRange = getLiveRangeInEditor(qlEditor);
              if (
                afterRange &&
                afterRange.collapsed &&
                afterRange.startContainer.nodeType === 3 &&
                afterRange.startOffset >= 2 &&
                afterRange.startContainer.nodeValue.slice(afterRange.startOffset - 2, afterRange.startOffset) === '``'
              ) {
                afterRange.setStart(afterRange.startContainer, afterRange.startOffset - 1);
                afterRange.collapse(true);
                applySelectionRangeInEditor(qlEditor, afterRange);
              }
              syncCodeButtonsState(toolbar, rteContainer, qlEditor);
            } catch (_) {}
          };
          moveCaretBetween();
          setTimeout(moveCaretBetween, 20);
          return;
        }
      }

      setTimeout(() => {
        const updatedRange = getLiveRangeInEditor(qlEditor);
        if (updatedRange) rteLastRangeByEditor.set(qlEditor, updatedRange);
        syncCodeButtonsState(toolbar, rteContainer, qlEditor);
      }, 25);
    }

    function toggleRichTextCodeBlock(toolbar, rteContainer, qlEditor, capturedRange) {
      if (!qlEditor) return;

      // Path 1: Direct Quill API if exposed
      const quill = findQuillInstance(rteContainer, qlEditor);
      if (quill && typeof quill.format === 'function' && typeof quill.getFormat === 'function') {
        try {
          quill.focus();
          const fmt = quill.getFormat() || {};
          const nextState = !fmt['code-block'];
          quill.format('code-block', nextState, 'user');
          syncCodeButtonsState(toolbar, rteContainer, qlEditor);
          return;
        } catch (_) {}
      }

      // Path 2: LWC encapsulated Quill -> ShadowRoot-aware Range + synthetic paste
      let range = capturedRange || getLiveRangeInEditor(qlEditor);
      if (!range) {
        range = document.createRange();
        if (qlEditor.lastChild) {
          range.selectNodeContents(qlEditor.lastChild);
          range.collapse(false);
        } else {
          range.selectNodeContents(qlEditor);
          range.collapse(false);
        }
      }

      const activePre = findClosestInEditor(range.startContainer, 'pre', qlEditor);
      if (activePre) {
        // Unwrap existing <pre class="ql-syntax"> block back into normal <p> paragraphs
        const rawCode = (activePre.textContent || '')
          .replace(/\u200B/g, '')
          .replace(/\r\n|\r/g, '\n')
          .replace(/\n$/, '');
        const lines = rawCode.split('\n');
        const paragraphsHtml = lines
          .map((ln) => `<p>${escapeRteHtml(ln) || '<br>'}</p>`)
          .join('');

        const selectPreRange = document.createRange();
        if (activePre.nextSibling) {
          selectPreRange.setStart(activePre, 0);
          selectPreRange.setEnd(activePre.nextSibling, 0);
        } else {
          selectPreRange.selectNode(activePre);
        }
        applySelectionRangeInEditor(qlEditor, selectPreRange);
        dispatchSyntheticEditorPaste(qlEditor, paragraphsHtml, lines.join('\n'));
      } else {
        // Convert selection or current line into <pre class="ql-syntax" spellcheck="false">
        let codeText = '';
        const targetRange = range.cloneRange();

        if (!targetRange.collapsed) {
          const startBlock = findDirectEditorChild(targetRange.startContainer, qlEditor);
          const endBlock = findDirectEditorChild(targetRange.endContainer, qlEditor);
          if (startBlock && endBlock && startBlock !== endBlock) {
            targetRange.setStart(startBlock, 0);
            targetRange.setEnd(endBlock, endBlock.childNodes.length);
          }
          codeText = extractMultilineTextFromFragment(targetRange.cloneContents());
        } else {
          const curBlock = findDirectEditorChild(targetRange.startContainer, qlEditor);
          const blockText = curBlock ? (curBlock.textContent || '').replace(/\u200B/g, '') : '';
          if (curBlock && blockText.trim().length > 0) {
            targetRange.selectNodeContents(curBlock);
            codeText = blockText.replace(/\r\n|\r/g, '\n').replace(/\n$/, '');
          }
        }

        applySelectionRangeInEditor(qlEditor, targetRange);
        const escaped = codeText ? escapeRteHtml(codeText) : '&#8203;';
        const pasteHtml = `<pre class="ql-syntax" spellcheck="false">${escaped}</pre>`;
        dispatchSyntheticEditorPaste(qlEditor, pasteHtml, codeText || '\u200B');
      }

      setTimeout(() => {
        const updatedRange = getLiveRangeInEditor(qlEditor);
        if (updatedRange) rteLastRangeByEditor.set(qlEditor, updatedRange);
        syncCodeButtonsState(toolbar, rteContainer, qlEditor);
      }, 25);
    }

    function createRteToolbarButton(attrName, label, iconSvg, onActivate, qlEditor) {
      const li = document.createElement('li');
      li.className = 'sfe-rte-code-item';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.tabIndex = -1;
      btn.className = 'slds-button slds-button_icon-border-filled';
      btn.setAttribute(attrName, '1');
      btn.setAttribute('title', label);
      btn.setAttribute('aria-label', label);
      btn.setAttribute('aria-pressed', 'false');
      btn.innerHTML = `${iconSvg}<span class="slds-assistive-text">${label}</span>`;

      let mousedownRange = null;
      btn.addEventListener('mousedown', (e) => {
        mousedownRange = getLiveRangeInEditor(qlEditor);
        e.preventDefault();
        e.stopPropagation();
      });

      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const r = mousedownRange;
        mousedownRange = null;
        onActivate(r);
      });

      li.appendChild(btn);
      return li;
    }

    function compactRteToolbarFontPickers(toolbar) {
      if (!toolbar || !toolbar.querySelectorAll) return;
      try {
        const combos = Array.from(
          toolbar.querySelectorAll('lightning-combobox, .slds-rich-text-editor__select')
        );
        // Deduplicate if a lightning-combobox itself carries .slds-rich-text-editor__select
        const topCombos = combos.filter((el) => !combos.some((other) => other !== el && other.contains(el)));
        for (let i = 0; i < topCombos.length; i++) {
          const el = topCombos[i];
          const comboHost =
            (el.localName === 'lightning-combobox' ? el : el.querySelector?.('lightning-combobox')) || el;
          const hint = `${el.getAttribute('label') || ''} ${el.getAttribute('aria-label') || ''} ${el.className || ''} ${comboHost.getAttribute?.('label') || ''} ${comboHost.getAttribute?.('aria-label') || ''} ${comboHost.className || ''}`.toLowerCase();
          const isSize = hint.includes('size') || (i === 1 && topCombos.length >= 2 && !hint.includes('font'));
          const isFont = !isSize && (hint.includes('font') || i === 0);
          const attr = isSize ? 'data-sfe-rte-fontsize' : (isFont ? 'data-sfe-rte-fontfamily' : '');
          if (attr) {
            el.setAttribute(attr, '1');
            if (comboHost !== el) comboHost.setAttribute(attr, '1');
          }
          // Also mark inner shadow combobox trigger button so internal min-width yields cleanly
          const sr1 = comboHost.shadowRoot || comboHost._sfShadowRoot;
          if (sr1) {
            syncRteCodeToShadowRoot(sr1);
            const baseCombo = sr1.querySelector?.('lightning-base-combobox');
            const sr2 = baseCombo && (baseCombo.shadowRoot || baseCombo._sfShadowRoot);
            if (sr2) {
              syncRteCodeToShadowRoot(sr2);
              const btn = sr2.querySelector?.('button.slds-combobox__input');
              if (btn) btn.setAttribute('data-sfe-rte-compact-combo', '1');
            }
          }
        }
      } catch (_) {}
    }

    function markJoinedPreviousButtonSquare(prevLi) {
      if (!prevLi) return;
      prevLi.setAttribute('data-sfe-rte-prev-last', '1');
      try {
        const stateful = prevLi.querySelector?.('lightning-button-icon-stateful, lightning-button-icon');
        const sr = stateful && (stateful.shadowRoot || stateful._sfShadowRoot);
        if (sr) {
          syncRteCodeToShadowRoot(sr);
          const innerBtn = sr.querySelector?.('button');
          if (innerBtn) innerBtn.setAttribute('data-sfe-rte-joined-mid', '1');
        }
      } catch (_) {}
    }

    function enhanceRichTextEditorContainer(rteContainer) {
      if (!rteContainer || !rteContainer.querySelector) return;
      const toolbar = rteContainer.querySelector('.slds-rich-text-editor__toolbar, .ql-toolbar');
      const qlEditor = rteContainer.querySelector('.ql-editor');
      if (!toolbar || !qlEditor) return;
      if (toolbar.querySelector('.sfe-rte-code-item, .sfe-rte-code-group')) return;

      const hasNativeInlineCode = Boolean(
        toolbar.querySelector(
          '.ql-code:not([data-sfe-inline-code="1"]), button[title="Code" i]:not([data-sfe-inline-code="1"]), button[title="Inline Code" i]:not([data-sfe-inline-code="1"])'
        )
      );
      const hasNativeCodeBlock = Boolean(
        toolbar.querySelector(
          '.ql-code-block, .ql-code_block, button[title="Code snippet" i], button[title="Code Block" i]:not([data-sfe-code-block="1"])'
        )
      );
      if (hasNativeInlineCode && hasNativeCodeBlock) return;

      compactRteToolbarFontPickers(toolbar);

      const itemsToInsert = [];
      if (!hasNativeInlineCode) {
        itemsToInsert.push(
          createRteToolbarButton(
            'data-sfe-inline-code',
            'Inline Code',
            RTE_INLINE_CODE_ICON_SVG,
            (r) => toggleRichTextInlineCode(toolbar, rteContainer, qlEditor, r),
            qlEditor
          )
        );
      }

      if (!hasNativeCodeBlock) {
        itemsToInsert.push(
          createRteToolbarButton(
            'data-sfe-code-block',
            'Code Block',
            RTE_CODE_BLOCK_ICON_SVG,
            (r) => toggleRichTextCodeBlock(toolbar, rteContainer, qlEditor, r),
            qlEditor
          )
        );
      }

      // Append directly into the existing "Format text" ([ B | I | U | S ]) button group
      const formatTextGroup =
        toolbar.querySelector('ul.slds-button-group-list[aria-label="Format text" i]') ||
        toolbar.querySelector('li.ql-strike, li.ql-underline, [title="Strikethrough" i], [title="Bold" i]')?.closest('ul.slds-button-group-list');

      if (formatTextGroup) {
        const prevLastLi = formatTextGroup.lastElementChild;
        if (prevLastLi) {
          markJoinedPreviousButtonSquare(prevLastLi);
        }
        for (const li of itemsToInsert) {
          formatTextGroup.appendChild(li);
        }
      } else {
        const ul = document.createElement('ul');
        ul.className = 'slds-button-group-list sfe-rte-code-group';
        ul.setAttribute('role', 'presentation');
        ul.setAttribute('aria-label', 'Format code');
        for (const li of itemsToInsert) {
          ul.appendChild(li);
        }
        const groups = toolbar.querySelectorAll('ul.slds-button-group-list');
        if (groups.length > 0) {
          const anchorGroup = groups.length >= 2 ? groups[1] : groups[groups.length - 1];
          anchorGroup.insertAdjacentElement('afterend', ul);
        } else {
          toolbar.appendChild(ul);
        }
      }

      if (!rteBoundEditors.has(qlEditor)) {
        rteBoundEditors.add(qlEditor);
        const updateSelectionAndBtns = () => {
          const liveRange = getLiveRangeInEditor(qlEditor);
          if (liveRange) {
            rteLastRangeByEditor.set(qlEditor, liveRange);
          }
          syncCodeButtonsState(toolbar, rteContainer, qlEditor);
        };
        const tryAutoConvertTypedBackticks = () => {
          if (rteIsDispatchingSyntheticPaste || !useEditorInlineCodeBlots()) return;
          try {
            const live = getLiveRangeInEditor(qlEditor);
            if (!live || !live.collapsed || live.startContainer.nodeType !== 3) return;
            if (
              findClosestInEditor(live.startContainer, 'pre', qlEditor) ||
              findClosestInEditor(live.startContainer, 'code', qlEditor)
            ) {
              return;
            }
            const textBefore = (live.startContainer.nodeValue || '').slice(0, live.startOffset);
            if (!textBefore.endsWith('`')) return;
            const m = textBefore.match(/`([^`\r\n]{1,200})`$/);
            if (!m || !m[1] || !m[1].trim()) return;
            const startOff = live.startOffset - m[0].length;
            const replaceRange = document.createRange();
            replaceRange.setStart(live.startContainer, startOff);
            replaceRange.setEnd(live.startContainer, live.startOffset);
            applySelectionRangeInEditor(qlEditor, replaceRange);
            dispatchSyntheticEditorPaste(
              qlEditor,
              `<code>${escapeRteHtml(m[1])}</code><span>&#8203;</span>`,
              `${m[1]}\u200B`
            );
          } catch (_) {}
        };

        qlEditor.addEventListener('keyup', updateSelectionAndBtns);
        qlEditor.addEventListener('mouseup', updateSelectionAndBtns);
        qlEditor.addEventListener('focus', updateSelectionAndBtns);
        qlEditor.addEventListener('input', () => {
          tryAutoConvertTypedBackticks();
          updateSelectionAndBtns();
        });
        qlEditor.addEventListener(
          'paste',
          (e) => {
            if (rteIsDispatchingSyntheticPaste || !e.clipboardData) return;
            const { enabled, cfg } = getRteCodeSettings();
            if (!enabled || !cfg.inlineBacktickPills) return;
            try {
              const rawHtml = e.clipboardData.getData('text/html');
              const rawPlain = e.clipboardData.getData('text/plain') || '';
              if (useEditorInlineCodeBlots()) {
                // Convert `backtick` spans in pasted HTML/plain text into real inline <code> pills inside Quill
                if (rawHtml && rawHtml.includes('`')) {
                  const rewritten = convertBackticksToInlineCode(rawHtml);
                  if (rewritten !== rawHtml) {
                    e.preventDefault();
                    e.stopImmediatePropagation();
                    dispatchSyntheticEditorPaste(qlEditor, rewritten, rawPlain);
                  }
                } else if (!rawHtml && rawPlain && rawPlain.includes('`')) {
                  const escapedPlain = escapeRteHtml(rawPlain);
                  const converted = convertBackticksToInlineCode(escapedPlain);
                  if (converted !== escapedPlain) {
                    const htmlWrapped = converted
                      .replace(/\r\n|\r/g, '\n')
                      .split('\n')
                      .map((ln) => `<p>${ln || '<br>'}</p>`)
                      .join('');
                    e.preventDefault();
                    e.stopImmediatePropagation();
                    dispatchSyntheticEditorPaste(qlEditor, htmlWrapped, rawPlain);
                  }
                }
              } else if (rawHtml && /<code\b/i.test(rawHtml)) {
                // Save bridge is OFF -> convert pasted inline <code> into literal `backticks`
                const rewritten = convertInlineCodeToBackticks(rawHtml);
                if (rewritten !== rawHtml) {
                  e.preventDefault();
                  e.stopImmediatePropagation();
                  dispatchSyntheticEditorPaste(qlEditor, rewritten, rawPlain);
                }
              }
            } catch (_) {}
          },
          true
        );
      }
    }

    const RTE_PILL_CONTAINER_SELECTOR =
      '.forceChatterMessageSegments .feedBodyInner, .cuf-feedBodyText, .slds-post__content, .forceOutputRichText, .uiOutputRichText, .outputRichText, .slds-rich-text-editor__output, [part="formatted-rich-text"]';
    const RTE_PILL_SKIP_TAGS = new Set([
      'CODE',
      'PRE',
      'SCRIPT',
      'STYLE',
      'TEXTAREA',
      'INPUT',
      'NOSCRIPT',
      'SVG'
    ]);
    const RTE_PILL_BLOCK_TAGS = new Set([
      'P',
      'DIV',
      'LI',
      'UL',
      'OL',
      'TR',
      'TD',
      'TH',
      'TABLE',
      'BLOCKQUOTE',
      'H1',
      'H2',
      'H3',
      'H4',
      'H5',
      'H6',
      'SECTION',
      'ARTICLE',
      'HR',
      'BR'
    ]);

    function renderBacktickPillsInContainer(container) {
      if (!container || !container.isConnected) return;
      if (container.isContentEditable || container.closest?.('[contenteditable="true"], .ql-editor')) return;
      const fullTxt = container.textContent || '';
      const firstBt = fullTxt.indexOf('`');
      if (firstBt === -1 || fullTxt.indexOf('`', firstBt + 1) === -1) return;

      // Collect backtick positions grouped by inline runs (splitting at block boundaries and newlines)
      // so Salesforce Chatter auto-linked <a class="cuf-url"> domains inside `...` never break pairing!
      const runs = [];
      let currentRun = { ticks: [], charLen: 0 };

      const flushRun = () => {
        if (currentRun.ticks.length >= 2) {
          runs.push(currentRun);
        }
        currentRun = { ticks: [], charLen: 0 };
      };

      const walk = (node) => {
        if (!node) return;
        if (node.nodeType === 3) {
          const val = node.nodeValue || '';
          for (let i = 0; i < val.length; i++) {
            const ch = val[i];
            if (ch === '\n' || ch === '\r') {
              flushRun();
            } else {
              if (ch === '`') {
                currentRun.ticks.push({ node, offset: i, globalOffset: currentRun.charLen });
              }
              currentRun.charLen++;
            }
          }
          return;
        }
        if (node.nodeType !== 1) return;
        const tag = node.tagName;
        if (
          RTE_PILL_SKIP_TAGS.has(tag) ||
          node.isContentEditable ||
          node.classList?.contains('sfe-inline-code-pill') ||
          node.classList?.contains('forceChatterCodeSnippet')
        ) {
          return;
        }
        const isBlock = node !== container && RTE_PILL_BLOCK_TAGS.has(tag);
        if (isBlock) flushRun();
        for (let child = node.firstChild; child; child = child.nextSibling) {
          walk(child);
        }
        if (isBlock) flushRun();
      };

      walk(container);
      flushRun();

      for (const run of runs) {
        const pairs = [];
        let i = 0;
        while (i + 1 < run.ticks.length) {
          const open = run.ticks[i];
          const close = run.ticks[i + 1];
          const innerLen = close.globalOffset - open.globalOffset - 1;
          if (innerLen >= 1 && innerLen <= 200) {
            pairs.push([open, close]);
            i += 2;
          } else {
            i += 1;
          }
        }
        // Apply right-to-left so earlier text-node offsets stay valid
        for (let p = pairs.length - 1; p >= 0; p--) {
          const [open, close] = pairs[p];
          if (!open.node.isConnected || !close.node.isConnected) continue;
          try {
            const range = document.createRange();
            range.setStart(open.node, open.offset);
            range.setEnd(close.node, close.offset + 1);
            const raw = range.toString();
            const inner = raw.slice(1, -1);
            if (!inner || !inner.trim() || /[\r\n]/.test(inner)) continue;
            const pill = document.createElement('code');
            pill.className = 'sfe-inline-code-pill';
            pill.setAttribute('data-sfe-raw', raw);
            pill.textContent = inner;
            range.deleteContents();
            range.insertNode(pill);
          } catch (_) {}
        }
      }
    }

    function scanRootForRichTextEditors(root) {
      if (!root || !root.querySelectorAll) return;
      const { enabled, cfg } = getRteCodeSettings();
      if (!enabled) return;
      if (typeof ShadowRoot !== 'undefined' && root instanceof ShadowRoot) {
        rteKnownRoots.add(root);
        if (isNativeShadowRoot(root)) {
          syncRteCodeToShadowRoot(root);
        }
      }
      try {
        if (cfg.toolbarButtons) {
          const editors = root.querySelectorAll('.slds-rich-text-editor');
          for (const ed of editors) {
            enhanceRichTextEditorContainer(ed);
          }
        } else {
          cleanupRteToolbarArtifacts(root);
        }
        if (cfg.inlineBacktickPills) {
          const readContainers = root.querySelectorAll(RTE_PILL_CONTAINER_SELECTOR);
          for (const c of readContainers) {
            if (isInactiveModWorkspace(c)) continue;
            renderBacktickPillsInContainer(c);
          }
        } else {
          cleanupRtePillArtifacts(root);
        }
      } catch (_) {}
    }

    function forEachActiveRichTextRoot(visitor) {
      const visited = new WeakSet();
      const visit = (r) => {
        if (!r || visited.has(r)) return;
        visited.add(r);
        visitor(r);
      };

      visit(document);

      for (const sr of rteKnownRoots) {
        if (!sr || sr.host?.isConnected === false) {
          rteKnownRoots.delete(sr);
          continue;
        }
        visit(sr);
      }

      for (const sr of trackedShadowRoots) {
        if (!sr || sr.host?.isConnected === false) continue;
        const hostTag = sr.host?.localName || '';
        if (hostTag.includes('rich-text') || hostTag.includes('quill') || hostTag.includes('publisher')) {
          visit(sr);
        }
      }

      // Walk active DOM once to catch LWC Synthetic Shadow lightning-input-rich-text instances
      if (document.body) {
        const stack = [document.body];
        while (stack.length > 0) {
          let el = stack.pop();
          while (el) {
            const next = el.nextElementSibling;
            const tag = el.tagName;
            if (tag && !MOD_WALK_SKIP_TAGS.has(tag) && !isInactiveModWorkspace(el)) {
              const local = el.localName || '';
              if (local === 'lightning-input-rich-text') {
                patchLightningInputRichTextPrototype(el);
              }
              if (local.includes('-')) {
                const sr = el.shadowRoot || el._sfShadowRoot;
                if (sr && !visited.has(sr)) {
                  const isRichHost =
                    local === 'lightning-input-rich-text' ||
                    local === 'lightning-quill' ||
                    local === 'lightning-formatted-rich-text' ||
                    !MOD_LEAF_SHADOW_HOST_RE.test(local);
                  if (isRichHost) {
                    visit(sr);
                    if (sr.firstElementChild) stack.push(sr.firstElementChild);
                  }
                }
              }
              if (el.firstElementChild) {
                stack.push(el.firstElementChild);
              }
            }
            el = next;
          }
        }
      }
    }

    function refreshRichTextCodeBlocksUI() {
      if (!document.body || document.hidden) return;
      if (!isRichTextCodeBlocksEnabled()) {
        teardownRichTextCodeBlocksUI();
        return;
      }
      ensureRteCodeLightDomStyles();
      forEachActiveRichTextRoot((root) => {
        scanRootForRichTextEditors(root);
      });
    }

    function scheduleRichTextCodeBlocksScan(delayMs = 60) {
      if (rteScanTimer) return;
      rteScanTimer = setTimeout(() => {
        rteScanTimer = null;
        refreshRichTextCodeBlocksUI();
      }, delayMs);
    }

    function cleanupRtePillArtifacts(root) {
      if (!root || !root.querySelectorAll) return;
      try {
        root.querySelectorAll('code.sfe-inline-code-pill').forEach((pill) => {
          const raw = pill.getAttribute('data-sfe-raw') || ('`' + (pill.textContent || '') + '`');
          if (pill.parentNode) {
            pill.parentNode.replaceChild(document.createTextNode(raw), pill);
          }
        });
      } catch (_) {}
    }

    function cleanupRteToolbarArtifacts(root) {
      if (!root || !root.querySelectorAll) return;
      try {
        root.querySelectorAll('.sfe-rte-code-item, .sfe-rte-code-group').forEach((el) => el.remove());
        root.querySelectorAll('[data-sfe-rte-prev-last]').forEach((el) => el.removeAttribute('data-sfe-rte-prev-last'));
        root.querySelectorAll('[data-sfe-rte-joined-mid]').forEach((el) => el.removeAttribute('data-sfe-rte-joined-mid'));
        root.querySelectorAll('[data-sfe-rte-fontfamily]').forEach((el) => el.removeAttribute('data-sfe-rte-fontfamily'));
        root.querySelectorAll('[data-sfe-rte-fontsize]').forEach((el) => el.removeAttribute('data-sfe-rte-fontsize'));
        root.querySelectorAll('[data-sfe-rte-compact-combo]').forEach((el) => el.removeAttribute('data-sfe-rte-compact-combo'));
      } catch (_) {}
    }

    function cleanupRteRootArtifacts(root) {
      cleanupRtePillArtifacts(root);
      cleanupRteToolbarArtifacts(root);
    }

    function teardownRichTextCodeBlocksUI() {
      const st = document.getElementById('sfe-rte-code-styles');
      if (st) st.remove();
      syncRteCodeToAllShadowRoots({ modules: { richTextCodeBlocks: false } });
      cleanupRteRootArtifacts(document);
      for (const sr of trackedShadowRoots) {
        cleanupRteRootArtifacts(sr);
      }
      for (const sr of rteKnownRoots) {
        cleanupRteRootArtifacts(sr);
      }
    }

    function onRichTextShadowAttached(hostEl, shadowRoot) {
      if (!hostEl || !shadowRoot) return;
      const local = hostEl.localName || '';
      if (local === 'lightning-input-rich-text') {
        patchLightningInputRichTextPrototype(hostEl);
      }
      if (local.includes('rich-text') || local.includes('quill')) {
        rteKnownRoots.add(shadowRoot);
        if (isRichTextCodeBlocksEnabled()) {
          scheduleRichTextCodeBlocksScan(30);
        }
      }
    }

    function applyRichTextCodeBlocksSettings(s) {
      const enabled = Boolean(s && s.modules && s.modules.richTextCodeBlocks === true);
      syncRteCodeToAllShadowRoots(s);
      if (!enabled) {
        teardownRichTextCodeBlocksUI();
      } else {
        scheduleRichTextCodeBlocksScan(40);
      }
    }

    document.addEventListener(
      'focusin',
      (e) => {
        if (!isRichTextCodeBlocksEnabled()) return;
        try {
          const path = typeof e.composedPath === 'function' ? e.composedPath() : [e.target];
          for (const node of path) {
            if (!node) continue;
            if (node.nodeType === 1) {
              const local = node.localName || '';
              if (local === 'lightning-input-rich-text') {
                patchLightningInputRichTextPrototype(node);
                const sr = node.shadowRoot || node._sfShadowRoot;
                if (sr) scanRootForRichTextEditors(sr);
              } else if (node.classList && node.classList.contains('slds-rich-text-editor')) {
                enhanceRichTextEditorContainer(node);
              }
            } else if (typeof ShadowRoot !== 'undefined' && node instanceof ShadowRoot) {
              if (node.querySelector && node.querySelector('.slds-rich-text-editor')) {
                scanRootForRichTextEditors(node);
              }
            }
          }
        } catch (_) {}
      },
      true
    );

    document.addEventListener(
      'click',
      (e) => {
        if (!isRichTextCodeBlocksEnabled()) return;
        const target = e.target;
        if (!target || !target.closest) return;
        if (
          target.closest(
            '.test-id__inline-edit-trigger, button[name="Edit"], .slds-tabs_default__item, .slds-tabs_scoped__item'
          )
        ) {
          scheduleRichTextCodeBlocksScan(120);
        }
      },
      true
    );

    setInterval(() => {
      if (!document.hidden && isRichTextCodeBlocksEnabled()) {
        refreshRichTextCodeBlocksUI();
      }
    }, 2200);
    setTimeout(() => {
      if (isRichTextCodeBlocksEnabled()) {
        syncRteCodeToAllShadowRoots(cachedSettings || getEnhancerSettings());
        refreshRichTextCodeBlocksUI();
      }
    }, 550);

  console.log('[Salesforce Enhancer v1.8.2] Ready: Modular shortcuts, Quick Views, Rich Text Code Blocks, Knowledge Quick Attach, Turbo Mode, composable .sfe.json plugins, unified themes & loading animations.');
})();
