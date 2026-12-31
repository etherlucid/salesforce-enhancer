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

  const TOKEN_FIELDS = [
    { key: 'bg', label: 'App Canvas', sub: 'Page background', surfaceToken: true },
    { key: 'surface', label: 'Primary Surface', sub: 'Cards, headers & modals', surfaceToken: true },
    { key: 'surfaceAlt', label: 'Secondary Surface', sub: 'Tab strips & table heads', surfaceToken: true },
    { key: 'border', label: 'Borders', sub: 'Dividers & inputs', surfaceToken: true },
    { key: 'text', label: 'Primary Text', sub: 'Values & headings', surfaceToken: true },
    { key: 'textMuted', label: 'Muted Text', sub: 'Field labels & meta', surfaceToken: true },
    { key: 'accent', label: 'Brand Accent', sub: 'Active tabs & buttons', surfaceToken: false },
    { key: 'link', label: 'Links', sub: 'Record links & actions', surfaceToken: true }
  ];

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

  const KEYBIND_ROWS = [
    { id: 'prevWorkspace', label: 'Previous Workspace Tab', desc: 'Focus the previous top-level workspace tab.' },
    { id: 'nextWorkspace', label: 'Next Workspace Tab', desc: 'Focus the next top-level workspace tab.' },
    { id: 'prevSubtab', label: 'Previous Subtab', desc: 'Cycle backward across the active workspace and its subtabs.' },
    { id: 'nextSubtab', label: 'Next Subtab', desc: 'Cycle forward across the active workspace and its subtabs.' },
    { id: 'reorderTabLeft', label: 'Reorder Tab / Subtab Left', desc: 'Move the active tab or subtab one position to the left of its neighbor.' },
    { id: 'reorderTabRight', label: 'Reorder Tab / Subtab Right', desc: 'Move the active tab or subtab one position to the right of its neighbor.' },
    { id: 'promoteSubtab', label: 'Promote Subtab to Workspace', desc: 'Move the active subtab out into its own workspace tab.' },
    { id: 'moveTabPrevWorkspace', label: 'Move Tab to Previous Workspace', desc: 'Move the active subtab or merge the active workspace left.' },
    { id: 'moveTabNextWorkspace', label: 'Move Tab to Next Workspace', desc: 'Move the active subtab or merge the active workspace right.' },
    { id: 'closeCurrentTab', label: 'Close Active Tab / Subtab', desc: 'Close the currently focused workspace tab or subtab.' }
  ];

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

  function normalizeLoadedSettings(raw) {
    const base = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    if (!raw || typeof raw !== 'object') return base;
    if (raw.modules && typeof raw.modules === 'object') {
      base.modules = Object.assign({}, base.modules, raw.modules);
    }
    const hideAppName = raw.hideAppName !== undefined
      ? !!raw.hideAppName
      : !!(raw.subtabs && raw.subtabs.hideAppName);
    base.hideAppName = hideAppName;
    base.subtabs = {
      hideAppName,
      keybinds: normalizeKeybinds(raw.subtabs && raw.subtabs.keybinds)
    };
    base.turbo = normalizeTurboSettings(raw.turbo);
    base.knowledge = normalizeKnowledgeSettings(raw.knowledge);
    base.rteCode = normalizeRteCodeSettings(raw.rteCode);
    base.modules.richTextCodeBlocks = Boolean(raw.modules && raw.modules.richTextCodeBlocks === true);
    base.modules.knowledgeQuickAttach = raw.modules ? raw.modules.knowledgeQuickAttach !== false : true;
    base.modules.turboMode = Boolean(raw.modules && raw.modules.turboMode === true);
    if (raw.inspectorMods && Array.isArray(raw.inspectorMods.mods)) {
      base.inspectorMods = { mods: raw.inspectorMods.mods.slice() };
    }
    base.themes = SFEThemes.normalizeThemesConfig(raw);
    base.modules.theming = Boolean(base.themes.activeThemeId);
    if (raw.loadingImage && typeof raw.loadingImage === 'object') {
      base.loadingImage = Object.assign({}, base.loadingImage, raw.loadingImage);
    } else if (raw.loadingUrl) {
      base.loadingImage.url = raw.loadingUrl;
    }
    return base;
  }

  const STARTER_TEMPLATES = {
    'record-card': {
      schemaVersion: 2,
      id: 'account-quick-card',
      name: 'Account Quick Card',
      version: '1.0.0',
      description: 'Displays key Account fields and a conditional rating badge on Hover Previews and Highlights Panels.',
      enabled: true,
      target: {
        objectApiName: 'Account',
        keyPrefix: '001',
        nameField: 'Name',
        headerTitle: 'Account Snapshot'
      },
      mounts: {
        hoverPanel: true,
        highlightsPanel: true,
        rightPane: false
      },
      data: [
        {
          id: 'target',
          type: 'record',
          objectApiName: 'Account',
          fields: ['Id', 'Name', 'Type', 'Industry', 'Rating', 'AnnualRevenue']
        },
        {
          id: 'summary',
          type: 'compute',
          fields: {
            ratingTone: {
              op: 'cases',
              cases: [
                { when: { path: 'target.Rating', op: 'eq', value: 'Hot' }, value: 'success' },
                { when: { path: 'target.Rating', op: 'eq', value: 'Warm' }, value: 'warning' },
                { when: { path: 'target.Rating', op: 'eq', value: 'Cold' }, value: 'info' }
              ],
              default: 'neutral'
            }
          }
        }
      ],
      view: {
        hover: [
          {
            type: 'badgeRow',
            badges: [
              {
                text: '{{target.Rating}} Account',
                tonePath: 'summary.ratingTone',
                when: { path: 'target.Rating', op: 'exists' }
              },
              {
                text: '{{target.Type}}',
                tone: 'neutral',
                when: { path: 'target.Type', op: 'exists' }
              }
            ]
          },
          {
            type: 'fieldGrid',
            items: [
              { label: 'Industry', value: '{{target.Industry}}' },
              { label: 'Annual Revenue', value: '{{target.AnnualRevenue | currency}}' }
            ]
          }
        ]
      }
    },
    'related-list': {
      schemaVersion: 2,
      id: 'account-open-cases',
      name: 'Account Open Cases',
      version: '1.0.0',
      description: 'Shows open Case count and an expandable list of recent open Cases on Account Hover Previews and Right Panes.',
      enabled: true,
      target: {
        objectApiName: 'Account',
        keyPrefix: '001',
        nameField: 'Name',
        headerTitle: 'Open Cases'
      },
      mounts: {
        hoverPanel: true,
        highlightsPanel: false,
        rightPane: true
      },
      data: [
        {
          id: 'target',
          type: 'record',
          objectApiName: 'Account',
          fields: ['Id', 'Name']
        },
        {
          id: 'openCases',
          type: 'relatedList',
          relatedListId: 'Cases',
          fields: ['Case.Id', 'Case.CaseNumber', 'Case.Subject', 'Case.Status', 'Case.Priority'],
          where: { path: 'item.Status', op: 'neq', value: 'Closed', ignoreCase: true },
          limit: 8
        },
        {
          id: 'summary',
          type: 'compute',
          fields: {
            openCount: { op: 'count', from: 'openCases' },
            highPriorityCount: {
              op: 'count',
              from: 'openCases',
              where: { path: 'item.Priority', op: 'in', value: ['High', 'Critical', 'Urgent'], ignoreCase: true }
            },
            countTone: {
              op: 'cases',
              cases: [
                { when: { path: 'summary.highPriorityCount', op: 'gt', value: 0 }, value: 'warning' },
                { when: { path: 'summary.openCount', op: 'gt', value: 0 }, value: 'info' }
              ],
              default: 'success'
            }
          }
        }
      ],
      view: {
        hover: [
          {
            type: 'badgeRow',
            badges: [
              { text: '{{summary.openCount}} Open Cases', tonePath: 'summary.countTone' },
              {
                text: '{{summary.highPriorityCount}} High Priority',
                tone: 'error',
                when: { path: 'summary.highPriorityCount', op: 'gt', value: 0 }
              }
            ]
          },
          {
            type: 'list',
            dividerTop: true,
            itemsPath: 'openCases',
            maxItems: 5,
            emptyText: 'No open cases',
            item: {
              title: '{{item.CaseNumber}} — {{item.Subject}}',
              recordIdPath: 'item.id',
              objectApiName: 'Case',
              subtextParts: [
                { text: '{{item.Status}}', when: { path: 'item.Status', op: 'exists' } },
                { text: '{{item.Priority}}', when: { path: 'item.Priority', op: 'exists' } }
              ]
            }
          }
        ]
      }
    },
    'record-banner': {
      schemaVersion: 2,
      id: 'opportunity-overdue-banner',
      name: 'Opportunity Close Date Alert',
      version: '1.0.0',
      description: 'Displays a warning banner at the top of open Opportunities whose Close Date has passed.',
      enabled: true,
      target: {
        objectApiName: 'Opportunity',
        keyPrefix: '006',
        nameField: 'Name',
        headerTitle: 'Opportunity Alert'
      },
      mounts: {
        hoverPanel: false,
        highlightsPanel: false,
        recordBanner: true
      },
      data: [
        {
          id: 'target',
          type: 'record',
          objectApiName: 'Opportunity',
          fields: ['Id', 'Name', 'StageName', 'CloseDate', 'Amount', 'IsClosed']
        },
        {
          id: 'summary',
          type: 'compute',
          fields: {
            daysToClose: { op: 'daysFromToday', path: 'target.CloseDate' },
            isOverdue: {
              op: 'cond',
              when: {
                all: [
                  { path: 'target.IsClosed', op: 'isFalse' },
                  { path: 'summary.daysToClose', op: 'lt', value: 0 }
                ]
              }
            }
          }
        }
      ],
      view: {
        banner: [
          {
            type: 'alert',
            tone: 'warning',
            icon: '⚠',
            title: 'Past-Due Close Date',
            text: 'Scheduled close {{target.CloseDate}} has passed while in stage {{target.StageName}} ({{target.Amount | currency}}).',
            when: { path: 'summary.isOverdue', op: 'isTrue' }
          }
        ]
      }
    },
    'multi-hop': {
      schemaVersion: 2,
      id: 'account-asset-coverage',
      name: 'Account Asset Coverage Rollup',
      version: '1.0.0',
      description: 'Multi-hop example: rolls up Entitlement date status across an Account’s Assets into a collapsible drawer.',
      enabled: true,
      target: {
        objectApiName: 'Account',
        keyPrefix: '001',
        nameField: 'Name',
        headerTitle: 'Asset Coverage'
      },
      mounts: {
        hoverPanel: true,
        highlightsPanel: true
      },
      data: [
        {
          id: 'target',
          type: 'record',
          objectApiName: 'Account',
          fields: ['Id', 'Name']
        },
        {
          id: 'assets',
          type: 'relatedList',
          relatedListId: 'Assets',
          fields: ['Asset.Id', 'Asset.Name', 'Asset.SerialNumber']
        },
        {
          id: 'entitlements',
          type: 'relatedList',
          forEach: 'assets',
          attachAs: 'entitlements',
          relatedListId: 'Entitlements',
          fields: ['Entitlement.Id', 'Entitlement.Name', 'Entitlement.StartDate', 'Entitlement.EndDate', 'Entitlement.Status']
        },
        {
          id: 'entitlements',
          type: 'dateStatus',
          from: 'entitlements',
          startDateField: 'StartDate',
          endDateField: 'EndDate',
          statusField: 'Status',
          soonDays: 30,
          pickPrimaryBucketAs: 'primaryBucket'
        },
        {
          id: 'assets',
          type: 'rollup',
          from: 'assets',
          childrenField: 'entitlements',
          soonDays: 30,
          statusBadgeCases: [
            { when: { all: [{ path: 'item.status', op: 'eq', value: 'ACTIVE' }, { path: 'item.isExpiringSoon', op: 'isTrue' }] }, value: { text: 'Expiring Soon', tone: 'warning' } },
            { when: { path: 'item.status', op: 'eq', value: 'ACTIVE' }, value: { text: 'Active', tone: 'success' } },
            { when: { path: 'item.status', op: 'eq', value: 'UPCOMING' }, value: { text: 'Upcoming', tone: 'info' } },
            { when: { path: 'item.status', op: 'eq', value: 'EXPIRED' }, value: { text: 'Expired', tone: 'error' } },
            { value: { text: 'None', tone: 'neutral' } }
          ]
        },
        {
          id: 'summary',
          type: 'compute',
          fields: {
            totalAssets: { op: 'count', from: 'assets' },
            activeAssets: { op: 'count', from: 'assets', where: { path: 'item.status', op: 'eq', value: 'ACTIVE' } }
          }
        }
      ],
      view: {
        hover: [
          {
            type: 'badgeRow',
            badges: [
              { text: '{{summary.activeAssets}}/{{summary.totalAssets}} Assets Active', tone: 'info' }
            ]
          },
          {
            type: 'drawer',
            id: 'assetDrawer',
            itemsPath: 'assets',
            toggleLabel: 'Inspect {{summary.totalAssets}} Assets',
            emptyText: 'No Assets Found',
            item: {
              title: '{{item.Name}}',
              recordIdPath: 'item.id',
              objectApiName: 'Asset',
              badge: { textPath: 'item.statusBadge.text', tonePath: 'item.statusBadge.tone' },
              meta: [
                { text: 'S/N {{item.SerialNumber}}', when: { path: 'item.SerialNumber', op: 'exists' } },
                { text: 'ends {{item.endDate}}', when: { path: 'item.endDate', op: 'exists' } }
              ]
            }
          }
        ]
      }
    }
  };

  const PAGE_META = {
    plugins: {
      title: 'Plugins',
      subtitle: 'Enable, disable, and search built-in and custom Salesforce Enhancer plugins.'
    },
    keybinds: {
      title: 'Keybinds',
      subtitle: 'Configure keyboard shortcuts for navigating and moving tabs and subtabs in Lightning Console apps.'
    },
    themes: {
      title: 'Themes',
      subtitle: 'Browse built-in palettes, create custom themes, or import .sfe-theme.json files.'
    },
    'import-plugin': {
      title: 'Custom Plugins',
      subtitle: 'Upload .sfe.json (schema v2) files, manage installed plugins, and edit definitions.'
    },
    'loading-animation': {
      title: 'Loading Animation',
      subtitle: 'Upload a custom GIF/image or choose a built-in loading indicator.'
    }
  };

  const urlParams = new URLSearchParams(window.location.search);
  const requestedPageParam = urlParams.get('page') || urlParams.get('focus') || urlParams.get('mode') || '';
  const initialEditModId = urlParams.get('edit') || '';
  const initialStudioParam = urlParams.get('studio') || '';
  const initialEditThemeId = urlParams.get('editTheme') || '';

  function resolveInitialPage(raw) {
    const val = String(raw || '').trim().toLowerCase();
    if (val === 'keybinds' || val === 'shortcuts' || val === 'keys') return 'keybinds';
    if (val === 'mod' || val === 'import-plugin' || val === 'import') return 'import-plugin';
    if (val === 'gif' || val === 'loading-animation' || val === 'loading') return 'loading-animation';
    if (val === 'themes' || val === 'theme') return 'themes';
    return 'plugins';
  }

  let activePage = resolveInitialPage(requestedPageParam);
  let selectedEditModId = initialEditModId;
  let activePluginFilter = 'all';
  let activeThemeFilter = 'all';
  let recordingKeybindId = '';
  let currentSettings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
  let loadedFileName = '';

  // Theme Studio State
  let studioEditingThemeId = null;
  let studioDraft = {
    id: '',
    name: 'Midnight Indigo',
    description: 'Custom dark palette for Salesforce Lightning.',
    author: 'Custom',
    mode: 'dark',
    colors: SFEThemes.derivePaletteFromSeed('dark', '#161822', '#6366f1')
  };

  // Navigation & Page Shell Elements
  const navItems = document.querySelectorAll('.nav-item[data-nav-page]');
  const pageSections = {
    plugins: document.getElementById('pagePlugins'),
    keybinds: document.getElementById('pageKeybinds'),
    themes: document.getElementById('pageThemes'),
    'import-plugin': document.getElementById('pageImportPlugin'),
    'loading-animation': document.getElementById('pageLoadingAnimation')
  };
  const activePageTitle = document.getElementById('activePageTitle');
  const activePageSubtitle = document.getElementById('activePageSubtitle');
  const btnHeaderImportMod = document.getElementById('btnHeaderImportMod');
  const btnHeaderImportTheme = document.getElementById('btnHeaderImportTheme');
  const btnHeaderNewTheme = document.getElementById('btnHeaderNewTheme');
  const themeFileInput = document.getElementById('themeFileInput');
  const pluginsActiveCountPill = document.getElementById('pluginsActiveCountPill');
  const themesActiveBadge = document.getElementById('themesActiveBadge');
  const customModsCountPill = document.getElementById('customModsCountPill');
  const statusMsg = document.getElementById('statusMsg');

  // Plugins Overview Elements
  const txtSearchPlugins = document.getElementById('txtSearchPlugins');
  const filterPills = document.querySelectorAll('.filter-pill[data-filter]');
  const chkModSubtabs = document.getElementById('chkModSubtabs');
  const chkHideAppName = document.getElementById('chkHideAppName');
  const btnOpenKeybindsPage = document.getElementById('btnOpenKeybindsPage');
  const chkModLinkInterceptor = document.getElementById('chkModLinkInterceptor');
  const chkModQuickViews = document.getElementById('chkModQuickViews');
  const chkModClipboardFix = document.getElementById('chkModClipboardFix');
  const chkModRichTextCodeBlocks = document.getElementById('chkModRichTextCodeBlocks');
  const chkRteToolbarButtons = document.getElementById('chkRteToolbarButtons');
  const chkRteBacktickPills = document.getElementById('chkRteBacktickPills');
  const chkRteChatterBridge = document.getElementById('chkRteChatterBridge');
  const chkModKnowledge = document.getElementById('chkModKnowledge');
  const chkKbNativeSearch = document.getElementById('chkKbNativeSearch');
  const chkKbArticleBtn = document.getElementById('chkKbArticleBtn');
  const chkModTurbo = document.getElementById('chkModTurbo');
  const chkTurboContainment = document.getElementById('chkTurboContainment');
  const chkTurboInstantUi = document.getElementById('chkTurboInstantUi');
  const chkTurboTelemetry = document.getElementById('chkTurboTelemetry');
  const chkTurboIdleGovernor = document.getElementById('chkTurboIdleGovernor');
  const chkModLoading = document.getElementById('chkModLoading');
  const pluginCardGifStatus = document.getElementById('pluginCardGifStatus');
  const btnOpenGifStudio = document.getElementById('btnOpenGifStudio');
  const customPluginsSectionWrap = document.getElementById('customPluginsSectionWrap');
  const overviewCustomModsGrid = document.getElementById('overviewCustomModsGrid');
  const btnGoCustomImporter = document.getElementById('btnGoCustomImporter');

  // Keybinds Page Elements
  const chkKeybindsEnabled = document.getElementById('chkKeybindsEnabled');
  const btnResetKeybinds = document.getElementById('btnResetKeybinds');
  const keybindsList = document.getElementById('keybindsList');

  // Unified Themes Catalog Elements
  const themingStatusTitle = document.getElementById('themingStatusTitle');
  const themingDesc = document.getElementById('themingDesc');
  const chkApplyNavigation = document.getElementById('chkApplyNavigation');
  const btnClearActiveTheme = document.getElementById('btnClearActiveTheme');
  const txtSearchThemes = document.getElementById('txtSearchThemes');
  const themeFilterPills = document.querySelectorAll('.filter-pill[data-theme-filter]');
  const themesCatalogGrid = document.getElementById('themesCatalogGrid');

  const mainStageEls = {
    stage: document.getElementById('themePreviewStage'),
    header: document.getElementById('themePreviewHeader'),
    tabActive: document.getElementById('themePreviewTabActive'),
    tabIdle: document.getElementById('themePreviewTabIdle'),
    badge: document.getElementById('themePreviewBadge'),
    canvas: document.getElementById('themePreviewCanvas'),
    card: document.getElementById('themePreviewCard'),
    muted: document.getElementById('themePreviewMuted'),
    text: document.getElementById('themePreviewText'),
    link: document.getElementById('themePreviewLink'),
    btn: document.getElementById('themePreviewBtn')
  };

  // Theme Studio Modal Elements
  const themeStudioBackdrop = document.getElementById('themeStudioBackdrop');
  const studioModalTitle = document.getElementById('studioModalTitle');
  const btnCloseThemeStudio = document.getElementById('btnCloseThemeStudio');
  const btnCancelThemeStudio = document.getElementById('btnCancelThemeStudio');
  const studioThemeName = document.getElementById('studioThemeName');
  const studioThemeAuthor = document.getElementById('studioThemeAuthor');
  const studioThemeDesc = document.getElementById('studioThemeDesc');
  const studioModeBtns = document.querySelectorAll('.mode-seg-btn[data-studio-mode]');
  const studioAccentHint = document.getElementById('studioAccentHint');
  const btnAutoDerivePalette = document.getElementById('btnAutoDerivePalette');
  const studioTokensGrid = document.getElementById('studioTokensGrid');
  const studioContrastBadge = document.getElementById('studioContrastBadge');
  const studioJsonTextarea = document.getElementById('studioJsonTextarea');
  const btnApplyStudioJson = document.getElementById('btnApplyStudioJson');
  const studioValidationMsg = document.getElementById('studioValidationMsg');
  const btnExportStudioTheme = document.getElementById('btnExportStudioTheme');
  const btnSaveThemeOnly = document.getElementById('btnSaveThemeOnly');
  const btnSaveAndActivateTheme = document.getElementById('btnSaveAndActivateTheme');

  const studioStageEls = {
    stage: document.getElementById('studioPreviewStage'),
    header: document.getElementById('studioPreviewHeader'),
    tabActive: document.getElementById('studioPreviewTabActive'),
    tabIdle: document.getElementById('studioPreviewTabIdle'),
    badge: null,
    canvas: document.getElementById('studioPreviewCanvas'),
    card: document.getElementById('studioPreviewCard'),
    muted: document.getElementById('studioPreviewMuted'),
    text: document.getElementById('studioPreviewText'),
    link: document.getElementById('studioPreviewLink'),
    btn: document.getElementById('studioPreviewBtn')
  };

  // Custom Plugin Importer Elements
  const modDropzone = document.getElementById('modDropzone');
  const modFileInput = document.getElementById('modFileInput');
  const pageInstalledModsList = document.getElementById('pageInstalledModsList');
  const btnExportAllMods = document.getElementById('btnExportAllMods');
  const editorTitleLabel = document.getElementById('editorTitleLabel');
  const modJsonTextarea = document.getElementById('modJsonTextarea');
  const modSchemaSummary = document.getElementById('modSchemaSummary');
  const selModTemplate = document.getElementById('selModTemplate');
  const btnFormatModJson = document.getElementById('btnFormatModJson');
  const btnDownloadEditorMod = document.getElementById('btnDownloadEditorMod');
  const btnSaveModJson = document.getElementById('btnSaveModJson');

  // Loading Animation Studio Elements
  const chkModLoadingStudio = document.getElementById('chkModLoadingStudio');
  const presetGifCards = document.querySelectorAll('.gif-card');
  const gifDropzone = document.getElementById('gifDropzone');
  const gifFileInput = document.getElementById('gifFileInput');
  const urlInput = document.getElementById('uploaderUrlInput');
  const btnLoadUrl = document.getElementById('btnLoadUrl');
  const previewImg = document.getElementById('previewImg');
  const previewEmpty = document.getElementById('previewEmpty');
  const previewFileInfo = document.getElementById('previewFileInfo');
  const sizeBtns = document.querySelectorAll('.size-btn');
  const chkRotate = document.getElementById('chkRotate');

  const btnReset = document.getElementById('btnReset');

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showStatus(text, isError = false) {
    if (!statusMsg) return;
    if (!text) {
      statusMsg.textContent = '';
      statusMsg.className = 'status-msg';
      return;
    }
    statusMsg.textContent = text;
    statusMsg.className = 'status-msg ' + (isError ? 'error' : 'success');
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

  function navigateToPage(pageKey, updateHistory = true) {
    activePage = pageSections[pageKey] ? pageKey : 'plugins';
    showStatus('');

    navItems.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.navPage === activePage);
    });
    Object.keys(pageSections).forEach((key) => {
      if (pageSections[key]) {
        pageSections[key].classList.toggle('active', key === activePage);
      }
    });

    const meta = PAGE_META[activePage] || PAGE_META.plugins;
    if (activePageTitle) activePageTitle.textContent = meta.title;
    if (activePageSubtitle) activePageSubtitle.textContent = meta.subtitle;
    document.title = `${meta.title} - Salesforce Enhancer`;

    if (btnHeaderImportMod) {
      btnHeaderImportMod.style.display = activePage === 'plugins' ? 'inline-flex' : 'none';
    }
    if (btnHeaderImportTheme) {
      btnHeaderImportTheme.style.display = activePage === 'themes' ? 'inline-flex' : 'none';
    }
    if (btnHeaderNewTheme) {
      btnHeaderNewTheme.style.display = activePage === 'themes' ? 'inline-flex' : 'none';
    }

    if (updateHistory && window.history && window.history.replaceState) {
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set('page', activePage);
      nextUrl.searchParams.delete('focus');
      nextUrl.searchParams.delete('mode');
      if (activePage !== 'import-plugin') nextUrl.searchParams.delete('edit');
      if (activePage !== 'themes') nextUrl.searchParams.delete('studio');
      window.history.replaceState(null, '', nextUrl.toString());
    }
  }

  navItems.forEach((btn) => {
    btn.addEventListener('click', () => {
      navigateToPage(btn.dataset.navPage, true);
    });
  });

  if (btnHeaderImportMod) {
    btnHeaderImportMod.addEventListener('click', () => navigateToPage('import-plugin', true));
  }
  if (btnGoCustomImporter) {
    btnGoCustomImporter.addEventListener('click', () => navigateToPage('import-plugin', true));
  }
  if (btnOpenGifStudio) {
    btnOpenGifStudio.addEventListener('click', () => navigateToPage('loading-animation', true));
  }
  if (btnOpenKeybindsPage) {
    btnOpenKeybindsPage.addEventListener('click', () => navigateToPage('keybinds', true));
  }

  const THEME_SWITCH_MIN_MS = 220;
  let nextThemePersistAt = 0;
  let pendingThemePersistTimer = null;
  let pendingThemePersistCallback = null;

  function persistCurrentSettings(onComplete) {
    if (pendingThemePersistTimer !== null) {
      clearTimeout(pendingThemePersistTimer);
      pendingThemePersistTimer = null;
    }
    currentSettings.themes = SFEThemes.normalizeThemesConfig(currentSettings);
    currentSettings.modules.theming = Boolean(currentSettings.themes.activeThemeId);
    const activeTheme = SFEThemes.resolveActiveTheme(currentSettings);
    const payload = {
      sf_enhancer_settings: currentSettings,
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
          enabled: !!currentSettings.modules?.loadingAnimation,
          url: currentSettings.loadingImage?.url || '',
          size: currentSettings.loadingImage?.size || 64,
          rotate: !!currentSettings.loadingImage?.rotate
        }
      }
    };

    const done = () => {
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
      if (typeof onComplete === 'function') onComplete();
    };

    try {
      const p = api.storage.local.set(payload, done);
      if (p && typeof p.then === 'function') {
        p.then(done).catch(() => done());
      }
    } catch (_) {
      done();
    }
  }

  function flushPendingThemePersist() {
    if (pendingThemePersistTimer !== null) {
      clearTimeout(pendingThemePersistTimer);
      pendingThemePersistTimer = null;
      const cb = pendingThemePersistCallback;
      pendingThemePersistCallback = null;
      nextThemePersistAt = Date.now() + THEME_SWITCH_MIN_MS;
      persistCurrentSettings(cb);
    }
  }

  function persistThemeThrottled(onComplete) {
    if (typeof onComplete === 'function') {
      pendingThemePersistCallback = onComplete;
    }
    const now = Date.now();
    if (pendingThemePersistTimer !== null) {
      clearTimeout(pendingThemePersistTimer);
      pendingThemePersistTimer = null;
    }
    if (now >= nextThemePersistAt) {
      const cb = pendingThemePersistCallback;
      pendingThemePersistCallback = null;
      nextThemePersistAt = now + THEME_SWITCH_MIN_MS;
      persistCurrentSettings(cb);
    } else {
      pendingThemePersistTimer = setTimeout(() => {
        pendingThemePersistTimer = null;
        const cb = pendingThemePersistCallback;
        pendingThemePersistCallback = null;
        nextThemePersistAt = Date.now() + THEME_SWITCH_MIN_MS;
        persistCurrentSettings(cb);
      }, Math.max(16, nextThemePersistAt - now));
    }
  }

  window.addEventListener('pagehide', flushPendingThemePersist);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushPendingThemePersist();
  });

  function applyPluginsFilter() {
    const q = (txtSearchPlugins ? txtSearchPlugins.value : '').trim().toLowerCase();
    const cards = document.querySelectorAll('#pagePlugins .plugin-card');
    let visibleCustomCount = 0;

    cards.forEach((card) => {
      const kind = card.dataset.pluginKind || 'builtin';
      const checkbox = card.querySelector('input[type="checkbox"]');
      const isEnabled = checkbox ? checkbox.checked : true;

      let matchesFilter = true;
      if (activePluginFilter === 'enabled') matchesFilter = isEnabled;
      else if (activePluginFilter === 'builtin') matchesFilter = kind === 'builtin';
      else if (activePluginFilter === 'custom') matchesFilter = kind === 'custom';

      const hay = `${card.dataset.pluginSearch || ''} ${card.textContent || ''}`.toLowerCase();
      const matchesQuery = !q || hay.includes(q);

      const show = matchesFilter && matchesQuery;
      card.style.display = show ? '' : 'none';
      if (kind === 'custom' && show) visibleCustomCount += 1;
    });

    if (customPluginsSectionWrap) {
      const hasMods = Array.isArray(currentSettings.inspectorMods?.mods) && currentSettings.inspectorMods.mods.length > 0;
      customPluginsSectionWrap.style.display = hasMods && visibleCustomCount > 0 ? 'block' : 'none';
    }
  }

  if (txtSearchPlugins) {
    txtSearchPlugins.addEventListener('input', applyPluginsFilter);
  }
  filterPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      activePluginFilter = pill.dataset.filter || 'all';
      filterPills.forEach((p) => p.classList.toggle('active', p === pill));
      applyPluginsFilter();
    });
  });

  function renderStagePreview(els, enrichedTheme, applyNav = true) {
    if (!els || !els.stage || !els.header || !els.card) return;
    const isFull = Boolean(enrichedTheme && enrichedTheme.isFullPalette);
    const accent = enrichedTheme ? enrichedTheme.accent : '#0176d3';
    const contrast = enrichedTheme ? enrichedTheme.contrast : '#ffffff';
    const bg = isFull ? enrichedTheme.bg : '#f3f3f3';
    const surface = isFull ? enrichedTheme.surface : '#ffffff';
    const surfaceAlt = isFull ? enrichedTheme.surfaceAlt : '#f8fafc';
    const border = isFull ? enrichedTheme.border : '#dddbda';
    const text = isFull ? enrichedTheme.text : '#181818';
    const muted = isFull ? enrichedTheme.textMuted : '#706e6b';
    const link = isFull ? enrichedTheme.link : accent;

    els.stage.style.background = bg;
    els.stage.style.borderColor = border;

    els.header.style.background = surface;
    els.header.style.color = text;
    els.header.style.borderBottom = applyNav && enrichedTheme
      ? `2px solid ${accent}`
      : `1px solid ${border}`;

    if (els.tabActive) {
      els.tabActive.style.background = surface;
      els.tabActive.style.color = text;
      els.tabActive.style.borderColor = border;
      els.tabActive.style.borderTop = applyNav && enrichedTheme ? `2px solid ${accent}` : `1px solid ${border}`;
    }
    if (els.tabIdle) {
      els.tabIdle.style.background = surfaceAlt;
      els.tabIdle.style.color = muted;
      els.tabIdle.style.borderColor = border;
    }
    if (els.badge) {
      els.badge.style.background = enrichedTheme ? accent : '#e2e8f0';
      els.badge.style.color = enrichedTheme ? contrast : '#334155';
      els.badge.textContent = enrichedTheme ? enrichedTheme.name : 'Native Salesforce';
    }
    if (els.canvas) {
      els.canvas.style.background = bg;
    }
    els.card.style.background = surface;
    els.card.style.borderColor = border;
    if (els.muted) els.muted.style.color = muted;
    if (els.text) els.text.style.color = text;
    if (els.link) els.link.style.color = link;
    if (els.btn) {
      els.btn.style.background = accent;
      els.btn.style.color = contrast;
    }
  }

  function getModeBadgeMeta(mode) {
    if (mode === 'dark') return { label: 'Dark', cls: 'tag-pill tag-pill-dark' };
    if (mode === 'light') return { label: 'Light', cls: 'tag-pill tag-pill-light' };
    return { label: 'Accent', cls: 'tag-pill tag-pill-accent' };
  }

  function renderThemesCatalog() {
    if (!themesCatalogGrid) return;
    currentSettings.themes = SFEThemes.normalizeThemesConfig(currentSettings);
    const activeId = currentSettings.themes.activeThemeId;
    const customList = currentSettings.themes.customThemes || [];
    const unified = [...customList, ...SFEThemes.BUILTIN_THEMES];
    const query = (txtSearchThemes ? txtSearchThemes.value : '').trim().toLowerCase();

    const filtered = unified.filter((theme) => {
      const isActive = theme.id === activeId;
      const isBuiltin = !!theme.builtin;
      if (activeThemeFilter === 'active' && !isActive) return false;
      if (activeThemeFilter === 'builtin' && !isBuiltin) return false;
      if (activeThemeFilter === 'custom' && isBuiltin) return false;
      if (activeThemeFilter === 'dark' && theme.mode !== 'dark') return false;
      if (activeThemeFilter === 'light' && theme.mode !== 'light') return false;
      if (activeThemeFilter === 'accent' && theme.mode !== 'accent') return false;

      if (query) {
        const hay = `${theme.name} ${theme.id} ${theme.mode} ${theme.author || ''} ${theme.description || ''}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    if (!filtered.length) {
      themesCatalogGrid.innerHTML = `
        <div class="panel-card" style="grid-column: 1 / -1; text-align:center; padding:28px 18px; color:var(--subtext);">
          No themes match the current filter. Click <strong>+ New Theme</strong> to build a custom palette.
        </div>
      `;
      return;
    }

    themesCatalogGrid.innerHTML = filtered
      .map((theme) => {
        const t = SFEThemes.enrichThemeTokens(theme);
        const isActive = theme.id === activeId;
        const isBuiltin = !!theme.builtin;
        const modeBadge = getModeBadgeMeta(theme.mode);
        const sourceBadge = isBuiltin
          ? '<span class="tag-pill">Built-in</span>'
          : '<span class="tag-pill tag-pill-custom">Custom</span>';

        const paletteStops = [
          { label: 'Canvas', hex: t.bg },
          { label: 'Surface', hex: t.surface },
          { label: 'Alt Surface', hex: t.surfaceAlt },
          { label: 'Accent', hex: t.accent },
          { label: 'Link', hex: t.link }
        ]
          .map((s) => `<span class="theme-palette-stop" style="background:${escapeHtml(s.hex)};" title="${escapeHtml(s.label)}: ${escapeHtml(s.hex)}"></span>`)
          .join('');

        const actionsHtml = isBuiltin
          ? `
            <div style="display:flex; align-items:center; gap:6px;">
              <button type="button" class="btn btn-neutral btn-sm theme-btn-duplicate" data-theme-id="${escapeHtml(theme.id)}">Customize Copy</button>
              <button type="button" class="btn btn-neutral btn-sm theme-btn-export" data-theme-id="${escapeHtml(theme.id)}">Export</button>
            </div>
          `
          : `
            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
              <button type="button" class="btn btn-neutral btn-sm theme-btn-edit" data-theme-id="${escapeHtml(theme.id)}">Edit</button>
              <button type="button" class="btn btn-neutral btn-sm theme-btn-duplicate" data-theme-id="${escapeHtml(theme.id)}">Duplicate</button>
              <button type="button" class="btn btn-neutral btn-sm theme-btn-export" data-theme-id="${escapeHtml(theme.id)}">Export</button>
            </div>
            <button type="button" class="btn btn-danger-ghost btn-sm theme-btn-delete" data-theme-id="${escapeHtml(theme.id)}">Delete</button>
          `;

        return `
          <div class="plugin-card ${isActive ? 'theme-card-active' : ''}" data-theme-id="${escapeHtml(theme.id)}">
            <div>
              <div class="theme-palette-bar">${paletteStops}</div>
              <div class="plugin-card-head" style="margin-top:10px;">
                <div>
                  <div class="plugin-title-row">
                    <span class="plugin-name">${escapeHtml(theme.name)}</span>
                    ${sourceBadge}
                    <span class="${modeBadge.cls}">${modeBadge.label}</span>
                  </div>
                  ${theme.description ? `<div class="plugin-desc">${escapeHtml(theme.description)}</div>` : ''}
                </div>
                <label class="switch" title="${isActive ? 'Disable theme and return to Native Salesforce' : 'Activate this theme'}">
                  <input type="checkbox" class="theme-card-toggle" data-theme-id="${escapeHtml(theme.id)}" ${isActive ? 'checked' : ''}>
                  <span class="slider"></span>
                </label>
              </div>
            </div>
            <div class="plugin-card-footer">
              ${actionsHtml}
            </div>
          </div>
        `;
      })
      .join('');

    themesCatalogGrid.querySelectorAll('.theme-card-toggle').forEach((chk) => {
      chk.addEventListener('change', (e) => {
        const themeId = chk.dataset.themeId;
        currentSettings.themes.activeThemeId = e.target.checked ? themeId : null;
        currentSettings.modules.theming = Boolean(currentSettings.themes.activeThemeId);
        updateUI();
        persistThemeThrottled();
      });
    });

    themesCatalogGrid.querySelectorAll('.theme-btn-edit').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = SFEThemes.resolveThemeById(currentSettings, btn.dataset.themeId);
        if (found && !found.builtin) openThemeStudio(found, { isEdit: true });
      });
    });

    themesCatalogGrid.querySelectorAll('.theme-btn-duplicate').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = SFEThemes.resolveThemeById(currentSettings, btn.dataset.themeId);
        if (!found) return;
        const copy = JSON.parse(JSON.stringify(found));
        copy.name = `${found.name} Copy`;
        copy.id = '';
        copy.builtin = false;
        copy.author = 'Custom';
        openThemeStudio(copy, { isEdit: false });
      });
    });

    themesCatalogGrid.querySelectorAll('.theme-btn-export').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = SFEThemes.resolveThemeById(currentSettings, btn.dataset.themeId);
        if (!found) return;
        const exportObj = {
          schemaVersion: SFEThemes.THEME_SCHEMA_VERSION,
          id: found.id,
          name: found.name,
          description: found.description || '',
          author: found.author || (found.builtin ? 'Built-in' : 'Custom'),
          mode: found.mode,
          colors: Object.assign({}, found.colors)
        };
        triggerDownloadJson(`${found.id}.sfe-theme.json`, exportObj);
      });
    });

    themesCatalogGrid.querySelectorAll('.theme-btn-delete').forEach((btn) => {
      btn.addEventListener('click', () => {
        const themeId = btn.dataset.themeId;
        const target = (currentSettings.themes.customThemes || []).find((t) => t.id === themeId);
        if (!target) return;
        currentSettings.themes.customThemes = currentSettings.themes.customThemes.filter((t) => t.id !== themeId);
        if (currentSettings.themes.activeThemeId === themeId) {
          currentSettings.themes.activeThemeId = null;
          currentSettings.modules.theming = false;
        }
        updateUI();
        persistCurrentSettings(() => showStatus(`Deleted theme "${target.name}".`));
      });
    });
  }

  function updateLoadingPreview() {
    const url = (currentSettings.loadingImage.url || '').trim();
    const isPresetParrot = url === GIF_PARROT || url === 'parrot.gif' || url.includes('parrot.gif');
    const isPresetNyan = url === GIF_NYAN || url === 'nyan.gif' || url.includes('nyan.gif') || url.includes('PYh.gif');
    const isDefault = !url || url === GIF_SPINNER;
    const isCustom = !isPresetParrot && !isPresetNyan && !isDefault;

    presetGifCards.forEach((card) => {
      const presetKey = card.dataset.preset;
      if (presetKey === 'spinner') card.classList.toggle('active', isDefault);
      else if (presetKey === 'parrot') card.classList.toggle('active', isPresetParrot);
      else if (presetKey === 'nyan') card.classList.toggle('active', isPresetNyan);
      else if (presetKey === 'custom') {
        card.classList.toggle('active', isCustom);
        const thumb = card.querySelector('#customCardThumb');
        const icon = card.querySelector('#customCardIcon');
        if (thumb && icon) {
          if (isCustom && url) {
            thumb.src = url;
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

    let label = 'Default spinner';
    if (loadedFileName) label = loadedFileName;
    else if (isPresetParrot) label = 'Party Parrot';
    else if (isPresetNyan) label = 'Nyan Cat';
    else if (url && url.startsWith('data:')) label = 'Custom uploaded image';
    else if (url) {
      const parts = url.split('/');
      label = parts[parts.length - 1] || 'Custom image URL';
    }

    if (pluginCardGifStatus) {
      pluginCardGifStatus.textContent = currentSettings.modules.loadingAnimation
        ? `Active: ${label}`
        : `Selected: ${label}`;
    }

    if (url) {
      previewImg.src = url;
      previewImg.style.display = 'block';
      previewEmpty.style.display = 'none';
      const sz = currentSettings.loadingImage.size || 64;
      previewImg.style.width = `${sz}px`;
      previewImg.style.height = `${sz}px`;
      previewImg.style.animation = currentSettings.loadingImage.rotate ? 'spin-preview 1.2s linear infinite' : 'none';
    } else {
      previewImg.src = '';
      previewImg.style.display = 'none';
      previewEmpty.style.display = 'block';
    }

    if (previewFileInfo) previewFileInfo.textContent = label;
    sizeBtns.forEach((btn) => {
      const sz = parseInt(btn.dataset.size, 10);
      btn.classList.toggle('active', sz === (currentSettings.loadingImage.size || 64));
    });
    if (chkRotate) chkRotate.checked = !!currentSettings.loadingImage.rotate;
    if (chkModLoadingStudio) chkModLoadingStudio.checked = currentSettings.modules.loadingAnimation === true;
  }

  const VALID_MOUNT_REGIONS = new Set([
    'leftPane',
    'centerPane',
    'rightPane',
    'subheader',
    'highlightsPanel',
    'recordBanner',
    'hoverPanel'
  ]);

  function summarizeEnabledMounts(mounts) {
    if (!mounts || typeof mounts !== 'object') return [];
    const out = [];
    for (const region of VALID_MOUNT_REGIONS) {
      const cfg = mounts[region];
      if (cfg === true) {
        out.push(region);
      } else if (cfg && typeof cfg === 'object' && !Array.isArray(cfg) && cfg.enabled !== false) {
        out.push(cfg.view ? `${region}:${cfg.view}` : region);
      }
    }
    if (Array.isArray(mounts.placements)) {
      mounts.placements.forEach((pl) => {
        if (!pl || typeof pl !== 'object' || pl.enabled === false) return;
        const reg = String(pl.region || pl.mount || 'centerPane').trim();
        out.push(pl.view ? `${reg}:${pl.view}` : reg);
      });
    }
    return out;
  }

  function validateModObject(rawMod) {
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
      throw new Error('Plugin JSON requires a non-empty "data" array of steps.');
    }
    if (!rawMod.view || typeof rawMod.view !== 'object' || Array.isArray(rawMod.view)) {
      throw new Error('Plugin JSON requires a "view" object.');
    }
    const hasViewBlocks = Object.values(rawMod.view).some((v) => Array.isArray(v) && v.length > 0);
    if (!hasViewBlocks) {
      throw new Error('Plugin "view" requires at least one non-empty block array.');
    }
    if (rawMod.mounts && typeof rawMod.mounts === 'object') {
      if (rawMod.mounts.placements !== undefined && !Array.isArray(rawMod.mounts.placements)) {
        throw new Error('Plugin "mounts.placements" must be an array when provided.');
      }
      const VALID_GAP_PRESETS = new Set([
        'raw',
        'off',
        'none',
        '0',
        'tight',
        'quarter',
        'half',
        'split',
        'three-quarters',
        'comfy',
        'full',
        'match',
        'equal',
        'normal',
        'xxs',
        '2xs',
        'xs',
        'sm',
        'md',
        'lg',
        'xl'
      ]);
      const isValidGapSide = (v) => {
        if (typeof v === 'number') return Number.isFinite(v) && v >= 0 && v <= 3;
        if (typeof v === 'string') {
          const s = v.trim().toLowerCase();
          return VALID_GAP_PRESETS.has(s) || /^\d+(?:\.\d+)?$/.test(s);
        }
        return false;
      };
      const checkMountViewRef = (cfg, label) => {
        if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg) || cfg.enabled === false) return;
        if (typeof cfg.view === 'string' && cfg.view.trim()) {
          const vName = cfg.view.trim();
          if (!Array.isArray(rawMod.view[vName]) || rawMod.view[vName].length === 0) {
            throw new Error(`Mount "${label}" references view "${vName}", which is missing or empty under "view".`);
          }
        }
        if (cfg.sectionGap !== undefined && cfg.sectionGap !== null && typeof cfg.sectionGap !== 'boolean') {
          if (typeof cfg.sectionGap === 'object' && !Array.isArray(cfg.sectionGap)) {
            for (const side of ['top', 'bottom', 'y']) {
              if (cfg.sectionGap[side] !== undefined && !isValidGapSide(cfg.sectionGap[side])) {
                throw new Error(
                  `Mount "${label}" has invalid sectionGap.${side} (use a 0–3 multiplier, "half", "full", "tight", "none", "raw", or spacing token).`
                );
              }
            }
          } else if (!isValidGapSide(cfg.sectionGap)) {
            throw new Error(
              `Mount "${label}" has invalid sectionGap (use a 0–3 multiplier like 0.5 or 1, "half", "full", "tight", "none", "raw", or { top, bottom }).`
            );
          }
        }
      };
      for (const region of VALID_MOUNT_REGIONS) {
        checkMountViewRef(rawMod.mounts[region], region);
      }
      if (Array.isArray(rawMod.mounts.placements)) {
        rawMod.mounts.placements.forEach((pl, idx) => {
          if (!pl || typeof pl !== 'object' || pl.enabled === false) return;
          const reg = String(pl.region || pl.mount || 'centerPane').trim();
          if (!VALID_MOUNT_REGIONS.has(reg)) {
            throw new Error(`Placement #${idx + 1} specifies unsupported region "${reg}".`);
          }
          checkMountViewRef(pl, `placements[${idx}]`);
        });
      }
    }
    return Object.assign({}, rawMod, {
      schemaVersion: 2,
      id,
      name,
      version: String(rawMod.version || '1.0.0'),
      enabled: rawMod.enabled !== false
    });
  }

  function updateEditorSchemaSummary() {
    if (!modSchemaSummary || !modJsonTextarea) return;
    const raw = modJsonTextarea.value.trim();
    if (!raw) {
      modSchemaSummary.innerHTML = '<span>Status: <strong>Empty</strong></span>';
      return;
    }
    try {
      const parsed = JSON.parse(raw);
      const item = Array.isArray(parsed) ? parsed[0] : (parsed && Array.isArray(parsed.mods) ? parsed.mods[0] : parsed);
      const valid = validateModObject(item);
      const mounts = summarizeEnabledMounts(valid.mounts);
      modSchemaSummary.innerHTML = `
        <span>Schema: <strong style="color:#065f46;">v2 Valid</strong></span>
        <span>ID: <strong>${escapeHtml(valid.id)}</strong></span>
        <span>Target: <strong>${escapeHtml(valid.target.objectApiName)} (${escapeHtml(valid.target.keyPrefix)})</strong></span>
        <span>Steps: <strong>${valid.data.length}</strong></span>
        <span>Mounts: <strong>${escapeHtml(mounts.join(', ') || 'none')}</strong></span>
      `;
    } catch (err) {
      modSchemaSummary.innerHTML = `<span style="color:#991b1b;">Validation error: <strong>${escapeHtml(err.message || err)}</strong></span>`;
    }
  }

  function loadModIntoEditor(mod) {
    if (!mod || !modJsonTextarea) return;
    selectedEditModId = mod.id;
    modJsonTextarea.value = JSON.stringify(mod, null, 2);
    if (editorTitleLabel) editorTitleLabel.textContent = `Editing: ${mod.name}`;
    updateEditorSchemaSummary();
    renderModsViews();
  }

  function renderModsViews() {
    const mods = (currentSettings.inspectorMods && Array.isArray(currentSettings.inspectorMods.mods))
      ? currentSettings.inspectorMods.mods
      : [];

    currentSettings.modules.inspectorMods = mods.some((m) => m && m.enabled !== false && m.schemaVersion === 2);
    if (customModsCountPill) customModsCountPill.textContent = String(mods.length);
    if (btnExportAllMods) btnExportAllMods.style.display = mods.length > 0 ? 'inline-flex' : 'none';

    // 1. Overview Custom Plugins Grid (Plugins Page)
    if (overviewCustomModsGrid) {
      overviewCustomModsGrid.innerHTML = mods
        .map((mod) => {
          const targetObj = (mod.target && mod.target.objectApiName) || 'Record';
          const keyPrefix = (mod.target && mod.target.keyPrefix) || '';
          const isV2 = mod.schemaVersion === 2;
          const isEnabled = isV2 && mod.enabled !== false;
          return `
            <div class="plugin-card" data-plugin-kind="custom" data-plugin-search="${escapeHtml(
              `${mod.name} ${targetObj} ${keyPrefix} ${mod.description || ''}`
            )}">
              <div class="plugin-card-head">
                <div>
                  <div class="plugin-title-row">
                    <span class="plugin-name">${escapeHtml(mod.name)}</span>
                    <span class="tag-pill">${escapeHtml(targetObj)}${keyPrefix ? ` (${escapeHtml(keyPrefix)})` : ''}</span>
                    ${mod.version ? `<span class="tag-pill">v${escapeHtml(mod.version)}</span>` : ''}
                    ${!isV2 ? `<span class="tag-pill" style="background:#fef3c7; color:#92400e; border-color:#f59e0b;">Legacy v1 — Re-import .sfe.json</span>` : ''}
                  </div>
                  ${mod.description ? `<div class="plugin-desc">${escapeHtml(mod.description)}</div>` : ''}
                </div>
                <label class="switch">
                  <input type="checkbox" class="overview-mod-toggle" data-mod-id="${escapeHtml(mod.id)}" ${isEnabled ? 'checked' : ''} ${!isV2 ? 'disabled' : ''}>
                  <span class="slider"></span>
                </label>
              </div>
              <div class="plugin-card-footer">
                <button type="button" class="btn btn-neutral btn-sm overview-mod-edit" data-mod-id="${escapeHtml(mod.id)}">Edit JSON →</button>
                <button type="button" class="btn btn-danger-ghost btn-sm overview-mod-remove" data-mod-id="${escapeHtml(mod.id)}">Remove</button>
              </div>
            </div>
          `;
        })
        .join('');

      overviewCustomModsGrid.querySelectorAll('.overview-mod-toggle').forEach((chk) => {
        chk.addEventListener('change', (e) => {
          const target = currentSettings.inspectorMods?.mods?.find((m) => m.id === chk.dataset.modId);
          if (target) {
            target.enabled = e.target.checked;
            updateUI();
            persistCurrentSettings();
          }
        });
      });
      overviewCustomModsGrid.querySelectorAll('.overview-mod-edit').forEach((btn) => {
        btn.addEventListener('click', () => {
          const target = currentSettings.inspectorMods?.mods?.find((m) => m.id === btn.dataset.modId);
          if (target) loadModIntoEditor(target);
          navigateToPage('import-plugin', true);
        });
      });
      overviewCustomModsGrid.querySelectorAll('.overview-mod-remove').forEach((btn) => {
        btn.addEventListener('click', () => {
          const modId = btn.dataset.modId;
          currentSettings.inspectorMods.mods = currentSettings.inspectorMods.mods.filter((m) => m.id !== modId);
          if (selectedEditModId === modId) selectedEditModId = '';
          updateUI();
          persistCurrentSettings(() => showStatus('Plugin removed.'));
        });
      });
    }

    // 2. Installed Plugins List (Custom Plugin Importer Page)
    if (pageInstalledModsList) {
      if (!mods.length) {
        pageInstalledModsList.innerHTML =
          '<div style="padding:14px; border:1px dashed var(--border-dark); border-radius:7px; text-align:center; font-size:12px; color:var(--subtext);">No custom plugins installed yet.</div>';
      } else {
        pageInstalledModsList.innerHTML = mods
          .map((mod) => {
            const targetObj = (mod.target && mod.target.objectApiName) || 'Record';
            const keyPrefix = (mod.target && mod.target.keyPrefix) || '';
            const isSelected = selectedEditModId === mod.id;
            const isV2 = mod.schemaVersion === 2;
            return `
              <div class="mod-row-card ${isSelected ? 'selected' : ''}" data-mod-id="${escapeHtml(mod.id)}">
                <div class="mod-row-main" data-mod-id="${escapeHtml(mod.id)}">
                  <div class="mod-row-title">
                    <span>${escapeHtml(mod.name)}</span>
                    <span class="tag-pill">${escapeHtml(targetObj)}${keyPrefix ? ` (${escapeHtml(keyPrefix)})` : ''}</span>
                    ${!isV2 ? `<span class="tag-pill" style="background:#fef3c7; color:#92400e; border-color:#f59e0b;">Legacy v1</span>` : ''}
                  </div>
                  ${mod.description ? `<div class="mod-row-desc">${escapeHtml(mod.description)}</div>` : ''}
                </div>
                <div class="mod-row-actions">
                  <button type="button" class="btn btn-danger-ghost btn-sm page-mod-remove" data-mod-id="${escapeHtml(mod.id)}" title="Remove">✕</button>
                  <label class="switch">
                    <input type="checkbox" class="page-mod-toggle" data-mod-id="${escapeHtml(mod.id)}" ${isV2 && mod.enabled !== false ? 'checked' : ''} ${!isV2 ? 'disabled' : ''}>
                    <span class="slider"></span>
                  </label>
                </div>
              </div>
            `;
          })
          .join('');

        pageInstalledModsList.querySelectorAll('.mod-row-main').forEach((row) => {
          row.addEventListener('click', () => {
            const target = currentSettings.inspectorMods?.mods?.find((m) => m.id === row.dataset.modId);
            if (target) loadModIntoEditor(target);
          });
        });
        pageInstalledModsList.querySelectorAll('.page-mod-toggle').forEach((chk) => {
          chk.addEventListener('change', (e) => {
            const target = currentSettings.inspectorMods?.mods?.find((m) => m.id === chk.dataset.modId);
            if (target) {
              target.enabled = e.target.checked;
              updateUI();
              persistCurrentSettings();
            }
          });
        });
        pageInstalledModsList.querySelectorAll('.page-mod-remove').forEach((btn) => {
          btn.addEventListener('click', () => {
            const modId = btn.dataset.modId;
            currentSettings.inspectorMods.mods = currentSettings.inspectorMods.mods.filter((m) => m.id !== modId);
            if (selectedEditModId === modId) selectedEditModId = '';
            updateUI();
            persistCurrentSettings(() => showStatus('Plugin removed.'));
          });
        });
      }
    }

    applyPluginsFilter();
  }

  function updateUI() {
    if (chkModSubtabs) chkModSubtabs.checked = currentSettings.modules.subtabs !== false;
    if (chkHideAppName) {
      chkHideAppName.checked = !!(currentSettings.subtabs?.hideAppName || currentSettings.hideAppName);
    }
    if (chkModLinkInterceptor) {
      chkModLinkInterceptor.checked = currentSettings.modules.linkInterceptor !== false;
    }
    if (chkModQuickViews) {
      chkModQuickViews.checked = currentSettings.modules.quickViews !== false;
    }
    if (chkModClipboardFix) {
      chkModClipboardFix.checked = currentSettings.modules.clipboardFix !== false;
    }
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
    currentSettings.turbo = normalizeTurboSettings(currentSettings.turbo);
    if (chkModTurbo) {
      chkModTurbo.checked = currentSettings.modules.turboMode === true;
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
    if (chkModLoading) {
      chkModLoading.checked = currentSettings.modules.loadingAnimation === true;
    }

    // Active Plugins Badge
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

    // Themes
    currentSettings.themes = SFEThemes.normalizeThemesConfig(currentSettings);
    currentSettings.modules.theming = Boolean(currentSettings.themes.activeThemeId);
    const activeTheme = SFEThemes.resolveActiveTheme(currentSettings);

    if (themesActiveBadge) {
      themesActiveBadge.textContent = activeTheme ? 'Active' : 'Off';
    }
    if (btnClearActiveTheme) {
      btnClearActiveTheme.style.display = activeTheme ? 'inline-flex' : 'none';
    }

    if (activeTheme) {
      if (themingStatusTitle) themingStatusTitle.textContent = `Active Theme: ${activeTheme.name}`;
      if (themingDesc) {
        themingDesc.textContent = activeTheme.description || `${activeTheme.mode.toUpperCase()} theme applied across Salesforce Lightning.`;
      }
      updateThemeColors(activeTheme.accent);
    } else {
      if (themingStatusTitle) themingStatusTitle.textContent = 'Native Salesforce';
      if (themingDesc) {
        themingDesc.textContent = 'No custom theme active. Toggle any built-in or custom theme below to style Salesforce.';
      }
      updateThemeColors('#0176d3');
    }

    renderStagePreview(mainStageEls, activeTheme, currentSettings.themes.applyToNavigation !== false);
    if (chkApplyNavigation) {
      chkApplyNavigation.checked = currentSettings.themes.applyToNavigation !== false;
    }
    renderThemesCatalog();

    renderModsViews();
    renderKeybindsList();
    updateLoadingPreview();
  }

  const CODE_DISPLAY_MAP = {
    BracketLeft: '[',
    BracketRight: ']',
    Comma: ',',
    Period: '.',
    Slash: '/',
    Backslash: '\\',
    Semicolon: ';',
    Quote: '\'',
    Minus: '-',
    Equal: '=',
    Backquote: '`',
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowLeft: '←',
    ArrowRight: '→',
    Space: 'Space',
    Tab: 'Tab',
    Backspace: 'Backspace'
  };

  function formatKeyCombo(combo) {
    if (!combo) return 'Unbound';
    return combo
      .split('+')
      .map((part) => {
        if (CODE_DISPLAY_MAP[part]) return CODE_DISPLAY_MAP[part];
        if (part.startsWith('Key')) return part.slice(3);
        if (part.startsWith('Digit')) return part.slice(5);
        return part;
      })
      .join(' + ');
  }

  function buildComboFromKeyEvent(event) {
    const ignored = new Set([
      'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight',
      'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight', 'CapsLock'
    ]);
    if (!event || !event.code || ignored.has(event.code)) return '';
    const isFunctionKey = /^F([1-9]|1[0-2])$/.test(event.code);
    if (!event.ctrlKey && !event.altKey && !event.metaKey && !isFunctionKey) {
      return null;
    }
    const parts = [];
    if (event.ctrlKey) parts.push('Ctrl');
    if (event.altKey) parts.push('Alt');
    if (event.shiftKey) parts.push('Shift');
    if (event.metaKey) parts.push('Meta');
    parts.push(event.code);
    return parts.join('+');
  }

  function renderKeybindsList() {
    if (!currentSettings.subtabs) currentSettings.subtabs = {};
    const kb = normalizeKeybinds(currentSettings.subtabs.keybinds);
    currentSettings.subtabs.keybinds = kb;

    if (chkKeybindsEnabled) {
      chkKeybindsEnabled.checked = kb.enabled !== false;
    }
    if (!keybindsList) return;

    keybindsList.innerHTML = KEYBIND_ROWS.map((row) => {
      const combo = kb[row.id] || '';
      const isRec = recordingKeybindId === row.id;
      const cls = isRec ? 'keybind-record-btn recording' : (combo ? 'keybind-record-btn' : 'keybind-record-btn unbound');
      const label = isRec ? 'Press shortcut…' : formatKeyCombo(combo);
      return `
        <div class="keybind-row">
          <div>
            <div class="keybind-row-title">${escapeHtml(row.label)}</div>
            <div class="keybind-row-desc">${escapeHtml(row.desc)}</div>
          </div>
          <div class="keybind-controls">
            <button type="button" class="${cls}" data-kb-id="${escapeHtml(row.id)}" title="Click and press a key combination">${escapeHtml(label)}</button>
            <button type="button" class="btn btn-danger-ghost btn-sm keybind-clear-btn" data-kb-clear="${escapeHtml(row.id)}" title="Clear shortcut">✕</button>
          </div>
        </div>
      `;
    }).join('');

    keybindsList.querySelectorAll('.keybind-record-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.kbId;
        recordingKeybindId = recordingKeybindId === id ? '' : id;
        renderKeybindsList();
      });
    });

    keybindsList.querySelectorAll('.keybind-clear-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.kbClear;
        if (recordingKeybindId === id) recordingKeybindId = '';
        currentSettings.subtabs.keybinds[id] = '';
        renderKeybindsList();
        persistCurrentSettings(() => showStatus('Shortcut cleared.'));
      });
    });
  }

  window.addEventListener(
    'keydown',
    (event) => {
      if (!recordingKeybindId) return;
      event.preventDefault();
      event.stopPropagation();

      if (event.code === 'Escape') {
        recordingKeybindId = '';
        renderKeybindsList();
        return;
      }

      const combo = buildComboFromKeyEvent(event);
      if (combo === '') return;
      if (combo === null) {
        showStatus('Include Ctrl, Alt, Cmd, or a function key (F1–F12).', true);
        return;
      }

      if (!currentSettings.subtabs) currentSettings.subtabs = {};
      currentSettings.subtabs.keybinds = normalizeKeybinds(currentSettings.subtabs.keybinds);
      currentSettings.subtabs.keybinds[recordingKeybindId] = combo;
      currentSettings.subtabs.keybinds.enabled = true;
      recordingKeybindId = '';
      renderKeybindsList();
      persistCurrentSettings(() => showStatus(`Shortcut set to ${formatKeyCombo(combo)}.`));
    },
    true
  );

  if (chkKeybindsEnabled) {
    chkKeybindsEnabled.addEventListener('change', (e) => {
      if (!currentSettings.subtabs) currentSettings.subtabs = {};
      currentSettings.subtabs.keybinds = normalizeKeybinds(currentSettings.subtabs.keybinds);
      currentSettings.subtabs.keybinds.enabled = e.target.checked;
      persistCurrentSettings();
    });
  }

  if (btnResetKeybinds) {
    btnResetKeybinds.addEventListener('click', () => {
      recordingKeybindId = '';
      if (!currentSettings.subtabs) currentSettings.subtabs = {};
      currentSettings.subtabs.keybinds = Object.assign({}, DEFAULT_KEYBINDS);
      renderKeybindsList();
      persistCurrentSettings(() => showStatus('Keybinds reset to defaults.'));
    });
  }

  function installAndSaveModsFromRawText(rawText) {
    let parsed;
    try {
      parsed = JSON.parse(String(rawText || '').trim());
    } catch (err) {
      showStatus(`Invalid JSON: ${err.message || err}`, true);
      return;
    }

    let validated;
    try {
      const incoming = Array.isArray(parsed)
        ? parsed
        : parsed && Array.isArray(parsed.mods)
        ? parsed.mods
        : [parsed];
      if (!incoming.length) throw new Error('No plugin definitions found in JSON.');
      validated = incoming.map(validateModObject);
    } catch (err) {
      showStatus(err.message || String(err), true);
      return;
    }

    const commitWithLatest = (res) => {
      const loaded = res?.sf_enhancer_settings || res?.sf_appearance_settings;
      if (loaded && typeof loaded === 'object') {
        currentSettings = normalizeLoadedSettings(loaded);
      }

      if (!currentSettings.inspectorMods || !Array.isArray(currentSettings.inspectorMods.mods)) {
        currentSettings.inspectorMods = { mods: [] };
      }
      for (const mod of validated) {
        const idx = currentSettings.inspectorMods.mods.findIndex((m) => m.id === mod.id);
        if (idx >= 0) currentSettings.inspectorMods.mods[idx] = mod;
        else currentSettings.inspectorMods.mods.push(mod);
      }
      selectedEditModId = validated[0].id;
      currentSettings.modules.inspectorMods = true;

      if (editorTitleLabel && validated.length === 1) {
        editorTitleLabel.textContent = `Editing: ${validated[0].name}`;
      }
      updateEditorSchemaSummary();
      updateUI();
      persistCurrentSettings(() => {
        showStatus(`Saved ${validated.map((m) => `"${m.name}"`).join(', ')}.`);
      });
    };

    try {
      let ran = false;
      const runOnce = (r) => {
        if (ran) return;
        ran = true;
        commitWithLatest(r || {});
      };
      const p = api.storage.local.get(['sf_enhancer_settings', 'sf_appearance_settings'], runOnce);
      if (p && typeof p.then === 'function') p.then(runOnce).catch(() => runOnce({}));
    } catch (_) {
      commitWithLatest({});
    }
  }

  function handleModFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = String(e.target.result || '');
      if (modJsonTextarea) modJsonTextarea.value = text;
      updateEditorSchemaSummary();
      installAndSaveModsFromRawText(text);
    };
    reader.onerror = () => showStatus('Failed to read JSON file.', true);
    reader.readAsText(file);
  }

  function handleGifFile(file) {
    if (!file) return;
    if (file.name.toLowerCase().endsWith('.json')) {
      navigateToPage('import-plugin', true);
      handleModFile(file);
      return;
    }
    if (!file.type.startsWith('image/')) {
      showStatus('Please select a valid image or GIF file.', true);
      return;
    }

    loadedFileName = `${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
    const reader = new FileReader();
    reader.onload = (e) => {
      currentSettings.loadingImage.url = e.target.result;
      currentSettings.modules.loadingAnimation = true;
      updateUI();
      persistCurrentSettings(() => showStatus(`Saved "${file.name}".`));
    };
    reader.onerror = () => showStatus('Failed to read selected file.', true);
    reader.readAsDataURL(file);
  }

  function triggerDownloadJson(filename, obj) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // Built-in Plugin Listeners
  if (chkModSubtabs) {
    chkModSubtabs.addEventListener('change', (e) => {
      currentSettings.modules.subtabs = e.target.checked;
      updateUI();
      persistCurrentSettings();
    });
  }
  if (chkHideAppName) {
    chkHideAppName.addEventListener('change', (e) => {
      const val = e.target.checked;
      if (!currentSettings.subtabs) currentSettings.subtabs = {};
      currentSettings.subtabs.hideAppName = val;
      currentSettings.hideAppName = val;
      persistCurrentSettings();
    });
  }
  if (chkModLinkInterceptor) {
    chkModLinkInterceptor.addEventListener('change', (e) => {
      currentSettings.modules.linkInterceptor = e.target.checked;
      updateUI();
      persistCurrentSettings();
    });
  }
  if (chkModQuickViews) {
    chkModQuickViews.addEventListener('change', (e) => {
      currentSettings.modules.quickViews = e.target.checked;
      updateUI();
      persistCurrentSettings();
    });
  }
  if (chkModClipboardFix) {
    chkModClipboardFix.addEventListener('change', (e) => {
      currentSettings.modules.clipboardFix = e.target.checked;
      updateUI();
      persistCurrentSettings();
    });
  }
  if (chkModRichTextCodeBlocks) {
    chkModRichTextCodeBlocks.addEventListener('change', (e) => {
      currentSettings.modules.richTextCodeBlocks = e.target.checked;
      updateUI();
      persistCurrentSettings();
    });
  }
  const bindUploaderRteCodeOption = (chk, key) => {
    if (!chk) return;
    chk.addEventListener('change', (e) => {
      currentSettings.rteCode = normalizeRteCodeSettings(currentSettings.rteCode);
      currentSettings.rteCode[key] = e.target.checked;
      persistCurrentSettings();
    });
  };
  bindUploaderRteCodeOption(chkRteToolbarButtons, 'toolbarButtons');
  bindUploaderRteCodeOption(chkRteBacktickPills, 'inlineBacktickPills');
  bindUploaderRteCodeOption(chkRteChatterBridge, 'chatterSaveBridge');
  if (chkModKnowledge) {
    chkModKnowledge.addEventListener('change', (e) => {
      currentSettings.modules.knowledgeQuickAttach = e.target.checked;
      updateUI();
      persistCurrentSettings();
    });
  }
  const bindUploaderKnowledgeOption = (chk, key) => {
    if (!chk) return;
    chk.addEventListener('change', (e) => {
      currentSettings.knowledge = normalizeKnowledgeSettings(currentSettings.knowledge);
      currentSettings.knowledge[key] = e.target.checked;
      persistCurrentSettings();
    });
  };
  bindUploaderKnowledgeOption(chkKbNativeSearch, 'enhanceNativeSearch');
  bindUploaderKnowledgeOption(chkKbArticleBtn, 'articlePageButton');
  if (chkModTurbo) {
    chkModTurbo.addEventListener('change', (e) => {
      currentSettings.modules.turboMode = e.target.checked;
      updateUI();
      persistCurrentSettings();
    });
  }
  const bindUploaderTurboOption = (chk, key) => {
    if (!chk) return;
    chk.addEventListener('change', (e) => {
      currentSettings.turbo = normalizeTurboSettings(currentSettings.turbo);
      currentSettings.turbo[key] = e.target.checked;
      persistCurrentSettings();
    });
  };
  bindUploaderTurboOption(chkTurboContainment, 'workspaceContainment');
  bindUploaderTurboOption(chkTurboInstantUi, 'instantUi');
  bindUploaderTurboOption(chkTurboTelemetry, 'blockTelemetry');
  bindUploaderTurboOption(chkTurboIdleGovernor, 'idleGovernor');
  if (chkModLoading) {
    chkModLoading.addEventListener('change', (e) => {
      currentSettings.modules.loadingAnimation = e.target.checked;
      updateUI();
      persistCurrentSettings();
    });
  }
  if (chkModLoadingStudio) {
    chkModLoadingStudio.addEventListener('change', (e) => {
      currentSettings.modules.loadingAnimation = e.target.checked;
      updateUI();
      persistCurrentSettings();
    });
  }

  // Custom Plugin Editor Toolbar Listeners
  if (modJsonTextarea) {
    modJsonTextarea.addEventListener('input', updateEditorSchemaSummary);
  }
  if (selModTemplate && modJsonTextarea) {
    selModTemplate.addEventListener('change', () => {
      const tplKey = selModTemplate.value;
      if (!tplKey || !STARTER_TEMPLATES[tplKey]) return;
      selectedEditModId = '';
      const tpl = STARTER_TEMPLATES[tplKey];
      if (editorTitleLabel) editorTitleLabel.textContent = `Template: ${tpl.name}`;
      modJsonTextarea.value = JSON.stringify(tpl, null, 2);
      selModTemplate.value = '';
      updateEditorSchemaSummary();
      renderModsViews();
    });
  }
  if (btnFormatModJson && modJsonTextarea) {
    btnFormatModJson.addEventListener('click', () => {
      try {
        const parsed = JSON.parse(modJsonTextarea.value);
        modJsonTextarea.value = JSON.stringify(parsed, null, 2);
        updateEditorSchemaSummary();
      } catch (err) {
        showStatus(`Cannot format invalid JSON: ${err.message || err}`, true);
      }
    });
  }
  if (btnDownloadEditorMod && modJsonTextarea) {
    btnDownloadEditorMod.addEventListener('click', () => {
      try {
        const parsed = JSON.parse(modJsonTextarea.value || '{}');
        const name = (parsed.id || 'plugin').replace(/[^a-zA-Z0-9_-]/g, '-');
        triggerDownloadJson(`${name}.sfe.json`, parsed);
      } catch (err) {
        showStatus(`Cannot download invalid JSON: ${err.message || err}`, true);
      }
    });
  }
  if (btnExportAllMods) {
    btnExportAllMods.addEventListener('click', () => {
      const mods = currentSettings.inspectorMods?.mods || [];
      if (!mods.length) return;
      const payload = mods.length === 1 ? mods[0] : { mods };
      const filename = mods.length === 1 ? `${mods[0].id}.sfe.json` : 'salesforce-enhancer-plugins.sfe.json';
      triggerDownloadJson(filename, payload);
    });
  }
  if (btnSaveModJson) {
    btnSaveModJson.addEventListener('click', () => {
      const raw = modJsonTextarea ? modJsonTextarea.value.trim() : '';
      if (!raw) {
        showStatus('Choose a .sfe.json file, select a template, or paste Plugin JSON first.', true);
        return;
      }
      installAndSaveModsFromRawText(raw);
    });
  }

  // Mod Dropzone
  if (modDropzone && modFileInput) {
    modDropzone.addEventListener('click', () => modFileInput.click());
    modFileInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) handleModFile(file);
      modFileInput.value = '';
    });
    modDropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.stopPropagation();
      modDropzone.classList.add('dragover');
    });
    modDropzone.addEventListener('dragleave', (e) => {
      e.preventDefault();
      e.stopPropagation();
      modDropzone.classList.remove('dragover');
    });
    modDropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      e.stopPropagation();
      modDropzone.classList.remove('dragover');
      const files = e.dataTransfer && e.dataTransfer.files;
      if (files && files.length > 0) handleModFile(files[0]);
    });
  }

  // Loading Animation Studio Listeners
  presetGifCards.forEach((card) => {
    card.addEventListener('click', () => {
      const presetKey = card.dataset.preset;
      if (presetKey === 'custom') {
        if (gifFileInput) gifFileInput.click();
        return;
      }
      const targetUrl = card.dataset.url !== undefined ? card.dataset.url : (PRESET_GIF_MAP[presetKey] || '');
      currentSettings.loadingImage.url = targetUrl;
      currentSettings.modules.loadingAnimation = true;
      loadedFileName = '';
      updateUI();
      persistCurrentSettings(() => showStatus(`Selected ${card.querySelector('.gif-card-name')?.textContent || 'preset'}.`));
    });
  });

  if (gifDropzone && gifFileInput) {
    gifDropzone.addEventListener('click', () => gifFileInput.click());
    gifFileInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) handleGifFile(file);
      gifFileInput.value = '';
    });
    gifDropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.stopPropagation();
      gifDropzone.classList.add('dragover');
    });
    gifDropzone.addEventListener('dragleave', (e) => {
      e.preventDefault();
      e.stopPropagation();
      gifDropzone.classList.remove('dragover');
    });
    gifDropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      e.stopPropagation();
      gifDropzone.classList.remove('dragover');
      const files = e.dataTransfer && e.dataTransfer.files;
      if (files && files.length > 0) handleGifFile(files[0]);
    });
  }

  if (btnLoadUrl && urlInput) {
    btnLoadUrl.addEventListener('click', () => {
      const val = (urlInput.value || '').trim();
      if (!val) {
        showStatus('Please enter an image or GIF URL.', true);
        return;
      }
      currentSettings.loadingImage.url = val;
      currentSettings.modules.loadingAnimation = true;
      loadedFileName = '';
      updateUI();
      persistCurrentSettings(() => showStatus('Image URL saved.'));
    });
    urlInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') btnLoadUrl.click();
    });
  }

  sizeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      currentSettings.loadingImage.size = parseInt(btn.dataset.size, 10);
      updateUI();
      persistCurrentSettings();
    });
  });

  if (chkRotate) {
    chkRotate.addEventListener('change', (e) => {
      currentSettings.loadingImage.rotate = e.target.checked;
      updateUI();
      persistCurrentSettings();
    });
  }

  // Smart JSON router: distinguishes .sfe-theme.json (Themes) from .sfe.json (Plugins)
  function isLikelyThemeJsonObject(obj) {
    if (!obj || typeof obj !== 'object') return false;
    if (Array.isArray(obj.themes)) return true;
    const item = Array.isArray(obj) ? obj[0] : obj;
    if (!item || typeof item !== 'object') return false;
    if (item.target || item.view || item.pipeline) return false;
    return Boolean(item.colors || item.mode === 'dark' || item.mode === 'light' || item.mode === 'accent');
  }

  function installThemesFromRawText(rawText) {
    let parsed;
    try {
      parsed = JSON.parse(String(rawText || '').trim());
    } catch (err) {
      showStatus(`Invalid Theme JSON: ${err.message || err}`, true);
      return;
    }

    let normalizedList;
    try {
      const incoming = Array.isArray(parsed)
        ? parsed
        : parsed && Array.isArray(parsed.themes)
          ? parsed.themes
          : [parsed];
      if (!incoming.length) throw new Error('No theme definitions found in JSON.');
      normalizedList = incoming.map((item) => SFEThemes.validateAndNormalizeTheme(item, { strict: true }));
    } catch (err) {
      showStatus(err.message || String(err), true);
      return;
    }

    currentSettings.themes = SFEThemes.normalizeThemesConfig(currentSettings);
    for (const theme of normalizedList) {
      const idx = currentSettings.themes.customThemes.findIndex((t) => t.id === theme.id);
      if (idx >= 0) currentSettings.themes.customThemes[idx] = theme;
      else currentSettings.themes.customThemes.unshift(theme);
    }
    currentSettings.themes.activeThemeId = normalizedList[0].id;
    currentSettings.modules.theming = true;
    navigateToPage('themes', true);
    updateUI();
    persistCurrentSettings(() => {
      showStatus(`Imported and activated ${normalizedList.map((t) => `"${t.name}"`).join(', ')}.`);
    });
  }

  function handleThemeFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      installThemesFromRawText(String(e.target.result || ''));
    };
    reader.onerror = () => showStatus('Failed to read theme JSON file.', true);
    reader.readAsText(file);
  }

  function routeDroppedJsonFile(file) {
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.sfe-theme.json')) {
      handleThemeFile(file);
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = String(e.target.result || '');
      try {
        const parsed = JSON.parse(text);
        if (isLikelyThemeJsonObject(parsed)) {
          installThemesFromRawText(text);
          return;
        }
      } catch (_) {}
      navigateToPage('import-plugin', true);
      if (modJsonTextarea) modJsonTextarea.value = text;
      updateEditorSchemaSummary();
      installAndSaveModsFromRawText(text);
    };
    reader.readAsText(file);
  }

  // Global window drop & paste routed cleanly to the appropriate upload handler
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    const files = e.dataTransfer && e.dataTransfer.files;
    if (files && files.length > 0) {
      const f = files[0];
      if (f.name.toLowerCase().endsWith('.json')) {
        routeDroppedJsonFile(f);
      } else {
        navigateToPage('loading-animation', true);
        handleGifFile(f);
      }
    }
  });

  window.addEventListener('paste', (e) => {
    if (e.target && (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT')) return;
    const clipboard = e.clipboardData;
    if (!clipboard) return;
    if (clipboard.files && clipboard.files.length > 0) {
      const f = clipboard.files[0];
      if (f.name.toLowerCase().endsWith('.json')) {
        routeDroppedJsonFile(f);
      } else {
        navigateToPage('loading-animation', true);
        handleGifFile(f);
      }
      return;
    }
    const text = clipboard.getData('text');
    if (text && (text.startsWith('http://') || text.startsWith('https://') || text.startsWith('data:image/'))) {
      if (urlInput) urlInput.value = text.trim();
      currentSettings.loadingImage.url = text.trim();
      currentSettings.modules.loadingAnimation = true;
      loadedFileName = '';
      updateUI();
      persistCurrentSettings(() => showStatus('Image URL applied.'));
    }
  });

  // =========================================================================
  // UNIFIED THEMES & THEME STUDIO LISTENERS
  // =========================================================================
  function buildStudioThemeObject() {
    const cleanName = (studioThemeName?.value || '').trim() || 'Custom Theme';
    const desiredId = studioEditingThemeId || SFEThemes.slugifyThemeId(cleanName);
    return SFEThemes.validateAndNormalizeTheme({
      id: desiredId,
      name: cleanName,
      description: (studioThemeDesc?.value || '').trim(),
      author: (studioThemeAuthor?.value || '').trim() || 'Custom',
      mode: studioDraft.mode,
      colors: Object.assign({}, studioDraft.colors)
    });
  }

  function syncStudioPreviewAndJson(skipJsonBox = false) {
    const built = buildStudioThemeObject();
    if (!built) return;
    const enriched = SFEThemes.enrichThemeTokens(built);
    renderStagePreview(studioStageEls, enriched, true);

    if (studioContrastBadge) {
      if (built.mode === 'accent') {
        const ratio = SFEThemes.getContrastRatio(enriched.accent, '#ffffff');
        studioContrastBadge.textContent = `Accent vs White: ${ratio.toFixed(1)}:1`;
      } else {
        const ratio = SFEThemes.getContrastRatio(enriched.text, enriched.surface);
        const grade = ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'Low';
        studioContrastBadge.textContent = `Text Contrast: ${ratio.toFixed(1)}:1 (${grade})`;
      }
    }

    studioModeBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.studioMode === studioDraft.mode);
    });
    if (studioAccentHint) {
      studioAccentHint.style.display = studioDraft.mode === 'accent' ? 'block' : 'none';
    }

    if (studioTokensGrid) {
      studioTokensGrid.querySelectorAll('.token-item').forEach((row) => {
        const key = row.dataset.tokenKey;
        const isSurface = key !== 'accent';
        row.classList.toggle('dimmed', studioDraft.mode === 'accent' && isSurface);
        const picker = row.querySelector('.token-color-picker');
        const hexIn = row.querySelector('.token-hex-input');
        const val = SFEThemes.normalizeHex(studioDraft.colors[key], '#0176d3');
        if (picker && picker.value !== val) picker.value = val;
        if (hexIn && document.activeElement !== hexIn) hexIn.value = val;
      });
    }

    if (!skipJsonBox && studioJsonTextarea) {
      const exportObj = {
        schemaVersion: SFEThemes.THEME_SCHEMA_VERSION,
        id: built.id,
        name: built.name,
        description: built.description,
        author: built.author,
        mode: built.mode,
        colors: built.colors
      };
      studioJsonTextarea.value = JSON.stringify(exportObj, null, 2);
      if (studioValidationMsg) {
        studioValidationMsg.style.color = 'var(--subtext)';
        studioValidationMsg.textContent = 'Synced with controls above.';
      }
    }
  }

  function renderStudioTokenInputs() {
    if (!studioTokensGrid) return;
    studioTokensGrid.innerHTML = TOKEN_FIELDS.map(
      (f) => `
        <div class="token-item" data-token-key="${f.key}">
          <div class="token-item-meta">
            <div class="token-item-name">${escapeHtml(f.label)}</div>
            <div class="token-item-sub">${escapeHtml(f.sub)}</div>
          </div>
          <div class="token-item-controls">
            <input type="color" class="token-color-picker" data-token-key="${f.key}" value="${escapeHtml(studioDraft.colors[f.key] || '#0176d3')}">
            <input type="text" class="token-hex-input" data-token-key="${f.key}" value="${escapeHtml(studioDraft.colors[f.key] || '#0176d3')}" maxlength="7">
          </div>
        </div>
      `
    ).join('');

    studioTokensGrid.querySelectorAll('.token-color-picker').forEach((picker) => {
      picker.addEventListener('input', (e) => {
        const key = picker.dataset.tokenKey;
        studioDraft.colors[key] = SFEThemes.normalizeHex(e.target.value, studioDraft.colors[key]);
        const hexIn = studioTokensGrid.querySelector(`.token-hex-input[data-token-key="${key}"]`);
        if (hexIn) hexIn.value = studioDraft.colors[key];
        syncStudioPreviewAndJson(false);
      });
    });

    studioTokensGrid.querySelectorAll('.token-hex-input').forEach((hexIn) => {
      hexIn.addEventListener('input', (e) => {
        let raw = e.target.value.trim();
        if (raw && !raw.startsWith('#')) raw = '#' + raw;
        if (/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(raw)) {
          const key = hexIn.dataset.tokenKey;
          studioDraft.colors[key] = SFEThemes.normalizeHex(raw, studioDraft.colors[key]);
          syncStudioPreviewAndJson(false);
        }
      });
      hexIn.addEventListener('blur', () => {
        const key = hexIn.dataset.tokenKey;
        hexIn.value = studioDraft.colors[key];
      });
    });
  }

  function openThemeStudio(baseTheme = null, { isEdit = false } = {}) {
    if (!themeStudioBackdrop) return;
    if (baseTheme) {
      studioEditingThemeId = isEdit ? baseTheme.id : null;
      studioDraft = {
        id: isEdit ? baseTheme.id : '',
        name: baseTheme.name || 'Custom Theme',
        description: baseTheme.description || '',
        author: baseTheme.author || 'Custom',
        mode: baseTheme.mode || 'dark',
        colors: Object.assign({}, SFEThemes.enrichThemeTokens(baseTheme).colors)
      };
    } else {
      studioEditingThemeId = null;
      studioDraft = {
        id: '',
        name: 'Midnight Indigo',
        description: 'Custom dark palette for Salesforce Lightning.',
        author: 'Custom',
        mode: 'dark',
        colors: SFEThemes.derivePaletteFromSeed('dark', '#161822', '#6366f1')
      };
    }

    if (studioModalTitle) {
      studioModalTitle.textContent = isEdit ? `Edit Theme: ${studioDraft.name}` : 'Create Custom Theme';
    }
    if (studioThemeName) studioThemeName.value = studioDraft.name;
    if (studioThemeAuthor) studioThemeAuthor.value = studioDraft.author;
    if (studioThemeDesc) studioThemeDesc.value = studioDraft.description;

    renderStudioTokenInputs();
    syncStudioPreviewAndJson(false);
    themeStudioBackdrop.classList.add('open');
  }

  function closeThemeStudio() {
    if (themeStudioBackdrop) themeStudioBackdrop.classList.remove('open');
  }

  function commitStudioTheme(activateAfterSave) {
    const rawName = (studioThemeName?.value || '').trim();
    if (!rawName) {
      if (studioValidationMsg) {
        studioValidationMsg.style.color = '#b91c1c';
        studioValidationMsg.textContent = 'Please enter a Theme Name.';
      }
      if (studioThemeName) studioThemeName.focus();
      return;
    }

    const themeObj = buildStudioThemeObject();
    if (!themeObj) return;

    currentSettings.themes = SFEThemes.normalizeThemesConfig(currentSettings);
    const list = currentSettings.themes.customThemes;

    if (studioEditingThemeId) {
      const existingIdx = list.findIndex((t) => t.id === studioEditingThemeId);
      themeObj.id = studioEditingThemeId;
      if (existingIdx >= 0) list[existingIdx] = themeObj;
      else list.unshift(themeObj);
    } else {
      // Ensure unique ID when creating a brand-new custom theme
      let baseId = themeObj.id;
      let suffix = 2;
      while (list.some((t) => t.id === themeObj.id) || SFEThemes.BUILTIN_THEMES.some((b) => b.id === themeObj.id)) {
        themeObj.id = `${baseId}-${suffix++}`;
      }
      list.unshift(themeObj);
    }

    if (activateAfterSave) {
      currentSettings.themes.activeThemeId = themeObj.id;
    }
    currentSettings.modules.theming = Boolean(currentSettings.themes.activeThemeId);

    closeThemeStudio();
    updateUI();
    persistCurrentSettings(() => {
      showStatus(
        activateAfterSave
          ? `Saved and activated "${themeObj.name}".`
          : `Saved custom theme "${themeObj.name}".`
      );
    });
  }

  if (btnHeaderNewTheme) {
    btnHeaderNewTheme.addEventListener('click', () => openThemeStudio(null, { isEdit: false }));
  }
  if (btnHeaderImportTheme && themeFileInput) {
    btnHeaderImportTheme.addEventListener('click', () => themeFileInput.click());
    themeFileInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) handleThemeFile(file);
      themeFileInput.value = '';
    });
  }
  if (btnClearActiveTheme) {
    btnClearActiveTheme.addEventListener('click', () => {
      currentSettings.themes.activeThemeId = null;
      currentSettings.modules.theming = false;
      updateUI();
      persistThemeThrottled(() => showStatus('Returned to Native Salesforce theme.'));
    });
  }
  if (chkApplyNavigation) {
    chkApplyNavigation.addEventListener('change', (e) => {
      currentSettings.themes.applyToNavigation = e.target.checked;
      updateUI();
      persistThemeThrottled();
    });
  }
  if (txtSearchThemes) {
    txtSearchThemes.addEventListener('input', renderThemesCatalog);
  }
  themeFilterPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      activeThemeFilter = pill.dataset.themeFilter || 'all';
      themeFilterPills.forEach((p) => p.classList.toggle('active', p === pill));
      renderThemesCatalog();
    });
  });

  if (btnCloseThemeStudio) btnCloseThemeStudio.addEventListener('click', closeThemeStudio);
  if (btnCancelThemeStudio) btnCancelThemeStudio.addEventListener('click', closeThemeStudio);
  if (themeStudioBackdrop) {
    themeStudioBackdrop.addEventListener('click', (e) => {
      if (e.target === themeStudioBackdrop) closeThemeStudio();
    });
  }
  [studioThemeName, studioThemeAuthor, studioThemeDesc].forEach((inp) => {
    if (inp) inp.addEventListener('input', () => syncStudioPreviewAndJson(false));
  });
  studioModeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextMode = btn.dataset.studioMode || 'dark';
      const prevMode = studioDraft.mode;
      studioDraft.mode = nextMode;
      if (prevMode !== nextMode && nextMode !== 'accent') {
        const defaultBg = nextMode === 'dark' ? '#161822' : '#f5f2eb';
        studioDraft.colors = SFEThemes.derivePaletteFromSeed(nextMode, defaultBg, studioDraft.colors.accent);
      }
      syncStudioPreviewAndJson(false);
    });
  });
  if (btnAutoDerivePalette) {
    btnAutoDerivePalette.addEventListener('click', () => {
      studioDraft.colors = SFEThemes.derivePaletteFromSeed(
        studioDraft.mode,
        studioDraft.colors.bg,
        studioDraft.colors.accent
      );
      syncStudioPreviewAndJson(false);
    });
  }
  if (btnApplyStudioJson && studioJsonTextarea) {
    btnApplyStudioJson.addEventListener('click', () => {
      try {
        const parsed = JSON.parse(studioJsonTextarea.value);
        const valid = SFEThemes.validateAndNormalizeTheme(parsed, { strict: true });
        studioDraft.name = valid.name;
        studioDraft.description = valid.description;
        studioDraft.author = valid.author;
        studioDraft.mode = valid.mode;
        studioDraft.colors = Object.assign({}, valid.colors);
        if (studioThemeName) studioThemeName.value = valid.name;
        if (studioThemeAuthor) studioThemeAuthor.value = valid.author;
        if (studioThemeDesc) studioThemeDesc.value = valid.description;
        syncStudioPreviewAndJson(false);
        if (studioValidationMsg) {
          studioValidationMsg.style.color = '#065f46';
          studioValidationMsg.textContent = 'Valid .sfe-theme.json applied to controls.';
        }
      } catch (err) {
        if (studioValidationMsg) {
          studioValidationMsg.style.color = '#b91c1c';
          studioValidationMsg.textContent = `JSON error: ${err.message || err}`;
        }
      }
    });
  }
  if (btnExportStudioTheme) {
    btnExportStudioTheme.addEventListener('click', () => {
      const built = buildStudioThemeObject();
      if (!built) return;
      triggerDownloadJson(`${built.id}.sfe-theme.json`, {
        schemaVersion: SFEThemes.THEME_SCHEMA_VERSION,
        id: built.id,
        name: built.name,
        description: built.description,
        author: built.author,
        mode: built.mode,
        colors: built.colors
      });
    });
  }
  if (btnSaveThemeOnly) {
    btnSaveThemeOnly.addEventListener('click', () => commitStudioTheme(false));
  }
  if (btnSaveAndActivateTheme) {
    btnSaveAndActivateTheme.addEventListener('click', () => commitStudioTheme(true));
  }

  if (btnReset) {
    btnReset.addEventListener('click', () => {
      if (confirm('Reset all Salesforce Enhancer settings to defaults?')) {
        currentSettings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
        selectedEditModId = '';
        if (modJsonTextarea) modJsonTextarea.value = '';
        if (urlInput) urlInput.value = '';
        updateEditorSchemaSummary();
        updateUI();
        persistCurrentSettings(() => showStatus('Reset to default settings.'));
      }
    });
  }

  if (api && api.storage && api.storage.onChanged) {
    api.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes.sf_enhancer_settings?.newValue) {
        currentSettings = normalizeLoadedSettings(changes.sf_enhancer_settings.newValue);
        updateUI();
      }
    });
  }

  function loadInitialSettings() {
    navigateToPage(activePage, false);

    if (!api || !api.storage || !api.storage.local) {
      updateUI();
      if (activePage === 'themes') {
        if (initialEditThemeId) {
          const found = SFEThemes.resolveThemeById(currentSettings, initialEditThemeId);
          if (found && !found.builtin) openThemeStudio(found, { isEdit: true });
        } else if (initialStudioParam === 'new') {
          openThemeStudio(null, { isEdit: false });
        }
      }
      return;
    }
    try {
      api.storage.local.get(['sf_enhancer_settings', 'sf_appearance_settings'], (res) => {
        const loaded = res?.sf_enhancer_settings || res?.sf_appearance_settings;
        if (loaded && typeof loaded === 'object') {
          currentSettings = normalizeLoadedSettings(loaded);
        }
        if (
          urlInput &&
          currentSettings.loadingImage.url &&
          !currentSettings.loadingImage.url.startsWith('data:') &&
          currentSettings.loadingImage.url !== GIF_PARROT &&
          currentSettings.loadingImage.url !== GIF_NYAN
        ) {
          urlInput.value = currentSettings.loadingImage.url;
        }
        if (initialEditModId && modJsonTextarea) {
          const target = currentSettings.inspectorMods?.mods?.find((m) => m.id === initialEditModId);
          if (target) {
            loadModIntoEditor(target);
          }
        } else if (
          activePage === 'import-plugin' &&
          modJsonTextarea &&
          !modJsonTextarea.value.trim() &&
          currentSettings.inspectorMods?.mods?.length
        ) {
          loadModIntoEditor(currentSettings.inspectorMods.mods[0]);
        }
        updateEditorSchemaSummary();
        updateUI();
        if (activePage === 'themes') {
          if (initialEditThemeId) {
            const found = SFEThemes.resolveThemeById(currentSettings, initialEditThemeId);
            if (found && !found.builtin) openThemeStudio(found, { isEdit: true });
          } else if (initialStudioParam === 'new') {
            openThemeStudio(null, { isEdit: false });
          }
        }
      });
    } catch (_) {
      updateUI();
    }
  }

  loadInitialSettings();
})();
