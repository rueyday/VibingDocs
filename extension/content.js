// Content script for Google Docs
// Injects into docs.google.com/document pages

console.log('DocAgent content script loaded');

// Function to get selected text
function getSelectedText() {
  const selection = window.getSelection();
  return selection ? selection.toString() : '';
}

// Function to get entire document text
function getDocumentText() {
  // Google Docs structure: the main content is in .docs-editor-container
  const editor = document.querySelector('.docs-editor-container');
  return editor ? editor.innerText : '';
}

// Function to replace selected text
function replaceSelectedText(newText) {
  const selection = window.getSelection();
  if (selection && selection.rangeCount > 0) {
    const range = selection.getRangeAt(0);
    range.deleteContents();
    const textNode = document.createTextNode(newText);
    range.insertNode(textNode);
  }
}

// Listen for messages from sidebar/background
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  switch (request.action) {
    case 'getSelectedText':
      sendResponse({ text: getSelectedText() });
      break;
    case 'getDocumentText':
      sendResponse({ text: getDocumentText() });
      break;
    case 'replaceSelectedText':
      replaceSelectedText(request.newText);
      sendResponse({ success: true });
      break;
    default:
      sendResponse({ error: 'Unknown action' });
  }
});

// Inject a script to handle Google Docs specific events if needed
// For now, basic implementation