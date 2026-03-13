// Sidebar script for DocAgent

const messagesDiv = document.getElementById('messages');
const commandInput = document.getElementById('commandInput');

function addMessage(msg) {
  const div = document.createElement('div');
  div.textContent = msg;
  messagesDiv.appendChild(div);
  messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

document.getElementById('getSelectedText').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab.url && tab.url.startsWith('https://docs.google.com/document/')) {
    chrome.tabs.sendMessage(tab.id, { action: 'getSelectedText' }, (response) => {
      if (chrome.runtime.lastError) {
        addMessage(`Error: ${chrome.runtime.lastError.message}`);
      } else if (response && response.text) {
        addMessage(`Selected text: ${response.text}`);
      }
    });
  } else {
    addMessage('Error: Not on a Google Docs document page');
  }
});

document.getElementById('getDocumentText').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab.url && tab.url.startsWith('https://docs.google.com/document/')) {
    chrome.tabs.sendMessage(tab.id, { action: 'getDocumentText' }, (response) => {
      if (chrome.runtime.lastError) {
        addMessage(`Error: ${chrome.runtime.lastError.message}`);
      } else if (response && response.text) {
        addMessage(`Document text length: ${response.text.length}`);
      }
    });
  } else {
    addMessage('Error: Not on a Google Docs document page');
  }
});

document.getElementById('sendCommand').addEventListener('click', () => {
  const command = commandInput.value;
  addMessage(`Command: ${command}`);
  commandInput.value = '';
  // TODO: send to backend
});