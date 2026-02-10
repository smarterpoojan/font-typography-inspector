# Font Typography Inspector (Chrome Extension, Manifest V3)

Font Typography Inspector is a **fully offline**, **no-tracking**, vanilla JavaScript Chrome Extension for inspecting typography styles directly on any webpage.

## Features

- Enable inspector mode from popup, toolbar click, or keyboard shortcut (`Ctrl + Shift + F`)
- Hover highlight on text elements when inspection mode is active
- Click any text element to inspect typography details:
  - `font-family`
  - `font-size`
  - `font-weight`
  - `line-height`
  - `letter-spacing`
  - `text-transform`
  - `text-align`
  - `font-style`
  - `color` (RGB + HEX)
  - `background-color`
- Floating panel near selected text (non-disruptive to page layout)
- Copy button for every property
- `Copy All CSS` button
- Close button on panel
- Escape key (`Esc`) exits inspector mode quickly

## Project Structure

```text
/font-typography-inspector
  ├── manifest.json
  ├── content.js
  ├── background.js
  ├── popup.html
  ├── popup.css
  ├── popup.js
  ├── inspector.css
  ├── icons/
  │   └── README.md
  └── README.md
```

## File Overview

- `manifest.json`: Extension metadata, permissions, command shortcut, service worker, and popup wiring.
- `background.js`: Service worker that injects scripts/CSS into the active tab and toggles inspector mode.
- `content.js`: In-page interaction logic (hover, click, computed style extraction, floating inspector panel, copy actions).
- `inspector.css`: Styles for hover outlines and floating inspector panel.
- `popup.html`, `popup.css`, `popup.js`: Action popup UI and toggle trigger.
- `icons/`: Notes about icon files. (PNG icons can be added later for store packaging.)

## Permissions

This extension uses only:

- `activeTab`
- `scripting`

No `tabs`, `history`, analytics, remote APIs, or external frameworks are used.

## How to Load the Extension in Chrome

1. Open Chrome and go to `chrome://extensions`.
2. Enable **Developer mode** (top-right).
3. Click **Load unpacked**.
4. Select this project folder: `/font-typography-inspector`.

## How to Use

1. Open any standard `http(s)` webpage.
2. Activate the extension using one of these methods:
   - Click extension icon and press **Toggle Inspector Mode** in popup.
   - Click extension toolbar icon directly.
   - Press **Ctrl + Shift + F**.
3. Move cursor over text elements to see hover highlight.
4. Click a text element to open the typography inspector panel.
5. Use **Copy** buttons per property, or **Copy All CSS** for full block.
6. Use **✕** to close the panel, or press **Esc** to exit inspector mode.

## Privacy

- Works offline.
- Collects no user data.
- Sends no data anywhere.
- Injects no ads.


## Codex PR compatibility

To avoid Codex PR generation errors such as **"Binary files are not supported"**, this repo version is kept text-only (no binary PNGs committed).

Before Chrome Web Store submission, add `icon16.png`, `icon48.png`, and `icon128.png`, and re-add the `icons` block in `manifest.json`.
