# AI Doc Editor

A Cline-inspired AI sidebar for Google Docs. Edit documents in-place with natural language — powered by your own provider account.

**OpenRouter** → one-click OAuth (no key pasting)  
**OpenAI / Anthropic** → auto-opens key page, paste once, done

---

## Provider Login

### OpenRouter (one-click OAuth)
1. Open the sidebar → ⚙ Settings → click **OpenRouter**
2. Click **Sign in with OpenRouter**
3. A popup opens to openrouter.ai — authorize the app
4. The popup closes, the sidebar shows "connected" automatically

> Requires the script to be deployed as a **Web App** (see below). Without that, it falls back to a manual paste flow.

### OpenAI
1. Click **Get API key from OpenAI**
2. A tab opens to `platform.openai.com/api-keys`
3. Create a key, copy it, paste into the input → **Connect**

### Anthropic
1. Click **Get API key from Anthropic**
2. A tab opens to `console.anthropic.com/settings/keys`
3. Create a key, copy it, paste into the input → **Connect**

All keys are stored in `PropertiesService.getUserProperties()` — server-side, per-user, never logged.

---

## Setup

### 1. Create the Apps Script project
1. Open your Google Doc → **Extensions → Apps Script**
2. Paste `Code.gs` into the code editor
3. **+ → HTML file**, name it `Sidebar` (exactly), paste `Sidebar.html`
4. **Project Settings** → enable **Show appsscript.json** → paste the manifest
5. **Services (+)** → add **Drive API v2** (for the Comments tab)
6. **Save** → **Run → onOpen** → approve permissions

### 2. Deploy as Web App (required for OpenRouter one-click OAuth)
1. In Apps Script: **Deploy → New deployment**
2. Type: **Web app**
3. Execute as: **User accessing the web app**
4. Who has access: **Anyone with a Google account**
5. Click **Deploy** → copy the Web App URL
6. You're done — the sidebar will detect the URL automatically

---

## GitHub + clasp Sync

[clasp](https://github.com/google/clasp) syncs this folder ↔ Apps Script so you can version-control everything in git.

### Install & login
```bash
npm install -g @google/clasp
clasp login
```

### Link to your script
Get your **Script ID** from Apps Script → Project Settings.

Edit `.clasp.json`:
```json
{
  "scriptId": "YOUR_ACTUAL_SCRIPT_ID",
  "rootDir": ".",
  "fileExtension": "js"
}
```

### Push to Apps Script
```bash
clasp push
```

### Track with GitHub
```bash
git init
git add .
git commit -m "feat: initial AI doc editor"
git remote add origin https://github.com/you/ai-doc-editor.git
git push -u origin main
```

### Daily workflow
```bash
# Edit files locally
git add . && git commit -m "fix: improve prompt"
clasp push     # → Apps Script
git push       # → GitHub
```

| Command | What it does |
|---|---|
| `clasp push` | Upload local → Apps Script |
| `clasp pull` | Download Apps Script → local |
| `clasp open` | Open editor in browser |
| `clasp logs` | Tail execution logs |
| `clasp deploy` | Create a new deployment |

---

## How OpenRouter OAuth Works

```
Sidebar                  Apps Script (doGet)         OpenRouter
   │                            │                         │
   ├─ generate verifier ───────►│ storeOAuthVerifier()    │
   │                            │                         │
   ├─ open popup ──────────────────────────────────────►  │
   │                            │                 user authorizes
   │                            │◄── ?code=XXX ──────────►│
   │                            │                         │
   │                            ├─ POST /auth/keys ──────►│
   │                            │◄── { key } ─────────────│
   │                            │                         │
   │◄── pollOpenRouterAuth() ───┤ connected: true         │
   │                            │                         │
   └─ show "connected" ─────────┘
```

---

## Files

```
ai-doc-editor/
├── Code.gs           # Backend: AI routing, doGet OAuth callback, doc editing
├── Sidebar.html      # UI: provider picker, OAuth flow, prompt, comments
├── appsscript.json   # Manifest: scopes, web app config, Drive API
├── .clasp.json       # clasp: link to your Script ID
├── .gitignore
└── README.md
```

---

## License
MIT