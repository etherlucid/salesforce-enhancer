(function () {
  'use strict';

  const api = typeof browser !== 'undefined' ? browser : chrome;
  const GIF_PARROT = api?.runtime?.getURL ? api.runtime.getURL('parrot.gif') : 'parrot.gif';
  const GIF_NYAN = api?.runtime?.getURL ? api.runtime.getURL('nyan.gif') : 'nyan.gif';
  const GIF_CAT = 'https://media.giphy.com/media/unQ3IJU2RG7DO/giphy.gif';
  const GIF_SPINNER = '';

  const PRESET_GIF_MAP = {
    parrot: GIF_PARROT,
    nyan: GIF_NYAN,
    cat: GIF_CAT,
    spinner: GIF_SPINNER,
    default: GIF_SPINNER
  };

  const SFEThemes = window.SFEThemes;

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

  let currentSettings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));

  // DOM Elements
  const navTabPlugins = document.getElementById('navTabPlugins');
  const navTabThemes = document.getElementById('navTabThemes');
  const viewPlugins = document.getElementById('viewPlugins');
  const viewThemes = document.getElementById('viewThemes');
  const pluginsActiveCountPill = document.getElementById('pluginsActiveCountPill');
  const themesActivePill = document.getElementById('themesActivePill');
  const txtSearchPlugins = document.getElementById('txtSearchPlugins');
  const btnGearSubtabs = document.getElementById('btnGearSubtabs');
  const btnGearRteCode = document.getElementById('btnGearRteCode');
  const btnGearKnowledge = document.getElementById('btnGearKnowledge');
  const btnGearTurbo = document.getElementById('btnGearTurbo');
  const btnGearLoading = document.getElementById('btnGearLoading');
  let subtabsSettingsOpen = false;
  let rteCodeSettingsOpen = false;
  let knowledgeSettingsOpen = false;
  let turboSettingsOpen = false;
  let loadingSettingsOpen = false;

  const chkModSubtabs = document.getElementById('chkModSubtabs');
  const chkHideAppName = document.getElementById('chkHideAppName');
  const chkKeybindsEnabled = document.getElementById('chkKeybindsEnabled');
  const btnOpenKeybinds = document.getElementById('btnOpenKeybinds');
  const subtabsHideAppNameRow = document.getElementById('subtabsHideAppNameRow');
  const chkModQuickViews = document.getElementById('chkModQuickViews');
  const chkModClipboardFix = document.getElementById('chkModClipboardFix');
  const chkModRichTextCodeBlocks = document.getElementById('chkModRichTextCodeBlocks');
  const rteCodeSettingsBody = document.getElementById('rteCodeSettingsBody');
  const chkRteToolbarButtons = document.getElementById('chkRteToolbarButtons');
  const chkRteBacktickPills = document.getElementById('chkRteBacktickPills');
  const chkRteChatterBridge = document.getElementById('chkRteChatterBridge');
  const chkModKnowledge = document.getElementById('chkModKnowledge');
  const knowledgeSettingsBody = document.getElementById('knowledgeSettingsBody');
  const chkKbNativeSearch = document.getElementById('chkKbNativeSearch');
  const chkKbArticleBtn = document.getElementById('chkKbArticleBtn');
  const chkModLinkInterceptor = document.getElementById('chkModLinkInterceptor');
  const chkModTurbo = document.getElementById('chkModTurbo');
  const turboSettingsBody = document.getElementById('turboSettingsBody');
  const chkTurboContainment = document.getElementById('chkTurboContainment');
  const chkTurboInstantUi = document.getElementById('chkTurboInstantUi');
  const chkTurboTelemetry = document.getElementById('chkTurboTelemetry');
  const chkTurboIdleGovernor = document.getElementById('chkTurboIdleGovernor');

  const installedModsList = document.getElementById('installedModsList');
  const btnImportModFile = document.getElementById('btnImportModFile');

  const txtSearchPopupThemes = document.getElementById('txtSearchPopupThemes');
  const btnPopupNewTheme = document.getElementById('btnPopupNewTheme');
  const btnPopupDisableTheme = document.getElementById('btnPopupDisableTheme');
  const popupThemesList = document.getElementById('popupThemesList');
  const chkApplyNavigation = document.getElementById('chkApplyNavigation');

  const chkModLoading = document.getElementById('chkModLoading');
  const loadingDesc = document.getElementById('loadingDesc');
  const loadingBody = document.getElementById('loadingBody');
  const presetGifCards = document.querySelectorAll('.gif-card');
  const loadingFileInput = document.getElementById('loadingFileInput');
  const previewBox = document.getElementById('previewBox');
  const previewImg = document.getElementById('previewImg');
  const previewEmpty = document.getElementById('previewEmpty');
  const cardCustomGif = document.getElementById('cardCustomGif');
  const customGifControls = document.getElementById('customGifControls');
  const txtCustomGifUrl = document.getElementById('txtCustomGifUrl');
  const btnOpenUploader = document.getElementById('btnOpenUploader');
  const chkRotate = document.getElementById('chkRotate');

  const btnReset = document.getElementById('btnReset');

  function normalizeLoadingUrl(url) {
    if (url === undefined || url === null) return GIF_PARROT;
    if (typeof url !== 'string') return GIF_PARROT;
    const trimmed = url.trim();
    if (!trimmed || trimmed === 'default') return GIF_SPINNER;
    if (trimmed.includes('//AUBzJ0') || trimmed.includes('ALMAAAAAABQUFP+0AP')) return GIF_PARROT;
    if (trimmed.includes('//AUBxJU') || trimmed.includes('ALMAAAAAABQUFP/Ilv')) return GIF_NYAN;
    if (trimmed.includes('PoQPU5fb') || trimmed.includes('AJEAAAAAAB4eHv')) return GIF_CAT;
    if (trimmed.includes('RIQPU5fb') || trimmed.includes('AJEAAAAAAAF20zi')) return GIF_SPINNER;
    const lower = trimmed.toLowerCase();
    if (lower.includes('parrot') || lower.includes('partyparrot')) return GIF_PARROT;
    if (lower.includes('nyan') || lower.includes('gifer')) return GIF_NYAN;
    if (lower.includes('cat') || lower.includes('giphy') || lower.includes('tenor')) return GIF_CAT;
    if (lower.includes('spinner') || lower === 'default') return GIF_SPINNER;
    return trimmed;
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

  function updateThemeColors(hex) {
    const contrast = getContrastColor(hex);
    document.documentElement.style.setProperty('--primary', hex);
    document.documentElement.style.setProperty('--primary-contrast', contrast);
  }

  function normalizeSettings(loaded) {
    if (!loaded || typeof loaded !== 'object') {
      return JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    }

    const res = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));

    if (loaded.modules && typeof loaded.modules === 'object') {
      res.modules.subtabs = loaded.modules.subtabs !== false;
      res.modules.quickViews = loaded.modules.quickViews !== false;
      res.modules.linkInterceptor = loaded.modules.linkInterceptor !== false;
      res.modules.clipboardFix = loaded.modules.clipboardFix !== false;
      res.modules.richTextCodeBlocks = loaded.modules.richTextCodeBlocks === true;
      res.modules.knowledgeQuickAttach = loaded.modules.knowledgeQuickAttach !== false;
      res.modules.turboMode = loaded.modules.turboMode === true;
      res.modules.inspectorMods = !!loaded.modules.inspectorMods;
      res.modules.loadingAnimation = loaded.modules.loadingAnimation === true;
    } else {
      res.modules.subtabs = true;
      res.modules.quickViews = true;
      res.modules.linkInterceptor = true;
      res.modules.clipboardFix = true;
      res.modules.richTextCodeBlocks = false;
      res.modules.knowledgeQuickAttach = true;
      res.modules.turboMode = false;
      res.modules.inspectorMods = false;
      res.modules.loadingAnimation = !!(loaded.loadingImage && loaded.loadingImage.enabled);
    }

    res.turbo = normalizeTurboSettings(loaded.turbo);
    res.knowledge = normalizeKnowledgeSettings(loaded.knowledge);
    res.rteCode = normalizeRteCodeSettings(loaded.rteCode);

    res.themes = SFEThemes.normalizeThemesConfig(loaded);
    res.modules.theming = Boolean(res.themes.activeThemeId);

    const rawImg = (loaded.loadingImage && loaded.loadingImage.url) || loaded.loadingUrl || '';
    res.loadingImage.url = normalizeLoadingUrl(rawImg);
    res.loadingImage.size = (loaded.loadingImage && loaded.loadingImage.size) || 64;
    res.loadingImage.rotate = !!(loaded.loadingImage && loaded.loadingImage.rotate);

    const hideAppName = loaded ? (loaded.hideAppName !== undefined ? !!loaded.hideAppName : (loaded.subtabs && loaded.subtabs.hideAppName !== undefined ? !!loaded.subtabs.hideAppName : false)) : false;
    res.hideAppName = hideAppName;
    res.subtabs = {
      hideAppName: hideAppName,
      keybinds: normalizeKeybinds(loaded.subtabs && loaded.subtabs.keybinds)
    };
    res.inspectorMods = {
      mods: Array.isArray(loaded.inspectorMods && loaded.inspectorMods.mods)
        ? loaded.inspectorMods.mods.filter((m) => m && typeof m === 'object' && m.id && m.target)
        : []
    };

    return res;
  }

  function loadSettings() {
    const api = typeof browser !== 'undefined' ? browser : chrome;
    if (!api || !api.storage || !api.storage.local) {
      updateUI();
      return;
    }

    let loadedOnce = false;
    const applyLoaded = (res) => {
      if (loadedOnce) return;
      loadedOnce = true;
      const loaded = res?.sf_enhancer_settings || res?.sf_appearance_settings;
      currentSettings = normalizeSettings(loaded);
      updateUI();
    };

    try {
      const p = api.storage.local.get(['sf_enhancer_settings', 'sf_appearance_settings'], (res) => {
        applyLoaded(res);
      });
      if (p && typeof p.then === 'function') {
        p.then(applyLoaded).catch(() => {
          if (!loadedOnce) updateUI();
        });
      }
    } catch (_) {
      if (!loadedOnce) updateUI();
    }
  }

  function updateUI() {
    // 1. Subtabs plugin
    const isSubtabsEnabled = currentSettings.modules.subtabs !== false;
    chkModSubtabs.checked = isSubtabsEnabled;
    if (chkHideAppName) {
      chkHideAppName.checked = !!(currentSettings.subtabs?.hideAppName || currentSettings.hideAppName);
    }
    if (chkKeybindsEnabled) {
      chkKeybindsEnabled.checked = currentSettings.subtabs?.keybinds?.enabled !== false;
    }
    if (subtabsHideAppNameRow) {
      subtabsHideAppNameRow.classList.toggle('is-disabled', !subtabsSettingsOpen);
    }
    if (btnGearSubtabs) {
      btnGearSubtabs.classList.toggle('active', subtabsSettingsOpen);
    }

    // 2. Quick Views plugin
    chkModQuickViews.checked = currentSettings.modules.quickViews !== false;

    // 2a. Clipboard Fix plugin
    if (chkModClipboardFix) {
      chkModClipboardFix.checked = currentSettings.modules.clipboardFix !== false;
    }

    // 2a-2. Rich Text Code Blocks plugin
    currentSettings.rteCode = normalizeRteCodeSettings(currentSettings.rteCode);
    if (chkModRichTextCodeBlocks) {
      chkModRichTextCodeBlocks.checked = currentSettings.modules.richTextCodeBlocks === true;
    }
    if (chkRteToolbarButtons) {
      chkRteToolbarButtons.checked = currentSettings.rteCode.toolbarButtons !== false;
    }
    if (chkRteBacktickPills) {
      chkRteBacktickPills.checked = currentSettings.rteCode.inlineBacktickPills !== false;
    }
    if (chkRteChatterBridge) {
      chkRteChatterBridge.checked = currentSettings.rteCode.chatterSaveBridge !== false;
    }
    if (rteCodeSettingsBody) {
      rteCodeSettingsBody.classList.toggle('is-disabled', !rteCodeSettingsOpen);
    }
    if (btnGearRteCode) {
      btnGearRteCode.classList.toggle('active', rteCodeSettingsOpen);
    }

    // 2b. Link Interceptor plugin
    if (chkModLinkInterceptor) {
      chkModLinkInterceptor.checked = currentSettings.modules.linkInterceptor !== false;
    }

    // 2b-2. Turbo Mode plugin
    currentSettings.turbo = normalizeTurboSettings(currentSettings.turbo);
    if (chkModTurbo) {
      chkModTurbo.checked = currentSettings.modules.turboMode === true;
    }
    currentSettings.knowledge = normalizeKnowledgeSettings(currentSettings.knowledge);
    if (chkModKnowledge) {
      chkModKnowledge.checked = currentSettings.modules.knowledgeQuickAttach !== false;
    }
    if (chkKbNativeSearch) {
      chkKbNativeSearch.checked = currentSettings.knowledge.enhanceNativeSearch !== false;
    }
    if (chkKbArticleBtn) {
      chkKbArticleBtn.checked = currentSettings.knowledge.articlePageButton !== false;
    }
    if (knowledgeSettingsBody) {
      knowledgeSettingsBody.classList.toggle('is-disabled', !knowledgeSettingsOpen);
    }
    if (btnGearKnowledge) {
      btnGearKnowledge.classList.toggle('active', knowledgeSettingsOpen);
    }
    if (chkTurboContainment) {
      chkTurboContainment.checked = currentSettings.turbo.workspaceContainment !== false;
    }
    if (chkTurboInstantUi) {
      chkTurboInstantUi.checked = currentSettings.turbo.instantUi !== false;
    }
    if (chkTurboTelemetry) {
      chkTurboTelemetry.checked = currentSettings.turbo.blockTelemetry !== false;
    }
    if (chkTurboIdleGovernor) {
      chkTurboIdleGovernor.checked = currentSettings.turbo.idleGovernor !== false;
    }
    if (turboSettingsBody) {
      turboSettingsBody.classList.toggle('is-disabled', !turboSettingsOpen);
    }
    if (btnGearTurbo) {
      btnGearTurbo.classList.toggle('active', turboSettingsOpen);
    }

    // 2c. Custom Imported Plugins
    renderInstalledModsList();

    // 3. Unified Themes catalog
    currentSettings.themes = SFEThemes.normalizeThemesConfig(currentSettings);
    currentSettings.modules.theming = Boolean(currentSettings.themes.activeThemeId);
    const activeTheme = SFEThemes.resolveActiveTheme(currentSettings);

    if (themesActivePill) {
      themesActivePill.style.display = activeTheme ? 'inline-block' : 'none';
    }
    if (btnPopupDisableTheme) {
      btnPopupDisableTheme.style.display = activeTheme ? 'inline-flex' : 'none';
    }
    updateThemeColors(activeTheme ? activeTheme.accent : '#0176d3');
    if (chkApplyNavigation) {
      chkApplyNavigation.checked = currentSettings.themes.applyToNavigation !== false;
    }
    renderPopupThemesList();

    // 4. Built-in Loading Animation plugin
    const isLoadingEnabled = currentSettings.modules.loadingAnimation === true;
    chkModLoading.checked = isLoadingEnabled;
    if (loadingBody) {
      loadingBody.classList.toggle('is-disabled', !loadingSettingsOpen);
    }
    if (btnGearLoading) {
      btnGearLoading.classList.toggle('active', loadingSettingsOpen);
    }

    // Update active plugins badge count
    if (pluginsActiveCountPill) {
      const mods = (currentSettings.inspectorMods && Array.isArray(currentSettings.inspectorMods.mods))
        ? currentSettings.inspectorMods.mods
        : [];
      const activeCustomCount = mods.filter((m) => m && m.enabled !== false && m.schemaVersion === 2).length;
      const activeBuiltInCount =
        (currentSettings.modules.subtabs !== false ? 1 : 0) +
        (currentSettings.modules.linkInterceptor !== false ? 1 : 0) +
        (currentSettings.modules.quickViews !== false ? 1 : 0) +
        (currentSettings.modules.clipboardFix !== false ? 1 : 0) +
        (currentSettings.modules.richTextCodeBlocks === true ? 1 : 0) +
        (currentSettings.modules.knowledgeQuickAttach !== false ? 1 : 0) +
        (currentSettings.modules.turboMode === true ? 1 : 0) +
        (currentSettings.modules.loadingAnimation === true ? 1 : 0);
      pluginsActiveCountPill.textContent = String(activeBuiltInCount + activeCustomCount);
    }

    const currentUrl = (currentSettings.loadingImage.url || '').trim();
    const isPresetParrot = currentUrl === GIF_PARROT || currentUrl === 'parrot.gif' || currentUrl.includes('parrot.gif');
    const isPresetNyan = currentUrl === GIF_NYAN || currentUrl === 'nyan.gif' || currentUrl.includes('nyan.gif') || currentUrl.includes('PYh.gif');
    const isDefault = !currentUrl || currentUrl === GIF_SPINNER;
    const isCustom = !isPresetParrot && !isPresetNyan && !isDefault;

    presetGifCards.forEach((card) => {
      const presetKey = card.dataset.preset;
      if (presetKey === 'spinner') {
        card.classList.toggle('active', isDefault);
      } else if (presetKey === 'parrot') {
        card.classList.toggle('active', isPresetParrot);
      } else if (presetKey === 'nyan') {
        card.classList.toggle('active', isPresetNyan);
      } else if (presetKey === 'custom') {
        card.classList.toggle('active', isCustom);
        const thumb = card.querySelector('#customCardThumb');
        const icon = card.querySelector('#customCardIcon');
        if (thumb && icon) {
          if (isCustom && currentUrl) {
            thumb.src = currentUrl;
            thumb.style.display = 'block';
            icon.style.display = 'none';
          } else {
            thumb.src = '';
            thumb.style.display = 'none';
            icon.style.display = 'flex';
          }
        }
      }
    });

    if (customGifControls) {
      customGifControls.style.display = isCustom ? 'block' : 'none';
      if (txtCustomGifUrl && isCustom) {
        if (!currentUrl.startsWith('data:')) {
          txtCustomGifUrl.value = currentUrl;
          txtCustomGifUrl.placeholder = 'Paste image/GIF URL...';
        } else {
          txtCustomGifUrl.value = '';
          txtCustomGifUrl.placeholder = 'Custom image uploaded';
        }
      }
    }

    if (previewBox) {
      previewBox.style.display = isCustom ? 'flex' : 'none';
    }

    chkRotate.checked = !!currentSettings.loadingImage.rotate;
    updatePreview();
  }

  function updatePreview() {
    const isEnabled = currentSettings.modules.loadingAnimation === true;
    const url = (currentSettings.loadingImage.url || '').trim();
    if (isEnabled && url) {
      previewImg.src = url;
      previewImg.style.display = 'block';
      previewEmpty.style.display = 'none';
      if (currentSettings.loadingImage.rotate) {
        previewImg.style.animation = 'spin 1.2s linear infinite';
      } else {
        previewImg.style.animation = 'none';
      }
    } else {
      previewImg.src = '';
      previewImg.style.display = 'none';
      previewEmpty.style.display = 'block';
    }
  }

  // Real-time Auto-Save & Broadcast (debounced to eliminate lag during rapid clicks or drags)
  let saveDebounceTimer = null;
  const THEME_SWITCH_MIN_MS = 220;
  let nextThemeSaveAt = 0;
  let pendingThemeSaveTimer = null;

  function saveAndApply(immediate = false) {
    if (saveDebounceTimer) {
      clearTimeout(saveDebounceTimer);
      saveDebounceTimer = null;
    }

    const executeSave = () => {
      saveDebounceTimer = null;
      if (pendingThemeSaveTimer !== null) {
        clearTimeout(pendingThemeSaveTimer);
        pendingThemeSaveTimer = null;
      }
      const api = typeof browser !== 'undefined' ? browser : chrome;
      if (!api || !api.storage || !api.storage.local) return;

      currentSettings.themes = SFEThemes.normalizeThemesConfig(currentSettings);
      currentSettings.modules.theming = Boolean(currentSettings.themes.activeThemeId);
      const activeTheme = SFEThemes.resolveActiveTheme(currentSettings);

      const payload = {
        sf_enhancer_settings: currentSettings,
        // Backward-compatibility mirror for synchronous in-page readers
        sf_appearance_settings: {
          version: '1.8.2',
          themes: currentSettings.themes,
          accentColor: activeTheme ? activeTheme.accent : '#0176d3',
          isDarkMode: Boolean(activeTheme && activeTheme.isDark),
          applyToSalesforce: Boolean(activeTheme && currentSettings.themes.applyToNavigation !== false),
          modules: currentSettings.modules,
          subtabs: currentSettings.subtabs,
          turbo: currentSettings.turbo,
          knowledge: currentSettings.knowledge,
          rteCode: currentSettings.rteCode,
          hideAppName: currentSettings.hideAppName,
          inspectorMods: currentSettings.inspectorMods,
          loadingImage: {
            enabled: currentSettings.modules.loadingAnimation,
            url: currentSettings.loadingImage.url,
            size: currentSettings.loadingImage.size,
            rotate: currentSettings.loadingImage.rotate
          }
        }
      };

      const broadcast = () => {
        try {
          if (api.tabs && api.tabs.query) {
            api.tabs.query({}, (tabs) => {
              if (tabs && tabs.length) {
                tabs.forEach((tab) => {
                  if (tab && tab.id) {
                    try {
                      const p = api.tabs.sendMessage(tab.id, {
                        action: 'applyEnhancerSettings',
                        settings: currentSettings
                      });
                      if (p && typeof p.catch === 'function') p.catch(() => {});
                    } catch (_) {}
                  }
                });
              }
            });
          }
        } catch (_) {}
      };

      try {
        const p = api.storage.local.set(payload, broadcast);
        if (p && typeof p.then === 'function') {
          p.then(broadcast).catch(broadcast);
        }
      } catch (_) {
        broadcast();
      }
    };

    if (immediate) {
      executeSave();
    } else {
      saveDebounceTimer = setTimeout(executeSave, 35);
    }
  }

  function flushPendingThemeSave() {
    if (pendingThemeSaveTimer !== null) {
      clearTimeout(pendingThemeSaveTimer);
      pendingThemeSaveTimer = null;
      nextThemeSaveAt = Date.now() + THEME_SWITCH_MIN_MS;
      saveAndApply(true);
    }
  }

  function saveThemeThrottled() {
    const now = Date.now();
    if (pendingThemeSaveTimer !== null) {
      clearTimeout(pendingThemeSaveTimer);
      pendingThemeSaveTimer = null;
    }
    if (now >= nextThemeSaveAt) {
      nextThemeSaveAt = now + THEME_SWITCH_MIN_MS;
      saveAndApply(true);
    } else {
      pendingThemeSaveTimer = setTimeout(() => {
        pendingThemeSaveTimer = null;
        nextThemeSaveAt = Date.now() + THEME_SWITCH_MIN_MS;
        saveAndApply(true);
      }, Math.max(16, nextThemeSaveAt - now));
    }
  }

  window.addEventListener('pagehide', flushPendingThemeSave);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushPendingThemeSave();
  });

  // Event Listeners (apply immediately on change)

  chkModSubtabs.addEventListener('change', (e) => {
    currentSettings.modules.subtabs = e.target.checked;
    updateUI();
    saveAndApply();
  });

  if (chkHideAppName) {
    chkHideAppName.addEventListener('change', (e) => {
      const val = e.target.checked;
      if (!currentSettings.subtabs) currentSettings.subtabs = { keybinds: Object.assign({}, DEFAULT_KEYBINDS) };
      currentSettings.subtabs.hideAppName = val;
      currentSettings.hideAppName = val;
      saveAndApply();
    });
  }

  if (chkKeybindsEnabled) {
    chkKeybindsEnabled.addEventListener('change', (e) => {
      if (!currentSettings.subtabs) currentSettings.subtabs = {};
      currentSettings.subtabs.keybinds = normalizeKeybinds(currentSettings.subtabs.keybinds);
      currentSettings.subtabs.keybinds.enabled = e.target.checked;
      saveAndApply();
    });
  }

  if (btnOpenKeybinds) {
    btnOpenKeybinds.addEventListener('click', () => {
      openExtensionTab('page=keybinds');
    });
  }

  chkModQuickViews.addEventListener('change', (e) => {
    currentSettings.modules.quickViews = e.target.checked;
    updateUI();
    saveAndApply();
  });

  if (chkModClipboardFix) {
    chkModClipboardFix.addEventListener('change', (e) => {
      currentSettings.modules.clipboardFix = e.target.checked;
      updateUI();
      saveAndApply();
    });
  }

  if (chkModRichTextCodeBlocks) {
    chkModRichTextCodeBlocks.addEventListener('change', (e) => {
      currentSettings.modules.richTextCodeBlocks = e.target.checked;
      updateUI();
      saveAndApply();
    });
  }

  const bindRteCodeSubOption = (chk, key) => {
    if (!chk) return;
    chk.addEventListener('change', (e) => {
      currentSettings.rteCode = normalizeRteCodeSettings(currentSettings.rteCode);
      currentSettings.rteCode[key] = e.target.checked;
      saveAndApply();
    });
  };
  bindRteCodeSubOption(chkRteToolbarButtons, 'toolbarButtons');
  bindRteCodeSubOption(chkRteBacktickPills, 'inlineBacktickPills');
  bindRteCodeSubOption(chkRteChatterBridge, 'chatterSaveBridge');

  if (chkModKnowledge) {
    chkModKnowledge.addEventListener('change', (e) => {
      currentSettings.modules.knowledgeQuickAttach = e.target.checked;
      updateUI();
      saveAndApply();
    });
  }

  const bindKnowledgeSubOption = (chk, key) => {
    if (!chk) return;
    chk.addEventListener('change', (e) => {
      currentSettings.knowledge = normalizeKnowledgeSettings(currentSettings.knowledge);
      currentSettings.knowledge[key] = e.target.checked;
      saveAndApply();
    });
  };
  bindKnowledgeSubOption(chkKbNativeSearch, 'enhanceNativeSearch');
  bindKnowledgeSubOption(chkKbArticleBtn, 'articlePageButton');

  if (chkModLinkInterceptor) {
    chkModLinkInterceptor.addEventListener('change', (e) => {
      currentSettings.modules.linkInterceptor = e.target.checked;
      updateUI();
      saveAndApply();
    });
  }

  if (chkModTurbo) {
    chkModTurbo.addEventListener('change', (e) => {
      currentSettings.modules.turboMode = e.target.checked;
      updateUI();
      saveAndApply();
    });
  }

  const bindTurboSubOption = (chk, key) => {
    if (!chk) return;
    chk.addEventListener('change', (e) => {
      currentSettings.turbo = normalizeTurboSettings(currentSettings.turbo);
      currentSettings.turbo[key] = e.target.checked;
      saveAndApply();
    });
  };
  bindTurboSubOption(chkTurboContainment, 'workspaceContainment');
  bindTurboSubOption(chkTurboInstantUi, 'instantUi');
  bindTurboSubOption(chkTurboTelemetry, 'blockTelemetry');
  bindTurboSubOption(chkTurboIdleGovernor, 'idleGovernor');

  function escapePopupHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showModStatus(msg, isError = false) {
    if (!modStatusMsg) return;
    if (!msg) {
      modStatusMsg.textContent = '';
      modStatusMsg.className = 'mod-status-msg';
      return;
    }
    modStatusMsg.textContent = msg;
    modStatusMsg.className = 'mod-status-msg ' + (isError ? 'error' : 'success');
  }

  function validateAndNormalizeModObject(rawMod) {
    if (!rawMod || typeof rawMod !== 'object' || Array.isArray(rawMod)) {
      throw new Error('Plugin must be a JSON object.');
    }
    if (rawMod.schemaVersion === 1 || (!rawMod.schemaVersion && rawMod.pipeline)) {
      throw new Error('Legacy schemaVersion 1 (.mod.json) is not supported in v1.4.0. Migrate to schemaVersion 2 (.sfe.json).');
    }
    if (rawMod.schemaVersion !== 2) {
      throw new Error('Plugin JSON requires "schemaVersion": 2.');
    }
    const id = String(rawMod.id || '').trim();
    const name = String(rawMod.name || '').trim();
    if (!id || !name) {
      throw new Error('Plugin JSON requires "id" and "name".');
    }
    if (!rawMod.target || typeof rawMod.target !== 'object' || !rawMod.target.keyPrefix || !rawMod.target.objectApiName) {
      throw new Error('Plugin JSON requires "target.objectApiName" and "target.keyPrefix".');
    }
    if (!Array.isArray(rawMod.data) || rawMod.data.length === 0) {
      throw new Error('Plugin JSON requires a non-empty "data" array.');
    }
    if (!rawMod.view || typeof rawMod.view !== 'object' || Array.isArray(rawMod.view)) {
      throw new Error('Plugin JSON requires a "view" object.');
    }
    const hasViewBlocks = Object.values(rawMod.view).some((v) => Array.isArray(v) && v.length > 0);
    if (!hasViewBlocks) {
      throw new Error('Plugin "view" requires at least one non-empty block array.');
    }
    return Object.assign({}, rawMod, {
      schemaVersion: 2,
      id,
      name,
      version: String(rawMod.version || '1.0.0'),
      enabled: rawMod.enabled !== false
    });
  }

  function installModsFromParsedJson(parsed) {
    const incoming = Array.isArray(parsed)
      ? parsed
      : parsed && Array.isArray(parsed.mods)
      ? parsed.mods
      : [parsed];
    if (!incoming.length) {
      throw new Error('No mod definitions found in JSON.');
    }
    const validated = incoming.map(validateAndNormalizeModObject);
    if (!currentSettings.inspectorMods || !Array.isArray(currentSettings.inspectorMods.mods)) {
      currentSettings.inspectorMods = { mods: [] };
    }
    for (const mod of validated) {
      const idx = currentSettings.inspectorMods.mods.findIndex((m) => m.id === mod.id);
      if (idx >= 0) {
        currentSettings.inspectorMods.mods[idx] = mod;
      } else {
        currentSettings.inspectorMods.mods.push(mod);
      }
    }
    currentSettings.modules.inspectorMods = true;
    updateUI();
    saveAndApply(true);
    return validated;
  }

  function applyPluginSearchFilter() {
    if (!viewPlugins) return;
    const q = (txtSearchPlugins ? txtSearchPlugins.value : '').trim().toLowerCase();
    viewPlugins.querySelectorAll('.plugin-card').forEach((card) => {
      if (!q) {
        card.style.display = '';
        return;
      }
      const hay = `${card.dataset.pluginSearch || ''} ${card.textContent || ''}`.toLowerCase();
      card.style.display = hay.includes(q) ? '' : 'none';
    });
  }

  function renderInstalledModsList() {
    if (!installedModsList) return;
    const mods = (currentSettings.inspectorMods && Array.isArray(currentSettings.inspectorMods.mods))
      ? currentSettings.inspectorMods.mods
      : [];

    currentSettings.modules.inspectorMods = mods.some((m) => m && m.enabled !== false && m.schemaVersion === 2);

    if (!mods.length) {
      installedModsList.innerHTML = '';
      applyPluginSearchFilter();
      return;
    }

    installedModsList.innerHTML = mods
      .map((mod) => {
        const targetObj = (mod.target && mod.target.objectApiName) || 'Record';
        const keyPrefix = (mod.target && mod.target.keyPrefix) || '';
        const isV2 = mod.schemaVersion === 2;
        const isEnabled = isV2 && mod.enabled !== false;
        return `
          <div class="module-card plugin-card" data-mod-id="${escapePopupHtml(mod.id)}" data-plugin-search="${escapePopupHtml(
          `${mod.name} ${targetObj} ${keyPrefix} ${mod.description || ''}`
        )}">
            <div class="module-header">
              <div>
                <div class="module-title-group">
                  <span class="module-title">${escapePopupHtml(mod.name)}</span>
                  <span class="mod-item-tag">${escapePopupHtml(targetObj)}${
          keyPrefix ? ` (${escapePopupHtml(keyPrefix)})` : ''
        }</span>
                  ${!isV2 ? `<span class="mod-item-tag" style="background:#fef3c7; color:#92400e; border-color:#f59e0b;">Legacy v1</span>` : ''}
                </div>
                ${
                  mod.description
                    ? `<div class="module-desc">${escapePopupHtml(mod.description)}</div>`
                    : ''
                }
              </div>
              <div class="module-controls">
                <button type="button" class="plugin-gear-btn mod-item-edit" data-mod-id="${escapePopupHtml(
                  mod.id
                )}" title="Plugin Settings / JSON">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                </button>
                <button type="button" class="plugin-gear-btn danger mod-item-remove" data-mod-id="${escapePopupHtml(
                  mod.id
                )}" title="Remove Plugin">✕</button>
                <label class="switch">
                  <input type="checkbox" class="mod-item-toggle" data-mod-id="${escapePopupHtml(mod.id)}" ${
          isEnabled ? 'checked' : ''
        } ${!isV2 ? 'disabled' : ''}>
                  <span class="slider"></span>
                </label>
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    installedModsList.querySelectorAll('.mod-item-toggle').forEach((chk) => {
      chk.addEventListener('change', (e) => {
        const modId = chk.dataset.modId;
        const target = currentSettings.inspectorMods?.mods?.find((m) => m.id === modId);
        if (target) {
          target.enabled = e.target.checked;
          currentSettings.modules.inspectorMods = currentSettings.inspectorMods.mods.some((m) => m && m.enabled !== false);
          updateUI();
          saveAndApply(true);
        }
      });
    });

    installedModsList.querySelectorAll('.mod-item-edit').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modId = btn.dataset.modId || '';
        openExtensionTab(`page=import-plugin${modId ? `&edit=${encodeURIComponent(modId)}` : ''}`);
      });
    });

    installedModsList.querySelectorAll('.mod-item-remove').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modId = btn.dataset.modId;
        if (!currentSettings.inspectorMods || !Array.isArray(currentSettings.inspectorMods.mods)) return;
        currentSettings.inspectorMods.mods = currentSettings.inspectorMods.mods.filter((m) => m.id !== modId);
        currentSettings.modules.inspectorMods = currentSettings.inspectorMods.mods.some((m) => m && m.enabled !== false);
        updateUI();
        saveAndApply(true);
      });
    });

    applyPluginSearchFilter();
  }

  function openExtensionTab(query) {
    const rel = query ? `uploader.html?${query}` : 'uploader.html';
    const targetUrl = api?.runtime?.getURL ? api.runtime.getURL(rel) : rel;
    try {
      if (api?.tabs && api.tabs.create) {
        api.tabs.create({ url: targetUrl });
        return;
      }
    } catch (_) {}
    window.open(targetUrl, '_blank');
  }

  if (navTabPlugins && navTabThemes && viewPlugins && viewThemes) {
    navTabPlugins.addEventListener('click', () => {
      navTabPlugins.classList.add('active');
      navTabThemes.classList.remove('active');
      viewPlugins.style.display = 'block';
      viewThemes.style.display = 'none';
    });
    navTabThemes.addEventListener('click', () => {
      navTabThemes.classList.add('active');
      navTabPlugins.classList.remove('active');
      viewThemes.style.display = 'block';
      viewPlugins.style.display = 'none';
    });
  }

  if (txtSearchPlugins) {
    txtSearchPlugins.addEventListener('input', applyPluginSearchFilter);
  }

  if (btnGearSubtabs) {
    btnGearSubtabs.addEventListener('click', () => {
      subtabsSettingsOpen = !subtabsSettingsOpen;
      updateUI();
    });
  }

  if (btnGearRteCode) {
    btnGearRteCode.addEventListener('click', () => {
      rteCodeSettingsOpen = !rteCodeSettingsOpen;
      updateUI();
    });
  }

  if (btnGearKnowledge) {
    btnGearKnowledge.addEventListener('click', () => {
      knowledgeSettingsOpen = !knowledgeSettingsOpen;
      updateUI();
    });
  }

  if (btnGearTurbo) {
    btnGearTurbo.addEventListener('click', () => {
      turboSettingsOpen = !turboSettingsOpen;
      updateUI();
    });
  }

  if (btnGearLoading) {
    btnGearLoading.addEventListener('click', () => {
      loadingSettingsOpen = !loadingSettingsOpen;
      updateUI();
    });
  }

  if (btnImportModFile) {
    btnImportModFile.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openExtensionTab('page=import-plugin');
    });
  }

  function renderPopupThemesList() {
    if (!popupThemesList) return;
    currentSettings.themes = SFEThemes.normalizeThemesConfig(currentSettings);
    const activeId = currentSettings.themes.activeThemeId;
    const customList = currentSettings.themes.customThemes || [];
    const unified = [...customList, ...SFEThemes.BUILTIN_THEMES];
    const query = (txtSearchPopupThemes ? txtSearchPopupThemes.value : '').trim().toLowerCase();

    const visible = unified.filter((t) => {
      if (!query) return true;
      const hay = `${t.name} ${t.id} ${t.mode} ${t.description || ''}`.toLowerCase();
      return hay.includes(query);
    });

    if (!visible.length) {
      popupThemesList.innerHTML =
        '<div class="mod-empty">No themes match your search. Click "+ New Theme" to create one.</div>';
      return;
    }

    popupThemesList.innerHTML = visible
      .map((theme) => {
        const enriched = SFEThemes.enrichThemeTokens(theme);
        const isActive = theme.id === activeId;
        const isBuiltin = !!theme.builtin;
        const modeLabel = theme.mode === 'dark' ? 'Dark' : theme.mode === 'light' ? 'Light' : 'Accent';

        return `
          <div class="module-card popup-theme-card ${isActive ? 'is-active-theme' : ''}" data-theme-id="${escapePopupHtml(theme.id)}">
            <div class="module-header">
              <div style="min-width:0;">
                <div class="module-title-group">
                  <span class="popup-palette-dots" title="${escapePopupHtml(theme.name)}">
                    <span style="background:${escapePopupHtml(enriched.bg)};"></span>
                    <span style="background:${escapePopupHtml(enriched.surface)};"></span>
                    <span style="background:${escapePopupHtml(enriched.accent)};"></span>
                    <span style="background:${escapePopupHtml(enriched.link)};"></span>
                  </span>
                  <span class="module-title">${escapePopupHtml(theme.name)}</span>
                  <span class="mod-item-tag">${isBuiltin ? 'Built-in' : 'Custom'}</span>
                  <span class="mod-item-tag">${modeLabel}</span>
                </div>
                ${theme.description ? `<div class="module-desc">${escapePopupHtml(theme.description)}</div>` : ''}
              </div>
              <div class="module-controls">
                ${
                  !isBuiltin
                    ? `
                      <button type="button" class="plugin-gear-btn popup-theme-edit" data-theme-id="${escapePopupHtml(theme.id)}" title="Edit in Theme Studio">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                      </button>
                      <button type="button" class="plugin-gear-btn danger popup-theme-remove" data-theme-id="${escapePopupHtml(theme.id)}" title="Delete Custom Theme">✕</button>
                    `
                    : ''
                }
                <label class="switch" title="${isActive ? 'Disable theme (Native Salesforce)' : 'Activate theme'}">
                  <input type="checkbox" class="popup-theme-toggle" data-theme-id="${escapePopupHtml(theme.id)}" ${isActive ? 'checked' : ''}>
                  <span class="slider"></span>
                </label>
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    popupThemesList.querySelectorAll('.popup-theme-toggle').forEach((chk) => {
      chk.addEventListener('change', (e) => {
        const themeId = chk.dataset.themeId;
        currentSettings.themes.activeThemeId = e.target.checked ? themeId : null;
        currentSettings.modules.theming = Boolean(currentSettings.themes.activeThemeId);
        updateUI();
        saveThemeThrottled();
      });
    });

    popupThemesList.querySelectorAll('.popup-theme-edit').forEach((btn) => {
      btn.addEventListener('click', () => {
        const themeId = btn.dataset.themeId || '';
        openExtensionTab(`page=themes${themeId ? `&editTheme=${encodeURIComponent(themeId)}` : ''}`);
      });
    });

    popupThemesList.querySelectorAll('.popup-theme-remove').forEach((btn) => {
      btn.addEventListener('click', () => {
        const themeId = btn.dataset.themeId;
        currentSettings.themes.customThemes = (currentSettings.themes.customThemes || []).filter((t) => t.id !== themeId);
        if (currentSettings.themes.activeThemeId === themeId) {
          currentSettings.themes.activeThemeId = null;
          currentSettings.modules.theming = false;
        }
        updateUI();
        saveAndApply(true);
      });
    });
  }

  if (txtSearchPopupThemes) {
    txtSearchPopupThemes.addEventListener('input', renderPopupThemesList);
  }

  if (btnPopupNewTheme) {
    btnPopupNewTheme.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openExtensionTab('page=themes&studio=new');
    });
  }

  if (btnPopupDisableTheme) {
    btnPopupDisableTheme.addEventListener('click', () => {
      currentSettings.themes.activeThemeId = null;
      currentSettings.modules.theming = false;
      updateUI();
      saveThemeThrottled();
    });
  }

  if (chkApplyNavigation) {
    chkApplyNavigation.addEventListener('change', (e) => {
      currentSettings.themes.applyToNavigation = e.target.checked;
      saveThemeThrottled();
    });
  }

  chkModLoading.addEventListener('change', (e) => {
    currentSettings.modules.loadingAnimation = e.target.checked;
    if (e.target.checked) {
      loadingSettingsOpen = true;
    }
    updateUI();
    saveAndApply();
  });

  function openUploader() {
    openExtensionTab('page=loading-animation');
  }

  function handleFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      alert('Please select a valid image or GIF file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (loadEvt) => {
      const dataUrl = loadEvt.target.result;
      currentSettings.loadingImage.url = dataUrl;
      currentSettings.modules.loadingAnimation = true;
      chkModLoading.checked = true;
      updateUI();
      saveAndApply();
    };
    reader.readAsDataURL(file);
  }

  presetGifCards.forEach((card) => {
    card.addEventListener('click', () => {
      const presetKey = card.dataset.preset;
      if (presetKey === 'custom') {
        currentSettings.modules.loadingAnimation = true;
        chkModLoading.checked = true;
        const currentUrl = (currentSettings.loadingImage.url || '').trim();
        const isPreset = currentUrl === GIF_PARROT || currentUrl === GIF_NYAN || currentUrl === GIF_SPINNER || currentUrl === 'parrot.gif' || currentUrl === 'nyan.gif' || !currentUrl;
        if (isPreset) {
          currentSettings.loadingImage.url = '';
          updateUI();
          openUploader();
        } else {
          // If already custom and active, open uploader to allow replacing
          if (card.classList.contains('active')) {
            openUploader();
          } else {
            updateUI();
            saveAndApply();
          }
        }
        return;
      }
      const targetUrl = card.dataset.url !== undefined ? card.dataset.url : (PRESET_GIF_MAP[presetKey] || '');
      currentSettings.loadingImage.url = targetUrl;
      currentSettings.modules.loadingAnimation = true;
      chkModLoading.checked = true;
      updateUI();
      saveAndApply();
    });
  });

  if (btnOpenUploader) {
    btnOpenUploader.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      openUploader();
    });
  }

  if (txtCustomGifUrl) {
    txtCustomGifUrl.addEventListener('input', (e) => {
      const val = e.target.value.trim();
      if (val) {
        currentSettings.loadingImage.url = val;
        currentSettings.modules.loadingAnimation = true;
        chkModLoading.checked = true;
        updatePreview();
        saveAndApply();
      }
    });
  }

  loadingFileInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) handleFile(file);
  });

  // Drag & drop directly into the popup panel (no file dialog needed, keeps popup open!)
  const dropTargets = [previewBox, cardCustomGif, loadingBody];
  dropTargets.forEach((target) => {
    if (!target) return;
    target.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (previewBox) previewBox.classList.add('dragover');
      if (cardCustomGif) cardCustomGif.classList.add('dragover');
    });
    target.addEventListener('dragleave', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (previewBox) previewBox.classList.remove('dragover');
      if (cardCustomGif) cardCustomGif.classList.remove('dragover');
    });
    target.addEventListener('drop', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (previewBox) previewBox.classList.remove('dragover');
      if (cardCustomGif) cardCustomGif.classList.remove('dragover');
      const files = e.dataTransfer && e.dataTransfer.files;
      if (files && files.length > 0) {
        handleFile(files[0]);
      }
    });
  });

  // Global paste listener (paste image file or image URL directly)
  window.addEventListener('paste', (e) => {
    if (e.target.tagName === 'INPUT' && e.target.type === 'text' && e.target.id !== 'txtCustomGifUrl') {
      return;
    }
    const clipboard = e.clipboardData;
    if (!clipboard) return;

    if (clipboard.files && clipboard.files.length > 0) {
      handleFile(clipboard.files[0]);
      return;
    }

    const pastedText = clipboard.getData('text');
    if (pastedText && (pastedText.startsWith('http://') || pastedText.startsWith('https://') || pastedText.startsWith('data:image/'))) {
      currentSettings.loadingImage.url = pastedText.trim();
      currentSettings.modules.loadingAnimation = true;
      chkModLoading.checked = true;
      updateUI();
      saveAndApply();
    }
  });

  // Listen for storage changes from uploader.html to instantly refresh the popup UI
  if (api && api.storage && api.storage.onChanged) {
    api.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && (changes.sf_enhancer_settings || changes.sf_appearance_settings)) {
        const newVal = changes.sf_enhancer_settings?.newValue || changes.sf_appearance_settings?.newValue;
        if (newVal) {
          currentSettings = normalizeSettings(newVal);
          updateUI();
        }
      }
    });
  }

  chkRotate.addEventListener('change', (e) => {
    currentSettings.loadingImage.rotate = e.target.checked;
    updatePreview();
    saveAndApply();
  });

  const btnOpenExtensionPage = document.getElementById('btnOpenExtensionPage');
  if (btnOpenExtensionPage) {
    btnOpenExtensionPage.addEventListener('click', () => {
      const onThemes = navTabThemes && navTabThemes.classList.contains('active');
      openExtensionTab(onThemes ? 'page=themes' : 'page=plugins');
    });
  }

  btnReset.addEventListener('click', () => {
    if (confirm('Reset all Salesforce Enhancer modules to default settings?')) {
      currentSettings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
      updateUI();
      saveAndApply();
    }
  });

  loadSettings();
})();
