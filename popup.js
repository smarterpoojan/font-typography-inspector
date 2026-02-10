// Popup controller for Font Typography Inspector.
// Sends a message to the background worker to toggle inspector mode.

const toggleButton = document.getElementById('toggleButton');
const statusText = document.getElementById('statusText');

const setStatus = (message, isError = false) => {
  statusText.textContent = message;
  statusText.style.color = isError ? '#b91c1c' : '#0f172a';
};

toggleButton.addEventListener('click', async () => {
  setStatus('Toggling...');

  try {
    const response = await chrome.runtime.sendMessage({
      type: 'FTI_BACKGROUND_TOGGLE'
    });

    if (!response || !response.ok) {
      setStatus('Open a standard http(s) page, then try again.', true);
      return;
    }

    setStatus(response.enabled ? 'Inspector mode enabled.' : 'Inspector mode disabled.');
  } catch (_error) {
    setStatus('Unable to reach page context. Try refreshing the tab.', true);
  }
});
