// Background service worker for DocAgent extension

console.log('DocAgent background service worker loaded');

// Handle extension installation
chrome.runtime.onInstalled.addListener(() => {
  console.log('DocAgent extension installed');
});

// Handle messages from content scripts or popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // For now, just log
  console.log('Background received message:', request);

  // Could forward to backend here
  // For now, send back acknowledgment
  sendResponse({ received: true });
});

// Handle side panel opening
chrome.action.onClicked.addListener((tab) => {
  chrome.sidePanel.open({ tabId: tab.id });
});
