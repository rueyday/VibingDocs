# VidingDocs

A Chrome extension that acts like a Cline-style AI agent for Google Docs.

## Features

- Read Google Docs content
- Rewrite selected text using AI
- Chat interface for commands
- Support for multiple LLM providers (OpenAI, Anthropic, OpenRouter)
- User-provided API keys

## Project Structure

```
docagent/
  extension/
    manifest.json
    content.ts          # Content script for Google Docs
    background.ts       # Background service worker
    sidebar.html        # Side panel HTML
    sidebar.js          # Side panel script
    styles.css          # Styles
  backend/
    main.py             # FastAPI server
    agent.py            # Agent logic
    tools/
      read_doc.py       # Read document tool
      rewrite_text.py   # Rewrite text tool
      apply_patch.py    # Apply changes tool
```

## Setup Instructions

### Prerequisites

- Python 3.8+
- Node.js (for building extension if needed)
- Chrome browser

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd docagent/backend
   ```

2. Install dependencies:
   ```bash
   pip install fastapi uvicorn pydantic requests
   ```

3. Run the backend server:
   ```bash
   python main.py
   ```
   The server will start on http://localhost:8000

### Extension Setup

1. Open Chrome and go to `chrome://extensions/`

2. Enable "Developer mode" (toggle in top right)

3. Click "Load unpacked" and select the `docagent/extension` folder

4. The extension should now be loaded

### Usage

1. Open a Google Docs document

2. Click the DocAgent extension icon to open the side panel

3. Use the buttons to get selected text or document text

4. Enter commands in the input field

5. Set your API key via the backend endpoint (POST /set_api_key)

## Development

- Extension files are in TypeScript/JS, backend in Python
- For production, build the extension with webpack for React support
- Add proper Google Docs API integration for full functionality

## API Endpoints

- `POST /rewrite` - Rewrite text
- `POST /set_api_key` - Set API key
- `GET /health` - Health check

## Security

- API keys are stored in memory (for demo). Use secure storage in production.
- CORS is not configured; add for web access.