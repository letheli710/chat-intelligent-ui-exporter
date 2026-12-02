(function editorWorkbenchModule(root) {
  'use strict';
  const I18n = root.ChatExportI18n || (typeof module !== 'undefined' ? require('./i18n.js') : null);
  const t = (key,...args) => I18n?.t ? I18n.t(key,...args) : key;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const DB_NAME = 'chat-export-editor-drafts', DB_VERSION = 1, STORE = 'drafts';
  let sequence = 0;

  function id(prefix = 'b') { return prefix + Date.now().toString(36) + (++sequence).toString(36); }
  function cloneBlocks(map) {
    return Object.fromEntries(Object.entries(map || {}).map(([key, blocks]) => [key, (blocks || []).map(block => ({...block}))]));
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
  function createDraft(input) {
    const items = (input.items || []).map(item => item);
    const blocksByMessage = Object.fromEntries(items.map(item => [item.id, parseItem(item)]));
    return {
      id:id('draft-'),url:input.url || '',title:input.title || 'ChatGPT',
      conversationId:input.conversationId || null,created:input.created,version:input.version || '',
      roles:input.roles || {},items,assets:input.assets || [],warnings:input.warnings || [],
      order:items.map(item => item.id),originalOrder:items.map(item => item.id),
      blocksByMessage,originalBlocks:cloneBlocks(blocksByMessage),createdAt:Date.now(),updatedAt:Date.now()
    };
  }
  function composeHtmlItems(draft) {
    const byId = new Map((draft.items || []).map(item => [item.id,item]));
    return (draft.order || []).map(messageId => {
      const base = byId.get(messageId);if (!base) return null;
      const segments = [],parts = [];
      for (const block of draft.blocksByMessage?.[messageId] || []) {
        if (block.kind === 'card') {
          const segment = base.segments?.[block.segmentIndex];
          if (!segment || segment.kind !== 'card') continue;
          parts.push('\u0000CARD:' + segments.length + '\u0000');segments.push(segment);
        } else if (block.kind === 'appblock') {
          if (block.token) parts.push(block.token);
        } else if (String(block.raw || '').trim()) parts.push(block.raw);
      }
      return {...base,md:parts.join('\n\n'),segments};
    }).filter(Boolean);
  }
  function snapshot(draft) {
    return {order:[...(draft.order || [])],blocksByMessage:cloneBlocks(draft.blocksByMessage)};
  }
  function applySnapshot(draft,value) {
    draft.order=[...value.order];draft.blocksByMessage=cloneBlocks(value.blocksByMessage);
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
    '.shell{position:absolute;inset:0;display:grid;grid-template-rows:62px 1fr;background:var(--bg);color:var(--text);overflow:hidden}',
    '.top{display:flex;align-items:center;gap:12px;padding:0 20px;background:var(--panel);border-bottom:1px solid var(--line);box-shadow:0 2px 10px rgba(0,0,0,.025);z-index:2}',
    '.brand{display:flex;align-items:center;gap:10px;min-width:0;flex:1}.mark{width:30px;height:30px;border-radius:10px;background:var(--accent-soft);color:var(--accent);display:grid;place-items:center;font-size:16px}.title{font-size:14px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sub{font-size:11px;color:var(--muted);margin-top:2px}',
    '.actions{display:flex;align-items:center;gap:6px}.btn{height:34px;border:1px solid var(--line);border-radius:9px;background:var(--panel);color:var(--text);padding:0 11px;display:inline-flex;align-items:center;justify-content:center;gap:7px;font-size:12px;font-weight:550;white-space:nowrap}.btn:hover:not(:disabled){border-color:var(--accent);background:var(--accent-soft)}.btn.icon{width:34px;padding:0;font-size:15px}.btn.primary{background:var(--accent);border-color:var(--accent);color:#fff}.btn.primary:hover:not(:disabled){filter:brightness(1.05);background:var(--accent)}.btn.quiet{border-color:transparent;background:transparent;color:var(--muted)}',
    '.save{font-size:11px;color:var(--muted);min-width:74px;text-align:right}.menu-wrap{position:relative}.menu{position:absolute;right:0;top:42px;min-width:190px;padding:6px;background:var(--panel);border:1px solid var(--line);border-radius:12px;box-shadow:var(--shadow);z-index:10}.menu button{display:flex;width:100%;border:0;border-radius:7px;background:transparent;color:var(--text);padding:9px 10px;text-align:left;font-size:12px}.menu button:hover{background:var(--accent-soft)}',
    '.body{display:grid;grid-template-columns:252px minmax(330px,420px) minmax(380px,1fr);min-height:0;overflow:hidden}',
    '.rail,.editor,.preview{min-width:0;min-height:0;display:flex;flex-direction:column;background:var(--panel)}.rail{border-right:1px solid var(--line)}.editor{border-right:1px solid var(--line)}.preview{background:var(--bg)}',
    '.pane-head{height:48px;flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 14px;border-bottom:1px solid var(--line)}.pane-title{font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);font-weight:650}.pane-meta{font-size:11px;color:var(--muted)}',
    '.messages{overflow:auto;padding:9px;display:flex;flex-direction:column;gap:5px}.message{flex:0 0 auto;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px;padding:9px 8px;border:1px solid transparent;border-radius:10px;background:transparent;text-align:left;color:var(--text)}.message:hover{background:var(--bg)}.message.active{background:var(--accent-soft);border-color:color-mix(in srgb,var(--accent) 35%,var(--line))}.msg-main{min-width:0;border:0;background:transparent;color:inherit;text-align:left;padding:0}.msg-top{display:flex;align-items:center;gap:7px;margin-bottom:4px}.role{font-size:10px;font-weight:700;color:var(--accent)}.msg-time{font-size:10px;color:var(--muted)}.msg-text{font-size:11px;line-height:1.4;color:var(--muted);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}.msg-tools{display:flex;flex-direction:column;gap:2px}.mini{width:23px;height:23px;border:0;border-radius:6px;background:transparent;color:var(--muted);font-size:12px;padding:0}.mini:hover{background:var(--panel);color:var(--text)}',
    '.editor-head{display:flex;align-items:center;gap:8px;min-width:0}.active-title{font-size:12px;font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.blocks{overflow:auto;padding:12px;display:flex;flex-direction:column;gap:10px}.block{flex:0 0 auto;border:1px solid var(--line);border-radius:12px;background:var(--panel);overflow:hidden}.block-head{height:36px;display:flex;align-items:center;gap:7px;padding:0 9px;background:var(--bg);border-bottom:1px solid var(--line)}.kind{font-size:10px;font-weight:700;color:var(--accent);background:var(--accent-soft);border-radius:5px;padding:3px 6px}.block-spacer{flex:1}.block-body{padding:9px}.block textarea{display:block;width:100%;min-height:76px;max-height:320px;resize:vertical;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--text);padding:10px;font:12px/1.55 ui-monospace,SFMono-Regular,Consolas,monospace;outline:none}.block textarea:focus{border-color:var(--accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 16%,transparent)}.block-image{max-width:100%;max-height:130px;display:block;object-fit:contain;border-radius:7px;margin:0 0 8px;background:var(--bg)}.card-shot{width:100%;max-height:230px;object-fit:contain;border-radius:8px;background:var(--bg)}.locked{font-size:11px;color:var(--muted);padding:10px 11px;background:var(--bg);border-radius:8px}.empty{margin:auto;padding:24px;text-align:center;color:var(--muted);font-size:12px}',
    '.add-row{display:flex;gap:6px;padding:10px 12px;border-top:1px solid var(--line);flex:none}.add-row .btn{height:30px;padding:0 9px;font-size:11px}',
    '.preview-head{background:var(--panel)}.preview-status{font-size:10px;color:var(--muted)}.frame-wrap{flex:1;min-height:0;padding:14px;overflow:hidden}.frame{width:100%;height:100%;border:1px solid var(--line);border-radius:12px;background:#fff;box-shadow:0 4px 18px rgba(20,30,20,.05)}',
    '.recovery{display:none;grid-column:1/-1;padding:9px 14px;background:var(--accent-soft);border-bottom:1px solid var(--line);align-items:center;gap:10px;font-size:11px}.recovery.show{display:flex}.recovery span{flex:1}.recovery .btn{height:28px;font-size:11px}',
    '@media(max-width:1050px){.body{grid-template-columns:205px minmax(290px,370px) minmax(300px,1fr)}.top{padding:0 12px}.save{min-width:60px}}',
    '@media(max-width:820px){.body{grid-template-columns:180px minmax(280px,1fr)}.preview{display:none}}',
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
      '<div class="menu-wrap"><button class="btn primary" data-action="export-toggle">'+esc(t('editor.export'))+' ▾</button>'+
      '<div class="menu" id="export-menu" hidden>'+exportKinds.map(([kind,label])=>'<button data-action="export-kind" data-kind="'+kind+'">'+esc(label)+'</button>').join('')+'</div></div>'+
      '<button class="btn icon quiet" data-action="close" title="'+esc(t('editor.close'))+'" aria-label="'+esc(t('editor.close'))+'">×</button>'+
      '</div></header>'+
      '<div class="recovery" id="recovery"><span>'+esc(t('editor.recovery'))+'</span><button class="btn" data-action="recovery-restore">'+esc(t('editor.restoreDraft'))+'</button><button class="btn quiet" data-action="recovery-fresh">'+esc(t('editor.freshDraft'))+'</button></div>'+
      '<main class="body"><aside class="rail"><div class="pane-head"><span class="pane-title">'+esc(t('editor.messages'))+'</span><span class="pane-meta" id="message-count"></span></div><div class="messages" id="messages"></div></aside>'+
      '<section class="editor"><div class="pane-head"><div class="editor-head"><span class="pane-title">'+esc(t('editor.edit'))+'</span><span class="active-title" id="active-title"></span></div><button class="btn quiet" data-action="restore-message" title="'+esc(t('editor.restoreMessage'))+'">↺</button></div><div class="blocks" id="blocks"></div>'+
      '<div class="add-row"><button class="btn" data-action="add-text">+ '+esc(t('editor.addText'))+'</button><button class="btn" data-action="add-code">+ '+esc(t('editor.addCode'))+'</button><button class="btn" data-action="add-table">+ '+esc(t('editor.addTable'))+'</button><button class="btn" data-action="add-image">+ '+esc(t('editor.addImage'))+'</button></div></section>'+
      '<section class="preview"><div class="pane-head preview-head"><span class="pane-title">'+esc(t('editor.preview'))+'</span><span class="preview-status" id="preview-status"></span></div><div class="frame-wrap"><iframe class="frame" id="frame" sandbox="allow-scripts" title="'+esc(t('editor.preview'))+'"></iframe></div></section></main></div>';
    doc.documentElement.append(host);

    let current=draft,activeId=current.order[0]||null;
    const undoStack=[],redoStack=[],objectUrls=[];
    let saveTimer=0,previewTimer=0,previewGeneration=0,typingTimer=0,typingBefore=null,closed=false,busy=false;
    let pendingPreviewFocusId=null,previewFocusId=null,previewOffset=0,listSyncFrame=0,blockSyncFrame=0,railScrollTimer=0,railProgrammatic=false;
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
    function sendPreviewFocus(key,force=false){
      if(!key||closed||(!force&&previewFocusId===key))return;
      if(previewFocusId!==key)previewOffset=0;
      previewFocusId=key;
      if(pendingPreviewFocusId)pendingPreviewFocusId=key;
      try{$('frame').contentWindow?.postMessage({type:'chat-export:focus-message',id:key,offset:previewOffset},'*');}catch{}
    }
    function schedulePreview(){
      const generation=++previewGeneration;clearTimeout(previewTimer);$('preview-status').textContent=t('editor.previewBuilding');
      previewTimer=setTimeout(async()=>{try{const html=await options.renderPreview?.(current,activeId,previewOffset);if(!closed&&generation===previewGeneration&&html){pendingPreviewFocusId=activeId;$('frame').srcdoc=html;$('preview-status').textContent='';}}catch(error){if(!closed&&generation===previewGeneration)$('preview-status').textContent=error?.message||String(error);}},350);
    }
    function previewLoaded(){const key=pendingPreviewFocusId;pendingPreviewFocusId=null;if(key)sendPreviewFocus(key,true);}
    function previewMessage(event){
      if(event.source!==$('frame').contentWindow||pendingPreviewFocusId)return;
      const data=event.data;if(data?.type!=='chat-export:preview-focus'||typeof data.id!=='string'||!current.order.includes(data.id))return;
      previewFocusId=data.id;previewOffset=Number.isFinite(data.offset)?data.offset:0;
      if(activeId!==data.id)setActiveMessage(data.id,{scrollList:true,focusPreview:false});
    }
    $('frame').addEventListener('load',previewLoaded);
    win.addEventListener?.('message',previewMessage);
    function changed(){render();scheduleSave();schedulePreview();}
    function renderMeta(){
      $('title').textContent=current.title||'ChatGPT';$('subtitle').textContent=t('editor.messageCount',current.order.length);
      $('message-count').textContent=current.order.length+'';$('restore').disabled=!activeId;
      shadow.querySelector('[data-action="undo"]').disabled=!undoStack.length&&!typingBefore;
      shadow.querySelector('[data-action="redo"]').disabled=!redoStack.length;
      shadow.querySelector('[data-action="export-toggle"]').disabled=!current.order.length||busy;
    }
    function actionButton(action,label,disabled,title){
      const button=doc.createElement('button');button.className='mini';button.dataset.action=action;button.disabled=!!disabled;
      button.title=title||label;button.setAttribute('aria-label',title||label);button.textContent=label;return button;
    }
    function renderMessages(){
      const list=$('messages');list.replaceChildren();
      for(const [index,key] of current.order.entries()){
        const item=byMessage(key);if(!item)continue;
        const row=doc.createElement('div');row.className='message'+(key===activeId?' active':'');row.dataset.messageId=key;
        const main=doc.createElement('button');main.className='msg-main';main.dataset.action='message-select';main.dataset.messageId=key;
        const top=doc.createElement('div');top.className='msg-top';
        const role=doc.createElement('span');role.className='role';role.textContent=item.role==='user'?t('md.roleUser'):(current.roles?.assistant||'ChatGPT');
        const time=doc.createElement('span');time.className='msg-time';time.textContent=t('editor.blockCount',blocks(key).length);top.append(role,time);
        const text=doc.createElement('div');text.className='msg-text';
        text.textContent=blocks(key).filter(b=>b.kind!=='card'&&b.kind!=='appblock').map(b=>b.raw).join(' ').replace(/\s+/g,' ').trim().slice(0,220)||t('editor.type.card');
        main.append(top,text);
        const tools=doc.createElement('div');tools.className='msg-tools';
        const up=actionButton('message-up','↑',index===0),down=actionButton('message-down','↓',index===current.order.length-1),remove=actionButton('message-delete','×',false,t('editor.deleteMessage'));
        [up,down,remove].forEach(button=>button.dataset.messageId=key);tools.append(up,down,remove);row.append(main,tools);list.append(row);
      }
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
          const note=doc.createElement('div');note.className='locked';note.textContent=t('editor.cardHint');body.append(note);
        }else if(block.kind==='appblock'){
          const note=doc.createElement('div');note.className='locked';note.textContent=t('editor.appHint');body.append(note);
        }else{
          const shot=block.kind==='image'?imagePreview(block.raw):null;
          if(shot){const img=doc.createElement('img');img.className='block-image';img.src=shot;img.alt='';body.append(img);}
          const textarea=doc.createElement('textarea');textarea.dataset.blockId=block.id;textarea.value=block.raw;
          textarea.rows=Math.max(3,Math.min(12,block.raw.split('\n').length+1));textarea.spellcheck=false;body.append(textarea);
        }
        card.append(head,body);list.append(card);
      }
    }
    function render(){renderMeta();renderMessages();renderBlocks();}
    function setActiveMessage(key,{scrollList=false,focusPreview=true}={}){
      if(!current.order.includes(key))return;
      const changedMessage=activeId!==key;activeId=key;
      for(const row of $('messages').querySelectorAll('.message'))row.classList.toggle('active',row.dataset.messageId===key);
      if(changedMessage){renderBlocks();$('blocks').scrollTop=0;}
      if(scrollList){const row=[...$('messages').querySelectorAll('.message')].find(item=>item.dataset.messageId===key);if(row?.scrollIntoView){railProgrammatic=true;clearTimeout(railScrollTimer);railScrollTimer=setTimeout(releaseRailScroll,500);row.scrollIntoView({block:'nearest',behavior:'smooth'});}}
      if(focusPreview)sendPreviewFocus(key);
    }
    function syncFromMessageList(){
      const list=$('messages'),rows=[...list.querySelectorAll('.message')];if(!rows.length)return;
      const bounds=list.getBoundingClientRect(),anchor=bounds.top+Math.min(84,Math.max(24,bounds.height*.25));
      const row=rows.find(item=>{const r=item.getBoundingClientRect();return r.top<=anchor&&r.bottom>anchor;})||rows.find(item=>item.getBoundingClientRect().top>=anchor)||rows[rows.length-1];
      if(row?.dataset.messageId&&row.dataset.messageId!==activeId)setActiveMessage(row.dataset.messageId,{focusPreview:true});
    }
    function releaseRailScroll(){railProgrammatic=false;clearTimeout(railScrollTimer);railScrollTimer=0;}
    function scheduleListSync(){
      if(railProgrammatic){clearTimeout(railScrollTimer);railScrollTimer=setTimeout(releaseRailScroll,160);return;}
      if(listSyncFrame)return;const raf=win.requestAnimationFrame?.bind(win)||((fn)=>setTimeout(fn,16));
      listSyncFrame=raf(()=>{listSyncFrame=0;if(!railProgrammatic)syncFromMessageList();});
    }
    function scheduleBlockSync(){
      if(blockSyncFrame)return;const raf=win.requestAnimationFrame?.bind(win)||((fn)=>setTimeout(fn,16));
      blockSyncFrame=raf(()=>{blockSyncFrame=0;if(activeId)sendPreviewFocus(activeId);});
    }
    function commit(mutator){flushTyping();pushHistory(snapshot(current));mutator();changed();}
    function selectMessage(key){setActiveMessage(key,{focusPreview:true});}
    function moveMessage(key,delta){
      const index=current.order.indexOf(key),next=index+delta;if(index<0||next<0||next>=current.order.length)return;
      commit(()=>{current.order.splice(index,1);current.order.splice(next,0,key);});
    }
    function moveBlock(key,delta){
      const list=activeBlocks(),index=list.findIndex(block=>block.id===key),next=index+delta;
      if(index<0||next<0||next>=list.length)return;
      commit(()=>{const moved=list.splice(index,1)[0];list.splice(next,0,moved);});
    }
    function deleteBlock(key){const list=activeBlocks(),index=list.findIndex(block=>block.id===key);if(index>=0)commit(()=>list.splice(index,1));}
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
      commit(()=>{current.blocksByMessage[activeId]=(current.originalBlocks[activeId]||[]).map(block=>({...block}));});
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
      if(!target){const block=event.target.closest('.block');if(block?.dataset.messageId)sendPreviewFocus(block.dataset.messageId);return;}
      if(target.disabled)return;
      event.preventDefault();clickAction(target.dataset.action,target);
    });
    $('messages').addEventListener('scroll',scheduleListSync,{passive:true});
    // A preview-driven smooth scroll must not select the intermediate rows it passes.
    // Actual user input immediately restores the rail's normal scrolling behavior.
    for(const type of ['wheel','touchstart','pointerdown','keydown'])$('messages').addEventListener(type,releaseRailScroll,{passive:true});
    $('blocks').addEventListener('scroll',scheduleBlockSync,{passive:true});
    $('blocks').addEventListener('focusin',()=>{if(activeId)sendPreviewFocus(activeId);});
    shadow.addEventListener('input',event=>{
      const target=event.target.closest('textarea[data-block-id]');if(!target)return;
      const block=activeBlocks().find(item=>item.id===target.dataset.blockId);if(!block)return;
      if(!typingBefore)typingBefore=snapshot(current);
      block.raw=target.value;renderMeta();clearTimeout(typingTimer);
      typingTimer=setTimeout(()=>{if(typingBefore){pushHistory(typingBefore);typingBefore=null;renderMeta();}},650);
      scheduleSave();schedulePreview();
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
      releaseRailScroll();
      if(listSyncFrame){win.cancelAnimationFrame?.(listSyncFrame);clearTimeout(listSyncFrame);}if(blockSyncFrame){win.cancelAnimationFrame?.(blockSyncFrame);clearTimeout(blockSyncFrame);}
      $('frame').removeEventListener('load',previewLoaded);win.removeEventListener?.('message',previewMessage);
      saveDraft(current).catch(()=>{});
      closed=true;try{host.remove();}catch{}options.onClose?.();
    }
    const api={close,setBusy,get draft(){return current;},refresh:()=>{render();schedulePreview();}};
    render();scheduleSave();schedulePreview();return api;
  }

  const api={createDraft,parseItem,splitMarkdown,composeHtmlItems,cloneBlocks,mount,latestDraft,saveDraft,deleteDraft};
  root.ChatExportEditor=api;
  if(typeof module!=='undefined')module.exports=api;
})(globalThis);
