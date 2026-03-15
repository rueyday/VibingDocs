// ============================================================
//  AI Doc Editor — Code.gs
// ============================================================

function onOpen() {
  DocumentApp.getUi()
    .createMenu('✦ AI Editor')
    .addItem('Open AI Editor', 'showSidebar')
    .addSeparator()
    .addItem('Process All Comments', 'processCommentsFromMenu')
    .addToUi();
}

function showSidebar() {
  var html = HtmlService.createHtmlOutputFromFile('Sidebar')
    .setTitle('AI Doc Editor')
    .setWidth(400);
  DocumentApp.getUi().showSidebar(html);
}

function processCommentsFromMenu() {
  try {
    var r = processComments();
    DocumentApp.getUi().alert(r.message || 'Done!');
  } catch (e) {
    DocumentApp.getUi().alert('Error: ' + e.message);
  }
}

// ── Web App callback ──────────────────────────────────────
//
// KEY ARCHITECTURE:
// doGet() does NOT call UrlFetchApp — it just saves the code.
// The sidebar polls pollForCode(), then calls exchangeCode()
// which runs as a normal google.script.run with full permissions.
//
function doGet(e) {
  var params = e && e.parameter ? e.parameter : {};
  var code   = params.code;

  if (!code) {
    return HtmlService.createHtmlOutput(statusPage(
      'AI Doc Editor',
      'Web App callback is running correctly.',
      true
    ));
  }

  // Just save the code — do NOT call UrlFetchApp here
  PropertiesService.getUserProperties().setProperty('OR_PENDING_CODE', code);

  return HtmlService.createHtmlOutput(statusPage(
    'Almost there!',
    'Authorization received. Finishing connection in the sidebar…',
    true
  ));
}

function statusPage(title, msg, ok) {
  var c = ok ? '#4ade80' : '#f87171';
  return '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>' + title + '</title>' +
    '<style>*{box-sizing:border-box;margin:0;padding:0}' +
    'body{font-family:monospace;background:#0c0e11;color:' + c + ';' +
    'display:flex;align-items:center;justify-content:center;min-height:100vh;padding:24px;text-align:center}' +
    '.w{max-width:340px}.i{font-size:38px;margin-bottom:14px}.t{font-size:16px;font-weight:700;margin-bottom:8px}' +
    '.m{font-size:12px;color:#7a8898;line-height:1.7}</style></head>' +
    '<body><div class="w">' +
    '<div class="i">' + (ok ? '✓' : '✗') + '</div>' +
    '<div class="t">' + title + '</div>' +
    '<div class="m">' + msg + '</div>' +
    '</div><script>setTimeout(function(){window.close()},2500)</script>' +
    '</body></html>';
}

// ── OpenRouter OAuth — called from sidebar via google.script.run ──
function saveOAuthVerifier(verifier) {
  var props = PropertiesService.getUserProperties();
  props.setProperty('OR_VERIFIER', verifier);
  props.deleteProperty('OR_PENDING_CODE');
  props.deleteProperty('OR_DONE');
  return { ok: true };
}

/**
 * Sidebar polls this every 2.5s.
 * When doGet has saved a code, this function does the actual
 * UrlFetchApp exchange — safely inside a google.script.run context.
 */
function pollAndExchange() {
  var props = PropertiesService.getUserProperties();

  // Already done from a previous poll
  if (props.getProperty('OR_DONE') === '1') {
    return { status: 'connected' };
  }

  var code     = props.getProperty('OR_PENDING_CODE');
  var verifier = props.getProperty('OR_VERIFIER');

  if (!code) return { status: 'waiting' };
  if (!verifier) return { status: 'error', message: 'Session expired — please try connecting again.' };

  // Exchange code for key — this runs with full script permissions
  try {
    var resp = UrlFetchApp.fetch('https://openrouter.ai/api/v1/auth/keys', {
      method:             'post',
      contentType:        'application/json',
      payload:            JSON.stringify({ code: code, code_verifier: verifier }),
      muteHttpExceptions: true
    });

    var data = JSON.parse(resp.getContentText());

    if (!data.key) {
      props.deleteProperty('OR_PENDING_CODE');
      return { status: 'error', message: data.error || 'OpenRouter did not return a key.' };
    }

    props.setProperty('KEY_OPENROUTER', data.key);
    props.deleteProperty('OR_PENDING_CODE');
    props.deleteProperty('OR_VERIFIER');
    props.setProperty('OR_DONE', '1');

    return { status: 'connected' };

  } catch (err) {
    props.deleteProperty('OR_PENDING_CODE');
    return { status: 'error', message: err.message };
  }
}

// ── Settings ──────────────────────────────────────────────
function saveSettings(s) {
  var props = PropertiesService.getUserProperties();
  if (s.provider)      props.setProperty('AI_PROVIDER',    s.provider);
  if (s.model)         props.setProperty('AI_MODEL',       s.model);
  if (s.webAppUrl)     props.setProperty('WEBAPP_URL',     s.webAppUrl.trim());
  if (s.openaiKey)     props.setProperty('KEY_OPENAI',     s.openaiKey.trim());
  if (s.anthropicKey)  props.setProperty('KEY_ANTHROPIC',  s.anthropicKey.trim());
  return { ok: true };
}

function getSettings() {
  var props = PropertiesService.getUserProperties();
  return {
    provider:      props.getProperty('AI_PROVIDER')   || 'openrouter',
    model:         props.getProperty('AI_MODEL')      || '',
    webAppUrl:     props.getProperty('WEBAPP_URL')    || '',
    hasOpenrouter: !!props.getProperty('KEY_OPENROUTER'),
    hasOpenai:     !!props.getProperty('KEY_OPENAI'),
    hasAnthropic:  !!props.getProperty('KEY_ANTHROPIC')
  };
}

function disconnectProvider(provider) {
  var props = PropertiesService.getUserProperties();
  var map   = { openai:'KEY_OPENAI', anthropic:'KEY_ANTHROPIC', openrouter:'KEY_OPENROUTER' };
  if (map[provider]) props.deleteProperty(map[provider]);
  if (provider === 'openrouter') {
    props.deleteProperty('OR_VERIFIER');
    props.deleteProperty('OR_PENDING_CODE');
    props.deleteProperty('OR_DONE');
  }
  return { ok: true };
}

// ── AI routing ────────────────────────────────────────────
var SYSTEM_PROMPT =
  'You are an expert document editor inside Google Docs.\n' +
  'SELECTION edit: return ONLY the edited selection text, no explanation.\n' +
  'FULL DOC edit: return ONLY the complete edited document text.\n' +
  'Preserve tone and formatting unless told otherwise.\n' +
  'Make minimal changes unless the user asks for more.';

function callAI(msg) {
  var props    = PropertiesService.getUserProperties();
  var provider = props.getProperty('AI_PROVIDER') || 'openrouter';
  var model    = props.getProperty('AI_MODEL')    || '';
  if (provider === 'anthropic')  return callAnthropic(msg, model, props);
  if (provider === 'openrouter') return callOpenRouter(msg, model, props);
  return callOpenAI(msg, model, props);
}

function callOpenAI(msg, model, props) {
  var key = props.getProperty('KEY_OPENAI');
  if (!key) throw new Error('Not connected to OpenAI — open ⚙ Settings.');
  var r = UrlFetchApp.fetch('https://api.openai.com/v1/chat/completions', {
    method: 'post', contentType: 'application/json',
    headers: { 'Authorization': 'Bearer ' + key },
    payload: JSON.stringify({
      model: model || 'gpt-4o',
      messages: [{ role:'system', content: SYSTEM_PROMPT }, { role:'user', content: msg }],
      temperature: 0.3, max_tokens: 4096
    }),
    muteHttpExceptions: true
  });
  var d = JSON.parse(r.getContentText());
  if (d.error) throw new Error('[OpenAI] ' + d.error.message);
  return d.choices[0].message.content.trim();
}

function callAnthropic(msg, model, props) {
  var key = props.getProperty('KEY_ANTHROPIC');
  if (!key) throw new Error('Not connected to Anthropic — open ⚙ Settings.');
  var r = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post', contentType: 'application/json',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    payload: JSON.stringify({
      model: model || 'claude-sonnet-4-6',
      max_tokens: 4096, system: SYSTEM_PROMPT,
      messages: [{ role:'user', content: msg }]
    }),
    muteHttpExceptions: true
  });
  var d = JSON.parse(r.getContentText());
  if (d.error) throw new Error('[Anthropic] ' + d.error.message);
  if (!d.content || !d.content[0]) throw new Error('[Anthropic] Empty response');
  return d.content[0].text.trim();
}

function callOpenRouter(msg, model, props) {
  var key = props.getProperty('KEY_OPENROUTER');
  if (!key) throw new Error('Not connected to OpenRouter — open ⚙ Settings.');
  var r = UrlFetchApp.fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'post', contentType: 'application/json',
    headers: {
      'Authorization': 'Bearer ' + key,
      'HTTP-Referer': 'https://docs.google.com',
      'X-Title': 'AI Doc Editor'
    },
    payload: JSON.stringify({
      model: model || 'anthropic/claude-sonnet-4-5',
      messages: [{ role:'system', content: SYSTEM_PROMPT }, { role:'user', content: msg }],
      temperature: 0.3, max_tokens: 4096
    }),
    muteHttpExceptions: true
  });
  var d = JSON.parse(r.getContentText());
  if (d.error) throw new Error('[OpenRouter] ' + d.error.message);
  return d.choices[0].message.content.trim();
}

// ── Document helpers ──────────────────────────────────────
function getDocumentContent() { return DocumentApp.getActiveDocument().getBody().getText(); }
function getDocumentTitle()   { return DocumentApp.getActiveDocument().getName(); }

function getSelectedText() {
  var sel = DocumentApp.getActiveDocument().getSelection();
  if (!sel) return null;
  var text = '';
  sel.getRangeElements().forEach(function(e) {
    var el = e.getElement();
    if (el.editAsText) {
      var raw = el.editAsText().getText();
      text += e.isPartial()
        ? raw.substring(e.getStartOffset(), e.getEndOffsetInclusive() + 1)
        : raw;
    }
  });
  return text.trim() || null;
}

function getUnresolvedComments() {
  try {
    var r = Drive.Comments.list(
      DocumentApp.getActiveDocument().getId(), { maxResults: 100 }
    );
    if (!r.items || !r.items.length) return [];
    return r.items
      .filter(function(c) { return !c.deleted && !c.resolved; })
      .map(function(c) {
        return {
          id:         c.commentId,
          content:    c.content,
          quotedText: c.context ? c.context.value : '',
          author:     c.author ? c.author.displayName : 'Unknown'
        };
      });
  } catch (e) { return []; }
}

function applyFullDocEdit(text) {
  var body  = DocumentApp.getActiveDocument().getBody();
  body.clear();
  var lines = text.split('\n');
  for (var i = 0; i < lines.length; i++) {
    if (i === 0) body.editAsText().setText(lines[0]);
    else body.appendParagraph(lines[i]);
  }
}

function applySelectionEdit(orig, newText) {
  try {
    DocumentApp.getActiveDocument().getBody()
      .replaceText(orig.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), newText);
    return true;
  } catch (e) { return false; }
}

// ── Main actions ──────────────────────────────────────────
function processWithAI(options) {
  var prompt = options.prompt || '';
  var sel    = options.useSelection ? getSelectedText() : null;
  var full   = getDocumentContent();
  var title  = getDocumentTitle();

  var msg = sel
    ? 'Doc: '+title+'\n\nFull doc (context):\n"""\n'+full+'\n"""\n\nSelection to edit:\n"""\n'+sel+'\n"""\n\nInstruction: '+prompt+'\n\nReturn ONLY the edited selection.'
    : 'Doc: '+title+'\n\nFull doc:\n"""\n'+full+'\n"""\n\nInstruction: '+prompt+'\n\nReturn ONLY the complete edited document.';

  var result = callAI(msg);
  if (sel) {
    if (!applySelectionEdit(sel, result))
      throw new Error('Could not locate selection. Try re-selecting the text.');
    return { success: true, message: 'Selection updated ✓' };
  }
  applyFullDocEdit(result);
  return { success: true, message: 'Document updated ✓' };
}

function processComments() {
  var comments = getUnresolvedComments();
  if (!comments.length) return { success: true, message: 'No unresolved comments found.' };
  var full = getDocumentContent();
  var list = comments.map(function(c, i) {
    return (i+1)+'. '+c.author+': "'+c.content+'"'+
      (c.quotedText ? '\n   on: "'+c.quotedText+'"' : '');
  }).join('\n');
  var msg = 'Doc: '+getDocumentTitle()+
    '\n\nFull doc:\n"""\n'+full+'\n"""\n\n'+
    comments.length+' unresolved comments:\n\n'+list+
    '\n\nAddress ALL comments. Return ONLY the complete edited document.';
  applyFullDocEdit(callAI(msg));
  return { success: true, message: 'Applied '+comments.length+' comment(s) ✓', count: comments.length };
}

function getDocumentSnapshot() {
  var doc = DocumentApp.getActiveDocument();
  var txt = doc.getBody().getText();
  return {
    title: doc.getName(),
    words: txt.trim() ? txt.trim().split(/\s+/).length : 0,
    chars: txt.length
  };
}