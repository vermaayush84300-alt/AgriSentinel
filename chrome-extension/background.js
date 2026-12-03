// Automatically open AgriSentinel AI in Chrome Side Panel when the toolbar icon is clicked
chrome.runtime.onInstalled.addListener(() => {
  if (chrome.sidePanel && chrome.sidePanel.setPanelBehavior) {
    chrome.sidePanel
      .setPanelBehavior({ openPanelOnActionClick: true })
      .catch((err) => console.error("SidePanel setup error:", err));
  }
});
