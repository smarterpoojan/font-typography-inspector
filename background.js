// Font Typography Inspector background service worker
// Injects content assets into the active tab and toggles inspector mode
// from toolbar click, popup action, and keyboard command.

const TAB_STATE = new Map();

const isSupportedTab = (tab) => {
  return Boolean(tab && tab.id && tab.url && /^https?:|^file:/.test(tab.url));
};

const getActiveTab = async () => {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0] || null;
};

const ensureInjected = async (tabId) => {
  await chrome.scripting.insertCSS({
    target: { tabId },
    files: ['inspector.css']
  });

  await chrome.scripting.executeScript({
    target: { tabId },
    files: ['content.js']
  });
};

const toggleInspector = async (tab, explicitEnabled) => {
  if (!isSupportedTab(tab)) {
    return { ok: false, reason: 'unsupported-tab' };
  }

  const tabId = tab.id;
  await ensureInjected(tabId);

  const prev = TAB_STATE.get(tabId) || false;
  const enabled = typeof explicitEnabled === 'boolean' ? explicitEnabled : !prev;

  const response = await chrome.tabs.sendMessage(tabId, {
    type: 'FTI_TOGGLE_MODE',
    enabled
  });

  const finalEnabled = Boolean(response && response.enabled);
  TAB_STATE.set(tabId, finalEnabled);

  return { ok: true, enabled: finalEnabled };
};

const handleToggleRequest = async (explicitEnabled) => {
  try {
    const tab = await getActiveTab();
    const result = await toggleInspector(tab, explicitEnabled);
    return result;
  } catch (error) {
    return { ok: false, reason: error?.message || 'unknown-error' };
  }
};

chrome.action.onClicked.addListener(async (tab) => {
  await toggleInspector(tab);
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'toggle-inspector') {
    await handleToggleRequest();
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  TAB_STATE.delete(tabId);
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || message.type !== 'FTI_BACKGROUND_TOGGLE') {
    return;
  }

  handleToggleRequest(message.enabled).then((result) => {
    sendResponse(result);
  });

  return true;
});
