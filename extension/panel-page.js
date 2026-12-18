// The toolbar panel (popup.html) and the settings tab (options.html): the same settings under a head
// that stays, with the light/dark and 主题色 buttons and a row of the setting groups. The panel also has
// the current chat and its export there, in the fixed frame Chrome gives it. The look is ui-kit.js's.
(async () => {
  const S=globalThis.ChatExportSettings,UI=globalThis.ChatExportUI,I18n=globalThis.ChatExportI18n,t=I18n.t,icon=UI.icon,esc=UI.esc;
  const popup=document.body.dataset.page==='popup',body=document.body,repo='https://github.com/letheli710/chat-intelligent-ui-exporter';
  const store=S.open();await store.ready;
  // The page is drawn in the language picked; picking another draws it again.
  I18n.setLocale(store.values.language);document.documentElement.lang=I18n.tag;
  document.title=popup?'Chat & Intelligent UI Exporter for ChatGPT':t('panel.settingsTitle');
  document.head.insertAdjacentHTML('beforeend',`<style>${UI.css}${css()}</style>`);
  body.classList.add('cx');
  // The background and permissions change only when the extension is reloaded, the panel's files
  // whenever they change on disk: a different number means the extension was not reloaded.
  const loaded=chrome.runtime.getManifest().version,stale=loaded!==S.version;
  const ver=`<span class="xver${stale?' warn':''}" id="ver" tabindex="0" data-tip="${esc(stale?t('panel.staleTip',loaded,S.version):UI.TIPS.ver)}"><i></i>v${S.version}</span>`;
  const warn=`<div class="xwarn" id="warn" hidden><span id="warnText"></span><button class="xb ghost sm" id="warnBtn" type="button"></button></div>`;
  // 反馈 opens the Google Form (no e-mail address of ours is shown). Its first question is
  // filled in with the version, language, Chrome and system, so a report says where it broke.
  const browser=(navigator.userAgent.match(/Chrome\/(\d+)/)||[])[1],os=navigator.userAgentData?.platform||navigator.platform;
  const env=[`v${S.version}`,I18n.tag,browser&&`Chrome ${browser}`,os].filter(Boolean).join(' · ');
  const form=`https://docs.google.com/forms/d/e/1FAIpQLSemj8AaDckqB2NJ_tsb3VW2jG1AxM-NIrmKJMom8IXtjUYgaQ/viewform?usp=pp_url&entry.109250588=${encodeURIComponent(env)}`;
  const links=`<a href="${esc(form)}" target="_blank" rel="noopener">${esc(t('panel.feedback'))}</a><a href="${repo}" target="_blank" rel="noopener">GitHub</a>`;
  body.innerHTML=popup
    ?`<div class="pw"><div class="top fadetop"><div class="hrow"><img class="plogo" src="icons/icon32.png" alt=""><div class="ht" id="chatTitle"></div>${UI.lookButtons()}<button class="ib" id="openTab" type="button" data-tip="${esc(t('panel.openTab'))}" aria-label="${esc(t('panel.openTab'))}">${icon('ext')}</button></div>
      ${UI.lookMenu()}${warn}<div class="ha" id="hero"></div><div class="xmsg" id="msg" role="status" hidden></div></div>
      <div class="pb" id="scroll"><div id="settings"></div><div class="sfoot">${ver}<span>·</span>${links.replace('</a><a','</a><span>·</span><a')}</div></div></div>`
    :`<main class="opt"><div class="top fadetop"><div class="opth"><div class="logo">${UI.mark}</div><h1>${esc(t('panel.settingsTitle'))}</h1>${UI.lookButtons()}${UI.lookMenu()}</div>${warn}<div class="xmsg" id="msg" role="status" hidden></div><nav class="stoc" id="toc"></nav></div>
      <div id="settings"></div><div class="sfoot">${ver}<span class="grow"></span>${links}</div></main>`;
  const $=id=>document.getElementById(id);
  await UI.pageLook(store,{mode:$('mode'),pal:$('pal'),menu:$('accMenu')});
  const say=(text,error=false)=>{const m=$('msg');m.hidden=!text;m.textContent=text||'';m.classList.toggle('err',error);};
  const warnWith=(text,button,action)=>{$('warn').hidden=false;$('warnText').innerHTML=text;$('warnBtn').textContent=button;$('warnBtn').onclick=action;};
  const bold=s=>`<b>${esc(s)}</b>`;
  if(stale)warnWith(t('panel.staleWarn',bold(loaded),bold(S.version)),t('panel.reloadExtension'),()=>chrome.runtime.reload());
  UI.attachTips(document,body);

  // The tab the panel was opened over, and its content script (added now if the tab predates the extension).
  let tab=null,summary=null;
  if(popup)[tab]=await chrome.tabs.query({active:true,currentWindow:true});
  const chatTab=t=>/^https:\/\/(chatgpt\.com|chat\.openai\.com)\//.test(t?.url||'');
  async function call(message,target=tab){
    try{const r=await chrome.tabs.sendMessage(target.id,message);if(r!==undefined)return r;}catch{}
    await chrome.scripting.executeScript({target:{tabId:target.id},files:chrome.runtime.getManifest().content_scripts[0].js});
    return chrome.tabs.sendMessage(target.id,message);
  }
  // 导出原始 JSON from the settings tab goes to the ChatGPT tab used last.
  async function lastChatTab(){const tabs=await chrome.tabs.query({url:['https://chatgpt.com/*','https://chat.openai.com/*']});return tabs.sort((a,b)=>(b.lastAccessed||0)-(a.lastAccessed||0))[0]||null;}
  const actions={
    shortcut:()=>chrome.tabs.create({url:'chrome://extensions/shortcuts'}),
    // 笔记文件夹 → 更改…: obsidian.html keeps the folder, so the choice is made there.
    obsFolder:()=>chrome.tabs.create({url:chrome.runtime.getURL('obsidian.html?setup=1')}),
    reset:async()=>{await store.reset();say(t('panel.resetDone'));},
    raw:async()=>{const target=popup?(chatTab(tab)?tab:null):await lastChatTab();if(!target)return say(t('panel.needChat'),true);
      say(t('panel.rawRunning'));try{const r=await call({type:'panel:raw'},target);say(r?.status||r?.error||'',!!r?.error);}catch(e){say(e.message,true);}},
  };
  const panel=UI.mountSettings($('settings'),store,{action:name=>actions[name]?.(),help:topic=>chrome.tabs.create({url:chrome.runtime.getURL(`help.html#${topic}`)}),commands:()=>chrome.commands.getAll()},{fold:popup});
  const shown=I18n.locale;store.onChange((v,changed)=>{if(changed.includes('language')&&I18n.setLocale(v.language)!==shown)location.reload();});

  // The list starts under the head: in the panel its padding is the head's height, kept in --toph.
  const top=document.querySelector('.top');
  if(popup){const fit=()=>body.style.setProperty('--toph',top.offsetHeight+'px');fit();if(globalThis.ResizeObserver)new ResizeObserver(fit).observe(top);}
  if(!popup)UI.groupRow($('toc'),panel.el,{head:()=>top.offsetHeight});
  if(!popup)return;
  $('openTab').onclick=()=>{chrome.runtime.openOptionsPage();window.close();};

  const hero=$('hero');
  const closeMenu=()=>{const m=$('kindMenu');if(!m||m.hidden)return;m.hidden=true;$('kindBtn').setAttribute('aria-expanded','false');};
  document.addEventListener('click',e=>{if(!e.target.closest('#kindMenu,#kindBtn'))closeMenu();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('kindMenu')?.hidden){e.preventDefault();closeMenu();$('kindBtn').focus();}});
  function drawHero(){
    const on=chatTab(tab)&&summary?.page!=='other',k=store.values.exportKind,title=$('chatTitle');
    title.classList.toggle('off',!on);
    title.textContent=on?summary?.title||tab.title||'ChatGPT':t('panel.notChat');
    // What the chat holds is on hover of its title; the line under the buttons is for messages.
    title.title=on?!summary?t('panel.reading'):summary.ok?[t('count.messages',summary.messages),summary.cards&&t('count.cards',summary.cards),summary.images&&t('count.images',summary.images)].filter(Boolean).join(' · '):summary.status||'':t('panel.notChatHint');
    // When one HTML file would carry many pictures and files, a line under the buttons suggests ZIP
    // and switches when clicked.
    const big=on&&!!summary?.ok&&k==='html'&&store.values.htmlForm==='single'&&summary.files>S.bigHtmlFiles;
    const obs=k==='obsidian';
    hero.innerHTML=`<div class="split"><button class="xb pri" id="export" type="button">${icon(obs?'obsidian':'download')}<span>${esc(S.kinds[k].verb)}</span></button><button class="xb pri c" id="kindBtn" type="button" aria-haspopup="menu" aria-expanded="false" aria-label="${esc(t('panel.kindLabel'))}" data-tip="${esc(t('panel.kindTip'))}">${icon('chev')}</button></div>`
      // The button beside the export button has about 83 px for its words: short ones there, the whole ones in its tip (1.4.2).
      +(on?`<button class="xb out" id="pick" type="button" data-tip="${esc(t('panel.pick'))}" aria-label="${esc(t('panel.pick'))}">${icon('listchecks')}<span>${esc(t('panel.pickShort'))}</span></button>`:`<button class="xb out" id="openChat" type="button" data-tip="${esc(t('panel.openChatGPT'))}" aria-label="${esc(t('panel.openChatGPT'))}">${icon('ext')}<span>ChatGPT</span></button>`)
      +`<div class="menu" id="kindMenu" role="menu" aria-label="${esc(t('panel.kindLabel'))}" hidden><div class="mlab">${esc(t('panel.kindLabel'))}</div>${UI.kindOptions.map(([v])=>`<button class="mi" type="button" role="menuitemradio" aria-checked="${v===k}" data-kind="${v}">${icon(UI.kindIcon[v])}<span>${esc(S.kinds[v].name)}</span>${v===k?`<span class="ck">${icon('check')}</span>`:''}</button>`).join('')}`
      // Obsidian: 打开 (the note last saved from this chat), beside 保存 in the sidebar and by the input box.
      +(obs?`<div class="msep"></div><button class="mi" type="button" role="menuitem" id="obsOpen" ${on&&summary?.obsidianNote?'':'disabled'} title="${esc(summary?.obsidianNote?t('side.obsOpenTip'):t('panel.obsOpenFirst'))}">${icon('ext')}<span>${esc(t('panel.obsOpenMenu'))}</span></button>`:'')+`</div>`
      +(big?`<div class="hnote"><button class="warnlink" id="useFolder" type="button"></button></div>`:'');
    $('export').disabled=!on||!summary;$('kindBtn').disabled=!on;
    // Words too long for the button's fixed width: 导出 with a short name (导出 MD 压缩包), then the
    // short name alone; the full words are on hover.
    const label=$('export').querySelector('span'),tight=()=>label.scrollWidth>label.clientWidth;
    for(const words of [{md:t('kind.md.verbShort'),zip:t('kind.zip.verbShort')}[k],S.kinds[k].short])
      if(words&&tight()){label.textContent=words;$('export').dataset.tip=S.kinds[k].verb;}
    $('kindBtn').onclick=()=>{const m=$('kindMenu'),open=m.hidden;m.hidden=!open;$('kindBtn').setAttribute('aria-expanded',String(open));if(open)m.querySelector('[aria-checked=true]')?.focus();};
    $('kindMenu').onclick=e=>{const b=e.target.closest('[data-kind]');if(!b)return;closeMenu();if(b.dataset.kind!==store.values.exportKind)store.set({exportKind:b.dataset.kind});};
    $('obsOpen')?.addEventListener('click',async()=>{closeMenu();try{await call({type:'panel:obsidianOpen'});window.close();}catch(e){say(e.message,true);}});
    if(big){const b=$('useFolder');b.textContent=t('side.htmlBig');b.title=t('side.htmlBigTip',summary.files);b.onclick=()=>store.set({htmlForm:'folder'});}
    if(!on){$('openChat').onclick=()=>{if(chatTab(tab))chrome.tabs.update(tab.id,{url:'https://chatgpt.com/'});else chrome.tabs.create({url:'https://chatgpt.com/'});window.close();};return;}
    $('export').onclick=async()=>{const kind=store.values.exportKind;$('export').disabled=true;
      say(kind==='pdf'?t('panel.pdfRunning'):kind==='obsidian'&&store.values.obsSave!=='download'?t('panel.obsidianRunning'):t('panel.exportRunning'));
      try{const r=await call({type:'panel:export',kind});if(kind!=='pdf'||r?.error)say(r?.status||'',!!r?.error);}catch(e){say(e.message,true);}finally{if($('export'))$('export').disabled=false;}};
    $('pick').onclick=async()=>{try{await call({type:'panel:open'});window.close();}catch(e){say(e.message,true);}};
  }
  store.onChange((v,changed)=>{if(changed.includes('exportKind')||changed.includes('htmlForm'))drawHero();});
  drawHero();
  if(chatTab(tab))try{
    summary=await call({type:'panel:summary'});
    if(summary?.error){say(summary.error,true);summary=null;}
    // The page keeps the script it loaded with; after a reload of the extension it needs a refresh.
    else if(summary&&summary.version!==loaded&&!stale)warnWith(t('panel.pageStale',bold(summary.version),bold(loaded)),t('panel.reloadPage'),()=>{chrome.tabs.reload(tab.id);window.close();});
    drawHero();panel.refresh();
  }catch(e){say(t('panel.cannotConnect',e.message),true);}

  function css(){return `
html,body{margin:0}
body.cx{background:var(--bg)}
::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}
.cx .warnlink{display:block;max-width:100%;border:0;background:none;padding:0;font:inherit;font-weight:600;color:color-mix(in srgb,var(--warn) 75%,var(--text));text-decoration:underline;text-underline-offset:3px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:left}
.cx .warnlink:hover{color:var(--text)}
.cx .tmenu{right:8px;top:46px;width:232px}
.sfoot{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:14px 16px 4px;font-size:12px;line-height:20px;color:var(--muted)}
.sfoot .grow{flex:1}
.sfoot a{color:var(--fg2);text-decoration:none}
.sfoot a:hover{color:var(--text);text-decoration:underline}

/* ---------- The settings tab ---------- */
.opt{max-width:640px;margin:0 auto;padding:0 12px 48px}
.opt .top{position:sticky;top:0;z-index:5;margin:0 -12px;padding:14px 12px 0}
.opth{display:flex;align-items:center;gap:2px;min-height:48px;padding:0 0 0 14px;position:relative}
.opth h1{flex:1;min-width:0;font-size:18px;line-height:24px;font-weight:600;margin:0 6px 0 10px}
.opth .tmenu{right:0}
.opt .stoc{padding:4px 10px 10px}
.opt .xrow{padding:9px 16px;min-height:46px}
.opt .xrow.tree,.opt .xrow.dep{padding-left:34px}
.opt .sfoot{padding:18px 16px 0;gap:14px}

/* ---------- The toolbar panel ---------- */
/* It fills Chrome's frame (Chrome draws the frame and its square corners; an extension cannot). */
body[data-page=popup].cx{width:360px;height:560px;overflow:hidden}
.pw{height:100%;display:flex;flex-direction:column;position:relative}
.pw .top{flex:none;position:relative;z-index:3}
.pw::after{content:"";position:absolute;left:0;right:0;bottom:0;height:36px;z-index:3;pointer-events:none;background:linear-gradient(to bottom,transparent,var(--bg))}
.pw .hrow{display:flex;align-items:center;gap:2px;padding:6px 6px 6px 14px;min-height:48px}
.pw .plogo{width:24px;height:24px;flex:none}
.pw .ht{flex:1;min-width:0;margin:0 6px 0 10px;font-size:15px;line-height:20px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pw .ht.off{color:var(--muted);font-weight:500}
.pw .ha{display:grid;grid-template-columns:3fr 2fr;gap:8px;padding:2px 12px 10px;position:relative}
.pw .ha .xb .ic{width:18px;height:18px}
.pw .split{min-width:0;display:flex;border-radius:999px;background:var(--btn);box-shadow:var(--float)}
.pw .split .xb.pri{flex:1;min-width:0;border-radius:999px 0 0 999px;background:none;color:var(--onbtn)}
.pw .split .xb.pri span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pw .split .xb.pri:hover:not(:disabled){background:color-mix(in srgb,#000 10%,var(--btn))}
.pw .split .xb.c{flex:none;border-radius:0 999px 999px 0;padding:0 10px 0 8px;border-left:1px solid color-mix(in srgb,var(--onbtn) 30%,transparent)}
.pw .split .xb.c .ic{width:16px;height:16px;opacity:.75}
.pw .ha .xb.out{min-width:0;padding:0 12px;background:var(--surface);color:var(--text);box-shadow:var(--float)}
.pw .ha .xb.out span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pw .ha .xb.out:hover{background:color-mix(in srgb,var(--text) 4%,var(--surface))}
.pw .hnote{grid-column:1/-1;font-size:12.5px;padding:0 4px}
.pw #kindMenu{left:12px;right:12px;top:calc(100% - 6px)}
.pw .pb{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;margin-top:calc(-1 * var(--toph,0px));padding:calc(var(--toph,0px) + 4px) 0 28px}
`;}
})();
