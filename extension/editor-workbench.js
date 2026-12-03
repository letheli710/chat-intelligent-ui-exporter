(function editorWorkbenchModule(root) {
  'use strict';
  const I18n = root.ChatExportI18n || (typeof module !== 'undefined' ? require('./i18n.js') : null);
  const t = (key,...args) => I18n?.t ? I18n.t(key,...args) : key;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const DB_NAME = 'chat-export-editor-drafts', DB_VERSION = 1, STORE = 'drafts';
  let sequence = 0;

  function id(prefix = 'b') { return prefix + Date.now().toString(36) + (++sequence).toString(36); }
  function cloneBlocks(map) {
    return Object.fromEntries(Object.entries(map || {}).map(([key, blocks]) => [key, (blocks || []).map(block => cloneData(block))]));
  }
  function classify(raw) {
    const value = String(raw || '').trim();
    if (value.charCodeAt(0) === 96 || /^~{3,}/.test(value)) return 'code';
    const lines = value.split('\n');
    if (lines.length > 1 && /^\s*\|?.+\|.+\|?\s*$/.test(lines[0]) && /^\s*\|?\s*:?-{3,}/.test(lines[1])) return 'table';
    if (/^(?:[-*+]|\d+[.)])\s/m.test(value)) return 'list';
    if (/^!\[[^\]]*\]\([^)]+\)$/.test(value)) return 'image';
    if (/^>/.test(value)) return 'quote';
    return 'text';
  }
  function splitMarkdown(raw) {
    const lines = String(raw || '').replace(/\r\n?/g, '\n').split('\n');
    const out = [];
    let current = [], fence = null, math = false;
    const flush = () => { const text = current.join('\n').trim(); if (text) out.push(text); current = []; };
    for (const line of lines) {
      const trimmed = line.trim();
      const marker = trimmed.match(new RegExp('^(' + String.fromCharCode(96) + '{3,}|~{3,})'));
      if (!fence && !math && !trimmed) { flush(); continue; }
      current.push(line);
      if (fence) {
        if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !trimmed.slice(marker[1].length).trim()) fence = null;
        continue;
      }
      if (marker) { fence = marker[1]; continue; }
      if (trimmed === '$$') math = !math;
      else if (trimmed === '\\[') math = true;
      else if (trimmed === '\\]') math = false;
    }
    flush();
    return out;
  }
  function parseItem(item) {
    const blocks = [], source = String(item?.md || '');
    const special = /\u0000CARD:(\d+)\u0000|\u0000APPBLOCK:([^\u0000]*)\u0000/g;
    let at = 0, match;
    const addMarkdown = text => {
      for (const raw of splitMarkdown(text)) blocks.push({id:id(),kind:classify(raw),raw});
    };
    while ((match = special.exec(source))) {
      addMarkdown(source.slice(at, match.index));
      if (match[1] !== undefined) blocks.push({id:id(),kind:'card',segmentIndex:Number(match[1]),raw:''});
      else blocks.push({id:id(),kind:'appblock',token:match[0],raw:''});
      at = special.lastIndex;
    }
    addMarkdown(source.slice(at));
    return blocks;
  }
  function cloneData(value) {
    if (value == null || typeof value !== 'object') return value;
    try {if (typeof root.structuredClone === 'function') return root.structuredClone(value);} catch {}
    if (typeof Blob !== 'undefined' && value instanceof Blob) return value;
    if (value instanceof ArrayBuffer) return value.slice(0);
    if (ArrayBuffer.isView(value)) return new value.constructor(value);
    if (value instanceof Map) return new Map([...value].map(([k,v])=>[cloneData(k),cloneData(v)]));
    if (Array.isArray(value)) return value.map(cloneData);
    return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,cloneData(v)]));
  }
  function createDraft(input) {
    const items = (input.items || []).map(item => cloneData(item));
    const blocksByMessage = Object.fromEntries(items.map(item => {
      const blocks = parseItem(item);
      const appBlocks = root.ChatExportDilRender?.appBlocks?.(item.dil, item.contentReferences) || [];
      for (const block of blocks) {
        if (block.kind === 'card') block.visualEdits = cloneData(item.dil?.visualEdits || []);
        if (block.kind === 'appblock') {
          const invocationId = String(block.token || '').split('APPBLOCK:')[1]?.replace(/\x00/g, '');
          const app = appBlocks.find(candidate => candidate.invocationId === invocationId);
          const refIndex = item.dil?.clientDefinedWidgets?.[invocationId]?.refIndex;
          if (app && Number.isInteger(refIndex)) Object.assign(block, {invocationId, refIndex, appBlock:cloneData(app)});
        }
      }
      return [item.id, blocks];
    }));
    return {
      id:id('draft-'),url:input.url || '',title:input.title || 'ChatGPT',
      conversationId:input.conversationId || null,created:input.created,version:input.version || '',
      roles:input.roles || {},items,assets:input.assets || [],warnings:input.warnings || [],
      order:items.map(item => item.id),originalOrder:items.map(item => item.id),
      blocksByMessage,originalBlocks:cloneBlocks(blocksByMessage),originalItems:cloneData(items),
      originalAssets:[...(input.assets || [])],exportHeader:{},theme:input.theme === 'dark' ? 'dark' : 'light',
      createdAt:Date.now(),updatedAt:Date.now()
    };
  }
  function composeBlockRaw(block) {
    let index=0;return String(block.raw||'').replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g,(whole,alt,path,title)=>{const edit=block.imageEdits?.[index++];if(!edit)return whole;const width=/^(\d+)px$/.exec(edit.width||'');const nextAlt=String(edit.alt??alt)+(width?'|'+width[1]:'');return '!['+nextAlt+']('+path+')';});
  }
  function composeHtmlItems(draft) {
    const byId = new Map((draft.items || []).map(item => [item.id,item]));
    return (draft.order || []).map(messageId => {
      const base = byId.get(messageId);if (!base) return null;
      const segments = [],parts = [],segmentIndexByBlock=new Map();
      for (const block of draft.blocksByMessage?.[messageId] || []) {
        if (block.kind === 'card') {
          const segment = base.segments?.[block.segmentIndex];
          if (!segment || segment.kind !== 'card') continue;
          const segmentIndex=segments.length;segmentIndexByBlock.set(block.id,segmentIndex);parts.push('\u0000CARD:' + segmentIndex + '\u0000');segments.push(segment);
        } else if (block.kind === 'appblock') {
          if (block.token) parts.push(block.token);
        } else if (String(block.raw || '').trim()) parts.push(composeBlockRaw(block));
      }
      const editorBlocks=(draft.blocksByMessage?.[messageId]||[]).map(block=>({id:block.id,kind:block.kind,raw:composeBlockRaw(block),segmentIndex:segmentIndexByBlock.get(block.id)??block.segmentIndex,sourceSegmentIndex:block.segmentIndex,sourceCardIndex:block.kind==='card'?(base.segments||[]).slice(0,block.segmentIndex).filter(s=>s.kind==='card').length:undefined,token:block.token,invocationId:block.invocationId,refIndex:block.refIndex,imageEdits:cloneData(block.imageEdits||[])}));
      return {...base,md:parts.join('\n\n'),segments,editorBlocks};
    }).filter(Boolean);
  }
  function snapshot(draft) {
    return {order:[...(draft.order || [])],blocksByMessage:cloneBlocks(draft.blocksByMessage),
      items:cloneData(draft.items),assets:[...(draft.assets || [])],exportHeader:{...draft.exportHeader},theme:draft.theme === 'dark' ? 'dark' : 'light'};
  }
  function applySnapshot(draft,value) {
    draft.order=[...value.order];draft.blocksByMessage=cloneBlocks(value.blocksByMessage);
    if (value.items) draft.items=cloneData(value.items);
    if (value.assets) draft.assets=[...value.assets];
    if (value.theme) draft.theme=value.theme;
    draft.exportHeader={...value.exportHeader};
  }
  function openDb() {
    if (!root.indexedDB) return Promise.reject(new Error('IndexedDB is unavailable'));
    return new Promise((resolve,reject) => {
      const request=root.indexedDB.open(DB_NAME,DB_VERSION);
      request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains(STORE))db.createObjectStore(STORE,{keyPath:'id'});};
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error || new Error('Could not open local drafts'));
    });
  }
  async function getDrafts() {
    const db=await openDb();
    const rows=await new Promise((resolve,reject)=>{
      const tx=db.transaction(STORE,'readonly'),request=tx.objectStore(STORE).getAll();
      request.onsuccess=()=>resolve(request.result||[]);
      request.onerror=()=>reject(request.error||new Error('Could not read local drafts'));
    });
    db.close();return rows;
  }
  async function deleteDraft(key) {
    const db=await openDb();
    await new Promise((resolve,reject)=>{
      const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).delete(key);
      tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||new Error('Could not delete local draft'));
    });
    db.close();
  }
  async function saveDraft(draft) {
    const db=await openDb();
    await new Promise((resolve,reject)=>{
      const tx=db.transaction(STORE,'readwrite');
      tx.objectStore(STORE).put({...draft,updatedAt:Date.now()});
      tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error||new Error('Could not save local draft'));
      tx.onabort=()=>reject(tx.error||new Error('Local draft save was aborted'));
    });
    const same=(await getDrafts()).filter(item=>item.url===draft.url).sort((a,b)=>b.updatedAt-a.updatedAt);
    for(const old of same.slice(5))await deleteDraft(old.id);
    db.close();
  }
  async function latestDraft(url) {
    return (await getDrafts()).filter(item=>item.url===url).sort((a,b)=>b.updatedAt-a.updatedAt)[0]||null;
  }

  const CSS = [
    ':host{position:fixed!important;inset:0!important;z-index:2147483647!important;display:block!important;color:#20221f;font:14px/1.45 Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color-scheme:light;--bg:#f5f6f3;--panel:#fff;--line:#e6e9e3;--muted:#788078;--text:#20251f;--accent:#607c65;--accent-soft:#e9f0e9;--danger:#b64f49;--shadow:0 14px 50px rgba(20,30,20,.13)}',
    ':host(.dark){color-scheme:dark;--bg:#171b18;--panel:#202621;--line:#343d35;--muted:#9ca89e;--text:#e8eee8;--accent:#a6c2a7;--accent-soft:#2c3a2e;--danger:#e28a82;--shadow:0 14px 50px rgba(0,0,0,.35)}',
    '*{box-sizing:border-box}button,textarea{font:inherit}button{cursor:pointer}button:disabled{opacity:.38;cursor:default}',
    '.shell{position:absolute;inset:0;display:grid;grid-template-rows:62px auto minmax(0,1fr);background:var(--bg);color:var(--text);overflow:hidden}',
    '.top{grid-row:1;display:flex;align-items:center;gap:12px;padding:0 20px;background:var(--panel);border-bottom:1px solid var(--line);box-shadow:0 2px 10px rgba(0,0,0,.025);z-index:2}',
    '.brand{display:flex;align-items:center;gap:10px;min-width:0;flex:1}.mark{width:30px;height:30px;border-radius:10px;background:var(--accent-soft);color:var(--accent);display:grid;place-items:center;font-size:16px}.title{font-size:14px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sub{font-size:11px;color:var(--muted);margin-top:2px}',
    '.actions{display:flex;align-items:center;gap:6px}.btn{height:34px;border:1px solid var(--line);border-radius:9px;background:var(--panel);color:var(--text);padding:0 11px;display:inline-flex;align-items:center;justify-content:center;gap:7px;font-size:12px;font-weight:550;white-space:nowrap}.btn:hover:not(:disabled){border-color:var(--accent);background:var(--accent-soft)}.btn.icon{width:34px;padding:0;font-size:15px}.btn.primary{background:var(--accent);border-color:var(--accent);color:#fff}.btn.primary:hover:not(:disabled){filter:brightness(1.05);background:var(--accent)}.btn.quiet{border-color:transparent;background:transparent;color:var(--muted)}',
    '.save{font-size:11px;color:var(--muted);min-width:74px;text-align:right}.menu-wrap{position:relative}.menu{position:absolute;right:0;top:42px;min-width:190px;padding:6px;background:var(--panel);border:1px solid var(--line);border-radius:12px;box-shadow:var(--shadow);z-index:10}.menu button{display:flex;width:100%;border:0;border-radius:7px;background:transparent;color:var(--text);padding:9px 10px;text-align:left;font-size:12px}.menu button:hover{background:var(--accent-soft)}',
    '.body{grid-row:3;display:grid;grid-template-columns:252px minmax(0,1fr);min-height:0;overflow:hidden}.body.editing-open{grid-template-columns:252px minmax(280px,370px) minmax(420px,1fr)}.editor{display:none}.body.editing-open .editor{display:flex}',
    '.rail,.editor,.preview{min-width:0;min-height:0;display:flex;flex-direction:column;background:var(--panel)}.body:not(.editing-open) .editor{display:none}.body.editing-open .editor{display:flex}.rail{border-right:1px solid var(--line)}.editor{border-right:1px solid var(--line)}.preview{background:var(--bg)}',
    '.pane-head{height:48px;flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 14px;border-bottom:1px solid var(--line)}.pane-title{font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);font-weight:650}.pane-meta{font-size:11px;color:var(--muted)}',
    '.messages{overflow:auto;padding:9px;display:flex;flex-direction:column;gap:5px}.message{flex:0 0 auto;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px;padding:9px 8px;border:1px solid transparent;border-radius:10px;background:transparent;text-align:left;color:var(--text)}.message:hover{background:var(--bg)}.message.active{background:var(--accent-soft);border-color:color-mix(in srgb,var(--accent) 35%,var(--line))}.msg-main{min-width:0;border:0;background:transparent;color:inherit;text-align:left;padding:0}.msg-top{display:flex;align-items:center;gap:7px;margin-bottom:4px}.role{font-size:10px;font-weight:700;color:var(--accent)}.msg-time{font-size:10px;color:var(--muted)}.msg-text{font-size:11px;line-height:1.4;color:var(--muted);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}.msg-tools{display:flex;flex-direction:column;gap:2px}.mini{width:23px;height:23px;border:0;border-radius:6px;background:transparent;color:var(--muted);font-size:12px;padding:0}.mini:hover{background:var(--panel);color:var(--text)}',
    '.editor-head{display:flex;align-items:center;gap:8px;min-width:0}.active-title{font-size:12px;font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.blocks{overflow:auto;padding:12px;display:flex;flex-direction:column;gap:10px}.block{flex:0 0 auto;border:1px solid var(--line);border-radius:12px;background:var(--panel);overflow:hidden}.block-head{height:36px;display:flex;align-items:center;gap:7px;padding:0 9px;background:var(--bg);border-bottom:1px solid var(--line)}.kind{font-size:10px;font-weight:700;color:var(--accent);background:var(--accent-soft);border-radius:5px;padding:3px 6px}.block-spacer{flex:1}.block-body{padding:9px}.block textarea{display:block;width:100%;min-height:76px;max-height:320px;resize:vertical;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--text);padding:10px;font:12px/1.55 ui-monospace,SFMono-Regular,Consolas,monospace;outline:none}.block textarea:focus{border-color:var(--accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 16%,transparent)}.block-image{max-width:100%;max-height:130px;display:block;object-fit:contain;border-radius:7px;margin:0 0 8px;background:var(--bg)}.card-shot{width:100%;max-height:230px;object-fit:contain;border-radius:8px;background:var(--bg)}.locked{font-size:11px;color:var(--muted);padding:10px 11px;background:var(--bg);border-radius:8px}.empty{margin:auto;padding:24px;text-align:center;color:var(--muted);font-size:12px}',
    '.add-row{display:flex;gap:6px;padding:10px 12px;border-top:1px solid var(--line);flex:none}.add-row .btn{height:30px;padding:0 9px;font-size:11px}',
    '.preview-head{background:var(--panel)}.preview-status{font-size:10px;color:var(--muted)}.frame-wrap{flex:1;min-height:0;padding:14px;overflow:hidden}.frame{width:100%;height:100%;border:1px solid var(--line);border-radius:12px;background:#fff;box-shadow:0 4px 18px rgba(20,30,20,.05)}',
    '.recovery{display:none;grid-row:2;grid-column:1/-1;padding:9px 14px;background:var(--accent-soft);border-bottom:1px solid var(--line);align-items:center;gap:10px;font-size:11px}.recovery.show{display:flex}.recovery span{flex:1}.recovery .btn{height:28px;font-size:11px}',
    '.theme-toggle{display:flex;gap:3px;padding:2px;border:1px solid var(--line);border-radius:9px}.theme-toggle .btn[aria-pressed=true]{background:var(--accent-soft);border-color:var(--accent);color:var(--text)}.image-editor{margin-top:10px;padding:10px;border:1px solid var(--line);border-radius:10px;background:var(--panel)}.image-editor input,.image-editor select{width:100%;height:34px;border:1px solid var(--line);border-radius:7px;background:var(--bg);color:var(--text);padding:6px 8px}.image-editor .visual-tools{margin-top:10px}.source-details{margin-top:8px}.source-details summary{cursor:pointer;font-size:11px;color:var(--muted);padding:6px 0}.source-editor{display:block;width:100%;min-height:220px;max-height:48vh;resize:vertical;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--text);padding:10px;font:12px/1.55 ui-monospace,SFMono-Regular,Consolas,monospace;white-space:pre;tab-size:2}.visual-tree{display:flex;flex-direction:column;gap:4px;max-height:220px;overflow:auto}.visual-node{display:flex;align-items:center;gap:6px;width:100%;border:1px solid var(--line);border-radius:7px;background:var(--panel);color:var(--text);padding:6px 8px;text-align:left;font-size:11px}.visual-node.selected{border-color:var(--accent);background:var(--accent-soft)}.visual-props{width:100%;min-height:130px;max-height:240px;resize:vertical;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--text);padding:9px;font:11px/1.5 ui-monospace,monospace}.visual-tools{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}.visual-tools .btn{height:28px;font-size:11px}.field-label{display:block;font-size:11px;color:var(--muted);margin:8px 0 4px}.block textarea:focus,.source-editor:focus,.visual-props:focus{border-color:var(--accent);outline:none;box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 16%,transparent)}',
    '.block.sync-active{border-color:var(--accent)}',
    '@media(max-width:1050px){.body.editing-open{grid-template-columns:205px minmax(270px,340px) minmax(320px,1fr)}.top{padding:0 12px}.save{min-width:60px}}',
    '@media(max-width:820px){.body,.body.editing-open{grid-template-columns:180px minmax(0,1fr)}.editor{display:none!important}.preview{display:flex}}',
    '@media(prefers-reduced-motion:no-preference){.block,.message,.btn{transition:background .14s,border-color .14s,box-shadow .14s}}'
  ].join('');

  function mount(draft,options={}) {
    const doc=root.document;
    if(!doc?.documentElement)throw new Error('Editor needs a document');
    const host=doc.createElement('div');
    host.dataset.archiveOwned='editor-workbench';
    host.className=root.matchMedia?.('(prefers-color-scheme: dark)').matches?'dark':'';
    const shadow=host.attachShadow({mode:'open'});
    const exportKinds=[['md',t('editor.export.md')],['zip',t('editor.export.zip')],['html',t('editor.export.html')],['pdf',t('editor.export.pdf')],['obsidian',t('editor.export.obsidian')]];
    shadow.innerHTML='<style>'+CSS+'</style>'+
      '<div class="shell"><header class="top">'+
      '<div class="brand"><div class="mark">✎</div><div style="min-width:0"><div class="title" id="title"></div><div class="sub" id="subtitle"></div></div></div>'+
      '<div class="save" id="save"></div><div class="actions">'+
      '<button class="btn icon" data-action="undo" title="'+esc(t('editor.undo'))+'" aria-label="'+esc(t('editor.undo'))+'">↶</button>'+
      '<button class="btn icon" data-action="redo" title="'+esc(t('editor.redo'))+'" aria-label="'+esc(t('editor.redo'))+'">↷</button>'+
      '<button class="btn" data-action="restore" id="restore">'+esc(t('editor.restore'))+'</button>'+
      '<button class="btn" data-action="toggle-editor" id="toggle-editor" aria-expanded="false" title="'+esc(t('editor.edit'))+'">'+esc(t('editor.edit'))+'</button>'+
      '<div class="theme-toggle" role="group" aria-label="Preview theme"><button class="btn" data-action="theme-light" title="Light preview" aria-label="Light preview">Light</button><button class="btn" data-action="theme-dark" title="Dark preview" aria-label="Dark preview">Dark</button></div>'+
      '<div class="menu-wrap"><button class="btn primary" data-action="export-toggle">'+esc(t('editor.export'))+' ▾</button>'+
      '<div class="menu" id="export-menu" aria-label="'+esc(t('side.kind'))+'" hidden>'+exportKinds.map(([kind,label])=>'<button data-action="export-kind" data-kind="'+kind+'">'+esc(label)+'</button>').join('')+'</div></div>'+
      '<button class="btn icon quiet" data-action="close" title="'+esc(t('editor.close'))+'" aria-label="'+esc(t('editor.close'))+'">×</button>'+
      '</div></header>'+
      '<div class="recovery" id="recovery"><span>'+esc(t('editor.recovery'))+'</span><button class="btn" data-action="recovery-restore">'+esc(t('editor.restoreDraft'))+'</button><button class="btn quiet" data-action="recovery-fresh">'+esc(t('editor.freshDraft'))+'</button></div>'+
      '<main class="body"><aside class="rail"><div class="pane-head"><span class="pane-title">'+esc(t('editor.messages'))+'</span><span class="pane-meta" id="message-count"></span></div><div class="messages" id="messages"></div></aside>'+
      '<section class="editor"><div class="pane-head"><div class="editor-head"><span class="pane-title">'+esc(t('editor.edit'))+'</span><span class="active-title" id="active-title"></span></div><button class="btn quiet" data-action="restore-message" title="'+esc(t('editor.restoreMessage'))+'">↺</button></div><div class="blocks" id="blocks"></div>'+
      '<div class="add-row"><button class="btn" data-action="add-text">+ '+esc(t('editor.addText'))+'</button><button class="btn" data-action="add-code">+ '+esc(t('editor.addCode'))+'</button><button class="btn" data-action="add-table">+ '+esc(t('editor.addTable'))+'</button><button class="btn" data-action="add-image">+ '+esc(t('editor.addImage'))+'</button></div></section>'+
      '<section class="preview"><div class="pane-head preview-head"><span class="pane-title">'+esc(t('editor.preview'))+'</span><span class="preview-status" id="preview-status"></span></div><div class="frame-wrap"><iframe class="frame" id="frame" sandbox="allow-scripts" title="'+esc(t('editor.preview'))+'"></iframe></div></section></main></div>';
    doc.documentElement.append(host);

    let current=draft,activeId=current.order[0]||null;
    const body=shadow.querySelector('.body');
    const undoStack=[],redoStack=[],objectUrls=[];
    let saveTimer=0,previewTimer=0,previewGeneration=0,typingTimer=0,typingBefore=null,closed=false,busy=false;
    let pendingPreviewFocusId=null,pendingPreviewBlockId=null,previewFocusId=null,previewBlockId=null,previewFocusRevision=0,previewOffset=0,listSyncFrame=0,blockSyncFrame=0,railScrollTimer=0,railProgrammatic=false,blockScrollTimer=0,blockProgrammatic=false,pendingEditorBlockId=null,pendingImage=null,lastEdgeMove=0,previewEditing=false,previewDeferred=false,previewInputAt=0,lastPreviewTheme=null,previewHostReady=false,pendingHtml=null,previewReady=false;
    const previewUrl=root.chrome?.runtime?.getURL?.("editor-preview.html")||null;
    const win=doc.defaultView||root;
    const $=key=>shadow.getElementById(key);
    const byMessage=key=>current.items.find(item=>item.id===key);
    const blocks=key=>current.blocksByMessage[key]||[];
    const activeBlocks=()=>activeId?blocks(activeId):[];
    const revokeUrls=()=>{while(objectUrls.length)URL.revokeObjectURL(objectUrls.pop());};
    const saveStatus=value=>{$('save').textContent=value;};
    function pushHistory(value){undoStack.push(value);if(undoStack.length>60)undoStack.shift();redoStack.length=0;renderMeta();}
    function flushTyping(){clearTimeout(typingTimer);if(typingBefore){pushHistory(typingBefore);typingBefore=null;}}
    function scheduleSave(){
      saveStatus(t('editor.saving'));clearTimeout(saveTimer);
      saveTimer=setTimeout(async()=>{try{current.updatedAt=Date.now();await saveDraft(current);if(!closed)saveStatus(t('editor.saved'));}catch{if(!closed)saveStatus(t('editor.saveFailed'));}},500);
    }
    function sendPreviewFocus(key,force=false,blockId=null,restoring=false){
      const nextBlock=blockId||null;
      if(!key||closed||(!force&&previewFocusId===key&&previewBlockId===nextBlock))return;
      if(!restoring)previewFocusRevision++;
      if(previewFocusId!==key||nextBlock)previewOffset=0;
      previewFocusId=key;previewBlockId=nextBlock;if(key===activeId)highlightEditorBlock(nextBlock);
      if(!previewReady){pendingPreviewFocusId=key;pendingPreviewBlockId=nextBlock;return;}
      try{$('frame').contentWindow?.postMessage({type:'chat-export:focus-message',id:key,offset:previewOffset,blockId:nextBlock},'*');}catch{}
    }
    const previewOwnsFocus=()=>previewEditing||Date.now()-previewInputAt<800;
    const editorHasFocus=()=>!!shadow.activeElement?.matches('textarea,input,[contenteditable="true"]');
    function schedulePreview(delay=350){
      if(previewEditing){previewDeferred=true;return;}
      previewDeferred=false;
      const generation=++previewGeneration;clearTimeout(previewTimer);$('preview-status').textContent=t('editor.previewBuilding');
      previewTimer=setTimeout(async()=>{
        const focusAtStart=previewFocusRevision;
        try{
          const html=await options.renderPreview?.(current,activeId,previewOffset);
          if(closed||generation!==previewGeneration||!html)return;
          if(previewEditing){previewDeferred=true;return;}
          // A block selected while the next preview was building must survive the iframe swap.
          pendingPreviewFocusId=activeId;
          pendingPreviewBlockId=focusAtStart!==previewFocusRevision&&previewFocusId===activeId?previewBlockId:null;
          previewReady=false;
          if(previewUrl){
            pendingHtml=html;
            if(previewHostReady){$('frame').contentWindow?.postMessage({type:'chat-export:preview-document',html:pendingHtml},'*');pendingHtml=null;}
          }else $('frame').srcdoc=html;
          $('preview-status').textContent='';
        }catch(error){if(!closed&&generation===previewGeneration)$('preview-status').textContent=error?.message||String(error);}
      },delay);
    }
    function applyPreviewTheme(theme,force=false){const value=theme==='dark'?'dark':'light';if(!force&&lastPreviewTheme===value)return;lastPreviewTheme=value;$('frame').style.backgroundColor=value==='dark'?'#111419':'#fff';try{$('frame').contentWindow?.postMessage({type:'chat-export:set-theme',theme:value},'*');}catch{}}
    function previewMessage(event){
      if(event.source!==$('frame').contentWindow)return;
      const data=event.data;if(!data)return;
      if(data.type==='chat-export:preview-host-ready'){previewHostReady=true;if(pendingHtml){$('frame').contentWindow?.postMessage({type:'chat-export:preview-document',html:pendingHtml},'*');pendingHtml=null;}return;}
      if(data.type==='chat-export:preview-ready'){previewReady=true;const key=pendingPreviewFocusId||activeId,blockId=pendingPreviewBlockId;pendingPreviewFocusId=null;pendingPreviewBlockId=null;applyPreviewTheme(current.theme,true);if(key)sendPreviewFocus(key,true,blockId,true);return;}
      if(!previewReady)return;
      if(data.type==='chat-export:editing-session'){
        previewEditing=data.active===true;
        if(!previewEditing&&previewDeferred)schedulePreview();
        return;
      }
      if(data.type==='chat-export:header-edit'||data.type==='chat-export:header-delete'){
        const fields=['title','source','details'];
        if(data.field!=='all'&&!fields.includes(data.field))return;
        const header=current.exportHeader||={};
        if(data.type==='chat-export:header-delete'){
          previewEditing=false;
          commit(()=>{for(const field of data.field==='all'?fields:[data.field])header[field]='';});
        }else if(data.field!=='all'&&typeof data.value==='string'&&header[data.field]!==data.value){
          if(!typingBefore)typingBefore=snapshot(current);
          header[data.field]=data.value;
          clearTimeout(typingTimer);typingTimer=setTimeout(flushTyping,650);scheduleSave();
        }
        return;
      }
      if(typeof data.id!=='string'||!current.order.includes(data.id))return;
      if(data.type==='chat-export:select-text'||data.type==='chat-export:select-message'){
        setActiveMessage(data.id,{scrollList:true,focusPreview:false});
        previewFocusId=data.id;previewBlockId=data.blockId||null;
        previewOffset=Number.isFinite(data.offset)?data.offset:0;
        scrollEditorBlock(data.blockId);return;
      }
      if(data.type==='chat-export:ui-block-removed'){
        if(data.id===previewFocusId&&Number.isFinite(data.offset))previewOffset=data.offset;
        return;
      }
      if(data.type==='chat-export:delete-ui-block'){
        const block=blocks(data.id).find(item=>item.id===data.blockId);
        if(!block||!['card','appblock'].includes(block.kind))return;
        previewEditing=false;
        if(activeId!==data.id)setActiveMessage(data.id,{scrollList:true,focusPreview:false});
        deleteBlock(block.id);return;
      }
      if(data.type==='chat-export:edit-text-run'){
        const list=blocks(data.id),ids=data.ids,updates=data.updates,removed=data.removed;
        if(!Array.isArray(ids)||!ids.length||!Array.isArray(updates)||!Array.isArray(removed))return;
        const at=list.findIndex(b=>b.id===ids[0]);
        const run=list.slice(at,at+ids.length);
        if(at<0||run.length!==ids.length||!run.every((b,i)=>b.id===ids[i]&&!['card','appblock','image'].includes(b.kind)&&!/!\[/.test(b.raw)))return;
        const values=new Map(updates.filter(v=>ids.includes(v?.id)&&typeof v.raw==='string').map(v=>[v.id,v.raw]));
        const deleted=new Set(removed.filter(id=>ids.includes(id)));
        if(!run.some(b=>deleted.has(b.id)||(values.has(b.id)&&values.get(b.id)!==b.raw)))return;
        previewInputAt=Date.now();previewEditing=true;
        if(!typingBefore)typingBefore=snapshot(current);
        const remaining=run.filter(b=>!deleted.has(b.id));for(const b of remaining)if(values.has(b.id))b.raw=values.get(b.id);
        list.splice(at,run.length,...remaining);
        if(activeId===data.id){
          const fields=new Map([...$('blocks').querySelectorAll('textarea[data-block-id]')].map(el=>[el.dataset.blockId,el]));
          for(const b of run){const field=fields.get(b.id);if(!field)continue;if(deleted.has(b.id))field.closest('.block')?.remove();else if(values.has(b.id))field.value=b.raw;}
        }
        clearTimeout(typingTimer);typingTimer=setTimeout(flushTyping,650);scheduleSave();return;
      }
      if(data.type==='chat-export:edit-block'){
        const block=(current.blocksByMessage[data.id]||[]).find(item=>item.id===data.blockId);if(!block||typeof data.raw!=='string')return;
        if(block.raw===data.raw)return;
        previewInputAt=Date.now();previewEditing=true;
        if(!typingBefore)typingBefore=snapshot(current);block.raw=data.raw;const field=[...$('blocks').querySelectorAll('textarea[data-block-id]')].find(el=>el.dataset.blockId===data.blockId);if(field&&activeId===data.id)field.value=data.raw;
        const images=[...String(data.raw).matchAll(/!\[([^\]]*)\]\(([^)\s]+)\)/g)];
        block.imageEdits=(block.imageEdits||[]).map((edit,index)=>({...edit,alt:images[index]?.[1]?.split('|')[0]??edit.alt}));
        clearTimeout(typingTimer);typingTimer=setTimeout(flushTyping,650);scheduleSave();return;
      }
      if(data.type==='chat-export:edit-block-blur'){flushTyping();return;}
      if(data.type==='chat-export:dil-edit-list'){
        const item=byMessage(data.id),block=blocks(data.id).find(value=>value.id===data.blockId);
        if(!item?.dil||block?.kind!=='card'||!Array.isArray(data.path)||data.path.some(n=>!Number.isInteger(n)||n<0)||typeof data.session!=='string'||!Array.isArray(data.items))return;
        if(!typingBefore)typingBefore=snapshot(current);
        previewEditing=true;
        const items=data.items.flatMap(v=>{
          const index=Number.isInteger(v?.index)&&v.index>=0?v.index:undefined;
          return typeof v?.value==='string'?[{index,value:v.value}]:index!==undefined?[{index}]:[];
        });
        const op={type:'set-list-items',path:[...data.path],session:data.session,items};
        const ops=item.dil.visualEdits||(item.dil.visualEdits=[]),last=ops.at(-1);
        if(last?.type===op.type&&last.session===op.session)ops[ops.length-1]=op;else ops.push(op);
        item.editorUiDirty=true;
        clearTimeout(typingTimer);typingTimer=setTimeout(flushTyping,650);scheduleSave();return;
      }
      if(data.type==='chat-export:dil-edit-text'){
        const item=byMessage(data.id),block=blocks(data.id).find(value=>value.id===data.blockId);
        if(!item?.dil||block?.kind!=='card'||!Array.isArray(data.path)||data.path.some(value=>!Number.isInteger(value)||value<0))return;
        if(!typingBefore)typingBefore=snapshot(current);
        item.dil.visualEdits=Array.isArray(item.dil.visualEdits)?item.dil.visualEdits:[];
        let op=[...item.dil.visualEdits].reverse().find(value=>value?.type==='set-text-node'&&JSON.stringify(value.path)===JSON.stringify(data.path));
        previewEditing=true;
        if(op)op.value=String(data.value??'');else item.dil.visualEdits.push({type:'set-text-node',path:[...data.path],value:String(data.value??'')});
        item.editorUiDirty=true;
        if(activeId!==data.id)setActiveMessage(data.id,{scrollList:true,focusPreview:false});
        scrollEditorBlock(data.blockId);
        clearTimeout(typingTimer);typingTimer=setTimeout(flushTyping,650);scheduleSave();return;
      }
      if(data.type==='chat-export:dil-edit-text-blur'){
        previewEditing=false;flushTyping();
        // The live card has already applied this edit to its DOM and local render model.
        // Only resume a preview rebuild if a separate change was queued during editing.
        if(previewDeferred)schedulePreview();
        return;
      }
      if(data.type==='chat-export:select-block'||data.type==='chat-export:select-image'){
        setActiveMessage(data.id,{scrollList:true,focusPreview:false});
        previewFocusId=data.id;previewBlockId=data.blockId||null;
        const block=blocks(data.id).find(item=>item.id===data.blockId);if(!block)return;
        scrollEditorBlock(data.blockId);
        if(data.type==='chat-export:select-image'){
          const index=Number.isInteger(data.imageIndex)?data.imageIndex:0;
          if(body.classList.contains('editing-open'))openImageEditor(block,index);
          else pendingImage={id:data.id,blockId:data.blockId,index};
        }
        return;
      }
      if(data.type!=='chat-export:preview-focus'||previewOwnsFocus()||editorHasFocus())return;
      const sameBlock=previewFocusId===data.id&&previewBlockId===data.blockId;previewFocusId=data.id;previewBlockId=data.blockId||null;previewOffset=Number.isFinite(data.offset)?data.offset:0;
      if(activeId!==data.id)setActiveMessage(data.id,{scrollList:true,focusPreview:false});
      if(data.blockId&&!sameBlock)scrollEditorBlock(data.blockId);
    }
    win.addEventListener?.('message',previewMessage);if(previewUrl)$('frame').src=previewUrl;
    function changed(){render();scheduleSave();schedulePreview();}
    function renderMeta(){
      applyPreviewTheme(current.theme);$('title').textContent=current.title||'ChatGPT';$('subtitle').textContent=t('editor.messageCount',current.order.length);
      $('message-count').textContent=current.order.length+'';$('restore').disabled=!activeId;
      shadow.querySelector('[data-action="undo"]').disabled=!undoStack.length&&!typingBefore;
      shadow.querySelector('[data-action="redo"]').disabled=!redoStack.length;
      shadow.querySelector('[data-action="export-toggle"]').disabled=!current.order.length||busy;
      for(const [action,theme,key] of [['theme-light','light','editor.themeLight'],['theme-dark','dark','editor.themeDark']]){const button=shadow.querySelector('[data-action="'+action+'"]');button?.setAttribute('aria-pressed',String(current.theme===theme));if(button)button.textContent=t(key);}
    }
    function actionButton(action,label,disabled,title){
      const button=doc.createElement('button');button.className='mini';button.dataset.action=action;button.disabled=!!disabled;
      button.title=title||label;button.setAttribute('aria-label',title||label);button.textContent=label;return button;
    }
    function renderMessages(){
      const list=$('messages'),scrollTop=list.scrollTop;list.replaceChildren();
      for(const [index,key] of current.order.entries()){
        const item=byMessage(key);if(!item)continue;
        const row=doc.createElement('div');row.className='message'+(key===activeId?' active':'');row.dataset.messageId=key;
        const main=doc.createElement('button');main.className='msg-main';main.dataset.action='message-select';main.dataset.messageId=key;main.setAttribute('aria-current',String(key===activeId));
        const top=doc.createElement('div');top.className='msg-top';
        const role=doc.createElement('span');role.className='role';role.textContent=item.role==='user'?t('md.roleUser'):(current.roles?.assistant||'ChatGPT');
        const time=doc.createElement('span');time.className='msg-time';time.textContent=t('editor.blockCount',blocks(key).length);top.append(role,time);
        const text=doc.createElement('div');text.className='msg-text';
        text.textContent=blocks(key).filter(b=>b.kind!=='card'&&b.kind!=='appblock').map(b=>b.raw).join(' ').replace(/\s+/g,' ').trim().slice(0,220)||t('editor.type.card');
        main.append(top,text);
        const tools=doc.createElement('div');tools.className='msg-tools';
        const up=actionButton('message-up','↑',index===0),down=actionButton('message-down','↓',index===current.order.length-1),remove=actionButton('message-delete','×',false,t('editor.deleteMessage'));
        [up,down,remove].forEach(button=>button.dataset.messageId=key);tools.append(up,down,remove);row.append(main,tools);list.append(row);
      }list.scrollTop=scrollTop;
    }
    function assetForImage(raw){
      const match=String(raw||'').match(/!\[[^\]]*\]\(([^)\s]+)\)/);if(!match)return null;
      return current.assets.find(asset=>asset.path===match[1].replace(/^<|>$/g,''))||null;
    }
    function imagePreview(raw){
      const asset=assetForImage(raw);if(!asset?.blob)return null;
      const url=URL.createObjectURL(asset.blob);objectUrls.push(url);return url;
    }
    function cardPreview(block){
      const item=byMessage(activeId),segment=item?.segments?.[block.segmentIndex];if(!segment?.png)return null;
      try{const url=URL.createObjectURL(new Blob([segment.png],{type:'image/png'}));objectUrls.push(url);return url;}catch{return null;}
    }
    async function openVisualEditor(block, hostBody){
      const item=byMessage(activeId);if(!item?.dil?.code||!options.inspectCard){hostBody.querySelector('.visual-editor')?.remove();return;}
      const old=hostBody.querySelector('.visual-editor');if(old){old.remove();return;}
      const panel=doc.createElement('div');panel.className='visual-editor';panel.innerHTML='<label class="field-label">Component tree</label><div class="visual-tree"></div><label class="field-label">Properties (JSON)</label><textarea class="visual-props" spellcheck="false"></textarea><label class="field-label">Text content</label><textarea class="visual-text" rows="2"></textarea><div class="visual-tools"><select class="visual-add-type" aria-label="Component type"><option>text</option><option>title</option><option>caption</option><option>box</option><option>row</option><option>col</option><option>grid</option><option>grid-item</option><option>button</option><option>badge</option><option>divider</option><option>image</option><option>chart</option><option>slider</option><option>select</option><option>table</option><option>list</option><option>list-item</option></select><button class="btn" type="button" data-visual="add">Add child</button><button class="btn" type="button" data-visual="remove">Remove</button><button class="btn" type="button" data-visual="up">Move up</button><button class="btn" type="button" data-visual="down">Move down</button><button class="btn primary" type="button" data-visual="props">Apply properties</button><button class="btn" type="button" data-visual="text">Apply text</button></div>';hostBody.append(panel);
      const treeBox=panel.querySelector('.visual-tree'),propsBox=panel.querySelector('.visual-props'),textBox=panel.querySelector('.visual-text');const labels=panel.querySelectorAll('.field-label');[t('editor.componentTree'),t('editor.propertiesJson'),t('editor.textContent')].forEach((value,index)=>{if(labels[index])labels[index].textContent=value;});panel.querySelector('.visual-add-type').setAttribute('aria-label',t('editor.componentType'));for(const [action,key] of [['add','editor.addChild'],['remove','editor.removeComponent'],['up','editor.moveUp'],['down','editor.moveDown'],['props','editor.applyProperties'],['text','editor.applyText']])panel.querySelector('[data-visual="'+action+'"]').textContent=t(key);let tree=null,basePath=[],selectedPath=[],visualOps=cloneData(item.dil.visualEdits||[]);
      const at=path=>path.reduce((node,index)=>node?.children?.[index],tree);
      const titleOf=node=>{if(typeof node!=='object'||!node)return String(node??'');const txt=(node.children||[]).filter(x=>typeof x==='string').join(' ').trim();return node.type+(txt?' - '+txt.slice(0,48):'');};
      function renderTree(){treeBox.replaceChildren();const walk=(node,path,depth)=>{const row=doc.createElement('button');row.type='button';row.className='visual-node'+(JSON.stringify(path)===JSON.stringify(selectedPath)?' selected':'');row.style.paddingLeft=(8+depth*13)+'px';row.textContent=titleOf(node);row.dataset.path=JSON.stringify(path);treeBox.append(row);if(node&&typeof node==='object'&&Array.isArray(node.children))node.children.forEach((child,index)=>walk(child,[...path,index],depth+1));};walk(tree,[],0);const selected=at(selectedPath);propsBox.value=JSON.stringify(selected&&typeof selected==='object'?(selected.props||{}):{},null,2);textBox.value=selected&&typeof selected==='object'?(selected.children||[]).filter(x=>typeof x==='string').join(''):(typeof selected==='string'?selected:'');}
      function persist(operation){if(operation){const op=cloneData(operation);if(Array.isArray(op.path))op.path=[...basePath,...op.path];visualOps.push(op);}const fresh=byMessage(activeId);if(!fresh?.dil)return;const blockId=block.id;commit(()=>{fresh.dil.visualEdits=cloneData(visualOps);fresh.editorUiDirty=true;});Promise.resolve().then(()=>{const next=activeBlocks().find(item=>item.id===blockId),article=shadow.querySelector('.block[data-block-id='+JSON.stringify(blockId)+']');if(next&&article)openVisualEditor(next,article.querySelector('.block-body'));});}
      try{const inspected=await options.inspectCard(current,activeId,block.segmentIndex);if(inspected?.tree){tree=inspected.tree;basePath=Array.isArray(inspected.path)?inspected.path:[];}else tree=inspected;if(!tree)throw Error(t('editor.cardEvaluateFailed'));renderTree();}
      catch(error){panel.textContent=error?.message||String(error);return;}
      treeBox.addEventListener('click',event=>{const row=event.target.closest('[data-path]');if(!row)return;selectedPath=JSON.parse(row.dataset.path);renderTree();});
      panel.addEventListener('click',event=>{const button=event.target.closest('[data-visual]');if(!button)return;const action=button.dataset.visual,node=at(selectedPath);
        if(action==='props'){try{const props=JSON.parse(propsBox.value||'{}');if(!props||typeof props!=='object'||Array.isArray(props))throw Error(t('editor.invalidProps'));if(node&&typeof node==='object'){node.props=props;persist({type:'set-props',path:[...selectedPath],expectedType:node.type,props,replace:true});}}catch(error){propsBox.setCustomValidity(error.message);propsBox.reportValidity();}return;}
        if(action==='text'){if(node&&typeof node==='object'){const children=Array.isArray(node.children)?node.children:[],firstText=children.findIndex(child=>typeof child==='string'),preserved=children.filter(child=>typeof child!=='string'),insertAt=firstText<0?0:children.slice(0,firstText).filter(child=>typeof child!=='string').length;if(textBox.value)preserved.splice(insertAt,0,textBox.value);node.children=preserved;persist({type:'set-text',path:[...selectedPath],expectedType:node.type,value:textBox.value});}else if(selectedPath.length){const parent=at(selectedPath.slice(0,-1));if(parent?.children){parent.children[selectedPath.at(-1)]=textBox.value;persist({type:'set-text-node',path:[...selectedPath],value:textBox.value});}}return;}
        if(action==='add'){if(!node||typeof node!=='object')return;const type=panel.querySelector('.visual-add-type').value;node.children=Array.isArray(node.children)?node.children:[];const child={type,props:{},children:['text','title','caption','button','badge'].includes(type)?[t('editor.newText')]:[]},index=node.children.length;node.children.push(child);selectedPath=[...selectedPath,index];persist({type:'insert-child',path:[...selectedPath.slice(0,-1)],expectedType:node.type,index,node:child});return;}
        if(action==='remove'&&selectedPath.length){const parent=at(selectedPath.slice(0,-1));if(parent?.children){const path=[...selectedPath],removed=parent.children[path.at(-1)];parent.children.splice(path.at(-1),1);selectedPath=path.slice(0,-1);persist({type:'remove',path,expectedType:removed?.type});}return;}
        if((action==='up'||action==='down')&&selectedPath.length){const parent=at(selectedPath.slice(0,-1)),from=selectedPath.at(-1),to=from+(action==='up'?-1:1);if(parent?.children&&to>=0&&to<parent.children.length){const parentPath=selectedPath.slice(0,-1),parentType=parent.type,[moved]=parent.children.splice(from,1);parent.children.splice(to,0,moved);selectedPath=[...parentPath,to];persist({type:'move-child',path:parentPath,expectedType:parentType,from,to});}return;}
      });
    }
    function imageTokens(raw){const out=[],re=/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g;let match;while((match=re.exec(String(raw||""))))out.push({alt:match[1],path:match[2],title:match[3]||"",index:out.length,start:match.index,end:re.lastIndex,raw:match[0]});return out;}
    function updateImageToken(raw,index,make){let count=0;return String(raw||"").replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g,(whole,alt,path,title)=>count++===index?make({whole,alt,path,title:title||""}):whole);}
    async function transformedImage(blob,rotate=0,crop=false,ratio='1:1'){
      if(typeof win.createImageBitmap!=="function")throw Error(t('editor.imageUnsupported'));
      const bitmap=await win.createImageBitmap(blob);let sx=0,sy=0,sw=bitmap.width,sh=bitmap.height;
      if(crop){const parts=String(ratio||'1:1').split(':').map(Number),target=parts.length===2&&parts.every(value=>Number.isFinite(value)&&value>0)?parts[0]/parts[1]:1;let cw=sw,ch=sh;if(sw/sh>target)cw=Math.round(sh*target);else ch=Math.round(sw/target);sx=Math.round((sw-cw)/2);sy=Math.round((sh-ch)/2);sw=cw;sh=ch;}
      const makeCanvas=(w,h)=>typeof win.OffscreenCanvas==="function"?new win.OffscreenCanvas(w,h):Object.assign(doc.createElement("canvas"),{width:w,height:h});
      const source=makeCanvas(sw,sh),sourceCtx=source.getContext("2d");sourceCtx.drawImage(bitmap,sx,sy,sw,sh,0,0,sw,sh);bitmap.close?.();
      const angle=((rotate%360)+360)%360,swap=angle===90||angle===270,canvas=makeCanvas(swap?sh:sw,swap?sw:sh),ctx=canvas.getContext("2d");
      ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate(angle*Math.PI/180);ctx.drawImage(source,-sw/2,-sh/2);
      if(canvas.convertToBlob)return canvas.convertToBlob({type:blob.type&&blob.type.startsWith("image/")?blob.type:"image/png"});
      return new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(Error(t('editor.imageCreateFailed'))),blob.type&&blob.type.startsWith("image/")?blob.type:"image/png"));
    }
    function openImageEditor(block,index=0){
      const article=shadow.querySelector('.block[data-block-id='+JSON.stringify(block.id)+']'),hostBody=article?.querySelector('.block-body'),tokens=imageTokens(block.raw);if(!hostBody||!tokens[index])return;
      hostBody.querySelector(".image-editor")?.remove();const token=tokens[index];block.imageEdits=Array.isArray(block.imageEdits)?block.imageEdits:[];const edit=block.imageEdits[index]||{};
      const panel=doc.createElement("div");panel.className="image-editor";panel.innerHTML="<label class=field-label>Alt text</label><input class=image-alt><label class=field-label>Caption</label><input class=image-caption><label class=field-label>Width</label><select class=image-width><option value=auto>Auto</option><option value=25%>25%</option><option value=50%>50%</option><option value=75%>75%</option><option value=100%>100%</option><option value=320px>320 px</option><option value=480px>480 px</option><option value=640px>640 px</option></select><label class=field-label>Aspect ratio</label><select class=image-ratio><option value=1:1>1:1</option><option value=4:3>4:3</option><option value=3:2>3:2</option><option value=16:9>16:9</option><option value=9:16>9:16</option></select><label class=field-label>Alignment</label><select class=image-align><option value=left>Left</option><option value=center>Center</option><option value=right>Right</option></select><div class=visual-tools><button class=btn type=button data-image=replace>Replace</button><button class=btn type=button data-image=crop>Crop ratio</button><button class=btn type=button data-image=rotate>Rotate 90?</button><button class=btn type=button data-image=delete>Delete</button></div><input class=image-file type=file accept=image/* hidden>";hostBody.append(panel);
      const alt=panel.querySelector(".image-alt"),caption=panel.querySelector(".image-caption"),width=panel.querySelector(".image-width"),ratio=panel.querySelector(".image-ratio"),align=panel.querySelector(".image-align"),file=panel.querySelector(".image-file");const labels=panel.querySelectorAll('.field-label');[t('editor.imageAlt'),t('editor.imageCaption'),t('editor.imageWidth'),t('editor.imageAspectRatio'),t('editor.imageAlignment')].forEach((value,index)=>{if(labels[index])labels[index].textContent=value;});const widthOptions=width.querySelectorAll('option');widthOptions[0].textContent=t('editor.imageAuto');const alignOptions=align.querySelectorAll('option');[t('editor.imageLeft'),t('editor.imageCenter'),t('editor.imageRight')].forEach((value,index)=>alignOptions[index].textContent=value);for(const [action,key] of [['replace','editor.imageReplace'],['crop','editor.imageCropRatio'],['rotate','editor.imageRotate'],['delete','editor.imageDelete']])panel.querySelector('[data-image="'+action+'"]').textContent=t(key);
      alt.value=edit.alt??token.alt;caption.value=edit.caption||"";width.value=edit.width||"auto";ratio.value=edit.ratio||"1:1";align.value=edit.align||"left";
      const update=()=>{if(!typingBefore)typingBefore=snapshot(current);const next={...(block.imageEdits[index]||{}),alt:alt.value,caption:caption.value,width:width.value,ratio:ratio.value,align:align.value};block.imageEdits[index]=next;block.raw=updateImageToken(block.raw,index,old=>"!["+alt.value.replace(/\]/g,"\\]")+"]("+old.path+")");clearTimeout(typingTimer);typingTimer=setTimeout(()=>{if(typingBefore){pushHistory(typingBefore);typingBefore=null;renderMeta();}},650);scheduleSave();schedulePreview();};
      [alt,caption].forEach(input=>input.addEventListener("input",update));[width,ratio,align].forEach(input=>input.addEventListener("change",update));
      panel.addEventListener("click",async event=>{const button=event.target.closest("[data-image]");if(!button)return;const action=button.dataset.image;
        if(action==="replace"){file.click();return;}
        if(action==="delete"){commit(()=>{block.raw=updateImageToken(block.raw,index,()=>"");block.imageEdits.splice(index,1);});return;}
        const asset=current.assets.find(value=>value.path===token.path);if(!asset?.blob){saveStatus(t('editor.imageAssetUnavailable'));return;}
        try{const blob=await transformedImage(asset.blob,action==="rotate"?90:0,action==="crop",ratio.value);const ext=(blob.type.split("/")[1]||"png").replace("jpeg","jpg"),path="assets/editor-"+activeId.replace(/[^\w-]/g,"_")+"-"+block.id.replace(/[^\w-]/g,"_")+"-"+Date.now()+"."+ext;commit(()=>{current.assets.push({path,blob,messageId:activeId,kind:"image"});block.raw=updateImageToken(block.raw,index,old=>"!["+alt.value+"]("+path+")");});}
        catch(error){saveStatus(error?.message||t('editor.imageEditFailed'));}
      });
      file.addEventListener("change",()=>{const picked=file.files?.[0];if(!picked)return;const ext=(picked.type.split("/")[1]||"png").replace("jpeg","jpg"),path="assets/editor-"+activeId.replace(/[^\w-]/g,"_")+"-"+block.id.replace(/[^\w-]/g,"_")+"-"+Date.now()+"."+ext;commit(()=>{current.assets.push({path,blob:picked,messageId:activeId,kind:"image"});block.raw=updateImageToken(block.raw,index,old=>"!["+alt.value+"]("+path+")");});});
    }
    function renderBlocks(){
      revokeUrls();const list=$('blocks');list.replaceChildren();
      const item=activeId?byMessage(activeId):null;
      $('active-title').textContent=item?(item.role==='user'?t('md.roleUser'):(current.roles?.assistant||'ChatGPT')):'';
      if(!item){const empty=doc.createElement('div');empty.className='empty';empty.textContent=t('editor.empty');list.append(empty);return;}
      const source=blocks(activeId);
      if(!source.length){const empty=doc.createElement('div');empty.className='empty';empty.textContent=t('editor.noBlocks');list.append(empty);return;}
      for(const [index,block] of source.entries()){
        const card=doc.createElement('article');card.className='block';card.dataset.messageId=activeId;card.dataset.blockId=block.id;
        const head=doc.createElement('div');head.className='block-head';
        const kind=doc.createElement('span');kind.className='kind';kind.textContent=t('editor.type.'+block.kind);
        const spacer=doc.createElement('span');spacer.className='block-spacer';
        const up=actionButton('block-up','↑',index===0),down=actionButton('block-down','↓',index===source.length-1),remove=actionButton('block-delete','×',false,t('editor.remove'));
        [up,down,remove].forEach(button=>button.dataset.blockId=block.id);head.append(kind,spacer,up,down,remove);
        const body=doc.createElement('div');body.className='block-body';
        if(block.kind==='card'){
          const shot=cardPreview(block);if(shot){const img=doc.createElement('img');img.className='card-shot';img.src=shot;img.alt='';body.append(img);}
          const tools=doc.createElement('div');tools.className='visual-tools';const visual=doc.createElement('button');visual.className='btn';visual.type='button';visual.dataset.action='visual-open';visual.dataset.blockId=block.id;visual.textContent=t('editor.visualEditor');visual.title=t('editor.cardHint');const source=doc.createElement('button');source.className='btn';source.type='button';source.dataset.action='source-toggle';source.dataset.blockId=block.id;source.textContent=t('editor.dilSource');tools.append(visual,source);body.append(tools);
          const details=doc.createElement('details');details.className='source-details';const summary=doc.createElement('summary');summary.textContent=t('editor.dilSource');const code=doc.createElement('textarea');code.className='source-editor';code.dataset.dilSource='1';code.value=item.dil?.code||'';code.spellcheck=false;details.append(summary,code);body.append(details);
          const clear=doc.createElement('button');clear.className='btn quiet';clear.type='button';clear.dataset.action='visual-clear';clear.dataset.blockId=block.id;clear.textContent=t('editor.clearVisual');body.append(clear);
        }else if(block.kind==='appblock'){
          const title=doc.createElement('input');title.className='source-editor';title.style.minHeight='0';title.style.maxHeight='none';title.style.marginBottom='8px';title.dataset.appblockTitle=block.id;title.value=block.appBlock?.title||'';title.setAttribute('aria-label',t('editor.appTitle'));title.title=t('editor.appHint');
          const code=doc.createElement('textarea');code.className='source-editor';code.dataset.appblockSource=block.id;code.value=item.contentReferences?.[block.refIndex]?.data?.content||block.appBlock?.content||'';code.spellcheck=false;body.append(title,code);
        }else{
          const shot=block.kind==='image'?imagePreview(block.raw):null;
          if(shot){const img=doc.createElement('img');img.className='block-image';img.src=shot;img.alt='';body.append(img);}
          const textarea=doc.createElement('textarea');textarea.dataset.blockId=block.id;textarea.value=block.raw;
          textarea.rows=Math.max(3,Math.min(12,block.raw.split('\n').length+1));textarea.spellcheck=false;body.append(textarea);
          if(imageTokens(block.raw).length){const imageButton=doc.createElement('button');imageButton.className='btn';imageButton.type='button';imageButton.dataset.action='image-open';imageButton.dataset.blockId=block.id;imageButton.textContent=t('editor.imageEdit');body.append(imageButton);}
        }
        card.append(head,body);list.append(card);
      }
    }
    function render(){renderMeta();renderMessages();renderBlocks();}
    function highlightEditorBlock(blockId){
      for(const article of $('blocks').querySelectorAll('.block[data-block-id]'))article.classList.toggle('sync-active',article.dataset.blockId===blockId);
    }
    function scrollEditorBlock(blockId){
      highlightEditorBlock(blockId);
      if(!blockId)return;pendingEditorBlockId=blockId;
      if(!body.classList.contains('editing-open'))return;
      const article=shadow.querySelector('.block[data-block-id='+JSON.stringify(blockId)+']');if(!article)return;
      pendingEditorBlockId=null;blockProgrammatic=true;clearTimeout(blockScrollTimer);
      const pane=$('blocks'),anchor=24;
      pane.scrollTop+=article.getBoundingClientRect().top-pane.getBoundingClientRect().top-anchor;
      blockScrollTimer=setTimeout(()=>{blockProgrammatic=false;},500);
    }
    function setActiveMessage(key,{scrollList=false,focusPreview=true}={}){
      if(!current.order.includes(key))return;
      const changedMessage=activeId!==key;activeId=key;
      for(const row of $('messages').querySelectorAll('.message')){
        const selected=row.dataset.messageId===key;row.classList.toggle('active',selected);
        row.querySelector('.msg-main')?.setAttribute('aria-current',selected?'true':'false');
      }
      if(changedMessage){pendingEditorBlockId=null;pendingImage=null;blockProgrammatic=true;clearTimeout(blockScrollTimer);renderBlocks();$('blocks').scrollTop=0;blockScrollTimer=setTimeout(()=>{blockProgrammatic=false;},150);}
      if(scrollList){
        const list=$('messages'),row=[...list.querySelectorAll('.message')].find(item=>item.dataset.messageId===key);
        if(row?.scrollIntoView){
          railProgrammatic=true;
          row.scrollIntoView({block:'center',behavior:'instant'});
          clearTimeout(railScrollTimer);
          railScrollTimer=setTimeout(releaseRailScroll,100);
        }
      }
      if(focusPreview)sendPreviewFocus(key);
    }
    function syncFromMessageList(){
      const list=$('messages'),rows=[...list.querySelectorAll('.message')];if(!rows.length)return;
      const bounds=list.getBoundingClientRect(),anchor=bounds.top+bounds.height/2;
      const row=rows.find(item=>{const r=item.getBoundingClientRect();return r.top<=anchor&&r.bottom>anchor;})||rows.find(item=>item.getBoundingClientRect().top>=anchor)||rows[rows.length-1];
      const atEnd=list.scrollTop>0&&list.scrollHeight-list.scrollTop-list.clientHeight<=2;
      const atStart=list.scrollHeight>list.clientHeight&&list.scrollTop<=1;
      const key=(atStart?rows[0]:atEnd?rows[rows.length-1]:row)?.dataset.messageId;
      if(key&&key!==activeId)setActiveMessage(key,{focusPreview:true});
    }
    function releaseRailScroll(){railProgrammatic=false;clearTimeout(railScrollTimer);railScrollTimer=0;}
    function scheduleListSync(){
      // Keep passive rail scrolling from stealing an active selection/caret in the sandbox.
      const blocked=()=>railProgrammatic||previewOwnsFocus()||editorHasFocus()||shadow.activeElement===$('frame');
      if(blocked()||listSyncFrame)return;
      const raf=win.requestAnimationFrame?.bind(win)||((fn)=>setTimeout(fn,16));
      listSyncFrame=raf(()=>{listSyncFrame=0;if(!blocked())syncFromMessageList();});
    }
    function scheduleBlockSync(){
      if(blockProgrammatic||blockSyncFrame||!activeId||previewEditing)return;const raf=win.requestAnimationFrame?.bind(win)||((fn)=>setTimeout(fn,16));
      blockSyncFrame=raf(()=>{blockSyncFrame=0;if(blockProgrammatic||!activeId||previewEditing)return;const list=$('blocks'),rows=[...list.querySelectorAll('.block[data-block-id]')];if(!rows.length)return;const rect=list.getBoundingClientRect(),anchor=rect.top+24;const row=rows.find(item=>{const r=item.getBoundingClientRect();return r.top<=anchor&&r.bottom>anchor;})||rows.find(item=>item.getBoundingClientRect().top>=anchor)||rows[rows.length-1];if(row?.dataset.blockId)sendPreviewFocus(activeId,false,row.dataset.blockId);});
    }
    function onEditorWheel(event){
      if(!body.classList.contains('editing-open')||!event.deltaY||event.ctrlKey)return;
      const pane=$('blocks'),down=event.deltaY>0;
      const field=event.target.closest?.('textarea');
      if(field&&field.scrollHeight>field.clientHeight&&(down?field.scrollTop+field.clientHeight<field.scrollHeight-1:field.scrollTop>1))return;
      const atEdge=down?pane.scrollTop+pane.clientHeight>=pane.scrollHeight-2:pane.scrollTop<=2;
      if(!atEdge||editorHasFocus())return;
      const key=current.order[current.order.indexOf(activeId)+(down?1:-1)];if(!key)return;
      event.preventDefault();const now=Date.now();if(now-lastEdgeMove<300)return;lastEdgeMove=now;
      setActiveMessage(key,{scrollList:true,focusPreview:false});
      const end=down?null:blocks(key).at(-1)?.id;
      if(end)scrollEditorBlock(end);
      sendPreviewFocus(key,true,end||null);
    }
    function commit(mutator){flushTyping();pushHistory(snapshot(current));mutator();changed();}
    function selectMessage(key){previewEditing=false;previewInputAt=0;setActiveMessage(key,{scrollList:true,focusPreview:false});previewOffset=0;pendingEditorBlockId=null;blockProgrammatic=true;clearTimeout(blockScrollTimer);$('blocks').scrollTop=0;blockScrollTimer=setTimeout(()=>{blockProgrammatic=false;},150);sendPreviewFocus(key,true);}
    function moveMessage(key,delta){
      const index=current.order.indexOf(key),next=index+delta;if(index<0||next<0||next>=current.order.length)return;
      commit(()=>{current.order.splice(index,1);current.order.splice(next,0,key);});
    }
    function moveBlock(key,delta){
      const list=activeBlocks(),index=list.findIndex(block=>block.id===key),next=index+delta;
      if(index<0||next<0||next>=list.length)return;
      commit(()=>{const moved=list.splice(index,1)[0];list.splice(next,0,moved);});
    }
    function deleteBlock(key){
      const list=activeBlocks(),index=list.findIndex(block=>block.id===key);if(index<0)return;
      const block=list[index],frame=$('frame').contentWindow;
      if(!previewReady||!frame||!['card','appblock'].includes(block.kind)){commit(()=>list.splice(index,1));return;}
      // Delete in the running preview. Reloading the iframe would reset scroll and every other live card.
      flushTyping();pushHistory(snapshot(current));list.splice(index,1);
      if(previewBlockId===key)previewBlockId=null;
      if(pendingEditorBlockId===key)pendingEditorBlockId=null;
      const pane=$('blocks');
      [...pane.querySelectorAll('.block')].find(row=>row.dataset.blockId===key)?.remove();
      if(!list.length)renderBlocks();
      else[...pane.querySelectorAll('.block')].forEach((row,i)=>{
        row.querySelector('[data-action="block-up"]').disabled=i===0;
        row.querySelector('[data-action="block-down"]').disabled=i===list.length-1;
      });
      renderMessages();scheduleSave();
      frame.postMessage({type:'chat-export:remove-ui-block',id:activeId,blockId:key},'*');
    }
    function deleteMessage(key){
      const index=current.order.indexOf(key);if(index<0)return;
      commit(()=>{current.order.splice(index,1);if(activeId===key)activeId=current.order[Math.min(index,current.order.length-1)]||null;});
    }
    function addBlock(kind){
      if(!activeId)return;
      const fence=String.fromCharCode(96).repeat(3);
      const raw=kind==='code'?fence+'text\n\n'+fence:kind==='table'?'| Column 1 | Column 2 |\n| --- | --- |\n| Value | Value |':kind==='image'?'![](https://)':'New text';
      commit(()=>activeBlocks().push({id:id(),kind,raw}));
      $('blocks').querySelector('textarea:last-of-type')?.focus();
    }
    function restoreMessage(){
      if(!activeId)return;
      commit(()=>{
        current.blocksByMessage[activeId]=(current.originalBlocks[activeId]||[]).map(block=>cloneData(block));
        const original=(current.originalItems||[]).find(item=>item.id===activeId);
        const index=current.items.findIndex(item=>item.id===activeId);
        if(original&&index>=0)current.items[index]=cloneData(original);
        const originalAssets=current.originalAssets||[];
        current.assets=[...current.assets.filter(asset=>asset.messageId!==activeId),...originalAssets.filter(asset=>asset.messageId===activeId)];
      });
    }
    function undo(){
      flushTyping();if(!undoStack.length)return;
      redoStack.push(snapshot(current));applySnapshot(current,undoStack.pop());
      activeId=current.order.includes(activeId)?activeId:(current.order[0]||null);changed();
    }
    function redo(){
      flushTyping();if(!redoStack.length)return;
      undoStack.push(snapshot(current));applySnapshot(current,redoStack.pop());
      activeId=current.order.includes(activeId)?activeId:(current.order[0]||null);changed();
    }
    function setBusy(value){
      busy=!!value;shadow.querySelector('[data-action="export-toggle"]').disabled=busy||!current.order.length;
      shadow.querySelectorAll('.actions button,.add-row button,.block-head button,.msg-tools button,.msg-main,textarea').forEach(button=>{if(button.dataset.action!=='close')button.disabled=busy;});
      saveStatus(busy?t('editor.exporting'):t('editor.saved'));
    }
    async function doExport(kind){
      $('export-menu').hidden=true;setBusy(true);
      try{await options.onExport?.(kind,current);}catch(error){saveStatus(error?.message||String(error));}finally{setBusy(false);}
    }
    function clickAction(action,target){
      const key=target.dataset.messageId||activeId,blockKey=target.dataset.blockId;
      if(action==='close'){close();return;}
      if(action==='visual-open'){const article=target.closest('.block');const block=activeBlocks().find(x=>x.id===target.dataset.blockId);if(block&&article)openVisualEditor(block,article.querySelector('.block-body'));return;}
      if(action==='image-open'){const block=activeBlocks().find(x=>x.id===target.dataset.blockId);if(block)openImageEditor(block,0);return;}
      if(action==='visual-clear'){const item=byMessage(activeId);if(item?.dil)commit(()=>{item.dil.visualEdits=[];item.editorUiDirty=true;});return;}
      if(action==='source-toggle'){const article=target.closest('.block');const details=article?.querySelector('.source-details');if(details)details.open=!details.open;return;}
      if(action==='toggle-editor'){
        const open=body.classList.toggle('editing-open');target.setAttribute('aria-expanded',String(open));
        if(open&&pendingEditorBlockId){const blockId=pendingEditorBlockId;scrollEditorBlock(blockId);sendPreviewFocus(activeId,true,blockId);}
        if(open&&pendingImage?.id===activeId){
          const block=blocks(activeId).find(item=>item.id===pendingImage.blockId);
          if(block)openImageEditor(block,pendingImage.index);
          pendingImage=null;
        }
        return;
      }
      if(action==='theme-light'||action==='theme-dark'){const theme=action==='theme-dark'?'dark':'light';if(current.theme!==theme){flushTyping();pushHistory(snapshot(current));current.theme=theme;renderMeta();scheduleSave();applyPreviewTheme(theme);}return;}
      if(action==='undo')return undo();
      if(action==='redo')return redo();
      if(action==='restore'||action==='restore-message')return restoreMessage();
      if(action==='message-select')return selectMessage(key);
      if(action==='message-up')return moveMessage(key,-1);
      if(action==='message-down')return moveMessage(key,1);
      if(action==='message-delete')return deleteMessage(key);
      if(action==='block-up')return moveBlock(blockKey,-1);
      if(action==='block-down')return moveBlock(blockKey,1);
      if(action==='block-delete')return deleteBlock(blockKey);
      if(action==='add-text')return addBlock('text');
      if(action==='add-code')return addBlock('code');
      if(action==='add-table')return addBlock('table');
      if(action==='add-image')return addBlock('image');
      if(action==='export-toggle'){$('export-menu').hidden=!$('export-menu').hidden;return;}
      if(action==='export-kind')return doExport(target.dataset.kind);
      if(action==='recovery-restore')return restoreRecovery();
      if(action==='recovery-fresh'){$('recovery').classList.remove('show');scheduleSave();return;}
    }
    shadow.addEventListener('click',event=>{
      const target=event.target.closest('[data-action]');
      if(!target){const block=event.target.closest('.block');if(block?.dataset.messageId)sendPreviewFocus(block.dataset.messageId,false,block.dataset.blockId);return;}
      if(target.disabled)return;
      event.preventDefault();clickAction(target.dataset.action,target);
    });
    $('messages').addEventListener('scroll',scheduleListSync,{passive:true});
    // A preview-driven smooth scroll must not select the intermediate rows it passes.
    // Actual user input immediately restores the rail's normal scrolling behavior.
    for(const type of ['wheel','touchstart','pointerdown','keydown'])$('messages').addEventListener(type,releaseRailScroll,{passive:true});
    $('blocks').addEventListener('scroll',scheduleBlockSync,{passive:true});
    $('blocks').addEventListener('wheel',onEditorWheel,{passive:false});
    for(const type of ['wheel','touchstart','pointerdown','keydown'])$('blocks').addEventListener(type,()=>{blockProgrammatic=false;clearTimeout(blockScrollTimer);},{passive:true});
    $('blocks').addEventListener('focusin',event=>{const block=event.target.closest('.block');if(activeId&&block)sendPreviewFocus(activeId,false,block.dataset.blockId);});
    shadow.addEventListener('input',event=>{
      const target=event.target.closest('textarea[data-block-id],textarea[data-dil-source],textarea[data-appblock-source],input[data-appblock-title]');if(!target)return;
      const block=target.dataset.blockId?activeBlocks().find(item=>item.id===target.dataset.blockId):null;
      if(target.dataset.blockId&&!block)return;
      if(!typingBefore)typingBefore=snapshot(current);
      if(target.dataset.blockId)block.raw=target.value;
      else if(target.dataset.dilSource){const item=byMessage(activeId);if(item?.dil){item.dil.code=target.value;item.editorUiDirty=true;item.dilEdited=true;}}
      else if(target.dataset.appblockSource){const item=byMessage(activeId),b=activeBlocks().find(x=>x.id===target.dataset.appblockSource),ref=item?.contentReferences?.[b?.refIndex];if(ref?.data){ref.data.content=target.value;item.editorUiDirty=true;item.appBlocksEdited=true;}}
      else if(target.dataset.appblockTitle){const item=byMessage(activeId),b=activeBlocks().find(x=>x.id===target.dataset.appblockTitle),ref=item?.contentReferences?.[b?.refIndex];if(ref?.data){ref.data.title=target.value;item.editorUiDirty=true;item.appBlocksEdited=true;}}
      renderMeta();clearTimeout(typingTimer);
      typingTimer=setTimeout(()=>{if(typingBefore){pushHistory(typingBefore);typingBefore=null;renderMeta();}},650);
      scheduleSave();schedulePreview(850);
    });
    let recoveryDraft=null;
    async function restoreRecovery(){
      if(!recoveryDraft)return;
      current=recoveryDraft;activeId=current.order[0]||null;undoStack.length=0;redoStack.length=0;typingBefore=null;
      $('recovery').classList.remove('show');render();schedulePreview();saveStatus(t('editor.saved'));
    }
    latestDraft(draft.url).then(saved=>{
      if(closed||!saved||saved.id===current.id)return;
      recoveryDraft=saved;$('recovery').classList.add('show');
    }).catch(()=>{});
    function close(){
      if(closed)return;
      flushTyping();++previewGeneration;clearTimeout(saveTimer);clearTimeout(previewTimer);clearTimeout(typingTimer);revokeUrls();
      releaseRailScroll();clearTimeout(blockScrollTimer);
      if(listSyncFrame){win.cancelAnimationFrame?.(listSyncFrame);clearTimeout(listSyncFrame);}if(blockSyncFrame){win.cancelAnimationFrame?.(blockSyncFrame);clearTimeout(blockSyncFrame);}
      win.removeEventListener?.('message',previewMessage);
      saveDraft(current).catch(()=>{});
      closed=true;try{host.remove();}catch{}options.onClose?.();
    }
    const api={close,setBusy,get draft(){return current;},refresh:()=>{render();schedulePreview();}};
    render();scheduleSave();schedulePreview();return api;
  }

  const api={createDraft,parseItem,splitMarkdown,composeHtmlItems,composeBlockRaw,cloneBlocks,mount,latestDraft,saveDraft,deleteDraft};
  root.ChatExportEditor=api;
  if(typeof module!=='undefined')module.exports=api;
})(globalThis);
