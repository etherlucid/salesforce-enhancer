# Salesforce Enhancer

Salesforce Enhancer is a browser extension for Salesforce Lightning Experience with deep workspace and tab management for **Lightning Console apps** (such as Service Console, Sales Console, and custom Console apps) alongside Lightning-wide productivity tools like Quick Views pinning, composable Custom Plugins (`.sfe.json`), unified Built-in & Custom Themes (`.sfe-theme.json`), and custom loading animations.

## Features

### Lightning Console Apps

These features activate automatically inside Lightning Console apps and stay out of the way in Standard Navigation apps and Setup:

- **Subtabs & Shortcuts**:
  - `Alt+Click` opens records as subtabs (`Alt+Shift+Click` in the background); `Cmd/Ctrl+Click` opens new primary workspace tabs (`Cmd/Ctrl+Shift+Click` in the background). Outside Console apps, native browser `Cmd/Ctrl+Click` behavior is preserved.
  - Bidirectional tab drag-and-drop to convert workspaces into subtabs, promote subtabs into workspaces, move subtabs between workspaces, or swap the **workspace owner** by moving a subtab into the first position (via drag-and-drop or `Reorder Tab Left`) or dragging the workspace owner out of the first position to promote the 2nd tab (with a confirmation prompt that warns about tab reloads and active Messaging/Chat/Voice sessions).
  - Right-click any Console tab to open its native `▾` action dropdown (`Shift + Right-Click` preserves the browser menu).
  - Confirmation prompt before merging a workspace that contains multiple tabs.
  - Optional toggle for a compact Console header that hides the Console app label and condenses the active Console navigation item into an icon button.
- **Customizable Tab & Subtab Keybinds**: Navigate continuously across visible workspaces, **"More"** overflow tabs, and subtabs, reorder tabs/subtabs left or right (including pinned tabs within the pinned group), promote subtabs, move tabs across workspaces, and close active tabs via keyboard shortcuts. All shortcuts can be rebound or cleared on the Extension Site's **Keybinds** page.
- **Link Interceptor**: Routes external Salesforce Lightning and Knowledge article links (`/lightning/...`, `/articles/...`, `/lightning/articles/...`) into an open Lightning Console tab instead of spawning duplicate browser tabs. Standard Navigation tabs are never overwritten.

### All Salesforce Lightning Apps

- **Quick Views**: Pin favorite list views to the top of the List View Switcher dropdown with manual reordering and A–Z sorting.
- **Clipboard Fix**: Built-in plugin that fixes empty or truncated Chromium copies from Salesforce Lightning Shadow DOM `<slot>` fields (Highlights Panel values, Knowledge articles, and record detail sections).
- **Rich Text Code Blocks**: Opt-in built-in plugin (disabled by default, live-toggleable with 3 individual sub-options) that adds SLDS-matching **Inline Code** (`</>`) and **Code Block** (`[>_]`) buttons directly into Rich Text editor toolbars, renders inline `` `backtick` `` spans as copy-clean monospace pills inside Case Feeds and read-only Rich Text fields, and transparently bridges Quill's `<pre class="ql-syntax">` blocks ↔ multi-line `<code>` tags at the network boundary for Chatter `FeedItem.RawBody` compatibility.
- **Knowledge Quick Attach**: Built-in Service Cloud plugin that enhances Salesforce's native Knowledge UI in place—adding 1-click paperclip Attach buttons and Compact/Full-layout SLDS hover previews inside Knowledge search suggestions, instant Article ID / Number priority in suggestions, immediate pre-load Attach buttons on search result rows, inline paperclip attach buttons on open Knowledge Console tabs, and an "Attach to Case" button on open Knowledge article pages/subtabs.
- **Turbo Mode**: Built-in performance plugin (disabled by default, live-toggleable with 4 individual sub-options) that isolates inactive Console workspaces & tab panels with `content-visibility: hidden` / CSS containment (while exempting CTI/softphone frames), virtualizes off-screen Case Feed & Activity Timeline items, snaps UI transitions to `0ms` while stopping infinite 60fps background stencil shimmers, short-circuits fire-and-forget Salesforce `AILTN`/`O11Y` telemetry beacons & CTI debug log floods, and freezes hidden workspace iframes.
- **Custom Plugins (`.sfe.json`, Schema v2)**: Composable, org-agnostic declarative plugin engine (zero `eval()`). Chain arbitrary `record`, `relatedList`, `dateStatus`, `classify`, `filter`, `dedupe`, `rollup`, `sort`, and `compute` steps and render SLDS-native UI blocks (`badgeRow`, `fieldGrid`, `metaRow`, `drawer`, `list`, `alert`, `actionRow`) across **Hover Previews**, **Highlights Panels**, **Record Banners**, **Subheaders**, **Left Panes**, **Center Panes**, and **Right Panes** (with declarative section anchoring, selectable chrome modes, and universal cross-object target resolution on both Console and Standard Navigation pages).
- **Unified Themes & Theme Studio (`.sfe-theme.json`)**: One searchable catalog of 11 built-in themes (Catppuccin Mocha, Tokyo Night, Gruvbox Dark/Light, Dracula, Nord, One Dark, Solarized Dark/Light, Rosé Pine Dawn, and Classic Accent) alongside user-created custom palettes. Build Dark, Light, or Accent-only themes in the interactive Theme Studio with one-click palette generation, live WCAG contrast checks, and `.sfe-theme.json` import/export. Powered by `:root` CSS custom properties and shared Constructable `CSSStyleSheet` adoption across LWC Shadow DOM.
- **Loading Animation**: Built-in plugin to replace the default Salesforce spinner with bundled offline presets (`Parrot`, `Nyan Cat`) or a custom uploaded GIF/image/URL, with configurable display size (`48px`–`128px`) and rotation. Disabled by default.

### Extension Experience

- **Multi-Page Extension Site**: Full browser-tab settings site (`options_ui`) with dedicated pages for **Plugins**, **Keybinds**, **Themes**, **Custom Plugins** (`.sfe.json` uploader, starter templates, live v2 validator, and JSON editor), and **Loading Animation**.
- **Offline and Private**: Runs locally with zero telemetry, zero analytics, and permissions scoped strictly to Salesforce domains.

## Custom Plugins (`.sfe.json` — Schema v2)

Custom plugins are declarative `.sfe.json` files (`"schemaVersion": 2`) executed safely with zero dynamic JavaScript. Built-in starter templates (Record Card, Related List, Alert Banner, and Multi-Hop Rollup) are included on the Extension Site's **Custom Plugins** page.

- **Mount targets (`mounts`)**: Unified declarative mounting across `leftPane`, `centerPane`, `rightPane`, `subheader`, `highlightsPanel`, `recordBanner`, `hoverPanel`, plus an optional `mounts.placements` array for multi-placement plugins. Every mount supports `true` or an object with `view` (arbitrary named view), `position` (`betweenSections`, `regionStart`, `regionEnd`, `beforeSection`, `afterSection`, `sectionStart`, `sectionEnd`), `sectionGap` (per-plugin native gap multiplier such as `0.5`, `1`, `"half"`, `"full"`, `"tight"`, `"raw"`, or `{ "top": 0.25, "bottom": 0.75 }`), `sectionIndex` / `sectionMatch` (`tag`, `componentId`, `headerContains`, `textContains`), `chrome` (`card`, `strip`, `cardFooter`, `cardHeader`, `subtle`), `showHeader`, `collapsible`, token `spacing`, `when`, and universal cross-object `onObject` + `resolveTarget`.
- **Composable `data` steps**: `record`, `relatedList` (supports `forEach` fan-out & `attachAs`), `dateStatus`, `classify`, `filter`, `dedupe`, `rollup`, `sort`, and `compute` (`count`, `sum`, `min`, `max`, `first`, `last`, `unique`, `uniqueJoin`, `filter`, `map`, `any`, `all`, `daysFromToday`, `bizDaysFromToday`, `hoursFromNow`, `dateDiff`, `formatDate`, `math`, `replace`, `trim`, `split`, `slice`, `match`, `lower`, `upper`, `coalesce`, `diff`, `cond`, `template`, `joinParts`, `cases`).
- **Declarative `view` blocks**: Arbitrary named `view.<viewName>` arrays of `badgeRow` (with `size`: `xs | sm | md`), `fieldGrid`, `metaRow`, `drawer`, `list`, `alert`, and `actionRow`, with allowlisted layout tokens (`align`, `gap`, `wrap`, `dividerTop`, `dividerBottom`, `padding`, `margin`), chained `{{path || fallback | default:...|trim|upper|lower|truncate:...|date|datetime|number:...|currency:...|join:...|replace:...:...|count}}` formatters, and strict HTML escaping.
- **Note**: v1.4.0 is a clean break to `schemaVersion: 2` (`.sfe.json`). Legacy v1 `.mod.json` definitions are flagged in the UI and ignored until migrated.

## Default Keybinds

Shortcuts are active in Lightning Console apps, match by layout-independent `event.code`, ignore keypresses inside inputs/textareas/rich-text editors, and can be customized or cleared under **Keybinds** on the extension page.

| Action | Default Shortcut |
| --- | --- |
| Previous Workspace Tab | `Ctrl + Shift + [` |
| Next Workspace Tab | `Ctrl + Shift + ]` |
| Previous Subtab *(cycles workspace + subtabs)* | `Ctrl + Alt + [` |
| Next Subtab *(cycles workspace + subtabs)* | `Ctrl + Alt + ]` |
| Reorder Tab / Subtab Left *(including pinned tabs)* | `Ctrl + Alt + ,` |
| Reorder Tab / Subtab Right *(including pinned tabs)* | `Ctrl + Alt + .` |
| Promote Subtab to Workspace | `Ctrl + Shift + \` |
| Move Tab / Subtab to Previous Workspace | `Ctrl + Shift + ,` |
| Move Tab / Subtab to Next Workspace | `Ctrl + Shift + .` |
| Close Active Tab / Subtab | `Ctrl + Shift + Backspace` |

## Installation

### Chromium-Based Browsers (Chrome, Edge, Brave, Arc)

1. Clone or download this repository:
   ```bash
   git clone https://github.com/etherlucid/salesforce-enhancer.git
   ```
2. Navigate to `chrome://extensions` in your browser.
3. Enable **Developer mode** in the upper-right corner.
4. Click **Load unpacked** and select the `chrome/` directory.

### Firefox

1. Clone or download this repository:
   ```bash
   git clone https://github.com/etherlucid/salesforce-enhancer.git
   ```
2. Navigate to `about:debugging#/runtime/this-firefox` in Firefox.
3. Click **Load Temporary Add-on...** and select `firefox/manifest.json`.

Packaged `.zip` archives are also available under [Releases](https://github.com/etherlucid/salesforce-enhancer/releases).

## Building from Source

To package distribution archives for both browsers:

```bash
chmod +x build.sh
./build.sh
```

Output `.zip` files are generated in the `dist/` directory:
- `dist/salesforce-enhancer-chrome.zip`
- `dist/salesforce-enhancer-firefox.zip`

## Technical Details

- **Chromium (Manifest V3)**: Declares `page-script.js` in the `MAIN` execution world (`"world": "MAIN"`), allowing direct access to Salesforce's global `window.$A` object and Console Workspace API while adhering to Salesforce's Content Security Policy (CSP).
- **Firefox (Manifest V2)**: Injects `page-script.js` into the page context and bridges settings/events with `content.js` via `window.postMessage`, validating `origin` on every event.
- **Security**: Origin validation is enforced across cross-frame communications, color inputs are validated with regular expressions, and navigation targets are sanitized to block `javascript:`, `data:`, and `vbscript:` URIs.

## License

This project is licensed under the [MIT License](LICENSE).
