(function mount(again={}){
  const version='1.5.0';
  // On chatgpt.com the manifest keeps this script in every tab (resident.js says so): the
  // selection and export entry beside the input box opens the sidebar. Injected by hand (tests,
  // the live bundle) the sidebar opens at once, and injecting it again shows or hides it.
  // again: drawn anew in another language ({language, open, view}: open, the sidebar was open there).
  const resident=!!globalThis.ChatExportResident;
  if(globalThis.__fastTextPanel?.dataset.version===version&&globalThis.__fastTextPanel.isConnected){if(!resident)globalThis.__fastTextPanel.hidden=!globalThis.__fastTextPanel.hidden;return;}
  globalThis.__fastTextPanel?.remove();
  // Reloading the extension resets its isolated world but can leave the old
  // panel DOM behind. Remove it before creating the current panel.
  document.querySelectorAll('[data-archive-owned="fast-text"],[data-archive-owned="fast-text-dock"],[data-archive-owned="fast-text-ask"]').forEach(n=>n.remove());
  const dilRender=globalThis.ChatExportDilRender,api=globalThis.FastTextExporter,Settings=globalThis.ChatExportSettings,UI=globalThis.ChatExportUI,I18n=globalThis.ChatExportI18n,t=I18n.t,icon=UI.icon,esc=UI.esc;
  // One set of settings with the toolbar panel and the settings tab (chrome.storage.local, settings.js).
  const settings=Settings.open(),cfg=()=>settings.values;
  // Drawn in the language of the settings read so far; once they are read, a different one draws it again.
  I18n.setLocale(again.language||cfg().language);const shown=I18n.locale;
  const host=document.createElement('div');host.dataset.archiveOwned='fast-text';host.dataset.version=version;host.hidden=resident&&!again.open;
  globalThis.__fastTextPanel=host;document.documentElement.append(host);
  const ui=host.attachShadow({mode:'open'});
  // The sidebar: pick messages, export them; ⚙ shows the same settings as the toolbar panel.
  ui.innerHTML=`<style>${UI.css}${UI.pageCss}:host([hidden]){display:none!important}</style><div class="cx sb" id="sb" lang="${I18n.tag}">
<div class="sbh"><button class="ib" id="back" title="${esc(t('side.back'))}" hidden>${icon('back')}</button><div class="logo" id="logo">${icon('logo')}</div><div class="ht"><b id="sbTitle">${esc(t('side.title'))}</b><span class="vpill" data-tip="${esc(UI.TIPS.ver)}">v${version}</span></div><button class="ib" id="reload" title="${esc(t('side.reload'))}">${icon('refresh')}</button><button class="ib" id="gear" title="${esc(t('side.settings'))}">${icon('gear')}</button><button class="ib" id="close" title="${esc(t('side.close'))}">${icon('x')}</button></div>
<div class="view" id="listView"><div class="sbf"><button class="fchip" id="all">${esc(t('side.all'))}</button><button class="fchip" id="mine">${esc(t('side.mine'))}</button><button class="fchip" id="answers">${esc(t('side.answers'))}</button><button class="fchip" id="invert">${esc(t('side.invert'))}</button><button class="fchip" id="none">${esc(t('side.none'))}</button></div>
<div id="list"></div>
<div class="sbfoot"><div class="stx" id="stx"><div id="status" role="status" aria-live="polite"></div><button id="stop" disabled title="${esc(t('side.stopTip'))}">${icon('stop')}${esc(t('side.stop'))}</button></div><textarea id="output" hidden readonly aria-label="${esc(t('side.previewLabel'))}"></textarea>
<div class="sbrow"><span id="count">${esc(t('side.count',0,0))}</span><span class="opill" id="exportPill"><button id="export">${esc(t('side.editExport'))}</button><button class="oopen" id="obsOpen" hidden title="${esc(t('side.obsOpenTip'))}" aria-label="${esc(t('side.obsOpen'))}">${icon('ext')}<span>${esc(t('side.obsOpen'))}</span></button></span></div>
${resident?'':'<button id="preview" type="button" hidden tabindex="-1"></button>'}<button class="lnk" id="useFolder" hidden>${esc(t('side.htmlBig'))}</button></div></div>
<div class="view setview" id="setView" hidden></div></div>`;
  const $=id=>ui.getElementById(id),route=()=>location.origin+location.pathname,seconds=ms=>(ms/1000).toFixed(2);
  let state=null,busyFlag=false,generation=0,controller,readRoute=null,editorInstance=null,editorSandbox=null;
  const htmlCards=()=>cfg().htmlCards,escapeProseHtml=()=>cfg().proseHtml==='escape';
  // A saved chat (/c/id) or a shared link (/share/id), which has its own read endpoint.
  const target=()=>{const share=location.pathname.match(/\/share\/([^/]+)/)?.[1];return share?{id:share,share:true}:{id:location.pathname.match(/\/c\/([^/]+)/)?.[1],share:false};};
  // Since 2026-11 ChatGPT keeps chats opened before in the page under a display:none wrapper (no hidden or
  // aria-hidden), each with its own messages and input box; a project chat opened by its /c/ link even
  // leaves a hidden copy of itself. Only what is rendered belongs to the chat on screen.
  const rendered=n=>n.checkVisibility?.()??true;
  const onScreen=selector=>[...document.querySelectorAll(selector)].filter(rendered);
  // Since 2026-10 ChatGPT has no data-message-id: each turn lists its message ids in data-chatgpt-search-message-ids (last one is the newest).
  const lastMessage=()=>{const n=onScreen('[data-message-id],[data-chatgpt-search-message-ids]').filter(n=>!n.closest('[hidden],[aria-hidden="true"]')).at(-1);return n?.getAttribute('data-message-id')||n?.getAttribute('data-chatgpt-search-message-ids')?.trim().split(/\s+/).at(-1);};
  // The stop button is now a plain aria-label="Stop" in the composer; a turn being written is data-talvt-turn-state="in_progress" in every language.
  const streaming=()=>onScreen('[data-testid="stop-button"],button[aria-label="Stop streaming"],button[aria-label="Stop generating"],button[aria-label="停止生成"],form[data-chatgpt-composer] button[aria-label="Stop"],[data-talvt-turn-state="in_progress"]')[0];
  function busy(value){busyFlag=value;for(const id of ['reload','all','mine','answers','invert','none','export','raw','gear'])$(id).disabled=value;if($('preview'))$('preview').disabled=value;placeDock();if(!value&&host.hidden&&resident){const text=$('status').textContent;if(text&&text!==readSuccess)toast(text);}$('stop').disabled=!value;ui.querySelectorAll('#list input').forEach(n=>n.disabled=value);if(!value)relocalize();}
  function assertCurrent(){if(!state)throw Error(t('err.notRead'));if(state.url!==route())throw Error(t('err.switched'));if(streaming())throw Error(t('err.streaming'));const leaf=lastMessage();if(leaf&&state.leaf&&leaf!==state.leaf&&!state.messages.some(m=>m.id===leaf))throw Object.assign(Error(t('err.branchChanged')),{reread:true});controller?.signal.throwIfAborted();}
  function ids(){return [...ui.querySelectorAll('#list input:checked')].map(n=>n.dataset.messageId);}
  async function load(){controller?.abort();controller=new AbortController();const current=++generation,url=route(),leaf=lastMessage(),where=target();readRoute=url;state=null;obsidianState();readSuccess='';busy(true);$('list').replaceChildren();$('output').hidden=true;$('status').textContent=t('status.reading');const start=performance.now(),sandbox=startSandbox();try{
    if(!where.id)throw Error(t('err.openChat'));
    if(streaming()){readRoute=null;throw Error(t('err.streaming'));}// read again once the answer is finished
    const data=await api.loadConversation({...where,leafId:leaf,fetch:window.fetch.bind(window),signal:controller.signal,onProgress:p=>$('status').textContent=t('status.readingHistory',p.messages)});
    if(current!==generation||url!==route())throw Error(t('err.switchedWhileReading'));
    state={...data,url,leaf,conversationId:where.share?data.conversationId:where.id,timings:{readMs:performance.now()-start}};
    state.timings.render=await renderStatic(data.messages,sandbox);state.timings.renderMs=performance.now()-start-state.timings.readMs;
    $('list').append(...data.messages.map(messageRow));if(pending){pick(pending);pending=null;}else for(const id of chips)$(id).classList.toggle('on',id==='all');counted();syncSettings();
    const warning=staleNotice();
    const loaded=t('status.read',data.messages.length,seconds(state.timings.readMs))+warning;
    readSuccess=warning?'':loaded;
    $('status').textContent=loaded;redrawCards();
  }catch(e){if(current===generation){fail(e.message);counted();}}finally{sandbox?.client.close();if(current===generation)busy(false);}}
  // Created before the conversation is read so the sandbox page, fonts and
  // canvas are ready by the time the cards are drawn.
  function startSandbox(){if(!dilRender||globalThis.ChatExportDilEvaluate)return null;try{
    const client=dilRender.sandboxClient(document,chrome.runtime.getURL('sandbox.html'));
    return {client,warm:client.warmup().catch(e=>({error:e.message}))};
  }catch{return null;}}
  // Executes each message's compiled UI program in the sandbox page at its
  // default state, recovering text that fallbackMarkdown omits ({#each}, values).
  async function renderStatic(messages,sandbox){const started=performance.now(),targets=messages.filter(m=>m.dil?.code),round=v=>Math.round(v);
    if(!targets.length||!dilRender)return {uiMessages:targets.length};
    $('status').textContent=t('status.rendering',targets.length);
    const client=sandbox?.client,evaluate=globalThis.ChatExportDilEvaluate||client,snapshot=globalThis.ChatExportDilSnapshot||client?.snapshot,preview=globalThis.ChatExportAppBlockPreview||client?.appblock,toMd=cardMd;
    // All messages go to the sandbox at once; cards within a message are also drawn in parallel.
    await Promise.all(targets.map(async m=>{const sent=performance.now();
      // Widgets (code blocks, charts) resolve from the message's content references.
      const dil={...m.dil,contentReferences:m.contentReferences};
      // Cards are drawn to PNG in the sandbox; if that fails, text alone is kept.
      // Their search images are downloaded first (the sandbox cannot fetch them) and drawn in.
      // The pictures are kept on the message, so a card drawn again later does not download them again.
      const cards=(async()=>{try{try{dil.images=m.cardPictures=await pictures(m);}catch(e){if(e?.name==='AbortError')throw e;}const result=await snapshot(dil);applySnapshot(m,result);m.renderTimings={...result.timings,roundTripMs:round(performance.now()-sent)};}
      // A drawing that failed as a whole (it timed out) while the program runs keeps the cards, each
      // marked as having no picture: the HTML export still shows them working, the ZIP keeps their text
      // and says so, and they are drawn again later.
      // When the program itself fails, ChatGPT's fallback text is used, and what the server resolved
      // on its own (quizzes, search images) is added from the card's data; no code runs for that.
      catch(e){m.drawError=e?.message||String(e);try{const tree=await evaluate(dil);applySnapshot(m,{segments:dilRender.segments(tree).map(s=>s.kind==='card'?{...s,error:m.drawError}:s),variants:[]});}catch(e){m.renderError=e.message;try{m.rescuedMd=rescueMd(dilRender.rescued?.(dil));}catch{m.rescuedMd=null;}}}})();
      // Each AppBlock runs briefly in its own sandboxed frame and is drawn to a preview PNG.
      const shots=Promise.all((preview?dilRender.appBlocks(m.dil,m.contentReferences):[]).map(async b=>{const t=performance.now();try{return [b.invocationId,{...await preview(b),ms:round(performance.now()-t)}];}catch(e){return [b.invocationId,{error:e.message,ms:round(performance.now()-t)}];}}));
      const [,previews]=await Promise.all([cards,shots]);m.appPreviews=Object.fromEntries(previews);
      if(previews.length&&m.renderTimings)m.renderTimings.appBlocks=previews.map(([id,p])=>({id,ms:p.ms,...(p.error?{error:p.error}:{width:p.width,height:p.height})}));
    }));
    return {uiMessages:targets.length,wallMs:round(performance.now()-started),sandboxLoadMs:client?.stats.loadMs??null,warmup:sandbox?await sandbox.warm:null,
      messages:targets.map(m=>({id:m.id,...(m.renderTimings||{}),...(m.renderError?{error:m.renderError}:{})}))};}
  // What the fallback text leaves out, folded under it: quizzes and images from the card data, then the card's other words.
  const rescueMd=r=>{if(!r)return null;const body=[r.tree?cardMd(r.tree).trim():'',r.words.map(w=>`- ${w}`).join('\n')].filter(Boolean).join('\n\n');return body?`> [!note]- ${t('md.rescued')}\n${body.split('\n').map(l=>l?`> ${l}`:'>').join('\n')}`:null;};
  const cardMd=tree=>dilRender.toMarkdown(tree,{widget:id=>`\u0000APPBLOCK:${id}\u0000`});
  function applySnapshot(m,result){m.segments=result.segments.map(s=>({kind:s.kind,tree:s.tree,md:cardMd(s.tree),png:s.png,width:s.width,height:s.height,error:s.error,list:s.kind==='card'?pictureListOf(s.tree):null,looseList:s.kind==='card'?pictureListOf(s.tree,true):null}));m.staticMd=m.segments.map(s=>s.md).filter(Boolean).join('\n\n');m.variants=result.variants||[];m.unknownComponents=dilRender?.unknownComponents?.(m.segments.map(s=>s.tree))||[];}
  // A card drawn while the tab is in the background has no layout and no picture. Those cards are
  // drawn again, one message at a time, when the tab is visible again and before an export that uses
  // card pictures. A new result is kept only if it has more pictures; a card that keeps failing is tried three times.
  // A drawing that failed as a whole (it timed out) left only the text: that message is drawn again too,
  // and the first drawing that works is kept even without pictures, for the text of its other states.
  const pictured=segments=>(segments||[]).filter(s=>s.kind==='card'&&s.png).length;
  // Every picture any try drew is kept: a card drawn before and missing now keeps the earlier picture,
  // only when it is the same card with the same content (a program can order its cards differently
  // each run); a card that cannot be matched keeps its text and is reported, never another card's picture.
  const sameCard=(a,b)=>JSON.stringify(a.tree)===JSON.stringify(b.tree);
  const mergeSegments=(old,next)=>!old||old.length!==next.length||old.some((s,i)=>s.kind!==next[i].kind)?next:next.map((s,i)=>s.kind==='card'&&!s.png&&old[i].png&&sameCard(s,old[i])?{...s,png:old[i].png,width:old[i].width,height:old[i].height,error:undefined}:s);
  const failedCards=m=>!m.renderError&&(m.redraws||0)<3&&(m.segments?m.segments.some(s=>s.kind==='card'&&!s.png&&s.error):!!m.drawError);
  let redrawing=null;
  function redrawCards(only=null){if(redrawing)return redrawing;const owner=state,todo=(state?.messages||[]).filter(m=>m.dil?.code&&failedCards(m)&&(!only||only.includes(m.id)));
    if(!todo.length||!dilRender||document.visibilityState!=='visible')return Promise.resolve(0);
    redrawing=(async()=>{const sandbox=startSandbox(),snapshot=globalThis.ChatExportDilSnapshot||sandbox?.client?.snapshot;let fixed=0;try{if(!snapshot)return 0;
      for(const m of todo){if(state!==owner||document.visibilityState!=='visible')break;m.redraws=(m.redraws||0)+1;
        try{const result=await snapshot({...m.dil,contentReferences:m.contentReferences,images:m.cardPictures||{}});
          const segments=mergeSegments(m.segments,result.segments||[]);
          if(state===owner&&(m.segments&&!m.drawError?pictured(segments)>pictured(m.segments):segments.length)){applySnapshot(m,{...result,segments});delete m.drawError;fixed++;}}catch{}}
    }finally{sandbox?.client.close();redrawing=null;}return fixed;})();return redrawing;}
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&!busyFlag)redrawCards();});
  const safeName=id=>String(id).replace(/[^\w-]/g,'_');
  const uiImageUrls=m=>api.dilImageUrls(m.dil);
  // Maps are copied from the page, where ChatGPT has already drawn them (Mapbox, WebGL).
  // A resize makes every map redraw; the pixels are read in the next frame, before the
  // browser clears them, and the rating pins (page elements over the map) are drawn back on.
  const mapLink=/!\[[^\]]*\]\(map:(\d+)\)/g;
  async function captureMaps(m,assets,warnings,html=false){
    const order=[...new Set([...m.md.matchAll(mapLink)].map(x=>x[1]))];if(!order.length)return;
    const canvases=onScreen(`[data-dil-message-id="${String(m.id).replace(/["\\]/g,'\\$&')}"] canvas.mapboxgl-canvas`);
    const shots=canvases.length?await mapShots(canvases):[],paths=new Map();let n=0;
    for(const [k,index] of order.entries()){const blob=shots[k];
      if(blob){const path=`assets/map-${safeName(m.id)}-${++n}.jpg`;assets.push({path,blob,messageId:m.id,kind:'map-image'});paths.set(index,path);}
      else warnings.push(`${m.id}: ${t('warn.mapNotCaptured',canvases.length?t('warn.mapNotDrawn'):t('warn.mapNotFound'))}`);}
    // The HTML export keeps the map:<refIndex> links and draws the map itself, over this picture.
    if(html){m.mapImages=Object.fromEntries(paths);return;}
    m.md=squeeze(m.md.replace(mapLink,(x,index)=>paths.has(index)?x.replace(`map:${index}`,paths.get(index)):''));}
  // ChatGPT's ready-made learning animations (learning_viz) are drawn by the page itself; the message
  // holds only their name. One picture of each, as it is on the page now, is copied: the page
  // elements with their computed styles, drawn through an SVG foreignObject. No slider is moved.
  const learningLink=/!\[[^\]]*\]\(learning:(\d+)\)/g;
  const learningCount=m=>new Set([...String(m.md||'').matchAll(learningLink)].map(x=>x[1])).size;
  // A message's animations on the page, in order. A card's message is marked data-dil-message-id; a plain reply data-response-body.
  const learningBlocks=id=>{id=String(id).replace(/["\\]/g,'\\$&');return [...new Set(onScreen(['data-dil-message-id','data-response-body','data-chatgpt-selection-message-id'].map(a=>`[${a}="${id}"] [data-learning-block="true"]`).join(',')))];};
  // The element the chat scrolls in.
  const chatScroller=()=>{let n=onScreen('[data-virtualized-turn],[data-turn-key]')[0];for(;n&&n!==document.body;n=n.parentElement)if(/(auto|scroll)/.test(getComputedStyle(n).overflowY)&&n.scrollHeight>n.clientHeight+1)return n;return null;};
  const pause=ms=>new Promise(r=>setTimeout(r,ms));
  // Where a picture was taken out: the blank lines kept to one, outside code blocks only.
  const squeeze=md=>dilRender?.tidyMarkdown?dilRender.tidyMarkdown(md,{ends:false}):md.replace(/\n{3,}/g,'\n\n');
  // Since 2026-11 ChatGPT keeps only the turns near the screen on the page, and loads the older turns
  // of a long chat only when the reader scrolls up to them. The pictures are copied from what is
  // there; when an animation is not, the chat is scrolled a screen at a time from where the reader is
  // toward the animations missing (by their places in the chat; up to the top, which loads the older
  // turns, when not known), then the other way, each animation copied as it comes into view, and the
  // reader is put back where they were. Each step is announced with a wheel event, as a reader's
  // scrolling is: otherwise ChatGPT keeps following the bottom and takes the chat back there whenever
  // a turn grows or loads. No blind jump: jumping into turns not on the page makes ChatGPT lay every
  // turn out at a guessed height and lose its place, so the middle is never seen (2026-11-26). Only
  // to a turn on the page (its place is real), and to the end on the way back (11-28). ChatGPT draws
  // nothing new in a background tab, so there only what is on the page is copied.
  // Gives, for each message, its animations in page order: {kind, blob} (blob null if not drawn).
  async function shootLearning(messages){shotSkipped=false;quietStatus='';
    // 原生演示截图 不要: nothing is searched for; only the names and links go in.
    if(cfg().learningShot==='off'){shotGap=0;searched();return new Map();}
    const want=new Map(messages.map(m=>[String(m.id),learningCount(m)]).filter(([,n])=>n)),shots=new Map();
    const total=[...want.values()].reduce((a,n)=>a+n,0),count=()=>[...shots.values()].reduce((a,l)=>a+l.filter(s=>s?.blob).length,0);
    // ChatGPT shows each animation first as a preview, its formula only, marked
    // data-learning-block-pending, and the animation itself about half a second later (seen 11-28,
    // every one). A preview is not taken: a picture of it looked broken (some exports had one).
    const pending=b=>!!b.querySelector('[data-learning-block-pending="true"]')||b.getAttribute('data-learning-block-pending')==='true';
    const within=(b,view)=>{if(!view)return true;const r=b.getBoundingClientRect();return r.bottom>view.top&&r.top<view.bottom;};
    // view: only the animations inside it, which ChatGPT has drawn. One picture at a time: skipped,
    // stopped or another chat opened, the next is not started (the one under way ends); the card counts
    // each picture as it comes (several on one screen went 0/2 → 2/2, and 跳过 took them all).
    const take=async view=>{for(const id of want.keys()){const list=shots.get(id)||[];shots.set(id,list);
      for(const [i,b] of learningBlocks(id).entries()){if(skipped||moved()||controller.signal.aborted)return;if(list[i]?.blob||!within(b,view))continue;
        let blob=null;if(!pending(b))try{blob=await learningShot(b);}catch{}list[i]={kind:b.getAttribute('data-conversation-learning-type'),blob};if(blob)told();}}};
    // Until the animations still wanted inside view are past their preview: 3 seconds at most for each
    // animation in all (one that never is, is not taken), however often it is in view and whatever
    // element ChatGPT shows it in: kept by message and place, not by element (ChatGPT can put a
    // preview in a new element every 2 s, which was otherwise waited for without end). On a slow
    // network a placeholder comes rather than a long wait. The skip is offered
    // meanwhile; the export's stop ends the wait.
    const until=new Map(),stopped=controller.signal;
    const ready=async view=>{for(;;){if(skipped||moved()||stopped.aborted)return;
      const now=performance.now(),waiting=[...want.keys()].flatMap(id=>learningBlocks(id).flatMap((b,i)=>!shots.get(id)?.[i]?.blob&&within(b,view)&&pending(b)?[`${id}:${i}`]:[]));
      for(const k of waiting)if(!until.has(k))until.set(k,now+3000);
      if(!waiting.some(k=>until.get(k)>now))return;offer();await pause(100);}};
    // The search card: from the start of the search in front, a small card above the one that asks says
    // how many pictures are taken (正在找原生演示截图 n/总数, with a bar), after every picture, the last
    // one too, so it reaches n/n. It takes the place of the status line above the buttons, which said the
    // same: quietStatus keeps that line out of the toast (the line still shows in the sidebar), also
    // when the toast mirror runs after the card has gone (it runs later). 跳过 comes on the card once the
    // search has taken 2 seconds; the rest then go as 截图失败时 says, and the file warns of none.
    // Once the search is over (over), 跳过 goes from the card at once and does nothing: a picture not
    // found would otherwise be counted as skipped, and the file would not say why it is missing.
    // 跳过 comes 2 seconds in on its own timer too: a picture that takes long to copy would otherwise hold it
    // back until the count moves. The timer does nothing once the search is over or its card has gone.
    let skipped=false,since=null,over=false,skipTimer=0;const onSkip=()=>{if(!over)skipped=shotSkipped=true;};
    const told=()=>{const text=t('status.learningScroll',count(),total);
      if(!skipped&&!moved()&&document.visibilityState==='visible'){if(since==null){since=performance.now();skipTimer=setTimeout(()=>{if(!over&&notice.skipping())told();},2050);}quietStatus=text;notice.skip(count(),total,onSkip,performance.now()-since>=2000);}
      else if(notice.skipping())quietStatus=text;
      if($('status').textContent!==text)$('status').textContent=text;};
    const offer=told;
    // Another chat opened meanwhile: the search stops at once, its card goes, and the
    // chat now open is neither scrolled nor put back anywhere; the export is stopped by its own check.
    // The chat is the one read for the export (state.url), not the one open when the search starts:
    // attachments are downloaded first, and another chat opened meanwhile was taken for it.
    const chatAt=state?.url||route(),moved=()=>route()!==chatAt;
    shotGap=0;if(!total||moved()){searched();return shots;}told();
    // Only those on the screen are waited for (the others may wait to be scrolled to); in a background
    // tab nothing is drawn, so none.
    if(document.visibilityState==='visible')await ready({top:0,bottom:innerHeight});await take(null);told();
    // In a background tab (then or meanwhile) the animations not on the page cannot be drawn: their
    // number is kept for the warning after the export (shotGap).
    const hidden=()=>document.visibilityState!=='visible';let away=hidden();
    const box=count()<total&&!away?chatScroller():null;if(!box){over=true;clearTimeout(skipTimer);notice.skip(null);if(away)shotGap=total-count();searched();return shots;}
    const place=chatPlace(box),signal=controller.signal;
    // The places, in the chat, of the messages whose pictures are still missing.
    const short=([id,n])=>(shots.get(id)||[]).filter(s=>s?.blob).length<n;
    const missing=()=>[...want].filter(short).map(([id])=>messageOrder().get(id)??-1);
    // The next message this way, in the chat's order, still short of pictures, when its turn is on the
    // page beyond a step: the scroll that puts it near the top of the screen. Only the next one: the
    // turns between may not be on the page yet, and one sought among them would be passed (seen 11-28,
    // from the bottom: a jump to the first message, then the whole chat again for the middle ones).
    const ahead=dir=>{const here=screenRange(box),at=[...want].filter(short).map(([id])=>[id,messageOrder().get(id)??-1]);
      if(!here||at.some(([,i])=>i<0||(i>=here[0]&&i<=here[1])))return null;
      const next=at.filter(([,i])=>dir<0?i<here[0]:i>here[1]).sort((a,b)=>dir*(a[1]-b[1]))[0];
      const el=next&&onScreen(`[data-chatgpt-search-message-ids~="${CSS.escape(next[0])}"]`)[0]?.closest('[data-turn-key]');if(!el)return null;
      const dy=Math.round(el.getBoundingClientRect().top-box.getBoundingClientRect().top-box.clientHeight*.1);
      return Math.sign(dy)===dir&&Math.abs(dy)>box.clientHeight*.8?{id:next[0],dy}:null;};
    // A message sought on the page (or one whose place is not known): its pictures need the time to be
    // drawn. With none, only the next turns need to come, which is quicker (11-28: a long answer
    // crossed a screen every 0.45 s, 13 screens, for nothing).
    // Not knowing which messages are on the screen counts as near, and a message is found as the pictures
    // find it too (without the search attribute it went fast and missed a picture); so does a message
    // sought being on the screen before its animations are.
    const near=()=>{const here=screenRange(box);return !here||missing().some(i=>i<0||(i>=here[0]&&i<=here[1]))||[...want].filter(short).some(([id])=>learningBlocks(id).length>0||onScreen(`[data-chatgpt-search-message-ids~="${CSS.escape(id)}"]`).length>0);};
    // A message's animations drawn on the screen.
    const drawn=id=>{const r=box.getBoundingClientRect();return learningBlocks(id).some(b=>{const q=b.getBoundingClientRect();return q.height>0&&q.bottom>r.top&&q.top<r.bottom;});};
    try{const ways=[...firstWay(box,missing())];let again=false;
      sweep:for(let w=0;w<ways.length;w++){const dir=ways[w];for(let i=0;i<400&&!signal.aborted&&!skipped&&!moved();i++){told();if(!hidden())await ready(box.getBoundingClientRect());if(skipped||moved()||signal.aborted)break sweep;await take(box.getBoundingClientRect());told();if(count()>=total)return shots;
        // Checked again here, right before scrolling: taking a picture takes a moment, and 跳过 or the
        // export's stop may come meanwhile (then not one more step).
        if(hidden()){away=true;break sweep;}if(skipped||moved()||signal.aborted)break sweep;offer();
        // A message sought that is on the page already, more than a step away this way: straight to it
        // (it is laid out, so its place is real), then only until its pictures are drawn.
        const go=ahead(dir),before=box.scrollTop,height=box.scrollHeight;wheelBy(box,go?go.dy:dir*Math.round(box.clientHeight*.8));
        if(go){for(let w=0;w<12&&!drawn(go.id)&&!skipped;w++)await pause(150);await pause(200);}else await pause(near()?450:250);
        if(skipped||moved())break sweep;
        if(box.scrollTop===before&&box.scrollHeight===height){
          // At the top of what ChatGPT has loaded, before the chat's first message: the older turns
          // come in a moment later (seen: a few seconds). Going down before they do misses them.
          if(dir<0&&!atStart())for(let k=0;k<20&&box.scrollHeight===height&&!atStart();k++)await pause(200);
          if(box.scrollHeight===height)break;}}
        // Both ways gone and pictures still missing whose places are known: one more way, toward them.
        // ChatGPT can lay the chat out again just as the search goes straight to a turn, and the jump then
        // lands past the animation; going on the same way only met the end (seen 11-29: from the middle,
        // the last one missed three times in a row). The last way ended at its end of the chat, so the
        // pictures are the other way (not asked of the screen: at the top its turns may not be known yet).
        if(w===ways.length-1&&!again&&count()<total&&!skipped&&!moved()&&!hidden()&&!signal.aborted&&missing().every(i=>i>=0)){again=true;ways.push(-dir);}}
      if(!skipped&&!moved()){if(!hidden())await ready(box.getBoundingClientRect());await take(box.getBoundingClientRect());told();}}
    // Back to the reader's place: as restorePlace says in front; at once in the background, where
    // steps crawl; not at all in another chat. The card offering to skip goes first.
    // In front the card stays while the chat goes back, saying so 0.4 s in (the count it ended at, n/n,
    // is read first), without 跳过 (there is nothing left to skip); the status line says it too, kept
    // out of the toast like the count.
    finally{over=true;clearTimeout(skipTimer);notice.noSkip();if(moved()||hidden())notice.skip(null);if(moved()){}else if(hidden())box.scrollTop=place.scrollTop;
      else{const text=t('side.skip.back'),later=setTimeout(()=>{quietStatus=text;notice.back(text);$('status').textContent=text;},400);
        try{await restorePlace(box,place);}finally{clearTimeout(later);notice.skip(null);}}}
    if(away&&count()<total)shotGap=total-count();
    searched();return shots;}
  // shotGap: pictures missed because the tab was in the background. shotSkipped: the reader skipped the
  // search (跳过). searched(): the search is over (the card that asks starts counting then).
  let shotGap=0,shotSkipped=false,quietStatus='',searched=()=>{};
  // Where the reader is: at the bottom, or which turn is at the top of the screen and how far down.
  const chatTurns=box=>[...box.querySelectorAll('[data-turn-key]')].filter(rendered);
  function chatPlace(box){const top=box.getBoundingClientRect().top,n=chatTurns(box).find(n=>n.getBoundingClientRect().bottom>top);
    return {bottom:box.scrollHeight-box.scrollTop-box.clientHeight<8,scrollTop:box.scrollTop,key:n?.getAttribute('data-turn-key'),offset:n?n.getBoundingClientRect().top-top:0,index:n?turnIndex(n):-1,route:route()};}
  // A message's place in the chat as read (oldest first); a turn's is its last message's (its
  // message ids are on elements inside it), -1 when none is known.
  let orderOf=null;
  const messageOrder=()=>{if(orderOf?.state!==state)orderOf={state,map:new Map((state?.messages||[]).map((m,i)=>[String(m.id),i]))};return orderOf.map;};
  const turnIndex=n=>{let at=-1;for(const e of [n,...n.querySelectorAll('[data-chatgpt-search-message-ids],[data-message-id]')])
    for(const id of `${e.getAttribute('data-chatgpt-search-message-ids')||''} ${e.getAttribute('data-message-id')||''}`.split(/\s+/))if(messageOrder().has(id))at=Math.max(at,messageOrder().get(id));return at;};
  // The places of the turns on the screen: [first, last], or null when none is known.
  const screenRange=box=>{const r=box.getBoundingClientRect(),at=chatTurns(box).filter(n=>{const q=n.getBoundingClientRect();return q.bottom>r.top&&q.top<r.bottom;}).map(turnIndex).filter(i=>i>=0);
    return at.length?[Math.min(...at),Math.max(...at)]:null;};
  // Which way to scroll first, by the places of the messages sought: only down when all are below the
  // screen, the nearer side first when they are on both, up first when it is not known (then the
  // other way after, as before, in case one was missed). Saves running to the top and back for
  // pictures below (11-28).
  const firstWay=(box,places)=>{const here=screenRange(box);if(!here||!places.length||places.some(i=>i<0))return [-1,1];
    const up=places.filter(i=>i<here[0]),down=places.filter(i=>i>here[1]);
    if(!down.length)return [-1,1];if(!up.length)return [1,-1];
    return Math.min(...down)-here[1]<here[0]-Math.max(...up)?[1,-1]:[-1,1];};
  // Whether the chat's first message is on the page: then everything above has been loaded.
  const atStart=(id=state?.messages?.[0]?.id)=>{if(!id)return true;const q=CSS.escape(id);return onScreen(`[data-chatgpt-search-message-ids~="${q}"],[data-message-id="${q}"]`).length>0;};
  // One step of scrolling, told to ChatGPT with a wheel event as a reader's is.
  const wheelBy=(box,dy)=>{box.dispatchEvent(new WheelEvent('wheel',{deltaY:dy,deltaMode:0,bubbles:true,cancelable:true}));box.scrollBy(0,dy);};
  // Back where the reader was. To the end at once: ChatGPT lays the last turns out again and keeps to
  // the end (seen 11-28: settled in about a second, against 7 s by steps from the top), done when the
  // end and the height hold for a moment. Otherwise by steps as in the sweep (a jump lands at the
  // top), toward their turn (up when it is above the screen by its place in the chat, otherwise down)
  // and the other way if it did not show; also to the end, if the jump did not hold there. Older
  // turns loaded meanwhile move every position, so the turn is found by its key, not by where it was.
  // Another chat opened meanwhile: it stops, that chat is not scrolled.
  async function restorePlace(box,place){
    const end=()=>box.scrollHeight-box.scrollTop-box.clientHeight<8,gone=()=>route()!==place.route;
    // Each check comes after its wait, so the last one is the state it ends in (the page could grow
    // during a wait after the last check).
    if(place.bottom){let held=0;
      for(let i=0;i<30;i++){if(gone())return;if(!end())wheelBy(box,box.scrollHeight);const height=box.scrollHeight;await pause(150);
        if(end()&&box.scrollHeight===height){if(++held>=4)return;}else held=0;}}
    const mine=()=>!place.bottom&&place.key&&chatTurns(box).find(n=>n.getAttribute('data-turn-key')===place.key);
    const here=screenRange(box),ways=place.bottom?[1]:here&&place.index>=0&&place.index<here[0]?[-1,1]:[1,-1];
    for(const dir of ways)for(let i=0;i<400;i++){if(gone())return;const n=mine();
      if(n){box.scrollTop+=n.getBoundingClientRect().top-box.getBoundingClientRect().top-place.offset;return;}
      const before=box.scrollTop,height=box.scrollHeight;wheelBy(box,dir*Math.round(box.clientHeight*.8));await pause(place.bottom?300:450);
      if(box.scrollTop===before&&box.scrollHeight===height)break;}}
  async function captureLearning(m,assets,warnings,shots){
    const order=[...new Set([...m.md.matchAll(learningLink)].map(x=>x[1]))];if(!order.length)return;
    const list=shots.get(String(m.id))||[],used=new Set(),paths=new Map();let n=0;
    for(const index of order){const kind=String(m.contentReferences?.[index]?.data?.matched_type||'');
      let j=list.findIndex((s,i)=>s&&!used.has(i)&&s.kind===kind);if(j<0)j=list.findIndex((s,i)=>s&&!used.has(i)&&!s.kind);
      const shot=j>=0?list[j]:null;if(shot)used.add(j);
      if(shot?.blob){const path=`assets/learning-${safeName(m.id)}-${++n}.png`;assets.push({path,blob:shot.blob,messageId:m.id,kind:'learning-image'});paths.set(index,path);}
      // 跳过 (the reader skipped the search): no warning, the reader chose it.
      else if(cfg().learningShot!=='off'){if(!shotSkipped)warnings.push(`${m.id}: ${t('warn.learningNotCaptured',kind||'?',shot?t('warn.learningNotDrawn'):t('warn.learningNotFound'))}`);
        // 截不到图时 放占位图: a picture with the animation's name (as in the Markdown, 「ChatGPT 原生演示：…」).
        if(cfg().learningMiss==='placeholder'){const name=m.md.split(`](learning:${index})`)[0].match(/!\[([^\]]*)$/)?.[1]||'';
          const path=`assets/learning-${safeName(m.id)}-${++n}.svg`;
          const svg=placeholderSvg(name);
          assets.push({path,blob:new Blob([svg],{type:'image/svg+xml'}),messageId:m.id,kind:'learning-placeholder'});paths.set(index,path);}}}
    // A picture not taken (and no placeholder) leaves no line: the breaks around it close up, and only those.
    m.md=m.md.replace(learningLink,(x,index)=>paths.has(index)?x.replace(`learning:${index}`,paths.get(index)):'\u0001');
    if(m.md.includes('\u0001'))m.md=m.md.replace(/\n*(?:\u0001\n*)+/g,'\n\n').replace(/^\n+|\n+$/g,'');}
  // The placeholder for an animation not copied: only its name, in the middle (its description and
  // link follow it as text; why there is no picture is said at the end of the file).
  // SVG text does not wrap: a long name is broken here, by an estimate of its width (a CJK character a
  // full em, others a little over half), at spaces where the language has them.
  function placeholderSvg(name){const x=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
    const font="system-ui,-apple-system,'Segoe UI','PingFang SC','Microsoft YaHei','Noto Sans',sans-serif",W=720,inner=W-64;
    const em=ch=>/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/.test(ch)?1:.52;
    const wrap=(text,size)=>{const lines=[];let line='',width=0;
      for(const part of String(text).match(/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]|\S+\s*|\s+/g)||[]){
        const w=[...part].reduce((a,ch)=>a+em(ch),0)*size;
        if(width+w>inner&&line.trim()){lines.push(line.trimEnd());line='';width=0;if(!part.trim())continue;}
        line+=part;width+=w;}
      if(line.trim())lines.push(line.trimEnd());return lines;};
    // On sparse graph paper, the name in the middle.
    const size=20,step=Math.round(size*1.4),lines=wrap(name,size),H=Math.max(260,lines.length*step+80),top=Math.round((H-lines.length*step)/2+size*.85);
    const body=lines.map((l,i)=>`<text x="${W/2}" y="${top+i*step}" text-anchor="middle" font-size="${size}" font-weight="600" fill="#4A4E48">${x(l)}</text>`).join('');
    let grid='';for(let gx=8;gx<=W;gx+=32)grid+=`<path d="M${gx} 0V${H}"/>`;for(let gy=2;gy<=H;gy+=32)grid+=`<path d="M0 ${gy}H${W}"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><clipPath id="paper"><rect width="${W}" height="${H}" rx="14"/></clipPath></defs>`
      +`<g clip-path="url(#paper)"><rect width="${W}" height="${H}" fill="#FAFAF7"/><g stroke="#E8E8E2" stroke-width="1">${grid}</g></g>`
      +`<rect x="1" y="1" width="${W-2}" height="${H-2}" rx="14" fill="none" stroke="#E2E2DD" stroke-width="1.5"/><g font-family="${x(font)}">${body}</g></svg>`;}
  const SHOT_PROPS=['display','position','top','right','bottom','left','width','height','min-width','min-height','max-width','max-height','margin-top','margin-right','margin-bottom','margin-left','padding-top','padding-right','padding-bottom','padding-left','box-sizing','border-top','border-right','border-bottom','border-left','border-radius','background-color','background-image','color','font-family','font-size','font-weight','font-style','line-height','letter-spacing','text-align','text-transform','white-space','opacity','transform','transform-origin','visibility','overflow','z-index','flex-direction','flex-wrap','flex-grow','flex-shrink','flex-basis','align-items','justify-content','align-self','gap','row-gap','column-gap','grid-template-columns','grid-template-rows','vertical-align','fill','stroke','stroke-width','stroke-dasharray','stroke-linecap','stroke-linejoin','fill-opacity','stroke-opacity','stop-color','stop-opacity','text-anchor','dominant-baseline','box-shadow'];
  async function learningShot(block){
    const r=block.getBoundingClientRect();if(!(r.width>0&&r.height>0))return null;
    const clone=block.cloneNode(true),from=[block,...block.querySelectorAll('*')],to=[clone,...clone.querySelectorAll('*')];
    const styleOf=cs=>{let style='';for(const p of SHOT_PROPS){const v=cs.getPropertyValue(p);if(v!=='')style+=`${p}:${v};`;}
      // A picture does not scroll. The page's math fonts are not in it, so a formula can come out a little
      // larger than its box, and a box that scrolls would then show a scroll bar over the formula.
      return /auto|scroll/.test(cs.overflow)?`${style}overflow:visible;`:style;};
    for(let i=0;i<from.length;i++){const el=from[i];let style=styleOf(getComputedStyle(el));
      // Buttons, links and pictures from the web are not drawn (a foreignObject picture cannot load them).
      // Everything inside a button too: each copy gets its own computed visibility, which would show a button's icon again.
      const hidden=/^(IMG|VIDEO|IFRAME|SCRIPT)$/.test(el.tagName)||el.closest('button');
      // A canvas (a spring, a ball) goes in as a picture of what it shows now.
      if(el.tagName==='CANVAS'&&!hidden){let src='';try{src=el.toDataURL();}catch{}
        if(src){const pic=document.createElement('img');pic.setAttribute('src',src);pic.setAttribute('style',style);to[i].replaceWith(pic);continue;}}
      if(hidden||el.tagName==='CANVAS')style+='visibility:hidden;';
      to[i].setAttribute('style',style);to[i].removeAttribute('class');
      // ::before and ::after become real elements in the copy: a panel's grey tint is one of them.
      if(el instanceof HTMLElement&&!hidden&&!/^(INPUT|TEXTAREA|SELECT|CANVAS)$/.test(el.tagName))for(const [pseudo,where] of [['::before','afterbegin'],['::after','beforeend']]){
        const cs=getComputedStyle(el,pseudo);if(cs.content==='none'||cs.content==='normal')continue;
        const part=document.createElement('span');part.setAttribute('style',styleOf(cs));
        const text=cs.content.match(/^"(.*)"$/)?.[1];if(text)part.textContent=text;to[i].insertAdjacentElement(where,part);}}
    clone.style.margin='0';
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${r.width}" height="${r.height}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml">${new XMLSerializer().serializeToString(clone)}</div></foreignObject></svg>`;
    const img=new Image();img.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;await img.decode();
    const S=2,out=new OffscreenCanvas(Math.round(r.width*S),Math.round(r.height*S)),g=out.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,out.width,out.height);g.drawImage(img,0,0,out.width,out.height);
    return out.convertToBlob({type:'image/png'});}
  // The link under each exported ChatGPT animation (setting learningLink):
  // - share: its own shared link (chatgpt.com/s/w_…, what its Share → Copy link gives). The page holds
  //   only the animation, which plays there and can be asked about, none of the chat. Until the reader
  //   ticks "don't ask again" a card above the buttons asks first; the pictures are copied meanwhile,
  //   and the links are made only after 生成链接.
  // - locate: the conversation, with the animation's place after # (never sent to ChatGPT); this
  //   exporter, on the owner's own ChatGPT, scrolls to it (locateAnimation). Nobody else can open the
  //   conversation. Also what 这次不生成 and a failed shared link give.
  // - none: the picture and the words only. A shared page (not the reader's to share from) has none.
  const learningOpen=/ · \[([^\]\n]*)\]\(chatgpt:learning:(\d+):(\w*)\)/g;
  // nth: which of the animations of that kind in the message (from 0), written only after the first.
  const locateLink=(id,kind,nth=0)=>`${state.url}#cx-anim=${encodeURIComponent(id)}~${kind}${nth?`~${nth}`:""}`;
  function learningItems(messages){const items=[];
    for(const m of messages)for(const x of String(m.md||'').matchAll(learningOpen))if(!items.some(i=>i.messageId===m.id&&i.refIndex===+x[2]))items.push({messageId:m.id,refIndex:+x[2]});
    return items;}
  // Started before the pictures are copied and awaited after them: {how, links}.
  let sharing=null;
  // search: settles once the pictures have been searched for (the card that asks counts from then).
  async function learningLinks(messages,mode,search=Promise.resolve()){
    const v=cfg(),own=state.conversationId&&!target().share,items=learningItems(messages);let how=own?v.learningLink:'none';
    // 预览 only shows the text: it never makes a shared link (nor asks); the animations link to their place.
    const preview=mode==='preview';if(preview&&how==='share')how='locate';
    // 导出原生演示时 每次先问: the card asks whether to make shared links, whatever the link setting; 不生成
    // (or nobody answering in time) gives the link setting, or the place in the chat instead of shared links.
    const asking=!!(items.length&&own&&!preview&&v.learningAsk),instead=how==='share'?'locate':how;
    // Links to their place (chosen in the settings, or remembered from the card): said in one line,
    // with the way back to the setting.
    if(items.length&&how==='locate'&&!preview&&!asking)notice.note(t('side.share.locateNote',items.length));
    if(!items.length)return {how,links:new Map()};
    if(asking){if(await notice.ask(items.length,{search,wait:v.learningWait,instead})!==true)return {how:instead,links:new Map()};how='share';}
    else if(how!=='share')return {how,links:new Map()};
    // The chat may have changed while the card waited (another chat, a new message): then nothing is
    // made and the export stops, so no shared link is left out of a file.
    try{assertCurrent();}catch{throw Error(t('err.shareChanged'));}
    // Stopped too when the export fails for another reason (build aborts it).
    // One signal, which the export's own stop aborts too (AbortSignal.any is not in every Chrome).
    sharing=new AbortController();const signal=sharing.signal,end=()=>sharing.abort();if(controller.signal.aborted)end();else controller.signal.addEventListener('abort',end,{once:true});
    notice.progress(0,items.length);
    // Checked again before each request (after its pause): another chat opened meanwhile stops the
    // rest, as the export will stop too.
    const left=()=>state.url!==route();let links;
    try{links=await api.shareLearning({conversationId:state.conversationId,items,fetch:window.fetch.bind(window),signal,onProgress:n=>{if(left())sharing.abort();else if(!signal.aborted)notice.progress(n-1,items.length);}});}
    catch(e){if(left()){notice.close();throw Error(t('err.switched'));}throw e;}
    // The links really made, not the ones tried: none made says nothing (each falls back to its
    // place in the chat, and the file says why).
    const made=[...links.values()].filter(v=>typeof v==='string').length;
    if(made)notice.progress(items.length,items.length,true,made);else notice.close();
    return {how,links};}
  function putLearningLinks(messages,warnings,{how,links}){
    const tip=t('dil.learningVizLocateTip').replace(/"/g,'');
    for(const m of messages){const seen=Object.create(null);m.md=m.md.replace(learningOpen,(all,label,index,kind)=>{
      const nth=seen[kind]=(seen[kind]??-1)+1;
      if(how==='none')return '';
      const link=how==='share'?links.get(`${m.id}:${index}`):null;
      if(typeof link==='string')return ` · [${label}](${link})`;
      if(link)warnings.push(`${m.id}: ${t('warn.learningShareFailed',link.message||String(link))}`);
      return ` · [${t('dil.learningVizLocate')}](${locateLink(m.id,kind,nth)} "${tip}")`;});}}
  // The card above the two buttons beside the input box (or near the window's corner) that asks
  // about the shared links, then shows them being made, and says what finding an animation came to.
  // It never covers the page: the export goes on behind it.
  // Each card shown gets the next number (card()): the one finding an animation from a link changes
  // or closes only its own, never one an export put there meanwhile.
  const notice=(()=>{let host=null,root=null,answer=null,hideTimer=0,shown=0;
    const frame=f=>(globalThis.requestAnimationFrame||(g=>setTimeout(g,16)))(f);
    const css=`:host{all:initial}
.nt{position:fixed;z-index:2147483646;width:340px;max-width:calc(100vw - 16px);box-sizing:border-box;background:#fff;border:1px solid color-mix(in srgb,#7D8F80 35%,#fff);border-radius:14px;padding:12px 14px;color:#4A4A48;box-shadow:0 8px 24px rgba(74,74,72,.14);font:13px/1.5 ui-sans-serif,-apple-system,system-ui,"Segoe UI",${I18n.cjkFonts?.()||'sans-serif'},sans-serif;opacity:0;transform:translateY(10px);transition:opacity .25s ease,transform .3s cubic-bezier(.2,.8,.2,1)}
.nt.on{opacity:1;transform:none}.nt *{box-sizing:border-box}
.row{display:flex;align-items:center;gap:8px}.ttl{flex:1;font-weight:600;font-size:13.5px;line-height:1.35}
.badge{width:26px;height:26px;border-radius:50%;background:color-mix(in srgb,#7D8F80 18%,#fff);color:#7D8F80;display:grid;place-items:center;flex:none}
.ic{width:14px;height:14px}
.x{border:0;background:none;padding:2px;border-radius:6px;line-height:0;color:inherit;opacity:.6;cursor:pointer}.x:hover{opacity:1}
ul{margin:8px 0 10px;padding-left:18px;font-size:12.5px;color:#6b6b68}li{margin:3px 0}
.acts{display:flex;gap:8px;margin:0 0 10px}
.acts button{font:inherit;font-size:12.5px;font-weight:600;border-radius:999px;padding:6px 14px;cursor:pointer;border:1px solid transparent}
.yes{background:#7D8F80;color:#fff}.no{background:#fff;border-color:color-mix(in srgb,#7D8F80 40%,#fff)!important;color:#4A4A48}
button:focus-visible{outline:2px solid #7D8F80;outline-offset:2px}
.foot{display:flex;align-items:center;gap:8px;font-size:12px;color:#6b6b68}.foot label{display:flex;align-items:center;gap:6px;cursor:pointer;user-select:none}.foot input{accent-color:#7D8F80;margin:0}.sp{flex:1}
.lnk{background:none;border:0;padding:0;font:inherit;color:#7D8F80;text-decoration:underline;cursor:pointer}
.quiet{width:300px;padding:10px 12px 11px;border-radius:12px}.quiet .badge{width:22px;height:22px}.quiet .ttl{font-weight:600;font-size:13px}
.bar{height:4px;border-radius:4px;overflow:hidden;margin-top:8px;background:color-mix(in srgb,#7D8F80 18%,#fff)}.bar i{display:block;height:100%;background:#7D8F80;transition:width .35s ease}
.say .ttl{font-weight:500}
.cnt{height:3px;border-radius:3px;overflow:hidden;margin-top:10px;background:color-mix(in srgb,#7D8F80 18%,#fff)}.cnt i{display:block;height:100%;width:100%;background:#7D8F80;transition:width .1s linear}.dark .cnt{background:#444}
.nt.flash{animation:flash .5s ease-in-out infinite alternate}@keyframes flash{from{box-shadow:0 8px 24px rgba(0,0,0,.14),0 0 0 0 rgba(240,198,107,0)}to{box-shadow:0 8px 24px rgba(0,0,0,.14),0 0 0 4px #F0C66B}}
@media (prefers-reduced-motion:reduce){.nt.flash{animation:none;box-shadow:0 0 0 3px #F0C66B}}
.as{font-size:12.5px;margin-top:4px;display:flex;align-items:center;gap:6px}.dark .as{color:#d6d6d6}
.qi{width:15px;height:15px;border-radius:50%;border:1px solid #7D8F80;color:#4E5F52;font:italic 600 10px/13px Georgia,serif;text-align:center;cursor:help;flex:none}.dark .qi{color:#c9d6cb}
.qt{position:absolute;right:0;bottom:calc(100% + 8px);width:260px;box-shadow:0 6px 18px rgba(0,0,0,.18);white-space:pre-line;background:#2E302D;color:#fff;font-size:12px;line-height:1.5;border-radius:8px;padding:8px 10px;opacity:0;pointer-events:none;transition:opacity .15s}
.qi:hover+.qt,.qi:focus+.qt{opacity:1}
.nt.dark{background:#2f2f2f;color:#ececec;border-color:#4a4a4a}.dark ul,.dark .foot{color:#b4b4b4}.dark .badge{background:#3d463f;color:#c9d6cb}.dark .no{background:transparent;color:#ececec}.dark .bar{background:#444}
.skip{border:0;background:none;padding:2px 6px;border-radius:6px;font:inherit;font-size:12.5px;font-weight:600;color:#7D8F80;white-space:nowrap;cursor:pointer}.skip:hover{background:color-mix(in srgb,#7D8F80 14%,transparent)}.skip:disabled{opacity:.5;cursor:default}.dark .skip{color:#c9d6cb}`;
    const mark=()=>`<span class="badge">${icon('link')}</span>`,shut=()=>`<button class="x" data-a="x" title="${esc(t('side.share.close'))}" aria-label="${esc(t('side.share.close'))}">${icon('x')}</button>`;
    // The gear on the small cards: the setting 「ChatGPT 原生演示链接」, opened in the sidebar.
    const gear=()=>`<button class="x" data-a="set" title="${esc(t('side.share.change'))}" aria-label="${esc(t('side.share.change'))}">${icon('gear')}</button>`;
    const small=nt=>{nt.onclick=e=>{const a=e.target.closest('button')?.dataset.a;if(a==='x')close();else if(a==='set')showSetting('learningLink');};};
    function show(html,kind){clearTimeout(hideTimer);shown++;
      if(!host?.isConnected){host=document.createElement('div');host.dataset.archiveOwned='fast-text-ask';root=host.attachShadow({mode:'open'});root.innerHTML=`<style>${css}</style><div class="nt" role="status" aria-live="polite" lang="${I18n.tag}"></div>`;document.documentElement.append(host);}
      const nt=root.querySelector('.nt');nt.className=`nt ${kind}${nt.classList.contains('on')?' on':''}`;nt.innerHTML=html;place();
      frame(()=>nt.classList.add('on'));return nt;}
    // Above the buttons once they are placed (placeDock calls this too), else near the corner; above
    // the exporter's own message (「已导出 …」) while that shows there (toast calls this too).
    // The card offering to skip the search (skip below) goes above this one.
    function place(){const nt=host?.isConnected&&root.querySelector('.nt'),sk=skipHost?.isConnected&&skipHost.shadowRoot.querySelector('.nt');if(!nt&&!sk)return;
      const dock=D('dock').getBoundingClientRect(),h=document.documentElement,beside=!dockHost.hidden&&dock.width>0;
      const msg=D('toast'),over=msg.classList.contains('show')?msg.getBoundingClientRect():null,top=over&&over.height?over.top:dock.top;
      const dark=h.classList.contains('dark')||!h.classList.contains('light')&&!!globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches;
      let bottom=beside?Math.max(8,innerHeight-top+10):24;
      for(const el of [nt,sk]){if(!el)continue;el.style.right=`${beside?Math.max(8,innerWidth-dock.right):20}px`;el.style.bottom=`${bottom}px`;el.classList.toggle('dark',dark);if(el===nt)bottom+=el.offsetHeight+8;}}
    // 找图: its own small card above the one that asks (or alone): done/total pictures taken, with a bar,
    // and 「跳过」 once canSkip (then it stays), which calls onSkip once. done null: it goes. It takes the
    // place of the status line above the buttons, which said the same: that line is put away when the
    // card comes (shootLearning keeps it away with quietStatus).
    let skipHost=null;
    function skip(done,total,onSkip,canSkip){
      if(done==null){if(!skipHost)return;const gone=skipHost;skipHost=null;gone.shadowRoot.querySelector('.nt')?.classList.remove('on');setTimeout(()=>gone.remove(),320);return;}
      if(!skipHost?.isConnected){D('toast').classList.remove('show');skipHost=document.createElement('div');skipHost.dataset.archiveOwned='fast-text-skip';const r=skipHost.attachShadow({mode:'open'});
        r.innerHTML=`<style>${css}</style><div class="nt quiet" role="status" aria-live="polite" lang="${I18n.tag}"><div class="row"><span class="badge">${icon('camera')}</span><span class="ttl"></span><button class="skip" data-a="skip" hidden title="${esc(t('side.skip.tip',t('set.learningMiss')))}">${esc(t('side.skip.button'))}</button></div><div class="bar"><i style="width:0"></i></div></div>`;
        document.documentElement.append(skipHost);const nt=r.querySelector('.nt');
        nt.onclick=e=>{const b=e.target.closest('[data-a="skip"]');if(!b||b.disabled)return;b.disabled=true;onSkip();};frame(()=>nt.classList.add('on'));}
      const nt=skipHost.shadowRoot.querySelector('.nt'),button=nt.querySelector('[data-a="skip"]');nt.querySelector('.ttl').textContent=t('side.skip.title',done,total);
      if(canSkip&&button.hidden)button.hidden=false;
      frame(()=>{nt.querySelector('.bar i').style.width=`${Math.round(done/total*100)}%`;});place();}
    // The search over, the same card while the chat goes back to the reader's place: text instead of
    // the count, the bar as it was, no 跳过.
    // The search over: 跳过 goes from the card at once (the count stays until back says more).
    function noSkip(){const b=skipHost?.shadowRoot.querySelector('[data-a="skip"]');if(b){b.hidden=true;b.disabled=true;}}
    function back(text){if(!skipHost)return;const nt=skipHost.shadowRoot.querySelector('.nt');nt.querySelector('.ttl').textContent=text;nt.querySelector('[data-a="skip"]').hidden=true;place();}
    function close(){clearTimeout(hideTimer);const f=answer;answer=null;f?.(false);if(!host)return;const gone=host;host=null;gone.shadowRoot.querySelector('.nt')?.classList.remove('on');setTimeout(()=>gone.remove(),320);}
    // Goes once read: it stays while the pointer is on it.
    const later=(nt,ms)=>{hideTimer=setTimeout(function again(){if(nt.matches(':hover'))hideTimer=setTimeout(again,800);else close();},ms);};
    // Gives true (生成链接), false (不生成, closed) or 'timeout'. wait (没人回答时): the seconds it waits,
    // or 'never'; counted once search settles (the pictures found), not while the pointer is on it. The
    // bar under it shortens; in the last 3 seconds the card flashes. Then it says what the export goes
    // with (instead: 'locate' or 'none'), the place link explained under ⓘ, and goes.
    function ask(n,{search=Promise.resolve(),wait='never',instead='locate'}={}){return new Promise((resolve,reject)=>{
      const signal=controller.signal,stop=why=>{clearInterval(watch);clearInterval(clock);answer=null;close();reject(why);};
      const onAbort=()=>stop(signal.reason);signal.addEventListener('abort',onAbort,{once:true});
      // Another chat opened while it waits: the card goes and the export stops, nothing is made.
      const watch=setInterval(()=>{if(state&&state.url!==route())stop(Error(t('err.shareChanged')));},700);
      let clock=0;
      answer=yes=>{clearInterval(watch);clearInterval(clock);signal.removeEventListener('abort',onAbort);resolve(yes);};
      const timed=wait!=='never',total=(+wait||8)*1000;
      const nt=show(`<div class="row">${mark()}<span class="ttl">${esc(t('side.share.title',n))}</span>${shut()}</div><ul>${['side.share.what','side.share.public'].map(k=>`<li>${esc(t(k))}</li>`).join('')}</ul><div class="acts"><button class="yes" data-a="yes">${esc(t('side.share.yes'))}</button><button class="no" data-a="no">${esc(t('side.share.no'))}</button></div><div class="foot"><label><input type="checkbox" data-a="mute">${esc(t('side.share.mute'))}</label><span class="sp"></span><button class="lnk" data-a="settings">${esc(t('side.share.settings'))}</button></div>${timed?'<div class="cnt"><i></i></div>':''}`,'asking');
      nt.onclick=e=>{const a=e.target.closest('button')?.dataset.a;if(!a)return;
        if(a==='settings')return showSetting('learningAsk');
        const yes=a==='yes',f=answer;answer=null;
        // 记住选择, ticked: the same as 导出原生演示时 不问, with this answer kept as the link (生成链接: shared
        // links; 不生成: the link setting, or the place in the chat instead of shared links).
        if(nt.querySelector('[data-a="mute"]').checked&&a!=='x')settings.set({learningAsk:false,learningLink:yes?'share':instead});
        if(!yes)close();f?.(yes);};
      nt.onkeydown=e=>{if(e.key!=='Escape')return;e.stopPropagation();const f=answer;answer=null;close();f?.(false);};
      if(!timed)return;
      let left=total,last=0,over=false;
      search.then(()=>{if(!answer)return;last=performance.now();
        clock=setInterval(()=>{const now=performance.now();if(!nt.matches(':hover')&&!over)left-=now-last;last=now;
          const bar=nt.querySelector('.cnt i');if(bar)bar.style.width=`${Math.max(0,left/total*100)}%`;
          nt.classList.toggle('flash',left<=3000&&left>0&&!nt.matches(':hover'));
          if(left>0||over)return;over=true;clearInterval(clock);const f=answer;answer=null;
          // Nobody answered: it says so, and what the export goes with; it goes once read.
          nt.classList.remove('flash','asking');nt.classList.add('quiet','say');
          const as=instead==='none'?t('side.share.timeoutNone'):t('side.share.timeoutLocate');
          nt.innerHTML=`<div class="row">${mark()}<span class="ttl">${esc(t('side.share.timeout'))}</span>${shut()}</div><div class="as">${esc(as)}${instead==='none'?'':`<span class="qi" tabindex="0" role="img" aria-label="${esc(t('side.share.locateInfo'))}">i</span><span class="qt" role="tooltip">${esc(t('side.share.locateInfo'))}</span>`}</div>`;
          nt.onclick=e=>{if(e.target.closest('[data-a="x"]'))close();};nt.onkeydown=null;later(nt,4000);f?.('timeout');},100);},()=>{});});}
    function progress(done,total,finished,made=total){
      let nt=root?.querySelector('.nt.quiet:not(.say)');
      const title=finished?t('status.learningShareDone',made):t('status.learningShare',done,total);
      if(nt&&host?.isConnected){nt.querySelector('.ttl').textContent=title;}
      else{nt=show(`<div class="row">${mark()}<span class="ttl">${esc(title)}</span>${gear()}${shut()}</div><div class="bar"><i style="width:0"></i></div>`,'quiet');small(nt);}
      frame(()=>{const bar=nt.querySelector('.bar i');if(bar)bar.style.width=`${Math.round(done/total*100)}%`;});
      if(finished)later(nt,2000);}
    // One line about finding an animation; busy: it stays until the next one.
    function say(text,busy){const nt=show(`<div class="row">${mark()}<span class="ttl">${esc(text)}</span>${shut()}</div>`,'quiet say');nt.onclick=e=>{if(e.target.closest('[data-a="x"]'))close();};if(!busy)later(nt,6000);}
    // One line about the links made, with the gear; goes after a few seconds.
    function note(text){const nt=show(`<div class="row">${mark()}<span class="ttl">${esc(text)}</span>${gear()}${shut()}</div>`,'quiet say');small(nt);later(nt,4000);}
    return {ask,progress,say,note,close,place,skip,noSkip,back,skipping:()=>!!skipHost,asking:()=>!!answer,card:()=>host?shown:0};})();
  async function mapShots(canvases){
    const copy=c=>{try{const out=new OffscreenCanvas(c.width,c.height),g=out.getContext('2d');g.drawImage(c,0,0);
      // A map that has not been drawn reads back as transparent.
      const d=g.getImageData(0,0,c.width,c.height).data;let seen=0;for(let i=3;i<d.length&&seen<50;i+=4*101)if(d[i])seen++;return seen>=50?out:null;}catch{return null;}};
    window.dispatchEvent(new Event('resize'));
    // A background tab may never run the frame; then whatever is on the canvases is used.
    const copies=await new Promise(done=>{let finished=false;const finish=()=>{if(!finished){finished=true;done(canvases.map(copy));}};requestAnimationFrame(finish);setTimeout(finish,1500);});
    return Promise.all(copies.map(async(out,i)=>{if(!out)return null;drawPins(out,canvases[i]);return out.convertToBlob({type:'image/jpeg',quality:.9});}));}
  function drawPins(out,canvas){
    const host=canvas.closest('.mapboxgl-map'),g=out.getContext('2d'),S=out.width/(canvas.getBoundingClientRect().width||out.width);
    const pill=(x,y,w,h)=>{g.beginPath();g.roundRect?g.roundRect(x,y,w,h,h/2):g.rect(x,y,w,h);};
    g.textAlign='center';g.textBaseline='middle';
    for(const marker of host?.querySelectorAll('.mapboxgl-marker')||[]){
      const at=/translate\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px\)/.exec(marker.style.transform||'');if(!at)continue;
      const lines=String(marker.innerText??marker.textContent).split('\n').map(s=>s.trim()).filter(Boolean),rating=/^\d+(\.\d+)?$/.test(lines[0]||'')?lines.shift():'';
      const x=Number(at[1])*S,y=Number(at[2])*S,label=rating?`★${rating}`:'●',name=(lines[0]||'').length>22?lines[0].slice(0,21)+'…':lines[0]||'';
      g.font=`600 ${12*S}px system-ui,sans-serif`;const w=g.measureText(label).width+16*S,h=22*S,cy=y-h/2-4*S;
      g.fillStyle='rgba(0,0,0,.2)';pill(x-w/2,cy-h/2+2*S,w,h);g.fill();g.fillStyle='#fff';pill(x-w/2,cy-h/2,w,h);g.fill();g.fillStyle='#0d0d0d';g.fillText(label,x,cy);
      if(name){g.font=`500 ${11*S}px system-ui,sans-serif`;g.lineWidth=3*S;g.strokeStyle='rgba(255,255,255,.95)';g.strokeText(name,x,cy+h/2+10*S);g.fillStyle='#333';g.fillText(name,x,cy+h/2+10*S);}}
    const credit='© Mapbox © OpenStreetMap';g.font=`${10*S}px system-ui,sans-serif`;const cw=g.measureText(credit).width+10*S;
    g.fillStyle='rgba(255,255,255,.85)';g.fillRect(out.width-cw,out.height-16*S,cw,16*S);g.fillStyle='#555';g.textAlign='right';g.fillText(credit,out.width-5*S,out.height-8*S);}
  // Downloads a message's UI images once (kept for the ZIP) and returns small copies to draw into cards.
  async function pictures(m){
    const urls=uiImageUrls(m),charts=cardSandboxPaths(m).filter(p=>/\.(?:png|jpe?g|gif|webp)$/i.test(p)),drawn={};m.smallImages=new Map();
    // Charts the code interpreter wrote and a card shows (src "sandbox:/mnt/data/a.png") are drawn
    // in too; the ZIP saves these same downloads as code files.
    const [ui,files]=await Promise.all([urls.length?api.downloadUrls({urls,fetch:window.fetch.bind(window),fetchImage,signal:controller.signal,prefix:`assets/ui-${safeName(m.id)}-`}):[],
      charts.length&&state?.conversationId?api.downloadSandboxFiles({items:charts.map(path=>({messageId:m.id,path})),conversationId:state.conversationId,fetch:window.fetch.bind(window),signal:controller.signal}):[]]);
    if(urls.length)m.uiImages=ui;m.cardFiles=files.filter(f=>f.blob);
    // The small copies are kept too: table thumbnails are cut from them instead of decoding the originals again.
    await Promise.all([...ui.filter(i=>i.blob).map(i=>[i.url,i.blob,400]),...m.cardFiles.map(f=>['sandbox:'+f.path,f.blob,900])].map(async([url,blob,max])=>{try{const small=await thumbnail(blob,max);m.smallImages.set(url,small);drawn[url]=await dataUrl(small);}catch{}}));
    // Search images drawn in the card leave the card's text; charts stay there at full size.
    m.drawnImages=new Set(Object.keys(drawn).filter(u=>!u.startsWith('sandbox:')));return drawn;}
  async function thumbnail(blob,max=400){
    const bitmap=await createImageBitmap(blob),k=Math.min(1,max/Math.max(bitmap.width,bitmap.height));
    const canvas=new OffscreenCanvas(Math.max(1,Math.round(bitmap.width*k)),Math.max(1,Math.round(bitmap.height*k)));
    canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close?.();
    return canvas.convertToBlob({type:'image/jpeg',quality:.85});}
  const dataUrl=async blob=>{let bytes=null;if(blob instanceof ArrayBuffer)bytes=new Uint8Array(blob);else if(ArrayBuffer.isView(blob))bytes=new Uint8Array(blob.buffer,blob.byteOffset,blob.byteLength);else if(blob&&typeof blob.arrayBuffer==='function')bytes=new Uint8Array(await blob.arrayBuffer());const encode=window.btoa||globalThis.btoa;if(bytes&&typeof encode==='function'){let binary='';for(let offset=0;offset<bytes.length;offset+=0x8000)binary+=String.fromCharCode(...bytes.subarray(offset,offset+0x8000));return 'data:'+(blob?.type||'application/octet-stream')+';base64,'+encode.call(window,binary);}return new Promise((ok,fail)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=()=>fail(reader.error);try{reader.readAsDataURL(blob);}catch(error){fail(error);}});};
  // A row of search images ("|200" thumbnails, which only Obsidian sizes) becomes one strip image
  // that every Markdown viewer shows small; the originals stay listed in a folded note.
  async function stripGalleries(m,images,assets){let n=0;const lines=m.md.split('\n'),gallery=/!\[([^\]]*)\|200\]\((assets\/[^)\s]+)\)/g;
    for(let i=0;i<lines.length;i++){const found=[...lines[i].matchAll(gallery)];
      if(found.length<2||lines[i].replace(gallery,'').trim())continue;
      let sheet=null;try{sheet=await stripImage(found.map(f=>images.find(x=>x.path===f[2])?.blob).filter(Boolean));}catch{}
      if(!sheet)continue;
      const path=`assets/strip-${safeName(m.id)}-${++n}.jpg`;assets.push({path,blob:sheet,messageId:m.id,kind:'image-strip'});
      lines[i]=`![${t('md.searchImages',found.length)}](${path})\n\n> [!note]- ${t('md.originals',found.length)}\n${found.map(f=>`> - [${f[1].trim()||t('md.image')}](${f[2]})`).join('\n')}`;}
    m.md=lines.join('\n');}
  async function stripImage(blobs,{height=200,width=1000,gap=10}={}){
    const bitmaps=(await Promise.all(blobs.map(b=>createImageBitmap(b).catch(()=>null)))).filter(Boolean);if(bitmaps.length<2)return null;
    const rows=[[]];let x=0;
    for(const bitmap of bitmaps){const w=Math.min(width,Math.round(bitmap.width*height/bitmap.height));if(rows.at(-1).length&&x+w>width){rows.push([]);x=0;}rows.at(-1).push({bitmap,w});x+=w+gap;}
    const W=Math.max(...rows.map(r=>r.reduce((s,t)=>s+t.w,0)+gap*(r.length-1))),H=rows.length*height+gap*(rows.length-1);
    const canvas=new OffscreenCanvas(W,H),g=canvas.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);
    rows.forEach((r,y)=>{let left=0;for(const t of r){g.drawImage(t.bitmap,left,y*(height+gap),t.w,height);left+=t.w+gap;}});
    bitmaps.forEach(b=>b.close?.());return canvas.convertToBlob({type:'image/jpeg',quality:.85});}
  // A picture-list card (each image alone beside its text) becomes a Markdown table: a small
  // thumbnail linking to the original, then the text, which stays editable. The thumbnails are
  // real 240×180 files, so every Markdown viewer shows them the same size. If any picture is
  // missing or cannot be shrunk, it throws the reason and the card falls back to the PNG below.
  // Nothing is added to the archive until the whole table is ready.
  // With the panel's HTML option on, the same pictures and text are laid out side by side in HTML
  // instead (closer to ChatGPT, but only viewers that show HTML, such as Obsidian, display it).
  async function pictureTable(m,s,n,assets,html){
    if(fault('image'))throw Error(t('fault.image'));
    const originals=s.list.map(i=>(m.uiImages||[]).find(x=>x.url===i.src&&x.blob)),missing=originals.filter(o=>!o).length;
    if(missing)throw Error(t('card.imagesMissing',missing));
    const thumbs=await Promise.all(originals.map(o=>coverThumb(m.smallImages?.get(o.url)||o.blob))).catch(e=>{throw Error(t('card.thumbFailed',e?.message||e));});
    // A lone \r is a line break to Markdown parsers too, and would end the table row.
    const cell=t=>t.replace(/\|/g,'\\|').replace(/\\?\$/g,'\\$').split(/\r\n?|\n/).filter(l=>l.trim()).join('<br>'),files=[];
    const rows=s.list.map((item,k)=>{const path=`assets/card-${safeName(m.id)}-${n}-pic${k+1}.jpg`,alt=item.alt.replace(/[[\]|\r\n]/g,' ').trim();files.push({path,blob:thumbs[k],messageId:m.id,width:240,height:180,kind:'card-thumb'});
      return `| [![${alt}](${path})](${originals[k].path}) | ${cell(item.md)} |`;});
    if(fault('table'))throw Error(t('fault.table'));
    const table=['| | |','| --- | --- |',...rows].join('\n'),{header,footer}=s.list;
    if(!html){assets.push(...files);return {md:table,layout:'table'};}
    // The HTML is used only if it passes the checks; otherwise the same pictures go in the table.
    let block,problem;
    try{block=pictureHtml(m,s,files,originals);problem=fault('html')?t('fault.html'):dilRender.validateCardHtml(block,s.list.map(i=>i.md),DOMParser,{header:header?.md,footer:footer?.md});}catch(e){problem=e?.message||String(e);}
    // The table has no place for the text above or below the pictures: rather than drop it, the card stays a PNG.
    if(problem&&(header||footer))throw Error(t('card.htmlToPng',problem));
    assets.push(...files);
    return problem?{md:table,layout:'table',fallback:t('card.htmlToTable',problem)}:{md:block,layout:'html'};}
  // The HTML layout: one line per picture inside one <div>, with no blank or indented line, since
  // a Markdown viewer ends an HTML block at a blank line and shows an indented one as code.
  // The text beside each picture comes from the card tree (pictureList), not from its Markdown;
  // text above or below the pictures (a heading, a caption) gets a <div> of its own before or after them.
  const htmlAttr=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]).replace(/\$/g,'&#36;');
  function pictureHtml(m,s,files,originals){
    const rows=s.list.map((item,k)=>{if(item.html==null)throw Error(item.htmlError||t('card.noHtmlText'));
      return `<div style="display:flex;gap:14px;align-items:flex-start;margin:10px 0"><a href="${htmlAttr(originals[k].path)}"><img src="${htmlAttr(files[k].path)}" alt="${htmlAttr(item.alt.replace(/[[\]|\r\n]/g,' ').trim())}" width="160" height="120" style="border-radius:8px;flex:none"/></a><div>${item.html}</div></div>`;});
    const part=(p,where,style)=>{if(!p)return [];if(p.html==null)throw Error(t(`card.${where}NoHtml`,p.htmlError||t('card.noHtml')));return [`<div style="${style}">${p.html}</div>`];};
    return `<div>\n${[...part(s.list.header,'above','margin:0 0 6px'),...rows,...part(s.list.footer,'below','margin:6px 0 0;color:#666;font-size:.9em')].join('\n')}\n</div>`;}
  async function coverThumb(blob,width=240,height=180){
    if(fault('thumb'))throw Error(t('fault.thumb'));
    const bitmap=await createImageBitmap(blob),k=Math.max(width/bitmap.width,height/bitmap.height),w=bitmap.width*k,h=bitmap.height*k;
    const canvas=new OffscreenCanvas(width,height);canvas.getContext('2d').drawImage(bitmap,(width-w)/2,(height-h)/2,w,h);bitmap.close?.();
    return canvas.convertToBlob({type:'image/jpeg',quality:.85});}
  // Fault switch for the tests: chatExportFault='list'|'image'|'thumb'|'table'|'html'|'png' on this
  // script's own global. The page cannot reach it; on a real page set it from the extension's console context.
  const fault=stage=>globalThis.chatExportFault===stage;
  // loose: the wider recognition (image in its own box, list in a col) used only with the HTML option.
  const pictureListOf=(tree,loose=false)=>{try{if(fault('list'))throw Error('fault');return dilRender.pictureList?.(tree,{loose})||null;}catch{return null;}};
  // Each card becomes an image, with its text folded underneath (searchable, not duplicated on screen).
  // Pictures already drawn in the card are left out of the folded text.
  // Every card's outcome (table, png or text, and why a table fell back) goes into manifest.json.
  // Cards without a picture are reported once per message: how many, and the first reason.
  async function cardMarkdown(m,assets,warnings,cards,pdf,options={}){let n=0;const parts=[],failed=[];for(const s of m.segments)parts.push(await (async()=>{
    let fallback;
    const html=htmlCards()&&!pdf,list=s.kind==='card'?(s.list||(html?s.looseList:null)):null;
    if(list){try{const out=await pictureTable(m,{...s,list},n+1,assets,html);cards.push({messageId:m.id,card:++n,layout:out.layout,pictures:list.length,...(out.fallback?{fallback:out.fallback}:{})});return out.md;}catch(e){fallback=e?.message||String(e);}}
    if(s.kind!=='card'||!s.png||fault('png')){if(s.kind==='card'){cards.push({messageId:m.id,card:null,layout:'text',fallback});if(s.error)failed.push(s.error);}return s.md;}
    cards.push({messageId:m.id,card:n+1,layout:'png',fallback});
    const path=`assets/card-${safeName(m.id)}-${++n}.png`;
    assets.push({path,blob:new Blob([s.png],{type:'image/png'}),messageId:m.id,width:s.width,height:s.height,kind:'card-image'});
    const words=squeeze(s.md.replace(/!\[[^\]]*\]\(([^)\s]+)\) ?/g,(x,u)=>m.drawnImages?.has(u)?'':x)).trim();
    const text=words?`\n\n> [!note]- ${t('md.cardText')}\n${words.split('\n').map(l=>l?`> ${l}`:'>').join('\n')}`:'';
    return `![${t('md.card')}](${path})${text}`;
  })());
  if(failed.length)warnings.push(`${m.id}: ${failed.length>1?t('warn.cardImagesFailed',failed.length,failed[0]):t('warn.cardImageFailed',failed[0])}`);
  return options.asParts?parts:parts.filter(Boolean).join('\n\n');}
  const blocksOf=m=>dilRender&&m.dil?dilRender.appBlocks(m.dil,m.contentReferences):[];
  // Text the cards show only in another state, folded under the answer (card images show the default state).
  function withVariants(m,md){if(!m.variants?.length)return md;const titles=new Map(blocksOf(m).map(b=>[b.invocationId,b.title]));
    const body=m.variants.map(v=>`**${v.label}**\n\n${v.md.replace(I18n.pattern('dil.appToken','g'),(x,id)=>t('md.appNamed',titles.get(id)||id))}`).join('\n\n');
    return `${md}\n\n> [!note]- ${t('md.variants')}\n${body.split('\n').map(l=>l?`> ${l}`:'>').join('\n')}`;}
  const widgetToken=/\u0000APPBLOCK:([^\u0000]*)\u0000/g,sandboxLink=/\]\((sandbox:\/[^)\s]+)\)/g;
  // A card can name files only in its data ({url:"sandbox:/mnt/data/…"}), with no link in the text.
  // In the source the same path also sits in Markdown links, "(sandbox:/mnt/data/a.csv)": an
  // unmatched ")" ends the path, while "report (1).csv" keeps its own parentheses.
  // A path built in the card's code ("图表%20${i}.png") names no file of its own.
  const cardSandboxPaths=m=>m.dil?[...new Set([...`${m.dilSource||''}\n${JSON.stringify(m.dil.constants||{})}`.matchAll(/sandbox:(\/mnt\/data\/(?:[^"'`\n\\()\]<>]|\([^()"'`\n\\]*\))+)/g)].map(x=>x[1].trim()))].filter(p=>!p.includes('${')):[];
  // Card paths keep the card's URL encoding ("all%20files.zip"); links in the text are decoded.
  const decodedPath=p=>{try{return decodeURIComponent(p);}catch{return p;}};
  // The panel is injected from the files on disk at every click, but the background worker and
  // permissions only change when the extension is reloaded; a version mismatch means it was not.
  function staleNotice(){let loaded=null;try{loaded=chrome.runtime.getManifest?.().version;}catch{}return loaded&&loaded!==version?`\n⚠ ${t('status.stale',loaded,version)}`:'';}
  // Search images (images.openai.com) are fetched by the background worker, which may cross origins.
  async function fetchImage(url){const r=await send({type:'archive:image',url});const bytes=Uint8Array.from(atob(r.data),c=>c.charCodeAt(0));return new Blob([bytes],{type:r.type});}
  async function send(message){const response=await chrome.runtime.sendMessage(message);if(response?.error)throw Error(response.error);return response;}
  // Recorded in the manifest so an export shows whether the tab went to the background.
  let hiddenDuringExport=false;document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')hiddenDuringExport=true;});
  async function build(zip,mode,options={}){const html=mode==='html',pdf=mode==='pdf';assertCurrent();const selected=ids();if(!selected.length)throw Error(t('err.selectOne'));
    // Card pictures that failed while the tab was in the background are drawn again first.
    if(zip&&!html){const n=state.messages.filter(m=>selected.includes(m.id)&&m.dil?.code&&failedCards(m)).length;if(n&&document.visibilityState==='visible'){$('status').textContent=t('status.rendering',n);await redrawCards(selected);assertCurrent();}}
    hiddenDuringExport=document.visibilityState==='hidden';const started=performance.now(),messages=[],assets=[],warnings=[],cards=[];
    for(const original of state.messages){if(!selected.includes(original.id))continue;
      // The PDF uses the cards as the ZIP does (picture lists as their stable table, never as HTML) and shows prose HTML as text, as the page does.
      // A message with cards goes through its cards even when they have no text at all (a drawing of
      // shapes): its picture, or its working card in the HTML. If nothing at all is left to show (no
      // text, no picture), ChatGPT's fallback text stands in.
      const fallbackText=escapeProseHtml()||pdf?original.mdEscaped??original.md:original.md;
      const withCards=zip&&original.segments&&(original.staticMd||original.segments.some(s=>s.kind==='card'));
      const text=withCards?((html?htmlSegments(original):await cardMarkdown(original,assets,warnings,cards,pdf)).trim()||fallbackText):original.staticMd||fallbackText;
      const md=!original.staticMd&&original.rescuedMd?`${text}\n\n${original.rescuedMd}`:text;
      // Components added by ChatGPT after this version: their text is kept, and the note says which ones.
      if(original.unknownComponents?.length)warnings.push(`${original.id}: ${t('warn.unknownComponents',original.unknownComponents.join(', '))}`);
      if(original.dil?.code&&!original.staticMd&&original.renderError)warnings.push(`${original.id}: ${t(original.rescuedMd?'warn.renderRescued':'warn.renderFailed',original.renderError)}`);      messages.push({...original,md:withVariants(original,md).replace(/!\[[^\]]*\]\(assets\/(?!card-)[^)]+\)/g,''),...(options.editorDraft?{editorFallbackText:fallbackText}:{})});
    }
    // The shared links are made while the pictures are copied; the card that asks counts once they are found.
    shotGap=0;const search=new Promise(r=>{searched=r;});const linking=learningLinks(messages,options.preview?'preview':mode,search);linking.catch(()=>{});
    try{if(zip)await attachData(messages,assets,warnings,html);
    // Only the text: what the ZIP would hold is named where it was.
    else for(const m of messages)m.md=m.md.replace(mapLink,'').replace(learningLink,'').replace(/\[((?:\\.|[^\]\\])*)\]\(attachment:[\w-]+\)/g,(_,name)=>t('md.attachmentInZip',name)).replace(/\[([^\]]*)\]\(datatable:[\w-]+\)/g,(_,label)=>t('md.tableInZip',label)).replace(/!\[[^\]]*\]\(asset:[\w-]+\)/g,()=>t('md.imageInZip')).replace(/\[([^\]]*)\]\(sandbox:\/[^)\s]+\)/g,(_,name)=>t('md.codeFileInZip',name)).replace(widgetToken,(_,id)=>t('md.appInZip',blocksOf(m).find(b=>b.invocationId===id)?.title||id));
      searched();if(notice.asking())$('status').textContent=t('status.learningShareAsk');
      if(!options.editorDraft)putLearningLinks(messages,warnings,await linking);assertCurrent();}
      // Pictures missed (a tab in the background) are said in the file, by placeholders; no card here.
    catch(e){sharing?.abort();notice.close();throw e;}
    const data={...state,messages,warnings:[...new Set([...state.warnings.filter(w=>selected.some(id=>w.startsWith(`${id}:`))),...warnings])]};
    // The PDF reads its sections by the plain source line and role headings, so the Markdown settings stay out of it.
    const v=cfg(),md=api.markdown(data,selected,state.url,pdf?{}:{yaml:v.yaml,model:v.model,timestamps:v.timestamps,roles:{user:Settings.role(v,'user'),assistant:Settings.role(v,'assistant')},created:state.raw?.create_time??state.messages[0]?.createTime});state.timings.prepareMs=performance.now()-started;
    return {md,assets,warnings:data.warnings,messages:selected,cards,items:messages};
  }
  // Data-first archive: original images via the files API and Intelligent UI
  // data as stored on the message, all in parallel and without the page.
  async function attachData(messages,assets,warnings,html=false){
    const signal=controller.signal,request=window.fetch.bind(window),safe=id=>String(id).replace(/[^\w-]/g,'_');
    const fileIds=messages.flatMap(m=>(m.images||[]).map(i=>i.fileId));
    if(fileIds.length)$('status').textContent=t('status.downloadingImages',fileIds.length);
    const conversationId=state.conversationId;
    // Files the code interpreter wrote, linked as sandbox:/mnt/data/... in the answer.
    const linkedItems=conversationId?messages.flatMap(m=>[...new Set([...m.md.matchAll(sandboxLink)].map(x=>x[1]))].map(link=>({messageId:m.id,link,written:link.slice(8),path:decodedPath(link.slice(8))}))):[];
    const cardItems=conversationId?messages.filter(m=>m.dil).flatMap(m=>cardSandboxPaths(m)
      .filter(path=>!linkedItems.some(x=>x.messageId===m.id&&x.path===decodedPath(path))).map(path=>({messageId:m.id,path,name:decodedPath(path).split('/').pop(),card:true}))):[];
    const sandboxItems=[...linkedItems,...cardItems];
    const attachmentIds=messages.flatMap(m=>[...(m.attachments||[]),...(m.tables||[])].map(a=>a.fileId));
    const [files,uiData,codeFiles,attached]=await Promise.all([
      api.downloadFiles({ids:fileIds,conversationId,fetch:request,signal,onProgress:p=>$('status').textContent=t('status.downloadingProgress',p.done,p.total)}),
      Promise.all(messages.filter(m=>m.dil).map(async m=>({m,images:m.uiImages||await api.downloadUrls({urls:uiImageUrls(m),fetch:request,fetchImage,signal,prefix:`assets/ui-${safe(m.id)}-`})}))),
      api.downloadSandboxFiles({items:sandboxItems,conversationId,fetch:request,signal,cached:new Map(messages.flatMap(m=>(m.cardFiles||[]).map(f=>[`${m.id}\n${f.path}`,f.blob])))}),
      api.downloadFiles({ids:attachmentIds,conversationId,fetch:request,signal})
    ]);
    // Attachments keep the name the user gave them, beside the code files.
    const taken=new Set(codeFiles.filter(f=>f.blob).map(f=>f.localPath)),attachedById=new Map(attached.map(f=>[f.fileId,f]));
    for(const m of messages)for(const a of m.attachments||[]){const f=attachedById.get(a.fileId),link=`](attachment:${a.fileId})`;
      if(!f?.blob){warnings.push(`${m.id}: ${t('warn.attachmentFailed',a.name,f?.error||t('err.unknown'))}`);m.md=m.md.replace(/\[((?:\\.|[^\]\\])*)\]\(attachment:([\w-]+)\)/g,(x,text,id)=>id===a.fileId?t('md.notDownloaded',text):x);continue;}
      // Named like code files, so the link needs no escaping ("#2" would read as a heading link).
      // Letters and digits of every script are kept (Cyrillic, kana, Hangul as well as Chinese).
      let name=a.name.replace(/[^\p{L}\p{N}_.\-]/gu,'_')||'attachment',n=1,path=`files/${name}`;
      while(taken.has(path))path=`files/${name.replace(/(\.[^.]*)?$/,x=>`-${++n}${x}`)}`;
      if(!f.localPath){f.localPath=path;taken.add(path);assets.push({path,blob:f.blob,messageId:m.id,kind:'attachment'});}
      m.md=m.md.split(link).join(`](${f.localPath})`);}
    // A scrollable DataFrame: the whole CSV is saved, its first rows shown as a table.
    for(const m of messages)for(const table of m.tables||[]){const f=attachedById.get(table.fileId),label=t('md.dataTable',table.title),token=`[${label}](datatable:${table.fileId})`;
      if(!f?.blob){warnings.push(`${m.id}: ${t('warn.tableFailed',table.title,f?.error||t('err.unknown'))}`);m.md=m.md.split(token).join(t('md.tableNotDownloaded',label));continue;}
      let name=`${table.title.replace(/[^\p{L}\p{N}_.\-]/gu,'_').replace(/_+/g,'_').replace(/^_|_$/g,'')||'table'}.csv`,n=1,path=`files/${name}`;
      while(taken.has(path))path=`files/${name.replace(/(\.[^.]*)?$/,x=>`-${++n}${x}`)}`;
      taken.add(path);assets.push({path,blob:f.blob,messageId:m.id,kind:'data-table'});
      const preview=api.csvTable(await f.blob.text(),10);
      m.md=m.md.split(token).join(`**${label}**${t('md.tableLinks',`[${t('md.fullCsv')}](${path})${preview.rows?t('md.tableSize',I18n.number(preview.rows),preview.cols)+(preview.rows>10?t('md.tableFirstRows'):''):''}`)}${preview.md?`\n\n${preview.md}`:''}`);}
    const cardLinks=new Map();
    for(const f of codeFiles){const m=messages.find(x=>x.id===f.messageId),item=sandboxItems.find(x=>x.messageId===f.messageId&&x.path===f.path);
      if(f.blob)assets.push({path:f.localPath,blob:f.blob,messageId:f.messageId,kind:'code-file'});else warnings.push(`${f.messageId}: ${t(item.card?'warn.cardCodeFileFailed':'warn.codeFileFailed',f.path,f.error)}`);
      if(!f.blob)continue;
      if(!item.card){m.md=m.md.split(`](${item.link})`).join(`](${f.localPath})`);continue;}
      const name=(item.name||f.path.split('/').pop()||'file').replace(/[\\`*_[\]<&#$]/g,'\\$&');
      cardLinks.set(m,[...(cardLinks.get(m)||[]),`- [${name}](${f.localPath})`]);}
    for(const [m,links] of cardLinks)m.md+=`\n\n**${t('md.codeFiles')}**\n\n${links.join('\n')}`;
    const byId=new Map(files.map(f=>[f.fileId,f]));
    for(const f of files)if(f.blob)assets.push({path:f.path,blob:f.blob,messageId:messages.find(m=>(m.images||[]).some(i=>i.fileId===f.fileId))?.id,kind:'original-image'});
    for(const m of messages)m.md=m.md.replace(/!\[([^\]]*)\]\(asset:([\w-]+)\)/g,(_,alt,id)=>{const f=byId.get(id);if(f?.blob)return `![${alt}](${f.path})`;warnings.push(`${m.id}: ${t('warn.imageFailed',id,f?.error||t('err.unknown'))}`);return t('md.imageFailed',id);});
    // A plain reply can hold a ChatGPT animation too (a chat opened from its shared link starts with one).
    const learningShots=await shootLearning(messages);searched();
    for(const m of messages)if(!m.dil)await captureLearning(m,assets,warnings,learningShots);
    for(const {m,images} of uiData){
      m.uiImages=images;
      const path=`ui/msg-${safe(m.id)}.json`,localAssets={};
      for(const image of images){if(image.blob){localAssets[image.url]=image.path;assets.push({path:image.path,blob:image.blob,messageId:m.id,kind:'ui-image'});m.md=m.md.split(`](${image.url})`).join(`](${image.path})`);}else warnings.push(`${m.id}: ${t('warn.uiImageFailed',image.error)}`);}
      if(!html)await stripGalleries(m,images,assets);await captureMaps(m,assets,warnings,html);await captureLearning(m,assets,warnings,learningShots);
      const blocks=blocksOf(m).map(b=>({...b,path:`ui/appblock-${safe(m.id)}-${safe(b.id)}.html`})),linked=new Set();
      for(const b of blocks)assets.push({path:b.path,blob:new Blob([dilRender.standaloneHtml(b)],{type:'text/html'}),messageId:m.id,kind:'appblock'});
      // The preview image goes above the link; inside a folded card note each new line keeps the quote prefix.
      m.md=m.md.replace(/^([> ]*)(.*?)\u0000APPBLOCK:([^\u0000]*)\u0000/gm,(_,quote,before,id)=>{const b=blocks.find(x=>x.invocationId===id);if(!b)return `${quote}${before}${t('md.appMissing',id)}`;linked.add(b.path);
        const shot=m.appPreviews?.[id],lines=[];
        if(shot?.png){const png=b.path.replace(/^ui\//,'assets/').replace(/\.html$/,'.png');assets.push({path:png,blob:new Blob([shot.png],{type:'image/png'}),messageId:m.id,width:shot.width,height:shot.height,kind:'appblock-preview'});lines.push(`![${t('md.appPreview',b.title)}](${png})`,'');}
        else if(shot?.error)warnings.push(`${m.id}: ${t('warn.appPreviewFailed',b.title,shot.error)}`);
        lines.push(`> [!chatgpt-appblock] ${t('md.appLink',b.title,`[${b.path}](${b.path})`)}`);
        return `${quote}${before}${lines.join(`\n${quote}`)}`;});
      // AppBlocks hidden in the default state (e.g. behind a checkbox) are still listed.
      const hidden=blocks.filter(b=>!linked.has(b.path)).map(b=>`\n> - ${t('md.hiddenApp',b.title,`[${b.path}](${b.path})`)}`).join('');
      const record={messageId:m.id,format:'model_dil_v2',source:m.dilSource,staticMarkdown:m.staticMd??null,variants:m.variants||[],renderError:m.renderError??null,rescuedMarkdown:m.rescuedMd??null,unknownComponents:m.unknownComponents||[],appBlocks:blocks.map(({id,invocationId,title,path})=>({id,invocationId,title,path})),localAssets,dil:m.dil,contentReferences:m.contentReferences};
      // The raw interface data is for developers (高级 → 附带界面数据).
      if(cfg().uiFolder)assets.push({path,blob:new Blob([JSON.stringify(record,null,2)],{type:'application/json'}),messageId:m.id,kind:'ui-data'});
      // Replies that compiled to plain prose need no pointer in the note; their JSON is still saved.
      // The raw data stays in ui/ (listed in manifest.json) without a pointer in every reply.
      if(hidden)m.md+=`\n\n> [!chatgpt-appblock]- ${t('md.hiddenApps')}${hidden}\n`;
    }
  }
  // A title can end in a newline or spaces ("化工工艺教学 \n"); Windows also drops trailing dots.
  // 整段对话导出为 HTML: the archive pass above, then html-export.js lays out the page. Card
  // segments stay tokens, which the page replaces with working cards.
  const htmlSegments=m=>m.segments.map((s,i)=>s.kind==='card'?`\u0000CARD:${i}\u0000`:s.md).filter(Boolean).join('\n\n');
  async function refreshEditedUi(items,assets,strict=false){
    const dirty=items.filter(item=>item.editorUiDirty&&item.dil?.code);
    if(!dirty.length)return;
    const owned=editorSandbox?null:startSandbox(),evaluator=globalThis.ChatExportDilEvaluate||editorSandbox?.client||owned?.client,snapshotter=globalThis.ChatExportDilSnapshot||evaluator?.snapshot,appBlockPreview=globalThis.ChatExportAppBlockPreview||evaluator?.appblock;
    try{
      if(typeof snapshotter!=='function')throw Error('The isolated UI renderer is unavailable.');
      for(const item of dirty){
        const dil={...item.dil,contentReferences:item.contentReferences,images:item.cardPictures||{}};
        const result=await snapshotter.call(evaluator,dil);
        if(result?.error)throw Error(result.error);
        if(!Array.isArray(result?.segments))throw Error('The edited UI did not return renderable segments.');
        const rendered=result.segments.map(segment=>({kind:segment.kind,tree:segment.tree,md:segment.tree?cardMd(segment.tree):'',png:segment.png,width:segment.width,height:segment.height,error:segment.error,list:segment.kind==='card'?pictureListOf(segment.tree):null,looseList:segment.kind==='card'?pictureListOf(segment.tree,true):null}));
        item.segments=(item.editorBlocks||[]).filter(block=>block.kind==='card').map(block=>rendered[block.sourceSegmentIndex]).filter(Boolean);
        item.staticMd=item.segments.map(segment=>segment.md).filter(Boolean).join('\n\n');
        for(const block of dilRender.appBlocks(item.dil,item.contentReferences)){
          try{
            if(typeof appBlockPreview!=='function')continue;const shot=await appBlockPreview.call(evaluator,block);if(!shot?.png)continue;
            const path='assets/appblock-'+safeName(item.id)+'-'+safeName(block.id)+'.png';
            const asset={path,blob:new Blob([shot.png],{type:'image/png'}),messageId:item.id,width:shot.width,height:shot.height,kind:'appblock-preview'};
            const index=assets.findIndex(existing=>existing.path===path);if(index>=0)assets[index]=asset;else assets.push(asset);
          }catch(error){const path='assets/appblock-'+safeName(item.id)+'-'+safeName(block.id)+'.png',index=assets.findIndex(existing=>existing.path===path);if(index>=0)assets.splice(index,1);item.appBlockPreviewWarning=error?.message||String(error);if(strict&&(item.appBlocksEdited||item.dilEdited))throw Error('AppBlock preview failed: '+(error?.message||error));}
        }
        item.editorUiDirty=false;item.dilEdited=false;item.appBlocksEdited=false;
      }
    }catch(error){if(strict)throw error;}
    finally{owned?.client?.close();}
  }
  async function buildEdited(draft,mode,previousLearningResult=null){
    const html=mode==='html',pdf=mode==='pdf',staticCards=mode==='zip'||mode==='pdf'||mode==='obsidian';
    const compose=globalThis.ChatExportEditor?.composeHtmlItems;
    if(!compose)throw Error(t('err.editorModule'));
    const htmlItems=compose(draft),assets=[...(draft.assets||[])],warnings=[...(draft.warnings||[])],cards=[],items=[];
    await refreshEditedUi(htmlItems,assets,true);
    const baseById=new Map(htmlItems.map(item=>[item.id,item]));
    for(const item of htmlItems){
      const base=baseById.get(item.id)||item,blocks=draft.blocksByMessage?.[item.id]||[];
      const retained=base.segments||[],editorBlockById=new Map((base.editorBlocks||[]).map(block=>[block.id,block]));
      const cardParts=staticCards&&retained.length?await cardMarkdown({...item,segments:retained},assets,warnings,cards,pdf,{asParts:true}):[];
      const parts=[];let cardIndex=0;
      for(const block of blocks){
        if(block.kind==='card'){
          const segmentIndex=editorBlockById.get(block.id)?.segmentIndex??block.segmentIndex,segment=base.segments?.[segmentIndex];if(!segment)continue;
          if(html)parts.push('\u0000CARD:'+cardIndex+'\u0000');
          else if(staticCards)parts.push(cardParts[cardIndex]||segment.md||'');
          else parts.push(segment.md||'');
          cardIndex++;
        }else if(block.kind==='appblock'){
          if(block.token)parts.push(block.token);
        }else if(String(block.raw||'').trim()){
          parts.push(globalThis.ChatExportEditor?.composeBlockRaw?.(block)||block.raw);
          if(!html)for(const edit of block.imageEdits||[])if(edit.caption?.trim())parts.push('*'+edit.caption.trim().replace(/\\*/g,'\\\\*')+'*');
        }
      }
      let md=parts.filter(Boolean).join('\n\n');
      if(!html&&staticCards){
        const retainedSource=JSON.stringify(retained)+' '+md;
        const appBlocks=blocksOf(item).filter(block=>retainedSource.includes(block.invocationId)).map(block=>({...block,path:'ui/appblock-'+safeName(item.id)+'-'+safeName(block.id)+'.html'}));
        const linked=new Set();
        md=md.replace(/^([> ]*)(.*?)\u0000APPBLOCK:([^\u0000]*)\u0000/gm,(_,quote,before,invocationId)=>{
          const block=appBlocks.find(candidate=>candidate.invocationId===invocationId);
          if(!block)return quote+before+t('md.appMissing',invocationId);
          linked.add(block.path);
          const previewPath=block.path.replace(/^ui\//,'assets/').replace(/\.html$/,'.png');
          const lines=[];
          if(assets.some(asset=>asset.path===previewPath))lines.push('!['+t('md.appPreview',block.title)+']('+previewPath+')','');
          lines.push('> [!chatgpt-appblock] '+t('md.appLink',block.title,'['+block.path+']('+block.path+')'));
          return quote+before+lines.join('\n'+quote);
        });
        const hidden=appBlocks.filter(block=>!linked.has(block.path)).map(block=>'\n> - '+t('md.hiddenApp',block.title,'['+block.path+']('+block.path+')')).join('');
        if(hidden)md+='\n\n> [!chatgpt-appblock]- '+t('md.hiddenApps')+hidden+'\n';
      }
      if(staticCards&&retained.length&&!md.trim()&&item.editorFallbackText)md=item.editorFallbackText;
      if(mode==='md')md=md.replace(mapLink,'').replace(learningLink,'').replace(/\[((?:\\.|[^\]\\])*)\]\(attachment:[\w-]+\)/g,(_,name)=>t('md.attachmentInZip',name)).replace(/\[([^\]]*)\]\(datatable:[\w-]+\)/g,(_,label)=>t('md.tableInZip',label)).replace(/!\[[^\]]*\]\(asset:[\w-]+\)/g,()=>t('md.imageInZip')).replace(/\[([^\]]*)\]\(sandbox:\/[^)\s]+\)/g,(_,name)=>t('md.codeFileInZip',name)).replace(widgetToken,(_,id)=>t('md.appInZip',blocksOf(item).find(block=>block.invocationId===id)?.title||id));
      if(!html&&mode!=='md'){
        const maps=item.mapImages||{};
        md=md.replace(mapLink,(token,index)=>maps[index]?token.replace(`map:${index}`,maps[index]):'');
        const gallery={...item,md};
        if(item.uiImages?.length)await stripGalleries(gallery,item.uiImages,assets);
        md=gallery.md;
      }
      items.push({...item,md,segments:retained});
    }
    const linkResult=previousLearningResult||await learningLinks(items,mode,Promise.resolve());
    putLearningLinks(items,warnings,linkResult);
    const imageEdits=[];for(const list of Object.values(draft.blocksByMessage||{}))for(const block of list||[]){const matches=String(block.raw||'').split('![').slice(1).map(value=>({path:(value.split(')')[0].split('](')[1]||'').split(' ')[0]}));for(let index=0;index<(block.imageEdits||[]).length;index++){const edit=block.imageEdits[index],match=matches[index];if(match?.path&&edit)imageEdits.push({path:match.path,...edit});}}
    const messageIds=items.map(item=>item.id),references=new Set();
    for(const item of items)for(const match of String(item.md||'').matchAll(/\]\(([^)\s]+)\)/g))references.add(match[1]);
    const hasCard=new Set(items.filter(item=>item.segments?.length).map(item=>item.id));
    const originallyHadCard=new Set(Object.entries(draft.originalBlocks||{}).filter(([,blocks])=>blocks.some(block=>block.kind==='card')).map(([id])=>id));
    const keepUiData=id=>hasCard.has(id)||!originallyHadCard.has(id);
    const keptAssets=assets.filter(asset=>{
      if(asset.messageId&&!messageIds.includes(asset.messageId))return false;
      if(asset.kind==='ui-data')return !!cfg().uiFolder&&keepUiData(asset.messageId);
      if(asset.kind==='ui-image')return keepUiData(asset.messageId);
      if(asset.kind==='card-image'||asset.kind==='card-thumb')return hasCard.has(asset.messageId);
      return html||references.has(asset.path);
    });
    const warningsOut=[...new Set(warnings)];
    const data={...state,title:draft.title,url:draft.url,messages:items,warnings:warningsOut};
    const v=cfg(),md=api.markdown(data,messageIds,draft.url,pdf?{}:{
      yaml:v.yaml,model:v.model,timestamps:v.timestamps,
      roles:{user:Settings.role(v,'user'),assistant:Settings.role(v,'assistant')},
      created:draft.created??state.raw?.create_time??state.messages[0]?.createTime,exportHeader:draft.exportHeader
    });
    return {md,assets:keptAssets,warnings:warningsOut,messages:messageIds,cards,items,imageEdits,learningResult:linkResult,exportHeader:draft.exportHeader,theme:draft.theme==='dark'?'dark':'light'};
  }
  async function htmlBlob(result){const form=cfg().htmlForm,exporter=globalThis.ChatExportHtml;
    if(!exporter)throw Error(t('err.htmlModule'));
    $('status').textContent=t('status.buildingHtml');
    const out=await exporter.build({title:state.title,url:state.url,version,form,roles:{user:Settings.role(cfg(),'user'),assistant:Settings.role(cfg(),'assistant')},maps:cfg().htmlMap,items:result.items,assets:result.assets,warnings:result.warnings,theme:result.theme,exportHeader:result.exportHeader,imageEdits:result.imageEdits,exportedAt:new Date().toISOString()});
    result.htmlStats=out.stats;
    if(form==='single')return new Blob([out.html],{type:'text/html;charset=utf-8'});
    const zip=new JSZip();zip.file('conversation.html',out.html);for(const f of out.files)zip.file(f.path,f.blob);
    if(cfg().htmlManifest)zip.file('manifest.json',JSON.stringify({version,format:'html',form,source:state.url,messages:result.messages,warnings:result.warnings,html:out.stats,assets:out.files.map(f=>f.path),exportedAt:new Date().toISOString()},null,2));
    return zip.generateAsync({type:'blob'});}
  // 文件名 settings: title and date in the chosen order, the version at the end only when asked.
  function filename(ext){return `${Settings.fileBase(cfg(),{title:state.title})}.${ext}`;}
  async function run(mode,deliver,draft=null){if(busyFlag)return;controller=new AbortController();busy(true);const started=performance.now();let done=false;try{await settings.ready;
    const result=draft?await buildEdited(draft,mode):await build(mode==='zip'||mode==='html'||mode==='pdf'||mode==='obsidian',mode);if(mode!=='html'){$('output').value=result.md;if(mode==='preview')$('output').hidden=false;}
    if(mode==='pdf'||mode==='obsidian'){assertCurrent();await deliver(result);}
    else if(mode!=='preview'){let blob;if(mode==='html')blob=await htmlBlob(result);else if(mode==='zip'){
      const zip=new JSZip();zip.file('conversation.md',result.md);for(const asset of result.assets)zip.file(asset.path,asset.blob);
      const live=await buildEdited(draft,'html',result.learningResult),htmlOut=await globalThis.ChatExportHtml.build({title:state.title,url:state.url,version,form:'single',roles:{user:Settings.role(cfg(),'user'),assistant:Settings.role(cfg(),'assistant')},maps:cfg().htmlMap,items:live.items,assets:live.assets,warnings:live.warnings,theme:live.theme,exportHeader:live.exportHeader,exportedAt:new Date().toISOString()});
      zip.file('conversation.html',htmlOut.html);for(const file of htmlOut.files||[])zip.file(file.path,file.blob);
      const manifest={version,theme:result.theme,html:htmlOut.stats,loadedVersion:(()=>{try{return chrome.runtime.getManifest?.().version??null;}catch{return null;}})(),source:state.url,exportProfile:{profile:cfg().profile,htmlCards:htmlCards(),proseHtml:cfg().proseHtml,yaml:cfg().yaml,uiFolder:cfg().uiFolder},visibility:{hiddenDuringExport,atEnd:document.visibilityState},messages:result.messages,warnings:result.warnings,cards:result.cards,timings:{...state.timings,exportPrepareMs:performance.now()-started},assets:result.assets.map(({path,messageId,width,height,tiles,kind})=>({path,messageId,width,height,tiles,kind})),exportedAt:new Date().toISOString()};
      // The export record is for developers, like ui/: only with 高级 → 附带调试数据 (what went wrong is also at the end of the Markdown).
      if(cfg().uiFolder)zip.file('manifest.json',JSON.stringify(manifest,null,2));blob=await zip.generateAsync({type:'blob'});
    }else blob=new Blob([result.md],{type:'text/markdown;charset=utf-8'});
    assertCurrent();const url=URL.createObjectURL(blob);try{await send({type:'archive:download',url,filename:filename(extOf(mode)),saveAs:cfg().saveAs});}finally{setTimeout(()=>URL.revokeObjectURL(url),60000);}}
    const list=items=>items.filter(Boolean).join(t('list.sep')),notes=result.warnings.length;lastWarn='';
    if(mode==='html'){done=true;const h=result.htmlStats;
      const text=t('status.htmlDone',cfg().htmlForm==='single'?t('side.htmlSingle'):t('set.htmlForm.folder'),seconds(performance.now()-started),list([t('count.liveCards',h.cards),t('count.apps',h.appBlocks),t('count.maps',h.maps),t('count.assetFiles',h.assets)]))+(notes?`\n${t('status.moreNotesHtml',notes)}`:'');
      if(notes)lastWarn=text;$('status').textContent=text;return;}
    const n=kind=>result.assets.filter(a=>a.kind===kind).length;
    const saved=list([t('count.images',n('original-image')),cfg().uiFolder&&t('count.uiData',n('ui-data')),t('count.cardImages',n('card-image')),t('count.apps',n('appblock'))+(n('appblock-preview')?t('count.previews',n('appblock-preview')):''),n('code-file')&&t('count.codeFiles',n('code-file')),n('attachment')&&t('count.attachments',n('attachment')),n('data-table')&&t('count.dataTables',n('data-table'))]);
    const text=(mode==='pdf'?`${t('status.pdfOpening')}\n`:mode==='obsidian'?`${t('status.obsidianWriting')}\n`:'')+t(mode==='preview'?'status.previewTimes':'status.exportTimes',seconds(state.timings.readMs),seconds(performance.now()-started))+t('status.saved',saved)+(notes?`\n${t('status.moreNotes',notes)}`:'');
    if(notes)lastWarn=text;$('status').textContent=text;
    done=mode!=='preview'&&mode!=='pdf';
  }catch(e){fail(e.message);if(mode==='pdf')deliver?.(null);if(e.reread)setTimeout(()=>load());}finally{busy(false);
    // 导出后自动关闭侧边栏: the result then shows above the buttons beside the input box.
    if(done&&cfg().autoClose&&!host.hidden&&resident){closeSidebar();toast($('status').textContent);}}}
  // The print page runs in a hidden frame of this tab, so the print dialog opens over ChatGPT and no
  // tab is left behind. Once the frame says it is ready, it receives the Markdown and the images
  // (Blobs) of the export; it never reads the ChatGPT page. It says when the dialog has closed and is
  // removed then. Tests and the live bundle supply the frame's window (ChatExportPrintFrame).
  function runPdf(draft=null){if(busyFlag)return;const page=chrome.runtime.getURL('print.html'),origin=chrome.runtime.getURL('').replace(/\/$/,'');
    document.querySelectorAll('iframe[data-archive-owned="print"]').forEach(n=>n.remove());
    // Chrome names the PDF after the tab's title, not the print page's: while the print dialog is
    // open the tab is titled as the file name setting says, and gets its own title back afterwards.
    let frame=null,tab=null,listen,pageTitle=null,pdfName=null;
    const close=()=>{frame?.remove();removeEventListener('message',listen);if(pageTitle!==null&&document.title===pdfName)document.title=pageTitle;pageTitle=null;};
    const ready=new Promise((ok,reject)=>{const timer=setTimeout(()=>reject(Error(t('err.printNoResponse'))),30000);
      listen=e=>{if(e.source!==tab||e.origin!==origin)return;const type=e.data?.type;
        if(type==='pdf:ready'){clearTimeout(timer);ok();}
        else if(type==='pdf:done'){close();$('status').textContent=t('status.printClosed');}
        else if(type==='pdf:error'){close();fail(t('err.pdfLayout',e.data.message||t('err.unknown')));}};
      addEventListener('message',listen);});
    ready.catch(()=>close());
    if(globalThis.ChatExportPrintFrame)tab=globalThis.ChatExportPrintFrame(page);
    else{frame=Object.assign(document.createElement('iframe'),{src:page,title:t('pdf.frameTitle')});frame.dataset.archiveOwned='print';
      // On screen but invisible: Chrome pauses frames that are off screen or hidden.
      frame.style.cssText='position:fixed;left:0;top:0;width:900px;height:1200px;border:0;opacity:0;pointer-events:none;z-index:-1';document.documentElement.append(frame);tab=frame.contentWindow;}
    run('pdf',async result=>{if(!result){close();return;}await ready;
      pdfName=Settings.fileBase(cfg(),{title:state.title});pageTitle=document.title;document.title=pdfName;
      tab.postMessage({type:'pdf:document',locale:I18n.locale,md:result.md,documentTitle:pdfName,version,source:state.url,exportedAt:new Date().toISOString(),warnings:result.warnings,theme:result.theme,exportHeader:result.exportHeader,imageEdits:result.imageEdits,
        assets:result.assets.filter(a=>/\.(?:png|jpe?g|gif|webp|svg)$/i.test(a.path)).map(({path,blob,width,height,kind})=>({path,blob,width,height,kind}))},origin);},draft);}
  // 保存到 Obsidian: the files of the ZIP go to a relay tab (obsidian.html), which writes them into
  // the 笔记文件夹 the user chose once. The tab connects back to this one by job id and receives them in
  // chunks (obsidian-send.js), so length and image count do not matter; it then names the note's
  // obsidian:// link, which opens it. The link is kept per chat in this browser for the pill's 打开 half,
  // so a dismissed Chrome prompt costs one click and no second copy.
  let obsidianJob=null;
  try{chrome.runtime.onConnect?.addListener(port=>{const job=obsidianJob;if(!job||port.name!==`obsidian:${job.id}`)return;obsidianJob=null;job.connected(port);});}catch{}
  // The links live in chrome.storage.local, which the ChatGPT page cannot read. Links that 0.11.33 and
  // earlier kept in the page's localStorage move over once and are removed there. Without
  // chrome.storage (tests, the live bundle) they stay in localStorage.
  const NOTES='chatExportObsidianNotes',notesArea=(()=>{try{return chrome.storage?.local||null;}catch{return null;}})();
  let notes={};
  const pageNotes=()=>{try{return JSON.parse(localStorage.getItem(NOTES)||'{}')||{};}catch{return {};}};
  (async()=>{const old=pageNotes();if(!notesArea){notes=old;return;}
    try{const stored=(await notesArea.get(NOTES))?.[NOTES]||{};notes={...old,...stored};
      if(Object.keys(old).length)await notesArea.set({[NOTES]:notes});
      try{localStorage.removeItem(NOTES);}catch{}
      obsidianState();}catch{if(!Object.keys(notes).length)notes=old;}})();
  try{chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&changes[NOTES]){notes=changes[NOTES].newValue||{};obsidianState();}});}catch{}
  // Read before writing, so a link saved meanwhile in another ChatGPT tab is kept.
  async function saveNote(key,url){notes={...notes,[key]:url};
    if(!notesArea){try{localStorage.setItem(NOTES,JSON.stringify(notes));}catch{}return;}
    try{await notesArea.set({[NOTES]:{...(await notesArea.get(NOTES))?.[NOTES],[key]:url}});}catch{}}
  function savedNote(){return notes[target().id]||'';}
  function obsidianState(){const url=savedNote();const b=$('obsOpen');b.disabled=!url;b.title=url?t('side.obsOpenTip'):t('panel.obsOpenFirst');}
  function openSaved(){const url=savedNote();if(url.startsWith('obsidian://open?'))location.href=url;return url;}
  // The path is a link: clicking it opens the note in Obsidian, as 打开 does.
  function opened(m,key){const at=document.createElement('a');at.className='chip link';at.textContent=String(m.path).split('/').join(' / ');at.title=t('obs.openNote');
    if(String(m.url).startsWith('obsidian://open?'))at.href=m.url;
    $('status').replaceChildren(t('status.obsSaved'),at,'\n'+t('status.obsOpening'));if(!String(m.url).startsWith('obsidian://open?'))return;
    if(key)saveNote(key,m.url);
    obsidianState();location.href=m.url;}
  function runObsidian(draft=null){const key=target().id;return run('obsidian',async result=>{const sender=globalThis.ChatExportObsidian;
    if(!sender)throw Error(t('err.obsNoModule'));
    const id=crypto.randomUUID();
    const sent=new Promise((ok,reject)=>{const timer=setTimeout(()=>{obsidianJob=null;reject(Error(t('err.obsNoResponse')));},30000);
      obsidianJob={id,connected:port=>{clearTimeout(timer);
        port.onMessage.addListener(m=>{if(m.type==='received')ok();else if(m.type==='written')opened(m,key);});
        port.onDisconnect.addListener(()=>reject(Error(t('err.obsClosed'))));
        sender.sendJob(port,{meta:{title:Settings.fileBase(cfg(),{title:state.title}),source:state.url,version,exportedAt:new Date().toISOString(),warnings:result.warnings},md:result.md,files:result.assets}).catch(reject);}};});
    await send({type:'obsidian:open',job:id});await sent;},draft);}
  $('obsOpen').onclick=openSaved;
  $('reload').onclick=()=>load();
  // 改用多文件 beside the large-file note: the same setting as HTML 网页的形式 → ZIP.
  $('useFolder').onclick=()=>settings.set({htmlForm:'folder'});
  // Debug: the unmodified API response, to inspect model_dil_v2 and image fields.
  async function rawExport(){if(busyFlag)return;try{assertCurrent();const url=URL.createObjectURL(new Blob([JSON.stringify(state.raw,null,2)],{type:'application/json'}));try{await send({type:'archive:download',url,filename:filename('raw.json'),saveAs:cfg().saveAs});}finally{setTimeout(()=>URL.revokeObjectURL(url),60000);}$('status').textContent=t('status.rawDone');}catch(e){fail(e.message);}}
  const exportFile=(kind,draft=null)=>kind==='pdf'?runPdf(draft):kind==='obsidian'?runObsidian(draft):run(kind,null,draft);
  const exportAs=(kind,draft=null)=>draft?exportFile(kind,draft):openEditor();
  async function openEditor(){
    if(busyFlag)return;
    let original=state;
    try{
      await ensureEditorSource();original=state;
      assertCurrent();
      const selected=ids();
      if(!selected.length)throw Error(t('err.editorNoSelection'));
      const Editor=globalThis.ChatExportEditor,Html=globalThis.ChatExportHtml;
      if(!Editor||!Html)throw Error(t('err.editorModule'));
      const selectedSet=new Set(selected);
      const working={...original,messages:structuredClone(original.messages.filter(message=>selectedSet.has(message.id))),timings:{...(original.timings||{})}};
      state=working;controller=new AbortController();busy(true);$('status').textContent=t('editor.preparing');
      let prepared;
      try{prepared=await build(true,'html',{preview:true,editorDraft:true});}
      finally{state=original;}
      assertCurrent();
      const draft=Editor.createDraft({
        url:original.url,title:original.title,conversationId:original.conversationId,
        created:original.raw?.create_time??original.messages[0]?.createTime,version,
        roles:{user:Settings.role(cfg(),'user'),assistant:Settings.role(cfg(),'assistant')},
        items:prepared.items,assets:prepared.assets,warnings:prepared.warnings
      });
      editorInstance?.close();
      editorSandbox=startSandbox();await editorSandbox?.warm;
      editorInstance=Editor.mount(draft,{
        inspectCard:async(currentDraft,messageId,segmentIndex)=>{
          const item=currentDraft.items.find(candidate=>candidate.id===messageId),evaluator=globalThis.ChatExportDilEvaluate||editorSandbox?.client;
          if(!item?.dil?.code||!evaluator)throw Error('The isolated UI renderer is unavailable.');
          const tree=await evaluator({...item.dil,contentReferences:item.contentReferences,images:item.cardPictures||{}});
          const segment=dilRender.segments(tree)[segmentIndex];return segment?.kind==='card'?{tree:segment.tree,path:dilRender.cardPath(tree,dilRender.segments(tree).slice(0,segmentIndex).filter(s=>s.kind==="card").length)}:null;
        },
        renderPreview:async (currentDraft,focusMessageId,focusMessageOffset)=>{
          const items=Editor.composeHtmlItems(currentDraft),assets=[...(currentDraft.assets||[])];
          await refreshEditedUi(items,assets,true);currentDraft.assets=assets;
          const out=await Html.build({
            title:currentDraft.title,url:currentDraft.url,version,form:'single',
            roles:{user:Settings.role(cfg(),'user'),assistant:Settings.role(cfg(),'assistant')},
            maps:cfg().htmlMap,items,assets,warnings:currentDraft.warnings,theme:currentDraft.theme,
            editorPreview:true,exportHeader:currentDraft.exportHeader,focusMessageId,focusMessageOffset,exportedAt:new Date().toISOString()
          });
          return out.html;
        },
        onExport:(kind,currentDraft)=>exportAs(kind,currentDraft),
        onClose:()=>{editorSandbox?.client?.close();editorSandbox=null;editorInstance=null;}
      });
      return {editorOpened:true};
    }catch(error){fail(error?.message||String(error));return undefined;}
    finally{if(original&&state?.url===original.url){state=original;busy(false);}}
  }
  // The non-resident bundle retains an internal preview hook; the sidebar exposes only the workbench.
  if($('preview'))$('preview').onclick=()=>run('preview');
  $('export').onclick=()=>openEditor();
  // Filters: all, my questions, the answers, invert, none.
  const boxes=()=>[...ui.querySelectorAll('#list input')],chips=['all','mine','answers','invert','none'];
  function pick(how){const roles=new Map((state?.messages||[]).map(m=>[m.id,m.role]));
    for(const b of boxes())b.checked=how==='all'?true:how==='none'?false:how==='invert'?!b.checked:(roles.get(b.dataset.messageId)==='user')===(how==='mine');
    for(const id of chips)$(id).classList.toggle('on',id===how&&how!=='invert');counted();}
  for(const id of chips)$(id).onclick=()=>pick(id);
  $('list').addEventListener('change',()=>{for(const id of chips)$(id).classList.remove('on');counted();});
  // The count has little room: a short form, and the whole sentence when pointed at.
  function fitPill(){const p=$('exportPill');p.classList.remove('tight');if(!p.classList.contains('two'))return;(window.requestAnimationFrame||setTimeout)(()=>p.classList.toggle('tight',p.scrollWidth>p.clientWidth+1));}
  function counted(){const n=ids().length,all=boxes().length;$('count').textContent=t('side.count',n,all);$('count').title=t('side.countTip',n,all);if(state)fileLine();}
  const clock=t=>{const d=new Date(t*1000),now=new Date(),p=n=>String(n).padStart(2,'0'),hm=`${p(d.getHours())}:${p(d.getMinutes())}`;return d.toDateString()===now.toDateString()?hm:`${d.getFullYear()===now.getFullYear()?'':d.getFullYear()+'-'}${p(d.getMonth()+1)}-${p(d.getDate())} ${hm}`;};
  // A message card: role, what it holds, time, and up to four lines of its text.
  function messageRow(m){const v=cfg(),label=document.createElement('label'),box=document.createElement('input'),body=document.createElement('div'),top=document.createElement('div'),text=document.createElement('div'),role=document.createElement('span');
    label.className='smsg';box.type='checkbox';box.checked=true;box.dataset.messageId=m.id;body.className='mbody';top.className='mtop';text.className='mtx';
    role.className=m.role==='user'?'role':'role a';role.textContent=Settings.role(v,m.role==='user'?'user':'assistant');top.append(role);
    for(const [n,key] of [[(m.segments||[]).filter(s=>s.kind==='card').length,'count.cards'],[(m.images||[]).length,'count.images'],[(m.attachments||[]).length,'count.attachments']])if(n){const b=document.createElement('span');b.className='bdg';b.textContent=t(key,n);top.append(b);}
    if(m.createTime){const t=document.createElement('span');t.className='time';t.textContent=clock(m.createTime);top.append(t);}
    text.textContent=(m.staticMd||m.md||m.summary||'').replace(/\u0000[^\u0000]*\u0000/g,'').replace(/\*\*|^#{1,6}\s+|^>\s?/gm,'').replace(/\s+/g,' ').trim().slice(0,600);
    body.append(top,text);label.append(box,body);return label;}
  // The sidebar's two views: the message list, and the settings (the toolbar panel's, in place).
  function showView(view){const set=view==='settings';$('listView').hidden=set;$('setView').hidden=!set;$('back').hidden=!set;$('logo').hidden=set;$('reload').hidden=set;$('gear').hidden=set;$('sbTitle').textContent=set?t('side.settings'):t('side.title');
    if(set){const k=cfg().exportKind;panelSettings.setOpen(k==='html'?'def':k==='pdf'?'name':k==='obsidian'?'obs':'md',true);}}
  function openSidebar(view='list'){host.hidden=false;showView(view);placeDock();fitPill();if(!busyFlag&&route()!==readRoute&&!streaming())load();}
  // The settings, at one row: its group opened, the row in the middle and outlined for a moment.
  function showSetting(key){openSidebar('settings');
    const row=$('setView').querySelector(`[data-row="${key}"]`);if(!row)return;
    const acc=row.closest('.acc');if(acc&&!acc.classList.contains('open'))acc.querySelector('.acch')?.click();
    row.scrollIntoView({block:'center'});spotlight(row);}
  // So the eye finds the row even when the reader was looking elsewhere: outlined and tinted, with a
  // small arc at each corner that breathes and sways outwards three times, then all fades (the arcs
  // only breathe, in place, with reduced motion).
  const SPOT_CSS=`.cx-spot{position:relative}
.cx-arc{position:absolute;width:16px;height:16px;border:0 solid #5F7A64;pointer-events:none;animation:cx-arc .9s ease-in-out 3;transition:opacity .35s}
.cx-arc.gone{opacity:0}
.cx-arc.tl{top:-4px;left:-4px;border-top-width:3px;border-left-width:3px;border-top-left-radius:14px;--dx:-4px;--dy:-4px}
.cx-arc.tr{top:-4px;right:-4px;border-top-width:3px;border-right-width:3px;border-top-right-radius:14px;--dx:4px;--dy:-4px}
.cx-arc.bl{bottom:-4px;left:-4px;border-bottom-width:3px;border-left-width:3px;border-bottom-left-radius:14px;--dx:-4px;--dy:4px}
.cx-arc.br{bottom:-4px;right:-4px;border-bottom-width:3px;border-right-width:3px;border-bottom-right-radius:14px;--dx:4px;--dy:4px}
@keyframes cx-arc{0%,100%{opacity:1;transform:none}50%{opacity:.35;transform:translate(var(--dx),var(--dy))}}
@media (prefers-reduced-motion:reduce){@keyframes cx-arc{0%,100%{opacity:1}50%{opacity:.35}}}`;
  function spotlight(row){const root=row.getRootNode();
    if(!root.querySelector('style[data-cx-spot]')){const s=document.createElement('style');s.dataset.cxSpot='';s.textContent=SPOT_CSS;(root.head||root).append(s);}
    clearTimeout(row.cxSpot);row.querySelectorAll(':scope>.cx-arc').forEach(a=>a.remove());
    row.classList.add('cx-spot');for(const c of ['tl','tr','bl','br']){const a=document.createElement('span');a.className=`cx-arc ${c}`;a.setAttribute('aria-hidden','true');row.append(a);}
    Object.assign(row.style,{outline:'1.5px solid #7D8F80',outlineOffset:'-1.5px',borderRadius:'10px',background:'color-mix(in srgb,#7D8F80 12%,transparent)'});
    row.cxSpot=setTimeout(()=>{row.querySelectorAll(':scope>.cx-arc').forEach(a=>a.classList.add('gone'));Object.assign(row.style,{outline:'',outlineOffset:'',background:''});
      row.cxSpot=setTimeout(()=>{row.querySelectorAll(':scope>.cx-arc').forEach(a=>a.remove());row.classList.remove('cx-spot');row.style.borderRadius='';},400);},2900);}
  function closeSidebar(){host.hidden=true;placeDock();}
  $('close').onclick=closeSidebar;$('gear').onclick=()=>showView('settings');$('back').onclick=()=>showView('list');
  const panelSettings=UI.mountSettings($('setView'),settings,{
    action:name=>{if(name==='raw')rawExport();else if(name==='obsFolder')send({type:'obsidian:setup'}).catch(e=>fail(e.message));else if(name==='reset')settings.reset();else if(name==='shortcut')send({type:'open:shortcuts'}).catch(e=>fail(e.message));},
    // A page script cannot open extension pages; the background opens the explanation in a new tab.
    help:topic=>send({type:'open:help',topic}).catch(e=>fail(e.message)),
    commands:()=>send({type:'commands:get'}).then(r=>r.commands)});
  UI.attachTips(ui,$('sb'));
  // Status lines that end an export with problems are marked; with the sidebar closed they show above the buttons.
  let lastError='',lastWarn='',readSuccess='';function fail(message){lastError=message;$('status').textContent=message;}
  new MutationObserver(()=>{const text=$('status').textContent,readDone=!!text&&text===readSuccess;$('stx').hidden=readDone;$('stx').className='stx'+(text&&text===lastError?' err':text&&(text===lastWarn||text.includes('⚠'))?' warn':'');if(host.hidden&&resident){if(readDone){clearTimeout(toastTimer);D('toast').classList.remove('show');notice.place();}else if(text&&text!==quietStatus)toast(text,busyFlag);}}).observe($('status'),{childList:true,characterData:true,subtree:true});

  // The single split button beside ChatGPT's input box. Fixed to the window (not inside ChatGPT's
  // input box, which changes with its redesigns): to the right of the input box, or the corner.
  const dockHost=document.createElement('div');dockHost.dataset.archiveOwned='fast-text-dock';dockHost.hidden=true;document.documentElement.append(dockHost);
  const dui=dockHost.attachShadow({mode:'open'}),D=id=>dui.getElementById(id);
  const kindMenu=[['md','file','dock.md.sub'],['zip','archive','dock.zip.sub'],['html','code',''],['pdf','printer','dock.pdf.sub'],['obsidian','gem','dock.obsidian.sub']];
  // Injected by hand (tests, the live bundle) the buttons stay hidden and need no styles.
  dui.innerHTML=`<style>${resident?UI.css+UI.pageCss:''}:host([hidden]){display:none!important}</style><div class="cx" id="droot" lang="${I18n.tag}"><div class="dock" id="dock">
<div class="spl pri"><button class="main" id="dSelect" title="${esc(t('dock.selectTip'))}">${icon('list')}<span>${esc(t('dock.select'))}</span></button><button class="arr" data-menu="mSelect" title="${esc(t('dock.quick'))}" aria-haspopup="menu" aria-expanded="false">${icon('chev')}</button>
<div class="menu" id="mSelect" role="menu" hidden><div class="mlab">${esc(t('dock.quick'))}</div>${['all','mine','answers','none'].map(v=>`<button class="mi" role="menuitem" data-preset="${v}">${esc(t(`dock.preset.${v}`))}</button>`).join('')}<div class="msep"></div><div class="mlab">${esc(t('dock.kindsHint'))}</div>${kindMenu.map(([v,ic,sub])=>`<button class="mi" role="menuitemradio" data-kind="${v}">${icon(ic)}${esc(t(`kind.${v}.menu`))}<small data-sub="${v}">${sub?esc(t(sub)):''}</small><span class="ok">${icon('check')}</span></button>`).join('')}<div class="msep"></div><button class="mi" role="menuitem" data-open="settings">${icon('gear')}${esc(t('dock.settings'))}</button><div class="mfoot">Chat &amp; Intelligent UI Exporter for ChatGPT v${version}</div></div></div>
</div><div class="toast" id="toast" role="status"></div></div>`;
  const closeMenus=()=>{for(const m of dui.querySelectorAll('.menu'))m.hidden=true;for(const b of dui.querySelectorAll('[data-menu]'))b.setAttribute('aria-expanded','false');};
  dui.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
    if(t.dataset.menu){const m=D(t.dataset.menu),open=m.hidden;closeMenus();m.hidden=!open;t.setAttribute('aria-expanded',String(open));if(open)m.querySelector('button')?.focus();return;}
    closeMenus();
    if(t.id==='dSelect')return host.hidden?openSidebar():closeSidebar();
    if(t.dataset.kind)return settings.set({exportKind:t.dataset.kind});
    if(t.dataset.preset)return preset(t.dataset.preset);
    if(t.dataset.open)return openSidebar(t.dataset.open);});
  dui.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenus();});
  document.addEventListener('click',e=>{if(!e.composedPath().includes(dockHost))closeMenus();},true);
  let toastTimer;
  function toast(text,keep=false){const t=D('toast'),s=$('status');if(text&&text===s.textContent&&s.querySelector('.chip'))t.replaceChildren(...[...s.childNodes].map(n=>n.cloneNode(true)));else t.textContent=text;t.classList.add('show');positionToast();notice.place();clearTimeout(toastTimer);if(!keep)toastTimer=setTimeout(()=>{t.classList.remove('show');notice.place();},3500);}
  const promptSelector='#prompt-textarea,[data-composer-markdown][contenteditable="true"],textarea[name="prompt-textarea"]';
  let observedComposer=null,observedPrompt=null,dockFrame=0;
  const queueDock=()=>{if(host.isConnected&&!dockFrame)dockFrame=requestAnimationFrame(()=>{dockFrame=0;placeDock();});};
  const composerResize=typeof ResizeObserver==='function'?new ResizeObserver(queueDock):null;
  const promptChanges=new MutationObserver(queueDock);
  // Use the actual ChatGPT prompt before any other editable field in the page.
  function composerBounds(){
    const input=onScreen(promptSelector)[0];
    const form=input?.closest('form[data-chatgpt-composer]')||onScreen('form[data-chatgpt-composer]')[0]||input?.closest('form,[data-type="unified-composer"]')||onScreen('[data-type="unified-composer"]')[0];
    const entry=input||form?.querySelector('textarea,[contenteditable="true"]');
    if(entry!==observedPrompt){promptChanges.disconnect();observedPrompt=entry;if(entry)promptChanges.observe(entry,{childList:true,subtree:true,characterData:true});}
    const body=form?.querySelector('[data-composer-body]')||entry||form;
    const measured=form||body;
    if(measured!==observedComposer){composerResize?.disconnect();observedComposer=measured;if(measured)composerResize?.observe(measured);}
    const base=body?.getBoundingClientRect();if(!base?.width||!base.height)return null;
    const buttonSelector='#composer-submit-button,[data-testid="send-button"],[data-testid="stop-button"],[data-testid="composer-speech-button"],button[type="submit"]';
    const scope=form||body.closest('[data-type="unified-composer"],[data-composer-body]')||body;
    const controls=[...scope.querySelectorAll('button,[role="button"]'),...onScreen(buttonSelector)];
    const rects=[base,entry?.getBoundingClientRect(),form?.getBoundingClientRect(),...controls.filter(rendered).map(el=>el.getBoundingClientRect())]
      .filter(r=>r?.width&&r.height&&r.bottom>=base.top-12&&r.top<=base.bottom+96&&r.left<=base.right+192&&r.right>=base.left);
    const left=Math.min(...rects.map(r=>r.left)),right=Math.max(...rects.map(r=>r.right)),top=Math.min(...rects.map(r=>r.top)),bottom=Math.max(...rects.map(r=>r.bottom));
    const empty=entry?!String(entry.value??entry.textContent??'').trim():!form?.querySelector('#composer-submit-button,[data-testid="send-button"]');
    return {left,right,top,bottom,empty};
  }
  function placeDock(){const v=cfg(),dock=D('dock');dockHost.hidden=!resident||!v.dockShow;dock.classList.toggle('busy',busyFlag);if(dockHost.hidden)return;
    const W=innerWidth,H=innerHeight,side=host.hidden?0:Math.min(372,W),s=dock.style;const box=composerBounds();
    s.left=s.right='';dock.classList.remove('narrow','compact');
    // Where they would cover the input box (its send and voice buttons): smaller, without the format, just above it.
    const above=right=>{dock.classList.add('compact');s.right=`${right}px`;s.bottom=`${Math.max(8,H-box.top+10)}px`;};
    // In the collapsed empty state ChatGPT can swap Send and Voice in a gutter
    // outside the measured body without resizing it. Keep that entire row clear.
    if(box?.empty)above(Math.max(side+12,W-box.right));
    else if(box&&v.dockPos==='input'){const room=W-side-box.right,bottom=`${Math.max(8,H-box.bottom)}px`,wide=Math.max(132,dock.scrollWidth)+24;
      // As icons the buttons fit in less room (about 80px in a 1285px-wide window).
      dock.classList.add('narrow');const narrow=dock.scrollWidth+16;dock.classList.remove('narrow');
      if(room>=wide){s.left=`${box.right+16}px`;s.bottom=bottom;}
      else if(room>=narrow){dock.classList.add('narrow');s.left=`${box.right+12}px`;s.bottom=bottom;}
      // No room beside it: above the input box's right end.
      else above(Math.max(side+12,W-box.right));}
    else{s.right=`${side+16}px`;s.bottom='24px';
      if(box){const r=dock.getBoundingClientRect();if(r.left<box.right&&r.right>box.left&&r.top<box.bottom&&r.bottom>box.top)above(side+16);}}
    positionToast();notice.place();}
  function positionToast(){const r=D('dock').getBoundingClientRect(),t=D('toast');t.style.right=`${Math.max(8,innerWidth-r.right)}px`;t.style.bottom=`${Math.max(8,innerHeight-r.top+8)}px`;}
  function theme(){const h=document.documentElement,dark=h.classList.contains('dark')||!h.classList.contains('light')&&!!globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches;$('sb').classList.toggle('dark',dark);D('droot').classList.toggle('dark',dark);}
  const extOf=kind=>({md:'md',zip:'zip',html:cfg().htmlForm==='single'?'html':'html.zip',pdf:'pdf',obsidian:'md'})[kind];
  function syncSettings(){const v=cfg(),k=v.exportKind;
    const obs=k==='obsidian';
    $('obsOpen').hidden=!obs;$('exportPill').classList.toggle('two',obs);fitPill();obsidianState();
    for(const b of dui.querySelectorAll('[data-kind]')){const active=b.dataset.kind===k;b.classList.toggle('on',active);b.setAttribute('aria-checked',String(active));}
    dui.querySelector('[data-sub="html"]').textContent=v.htmlForm==='single'?t('dock.html.singleSub'):t('dock.html.zipSub');
    for(const r of ui.querySelectorAll('#list .role'))r.textContent=Settings.role(v,r.classList.contains('a')?'assistant':'user');
    fileLine();placeDock();}
  // Pictures and files the export would carry: originals, attachments, tables, the code
  // interpreter's files and the pictures inside cards.
  function fileCount(messages){return messages.reduce((n,m)=>n+(m.images||[]).length+(m.attachments||[]).length+(m.tables||[]).length
    +new Set([...String(m.md||'').matchAll(sandboxLink)].map(x=>x[1])).size+(m.dil?uiImageUrls(m).length:0),0);}
  const chosen=()=>{const pick=new Set(ids());return (state?.messages||[]).filter(m=>pick.has(m.id));};
  // Only show the suggestion when the selection is large for single-file HTML.
  function fileLine(){const v=cfg(),n=state?fileCount(chosen()):0,big=v.exportKind==='html'&&v.htmlForm==='single'&&n>Settings.bigHtmlFiles;
    $('useFolder').hidden=!big;$('useFolder').title=big?t('side.htmlBigTip',n):'';}
  settings.onChange(syncSettings);
  // Another language: the sidebar and the buttons are drawn again (after an export in progress),
  // and the chat is read again when the sidebar was open.
  let relocalizing=false;
  function relocalize(){if(relocalizing||busyFlag||!host.isConnected||I18n.setLocale(cfg().language)===shown)return;relocalizing=true;
    const open=!host.hidden,view=$('setView').hidden?'list':'settings';host.remove();dockHost.remove();globalThis.__fastTextPanel=null;mount({language:cfg().language,open,view});}
  settings.onChange((v,changed)=>{if(changed.includes('language'))relocalize();});

  // Reads the chat if the sidebar has not, or if it changed since; waits for a read or export in progress.
  const idle=async()=>{for(let i=0;busyFlag&&i<6000;i++)await new Promise(r=>setTimeout(r,100));};
  async function ensureLoaded(){await idle();let fresh=!!state&&state.url===route();if(fresh)try{assertCurrent();}catch{fresh=false;}if(!fresh)await load();}
  async function ensureEditorSource(){
    await settings.ready;await idle();
    if(!state||state.url!==route()){
      if(streaming())throw Error(t('err.streaming'));
      await load();if(!state)throw Error($('status').textContent||t('err.notRead'));return;
    }
    try{assertCurrent();}catch(error){if(error?.reread){await load();if(!state)throw Error($('status').textContent||t('err.notRead'));return;}throw error;}
  }
  // A quick selection picked before the chat was read applies once it is.
  let pending=null;
  async function preset(how){if(host.hidden){pending=how;openSidebar();}if(state&&state.url===route()&&!busyFlag){pending=null;pick(how);}else{pending=how;await ensureLoaded();}if(state)toast(t('dock.selected',ids().length,boxes().length));}
  // The browser toolbar popup still opens the editor for the current selection.
  async function quickExport(kind=cfg().exportKind){if(busyFlag)return;await ensureEditorSource();if(!state)return;return exportAs(kind);}
  // The toolbar panel asks for the chat's summary, opens the sidebar and exports through these.
  async function summary(){if(!target().id)return {version,page:'other'};await settings.ready;await ensureLoaded();const ms=state?.messages||[];
    return {version,page:'chat',ok:!!state,title:state?.title||document.title,messages:ms.length,cards:ms.reduce((n,m)=>n+(m.segments||[]).filter(s=>s.kind==='card').length,0),images:ms.reduce((n,m)=>n+(m.images||[]).length,0),files:fileCount(chosen()),obsidianNote:!!savedNote(),selected:ids().length,status:state?'':$('status').textContent};}
  try{chrome.runtime.onMessage?.addListener((m,sender,reply)=>{if(!host.isConnected||sender?.id!==chrome.runtime.id)return;
    const respond=p=>{p.then(reply,e=>reply({error:e?.message||String(e)}));return true;};
    if(m?.type==='panel:summary')return respond(summary());
    if(m?.type==='panel:open'){openSidebar(m.view);reply({ok:true});return;}
    if(m?.type==='panel:toggle'){if(host.hidden)openSidebar();else closeSidebar();reply({ok:true});return;}
    if(m?.type==='panel:export')return respond(quickExport(m.kind).then(result=>{if(result?.editorOpened)return {editorOpened:true};const text=$('status').textContent;return {status:text,error:!!text&&text===lastError};}));
    if(m?.type==='panel:obsidianOpen'){reply({ok:!!openSaved()});return;}
    if(m?.type==='panel:raw')return respond(ensureLoaded().then(rawExport).then(()=>({status:$('status').textContent})));});}catch{}
  // ChatGPT switches chats without reloading the page; while the sidebar is open,
  // read the new chat once (a failed read is not retried until the chat changes again).
  const watch=setInterval(()=>{if(!host.isConnected){composerResize?.disconnect();promptChanges.disconnect();return clearInterval(watch);}theme();placeDock();if(host.hidden||busyFlag||route()===readRoute||streaming())return;load();},800);
  addEventListener('resize',queueDock);
  document.addEventListener('input',e=>{if(e.target.matches?.(promptSelector)||observedComposer?.contains(e.target))queueDock();},true);
  $('stop').onclick=()=>controller?.abort();document.addEventListener('keydown',e=>{if(e.key==='Escape'&&busyFlag&&host.isConnected)controller?.abort();});

  // A link from an export, 「回到 ChatGPT 原对话看这个原生演示」: the chat's address with
  // #cx-anim=<message id>~<kind>, and ~<n> for the n-th (from 0) animation of that kind in the message
  // when it is not the first (what follows # never reaches ChatGPT). The animation is found by its
  // message, not by where it was, so turns added since do not matter. The chat is read first: if the
  // message is on the version shown, the chat is scrolled a screen at a time as when copying the
  // pictures until the animation shows, which is put in the middle and outlined for a moment; if the
  // question above it was edited later, the chat is taken to the edited question;
  // if it was deleted, that is said. A link spoilt by hand (a stray %) says it was not found.
  const animHash=()=>{const m=location.hash.match(/^#cx-anim=([\w%.-]+)~(\w*)(?:~(\d+))?$/);if(!m)return null;
    let id=null;try{id=decodeURIComponent(m[1]);}catch{}return {id,kind:m[2],nth:+(m[3]||0)};};
  // The scroller is looked up again at every step: on a fresh load ChatGPT draws the first turns, then
  // the whole chat in a new scroller and jumps to its end; one taken before that no longer moves.
  // quit() ends every wait and step at once (see locateAnimation).
  async function settled(quit){let last=null,same=0;
    for(let i=0;i<40&&same<4&&!quit();i++){await pause(250);const b=chatScroller(),h=b?.scrollHeight;same=last&&b===last.b&&h===last.h?same+1:0;last={b,h};}}
  async function scrollUntil(found,firstId,quit){let hit=found();
    for(const dir of [-1,1])for(let i=0;i<400&&!hit&&!quit();i++){
      const box=chatScroller();if(!box)return hit;
      const before=box.scrollTop,height=box.scrollHeight;wheelBy(box,dir*Math.round(box.clientHeight*.8));await pause(450);hit=found();
      if(!hit&&box.scrollTop===before&&box.scrollHeight===height){
        if(dir<0&&!atStart(firstId))for(let w=0;w<20&&box.scrollHeight===height&&!atStart(firstId)&&!quit();w++)await pause(200);
        if(box.scrollHeight===height)break;}}
    return quit()?null:hit;}
  // Put in the middle by a wheel step: without one ChatGPT, which follows the end of a chat while the
  // reader has not scrolled, pulls it back down (an animation near the end, found at once). Then kept
  // there until the page has been still for a second (at most 8 seconds): ChatGPT goes on drawing the
  // turns above, which pushes it down, or out of the page; then it is found again. find gives the
  // element again (it may be drawn anew), and that one is outlined.
  function outline(el){const was=[el.style.outline,el.style.outlineOffset];el.style.outline='3px solid #7D8F80';el.style.outlineOffset='4px';
    setTimeout(()=>{[el.style.outline,el.style.outlineOffset]=was;},2600);}
  async function bringIntoView(find,firstId,quit){
    let marked=null,height=null,calm=0;
    for(let i=0;i<32&&calm<4&&!quit();i++){
      let el=find();if(!el&&!(el=await scrollUntil(find,firstId,quit)))return;
      if(el!==marked)outline(marked=el);
      const box=chatScroller();
      if(!box){el.scrollIntoView({block:'center'});return;}
      const r=el.getBoundingClientRect(),b=box.getBoundingClientRect(),off=Math.round(r.top-b.top-Math.max(0,(box.clientHeight-r.height)/2));
      // (Near either end of the chat it cannot go to the middle: that counts as there.)
      const room=off>0?box.scrollHeight-box.clientHeight-box.scrollTop:box.scrollTop;
      if(Math.abs(off)>40&&room>1){wheelBy(box,off);calm=0;}else calm=box.scrollHeight===height?calm+1:0;
      height=box.scrollHeight;await pause(250);}}
  let locating=false;
  async function locateAnimation(){let want=animHash();if(!want||locating||!target().id)return;locating=true;
    // Once: a reload, or coming back to this tab, does not do it again.
    history.replaceState(history.state,'',location.pathname+location.search);
    // It stops, saying nothing more, once the reader takes over (scrolls, presses a key, clicks, or
    // closes the card; the wheel steps here are not trusted events), opens another chat, or another
    // card takes the place of its own (an export started by a shortcut, say: that card is left as it
    // is); and after a minute in all (counted once the page is in front), saying it was not found.
    // The chat is the one the link opened, fixed here; the reading of it is stopped as well.
    const stop=new AbortController(),from=route(),chat=target();let reader=false,until=0;
    // An export going on (the link opened in this tab meanwhile) comes first: its card waits for the
    // reader's answer, and its scrolling for the pictures is not to be crossed; then it is found.
    // Another link opened meanwhile (in this tab, the same chat) is the one taken: the last one.
    // Another chat opened meanwhile: this link is dropped, and one opened there since is found next.
    while((busyFlag||notice.asking())&&route()===from)await pause(250);
    if(route()!==from){locating=false;nextLink();return;}
    const later=animHash();if(later){want=later;history.replaceState(history.state,'',location.pathname+location.search);}
    notice.say(t('side.locate.finding'),true);const own=notice.card(),mine=()=>notice.card()===own;
    const done=()=>{if(mine())notice.close();},tell=key=>{if(mine())notice.say(t(key));};
    // A click on the cards (closing one) is not the reader taking over the page.
    const byReader=e=>{if(e.isTrusted&&!e.composedPath?.().some(n=>n?.dataset?.archiveOwned==='fast-text-ask'))reader=true;},kinds=['wheel','touchstart','keydown','mousedown'];
    const left=()=>reader||route()!==from||!mine(),quit=()=>left()||(until>0&&Date.now()>until);
    const watch=setInterval(()=>{if(quit())stop.abort();},250);
    try{
      if(!want.id)return tell('side.locate.failed');
      for(let i=0;i<240&&document.visibilityState!=='visible'&&!left();i++)await pause(250);
      if(left())return done();
      kinds.forEach(k=>addEventListener(k,byReader,{capture:true,passive:true}));until=Date.now()+60000;
      // The chat on the page first; it has a scroller only when it is longer than the screen.
      for(let i=0;i<80&&!onScreen('[data-virtualized-turn],[data-turn-key]').length&&!quit();i++)await pause(250);
      if(quit())throw Error('stopped');
      const data=await api.loadConversation({...chat,fetch:window.fetch.bind(window),signal:stop.signal});
      if(quit())throw Error('stopped');
      await settled(quit);if(quit())throw Error('stopped');
      const firstId=data.messages[0]?.id,turn=id=>()=>onScreen(`[data-chatgpt-search-message-ids~="${CSS.escape(id)}"]`)[0]||null;
      let el=null;
      if(data.messages.some(m=>m.id===want.id)){
        // A link takes only the n-th animation of its kind, never another kind of the message drawn
        // before it; reaching only the message (the animation not drawn) leaves the chat there and says
        // it was not found. Without a kind (the data named none) the n-th of those the page names no
        // kind for, counted as the export counted them; the first one of the message if the page names
        // a kind for all of them.
        const block=()=>{const all=learningBlocks(want.id),kind=b=>b.getAttribute('data-conversation-learning-type')||'',same=all.filter(b=>kind(b)===want.kind);
          return same[want.nth]||(!want.kind&&!want.nth&&!same.length?all[0]:null)||null;};
        if((el=await scrollUntil(block,firstId,quit)||await scrollUntil(turn(want.id),firstId,quit)))await bringIntoView(()=>block()||turn(want.id)(),firstId,quit);
        if(el&&!left()&&!block())el=null;}
      else{
        const map=data.raw?.mapping||{},key=Object.keys(map).find(k=>map[k]?.message?.id===want.id);
        if(!key)return tell(data.raw?.mapping?'side.locate.gone':'side.locate.failed');
        // Another version: the question above it was edited (or the answer made again) after the export.
        // The chat is taken to where the two part, the message shown there; what to do next is the
        // reader's (ChatGPT's clock under an edited question shows the earlier ones).
        const shown=new Set();for(let k=data.raw.current_node;k&&map[k]&&!shown.has(k);k=map[k].parent)shown.add(k);
        let mine=key;while(map[mine]?.parent&&!shown.has(map[mine].parent))mine=map[mine].parent;
        const nowId=map[(map[map[mine]?.parent]?.children||[]).find(c=>shown.has(c))]?.message?.id;
        if(nowId&&(el=await scrollUntil(turn(nowId),firstId,quit)))await bringIntoView(turn(nowId),firstId,quit);}
      if(left()||el)return done();
      tell('side.locate.failed');}
    catch(e){if(left())done();else tell('side.locate.failed');}
    // A link opened while this one was being found is found next (its address is not left behind).
    finally{clearInterval(watch);kinds.forEach(k=>removeEventListener(k,byReader,{capture:true}));locating=false;nextLink();}}
  // A link still in the address (opened while another one was being found) is found next.
  function nextLink(){if(animHash())setTimeout(()=>{if(host.isConnected)locateAnimation().catch(()=>{});},0);}
  // After the settings are read: in another language the panel is drawn again, and only the one on
  // the page (host still connected) finds the animation, its card placed above its own buttons.
  if(resident){const go=()=>{if(host.isConnected)locateAnimation().catch(()=>{});};settings.ready.then(go,go);addEventListener('hashchange',go);}
  theme();syncSettings();
  if(again.open)openSidebar(again.view);else if(!resident)load();
})();
