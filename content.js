// Font Typography Inspector content script
// Handles in-page interaction, hover highlighting, click inspection,
// and rendering/copying typography information.
(() => {
  if (window.__fontTypographyInspectorLoaded) {
    // If script is already present, only react to explicit messages.
    return;
  }
  window.__fontTypographyInspectorLoaded = true;

  const INSPECTOR_STATE = {
    enabled: false,
    highlightedEl: null,
    panelEl: null,
    selectedEl: null
  };

  const INSPECTOR_CLASS = 'fti-highlight';
  const PANEL_CLASS = 'fti-panel';

  const ensureStylesheet = () => {
    if (document.getElementById('fti-stylesheet')) {
      return;
    }

    const link = document.createElement('link');
    link.id = 'fti-stylesheet';
    link.rel = 'stylesheet';
    link.type = 'text/css';
    link.href = chrome.runtime.getURL('inspector.css');
    (document.head || document.documentElement).appendChild(link);
  };

  const hasInspectableText = (el) => {
    if (!el || el.nodeType !== Node.ELEMENT_NODE) {
      return false;
    }

    const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!text) {
      return false;
    }

    const style = window.getComputedStyle(el);
    return style.visibility !== 'hidden' && style.display !== 'none';
  };

  const findInspectableElement = (target) => {
    let node = target;
    while (node && node !== document.body) {
      if (hasInspectableText(node)) {
        return node;
      }
      node = node.parentElement;
    }
    return null;
  };

  const rgbToHex = (rgbValue) => {
    const match = rgbValue.match(/\d+/g);
    if (!match || match.length < 3) {
      return '#000000';
    }

    const [r, g, b] = match.slice(0, 3).map(Number);
    return (
      '#' +
      [r, g, b]
        .map((channel) => Math.max(0, Math.min(255, channel)).toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase()
    );
  };

  const extractTypography = (el) => {
    const styles = window.getComputedStyle(el);
    const color = styles.color;
    const backgroundColor = styles.backgroundColor;

    return {
      'font-family': styles.fontFamily,
      'font-size': styles.fontSize,
      'font-weight': styles.fontWeight,
      'line-height': styles.lineHeight,
      'letter-spacing': styles.letterSpacing,
      'text-transform': styles.textTransform,
      'text-align': styles.textAlign,
      'font-style': styles.fontStyle,
      color: `${color} (${rgbToHex(color)})`,
      'background-color': `${backgroundColor}`
    };
  };

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (_error) {
      // Fallback for pages that restrict clipboard API.
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.opacity = '0';
      document.body.appendChild(textArea);
      textArea.select();

      let copied = false;
      try {
        copied = document.execCommand('copy');
      } catch (_fallbackError) {
        copied = false;
      }
      textArea.remove();
      return copied;
    }
  };

  const createPropertyRow = (key, value) => {
    const row = document.createElement('div');
    row.className = 'fti-row';

    const keyEl = document.createElement('span');
    keyEl.className = 'fti-key';
    keyEl.textContent = `${key}:`;

    const valueEl = document.createElement('span');
    valueEl.className = 'fti-value';
    valueEl.textContent = value;

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'fti-copy-btn';
    copyBtn.textContent = 'Copy';
    copyBtn.addEventListener('click', async (event) => {
      event.stopPropagation();
      const copied = await copyToClipboard(`${key}: ${value};`);
      copyBtn.textContent = copied ? 'Copied' : 'Failed';
      window.setTimeout(() => {
        copyBtn.textContent = 'Copy';
      }, 1100);
    });

    row.appendChild(keyEl);
    row.appendChild(valueEl);
    row.appendChild(copyBtn);
    return row;
  };

  const closePanel = () => {
    if (INSPECTOR_STATE.panelEl) {
      INSPECTOR_STATE.panelEl.remove();
      INSPECTOR_STATE.panelEl = null;
      INSPECTOR_STATE.selectedEl = null;
    }
  };

  const positionPanel = (panel, anchorEl) => {
    const rect = anchorEl.getBoundingClientRect();
    const margin = 12;
    const panelRect = panel.getBoundingClientRect();

    let top = rect.top + window.scrollY;
    let left = rect.right + window.scrollX + margin;

    if (left + panelRect.width > window.scrollX + window.innerWidth - margin) {
      left = rect.left + window.scrollX - panelRect.width - margin;
    }

    if (left < window.scrollX + margin) {
      left = window.scrollX + margin;
    }

    if (top + panelRect.height > window.scrollY + window.innerHeight - margin) {
      top = window.scrollY + window.innerHeight - panelRect.height - margin;
    }

    if (top < window.scrollY + margin) {
      top = window.scrollY + margin;
    }

    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
  };

  const showPanel = (el) => {
    closePanel();

    const data = extractTypography(el);
    const panel = document.createElement('section');
    panel.className = PANEL_CLASS;

    const header = document.createElement('header');
    header.className = 'fti-header';

    const title = document.createElement('h3');
    title.className = 'fti-title';
    title.textContent = 'Typography Inspector';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'fti-close-btn';
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      closePanel();
    });

    header.appendChild(title);
    header.appendChild(closeBtn);

    const body = document.createElement('div');
    body.className = 'fti-body';
    Object.entries(data).forEach(([key, value]) => {
      body.appendChild(createPropertyRow(key, value));
    });

    const footer = document.createElement('footer');
    footer.className = 'fti-footer';

    const copyAllBtn = document.createElement('button');
    copyAllBtn.type = 'button';
    copyAllBtn.className = 'fti-copy-all-btn';
    copyAllBtn.textContent = 'Copy All CSS';
    copyAllBtn.addEventListener('click', async () => {
      const cssText = Object.entries(data)
        .map(([key, value]) => `${key}: ${value};`)
        .join('\n');
      const copied = await copyToClipboard(cssText);
      copyAllBtn.textContent = copied ? 'Copied All' : 'Copy Failed';
      window.setTimeout(() => {
        copyAllBtn.textContent = 'Copy All CSS';
      }, 1200);
    });

    footer.appendChild(copyAllBtn);

    panel.appendChild(header);
    panel.appendChild(body);
    panel.appendChild(footer);

    document.body.appendChild(panel);
    positionPanel(panel, el);

    INSPECTOR_STATE.panelEl = panel;
    INSPECTOR_STATE.selectedEl = el;
  };

  const clearHighlight = () => {
    if (INSPECTOR_STATE.highlightedEl) {
      INSPECTOR_STATE.highlightedEl.classList.remove(INSPECTOR_CLASS);
      INSPECTOR_STATE.highlightedEl = null;
    }
  };

  const handleMouseMove = (event) => {
    if (!INSPECTOR_STATE.enabled) {
      return;
    }

    const target = findInspectableElement(event.target);
    if (target === INSPECTOR_STATE.highlightedEl) {
      return;
    }

    clearHighlight();
    if (target && !target.closest(`.${PANEL_CLASS}`)) {
      target.classList.add(INSPECTOR_CLASS);
      INSPECTOR_STATE.highlightedEl = target;
    }
  };

  const handleClick = (event) => {
    if (!INSPECTOR_STATE.enabled) {
      return;
    }

    const clickInsidePanel = event.target.closest(`.${PANEL_CLASS}`);
    if (clickInsidePanel) {
      return;
    }

    const target = findInspectableElement(event.target);
    if (!target) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    showPanel(target);
  };

  const handleEscape = (event) => {
    if (event.key === 'Escape' && INSPECTOR_STATE.enabled) {
      closePanel();
      setInspectorMode(false);
    }
  };

  const setInspectorMode = (enabled) => {
    ensureStylesheet();
    INSPECTOR_STATE.enabled = enabled;

    if (!enabled) {
      clearHighlight();
      closePanel();
      document.body.classList.remove('fti-inspector-enabled');
      return;
    }

    document.body.classList.add('fti-inspector-enabled');
  };

  document.addEventListener('mousemove', handleMouseMove, true);
  document.addEventListener('click', handleClick, true);
  document.addEventListener('keydown', handleEscape, true);

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || message.type !== 'FTI_TOGGLE_MODE') {
      return;
    }

    const nextEnabled = typeof message.enabled === 'boolean' ? message.enabled : !INSPECTOR_STATE.enabled;
    setInspectorMode(nextEnabled);

    sendResponse({
      enabled: INSPECTOR_STATE.enabled
    });
  });
})();
