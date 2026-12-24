(function mount(again={}){
  const version='1.6.0';
  // On chatgpt.com the manifest keeps this script in every tab (resident.js says so): the two
  // buttons beside the input box are always there and open the sidebar. Injected by hand (tests,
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
  // The sidebar's list is narrow: each kind's short name there (kind.*.side); the settings list has the full one.
  const kindSelect=UI.kindOptions.map(([v])=>`<option value="${v}">${esc(t(`kind.${v}.side`))}</option>`).join('');
  // The sidebar: pick messages, export them; ⚙ shows the same settings as the toolbar panel, their
  // groups folded. Its lists run on under its head and foot.
  ui.innerHTML=`<style>${UI.css}${UI.pageCss}:host([hidden]){display:none!important}</style><div class="cx sb" id="sb" lang="${I18n.tag}">
<div class="sbtop fadetop" id="sbtop"><div class="sbh"><button class="ib" id="back" title="${esc(t('side.back'))}" hidden>${icon('back')}</button><div class="logo" id="logo">${UI.mark}</div><div class="ht"><b id="sbTitle">${esc(t('side.title'))}</b><span class="vpill" data-tip="${esc(UI.TIPS.ver)}">v${version}</span></div><button class="ib" id="reload" title="${esc(t('side.reload'))}">${icon('refresh')}</button><button class="ib" id="gear" title="${esc(t('side.settings'))}">${icon('gear')}</button><button class="ib" id="close" title="${esc(t('side.close'))}">${icon('x')}</button></div>
<div class="sbf" id="sbf"><button class="fchip" id="all">${esc(t('side.all'))}</button><button class="fchip" id="mine">${esc(t('side.mine'))}</button><button class="fchip" id="answers">${esc(t('side.answers'))}</button><button class="fchip" id="invert">${esc(t('side.invert'))}</button><button class="fchip" id="none">${esc(t('side.none'))}</button></div></div>
<div class="view" id="listView"><div id="list"></div>
<div class="sbfoot fadefoot" id="sbfoot"><div class="stx" id="stx"><div id="status" role="status" aria-live="polite"></div><button id="stop" disabled title="${esc(t('side.stopTip'))}">${icon('stop')}${esc(t('side.stop'))}</button></div><textarea id="output" hidden readonly aria-label="${esc(t('side.previewLabel'))}"></textarea>
<div class="sbrow"><span id="count">${esc(t('side.count',0,0))}</span><select id="kind" aria-label="${esc(t('side.kind'))}">${kindSelect}</select><span class="opill" id="exportPill"><button id="export">${esc(t('side.export'))}</button><button class="oopen" id="obsOpen" hidden title="${esc(t('side.obsOpenTip'))}" aria-label="${esc(t('side.obsOpen'))}">${icon('ext')}<span>${esc(t('side.obsOpen'))}</span></button></span></div>
<div class="ftl"><button class="lnk" id="preview">${icon('eye')}<span>${esc(t('side.preview'))}</span></button><span class="fname" id="fname"></span><button class="lnk" id="useFolder" hidden>${esc(t('side.htmlBig'))}</button></div></div></div>
<div class="view setview" id="setView" hidden></div></div>`;
  const $=id=>ui.getElementById(id),route=()=>location.origin+location.pathname,seconds=ms=>(ms/1000).toFixed(2);
  let state=null,busyFlag=false,generation=0,controller,readRoute=null;
  // 保存到 → 直接下载: the note's folder downloaded as a ZIP, not written into the notes folder.
  const obsDownload=()=>cfg().obsSave==='download';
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
  function busy(value){busyFlag=value;for(const id of ['reload','all','mine','answers','invert','none','preview','export','kind','raw','gear'])$(id).disabled=value;placeDock();if(!value&&host.hidden&&resident&&$('status').textContent)toast($('status').textContent);$('stop').disabled=!value;ui.querySelectorAll('#list input').forEach(n=>n.disabled=value);if(!value)relocalize();}
  function assertCurrent(){if(!state)throw Error(t('err.notRead'));if(state.url!==route())throw Error(t('err.switched'));if(streaming())throw Error(t('err.streaming'));const leaf=lastMessage();if(leaf&&state.leaf&&leaf!==state.leaf&&!state.messages.some(m=>m.id===leaf))throw Object.assign(Error(t('err.branchChanged')),{reread:true});controller?.signal.throwIfAborted();}
  function ids(){return [...ui.querySelectorAll('#list input:checked')].map(n=>n.dataset.messageId);}
  async function load(){controller?.abort();controller=new AbortController();const current=++generation,url=route(),leaf=lastMessage(),where=target();readRoute=url;state=null;obsidianState();busy(true);$('list').replaceChildren();$('output').hidden=true;$('status').textContent=t('status.reading');const start=performance.now(),sandbox=startSandbox();try{
    if(!where.id)throw Error(t('err.openChat'));
    if(streaming()){readRoute=null;throw Error(t('err.streaming'));}// read again once the answer is finished
    const data=await api.loadConversation({...where,leafId:leaf,fetch:window.fetch.bind(window),signal:controller.signal,onProgress:p=>$('status').textContent=t('status.readingHistory',p.messages)});
    if(current!==generation||url!==route())throw Error(t('err.switchedWhileReading'));
    state={...data,url,leaf,conversationId:where.share?data.conversationId:where.id,timings:{readMs:performance.now()-start}};
    state.timings.render=await renderStatic(data.messages,sandbox);state.timings.renderMs=performance.now()-start-state.timings.readMs;
    $('list').append(...data.messages.map(messageRow));if(pending){pick(pending);pending=null;}else for(const id of chips)$(id).classList.toggle('on',id==='all');counted();syncSettings();
    $('status').textContent=t('status.read',data.messages.length,seconds(state.timings.readMs))+staleNotice();redrawCards();
  }catch(e){if(current===generation){fail(e.message);counted();}}finally{sandbox?.client.close();if(current===generation)busy(false);}}
  // Created before the conversation is read so the sandbox page, fonts and
  // canvas are ready by the time the cards are drawn.
  function startSandbox(){if(!dilRender||globalThis.ChatExportDilEvaluate)return null;try{
    const client=dilRender.sandboxClient(document,chrome.runtime.getURL('sandbox.html'));
    return {client,warm:client.warmup().catch(e=>({error:e.message}))};
  }catch{return null;}}
  // Executes each message's compiled UI program in the sandbox page at its
  // default state, recovering text that fallbackMarkdown omits ({#each}, values).
  // The folded pictures of a gallery in the answer's text are not in the HTML export that shows three (dropFolded),
  // and no card draws them: they are not downloaded for the cards either (2026-12-08: 18 of 44 in one answer). Which
  // they are is known from the answer's parts, so those are worked out first, without drawing. Any other export
  // fetches them when it is made (build).
  async function foldedEarlyHtml(m,dil,evaluate){const none=new Set();if(cfg().exportKind!=='html'||cfg().htmlGallery!=='shown'||uiImageUrls(m).length<4||!evaluate)return none;
    try{const parts=dilRender.segments(await evaluate(dil)),text=kind=>parts.filter(s=>(s.kind==='card')===kind).map(s=>cardMd(s.tree)).join('\n\n'),inCards=text(true);
      // A gallery is a line of three or more pictures and nothing else (dil-render, image-group); its fourth and later
      // are folded. One that also stands elsewhere in the answer, or in a card, is still wanted.
      const gallery=/!\[([^\]]*)\|200\]\(([^)\s]+)\)/g,out=new Set(),kept=[inCards];
      for(const line of text(false).split('\n')){const found=[...line.matchAll(gallery)];
        if(found.length<3||line.replace(gallery,'').trim()){kept.push(line);continue;}
        found.forEach((f,k)=>k<3?kept.push(f[2]):out.add(f[2]));}
      const rest=kept.join('\n'),prose=kept.slice(1).join('\n');
      // A card's gallery folds its fourth and later too (dil-render, image-group; 1.3.85): known from the data, whatever tab it is under.
      return new Set([...[...out].filter(u=>!rest.includes(u)),...api.dilFoldedUrls(dil).filter(u=>!prose.includes(u))]);}catch(e){if(e?.name==='AbortError')throw e;return none;}}
  async function renderStatic(messages,sandbox){const started=performance.now(),targets=messages.filter(m=>m.dil?.code),charted=messages.filter(undrawnCharts),round=v=>Math.round(v);
    if(!targets.length&&!charted.length||!dilRender)return {uiMessages:targets.length};
    $('status').textContent=t('status.rendering',targets.length+charted.length);
    const client=sandbox?.client,evaluate=globalThis.ChatExportDilEvaluate||client,snapshot=globalThis.ChatExportDilSnapshot||client?.snapshot,preview=globalThis.ChatExportAppBlockPreview||client?.appblock,toMd=cardMd;
    // All messages go to the sandbox at once; cards within a message are also drawn in parallel.
    await Promise.all([...charted.map(m=>snapshot&&drawCharts(m,snapshot)),...targets.map(async m=>{const sent=performance.now();
      // Widgets (code blocks, charts) resolve from the message's content references.
      const dil={...m.dil,contentReferences:m.contentReferences};
      // Cards are drawn to PNG in the sandbox; if that fails, text alone is kept.
      // Their search images are downloaded first (the sandbox cannot fetch them) and drawn in.
      // The pictures are kept on the message, so a card drawn again later does not download them again.
      const cards=(async()=>{try{let picturesMs=0;try{dil.images=m.cardPictures=await pictures(m,await foldedEarly(m,dil,evaluate));}catch(e){if(e?.name==='AbortError')throw e;}finally{picturesMs=round(performance.now()-sent);}const result=await snapshot(dil);applySnapshot(m,result);m.renderTimings={...result.timings,picturesMs,roundTripMs:round(performance.now()-sent)};}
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
    })]);
    // The warm-up is only told here if it has answered: it is not waited for. When it never answered, waiting
    // ran to the sandbox's 8 s limit with every card already drawn (2026-12-08: cards drawn in 3.0 s, 7.2 s in all).
    const allMs=round(performance.now()-started);return {uiMessages:targets.length,allMs,wallMs:round(performance.now()-started),sandboxLoadMs:client?.stats.loadMs??null,warmup:sandbox?await Promise.race([sandbox.warm,Promise.resolve({pending:true})]):null,
      messages:targets.map(m=>({id:m.id,...(m.renderTimings||{}),...(m.renderError?{error:m.renderError}:{})}))};}
  // A chart in a plain answer (fast-text inserts) is drawn as a card's is: its message has no program, so a
  // one-line one that names the widget is run. A chart that cannot be drawn stays the table it is in the text.
  const undrawnCharts=m=>(m.inserts||[]).some(i=>i.kind==='chart'&&!i.card&&(i.tries||0)<3);
  async function drawCharts(m,snapshot){await Promise.all(m.inserts.filter(i=>i.kind==='chart'&&!i.card).map(async i=>{i.tries=(i.tries||0)+1;
    try{const result=await snapshot({code:'DIL.render(__dil.jsx("__chatgptClientDefinedWidget",{"invocationId":"w"}))',constants:{},appData:{},requiredComponents:[],clientDefinedWidgets:{w:{refIndex:0}},contentReferences:[m.contentReferences[i.refIndex]]});
      const s=result.segments.find(s=>s.kind==='card');i.card=s?.card||null;i.cardError=s?.cardError||s?.error;}
    catch(e){i.cardError=e?.message||String(e);}}));}
  // What the fallback text leaves out, folded under it: quizzes and images from the card data, then the card's other words.
  const rescueMd=r=>{if(!r)return null;const body=[r.tree?cardMd(r.tree).trim():'',r.words.map(w=>`- ${w}`).join('\n')].filter(Boolean).join('\n\n');return body||null;};
  // What ChatGPT keeps folded (a card's words, its other states, the rest of a row of pictures) in generic
  // Markdown goes by Markdown 写法 (Settings.layout): open in basic, in a box that always shows in GitHub's. Obsidian's own
  // Markdown and the PDF (which opens them) keep Obsidian's folded notes.
  const layoutOf=dialect=>dialect==='generic'?(cfg().profile==='basic'?'open':'box'):'fold';
  const quoted=text=>text.split('\n').map(l=>l?`> ${l}`:'>').join('\n');
  const aside=(title,body,layout)=>layout==='open'?`#### ${title}\n\n${body}`:layout==='box'?`> [!NOTE]\n${quoted(`**${title}**\n\n${body}`)}`:`> [!note]- ${title}\n${quoted(body)}`;
  const cardMd=(tree,beside)=>dilRender.toMarkdown(tree,{...beside,widget:id=>`\u0000APPBLOCK:${id}\u0000`});
  function applySnapshot(m,result){m.pictureBoxes=result.shown||null;m.segments=result.segments.map(s=>({kind:s.kind,tree:s.tree,md:cardMd(s.tree),png:s.png,width:s.width,height:s.height,error:s.error,card:s.card||null,cardError:s.cardError,list:s.kind==='card'?pictureListOf(s.tree):null}));m.staticMd=m.segments.map(s=>s.md).filter(Boolean).join('\n\n');m.variants=result.variants||[];m.unknownComponents=dilRender?.unknownComponents?.(m.segments.map(s=>s.tree))||[];}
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
  const mergeSegments=(old,next)=>!old||old.length!==next.length||old.some((s,i)=>s.kind!==next[i].kind)?next:next.map((s,i)=>s.kind==='card'&&!s.png&&old[i].png&&sameCard(s,old[i])?{...s,png:old[i].png,width:old[i].width,height:old[i].height,card:old[i].card,cardError:old[i].cardError,error:undefined}:s);
  const failedCards=m=>!m.renderError&&(m.redraws||0)<3&&(m.segments?m.segments.some(s=>s.kind==='card'&&!s.png&&s.error):!!m.drawError);
  let redrawing=null;
  function redrawCards(only=null){if(redrawing)return redrawing;const owner=state,todo=(state?.messages||[]).filter(m=>(m.dil?.code&&failedCards(m)||undrawnCharts(m))&&(!only||only.includes(m.id)));
    if(!todo.length||!dilRender||document.visibilityState!=='visible')return Promise.resolve(0);
    redrawing=(async()=>{const sandbox=startSandbox(),snapshot=globalThis.ChatExportDilSnapshot||sandbox?.client?.snapshot;let fixed=0;try{if(!snapshot)return 0;
      for(const m of todo){if(state!==owner||document.visibilityState!=='visible')break;if(undrawnCharts(m)){await drawCharts(m,snapshot);if(!undrawnCharts(m))fixed++;continue;}m.redraws=(m.redraws||0)+1;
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
  const mapCanvases=id=>`[data-dil-message-id="${String(id).replace(/["\\]/g,'\\$&')}"] canvas.mapboxgl-canvas`,mapsOf=id=>onScreen(mapCanvases(id));
  // ChatGPT keeps only the turns near the screen on the page, and a map's turn may not be there. Such a map is
  // copied from the hidden iframe, with the animations (frameShots, mapKept), and the chat the reader sees is
  // not scrolled (main 1.3.52; the Markdown branch scrolled it a screen at a time until 1.3.107).
  const mapKept=new Map();
  async function captureMaps(m,assets,warnings,html=false,obsidian=false){
    const order=[...new Set([...m.md.matchAll(mapLink)].map(x=>x[1]))];if(!order.length)return;
    const canvases=mapsOf(m.id),kept=mapKept.get(String(m.id))||[];
    const shots=canvases.length?await mapShots(canvases):[],paths=new Map();let n=0;
    for(const [k,index] of order.entries()){const blob=shots[k]||kept[k];
      if(blob){const path=`assets/map-${safeName(m.id)}-${++n}.jpg`;assets.push({path,blob,messageId:m.id,kind:'map-image'});paths.set(index,path);}
      else warnings.push(`${m.id}: ${t('warn.mapNotCaptured',canvases.length?t('warn.mapNotDrawn'):t('warn.mapNotFound'))}`);}
    // The HTML export keeps the map:<refIndex> links and draws the map itself, over this picture.
    if(html){m.mapImages=Object.fromEntries(paths);return;}
    m.md=squeeze(m.md.replace(mapLink,(x,index)=>paths.has(index)?(obsidian?x.replace(/^!\[([^\]]*)\]/,(y,alt)=>`![${sized(alt,COLUMN)}]`):x).replace(`map:${index}`,paths.get(index)):''));
    // Obsidian (1.3.111): under a map's picture its places are folded, as the HTML has them (closed until asked for); the
    // line naming them is the fold's title. Where the picture is missing the list stays open: it is all there is.
    if(obsidian)for(const path of paths.values()){const at=path.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
      m.md=m.md.replace(new RegExp(`(?:^(📍 [^\\n]*)\\n\\n)?(!\\[[^\\]\\n]*\\]\\(${at}\\))\\n\\n((?:- [^\\n]*(?:\\n(?:  |- )[^\\n]*)*))`,'m'),
        (x,title,picture,list)=>`${picture}\n\n${aside(title||`📍 ${t('dil.mapPlaces',list.split('\n').filter(l=>l.startsWith('- ')).length)}`,list,'fold')}`);}}
  // ChatGPT's ready-made learning animations (learning_viz) are drawn by the page itself; the message
  // holds only their name. One picture of each, as it is on the page now, is copied: the page
  // elements with their computed styles, drawn through an SVG foreignObject. No slider is moved.
  // learning:w<id> is one of ChatGPT's own widgets (scores, a stock chart…), found and copied the same way.
  const learningLink=/!\[[^\]]*\]\(learning:(\d+|w[\w-]+)\)/g;
  // m.charts: ChatGPT's own charts in the answer, which the HTML export also looks for on the page (chartEls).
  // A widget that is a frame from another site (a YouTube video) is never kept: neither a copy nor a picture can
  // show it, and its place gets the placeholder. One that is not on the page is therefore not looked for: the hidden
  // frame was opened and waited 5 s for it (2026-12-08, 6 of 20 s). One that is on the page is seen as empty, as before.
  const NEVER_KEPT=new Set(['AsyncVideo']),neverKept=new Map();
  const neverCount=m=>[...new Set([...String(m.md||'').matchAll(learningLink)].map(x=>x[1]))].filter(i=>NEVER_KEPT.has(m.dil?.appData?.opGenui?.componentResults?.[i.slice(1)]?.componentName)).length;
  const learningCount=m=>new Set([...String(m.md||'').matchAll(learningLink)].map(x=>x[1])).size+(m.charts||0)+(m.inner?.items.length||0);
  // A message's animations on the page, in order. A card's message is marked data-dil-message-id; a plain reply data-response-body.
  // ChatGPT's own widgets carry no mark on the page. The parts of an answer stand there in the order
  // they have in its card tree, one element each (2026-12-03: four answers, 8 to 23 parts, all agreed):
  // when the two counts agree, a widget is the element at its place; when they do not, it is not
  // looked for (no picture, as for one not found). Only widgets standing in the answer itself, not
  // inside a card.
  const widgetHosts=new Map(),widgetKind=new WeakMap(),widgetWhy=new Map();
  const noteWidgets=messages=>{widgetHosts.clear();widgetWhy.clear();chartHosts.clear();innerHosts.clear();for(const m of messages){if(m.charts)chartHosts.set(String(m.id),m.charts);const tops=topsOf(m);if(tops.some(t=>t.widget))widgetHosts.set(String(m.id),tops);if(m.inner)innerHosts.set(String(m.id),{items:m.inner,after:m.charts||0,tops});}};
  // Where the two counts differ (a source mark the answer holds as a part of its own and the page puts inside
  // a paragraph, 2026-12-04: a score board was not found), the parts are matched by their kind instead: the
  // page marks each element with its part's kind (data-d-component; data-d-inline on one set in a line), and
  // the longest run of parts and elements of the same kind in the same order is taken. A widget, which may be
  // marked as any kind, is the element left between its matched neighbours, when exactly as many are left
  // there as widgets stand there.
  const INLINE_PARTS=new Set(['#text','bold','italic','code','link','strike','strikethrough','underline','math','badge','icon','cite','favicon','label']);
  const topsOf=m=>(m.segments||[]).flatMap(s=>s.kind==='md'?(s.tree?.children||[]):[s.tree]).map(n=>({type:n&&typeof n==='object'?String(n.type):'#text',widget:n?.type==='native-widget'}));
  const placeTops=(root,tops)=>{const kids=[...root.children];if(kids.length===tops.length)return kids;
    const inl=k=>k.hasAttribute('data-d-inline'),same=(t,k)=>!t.widget&&(INLINE_PARTS.has(t.type)?inl(k):!inl(k)&&t.type===k.getAttribute('data-d-component'));
    const n=tops.length,m=kids.length,L=Array.from({length:n+1},()=>new Array(m+1).fill(0));
    for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)L[i][j]=same(tops[i],kids[j])?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
    const at=new Array(n).fill(-1);for(let i=0,j=0;i<n&&j<m;){if(same(tops[i],kids[j])){at[i]=j;i++;j++;}else if(L[i+1][j]>=L[i][j+1])i++;else j++;}
    const out=at.map(j=>j<0?null:kids[j]);
    for(let i=0;i<n;i++){if(!tops[i].widget||out[i])continue;let a=i-1;while(a>=0&&at[a]<0)a--;let b=i+1;while(b<n&&at[b]<0)b++;
      const between=tops.slice(a+1,b),free=kids.slice(a<0?0:at[a]+1,b<n?at[b]:m).filter(k=>!inl(k));
      if(between.some(t=>!t.widget&&!INLINE_PARTS.has(t.type))||free.length!==between.filter(t=>t.widget).length)continue;
      let f=0;between.forEach((t,k)=>{if(t.widget)out[a+1+k]=free[f++];});}
    return out;};
  const widgetEls=(id,all)=>{const tops=widgetHosts.get(String(id));if(!tops)return [];
    for(const root of all(`[data-dil-message-id="${String(id).replace(/["\\]/g,'\\$&')}"]`)){const els=placeTops(root,tops),own=tops.map((t,i)=>t.widget?els[i]:null);if(tops.some((t,i)=>t.widget&&!els[i])){widgetWhy.set(String(id),`answer ${tops.map(t=>t.widget?'WIDGET':t.type).join(',')} page ${[...root.children].map(k=>(k.getAttribute('data-d-component')||k.tagName.toLowerCase())+(k.hasAttribute('data-d-inline')?'~':'')).join(',')}`);continue;}widgetWhy.delete(String(id));
      return own.filter(el=>el&&(widgetKind.set(el,'widget'),true));}
    return [];};
  // ChatGPT's own charts (bars, lines, a pie…) are drawn by its page from the answer's numbers. Each stands
  // in an element marked data-client-defined-widget, around one marked as a chart (2026-12-04: nine of
  // nine in one answer, each an SVG). The n-th on the page is the n-th in the answer, when the two counts
  // agree; when they do not, none is looked for and the export draws them from the numbers, as before.
  const chartHosts=new Map(),chartAt=new WeakMap(),chartTries=new WeakMap();
  const chartEls=(id,all)=>{const n=chartHosts.get(String(id));if(!n)return [];
    const els=inOrder(all(`[data-dil-message-id="${String(id).replace(/["\\]/g,'\\$&')}"] [data-client-defined-widget]`).filter(el=>el.querySelector('[data-w-component="chart"],[data-w-component="pie-chart"]')));
    if(els.length!==n)return [];els.forEach((el,i)=>{widgetKind.set(el,'chart');chartAt.set(el,i);extraAt.set(el,i);});return els;};
  // ChatGPT's own widgets inside a card (m.inner, innerParts): the page has one element for each part of a
  // card, marked data-d-component (2026-12-04: grid, grid-item, then the clock's own card). From the card's
  // element the widget's way is gone down, a step only where the page has as many marked parts as the card
  // has; the last step may be the one element in its place. One not found that way is not looked for.
  // They are numbered after the answer's charts, in the same list (list.charts).
  const innerHosts=new Map(),extraAt=new WeakMap();
  const innerParts=segments=>{const out=[];let top=0;for(const s of segments||[]){if(s.kind==='md'){top+=(s.tree?.children||[]).length;continue;}
    for(const w of dilRender.innerWidgets?.(s.tree)||[])out.push({top,path:w.path,id:w.node.props?.id});top++;}return {tops:top,items:out};};
  const partsIn=el=>[...el.querySelectorAll('[data-d-component]')].filter(d=>{const up=d.parentElement.closest('[data-d-component]');return !up||up===el||!el.contains(up);});
  const innerEls=(id,all)=>{const host=innerHosts.get(String(id));if(!host)return [];const out=[];
    for(const root of all(`[data-dil-message-id="${String(id).replace(/["\\]/g,'\\$&')}"]`)){const kids=placeTops(root,host.tops);
      host.items.items.forEach((w,n)=>{let el=kids[w.top];
        w.path.forEach(([i,count],step)=>{if(!el)return;const parts=partsIn(el);el=parts.length===count?parts[i]:step===w.path.length-1&&count===1?(el.children.length===1?el.firstElementChild:el):null;});
        if(el){widgetKind.set(el,'widget');extraAt.set(el,host.after+n);out.push(el);}});
      if(out.length)break;}
    return out;};
  const extraEls=(id,all)=>[...chartEls(id,all),...innerEls(id,all)];
  const kindOf=b=>widgetKind.get(b)||b.getAttribute('data-conversation-learning-type');
  // A message's charts are kept by their own number (list.charts), apart from the places of its animations
  // and widgets: a chart drawn a moment after a widget of the same answer moved that widget's place by one,
  // and the chart was passed over (2026-12-04, the last answer of a chat taken from the iframe). One not
  // drawn yet (no SVG) is left for the next look.
  // A chart is taken once its drawing has stopped changing (looked at twice, a quarter of a second apart, all
  // the charts of the answer at once): one taken as it came onto the page had other axis marks than the page
  // showed a moment later ($100 to $240 for $125 to $225, 2026-12-04).
  const drawingOf=b=>[...b.querySelectorAll('svg')].map(el=>el.outerHTML).join(''),covered=b=>[...b.querySelectorAll('clipPath>rect')].some(el=>parseFloat(el.getAttribute('width'))===0||parseFloat(el.getAttribute('height'))===0);
  // list.why: for one not kept, where it stopped (its drawing still changing, still covered, could not be
  // kept as HTML): written into the HTML export on the answer (data-not-kept), for whoever looks into it.
  const takeCharts=async(id,list,all,near)=>{const kept=list.charts||(list.charts=[]),why=list.why||(list.why=[]);let any=false;
    const drawing=b=>b.querySelector('svg')?.outerHTML||'',open=extraEls(id,all).filter(b=>!got(kept[extraAt.get(b)])&&(chartAt.has(b)?drawing(b):b.getBoundingClientRect().height>0)&&(!near||near(b)));if(!open.length)return false;
    const was=open.map(drawing);await pause(250);
    for(const [i,b] of open.entries()){const n=extraAt.get(b);if(!b.isConnected){why[n]='gone';continue;}
      if(chartAt.has(b)&&(drawing(b)!==was[i]||covered(b))){why[n]=covered(b)?'covered':'changing';continue;}
      let shot=null,failed='';try{shot=await learningShot(b);}catch(e){failed=String(e?.message||e).slice(0,60);}
      if(shot){kept[n]=shot;any=true;}why[n]=shot?.frozen?'':shot?'not-html':`failed ${failed}`.trim();}
    return any;};
  const haveIn=(id,list)=>gotIn(list)+Math.max(0,(neverKept.get(String(id))||0)-(list||[]).filter(s=>s?.empty&&!s.blank).length);
  const gotIn=list=>(list||[]).filter(got).length+(list?.charts||[]).filter(got).length;
  const inOrder=list=>list.length<2?list:[...list].sort((a,b)=>a===b?0:a.compareDocumentPosition(b)&4?-1:1);
  const learningBlocks=id=>{const own=widgetEls(id,onScreen);id=String(id).replace(/["\\]/g,'\\$&');return inOrder([...new Set([...onScreen(['data-dil-message-id','data-response-body','data-chatgpt-selection-message-id'].map(a=>`[${a}="${id}"] [data-learning-block="true"]`).join(',')),...own])]);};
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
  // Since 1.3.9 the animations not on the page are looked for first without scrolling: the same chat is
  // loaded in an iframe of this page that cannot be seen and is very tall, so ChatGPT takes every turn
  // in it to be on the screen and draws them all (the older turns come by themselves, the newest
  // first, ten about every 0.6 s; an 82-message chat with 10 animations took 9.7 s, 2026-12-01), and
  // the pictures are copied from there. The chat the reader is looking at does not move. What the
  // iframe does not give (and everything, when it is not used) is found by scrolling, as before.
  //
  // THE LIMIT. To ChatGPT's servers the iframe is the reader's browser opening the same chat once
  // more: about fifty requests, most of them answered from the browser's cache. One export adds what
  // opening one more tab adds. Dozens in a row would not look like a person any more. Nobody has shown
  // that OpenAI slows down, limits or closes an account for that, and nobody has shown that it does
  // not; so this is kept on the careful side: at most FRAME_LIMIT uses of the iframe in FRAME_WINDOW,
  // counted over all tabs of this browser profile (chrome.storage.local), and after that the pictures
  // are found by scrolling again, which a person has to keep in front and which is slow by itself.
  // Nothing is told to the reader during the export; the export is the same, only slower (the
  // settings show how many uses are left). The limit is the exporter's own, not a quota OpenAI gives.
  // The numbers and the count are in settings.js (FRAME_LIMIT, FRAME_WINDOW, frameUses): the 10
  // minutes start at the first use, and all uses come back together when they are over.
  const {LIMIT:FRAME_LIMIT,KEY:FRAME_KEY}=Settings.frame;
  const frameArea=(()=>{try{return chrome.storage?.local||null;}catch{return null;}})();
  // One use is counted when it starts. Without chrome.storage (tests, the live bundle) there is no
  // count over the tabs, so the iframe is not used. Reading the count and adding to it is one step
  // for all ChatGPT tabs of a window kind (a lock of the page's origin): tabs asking in the same
  // instant were otherwise all let through on the same count. A normal and an incognito window do not
  // share the lock but write the one count: each time those two ask in the same instant, both are let
  // through and one of the two times is lost (so more than 5 can pass if that keeps happening).
  // 免滚动截图不限次数 (frameNoLimit, off by default, asked twice before it goes on) takes the limit
  // away: nothing is counted then.
  // still(): the export still wants it (in front, not skipped or stopped, the same chat). Looked at
  // again once the lock is had, before the use is counted: the wait for the lock can be long enough
  // for the tab to go to the background, where an iframe would be opened and a use spent for little.
  async function frameAllowed(still){if(!frameArea)return false;if(cfg().frameNoLimit)return true;
    const ask=async()=>{if(!still())return false;const now=Date.now(),{times}=Settings.frame.uses((await frameArea.get(FRAME_KEY))?.[FRAME_KEY],now);
      if(times.length>=FRAME_LIMIT||!still())return false;await frameArea.set({[FRAME_KEY]:[...times,now]});return true;};
    try{return navigator.locks?.request?await navigator.locks.request('chat-export-frame-shots',ask):await ask();}catch{return false;}}
  // The animations of the messages in want that have no picture yet in shots, copied from the iframe.
  // stop(): the reader skipped, another chat was opened, or the export was stopped. It ends when all
  // are copied, when nothing has changed in the iframe for 5 seconds (no turn for 10 at the start), or
  // after 90 seconds. The number of animations wanted comes from the chat as read, never from "the
  // page has stopped changing": the oldest turn comes last.
  // maps: the messages whose map is not on the page (id → how many), read from the iframe the same way
  // (mapKept; captureMaps uses them). ChatGPT keeps only the turns near the screen in the page, each whole:
  // a map is there when its answer is, however far off the screen, and not at all otherwise; in the iframe
  // every turn is (2026-12-05: page at the top, no map in it; in the iframe the map was drawn 5 s in).
  async function frameShots(want,shots,done,pending,stop,told,maps){
    const f=document.createElement('iframe');f.dataset.archiveOwned='fast-text-frame';
    // Out of sight by its place and opacity, not visibility:hidden: every element inside would
    // inherit that, and the copies take each element's own visibility (a number's hidden digits, kept
    // by ChatGPT for its width, came out under each value, 2026-12-01).
    f.style.cssText='position:fixed;left:-20000px;top:0;width:1000px;height:3000px;border:0;opacity:0;pointer-events:none';
    f.setAttribute('aria-hidden','true');f.tabIndex=-1;f.inert=true;
    // ChatGPT puts the caret in its message box when it loads, in the iframe too: about 1.5 s in, the
    // reader's own message box lost the keyboard (inert and tabIndex do not stop it). Whatever had
    // the keyboard gets it back at once: on the iframe's own focus events, on this window losing the
    // keyboard, and by a look every 50 ms. Only page events and elements are used, which the
    // extension's world shares with the page (the iframe's own functions cannot be changed from here).
    // What has the keyboard is noted the moment it changes (focusin), not only at each look: the
    // reader going to another box just before the iframe took the keyboard was put back in the old one.
    const deep=()=>{let a=document.activeElement;while(a?.shadowRoot?.activeElement)a=a.shadowRoot.activeElement;return a;};
    let had=deep(),seen=null;
    const onFocus=()=>{if(document.activeElement!==f)had=deep();};
    const back=()=>{if(document.activeElement!==f)return;if(had&&had!==document.body&&had.isConnected)try{had.focus({preventScroll:true});}catch{}if(document.activeElement===f)f.blur();};
    const onBlur=()=>setTimeout(back,0);
    const guard=setInterval(()=>{if(document.activeElement===f)back();else had=deep();
      let d=null;try{d=f.contentDocument;}catch{}if(d&&d!==seen){seen=d;d.addEventListener('focusin',back,true);}},50);
    addEventListener('blur',onBlur);document.addEventListener('focusin',onFocus,true);
    // Only what is rendered, as on the page itself (onScreen): ChatGPT can keep a hidden copy of a
    // chat's messages in the page (a project chat does), and its animations, counted in, moved the
    // places of the real ones by one, so a picture that was taken went out as a placeholder.
    const all=selector=>{try{return [...(f.contentDocument?.querySelectorAll(selector)||[])].filter(rendered);}catch{return [];}};
    const blocks=id=>{const own=widgetEls(id,all);id=String(id).replace(/["\\]/g,'\\$&');return inOrder([...new Set([...all(['data-dil-message-id','data-response-body','data-chatgpt-selection-message-id'].map(a=>`[${a}="${id}"] [data-learning-block="true"]`).join(',')),...own])]);};
    const turns=()=>all('[data-chatgpt-search-message-ids]').length;
    // The chat is taller than the iframe: the iframe is made as tall as the chat (at most 8 times).
    const scroller=()=>{try{const d=f.contentDocument,w=f.contentWindow;let n=d?.querySelector('[data-virtualized-turn],[data-turn-key]');
      for(;n&&n!==d.body;n=n.parentElement)if(/(auto|scroll)/.test(w.getComputedStyle(n).overflowY)&&n.scrollHeight>n.clientHeight+1)return n;}catch{}return null;};
    let aim=true,steps=0;const gone=new Set();
    // Where the iframe's time goes, for the run record (1.3.71): when the turn aimed at, the map's canvas and the last
    // picture came; the loop's own work (ours: pictures, charts, the rest), and how long its 100 ms rests ran over (held:
    // the thread was ChatGPT's).
    let mapSeen=0,mapAt=0,began=0;const mapTimes=[];const T={turn:0,canvas:0,shot:0,loops:0,ours:0,shots:0,charts:0,held:0};
    try{f.src=location.pathname;document.body.append(f);
      const t0=began=performance.now(),mapWait=new Map();let state='',changed=t0,grown=0,up=false;
      // Aimed (1.3.63): the iframe is 3000 px tall, so ChatGPT draws only the turns near its screen, and it is
      // scrolled to each message still wanted, the last in the chat first (it opens at the end). Before, it was
      // made as tall as the chat and ChatGPT drew every turn: in a chat of ten long answers that held the page's
      // thread for 27 of 31 s and a weather widget was drawn 18 s in; scrolled to, it was drawn 8 s in
      // (2026-12-07). A message reached is left when nothing has changed for 5 s, as before. When the way to a
      // message cannot be found (no turn's place known, or the scroll does not move), the old way takes over.
      let cur=null,since=0,stepped=0,lost=0,inside=0,stuck=null,jumped=null;
      const short=id=>haveIn(id,shots.get(id))<(want.get(id)||0)||(mapKept.get(id)||[]).filter(Boolean).length<(maps?.get(id)||0);
      for(;;){if(stop())return;const loopAt=performance.now();T.loops++;
        for(const id of want.keys()){const list=shots.get(id)||[];shots.set(id,list);
          // Each place is noted as it is seen, with its kind and no picture yet, as the page itself
          // does (take): one still a preview, or whose picture fails, otherwise left no place, and the
          // export gave it the picture of the next one of its kind.
          for(const [i,b] of blocks(id).entries()){if(stop())return;if(got(list[i]))continue;
          // Its kind can come after the place is first seen (a preview without one): it is noted
          // whenever it is read while there is no picture, or the export passed this place over.
            const kind=kindOf(b);if(!list[i])list[i]={kind,blob:null};else if(kind)list[i].kind=kind;if(pending(b))continue;
            let blob=null;const a=performance.now();try{blob=await learningShot(b);}catch{}T.shots+=performance.now()-a;if(blob?.empty)list[i]={kind,blob:null,...blob};else if(blob){list[i]=shotOf(kind,blob);T.shot=performance.now();told();}}
          if(stop())return;const c=performance.now(),more=await takeCharts(id,list,all);T.charts+=performance.now()-c;if(more){T.shot=performance.now();told();}}
        for(const [id,n] of maps||[]){if(stop())return;if((mapKept.get(id)||[]).filter(Boolean).length>=n)continue;
          if(!T.canvas&&all(mapCanvases(id)).length>=n)T.canvas=performance.now();
          const found=all(mapCanvases(id));if(found.length<n)continue;const got=await mapShots(found);if(got.filter(Boolean).length<n)continue;
          // A map just loaded has its ground and no streets yet (2026-12-05: ground at 3.8 s, streets from 5.3 s,
          // the same from 6.8 s on; the first export took the ground alone). It is kept once its pictures have
          // been the same for 2 s, or 8 s after it was first seen.
          const sig=got.map(b=>b?b.size:0).join(),w=mapWait.get(id),at=performance.now();
          if(!mapSeen)mapSeen=at;
          if(!w||w.sig!==sig){mapWait.set(id,{sig,since:at,first:w?.first??at});if(!w||at-w.first<8000)continue;}else if(at-w.since<2000)continue;
          mapKept.set(id,got);mapAt=performance.now();mapTimes.push(Math.round((mapAt-began)/100)/10);told();}
        if(!up&&turns()){up=true;runTimes['frame-up']=Math.round((performance.now()-t0)/100)/10;}
        if(done())return;
        const now=performance.now(),s=`${all('canvas.mapboxgl-canvas').length}:${turns()}:${all('[data-learning-block="true"]').length}:${all('[data-client-defined-widget] svg').length}:${all('[data-d-component]').length}:${f.style.height}`;if(s!==state){state=s;changed=now;}
        if(now-t0>90000)return;
        const box=turns()?scroller():null;
        if(aim&&box){
          // Going on to the next map while one is only waited for (its 2 s of no change) was tried (1.3.83B) and taken out:
          // ChatGPT stops drawing the map left, all three were gone back to, and the iframe took 26.1 s for 17.5 (2026-12-10).
          const left=[...new Set([...want.keys(),...(maps?.keys()||[])])].filter(id=>!gone.has(id)&&short(id)).sort((a,b)=>(messageOrder().get(b)??-1)-(messageOrder().get(a)??-1));
          if(!left.length)return;
          if(cur!==left[0]){cur=left[0];since=0;inside=0;}
          const el=all(`[data-chatgpt-search-message-ids~="${String(cur).replace(/["\\]/g,'\\$&')}"]`)[0]?.closest('[data-turn-key]');
          if(el&&!T.turn)T.turn=now;
          if(el){const dy=Math.round(el.getBoundingClientRect().top-box.getBoundingClientRect().top);
            if(!since){since=changed=now;if(Math.abs(dy)>8){wheelBy(box,dy);stepped=now;}}
            // The turn moved off as the ones above it were drawn: put back, once a second at most.
            else if(Math.abs(dy)>box.clientHeight&&now-stepped>1000){wheelBy(box,dy);stepped=now;}
            else if(now-Math.max(changed,since)>5000)gone.add(cur);}
          else if(now-stepped>350){since=0;const here=all('[data-turn-key]').map(turnIndex).filter(i=>i>=0),to=messageOrder().get(cur);
            if(to==null||!here.length){if(now-(lost||(lost=now))>3000)aim=false;}
            else{lost=0;const dir=to<Math.min(...here)?-1:to>Math.max(...here)?1:0;
              // Its place is between turns that are there and it is not: it is not shown (3 s, then the next).
              if(!dir){if(now-(inside||(inside=now))>3000)gone.add(cur);}
              else{inside=0;const top=box.scrollTop,high=box.scrollHeight;
                if(stuck&&stuck.top===top&&stuck.high===high){if(now-stuck.since>4000)aim=false;}else stuck={top,high,since:now};
                // The first move to a message goes straight to where it should be, by its place among the chat's
                // messages (1.3.72): screen by screen, three steps took 3.1 s of an 11 s iframe, ChatGPT drawing
                // every turn passed on the way (2026-12-08). The steps after it are a screen each and put it right.
                const far=jumped===cur?0:Math.round((to+.5)/Math.max(1,messageOrder().size)*high-box.clientHeight/2-top);jumped=cur;
                wheelBy(box,Math.sign(far)===dir&&Math.abs(far)>box.clientHeight?far:dir*Math.round(box.clientHeight*.8));stepped=now;if(++steps>300)aim=false;}}}
          if(!aim){f.style.height='40000px';changed=now;}}
        else{if(now-changed>(turns()?5000:10000))return;
          if(box&&grown<8){grown++;f.style.height=`${Math.min(400000,box.scrollHeight+(f.offsetHeight-box.clientHeight)+2000)}px`;}}
        {const a=performance.now();T.ours+=a-loopAt;await pause(100);T.held+=Math.max(0,performance.now()-a-100);}}}
    finally{if(began){const s=x=>x?Math.round((x-began)/100)/10:'-',d=x=>Math.round(x/100)/10;shotRun+=` t turn ${s(T.turn)} canvas ${s(T.canvas)} shot ${s(T.shot)} loops ${T.loops} ours ${d(T.ours)} (shots ${d(T.shots)} charts ${d(T.charts)}) held ${d(T.held)}`;}if(mapSeen){const s=x=>x?Math.round((x-began)/100)/10:'-';shotRun+=` map ${s(mapSeen)}/${s(mapAt)} (${mapTimes.join(' ')})`;}if(steps||!aim)shotRun+=` aim ${aim?'':'off '}steps ${steps}${gone.size?` left ${gone.size}`:''}`;clearInterval(guard);removeEventListener('blur',onBlur);document.removeEventListener('focusin',onFocus,true);try{seen?.removeEventListener('focusin',back,true);}catch{}f.remove();}}
  // Gives, for each message, its animations in page order: {kind, blob} (blob null if not drawn).
  async function shootLearning(messages){shotSkipped=false;quietStatus='';shotRun='';mapKept.clear();
    // 图片 → 显示占位图: nothing is searched for; captureLearning puts the placeholders in.
    if(cfg().learningShot==='off'){shotRun='shots-off';shotGap=0;searched();return new Map();}
    noteWidgets(messages);
    // What the progress line names: ChatGPT's own widgets, native demos, or both (a chat with only widgets said "native demos", 2026-12-04).
    {const widgets=[...widgetHosts.values()].reduce((a,at)=>a+at.filter(t=>t.widget).length,0)+[...chartHosts.values()].reduce((a,n)=>a+n,0)+[...innerHosts.values()].reduce((a,h)=>a+h.items.items.length,0),all=messages.reduce((a,m)=>a+learningCount(m),0);shotWhat=!widgets?SHOT_TEXT[0]:widgets<all?SHOT_TEXT[2]:SHOT_TEXT[1];}
    neverKept.clear();for(const m of messages){const n=neverCount(m);if(n)neverKept.set(String(m.id),n);}
    const want=new Map(messages.map(m=>[String(m.id),learningCount(m)]).filter(([,n])=>n)),shots=new Map();
    const total=[...want.values()].reduce((a,n)=>a+n,0),count=()=>[...want.keys()].reduce((a,id)=>a+haveIn(id,shots.get(id)),0);
    // The maps that are not on the page now (their answers are not): looked for in the iframe with the rest.
    const mapWant=new Map(messages.map(m=>[String(m.id),new Set([...String(m.md||'').matchAll(mapLink)].map(x=>x[1])).size]).filter(([id,n])=>n&&onScreen(mapCanvases(id)).length<n));
    const mapNeed=[...mapWant.values()].reduce((a,n)=>a+n,0),mapGot=()=>[...mapWant].reduce((a,[id,n])=>a+Math.min(n,(mapKept.get(id)||[]).filter(Boolean).length),0);
    // ChatGPT shows each animation first as a preview, its formula only, marked
    // data-learning-block-pending, and the animation itself about half a second later (seen 11-28,
    // every one). A preview is not taken: a picture of it looked broken (some exports had one).
    const pending=b=>!!b.querySelector('[data-learning-block-pending="true"]')||b.getAttribute('data-learning-block-pending')==='true';
    const within=(b,view)=>{if(!view)return true;const r=b.getBoundingClientRect();return r.bottom>view.top&&r.top<view.bottom;};
    // view: only the animations inside it, which ChatGPT has drawn. One picture at a time: skipped,
    // stopped or another chat opened, the next is not started (the one under way ends); the card counts
    // each picture as it comes (several on one screen went 0/2 → 2/2, and 跳过 took them all).
    const take=async view=>{
      await Promise.all([...want.keys()].flatMap(id=>[...learningBlocks(id).filter((b,i)=>!got(shots.get(id)?.[i])&&!pending(b)),...extraEls(id,onScreen)]).filter(b=>within(b,view)&&!settledShot.has(b)).map(b=>settleShot(b).then(()=>settledShot.add(b),()=>{})));
      for(const id of want.keys()){const list=shots.get(id)||[];shots.set(id,list);
      for(const [i,b] of learningBlocks(id).entries()){if(skipped||moved()||controller.signal.aborted)return;if(got(list[i])||!within(b,view))continue;
        let blob=null,at=b;if(!pending(b))try{blob=await learningShot(b);}catch{}
        // The element left the page while it was copied (learningShot): the one now in its place is taken, once.
        if(!blob&&!b.isConnected){const now=learningBlocks(id)[i];if(now&&now!==b&&!pending(now)&&within(now,view)){at=now;try{blob=await learningShot(now);}catch{}}}
        list[i]=blob?.empty?{kind:kindOf(at),blob:null,...blob}:shotOf(kindOf(at),blob);if(blob)told();}
      if(skipped||moved()||controller.signal.aborted)return;if(await takeCharts(id,list,onScreen,view?b=>within(b,view):null))told();}};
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
    let framing=false;const told=()=>{const text=t(shotWhat[framing?0:1],count()+mapGot(),total+mapNeed);
      if(!skipped&&!moved()&&document.visibilityState==='visible'){if(since==null){since=performance.now();skipTimer=setTimeout(()=>{if(!over&&notice.skipping())told();},2050);}quietStatus=text;notice.skip(count()+mapGot(),total+mapNeed,onSkip,performance.now()-since>=2000);}
      else if(notice.skipping())quietStatus=text;
      if($('status').textContent!==text)$('status').textContent=text;};
    const offer=told;
    // Another chat opened meanwhile: the search stops at once, its card goes, and the
    // chat now open is neither scrolled nor put back anywhere; the export is stopped by its own check.
    // The chat is the one read for the export (state.url), not the one open when the search starts:
    // attachments are downloaded first, and another chat opened meanwhile was taken for it.
    const chatAt=state?.url||route(),moved=()=>route()!==chatAt;
    shotGap=0;if((!total&&!mapNeed)||moved()){searched();return shots;}told();
    // Only those on the screen are waited for (the others may wait to be scrolled to); in a background
    // tab nothing is drawn, so none.
    // Opening the iframe before the pictures on the page are taken, to load meanwhile, was tried (1.3.69) and
    // taken out: the page and the iframe share one thread, and the page's pictures went from 2.2 s to 8.9 s.
    if(document.visibilityState==='visible')await ready({top:0,bottom:innerHeight});await take(null);told();shotRun=`want ${total} maps ${mapNeed} page ${count()}`;runMark('page');
    // In a background tab (then or meanwhile) the animations not on the page cannot be drawn: their
    // number is kept for the warning after the export (shotGap).
    const hidden=()=>document.visibilityState!=='visible';
    // First without scrolling, from the iframe (frameShots): in front, in a saved chat, within the
    // limit. The status line then says the pictures are being found, not that the chat is scrolled.
    // The tab going to the background meanwhile does not stop it, on purpose: an iframe that started
    // in front still draws every turn (2026-12-01, 4 of 4), where stopping would lose the pictures. It
    // ends by itself (all taken, nothing new for 5 s, 90 s at most) and is always removed.
    const wanted=()=>(count()<total||mapGot()<mapNeed)&&!hidden()&&!skipped&&!moved()&&!stopped.aborted;
    if(wanted()&&!target().share&&target().id&&await frameAllowed(wanted)&&wanted()){framing=true;told();
      try{await frameShots(want,shots,()=>count()>=total&&mapGot()>=mapNeed,pending,()=>skipped||moved()||stopped.aborted,told,mapWant);}catch(e){shotRun+=` frame-error ${String(e?.message||e).slice(0,40)}`;}framing=false;told();shotRun+=` frame ${count()}${mapNeed?` maps ${mapGot()}/${mapNeed}`:''}`;}
    // Why the iframe was not used, for the run record (maps of answers that are not in the page come only from it).
    else shotRun+=` no-frame${count()>=total&&mapGot()>=mapNeed?' nothing-wanted':hidden()?' hidden':skipped?' skipped':moved()?' moved':stopped.aborted?' stopped':target().share?' share':!target().id?' no-id':!frameArea?' no-storage':' limit'}`;
    let away=hidden();
    const box=count()<total&&!away&&!skipped&&!moved()&&!stopped.aborted?chatScroller():null;if(!box){shotRun+=count()<total?` no-sweep${away?' hidden':skipped?' skipped':moved()?' moved':stopped.aborted?' stopped':' no-scroller'}`:'';over=true;clearTimeout(skipTimer);notice.skip(null);if(away)shotGap=total-count();searched();return shots;}
    const place=chatPlace(box),signal=controller.signal;
    // The places, in the chat, of the messages whose pictures are still missing.
    const short=([id,n])=>haveIn(id,shots.get(id))<n;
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
    const near=()=>{const here=screenRange(box);return !here||missing().some(i=>i<0||(i>=here[0]&&i<=here[1]))||[...want].filter(short).some(([id])=>learningBlocks(id).length>0||extraEls(id,onScreen).length>0||onScreen(`[data-chatgpt-search-message-ids~="${CSS.escape(id)}"]`).length>0);};
    // A message's animations drawn on the screen.
    const drawn=id=>{const r=box.getBoundingClientRect();return [...learningBlocks(id),...extraEls(id,onScreen)].some(b=>{const q=b.getBoundingClientRect();return q.height>0&&q.bottom>r.top&&q.top<r.bottom;});};
    let steps=0,low=box.scrollTop,high=box.scrollTop;
    try{const ways=[...firstWay(box,missing())];let again=false;shotRun+=` sweep ${ways.join('')} from ${Math.round(box.scrollTop)}/${box.scrollHeight}`;
      sweep:for(let w=0;w<ways.length;w++){const dir=ways[w];for(let i=0;i<400&&!signal.aborted&&!skipped&&!moved();i++){told();if(!hidden())await ready(box.getBoundingClientRect());if(skipped||moved()||signal.aborted)break sweep;await take(box.getBoundingClientRect());told();if(count()>=total)return shots;
        // Checked again here, right before scrolling: taking a picture takes a moment, and 跳过 or the
        // export's stop may come meanwhile (then not one more step).
        if(hidden()){away=true;break sweep;}if(skipped||moved()||signal.aborted)break sweep;offer();
        // A message sought that is on the page already, more than a step away this way: straight to it
        // (it is laid out, so its place is real), then only until its pictures are drawn.
        const go=ahead(dir),before=box.scrollTop,height=box.scrollHeight;wheelBy(box,go?go.dy:dir*Math.round(box.clientHeight*.8));steps++;low=Math.min(low,box.scrollTop);high=Math.max(high,box.scrollTop);shotRun=shotRun.replace(/ steps .*$/,'')+` steps ${steps} between ${Math.round(low)} and ${Math.round(high)} got ${count()}`;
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
  const SHOT_TEXT=[['side.skip.title','status.learningScroll'],['side.skip.title.widget','status.learningScroll.widget'],['side.skip.title.both','status.learningScroll.both']];
  let shotGap=0,shotSkipped=false,shotWhat=SHOT_TEXT[0],quietStatus='',searched=()=>{};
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
  async function captureLearning(m,assets,warnings,shots,caption=false,obsidian=false,html=false){
    const list=shots.get(String(m.id))||[];
    // A chart kept as the page drew it: m.frozen.c<n>, the n-th chart of the answer. One not kept is drawn from its numbers.
    if(widgetWhy.has(String(m.id)))(m.notKept||(m.notKept={})).parts=widgetWhy.get(String(m.id));
    for(let n=0;n<(m.charts||0)+(m.inner?.items.length||0);n++)if(!list.charts?.[n]?.frozen)(m.notKept||(m.notKept={}))[n]=list.why?.[n]||'not-seen';
    if(m.notKept)m.notKept.run=shotRun;
    {const nodes=list.charts?.length?dilRender.chartNodes(m.segments):[],freeze=globalThis.ChatExportWidgetFreeze;
      // Its values under the pointer, from the answer's numbers (widget-freeze labels).
      for(const [n,s] of (list.charts||[]).entries())if(s?.frozen&&n>=nodes.length){const id=m.inner?.items[n-nodes.length]?.id;if(id)(m.frozen||(m.frozen={}))[`w${id}`]=freeze?.hover?.(s.frozen,m.dil?.appData?.opGenui?.componentResults?.[id]?.state)??s.frozen;}else if(s?.frozen){const tips=dilRender.chartLabels?.(nodes[n]);(m.frozen||(m.frozen={}))[`c${n}`]=tips&&freeze?.labels?freeze.labels(s.frozen,tips.items,{across:tips.across,pie:tips.pie}):s.frozen;}}
    const order=[...new Set([...m.md.matchAll(learningLink)].map(x=>x[1]))];if(!order.length)return;
    const used=new Set(),paths=new Map(),widths=new Map(),named=new Set();let n=0;
    const placeholder=(index,kind)=>{const name=m.md.split(`](learning:${index})`)[0].match(/!\[([^\]]*)$/)?.[1]||'';
      const path=`assets/learning-${safeName(m.id)}-${++n}.svg`;
      assets.push({path,blob:new Blob([placeholderSvg(name,kind==='widget')],{type:'image/svg+xml'}),messageId:m.id,kind:'learning-placeholder'});paths.set(index,path);};
    for(const index of order){const kind=/^w/.test(index)?'widget':String(m.contentReferences?.[index]?.data?.matched_type||'');
      // In the order they stand in the message, a place without a picture too: of two of one kind,
      // the first not drawn and the second taken, the first is the placeholder (1.3.10 gave it the
      // second's picture). The iframe counts the same places as the page (rendered ones only).
      let j=list.findIndex((s,i)=>s&&!used.has(i)&&s.kind===kind);if(j<0)j=list.findIndex((s,i)=>s&&!used.has(i)&&!s.kind);
      const shot=j>=0?list[j]:null;if(shot)used.add(j);
      // Kept as HTML: the link stays learning:<index>, and the HTML export puts the widget there (m.frozen).
      // A price chart gets the values under the pointer from the conversation's data (widget-freeze hover).
      if(shot?.frozen){(m.frozen||(m.frozen={}))[index]=globalThis.ChatExportWidgetFreeze?.hover?.(shot.frozen,m.dil?.appData?.opGenui?.componentResults?.[index.slice(1)]?.state)??shot.frozen;paths.set(index,`learning:${index}`);}
      else if(shot?.blob){const path=`assets/learning-${safeName(m.id)}-${++n}.${shot.blob.type==='image/webp'?'webp':'png'}`;assets.push({path,blob:shot.blob,messageId:m.id,kind:'learning-image'});paths.set(index,path);widths.set(index,obsidian?await halfWidth(shot.blob):0);}
      // A widget that is blank on ChatGPT's own page (blankWidget): nothing stands there in the export either.
      else if(shot?.blank){}
      // 跳过 (the reader skipped the search): no warning, the reader chose it.
      else if(cfg().learningShot!=='off'){Object.assign(m.notKept||(m.notKept={}),{[index]:shot?'not-drawn':'not-found',run:shotRun});if(!shotSkipped){const why=shot?t('warn.learningNotDrawn'):t('warn.learningNotFound');
          // A widget is named by its own name (ChatGPT 组件：Nba Scores), not as a native demo (1.3.111).
          warnings.push(`${m.id}: ${kind==='widget'?t('warn.widgetNotCaptured',m.md.split(`](learning:${index})`)[0].match(/!\[([^\]]*)$/)?.[1]||t('dil.nativeWidget','?'),why):t('warn.learningNotCaptured',kind||'?',why)}`);}
        // 截不到图时 放占位图: a picture with the animation's name (as in the Markdown, 「ChatGPT 原生演示：…」).
        if(cfg().learningMiss==='placeholder')placeholder(index,kind);
        // A widget not found and no placeholder: its name stays in the Markdown, so the reader knows one stood there.
        else if(kind==='widget'&&!html)named.add(index);}
      // 图片 → 显示占位图 (stored as learningShot 'off'): nothing is looked for; native demos and ChatGPT's own
      // widgets get the placeholder with their name, the demo's name and link following it as text (1.4.2).
      else placeholder(index,kind);}
    // Under its picture, an animation needs one line: its name and link. The formula and the description
    // (written for the model, not on ChatGPT's page) stay only where there is no picture of it.
    if(caption)for(const index of widths.keys())m.md=m.md.replace(new RegExp(`(!\\[[^\\]]*\\]\\(learning:${index}\\))\\n\\n(?:(?!\\]\\(learning:)[\\s\\S])*?(🎞 [^\\n]*\\(chatgpt:learning:${index}:\\w*\\))(?=\\n|$)`,'u'),(x,image,line)=>`${image}${obsidian?'\n':'\n\n'}*${line}*`);
    if(obsidian)m.md=m.md.replace(/!\[([^\]]*)\]\(learning:(\d+|w[\w-]+)\)/g,(x,alt,index)=>widths.get(index)?`![${sized(alt,widths.get(index))}](learning:${index})`:x);
    // A picture not taken (and no placeholder) leaves no line: the breaks around it close up, and only those.
    m.md=m.md.replace(learningLink,(x,index)=>paths.has(index)?x.replace(`learning:${index}`,paths.get(index)):named.has(index)?`*${/^!\[([^\]\n]*)\]/.exec(x)?.[1]||''}*`:'\u0001');
    if(m.md.includes('\u0001'))m.md=m.md.replace(/\n*(?:\u0001\n*)+/g,'\n\n').replace(/^\n+|\n+$/g,'');}
  // The placeholder for an animation not copied: its name, on a label in the middle (its description and
  // link follow it as text; why there is no picture is said at the end of the file).
  // SVG text does not wrap: a long name is broken here, by an estimate of its width (a CJK character a
  // full em, others a little over half), at spaces where the language has them.
  function placeholderSvg(name,widget){const x=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
    const font="system-ui,-apple-system,'Segoe UI','PingFang SC','Microsoft YaHei','Noto Sans',sans-serif",W=720,inner=W-48-56;
    const em=ch=>/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/.test(ch)?1:.52;
    const wrap=(text,size)=>{const lines=[];let line='',width=0;
      for(const part of String(text).match(/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]|\S+\s*|\s+/g)||[]){
        const w=[...part].reduce((a,ch)=>a+em(ch),0)*size;
        if(width+w>inner&&line.trim()){lines.push(line.trimEnd());line='';width=0;if(!part.trim())continue;}
        line+=part;width+=w;}
      if(line.trim())lines.push(line.trimEnd());return lines;};
    // On graph paper with a faint curve: a sign of what it was (a window for a widget, a play mark for an
    // animation: Lucide's app-window and play) and, under it, the name on a white label.
    const size=18,step=25,lines=wrap(name,size),tw=Math.max(...lines.map(l=>[...l].reduce((a,ch)=>a+em(ch),0)*size),0);
    const bw=Math.min(W-48,Math.round(tw)+56),bh=lines.length*step+18,H=Math.max(260,bh+50+72),cy=(H-bh-50)/2+20,by=cy+30,top=by+9+size;
    const sign=widget?'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM10 4v4M2 8h20M6 4v4':'M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z';
    const body=lines.map((l,i)=>`<text x="${W/2}" y="${top+i*step}" text-anchor="middle" font-size="${size}" font-weight="600" fill="#2F3A31">${x(l)}</text>`).join('');
    let grid='';for(let gx=24;gx<W;gx+=24)grid+=`<path d="M${gx} 0V${H}"/>`;for(let gy=22;gy<H;gy+=24)grid+=`<path d="M0 ${gy}H${W}"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><clipPath id="paper"><rect width="${W}" height="${H}" rx="14"/></clipPath></defs>`
      +`<g clip-path="url(#paper)"><rect width="${W}" height="${H}" fill="#FBFBF9"/><g stroke="#ECECE6" stroke-width="1">${grid}</g>`
      +`<svg width="${W}" height="${H}" viewBox="0 0 720 260"><path d="M0 161C144 52 252 52 360 130S576 221 720 91" fill="none" stroke="#C3CFC5" stroke-width="3" vector-effect="non-scaling-stroke"/></svg></g>`
      +`<rect x="1" y="1" width="${W-2}" height="${H-2}" rx="14" fill="none" stroke="#E2E2DD" stroke-width="1.5"/>`
      +`<circle cx="${W/2}" cy="${cy}" r="20" fill="#FFFFFF" stroke="#D3DBD4" stroke-width="1.5"/><path transform="translate(${W/2-10} ${cy-10}) scale(.8333)" d="${sign}" fill="none" stroke="#7F8F83" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`
      +`<rect x="${(W-bw)/2}" y="${by}" width="${bw}" height="${bh}" rx="${Math.min(21.5,bh/2)}" fill="#FFFFFF" stroke="#D3DBD4" stroke-width="1.5"/><g font-family="${x(font)}">${body}</g></svg>`;}
  const SHOT_PROPS=['display','position','top','right','bottom','left','width','height','min-width','min-height','max-width','max-height','margin-top','margin-right','margin-bottom','margin-left','padding-top','padding-right','padding-bottom','padding-left','box-sizing','border-top','border-right','border-bottom','border-left','border-radius','background-color','background-image','color','font-family','font-size','font-weight','font-style','line-height','letter-spacing','text-align','text-transform','white-space','opacity','transform','transform-origin','visibility','overflow','z-index','flex-direction','flex-wrap','flex-grow','flex-shrink','flex-basis','align-items','justify-content','align-self','gap','row-gap','column-gap','grid-template-columns','grid-template-rows','vertical-align','fill','stroke','stroke-width','stroke-dasharray','stroke-linecap','stroke-linejoin','fill-opacity','stroke-opacity','stop-color','stop-opacity','text-anchor','dominant-baseline','box-shadow'];
  const WIDGET_PROPS=['object-fit','object-position','text-overflow','text-decoration-line','grid-column-start','grid-column-end','grid-row-start','grid-row-end','border-collapse','border-spacing','aspect-ratio','-webkit-line-clamp','-webkit-box-orient','table-layout','background-clip'];
  // A widget that was there with nothing a picture can show: seen, so it is not looked for any further.
  const EMPTY_SHOT={empty:true},BLANK_SHOT={empty:true,blank:true},got=s=>!!(s?.blob||s?.empty||s?.frozen);
  // What learningShot gave, as a place in the list: a picture, or a widget kept as HTML ({frozen}, HTML export only: freezeOn).
  const shotOf=(kind,shot)=>shot?.frozen?{kind,blob:null,frozen:shot.frozen}:{kind,blob:shot};let freezeOn=false,shotRun='';
  // A widget ChatGPT itself shows blank: no text, nothing typed in its fields, no picture, drawing, frame
  // or video (a currency converter with empty fields, 2026-12-04). It leaves no placeholder and no warning:
  // the reader sees in the export what the page showed. A frame or a video is something on the page, so not this.
  const blankWidget=block=>!block.querySelector('img,svg,canvas,iframe,video,object,embed')&&[...block.querySelectorAll('input,textarea,select')].every(el=>!el.value&&!el.placeholder);
  // The two waits a widget has before it is copied (pictures faded in, drawing stopped changing). take()
  // runs them for every widget on the screen at once, before copying them one by one: eleven widgets waited
  // one after another for 2.5 s in all, though each wait only watches its own widget (2026-12-07).
  // A widget that has had them (settledShot) is copied without waiting again, once.
  const settledShot=new WeakSet();
  async function settleShot(block){if(!widgetKind.has(block))return;const getComputedStyle=(el,pseudo)=>block.ownerDocument.defaultView.getComputedStyle(el,pseudo);
    for(let i=0,was='';i<15;i++){const imgs=[...block.querySelectorAll('img')],now=imgs.map(el=>getComputedStyle(el).opacity+getComputedStyle(el.parentElement).opacity).join();
      if(imgs.every(el=>el.complete)&&now===was)break;was=now;await pause(100);}
    if(!chartAt.has(block)&&block.querySelector('svg'))for(let i=0,was=drawingOf(block);i<8;i++){await pause(250);const now=drawingOf(block);if(now===was&&!covered(block))break;was=now;}}
  async function learningShot(block){
    // The block's own document and window: it can be in the iframe (frameShots).
    const document=block.ownerDocument,getComputedStyle=(el,pseudo)=>document.defaultView.getComputedStyle(el,pseudo);
    const r=block.getBoundingClientRect();if(!(r.width>0&&r.height>0))return null;
    // One of ChatGPT's own widgets is copied whole: what is in its buttons (a game is one button), and
    // its pictures (team badges), fetched and made as small as they are shown.
    const whole=widgetKind.has(block),props=whole?[...SHOT_PROPS,...WIDGET_PROPS]:SHOT_PROPS,pics=new Map();
    // Its pictures fade in when it comes onto the page: it is copied once they are all there and
    // nothing is fading any more (1.5 s at most; team badges came out pale, 2026-12-03).
    if(whole&&!settledShot.delete(block))await settleShot(block);
    // ChatGPT can put a widget in a new element while it is waited for (seen on a page just opened,
    // 2026-12-08). The old element is off the page then: it has no size and no styles any more, so it
    // could not be kept as HTML, and its picture was the bare text in the browser's own look, a price
    // chart without its chart. Such a block gives nothing here (left): the next look takes the new element.
    const left=()=>!block.isConnected;if(left())return null;
    // Its drawing comes in too (a stock chart's line is uncovered from left to right): it is copied once the
    // drawing is the same at two looks a quarter of a second apart and nothing is still fully covered
    // (2 s at most; a line taken at the start of this was not in the export, 2026-12-04). A chart has had
    // this wait in takeCharts.
    // (That wait and the one above are settleShot.)
    // For the HTML export a widget is first kept as HTML (widget-freeze.js): no picture is made then.
    // Where it cannot be kept whole (null) or that fails, the picture below, as before.
    if(whole&&freezeOn){try{const frozen=await globalThis.ChatExportWidgetFreeze.take(block,{fetchImage});if(frozen&&!left())return {frozen};}catch{}}
    if(left())return null;
    // A chart that could not be kept needs no picture: the export draws it from its numbers.
    // It is tried again at the next two looks first: on a page just opened, the chart of the first answer was not
    // kept at the first try and was kept once the page had been scrolled (2026-12-04).
    if(chartAt.has(block)){const n=(chartTries.get(block)||0)+1;chartTries.set(block,n);return n<3?null:BLANK_SHOT;}
    if(whole)await Promise.all([...block.querySelectorAll('img')].map(async el=>{try{
      const box=el.getBoundingClientRect(),src=el.currentSrc||el.src;if(!(box.width>0&&box.height>0)||!/^https:/.test(src))return;
      const blob=await(await fetch(src)).blob();if(!/^image\//.test(blob.type)||blob.size>4e6)return;
      const bitmap=await createImageBitmap(blob),k=Math.min(1,2*Math.max(box.width/bitmap.width,box.height/bitmap.height));
      const c=new OffscreenCanvas(Math.max(1,Math.round(bitmap.width*k)),Math.max(1,Math.round(bitmap.height*k)));c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);bitmap.close?.();
      const small=await canvasFile(c,'image/png');
      pics.set(el,await new Promise((ok,no)=>{const fr=new FileReader();fr.onload=()=>ok(fr.result);fr.onerror=no;fr.readAsDataURL(small);}));}catch{}}));
    if(left())return null;
    // Nothing a picture can show (a video is a frame from another site): no picture rather than a blank one.
    if(whole&&!pics.size&&!(block.textContent||'').trim()&&!block.querySelector('svg,canvas'))return blankWidget(block)?BLANK_SHOT:EMPTY_SHOT;
    const clone=block.cloneNode(true),from=[block,...block.querySelectorAll('*')],to=[clone,...clone.querySelectorAll('*')];
    const styleOf=cs=>{let style='';for(const p of props){const v=cs.getPropertyValue(p);if(v!=='')style+=`${p}:${v};`;}
      // A picture does not scroll. The page's math fonts are not in it, so a formula can come out a little
      // larger than its box, and a box that scrolls would then show a scroll bar over the formula.
      return /auto|scroll/.test(cs.overflow)?`${style}overflow:visible;`:style;};
    for(let i=0;i<from.length;i++){const el=from[i];let style=styleOf(getComputedStyle(el));
      // Buttons, links and pictures from the web are not drawn (a foreignObject picture cannot load them).
      // Everything inside a button too: each copy gets its own computed visibility, which would show a button's icon again.
      if(pics.has(el)){for(const a of [...to[i].attributes])to[i].removeAttribute(a.name);to[i].setAttribute('src',pics.get(el));to[i].setAttribute('style',style);continue;}
      // What is typed in a box is not in the copy by itself.
      if(whole&&/^(INPUT|TEXTAREA)$/.test(el.tagName)&&typeof el.value==='string'){if(el.tagName==='INPUT')to[i].setAttribute('value',el.value);else to[i].textContent=el.value;}
      const hidden=/^(IMG|VIDEO|IFRAME|SCRIPT)$/.test(el.tagName)||(!whole&&el.closest('button'));
      // A canvas (a spring, a ball) goes in as a picture of what it shows now.
      if(el.tagName==='CANVAS'&&!hidden){let src='';try{src=el.toDataURL();}catch{}
        if(src){const pic=document.createElement('img');pic.setAttribute('src',src);pic.setAttribute('style',style);to[i].replaceWith(pic);continue;}}
      if(hidden||el.tagName==='CANVAS')style+='visibility:hidden;';
      to[i].setAttribute('style',style);to[i].removeAttribute('class');
      // ::before and ::after become real elements in the copy: a panel's grey tint is one of them.
      if(el.namespaceURI==='http://www.w3.org/1999/xhtml'&&!hidden&&!/^(INPUT|TEXTAREA|SELECT|CANVAS)$/.test(el.tagName))for(const [pseudo,where] of [['::before','afterbegin'],['::after','beforeend']]){
        const cs=getComputedStyle(el,pseudo);if(cs.content==='none'||cs.content==='normal')continue;
        const part=document.createElement('span');part.setAttribute('style',styleOf(cs));
        const text=cs.content.match(/^"(.*)"$/)?.[1];if(text)part.textContent=text;to[i].insertAdjacentElement(where,part);}}
    clone.style.margin='0';
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${r.width}" height="${r.height}"><foreignObject width="100%" height="100%"><div xmlns="http://www.w3.org/1999/xhtml">${new XMLSerializer().serializeToString(clone)}</div></foreignObject></svg>`;
    const img=new Image();img.src=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;await img.decode();
    const S=2,out=new OffscreenCanvas(Math.round(r.width*S),Math.round(r.height*S)),g=out.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,out.width,out.height);g.drawImage(img,0,0,out.width,out.height);
    // A widget's picture is large (a stock chart is 1536×1294): WebP is a third of the PNG (2026-12-03: six widgets, 780 KB → 242 KB).
    return whole?canvasFile(out,'image/webp',.9):canvasFile(out,'image/png');}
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
    // One signal, which the export's own stop aborts too, with its reason (AbortSignal.any is not in every Chrome).
    sharing=new AbortController();const signal=sharing.signal,end=()=>sharing.abort(controller.signal.reason);if(controller.signal.aborted)end();else controller.signal.addEventListener('abort',end,{once:true});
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
    const css=`:host{all:initial}${UI.tokens}
.nt{position:fixed;z-index:2147483646;width:340px;max-width:calc(100vw - 16px);box-sizing:border-box;background:var(--surface);border-radius:20px;padding:14px 16px;color:var(--text);box-shadow:var(--float);font:13px/1.5 ui-sans-serif,-apple-system,system-ui,"Segoe UI",${I18n.cjkFonts?.()||'sans-serif'},sans-serif;opacity:0;transform:translateY(10px);transition:opacity .25s ease,transform .3s cubic-bezier(.2,.8,.2,1)}
.nt.on{opacity:1;transform:none}.nt *{box-sizing:border-box}
.row{display:flex;align-items:center;gap:8px}.ttl{flex:1;font-weight:600;font-size:14px;line-height:1.35}
.badge{width:26px;height:26px;border-radius:50%;background:var(--pick);color:var(--text);display:grid;place-items:center;flex:none}.acc .badge{color:var(--ac)}
.ic{width:14px;height:14px}
.x{border:0;background:none;padding:2px;border-radius:6px;line-height:0;color:inherit;opacity:.6;cursor:pointer}.x:hover{opacity:1}
ul{margin:8px 0 10px;padding-left:18px;font-size:13px;color:var(--fg2)}li{margin:3px 0}
.acts{display:flex;gap:8px;margin:0 0 10px}
.acts button{font:inherit;font-size:13.5px;font-weight:500;border-radius:999px;height:34px;padding:0 16px;cursor:pointer;border:0}
.yes{background:var(--btn);color:var(--onbtn)}.yes:hover{background:color-mix(in srgb,#000 10%,var(--btn))}.no{background:var(--surface);color:var(--text);box-shadow:inset 0 0 0 1px var(--line)}.no:hover{background:color-mix(in srgb,var(--text) 4%,var(--surface))}
button:focus-visible{outline:2px solid var(--btn);outline-offset:2px}
.foot{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--fg2)}.foot label{display:flex;align-items:center;gap:6px;cursor:pointer;user-select:none}.foot input{accent-color:var(--swon);margin:0}.sp{flex:1}
.lnk{background:none;border:0;padding:0;font:inherit;font-weight:500;color:var(--fg2);text-decoration:underline;text-underline-offset:3px;cursor:pointer}.lnk:hover{color:var(--text)}
.quiet{width:300px}.quiet .badge{width:22px;height:22px}.quiet .ttl{font-weight:600;font-size:13px}
.bar{height:4px;border-radius:4px;overflow:hidden;margin-top:10px;background:var(--track)}.bar i{display:block;height:100%;background:var(--btn);transition:width .35s ease}
.say .ttl{font-weight:500}
.cnt{height:3px;border-radius:3px;overflow:hidden;margin-top:10px;background:var(--track)}.cnt i{display:block;height:100%;width:100%;background:var(--btn);transition:width .1s linear}
.nt.flash{animation:flash .5s ease-in-out infinite alternate}@keyframes flash{from{box-shadow:var(--float),0 0 0 0 rgba(240,198,107,0)}to{box-shadow:var(--float),0 0 0 4px #F0C66B}}
@media (prefers-reduced-motion:reduce){.nt.flash{animation:none;box-shadow:0 0 0 3px #F0C66B}}
.as{font-size:12.5px;margin-top:4px;display:flex;align-items:center;gap:6px;color:var(--fg2)}
.qi{width:15px;height:15px;border-radius:50%;border:1px solid var(--muted);color:var(--fg2);font:italic 600 10px/13px Georgia,serif;text-align:center;cursor:help;flex:none}
.qt{position:absolute;right:0;bottom:calc(100% + 8px);width:260px;box-shadow:0 6px 18px rgba(0,0,0,.18);white-space:pre-line;background:#2E302D;color:#fff;font-size:12px;line-height:1.5;border-radius:8px;padding:8px 10px;opacity:0;pointer-events:none;transition:opacity .15s}
.qi:hover+.qt,.qi:focus+.qt{opacity:1}
.skip{border:0;background:none;padding:2px 6px;border-radius:6px;font:inherit;font-size:13px;font-weight:500;color:var(--fg2);white-space:nowrap;cursor:pointer}.skip:hover{background:var(--hover);color:var(--text)}.skip:disabled{opacity:.5;cursor:default}`;
    const mark=()=>`<span class="badge">${icon('link')}</span>`,shut=()=>`<button class="x" data-a="x" title="${esc(t('side.share.close'))}" aria-label="${esc(t('side.share.close'))}">${icon('x')}</button>`;
    // The gear on the small cards: the setting 「ChatGPT 原生演示链接」, opened in the sidebar.
    const gear=()=>`<button class="x" data-a="set" title="${esc(t('side.share.change'))}" aria-label="${esc(t('side.share.change'))}">${icon('gear')}</button>`;
    const small=nt=>{nt.onclick=e=>{const a=e.target.closest('button')?.dataset.a;if(a==='x')close();else if(a==='set')showSetting('learningLink');};};
    function show(html,kind){clearTimeout(hideTimer);shown++;
      if(!host?.isConnected){host=document.createElement('div');host.dataset.archiveOwned='fast-text-ask';root=host.attachShadow({mode:'open'});root.innerHTML=`<style>${css}</style><div class="cx nt" role="status" aria-live="polite" lang="${I18n.tag}"></div>`;document.documentElement.append(host);}
      const nt=root.querySelector('.nt');nt.className=`cx nt ${kind}${nt.classList.contains('on')?' on':''}`;nt.innerHTML=html;place();
      frame(()=>nt.classList.add('on'));return nt;}
    // Above the buttons once they are placed (placeDock calls this too), else near the corner; above
    // the exporter's own message (「已导出 …」) while that shows there (toast calls this too).
    // The card offering to skip the search (skip below) goes above this one.
    function place(){const nt=host?.isConnected&&root.querySelector('.nt'),sk=skipHost?.isConnected&&skipHost.shadowRoot.querySelector('.nt');if(!nt&&!sk)return;
      const d=D('dock'),dock=d.getBoundingClientRect(),now=look(),down=d.classList.contains('down'),beside=!dockHost.hidden&&dock.width>0&&!down;
      // Buttons in the title bar: in the bottom right corner, where they are not.
      const msg=D('toast'),over=msg.classList.contains('show')?msg.getBoundingClientRect():null,top=over&&over.height?over.top:dock.top;
      let bottom=beside?Math.max(8,innerHeight-top+10):24;
      for(const el of [nt,sk]){if(!el)continue;el.style.right=`${beside?Math.max(8,innerWidth-dock.right):20}px`;el.style.bottom=`${bottom}px`;UI.dress(el,now);if(el===nt)bottom+=el.offsetHeight+8;}}
    // 找图: its own small card above the one that asks (or alone): done/total pictures taken, with a bar,
    // and 「跳过」 once canSkip (then it stays), which calls onSkip once. done null: it goes. It takes the
    // place of the status line above the buttons, which said the same: that line is put away when the
    // card comes (shootLearning keeps it away with quietStatus).
    let skipHost=null;
    function skip(done,total,onSkip,canSkip){
      if(done==null){if(!skipHost)return;const gone=skipHost;skipHost=null;gone.shadowRoot.querySelector('.nt')?.classList.remove('on');setTimeout(()=>gone.remove(),320);return;}
      if(!skipHost?.isConnected){D('toast').classList.remove('show');skipHost=document.createElement('div');skipHost.dataset.archiveOwned='fast-text-skip';const r=skipHost.attachShadow({mode:'open'});
        r.innerHTML=`<style>${css}</style><div class="cx nt quiet" role="status" aria-live="polite" lang="${I18n.tag}"><div class="row"><span class="badge">${icon('camera')}</span><span class="ttl"></span><button class="skip" data-a="skip" hidden title="${esc(t('side.skip.tip',t('set.learningMiss')))}">${esc(t('side.skip.button'))}</button></div><div class="bar"><i style="width:0"></i></div></div>`;
        document.documentElement.append(skipHost);const nt=r.querySelector('.nt');
        nt.onclick=e=>{const b=e.target.closest('[data-a="skip"]');if(!b||b.disabled)return;b.disabled=true;onSkip();};frame(()=>nt.classList.add('on'));}
      const nt=skipHost.shadowRoot.querySelector('.nt'),button=nt.querySelector('[data-a="skip"]');nt.querySelector('.ttl').textContent=t(shotWhat[0],done,total);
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
  // full: not while a map has only its background colour (its tiles are still coming).
  async function mapShots(canvases,full=false){
    const copy=c=>{try{const out=new OffscreenCanvas(c.width,c.height),g=out.getContext('2d');g.drawImage(c,0,0);
      // A map that has not been drawn reads back as transparent.
      const d=g.getImageData(0,0,c.width,c.height).data;let seen=0;for(let i=3;i<d.length&&seen<50;i+=4*101)if(d[i])seen++;if(seen<50)return null;
      if(full){const tones=new Set();for(let i=0;i<d.length&&tones.size<12;i+=4*97)tones.add(`${d[i]>>3},${d[i+1]>>3},${d[i+2]>>3}`);if(tones.size<12)return null;}return out;}catch{return null;}};
    // The maps' own window: the page's, or the iframe's (frameShots).
    const own=canvases[0]?.ownerDocument?.defaultView||window;
    try{own.dispatchEvent(new own.Event('resize'));}catch{window.dispatchEvent(new Event('resize'));}
    // A background tab may never run the frame; then whatever is on the canvases is used.
    const copies=await new Promise(done=>{let finished=false;const finish=()=>{if(!finished){finished=true;done(canvases.map(copy));}};requestAnimationFrame(finish);setTimeout(finish,1500);});
    return Promise.all(copies.map(async(out,i)=>{if(!out)return null;drawPins(out,canvases[i]);return canvasFile(out,'image/jpeg',.9);}));}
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
  async function pictures(m,skip=new Set()){
    const urls=uiImageUrls(m).filter(u=>!skip.has(u)),charts=cardSandboxPaths(m).filter(p=>/\.(?:png|jpe?g|gif|webp)$/i.test(p)),drawn={};m.smallImages=new Map();
    // Charts the code interpreter wrote and a card shows (src "sandbox:/mnt/data/a.png") are drawn
    // in too; the ZIP saves these same downloads as code files.
    const [ui,files]=await Promise.all([urls.length?api.downloadUrls({urls,fetch:window.fetch.bind(window),fetchImage,signal:controller.signal,prefix:`assets/ui-${safeName(m.id)}-`}):[],
      charts.length&&state?.conversationId?api.downloadSandboxFiles({items:charts.map(path=>({messageId:m.id,path})),conversationId:state.conversationId,fetch:window.fetch.bind(window),signal:controller.signal}):[]]);
    if(urls.length)m.uiImages=ui;m.cardFiles=files.filter(f=>f.blob);m.foldedSkipped=skip;
    // The small copies are kept too: table thumbnails are cut from them instead of decoding the originals again.
    await Promise.all([...ui.filter(i=>i.blob).map(i=>[i.url,i.blob,400]),...m.cardFiles.map(f=>['sandbox:'+f.path,f.blob,900])].map(async([url,blob,max])=>{try{const small=await thumbnail(blob,max);m.smallImages.set(url,small);drawn[url]=await dataUrl(small);}catch{}}));
    // Search images drawn in the card leave the card's text; charts stay there at full size.
    m.drawnImages=new Set(Object.keys(drawn).filter(u=>!u.startsWith('sandbox:')));return drawn;}
  // A canvas as a picture file. convertToBlob waits for the page to be idle, and ChatGPT's page seldom is:
  // 50 ms to 1 s for one 1024 px picture, 9 s for the 38 of one export, against 10 to 20 ms here (2026-12-06).
  // toDataURL packs at once. Where it cannot be used the old way is taken.
  async function canvasFile(canvas,type,quality){
    try{let c=canvas;if(!c.toDataURL){c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height;c.getContext('2d').drawImage(canvas,0,0);}
      const url=c.toDataURL(type,quality),at=url.indexOf(',');
      if(url.startsWith(`data:${type};base64,`)){const bin=atob(url.slice(at+1)),bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);return new Blob([bytes],{type});}
    }catch{}
    return canvas.convertToBlob({type,quality});}
  // A card's picture is kept as large as the card shows it, twice over for sharp screens, and never larger than it came
  // (1.3.79). Until then every one was kept 400px on its long side: a picture across the whole card was blurred, and a
  // 116px thumbnail was kept three times too large. The sizes are read from the cards as they were drawn
  // (pictureBoxes; laid out 720px wide, shown 768px wide in the page). A picture no drawn card shows (one of another
  // tab of a card) keeps the 400px copy. HTML export only; the copies made here are also what a later export starts from.
  async function fitPictures(messages){const jobs=[];
    for(const m of messages){if(!m.pictureBoxes||!(m.smallImages instanceof Map))continue;m.pictureEdges||=new Map();
      const from=new Map([...(m.uiImages||[]).filter(i=>i.blob).map(i=>[i.url,i.blob]),...(m.cardFiles||[]).filter(f=>f.blob).map(f=>['sandbox:'+f.path,f.blob])]);
      for(const [url,boxes] of Object.entries(m.pictureBoxes)){const blob=from.get(url);if(!blob||!m.smallImages.has(url))continue;jobs.push(async()=>{try{
        const bitmap=await createImageBitmap(blob),iw=bitmap.width,ih=bitmap.height,long=Math.max(iw,ih);bitmap.close?.();
        const share=Math.max(...boxes.map(([w,h,fit])=>fit==='contain'||fit==='scale-down'?Math.min(w/iw,h/ih):Math.max(w/iw,h/ih)));
        const need=Math.min(long,Math.ceil(share*long*2*768/720)),has=m.pictureEdges.get(url)??Math.min(long,url.startsWith('sandbox:')?900:400);
        if(!(need>0)||(need<=has*1.1&&need>=has*.75))return;
        m.smallImages.set(url,await thumbnail(blob,need));m.pictureEdges.set(url,need);}catch{}});}}
    await Promise.all(Array.from({length:4},async()=>{while(jobs.length)await jobs.shift()();}));}
  // larger: only a picture larger than max is made smaller; any other is given back as it is.
  async function thumbnail(blob,max=400,ground='',larger=false){
    const bitmap=await createImageBitmap(blob),k=Math.min(1,max/Math.max(bitmap.width,bitmap.height));
    if(larger&&k===1){bitmap.close?.();return blob;}
    const canvas=new OffscreenCanvas(Math.max(1,Math.round(bitmap.width*k)),Math.max(1,Math.round(bitmap.height*k)));
    const g=canvas.getContext('2d');if(ground){g.fillStyle=ground;g.fillRect(0,0,canvas.width,canvas.height);}
    g.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close?.();
    return canvasFile(canvas,'image/jpeg',.85);}
  const dataUrl=blob=>new Promise((ok,fail)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=()=>fail(reader.error);reader.readAsDataURL(blob);});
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
  // The lines of a message that are nothing but a row of search images, one after another. A picture that
  // could not be saved keeps its web address and is listed with the others.
  const GALLERY=/!\[([^\]]*)\|200\]\(([^)\s]+)\)/g;
  async function eachGallery(m,images,draw){const out=[];let after=false;
    for(const line of m.md.split('\n')){
      // A blank line of ours and one that was there already are one.
      if(after){after=false;if(!line.trim())continue;}
      const found=[...line.matchAll(GALLERY)].map(([raw,alt,path])=>({raw,alt:alt.trim(),path}));
      let made=null;
      if(found.length>1&&!line.replace(GALLERY,'').trim()){
        const shown=(await Promise.all(found.map(async f=>{const blob=images.find(x=>x.path===f.path)?.blob;if(!blob)return null;try{return {...f,bitmap:await createImageBitmap(blob)};}catch{return null;}}))).filter(Boolean);
        try{if(shown.length>1)made=await draw(shown,found);}catch{}
        for(const p of shown)p.bitmap.close?.();}
      if(made==null){out.push(line);continue;}
      const indent=/^\s*/.exec(line)[0];
      if(out.length&&out.at(-1).trim())out.push('');
      out.push(...made.split('\n').map(l=>l?indent+l:l),'');after=true;}
    m.md=out.join('\n');}
  // ChatGPT shows the first three of a group and the rest after a click (a group of 7 to 14 in the chats kept here; 8
  // measured on the page, 2026-12-14). 图集 (gallery): shown, those three; box, the others under them in a box; sheet,
  // all in one picture. 基础 has no boxes: there box is shown.
  const SHOWN=3,galleryMode=layout=>cfg().gallery==='box'&&layout==='open'?'shown':cfg().gallery;
  // The addresses of the pictures past the third of each group, unless the text has them in another place too.
  // strip: the text without them.
  function foldedOf(text){const out=new Set(),lines=String(text||'').split('\n').map(line=>{const found=[...line.matchAll(GALLERY)];
      if(found.length<=SHOWN||line.replace(GALLERY,'').trim())return line;
      for(const f of found.slice(SHOWN))out.add(f[2]);return found.slice(0,SHOWN).map(f=>f[0]).join(' ');}),md=lines.join('\n');
    const named=new Set([...md.matchAll(/\]\(([^)\s]+)\)/g)].map(x=>x[1]));return {md:out.size?md:String(text||''),urls:new Set([...out].filter(u=>!named.has(u)))};}
  // Known before the pictures are downloaded for the cards: those no card draws are not downloaded at all. An export
  // that wants them after all fetches them when it is made (attachData).
  // Which pictures to leave undownloaded for the cards: the HTML export (foldedEarlyHtml) or the Markdown ones.
  const foldedEarly=(m,dil,evaluate)=>cfg().exportKind==='html'?foldedEarlyHtml(m,dil,evaluate):foldedEarlyMd(m,dil,evaluate);
  async function foldedEarlyMd(m,dil,evaluate){const none=new Set();if(!['md','zip','obsidian'].includes(cfg().exportKind)||cfg().gallery!=='shown'||uiImageUrls(m).length<=SHOWN||!evaluate)return none;
    try{const parts=dilRender.segments(await evaluate(dil)),cards=JSON.stringify(parts.filter(s=>s.kind==='card').map(s=>s.tree));
      // (A card's picture draws every picture of its gallery, so those are all downloaded.)
      const {urls}=foldedOf(parts.filter(s=>s.kind!=='card').map(s=>cardMd(s.tree)).join('\n\n'));
      return new Set([...urls].filter(u=>!cards.includes(JSON.stringify(u).slice(1,-1))));}catch(e){if(e?.name==='AbortError')throw e;return none;}}
  // A group as one picture (a large one with two small ones beside it, the rest at most three in a row, so each
  // can be made out), which every viewer shows alike. 保留原图 lists the links to the originals under it; without, only
  // a picture that could not be saved is linked, at its web address. Returns the paths of those drawn into it.
  async function sheetGalleries(m,images,assets,layout){let n=0;const drawn=new Set();const keep=cfg().galleryOriginals,fold=layout==='fold',mode=galleryMode(layout);
    const save=async(pics,lead)=>{const label=t('md.searchImages',pics.length);if(pics.length===1)return `![${fold?sized(label,340):label}](${pics[0].path})`;
      for(const p of pics)drawn.add(p.path);
      const path=`assets/strip-${safeName(m.id)}-${++n}.jpg`;assets.push({path,blob:await collage(pics.map(p=>p.bitmap),lead),messageId:m.id,kind:'image-strip'});return `![${fold?sized(label,700):label}](${path})`;};
    await eachGallery(m,images,async(shown,found)=>{const first=mode==='sheet'?shown:shown.slice(0,SHOWN),rest=shown.slice(first.length),out=[await save(first,true)];
      if(rest.length)out.push(aside(t('md.restImages',rest.length),await save(rest,false),layout));
      const listed=found.map((f,i)=>({...f,i})).filter(f=>keep||!shown.some(p=>p.path===f.path)),links=listed.map(f=>`[${f.i+1}](${f.path})`).join(' · ');
      if(links)out.push(layout==='open'?t('md.originalLinks',links):fold?aside(t('md.originals',listed.length),links,layout):`> [!NOTE]\n${quoted(t('md.originalLinks',links))}`);
      return out.join('\n\n');});
    return drawn;}
  // Whether a card was drawn with this picture in it. One of another tab of a card, or of a card that could not be
  // drawn, is in no picture.
  function inCards(m){const trees=JSON.stringify((m.segments||[]).filter(s=>s.kind==='card'&&s.png).map(s=>s.tree));return url=>trees.includes(JSON.stringify(url).slice(1,-1));}
  // What the ZIP or the note does not need: a picture its text does not name and that a card's picture (or the one of
  // the group, drawn) has already (16 of 27 in a real export, 2026-12-14: 3.3 of 10.6 MB), and the size of one larger than 1024 px (as the HTML has
  // them, 11 of them 4.1 MB there; one under 200 KB is left as it is). 保留原图 keeps both, whatever 卡片文字 says: a
  // card's words name none of its pictures (0 of 110 real chats). localAssets: address → path.
  // 卡片文字 off: a picture the text no longer names is in no file at all, and goes too.
  async function trimPictures(m,assets,localAssets,drawn=new Set()){if(cfg().galleryOriginals)return;const bare=cfg().cardText===false;
    const shows=inCards(m),urlOf=new Map(Object.entries(localAssets).map(([u,p])=>[p,u]));
    for(let i=assets.length;i--;){const a=assets[i];if(a.kind!=='ui-image'||a.messageId!==m.id||m.md.includes(a.path)||!(bare||drawn.has(a.path)||shows(urlOf.get(a.path))))continue;
      assets.splice(i,1);for(const [url,p] of Object.entries(localAssets))if(p===a.path)delete localAssets[url];}
    await Promise.all(assets.filter(a=>a.kind==='ui-image'&&a.messageId===m.id&&a.blob?.size>2e5&&!/\.(?:gif|svg)$/i.test(a.path)).map(async a=>{try{
      const small=await thumbnail(a.blob,1024,'#fff',true);if(small===a.blob||small.size>=a.blob.size)return;
      const path=a.path.replace(/\.\w+$/,'.jpg');m.md=m.md.split(a.path).join(path);for(const [url,p] of Object.entries(localAssets))if(p===a.path)localAssets[url]=path;
      Object.assign(a,{path,blob:small});}catch{}}));}
  // lead: the first three as one large picture and two small ones. Pictures fill their place (cut to
  // between 4:5 and 1.7:1); two in a row of their own are no higher than 400.
  async function collage(bitmaps,lead,{width=1400,gap=6}={}){
    const ratio=b=>Math.min(1.7,Math.max(.8,b.width/b.height)),cells=[];let y=0;
    const row=(list,cap)=>{const free=width-gap*(list.length-1),h=Math.round(free/list.reduce((a,b)=>a+ratio(b),0)),height=Math.min(h,cap);let x=0;
      list.forEach((b,i)=>{const w=i===list.length-1?width-x:Math.round(ratio(b)*h);cells.push({b,x,y,w,h:height});x+=w+gap;});y+=height+gap;};
    const count=bitmaps.length;let rest=bitmaps;
    if(lead&&(count===2||count===4))rest=[];
    if(lead&&count===2)row(bitmaps,Infinity);
    else if(lead&&count===4){row(bitmaps.slice(0,2),Infinity);row(bitmaps.slice(2),Infinity);}
    else if(lead){const h=768,w=Math.round((width-gap)*.6),small=(h-gap)/2,x=w+gap;
      cells.push({b:bitmaps[0],x:0,y:0,w,h},{b:bitmaps[1],x,y:0,w:width-x,h:small},{b:bitmaps[2],x,y:small+gap,w:width-x,h:small});y=h+gap;rest=bitmaps.slice(3);}
    // At most three in a row, as even as can be, the fuller rows last.
    const rows=Math.ceil(rest.length/3);
    for(let k=0,at=0;k<rows;k++){const size=Math.floor(rest.length/rows)+(k>=rows-rest.length%rows?1:0);row(rest.slice(at,at+size),size<3?400:Infinity);at+=size;}
    const canvas=new OffscreenCanvas(width,y-gap),g=canvas.getContext('2d');g.imageSmoothingQuality='high';g.fillStyle='#fff';g.fillRect(0,0,width,y-gap);
    for(const c of cells){const k=Math.max(c.w/c.b.width,c.h/c.b.height),w=c.w/k,h=c.h/k;g.drawImage(c.b,(c.b.width-w)/2,(c.b.height-h)/2,w,h,c.x,c.y,c.w,c.h);}
    return canvasFile(canvas,'image/jpeg',.85);}
  // Obsidian: the same as on ChatGPT, one large picture with two small ones, their number in the corner
  // and the rest folded under it; two fill the box. One line of HTML; a click opens the original.
  // pictures: [{path, alt, ratio}]; web: at their web addresses (a plain answer's), not saved files.
  function mosaic(shown,web=false){
    const at=p=>web?`href="${esc(p.path)}"`:`class="internal-link" data-href="${esc(p.path)}" href="${esc(p.path)}"`;
    const link=(p,style,extra='',image='')=>`<a ${at(p)} style="position:relative;display:block;min-width:0;${style}"><img src="${esc(p.path)}" alt="${esc(p.alt)}" style="display:block;margin:0;width:100%;height:100%;object-fit:cover${image}"/>${extra}</a>`;
    const box=(ratio,inner)=>`<div style="display:flex;gap:3px;aspect-ratio:${ratio};border-radius:14px;overflow:hidden">${inner}</div>`,count=shown.length;
    if(count===2)return box(2.6,shown.map(p=>link(p,'flex:1 1 0')).join(''));
    const badge=count>3?`<span style="position:absolute;right:8px;bottom:8px;padding:2px 9px;border-radius:999px;background:rgba(0,0,0,.6);color:#fff;font-size:13px;line-height:18px">${count}</span>`:'',rest=shown.slice(3);
    const out=box(1.82,`${link(shown[0],'flex:1.5 1 0')}<div style="flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:3px">${link(shown[1],'flex:1 1 0;min-height:0')}${link(shown[2],'flex:1 1 0;min-height:0',badge)}</div>`);
    return rest.length?`${out}<details style="margin-top:8px"><summary>${esc(t('md.restImages',rest.length))}</summary><div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:8px">${rest.map(p=>{const r=Math.min(3,Math.max(.4,p.ratio||1.25));
      return link(p,`flex:${r.toFixed(3)} 1 min(${Math.round(r*130)}px,42%);aspect-ratio:${r.toFixed(3)};max-width:${Math.round(r*208)}px`,'',';border-radius:6px');}).join('')}</div></details>`:out;}
  async function mosaicGalleries(m,images){
    await eachGallery(m,images,(shown,found)=>{const out=mosaic(shown.map(p=>({path:p.path,alt:p.alt,ratio:p.bitmap.width/p.bitmap.height})));
      // Those that were not saved stay as they were, from their web address.
      const left=found.filter(f=>!shown.some(p=>p.path===f.path)).map(f=>f.raw).join(' ');
      return `<div style="margin:12px 0">${out}</div>${left?`\n\n${left}`:''}`;});}
  // Picture widths in an Obsidian note ("![alt|400](…)"), as ChatGPT shows them in its column: a wide
  // generated picture fills it, a 3:2 one is 480, a square or tall one 400. What the reader uploaded
  // is small, side by side. Never wider than the picture is.
  const COLUMN=768;
  const sized=(alt,width)=>`${String(alt).replace(/\|/g,' ')}|${Math.round(Math.min(COLUMN,width))}`;
  async function dimensions(blob){const bitmap=await createImageBitmap(blob),d=[bitmap.width,bitmap.height];bitmap.close?.();return d;}
  async function assetWidths(messages,byId){const out=new Map();
    await Promise.all(messages.flatMap(m=>[...m.md.matchAll(/!\[[^\]]*\]\(asset:([\w-]+)\)/g)].map(async([,id])=>{const f=byId.get(id);if(!f?.blob)return;
      try{const [w,h]=await dimensions(f.blob),r=w/h;out.set(id,Math.min(w,m.role==='user'?200:r>1.6?COLUMN:r>1?480:400));}catch{}})));
    return out;}
  // The picture of an animation is drawn at twice its size.
  async function halfWidth(blob){try{return Math.round((await dimensions(blob))[0]/2);}catch{return 0;}}
  // Pictures uploaded together, each on a line of its own, stand in one row.
  // Obsidian (1.3.111): pictures the image tool made in one answer stand side by side, three to a row at most, the row
  // as wide as the column: ChatGPT shows them together (one large with a column of small ones, as the HTML has them; a
  // note can only give widths). made: the paths of those pictures.
  const madeRows=(md,made)=>md.replace(/(?:^!\[[^\]\n|]*\|\d+\]\(([^)\n]+)\)[ \t]*(?:\n[ \t]*)*(?:\n|$)){2,}/gm,run=>{
    const pics=[...run.matchAll(/^!\[([^\]\n|]*)\|(\d+)\]\(([^)\n]+)\)/gm)].map(([,alt,w,path])=>({alt,w:+w,path}));
    if(pics.length<2||!pics.every(p=>made.has(p.path)))return run;const rows=[];
    for(let i=0,left=pics.length;left>0;){const k=Math.min(3,left===4?2:left);rows.push(pics.slice(i,i+k).map(p=>`![${p.alt}|${Math.min(p.w,Math.floor((COLUMN-8*(k-1))/k))}](${p.path})`).join(' '));i+=k;left-=k;}
    return `${rows.join('\n\n')}${/\n*$/.exec(run)[0]}`;});
  const sideBySide=md=>md.replace(/(?:^!\[[^\]\n]*\|\d+\]\([^)\n]+\)\n*){2,}/gm,x=>`${x.trim().split(/\n+/).join(' ')}${/\n*$/.exec(x)[0]}`);
  // A row of search images: each 150 high, in one row, opening the original on a click.
  async function rowGalleries(m,images){const gallery=/!\[([^\]]*)\|200\]\((assets\/[^)\s]+)\)/g,found=new Map();
    for(const [,,path] of m.md.matchAll(gallery)){const blob=images.find(x=>x.path===path)?.blob;if(!blob||found.has(path))continue;try{const [w,h]=await dimensions(blob);found.set(path,Math.max(60,Math.min(340,w,Math.round(150*w/h))));}catch{}}
    m.md=m.md.replace(gallery,(x,alt,path)=>found.has(path)?`[![${sized(alt,found.get(path))}](${path})](${path})`:x);}
  // HTML: a group of pictures ChatGPT found (image-group, "|200") shows as one large and two small, the
  // others folded (html-export.js). They are the web's pictures at the web's sizes (eight in one answer:
  // 5 MB of a 6.3 MB file, 2026-12-05). HTML 里的图集图片: standard, the three shown are 1024 px at most and
  // the folded ones 480 (the widths they show at, twice over); full, all as downloaded; shown, the folded ones are left out. Pictures the
  // reader sent and pictures ChatGPT made are not groups and stay as they are.
  // 只留显示的 (shown, the default): the folded pictures of a group are not downloaded at all. They are taken out of
  // the answer's text before the download and their addresses given back, to be left out of it. One that the
  // answer uses in another place too (its text, or a card) is downloaded as before.
  function dropFolded(m){const out=new Set(),gallery=/!\[([^\]]*)\|200\]\(([^)\s]+)\)/g,lines=String(m.md||'').split('\n');
    for(let i=0;i<lines.length;i++){const found=[...lines[i].matchAll(gallery)];
      if(found.length<3||lines[i].replace(gallery,'').trim())continue;
      for(const f of found.slice(3)){lines[i]=lines[i].replace(f[0],'');out.add(f[2]);}lines[i]=lines[i].trimEnd();}
    if(!out.size)return out;m.md=lines.join('\n');
    const data=JSON.stringify(m.dil||''),shown=new Set([...m.md.matchAll(/\]\(([^)\s]+)\)/g)].map(x=>x[1]));
    for(const u of [...out])if(shown.has(u)||data.split(JSON.stringify(u).slice(1,-1)).length>2)out.delete(u);
    return out;}
  // New lists: the answer read by the panel keeps its own, for another export.
  function withoutPictures(m,urls){if(m.uiImages)m.uiImages=m.uiImages.filter(i=>!urls.has(i.url));if(m.smallImages instanceof Map)m.smallImages=new Map([...m.smallImages].filter(([u])=>!urls.has(u)));}
  async function sizeGalleries(m,assets,localAssets){const mode=cfg().htmlGallery;if(mode==='full')return;
    const lines=m.md.split('\n'),gallery=/!\[([^\]]*)\|200\]\((assets\/[^)\s]+)\)/g,jobs=[],folded=new Set();
    let cards=null;const inCards=()=>cards??=JSON.stringify((m.segments||[]).filter(g=>g.kind==='card').map(g=>g.tree));
    for(let i=0;i<lines.length;i++){const found=[...lines[i].matchAll(gallery)];
      if(found.length<3||lines[i].replace(gallery,'').trim())continue;
      for(const [k,f] of found.entries()){const at=assets.findIndex(a=>a.path===f[2]);if(at<0)continue;
        if(k>2&&mode==='shown'){folded.add(f[2]);lines[i]=lines[i].replace(f[0],'');continue;}
        // Kept as it was when the smaller copy is not smaller (a small picture, well packed).
        const a=assets[at];jobs.push(async()=>{try{const small=await thumbnail(a.blob,k>2?480:1024,'#fff');if(small.size<a.blob.size){a.blob=small;a.shrunk=true;}}catch{}});}
      lines[i]=lines[i].trimEnd();}
    m.md=lines.join('\n');
    // A folded one goes, unless the answer shows it in another place too (1.3.95: there it was missing): in the text, or
    // as a picture with its own width, or in a table or a list drawn as ChatGPT does, which have only a mark there
    // (RICH, htmlSegments; 1.3.98).
    const alone=new Set(),look=n=>{if(Array.isArray(n))n.forEach(look);else if(n&&typeof n==='object'){if(n.type==='image')alone.add(n.props?.src);look(n.type==='image-group'?(n.children||[]).slice(0,3):n.children);}};
    look((m.segments||[]).filter(g=>g.kind!=='card').map(g=>g.tree));
    for(const path of folded){const at=assets.findIndex(a=>a.path===path);if(at<0||m.md.includes(`](${path})`)||[...alone].some(u=>localAssets?.[u]===path))continue;
      m.leftOut=true;assets.splice(at,1);for(const u of Object.keys(localAssets||{}))if(localAssets[u]===path){delete localAssets[u];
        // Nor is it handed to the answer's cards, unless one shows it too (as foldedEarly has it).
        if(!inCards().includes(JSON.stringify(u).slice(1,-1)))withoutPictures(m,new Set([u]));}}
    // Every other picture ChatGPT found on the web for this answer: each is measured,
    // and one larger than 1024 px is made 1024 (a film poster of 2.3 MB beside a line of text, 2026-12-05).
    // One that is not larger is not touched.
    const grouped=new Set(lines.flatMap(l=>{const f=[...l.matchAll(gallery)];return f.length>=3&&!l.replace(gallery,'').trim()?f.map(x=>x[2]):[];}));
    // (One under 200 KB is left as it is, unread: making it smaller would save little.)
    for(const a of assets)if(a.kind==='ui-image'&&a.messageId===m.id&&!grouped.has(a.path)&&a.blob?.size>2e5)
      jobs.push(async()=>{try{const small=await thumbnail(a.blob,1024,'#fff',true);if(small.size<a.blob.size){a.blob=small;a.shrunk=true;}}catch{}});
    // Four pictures at a time: one after another, 38 pictures took 13.6 s of a 19 s export (2026-12-06).
    await Promise.all(Array.from({length:4},async()=>{while(jobs.length)await jobs.shift()();}));}
  // HTML 里的生成图片, 压缩: a picture ChatGPT made (1.5 to 1.9 MB each as PNG, 2026-12-05) is kept as a JPEG,
  // 1600 px at most, when that is smaller. 原图 (the default) keeps the file as it was made. The reader's own
  // pictures are never touched.
  async function shrinkMade(files,messages,always=false){if(!always&&cfg().htmlMade!=='small')return;
    const made=new Set(messages.filter(m=>m.role!=='user').flatMap(m=>(m.images||[]).map(i=>i.fileId)));
    for(const f of files)if(f.blob&&made.has(f.fileId)&&/\.(?:png|jpe?g|webp)$/i.test(f.path))
      try{const small=await thumbnail(f.blob,1600,'#fff');if(small.size<f.blob.size){f.blob=small;f.shrunk=true;f.path=f.path.replace(/\.\w+$/,'.jpg');}}catch{}}
  // A PNG picture of the chat is kept as a WebP at the same size (quality 90) when that is smaller (1.3.76): a photograph
  // saved as PNG was 0.9 to 1.8 MB and 54 to 167 KB after, and three of them were 4 MB of a 7 MB export (2026-12-09).
  // Each takes 0.1 to 0.2 s. One under 200 KB is left unread; a JPEG is never done again. HTML export only.
  async function packPng(files){const jobs=files.filter(f=>f.blob?.size>2e5&&/\.png$/i.test(f.path)).map(f=>async()=>{try{
      const bitmap=await createImageBitmap(f.blob),canvas=new OffscreenCanvas(bitmap.width,bitmap.height);canvas.getContext('2d').drawImage(bitmap,0,0);bitmap.close?.();
      const small=await canvasFile(canvas,'image/webp',.9);if(small.size<f.blob.size){f.blob=small;f.packed=true;f.path=f.path.replace(/\.\w+$/,'.webp');}}catch{}});
    await Promise.all(Array.from({length:4},async()=>{while(jobs.length)await jobs.shift()();}));}
  async function stripImage(blobs,{height=200,width=1000,gap=10}={}){
    const bitmaps=(await Promise.all(blobs.map(b=>createImageBitmap(b).catch(()=>null)))).filter(Boolean);if(bitmaps.length<2)return null;
    const rows=[[]];let x=0;
    for(const bitmap of bitmaps){const w=Math.min(width,Math.round(bitmap.width*height/bitmap.height));if(rows.at(-1).length&&x+w>width){rows.push([]);x=0;}rows.at(-1).push({bitmap,w});x+=w+gap;}
    const W=Math.max(...rows.map(r=>r.reduce((s,t)=>s+t.w,0)+gap*(r.length-1))),H=rows.length*height+gap*(rows.length-1);
    const canvas=new OffscreenCanvas(W,H),g=canvas.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);
    rows.forEach((r,y)=>{let left=0;for(const t of r){g.drawImage(t.bitmap,left,y*(height+gap),t.w,height);left+=t.w+gap;}});
    bitmaps.forEach(b=>b.close?.());return canvasFile(canvas,'image/jpeg',.85);}
  // A picture-list card (each image alone beside its text) becomes a Markdown table: a small
  // thumbnail linking to the original, then the text, which stays editable. The thumbnails are
  // real 240×180 files (a portrait picture, a poster, keeps its ratio: 120×180 for 2:3), so every
  // Markdown viewer shows them the same size. If any picture is
  // missing or cannot be shrunk, it throws the reason and the card falls back to the PNG below.
  // Nothing is added to the archive until the whole table is ready.
  async function pictureTable(m,s,n,assets){
    if(fault('image'))throw Error(t('fault.image'));
    const originals=s.list.map(i=>(m.uiImages||[]).find(x=>x.url===i.src&&x.blob)),missing=originals.filter(o=>!o).length;
    if(missing)throw Error(t('card.imagesMissing',missing));
    const thumbs=await Promise.all(originals.map((o,k)=>coverThumb(m.smallImages?.get(o.url)||o.blob,...thumbSize(s.list[k].ratio)))).catch(e=>{throw Error(t('card.thumbFailed',e?.message||e));});
    // A lone \r is a line break to Markdown parsers too, and would end the table row.
    const cell=t=>t.replace(/\|/g,'\\|').replace(/\\?\$/g,'\\$').split(/\r\n?|\n/).filter(l=>l.trim()).join('<br>'),files=[];
    const rows=s.list.map((item,k)=>{const path=`assets/card-${safeName(m.id)}-${n}-pic${k+1}.jpg`,alt=item.alt.replace(/[[\]|\r\n]/g,' ').trim();files.push({path,blob:thumbs[k],messageId:m.id,width:thumbSize(item.ratio)[0],height:180,kind:'card-thumb'});
      return `| [![${alt}](${path})](${originals[k].path}) | ${cell(item.md)} |`;});
    if(fault('table'))throw Error(t('fault.table'));
    assets.push(...files);return {md:['| | |','| --- | --- |',...rows].join('\n'),layout:'table'};}
  const thumbSize=ratio=>{const [w,h]=String(ratio||'').split(':').map(Number);return [w>0&&h>0&&w<h?Math.round(180*w/h):240,180];};
  async function coverThumb(blob,width=240,height=180){
    if(fault('thumb'))throw Error(t('fault.thumb'));
    const bitmap=await createImageBitmap(blob),k=Math.max(width/bitmap.width,height/bitmap.height),w=bitmap.width*k,h=bitmap.height*k;
    const canvas=new OffscreenCanvas(width,height);canvas.getContext('2d').drawImage(bitmap,(width-w)/2,(height-h)/2,w,h);bitmap.close?.();
    return canvasFile(canvas,'image/jpeg',.85);}
  // Fault switch for the tests: chatExportFault='list'|'image'|'thumb'|'table'|'html'|'png' on this
  // script's own global. The page cannot reach it; on a real page set it from the extension's console context.
  const fault=stage=>globalThis.chatExportFault===stage;
  const pictureListOf=tree=>{try{if(fault('list'))throw Error('fault');return dilRender.pictureList?.(tree)||null;}catch{return null;}};
  // A card as one line of HTML in an Obsidian note (card-html.js): drawn with the card's picture, its
  // pictures and formulas put in here. Throws the reason it cannot be.
  // Formulas: Temml's MathML where the extension has it (loaded by the background worker), else the cards' own reader.
  const temmlReady=async()=>{if(!globalThis.temml)try{await chrome.runtime.sendMessage({type:'archive:math'});}catch{}};
  const formula=(tex,block)=>{try{if(globalThis.temml?.renderToString)return globalThis.temml.renderToString(tex.trim(),{displayMode:block,throwOnError:true,strict:false,trust:false,maxExpand:1000});}catch{}
    try{return dilRender.mathml?.(tex.trim(),block)||null;}catch{return null;}};
  async function cardHtml(m,s,prefix){const maker=globalThis.ChatExportCardHtml;
    if(fault('html'))throw Error(t('fault.html'));
    if(s.card.tex.length)await temmlReady();
    let block;try{block=maker.finish(s.card,{prefix,math:formula,picture:src=>(m.uiImages||[]).find(x=>x.url===src&&x.blob)?.path});}catch{throw Error(t('card.imagesMissing',s.card.images.length));}
    const problem=maker.check(block,DOMParser);
    if(problem)throw Error(t(`card.v.${problem[0]}`,problem[1]));
    return block;}
  // Each card becomes an image, with its text folded underneath (searchable, not duplicated on screen).
  // Pictures already drawn in the card are left out of the folded text.
  // Every card's outcome (table, png or text, and why a table fell back) goes into manifest.json.
  // Cards without a picture are reported once per message: how many, and the first reason.
  async function cardMarkdown(m,assets,warnings,cards,dialect,asHtml=false){let n=0;const obsidian=dialect==='obsidian',layout=layoutOf(dialect);const parts=[],failed=[];for(const s of m.segments)parts.push(await (async()=>{
    let fallback;
    if(asHtml&&s.kind==='card'&&(s.card||s.cardError)){
      try{if(!s.card)throw Error(s.cardError);const block=await cardHtml(m,s,`c${cards.length+1}-`);cards.push({messageId:m.id,card:++n,layout:'html'});return block;}
      catch(e){fallback=t(s.list?'card.htmlToTable':'card.htmlToPng',e?.message||String(e));}}
    if(s.kind==='card'&&s.list){try{const out=await pictureTable(m,s,n+1,assets);cards.push({messageId:m.id,card:++n,layout:out.layout,pictures:s.list.length,...(fallback?{fallback}:{})});return out.md;}catch(e){fallback=[fallback,e?.message||String(e)].filter(Boolean).join(t('list.sep'));}}
    if(s.kind!=='card'||!s.png||fault('png')){if(s.kind==='card'){cards.push({messageId:m.id,card:null,layout:'text',fallback});if(s.error)failed.push(s.error);}return s.md;}
    cards.push({messageId:m.id,card:n+1,layout:'png',fallback});
    const path=`assets/card-${safeName(m.id)}-${++n}.png`;
    assets.push({path,blob:new Blob([s.png],{type:'image/png'}),messageId:m.id,width:s.width,height:s.height,kind:'card-image'});
    // Issue #18: the card's Mermaid goes below its picture, unfolded, where Obsidian and GitHub draw it; a
    // drawing without words says nothing in the card's words, the picture has it. The PDF draws no Mermaid,
    // so there its code stays in the words.
    const mermaid=[],beside=s.tree?cardMd(s.tree,{pictured:true,...(dialect==='other'?{}:{mermaid})}):s.md;
    const diagrams=mermaid.map(x=>`\n\n${x}`).join('');
    const words=squeeze(beside.replace(/!\[[^\]]*\]\(([^)\s]+)\) ?/g,(x,u)=>m.drawnImages?.has(u)?'':x)).trim();
    // Open, it stands under its picture as a quote: the picture says the same. 卡片文字 off: the picture alone,
    // in Markdown and Obsidian only (its tip says so); the PDF keeps the words and their links.
    const text=words&&(dialect==='other'||cfg().cardText!==false)?`\n\n${layout==='open'?quoted(`**${t('md.cardText')}**\n\n${words}`):aside(t('md.cardText'),words,layout)}`:'';
    return `![${t('md.card')}${obsidian?`|${s.width}`:''}](${path})${diagrams}${text}`;
  })());
  if(failed.length)warnings.push(`${m.id}: ${failed.length>1?t('warn.cardImagesFailed',failed.length,failed[0]):t('warn.cardImageFailed',failed[0])}`);
  return parts.filter(Boolean).join('\n\n');}
  // A plain answer's groups of pictures and its charts (fast-text inserts). In an Obsidian note with HTML each is one
  // line of it: the pictures laid out as on ChatGPT, from their web addresses, and the chart drawn with its numbers
  // folded under it. Only where the text still has it as a block of its own; else, and without HTML, it stays
  // the pictures and the table it is. Only Obsidian reads a width in "![alt|250]", so generic Markdown has none.
  async function plainInserts(m,md,cards,dialect,asHtml){if(dialect==='other')return md;let n=0;
    for(const i of m.inserts||[]){let out=null,fallback;
      if(i.kind==='pictures'){const web=i.images.length>1&&i.images.every(p=>/^https:\/\/[^\s<>"]+$/i.test(p.src));
        if(asHtml)out=!web?null:i.width===200?`<div style="margin:12px 0">${mosaic(i.images.map(p=>({path:p.src,alt:p.alt})),true)}</div>`:globalThis.ChatExportCardHtml.row(i.images);
        // Three beside each other must fit a note 700 wide; generic Markdown has no widths.
        else if(dialect==='generic'||i.width===250)for(const p of i.images)md=md.split(`|${i.width}](${p.src})`).join(`${dialect==='generic'?'':'|225'}](${p.src})`);}
      else if(asHtml&&(i.card||i.cardError)){try{if(!i.card)throw Error(i.cardError);out=await cardHtml(m,i,`c${cards.length+1}-`);}catch(e){fallback=e?.message||String(e);}cards.push({messageId:m.id,card:++n,layout:out?'html':'text',fallback});}
      const at=out?`\n${md}\n`.indexOf(`\n${i.md}\n`):-1;if(at<0)continue;
      const before=md.slice(0,at).trimEnd(),after=md.slice(at+i.md.length).replace(/^\n+/,'');md=[before,out,after].filter(Boolean).join('\n\n');}
    return md;}
  const blocksOf=m=>dilRender&&m.dil?dilRender.appBlocks(m.dil,m.contentReferences):[];
  // Text the cards show only in another state, folded under the answer (card images show the default state).
  function withVariants(m,md,layout){if(!m.variants?.length)return md;const titles=new Map(blocksOf(m).map(b=>[b.invocationId,b.title]));
    const body=m.variants.map(v=>`**${v.label}**\n\n${v.md.replace(I18n.pattern('dil.appToken','g'),(x,id)=>t('md.appNamed',titles.get(id)||id))}`).join('\n\n');
    // A card drawn as the reader left it says so: its picture is not the state it first shows (main 1.3.87).
    const kept=m.dil?.savedState&&typeof m.dil.savedState==='object'&&!Array.isArray(m.dil.savedState);
    return `${md}\n\n${aside(t(kept?'md.variantsSaved':'md.variants'),body,layout)}`;}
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
  // 通用 Markdown cannot say how wide a picture is shown. Cards, app previews and animations are
  // drawn at twice their size to stay sharp, so in a column wider than ChatGPT's they would grow and
  // their text would be larger than the note's. They go as JPEG that carries its display size (EXIF
  // resolution, as a phone photo does): Chrome, Edge and Obsidian show it at the size ChatGPT does;
  // an app that ignores it shows the picture as before. JPEG is also a third of the PNG's size.
  // Since 1.3.111 the file is 1.5 times the shown size, not 2, at quality 0.85 (0.92 before): the 83 cards of a real export
  // were 11.8 MB, and this keeps their words sharp at 56% of that (prototypes/card-compress, 2026-12-14). A widget's
  // picture (WebP, from the HTML line) is done the same way.
  const CARD_SCALE=.75,CARD_QUALITY=.85;
  const HALF=new Set(['card-image','appblock-preview','learning-image']);
  function withDisplaySize(jpg,w,h,cw,ch){
    const tiff=new Uint8Array(108),d=new DataView(tiff.buffer);let o=8;
    tiff.set([0x4d,0x4d,0,42,0,0,0,8]);d.setUint16(o,4);o+=2;
    const data=62,exif=78,entry=(tag,type,value,short)=>{d.setUint16(o,tag);d.setUint16(o+2,type);d.setUint32(o+4,1);short?d.setUint16(o+8,value):d.setUint32(o+8,value);o+=12;};
    entry(0x11a,5,data);entry(0x11b,5,data+8);entry(0x128,3,2,true);entry(0x8769,4,exif);d.setUint32(o,0);
    d.setUint32(data,72*w);d.setUint32(data+4,cw);d.setUint32(data+8,72*h);d.setUint32(data+12,ch);
    o=exif;d.setUint16(o,2);o+=2;entry(0xa002,4,cw);entry(0xa003,4,ch);d.setUint32(o,0);
    const head=new Uint8Array([0xff,0xe1,0,0,0x45,0x78,0x69,0x66,0,0]);new DataView(head.buffer).setUint16(2,head.length-2+tiff.length);
    const out=new Uint8Array(jpg.length+head.length+tiff.length);out.set(jpg.subarray(0,2));out.set(head,2);out.set(tiff,2+head.length);out.set(jpg.subarray(2),2+head.length+tiff.length);return out;}
  async function displaySized(messages,assets){const renamed=new Map();
    await Promise.all(assets.map(async a=>{if(!HALF.has(a.kind)||!/\.(?:png|webp)$/i.test(a.path))return;
      try{const bitmap=await createImageBitmap(a.blob),w=Math.max(1,Math.round(bitmap.width*CARD_SCALE)),h=Math.max(1,Math.round(bitmap.height*CARD_SCALE)),canvas=new OffscreenCanvas(w,h),g=canvas.getContext('2d');
        g.imageSmoothingQuality='high';g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(bitmap,0,0,w,h);const cw=Math.round(bitmap.width/2),ch=Math.round(bitmap.height/2);bitmap.close?.();
        const jpg=new Uint8Array(await (await canvasFile(canvas,'image/jpeg',CARD_QUALITY)).arrayBuffer());
        const path=a.path.replace(/\.(?:png|webp)$/i,'.jpg');renamed.set(a.path,path);
        Object.assign(a,{path,blob:new Blob([withDisplaySize(jpg,w,h,cw,ch)],{type:'image/jpeg'})});}catch{}}));
    if(renamed.size)for(const m of messages)m.md=m.md.replace(/\]\((assets\/[^)\s]+)\)/g,(x,p)=>renamed.has(p)?`](${renamed.get(p)})`:x);}
  async function build(zip,mode){const html=mode==='html',pdf=mode==='pdf',dialect=Settings.dialect(cfg(),mode),escapes=Settings.escapesHtml(cfg(),mode),asHtml=Settings.cardsHtml(cfg(),mode);assertCurrent();const selected=ids();if(!selected.length)throw Error(t('err.selectOne'));
    // Card pictures that failed while the tab was in the background are drawn again first.
    if(zip&&!html){const n=state.messages.filter(m=>selected.includes(m.id)&&(m.dil?.code&&failedCards(m)||asHtml&&undrawnCharts(m))).length;if(n&&document.visibilityState==='visible'){$('status').textContent=t('status.rendering',n);await redrawCards(selected);assertCurrent();}}
    hiddenDuringExport=document.visibilityState==='hidden';const started=performance.now(),messages=[],assets=[],warnings=[],cards=[];
    for(const original of state.messages){if(!selected.includes(original.id))continue;
      // The PDF uses the cards as the ZIP does (picture lists as their stable table, never as HTML) and shows prose HTML as text, as the page does.
      // A message with cards goes through its cards even when they have no text at all (a drawing of
      // shapes): its picture, or its working card in the HTML. If nothing at all is left to show (no
      // text, no picture), ChatGPT's fallback text stands in.
      // (In the HTML page what a user typed is shown as typed, so it takes the text without that escaping.)
      // A question shows as typed, as on ChatGPT: 折叠块等特殊标签 is about the answers only (1.4.2).
      const fallbackText=original.role==='user'?(html?original.md:original.mdEscaped??original.md):escapes?original.mdEscaped??original.md:original.md;
      const withCards=zip&&original.segments&&(original.staticMd||original.segments.some(s=>s.kind==='card'));
      const text=withCards?((html?htmlSegments(original):await cardMarkdown(original,assets,warnings,cards,dialect,asHtml)).trim()||fallbackText):original.staticMd||await plainInserts(original,fallbackText,cards,dialect,zip&&asHtml);
      const layout=layoutOf(dialect),md=!original.staticMd&&original.rescuedMd?`${text}\n\n${aside(t('md.rescued'),original.rescuedMd,layout)}`:text;
      // Components added by ChatGPT after this version: their text is kept, and the note says which ones.
      if(original.unknownComponents?.length)warnings.push(`${original.id}: ${t('warn.unknownComponents',original.unknownComponents.join(', '))}`);
      if(original.dil?.code&&!original.staticMd&&original.renderError)warnings.push(`${original.id}: ${t(original.rescuedMd?'warn.renderRescued':'warn.renderFailed',original.renderError)}`);// keptHtml: tags ChatGPT shows as text work in this page (its head says so, html-export).
      const keptHtml=html&&!withCards&&!original.staticMd&&original.role!=='user'&&!escapes?original.proseTags:undefined;
      messages.push({...original,keptHtml,md:withVariants(original,md,layout).replace(/!\[[^\]]*\]\(assets\/(?!card-)[^)]+\)/g,'')});
    }
    // The shared links are made while the pictures are copied; the card that asks counts once they are found.
    shotGap=0;const search=new Promise(r=>{searched=r;});const linking=learningLinks(messages,mode,search);linking.catch(()=>{});
    try{if(zip){await attachData(messages,assets,warnings,html,dialect,asHtml);if(dialect!=='other')await displaySized(messages,assets);}
    // Only the text: what the ZIP would hold is named where it was.
    else for(const m of messages)m.md=m.md.replace(mapLink,'').replace(learningLink,'').replace(/\[((?:\\.|[^\]\\])*)\]\(attachment:[\w-]+\)/g,(_,name)=>t('md.attachmentInZip',name)).replace(/\[([^\]]*)\]\(datatable:[\w-]+\)/g,(_,label)=>t('md.tableInZip',label)).replace(/!\[[^\]]*\]\(asset:[\w-]+\)/g,()=>t('md.imageInZip')).replace(/\[([^\]]*)\]\(sandbox:\/[^)\s]+\)/g,(_,name)=>t('md.codeFileInZip',name)).replace(widgetToken,(_,id)=>t('md.appInZip',blocksOf(m).find(b=>b.invocationId===id)?.title||id));
      searched();if(notice.asking())$('status').textContent=t('status.learningShareAsk');
      runMark('attach');putLearningLinks(messages,warnings,await linking);runMark('links');assertCurrent();}
      // Pictures missed (a tab in the background) are said in the file, by placeholders; no card here.
    catch(e){sharing?.abort();notice.close();throw e;}
    const data={...state,messages,warnings:[...new Set([...state.warnings.filter(w=>selected.some(id=>w.startsWith(`${id}:`))),...warnings])]};
    // The PDF reads its sections by the plain source line and role headings, so the Markdown settings stay out of it.
    const v=cfg(),md=api.markdown(data,selected,state.url,pdf?{}:{titled:dialect==='other'?undefined:(title,body)=>aside(title,body,layoutOf(dialect)),polish:dialect!=='other',format:dialect==='other'?null:dialect==='obsidian'?'Obsidian Markdown':'Markdown',...(mode==='obsidian'?{yaml:v.obsYaml,model:v.obsModel,timestamps:v.obsTimestamps}:{yaml:v.yaml,model:v.model,timestamps:v.timestamps}),roles:{user:Settings.role(v,'user'),assistant:Settings.role(v,'assistant')},created:state.raw?.create_time??state.messages[0]?.createTime});state.timings.prepareMs=performance.now()-started;
    return {md,assets,warnings:data.warnings,messages:selected,cards,items:messages};
  }
  // Data-first archive: original images via the files API and Intelligent UI
  // data as stored on the message, all in parallel and without the page.
  // How long each step of an export took, in seconds, for whoever looks into a slow one: written on the
  // HTML page's head (meta export-run). Steps: download, shrink, page (widgets on the page), frame (the rest, in
  // the hidden frame; frame-up = until its chat showed), attach (all of attachData after that; galleries, maps and
  // widgets are parts of it), links (shared links), place (the rest, until the HTML is built).
  // Reading the chat and drawing its cards happen once, before any export; their times are told with each export's own (1.3.73).
  const readRun=()=>{const tm=state?.timings,r=tm?.render,d=x=>Math.round((x||0)/100)/10,most=k=>Math.max(0,...(r?.messages||[]).map(m=>typeof k==='function'?k(m):m[k]||0));if(!tm)return '';
    return `read ${d(tm.readMs)} cards ${d(tm.renderMs)} (pictures ${d(most('picturesMs'))} sandbox ${d(r?.sandboxLoadMs)} draw ${d(most(m=>(m.evaluateMs||0)+(m.fontsMs||0)+(m.cardsMs||0)))} inside ${d(most('totalMs'))} trip ${d(most('roundTripMs'))} warm ${r?.warmup?.pending?"-":d(r?.warmup?.warmupMs)} all ${d(r?.allMs)} apps ${d(most(m=>Math.max(0,...(m.appBlocks||[]).map(b=>b.ms||0))))}) `;};
  let runAt=0,runTimes={};const runStart=()=>{runAt=performance.now();runTimes={};},runMark=name=>{const now=performance.now();runTimes[name]=Math.round((now-runAt)/100)/10;runAt=now;},runSum=async(name,work)=>{const t=performance.now();try{return await work;}finally{runTimes[name]=Math.round(((runTimes[name]||0)+(performance.now()-t)/1000)*10)/10;}};
  async function attachData(messages,assets,warnings,html=false,dialect='other',asHtml=false){runStart();
    const obsidian=dialect==='obsidian',layout=layoutOf(dialect),caption=dialect!=='other';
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
      Promise.all(messages.filter(m=>m.dil).map(async m=>{
        // HTML: a group shows eight pictures at most, as the HTML export always had them; Markdown keeps every one (1.3.31).
        if(html)m.md=m.md.split('\n').map(l=>{const f=[...l.matchAll(/!\[[^\]]*\|200\]\([^)\s]+\)/g)];return f.length>8&&!l.replace(/!\[[^\]]*\|200\]\([^)\s]+\)/g,'').trim()?f.slice(0,8).map(x=>x[0]).join(' '):l;}).join('\n');
        // Markdown: the folded pictures of a group go as 图集 says (foldedOf, galleryMode); the ones not downloaded for the cards come now.
        if(caption){let have=m.uiImages||[],drop=new Set();const got=new Set(have.map(i=>i.url));
        if(caption&&galleryMode(layout)==='shown'){const f=foldedOf(m.md),shows=inCards(m);m.md=f.md;drop=new Set([...f.urls].filter(u=>!shows(u)));
          // 图集 只留显示的: how many are not in the files is said at the end, as the HTML says it in its head (1.3.111).
          if(drop.size)warnings.push(`${m.id}: ${t('warn.galleryLeftOut',drop.size)}`);have=have.filter(i=>!drop.has(i.url));}
        // Not downloaded for the cards (foldedEarly), and wanted now.
        const rest=uiImageUrls(m).filter(u=>!got.has(u)&&!drop.has(u));
        return {m,images:[...have,...rest.length?await api.downloadUrls({urls:rest,fetch:request,fetchImage,signal,prefix:`assets/ui-${safe(m.id)}-${m.uiImages?'more-':''}`}):[]]};}
        const shown=html&&cfg().htmlGallery==='shown',get=(urls,more)=>api.downloadUrls({urls,fetch:request,fetchImage,signal,prefix:`assets/ui-${safe(m.id)}-${more}`});
        // leftOut: some of this answer's pictures are not in the file (the page's head says so, html-export).
        // A card's gallery folds its fourth and later, unless one also stands in the answer's text. When the answer was read
        // for another format they were downloaded, and go here (1.3.93: they stayed in the file, whose head said they had not).
        const folded=new Set(shown?api.dilFoldedUrls(m.dil).filter(u=>!m.md.includes(u)):[]);m.leftOut=folded.size>0;
        if(folded.size)withoutPictures(m,folded);
        if(!m.uiImages)return {m,images:await get((skip=>{if(skip.size)m.leftOut=true;return uiImageUrls(m).filter(u=>!skip.has(u)&&!folded.has(u));})(shown?dropFolded(m):new Set()),'')};
        // Read without the folded gallery pictures (foldedEarly). This export shows three too: they leave the text, as
        // the downloaded ones do later (sizeGalleries). Any other export fetches them now.
        const skipped=m.foldedSkipped||new Set(),rest=[...skipped].filter(u=>!m.uiImages.some(i=>i.url===u));
        if(shown){if(rest.length){m.leftOut=true;m.md=m.md.split('\n').map(l=>{const n=l.replace(/!\[[^\]]*\|200\]\(([^)\s]+)\) ?/g,(x,u)=>rest.includes(u)?'':x);return n===l?l:n.trimEnd();}).join('\n');}}
        else if(rest.length)m.uiImages=[...m.uiImages,...await get(rest,'more-')];
        return {m,images:m.uiImages};})),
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
      m.md=m.md.split(link).join(`](${f.localPath})`);
      // A PDF can be read in the note: folded under its link.
      if(obsidian&&/\.pdf$/i.test(f.localPath))m.md=m.md.split('\n').map(line=>line.includes(`](${f.localPath})`)&&!line.startsWith('>')?`${line}\n\n> [!note]- ${a.name.replace(/[\\[\]]/g,'\\$&')}\n> ![](${f.localPath}#height=600)`:line).join('\n');}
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
    const byId=new Map(files.map(f=>[f.fileId,f]));runMark('download');if(html){await shrinkMade(files,messages);await packPng(files);await fitPictures(messages);}
    // Markdown and Obsidian (1.3.111): unless 保留原图, a picture ChatGPT made is kept as a JPEG of 1600 px at most and a large
    // PNG of the chat as a WebP, as the HTML does them (a made picture is 1.5 to 1.9 MB as PNG).
    else if(caption&&!cfg().galleryOriginals){await shrinkMade(files,messages,true);await packPng(files);}
    runMark('shrink');
    for(const f of files)if(f.blob)assets.push({path:f.path,blob:f.blob,fileId:f.fileId,shrunk:f.shrunk,packed:f.packed,messageId:messages.find(m=>(m.images||[]).some(i=>i.fileId===f.fileId))?.id,kind:'original-image'});
    const widths=obsidian?await assetWidths(messages,byId):null;
    for(const m of messages)m.md=m.md.replace(/!\[([^\]]*)\]\(asset:([\w-]+)\)/g,(_,alt,id)=>{const f=byId.get(id),w=widths?.get(id);if(f?.blob)return `![${w?sized(alt,w):alt}](${f.path})`;warnings.push(`${m.id}: ${t('warn.imageFailed',id,f?.error||t('err.unknown'))}`);return t('md.imageFailed',id);});
    if(obsidian)for(const m of messages)if(m.role==='user')m.md=sideBySide(m.md);else if(m.images?.some(i=>i.made))m.md=madeRows(m.md,new Set(m.images.filter(i=>i.made).map(i=>byId.get(i.fileId)?.path).filter(Boolean)));
    if(caption)await mermaidPictures(messages,assets,layout);
    // A plain reply can hold a ChatGPT animation too (a chat opened from its shared link starts with one).
    freezeOn=html&&!!globalThis.ChatExportWidgetFreeze?.take;
    for(const m of messages){m.charts=freezeOn&&m.segments&&dilRender?.chartNodes?dilRender.chartNodes(m.segments).length:0;m.inner=freezeOn&&m.segments&&dilRender?.innerWidgets?innerParts(m.segments):null;if(!m.inner?.items.length)m.inner=null;}
    const learningShots=await shootLearning(messages);searched();freezeOn=false;runMark('frame');
    for(const m of messages)if(!m.dil){await captureMaps(m,assets,warnings,html,obsidian);await captureLearning(m,assets,warnings,learningShots,caption,obsidian,html);}
    for(const {m,images} of uiData){
      const path=`ui/msg-${safe(m.id)}.json`,localAssets={};
      for(const image of images){if(image.blob){localAssets[image.url]=image.path;assets.push({path:image.path,blob:image.blob,messageId:m.id,kind:'ui-image'});m.md=m.md.split(`](${image.url})`).join(`](${image.path})`);}else warnings.push(`${m.id}: ${t('warn.uiImageFailed',image.error)}`);}
      if(caption){let drawn;if(obsidian&&asHtml&&galleryMode(layout)!=='sheet')await mosaicGalleries(m,images);else drawn=await sheetGalleries(m,images,assets,layout);
        if(obsidian)await rowGalleries(m,images);await trimPictures(m,assets,localAssets,drawn);}
      else if(!html)await stripGalleries(m,images,assets);else await runSum('galleries',sizeGalleries(m,assets,localAssets));
      await runSum('maps',captureMaps(m,assets,warnings,html,obsidian));await runSum('widgets',captureLearning(m,assets,warnings,learningShots,caption,obsidian,html));
      const blocks=blocksOf(m).map(b=>({...b,path:`ui/appblock-${safe(m.id)}-${safe(b.id)}.html`})),linked=new Set();
      for(const b of blocks)assets.push({path:b.path,blob:new Blob([dilRender.standaloneHtml(b)],{type:'text/html'}),messageId:m.id,kind:'appblock'});
      // The preview image goes above the link; inside a folded card note each new line keeps the quote prefix.
      m.md=m.md.replace(/^([> ]*)(.*?)\u0000APPBLOCK:([^\u0000]*)\u0000/gm,(_,quote,before,id)=>{const b=blocks.find(x=>x.invocationId===id);if(!b)return `${quote}${before}${t('md.appMissing',id)}`;linked.add(b.path);
        const shot=m.appPreviews?.[id],lines=[];
        if(shot?.png){const png=b.path.replace(/^ui\//,'assets/').replace(/\.html$/,'.png');assets.push({path:png,blob:new Blob([shot.png],{type:'image/png'}),messageId:m.id,width:shot.width,height:shot.height,kind:'appblock-preview'});lines.push(`![${obsidian?sized(t('md.appPreview',b.title),shot.width):t('md.appPreview',b.title)}](${png})`,'');}
        else if(shot?.error)warnings.push(`${m.id}: ${t('warn.appPreviewFailed',b.title,shot.error)}`);
        const link=t('md.appLink',b.title,`[${b.path}](${b.path})`);
        // GitHub draws no box inside a quote.
        if(layout==='fold')lines.push(`> [!chatgpt-appblock] ${link}`);else if(layout==='box'&&!quote.includes('>'))lines.push('> [!NOTE]',`> ${link}`);else lines.push(link);
        return `${quote}${before}${lines.join(`\n${quote}`)}`;});
      // AppBlocks hidden in the default state (e.g. behind a checkbox) are still listed.
      const hidden=blocks.filter(b=>!linked.has(b.path)).map(b=>`- ${t('md.hiddenApp',b.title,`[${b.path}](${b.path})`)}`).join('\n');
      const record={messageId:m.id,format:'model_dil_v2',source:m.dilSource,staticMarkdown:m.staticMd??null,variants:m.variants||[],renderError:m.renderError??null,rescuedMarkdown:m.rescuedMd??null,unknownComponents:m.unknownComponents||[],appBlocks:blocks.map(({id,invocationId,title,path})=>({id,invocationId,title,path})),localAssets,dil:m.dil,contentReferences:m.contentReferences};
      // The raw interface data is for developers (高级 → 附带界面数据).
      if(cfg().uiFolder)assets.push({path,blob:new Blob([JSON.stringify(record,null,2)],{type:'application/json'}),messageId:m.id,kind:'ui-data'});
      // Replies that compiled to plain prose need no pointer in the note; their JSON is still saved.
      // The raw data stays in ui/ (listed in manifest.json) without a pointer in every reply.
      if(hidden)m.md+=layout==='fold'?`\n\n> [!chatgpt-appblock]- ${t('md.hiddenApps')}\n${quoted(hidden)}\n`:`\n\n${aside(t('md.hiddenApps'),hidden,layout)}\n`;
    }
  }
  // A title can end in a newline or spaces ("化工工艺教学 \n"); Windows also drops trailing dots.
  // 整段对话导出为 HTML: the archive pass above, then html-export.js lays out the page. Card
  // segments stay tokens, which the page replaces with working cards.
  // A writing block (an email, a document) stands in a frame on ChatGPT: its start and end are marked for html-export.js.
  const framedMd=tree=>dilRender.toMarkdown(tree,{widget:id=>`\u0000APPBLOCK:${id}\u0000`,writing:(p,body)=>body?`\u0000WB:${/^[\w-]*$/.test(p.variant||'')?p.variant||'':''}:${encodeURIComponent(p.subject||'')}\u0000\n\n${body}\n\n\u0000WBEND\u0000`:body});
  // A table or a list with something Markdown cannot write, and a deck of cards (dil-render rich): its place
  // is marked (RICH:segment:child), and html-export.js draws it there as the card renderer does. The text
  // around it is written as before.
  const richMd=(s,i)=>{const kids=s.tree.children,out=[];let run=[];const flush=()=>{if(run.length)out.push(framedMd({type:'Fragment',props:{},children:run}));run=[];};
    kids.forEach((n,j)=>{if(dilRender.rich?.(n)){flush();out.push(`\u0000RICH:${i}:${j}\u0000`);}else run.push(n);});flush();return out.filter(Boolean).join('\n\n');};
  const htmlSegments=m=>m.segments.map((s,i)=>{const kids=s.tree?.children;
    if(s.kind==='card')return `\u0000CARD:${i}\u0000`;
    if(s.md&&Array.isArray(kids)&&!fault('rich')&&kids.some(n=>dilRender.rich?.(n)))try{return richMd(s,i);}catch{}
    return s.md&&(kids||[]).some(n=>n?.type==='writing-block')?framedMd(s.tree):s.md;}).filter(Boolean).join('\n\n');
  // The Mermaid diagrams of an answer that ChatGPT has drawn on the page right now, in page order
  // (only the turns near the screen are on the page; one shown as its source has no diagram). The
  // HTML page shows them when there is one for every Mermaid block of the answer, else the code.
  const drawnDiagrams=m=>{if(m.role==='user'||!/mermaid/i.test(m.md||''))return null;const id=String(m.id).replace(/["\\]/g,'\\$&');
    try{return [...new Set(onScreen(['data-dil-message-id','data-response-body','data-chatgpt-selection-message-id'].map(a=>`[${a}="${id}"] svg[id^="chatgpt-mermaid"]`).join(',')))].map(svg=>svg.outerHTML);}catch{return null;}};
  // A Mermaid block ChatGPT has not drawn on the page right now is drawn here from its code, with the
  // tiny build of Mermaid (11.6.1: no mindmap, no architecture diagram) that the background worker
  // puts into this tab the first time an export needs it. Nothing of ChatGPT's is opened or scrolled
  // for it. The colours are near ChatGPT's own, not the same. One answer is [svg or null per block]:
  // null (a kind the build does not know, a mistake in the code, more than 5 s for one or 15 s for
  // all) leaves the code. Mermaid measures in a box off the screen that is taken away afterwards.
  const DIAGRAM_FONT='ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,Arial,sans-serif';
  let diagramSet=false,diagramRun=0;
  const drawDiagrams=async sources=>{
    if(!globalThis.mermaid){const r=await chrome.runtime.sendMessage({type:'archive:diagram'});if(r?.error)throw Error(r.error);}
    const M=globalThis.mermaid;if(!M?.render)throw Error('Mermaid could not be loaded');
    if(!diagramSet){diagramSet=true;M.initialize({startOnLoad:false,securityLevel:'strict',suppressErrorRendering:true,theme:'base',fontFamily:DIAGRAM_FONT,
      themeVariables:{fontFamily:DIAGRAM_FONT,fontSize:'14px',primaryColor:'#e1f4e9',primaryBorderColor:'#c3e6d1',primaryTextColor:'#14532d',lineColor:'#a3a3a3',secondaryColor:'#fdf0c4',secondaryBorderColor:'#e5c96a',tertiaryColor:'#f7f7f7',tertiaryBorderColor:'#e5e5e5',edgeLabelBackground:'#ffffff',noteBkgColor:'#fdf0c4',noteBorderColor:'#e5c96a',pie1:'#7fcaa3',pie2:'#f1cf73',pie3:'#93bdea',pie4:'#f0a3a3',pie5:'#c4b2ea',pie6:'#8ed3d3',pie7:'#f3b98a',pie8:'#b9c2cc',pieStrokeColor:'#ffffff',pieStrokeWidth:'1px',pieOuterStrokeColor:'#e5e5e5',pieOuterStrokeWidth:'1px',pieOpacity:'1',xyChart:{backgroundColor:'#ffffff',plotColorPalette:'#59b788,#e0a93b,#5b9bd5,#d96c6c,#9b84d6,#4fb3b3'}}});}
    const box=document.createElement('div');box.setAttribute('aria-hidden','true');box.style.cssText='position:fixed;left:-10000px;top:0;width:768px;visibility:hidden;pointer-events:none';document.body.append(box);
    const out=[],until=Date.now()+15000;
    // A quadrant chart with words that are not Latin (中文) in its axes or points is refused by this Mermaid
    // unless they are in quotes; ChatGPT's newer one takes them as they are (2026-12-06). So a quadrant chart
    // that fails is tried once more with them quoted.
    const quoted=source=>{if(!/^\s*quadrantChart\b/.test(source))return null;const q=v=>`"${v.trim().replace(/"/g,'')}"`;
      return source.split('\n').map(l=>{let m;
        if((m=/^(\s*[xy]-axis\s+)(.+?)(\s*-->\s*)(.+)$/.exec(l)))return m[1]+q(m[2])+m[3]+q(m[4]);
        if((m=/^(\s*(?:[xy]-axis|quadrant-[1-4])\s+)(.+)$/.exec(l)))return m[1]+q(m[2]);
        if((m=/^(\s*)([^\s"][^:"]*?)(\s*:\s*\[.+)$/.exec(l)))return m[1]+q(m[2])+m[3];
        return l;}).join('\n');};
    try{for(const source of sources){let svg=null;
      if(typeof source==='string'&&source.length<=50000)for(const text of [source,quoted(source)]){if(svg||!text||Date.now()>=until)break;
        try{const id=`cx-mermaid-${Date.now().toString(36)}-${diagramRun++}`;let late;
          svg=(await Promise.race([Promise.resolve(M.parse(text)).then(()=>M.render(id,text,box)),new Promise((_,no)=>{late=setTimeout(()=>no(Error('slow')),5000);})]).finally(()=>clearTimeout(late)))?.svg||null;}catch{}}
      out.push(typeof svg==='string'?svg:null);}}
    finally{box.remove();}
    return out;};
  // Mermaid in Markdown and Obsidian (1.3.111, as the user chose 2026-12-14): the diagram as a picture, drawn here as the
  // HTML export draws one ChatGPT has not drawn (drawDiagrams), and its code under it in a note, in a block not marked
  // mermaid (GitHub and Obsidian would draw that one again). One that cannot be drawn stays the code it was. Only where
  // the export has files (ZIP, Obsidian): a single .md keeps the code.
  const MERMAID=/^(`{3,}|~{3,})[ \t]*mermaid[ \t]*\n([\s\S]*?)\n\1[ \t]*$/gim;
  async function mermaidPictures(messages,assets,layout){
    for(const m of messages){if(m.role==='user'||!/mermaid/i.test(m.md||''))continue;const found=[...m.md.matchAll(MERMAID)];if(!found.length)continue;
      let svgs=[];try{svgs=await drawDiagrams(found.map(f=>f[2]));}catch{continue;}let n=0,k=0;
      m.md=m.md.replace(MERMAID,(all,mark,code)=>{const file=svgFile(svgs[k++]);if(!file)return all;
        const path=`assets/mermaid-${safeName(m.id)}-${++n}.svg`,label=t('md.mermaid');
        assets.push({path,blob:new Blob([file.text],{type:'image/svg+xml'}),messageId:m.id,kind:'mermaid-image'});
        const tick='`'.repeat(Math.max(3,...[...code.matchAll(/`+/g)].map(x=>x[0].length+1)));
        return `![${layout==='fold'?sized(label,file.width):label}](${path})\n\n${aside(t('md.mermaidCode'),`${tick}\n${code}\n${tick}`,layout)}`;});}}
  // A drawing as a file of its own: as wide and high as it is drawn (Mermaid writes width="100%"), on white so it can be
  // read on a dark page too, and written as XML (Mermaid gives the page's HTML, which a picture file cannot be).
  function svgFile(svg){if(typeof svg!=='string')return null;
    try{const holder=document.createElement('div');holder.innerHTML=svg;const el=holder.querySelector('svg');if(!el)return null;
      const box=(el.getAttribute('viewBox')||'').trim().split(/[\s,]+/).map(Number);if(box.length!==4||!(box[2]>0&&box[3]>0))return null;
      const [x,y,w,h]=box;el.setAttribute('width',String(Math.ceil(w)));el.setAttribute('height',String(Math.ceil(h)));el.style.removeProperty('max-width');if(!el.getAttribute('style'))el.removeAttribute('style');
      if(!el.getAttribute('xmlns'))el.setAttribute('xmlns','http://www.w3.org/2000/svg');
      const back=document.createElementNS('http://www.w3.org/2000/svg','rect');for(const [k,v] of Object.entries({x,y,width:w,height:h,fill:'#fff'}))back.setAttribute(k,String(v));el.prepend(back);
      return {text:new XMLSerializer().serializeToString(el),width:Math.min(COLUMN,Math.ceil(w))};}catch{return null;}}
  // Temml is loaded into this tab by the background worker the first time an export has formulas.
  const loadMath=async()=>{if(globalThis.temml)return;const r=await chrome.runtime.sendMessage({type:'archive:math'});if(r?.error)throw Error(r.error);};
  async function htmlBlob(result){const form=cfg().htmlForm,exporter=globalThis.ChatExportHtml;
    if(!exporter)throw Error(t('err.htmlModule'));
    for(const m of result.items)m.diagrams=drawnDiagrams(m);
    $('status').textContent=t('status.buildingHtml');
    const out=await exporter.build({title:state.title,url:state.url,version,form,roles:{user:Settings.role(cfg(),'user'),assistant:Settings.role(cfg(),'assistant')},maps:cfg().htmlMap,gallery:cfg().htmlGallery,codeScroll:cfg().htmlCodeScroll,pack:cfg().htmlPack,loadMath,drawDiagrams,run:(runMark('place'),readRun()+Object.entries(runTimes).map(([k,v])=>`${k} ${v}`).join(' ')+(shotRun?` | ${shotRun}`:'')),items:result.items,assets:result.assets,warnings:result.warnings,exportedAt:new Date().toISOString()});
    result.htmlStats=out.stats;
    if(form==='single')return new Blob([out.html],{type:'text/html;charset=utf-8'});
    const zip=new JSZip();zip.file('conversation.html',out.html);for(const f of out.files)zip.file(f.path,f.blob);
    if(cfg().htmlManifest)zip.file('manifest.json',JSON.stringify({version,format:'html',form,source:state.url,messages:result.messages,warnings:result.warnings,html:out.stats,assets:out.files.map(f=>f.path),exportedAt:new Date().toISOString()},null,2));
    return zip.generateAsync({type:'blob'});}
  // 文件名 settings: title and date in the chosen order, the version at the end only when asked.
  function filename(ext){return `${Settings.fileBase(cfg(),{title:state.title})}.${ext}`;}
  async function run(mode,deliver){if(busyFlag)return;controller=new AbortController();busy(true);const started=performance.now();let done=false;try{await settings.ready;
    const result=await build(mode==='zip'||mode==='html'||mode==='pdf'||mode==='obsidian',mode);if(mode!=='html'){$('output').value=result.md;if(mode==='preview')$('output').hidden=false;}
    const toZip=mode==='zip'||mode==='obsidian'&&!deliver;
    if(mode==='pdf'||mode==='obsidian'&&deliver){assertCurrent();await deliver(result);}
    else if(mode!=='preview'){let blob;if(mode==='html')blob=await htmlBlob(result);else if(toZip){
      // Obsidian's ZIP holds the note's folder as the notes folder would get it: <name>/<name>.md and its files.
      const zip=new JSZip(),dir=mode==='obsidian'?`${Settings.fileBase(cfg(),{title:state.title})}/`:'';zip.file(dir?`${dir}${dir.slice(0,-1)}.md`:'conversation.md',result.md);for(const asset of result.assets)zip.file(dir+asset.path,asset.blob);
      // run: how long each step took (as the HTML's head has it), for whoever looks into a slow export (1.3.111).
      const manifest={run:readRun()+Object.entries(runTimes).map(([k,v])=>`${k} ${v}`).join(' ')+(shotRun?` | ${shotRun}`:''),version,loadedVersion:(()=>{try{return chrome.runtime.getManifest?.().version??null;}catch{return null;}})(),source:state.url,exportProfile:{kind:mode,profile:cfg().profile,format:Settings.dialect(cfg(),mode),layout:Settings.layout(cfg(),mode),cardsHtml:Settings.cardsHtml(cfg(),mode),proseHtml:Settings.escapesHtml(cfg(),mode)?'escape':'keep',gallery:cfg().gallery,galleryOriginals:cfg().galleryOriginals,cardText:cfg().cardText,yaml:mode==='obsidian'?cfg().obsYaml:cfg().yaml,uiFolder:cfg().uiFolder},visibility:{hiddenDuringExport,atEnd:document.visibilityState},messages:result.messages,warnings:result.warnings,cards:result.cards,timings:{...state.timings,exportPrepareMs:performance.now()-started},assets:result.assets.map(({path,messageId,width,height,tiles,kind})=>({path,messageId,width,height,tiles,kind})),exportedAt:new Date().toISOString()};
      // The export record is for developers, like ui/: only with 高级 → 附带调试数据 (what went wrong is also at the end of the Markdown).
      if(cfg().uiFolder)zip.file(`${dir}manifest.json`,JSON.stringify(manifest,null,2));blob=await zip.generateAsync({type:'blob'});
    }else blob=new Blob([result.md],{type:'text/markdown;charset=utf-8'});
    assertCurrent();const url=URL.createObjectURL(blob);try{await send({type:'archive:download',url,filename:filename(toZip?'zip':extOf(mode)),saveAs:cfg().saveAs});}finally{setTimeout(()=>URL.revokeObjectURL(url),60000);}}
    const list=items=>items.filter(Boolean).join(t('list.sep')),notes=result.warnings.length;lastWarn='';
    if(mode==='html'){done=true;const h=result.htmlStats;
      const text=t('status.htmlDone',cfg().htmlForm==='single'?t('side.htmlSingle'):t('set.htmlForm.folder'),seconds(performance.now()-started),list([t('count.liveCards',h.cards),t('count.apps',h.appBlocks),t('count.maps',h.maps),t('count.assetFiles',h.assets)]))+(notes?`\n${t('status.moreNotesHtml',notes)}`:'');
      if(notes)lastWarn=text;$('status').textContent=text;return;}
    const n=kind=>result.assets.filter(a=>a.kind===kind).length;
    const saved=list([t('count.images',n('original-image')),cfg().uiFolder&&t('count.uiData',n('ui-data')),t('count.cardImages',n('card-image')),t('count.apps',n('appblock'))+(n('appblock-preview')?t('count.previews',n('appblock-preview')):''),n('code-file')&&t('count.codeFiles',n('code-file')),n('attachment')&&t('count.attachments',n('attachment')),n('data-table')&&t('count.dataTables',n('data-table'))]);
    const text=(mode==='pdf'?`${t('status.pdfOpening')}\n`:mode==='obsidian'&&deliver?`${t('status.obsidianWriting')}\n`:'')+t(mode==='preview'?'status.previewTimes':'status.exportTimes',seconds(state.timings.readMs),seconds(performance.now()-started))+t('status.saved',saved)+(notes?`\n${t('status.moreNotes',notes)}`:'');
    if(notes)lastWarn=text;$('status').textContent=text;
    done=mode!=='preview'&&mode!=='pdf';
  }catch(e){fail(e.message);if(mode==='pdf')deliver?.(null);if(e.reread)setTimeout(()=>load());}finally{busy(false);
    // 导出后自动关闭侧边栏: the result then shows above the buttons beside the input box.
    if(done&&cfg().autoClose&&!host.hidden&&resident){closeSidebar();toast($('status').textContent);}}}
  // The print page runs in a hidden frame of this tab, so the print dialog opens over ChatGPT and no
  // tab is left behind. Once the frame says it is ready, it receives the Markdown and the images
  // (Blobs) of the export; it never reads the ChatGPT page. It says when the dialog has closed and is
  // removed then. Tests and the live bundle supply the frame's window (ChatExportPrintFrame).
  function runPdf(){if(busyFlag)return;const page=chrome.runtime.getURL('print.html'),origin=chrome.runtime.getURL('').replace(/\/$/,'');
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
      tab.postMessage({type:'pdf:document',locale:I18n.locale,md:result.md,documentTitle:pdfName,version,source:state.url,exportedAt:new Date().toISOString(),warnings:result.warnings,
        assets:result.assets.filter(a=>/\.(?:png|jpe?g|gif|webp|svg)$/i.test(a.path)).map(({path,blob,width,height,kind})=>({path,blob,width,height,kind}))},origin);});}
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
  // In an incognito window the links are kept only in this page, until it is closed or reloaded:
  // chrome.storage.local is one for normal and incognito windows, and a chat's id with the name of
  // its note would stay there, readable from the normal windows, after the incognito ones are closed.
  const NOTES='chatExportObsidianNotes',notesArea=(()=>{try{return chrome.storage?.local||null;}catch{return null;}})();
  const incognito=(()=>{try{return !!chrome.extension?.inIncognitoContext;}catch{return false;}})();
  let notes={};
  const pageNotes=()=>{try{return JSON.parse(localStorage.getItem(NOTES)||'{}')||{};}catch{return {};}};
  (async()=>{if(incognito)return;const old=pageNotes();if(!notesArea){notes=old;return;}
    try{const stored=(await notesArea.get(NOTES))?.[NOTES]||{};notes={...old,...stored};
      if(Object.keys(old).length)await notesArea.set({[NOTES]:notes});
      try{localStorage.removeItem(NOTES);}catch{}
      obsidianState();}catch{if(!Object.keys(notes).length)notes=old;}})();
  try{chrome.storage.onChanged.addListener((changes,area)=>{if(!incognito&&area==='local'&&changes[NOTES]){notes=changes[NOTES].newValue||{};obsidianState();}});}catch{}
  // Read before writing, so a link saved meanwhile in another ChatGPT tab is kept.
  async function saveNote(key,url){notes={...notes,[key]:url};if(incognito)return;
    if(!notesArea){try{localStorage.setItem(NOTES,JSON.stringify(notes));}catch{}return;}
    try{await notesArea.set({[NOTES]:{...(await notesArea.get(NOTES))?.[NOTES],[key]:url}});}catch{}}
  function savedNote(){return notes[target().id]||'';}
  function obsidianState(){const url=savedNote();for(const b of [$('obsOpen'),D('dOpen')]){b.disabled=!url;b.title=url?t('side.obsOpenTip'):t('panel.obsOpenFirst');}}
  function openSaved(){const url=savedNote();if(url.startsWith('obsidian://open?'))location.href=url;return url;}
  // The path is a link: clicking it opens the note in Obsidian, as 打开 does.
  function opened(m,key){const at=document.createElement('a');at.className='chip link';at.textContent=String(m.path).split('/').join(' / ');at.title=t('obs.openNote');
    if(String(m.url).startsWith('obsidian://open?'))at.href=m.url;
    $('status').replaceChildren(t('status.obsSaved'),at,'\n'+t('status.obsOpening'));if(!String(m.url).startsWith('obsidian://open?'))return;
    if(key)saveNote(key,m.url);
    obsidianState();location.href=m.url;}
  function runObsidian(){if(obsDownload())return run('obsidian');const key=target().id;return run('obsidian',async result=>{const sender=globalThis.ChatExportObsidian;
    if(!sender)throw Error(t('err.obsNoModule'));
    const id=crypto.randomUUID();
    const sent=new Promise((ok,reject)=>{const timer=setTimeout(()=>{obsidianJob=null;reject(Error(t('err.obsNoResponse')));},30000);
      obsidianJob={id,connected:port=>{clearTimeout(timer);
        port.onMessage.addListener(m=>{if(m.type==='received')ok();else if(m.type==='written')opened(m,key);});
        port.onDisconnect.addListener(()=>reject(Error(t('err.obsClosed'))));
        sender.sendJob(port,{meta:{title:Settings.fileBase(cfg(),{title:state.title}),source:state.url,version,exportedAt:new Date().toISOString(),warnings:result.warnings},md:result.md,files:result.assets}).catch(reject);}};});
    await send({type:'obsidian:open',job:id});await sent;});}
  $('obsOpen').onclick=openSaved;
  $('reload').onclick=()=>load();
  // 改用多文件 beside the large-file note: the same setting as HTML 网页的形式 → ZIP.
  $('useFolder').onclick=()=>settings.set({htmlForm:'folder'});
  // Debug: the unmodified API response, to inspect model_dil_v2 and image fields.
  async function rawExport(){if(busyFlag)return;try{assertCurrent();const url=URL.createObjectURL(new Blob([JSON.stringify(state.raw,null,2)],{type:'application/json'}));try{await send({type:'archive:download',url,filename:filename('raw.json'),saveAs:cfg().saveAs});}finally{setTimeout(()=>URL.revokeObjectURL(url),60000);}$('status').textContent=t('status.rawDone');}catch(e){fail(e.message);}}
  const exportAs=kind=>kind==='pdf'?runPdf():kind==='obsidian'?runObsidian():run(kind);
  $('preview').onclick=()=>run('preview');$('export').onclick=()=>exportAs($('kind').value);
  $('kind').onchange=()=>settings.set({exportKind:$('kind').value});
  // Filters: all, my questions, the answers, invert, none.
  const boxes=()=>[...ui.querySelectorAll('#list input')],chips=['all','mine','answers','invert','none'];
  function pick(how){const roles=new Map((state?.messages||[]).map(m=>[m.id,m.role]));
    for(const b of boxes())b.checked=how==='all'?true:how==='none'?false:how==='invert'?!b.checked:(roles.get(b.dataset.messageId)==='user')===(how==='mine');
    for(const id of chips)$(id).classList.toggle('on',id===how&&how!=='invert');counted();}
  for(const id of chips)$(id).onclick=()=>pick(id);
  $('list').addEventListener('change',()=>{for(const id of chips)$(id).classList.remove('on');counted();});
  // The count has little room: a short form, and the whole sentence when pointed at.
  function fitPill(){const p=$('exportPill');p.classList.remove('tight');if(!p.classList.contains('two'))return;(window.requestAnimationFrame||setTimeout)(()=>p.classList.toggle('tight',p.scrollWidth>p.clientWidth+1));}
  function counted(){const n=ids().length,all=boxes().length;$('count').textContent=t('side.count',n,all);$('count').title=t('side.countTip',n,all);fitPill();if(state)fileLine();}
  const clock=t=>{const d=new Date(t*1000),now=new Date(),p=n=>String(n).padStart(2,'0'),hm=`${p(d.getHours())}:${p(d.getMinutes())}`;return d.toDateString()===now.toDateString()?hm:`${d.getFullYear()===now.getFullYear()?'':d.getFullYear()+'-'}${p(d.getMonth()+1)}-${p(d.getDate())} ${hm}`;};
  // A message card: role, what it holds, time, and up to four lines of its text.
  // Pictures and links by their words, without the address (an id such as asset:file_… filled the four
  // lines); called twice, for a picture that is a link.
  const words=md=>md.replace(/!?\[((?:\\.|[^[\]\\])*)\]\([a-z][a-z-]*:[^()\s]*(?:\([^()]*\)[^()\s]*)*(?: "[^"]*")?\)/gi,'$1');
  function messageRow(m){const v=cfg(),label=document.createElement('label'),box=document.createElement('input'),body=document.createElement('div'),top=document.createElement('div'),text=document.createElement('div'),role=document.createElement('span');
    label.className='smsg';box.type='checkbox';box.checked=true;box.dataset.messageId=m.id;body.className='mbody';top.className='mtop';text.className='mtx';
    role.className=m.role==='user'?'role':'role a';role.textContent=Settings.role(v,m.role==='user'?'user':'assistant');top.append(role);
    for(const [n,key] of [[(m.segments||[]).filter(s=>s.kind==='card').length,'count.cards'],[(m.images||[]).length,'count.images'],[(m.attachments||[]).length,'count.attachments']])if(n){const b=document.createElement('span');b.className='bdg';b.textContent=t(key,n);top.append(b);}
    if(m.createTime){const t=document.createElement('span');t.className='time';t.textContent=clock(m.createTime);top.append(t);}
    text.textContent=words(words(m.staticMd||m.md||m.summary||'')).replace(/\u0000[^\u0000]*\u0000/g,'').replace(/\*\*|^#{1,6}\s+|^>\s?/gm,'').replace(/\s+/g,' ').trim().slice(0,600);
    body.append(top,text);label.append(box,body);return label;}
  // The sidebar's two views: the message list, and the settings (the toolbar panel's, in place).
  function showView(view){const set=view==='settings';$('listView').hidden=$('sbf').hidden=set;$('setView').hidden=$('back').hidden=!set;$('logo').hidden=set;$('reload').hidden=set;$('gear').hidden=set;$('sbTitle').textContent=set?t('side.settings'):t('side.title');
    // The settings open at the group of the kind picked, as before the new look.
    if(set){const k=$('kind').value;panelSettings.open(k==='html'?'html':k==='pdf'?'name':k==='obsidian'?'obs':'md');panelSettings.shown();}}
  function openSidebar(view='list'){host.hidden=false;showView(view);placeDock();fitPill();if(!busyFlag&&route()!==readRoute&&!streaming())load();}
  // The settings, at one row, in the middle and outlined for a moment.
  function showSetting(key){openSidebar('settings');panelSettings.open(panelSettings.groupOf(key),true,{show:false});
    const row=$('setView').querySelector(`[data-row="${key}"]`);if(!row)return;
    row.scrollIntoView({block:'center'});spotlight(row);}
  // So the eye finds the row even when the reader was looking elsewhere: outlined and tinted, with a
  // small arc at each corner that breathes and sways outwards three times, then all fades (the arcs
  // only breathe, in place, with reduced motion).
  const SPOT_CSS=`.cx-spot{position:relative}
.cx-arc{position:absolute;width:16px;height:16px;border:0 solid var(--btn);pointer-events:none;animation:cx-arc .9s ease-in-out 3;transition:opacity .35s}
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
    Object.assign(row.style,{outline:'1.5px solid var(--btn)',outlineOffset:'-1.5px',borderRadius:'14px',background:'color-mix(in srgb,var(--btn) 12%,transparent)'});
    row.cxSpot=setTimeout(()=>{row.querySelectorAll(':scope>.cx-arc').forEach(a=>a.classList.add('gone'));Object.assign(row.style,{outline:'',outlineOffset:'',background:''});
      row.cxSpot=setTimeout(()=>{row.querySelectorAll(':scope>.cx-arc').forEach(a=>a.remove());row.classList.remove('cx-spot');row.style.borderRadius='';},400);},2900);}
  function closeSidebar(){host.hidden=true;placeDock();}
  $('close').onclick=closeSidebar;$('gear').onclick=()=>showView('settings');$('back').onclick=()=>showView('list');
  const panelSettings=UI.mountSettings($('setView'),settings,{
    action:name=>{if(name==='raw')rawExport();else if(name==='obsFolder')send({type:'obsidian:setup'}).catch(e=>fail(e.message));else if(name==='reset')settings.reset();else if(name==='shortcut')send({type:'open:shortcuts'}).catch(e=>fail(e.message));},
    // A page script cannot open extension pages; the background opens the explanation in a new tab.
    help:topic=>send({type:'open:help',topic}).catch(e=>fail(e.message)),
    commands:()=>send({type:'commands:get'}).then(r=>r.commands),visible:()=>!host.hidden&&!$('setView').hidden},{fold:true});
  UI.attachTips(ui,$('sb'));
  // The height of the head and the foot, which the lists run on under: the filters take two lines in
  // some languages, the status comes and goes.
  function fitLists(){for(const [id,name] of [['sbtop','--sbt'],['sbfoot','--sbb']]){const h=$(id).offsetHeight;if(h)$('sb').style.setProperty(name,`${h}px`);}}
  if(globalThis.ResizeObserver){const seen=new ResizeObserver(fitLists);seen.observe($('sbtop'));seen.observe($('sbfoot'));}
  // Status lines that end an export with problems are marked; with the sidebar closed they show above the buttons.
  let lastError='',lastWarn='';function fail(message){lastError=message===t('status.stopped')?'':message;$('status').textContent=message;}
  new MutationObserver(()=>{const text=$('status').textContent;$('stx').className='stx'+(text&&text===lastError?' err':text&&(text===lastWarn||text.includes('⚠'))?' warn':'');if(host.hidden&&resident&&text&&text!==quietStatus)toast(text,busyFlag);}).observe($('status'),{childList:true,characterData:true,subtree:true});

  // The two split buttons 选择 and 导出 on the ChatGPT page, where 按钮位置 says (placeDock).
  const dockHost=document.createElement('div');dockHost.dataset.archiveOwned='fast-text-dock';dockHost.hidden=true;document.documentElement.append(dockHost);
  const dui=dockHost.attachShadow({mode:'open'}),D=id=>dui.getElementById(id);
  const kindMenu=[['md','file','dock.md.sub'],['zip','archive','dock.zip.sub'],['html','code',''],['pdf','printer','dock.pdf.sub'],['obsidian','obsidian','dock.obsidian.sub']];
  // Injected by hand (tests, the live bundle) the buttons stay hidden and need no styles.
  dui.innerHTML=`<style>${resident?UI.css+UI.pageCss:''}:host([hidden]){display:none!important}</style><div class="cx" id="droot" lang="${I18n.tag}"><div class="dock" id="dock">
<div class="spl"><button class="main" id="dSelect" title="${esc(t('dock.selectTip'))}">${icon('list')}<span>${esc(t('dock.select'))}</span></button><button class="arr" data-menu="mSelect" title="${esc(t('dock.quick'))}" aria-haspopup="menu" aria-expanded="false">${icon('chev')}</button>
<div class="menu" id="mSelect" role="menu" hidden><div class="mlab">${esc(t('dock.quick'))}</div>${['all','mine','answers','none'].map(v=>`<button class="mi" role="menuitem" data-preset="${v}">${esc(t(`dock.preset.${v}`))}</button>`).join('')}<div class="msep"></div><button class="mi" role="menuitem" data-open="list">${icon('list')}${esc(t('dock.pickInSidebar'))}</button></div></div>
<div class="spl pri"><button class="main" id="dExport" title="${esc(t('dock.exportTip'))}"></button><button class="oopen" id="dOpen" hidden title="${esc(t('side.obsOpenTip'))}" aria-label="${esc(t('dock.obsOpenLabel'))}">${icon('ext')}</button><button class="arr" data-menu="mExport" title="${esc(t('dock.kinds'))}" aria-haspopup="menu" aria-expanded="false">${icon('chev')}</button>
<div class="menu" id="mExport" role="menu" hidden><div class="mlab">${esc(t('dock.kindsHint'))}</div>${kindMenu.map(([v,ic,sub])=>`<button class="mi" role="menuitemradio" data-kind="${v}">${icon(ic)}${esc(t(`kind.${v}.menu`))}<small data-sub="${v}">${sub?esc(t(sub)):''}</small><span class="ok">${icon('check')}</span></button>`).join('')}<div class="msep"></div><button class="mi" role="menuitem" data-open="settings">${icon('gear')}${esc(t('dock.settings'))}</button><div class="mfoot">Chat &amp; Intelligent UI Exporter for ChatGPT v${version}</div></div></div>
</div><div class="toast" id="toast" role="status"></div>
<div class="moved" id="moved" role="status" hidden><b>${esc(t('dock.moved.title'))}</b><p>${esc(t('dock.moved.body'))}</p><button id="movedOk">${esc(t('dock.moved.ok'))}</button></div></div>`;
  const closeMenus=()=>{for(const m of dui.querySelectorAll('.menu'))m.hidden=true;for(const b of dui.querySelectorAll('[data-menu]'))b.setAttribute('aria-expanded','false');moved.place();};
  // A menu lines up with its button; near the window's edge (the buttons at the input box with ChatGPT's own
  // sidebar folded, seen 2026-12-22) it is moved until all of it is in the window.
  function keepInside(m){m.style.translate='';const r=m.getBoundingClientRect(),x=Math.max(8-r.left,Math.min(0,innerWidth-8-r.right));if(x)m.style.translate=`${Math.round(x)}px`;}
  dui.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
    if(t.dataset.menu){const m=D(t.dataset.menu),open=m.hidden;closeMenus();m.hidden=!open;t.setAttribute('aria-expanded',String(open));if(open)keepInside(m);moved.place();if(open)m.querySelector('button')?.focus();return;}
    closeMenus();
    if(t.id==='movedOk')return moved.done();
    if(t.id==='dSelect'){moved.done();return host.hidden?openSidebar():closeSidebar();}
    if(t.id==='dExport'){moved.done();return quickExport();}
    if(t.id==='dOpen')return openSaved();
    if(t.dataset.kind)return settings.set({exportKind:t.dataset.kind});
    if(t.dataset.preset)return preset(t.dataset.preset);
    if(t.dataset.open)return openSidebar(t.dataset.open);});
  dui.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenus();});
  document.addEventListener('click',e=>{if(!e.composedPath().includes(dockHost))closeMenus();},true);
  let toastTimer;
  function toast(text,keep=false){const t=D('toast'),s=$('status');if(text&&text===s.textContent&&s.querySelector('.chip'))t.replaceChildren(...[...s.childNodes].map(n=>n.cloneNode(true)));else t.textContent=text;t.classList.add('show');positionToast();notice.place();clearTimeout(toastTimer);if(!keep)toastTimer=setTimeout(()=>{t.classList.remove('show');notice.place();},3500);}
  // ChatGPT's input box (only read for its position): the rounded box inside its composer form, as
  // in 2026-10 (form[data-chatgpt-composer] > [data-composer-body]), or the older #prompt-textarea form.
  // The rendered one: chats opened before keep a hidden input box of their own.
  function composer(){
    const input=onScreen('[data-composer-markdown][contenteditable="true"],div[contenteditable="true"][role="textbox"],#prompt-textarea')[0];
    const form=onScreen('form[data-chatgpt-composer]')[0]||input?.closest('form')||onScreen('form[data-type="unified-composer"]')[0];
    return form?.querySelector('[data-composer-body]')||form||input;}
  // Where the buttons stand (按钮位置, 2026-12-18, when Chat and Work were merged and Work chats got a
  // panel on the right): in ChatGPT's title bar right after the chat's title (title) or
  // before its Share button (share), or right of the input box, in the window's bottom right corner (corner,
  // 1.5.18, the default since 1.5.23; above the input box with no room there, 1.5.22). In the title bar ChatGPT's own row gets
  // an empty slot of their size, and the buttons, fixed to the window, are kept over it: the title bar
  // clips what is inside it (contain, overflow), and the buttons' menus, messages and
  // cards must not be clipped. So they move with ChatGPT's row: the Work panel open, shut or absent, the
  // window wide or narrow. The places are found by the marks ChatGPT gives them, not their words, which
  // follow its language. With no room in the place picked they go to the one in NEXT. While a chat opens its title bar or input box is not there yet: nothing is shown
  // until it is (until 1.5.17 two larger buttons stood in the corner for some 3 seconds). Still not there 6 seconds
  // after the chat's messages (ChatGPT redesigned): the next place is tried.
  const slot=document.createElement('div');slot.dataset.archiveOwned='fast-text-dock-slot';slot.setAttribute('aria-hidden','true');slot.style.cssText='flex:none!important;align-self:center;pointer-events:none;max-width:none!important;min-width:0!important;margin:0!important;padding:0!important';
  // The element to stand beside: the outermost of the wrappers as wide as it, which are not all rows; and
  // out of a box ChatGPT keeps to a width (a project's chat: its project and title in 320px, seen
  // 2026-12-22), where the buttons would leave the title no room in any window.
  const outer=el=>{let w=el;while(w.parentElement&&!w.parentElement.matches('header')&&w.parentElement.getBoundingClientRect().width<=w.getBoundingClientRect().width+2)w=w.parentElement;
    for(let p=w.parentElement;p&&!p.matches('header');p=p.parentElement)if(/px$/.test(getComputedStyle(p).maxWidth))w=p;return w;};
  // While the chat is renamed ChatGPT hides its title and shows a box in its place (2026-12-18): that box.
  const chatTitle=()=>onScreen('header [data-chat-title-menu]')[0]||onScreen('header [data-inline-rename-input]')[0];
  function dockSpot(pos){
    const title=chatTitle();if(!title)return null;
    const share=pos==='share'&&onScreen('header [data-chat-share-button]')[0];
    return share?{el:outer(share),after:false}:{el:outer(title),after:true};}
  // (The 800ms watch calls placeDock; in the tests it may run on after the page's globals are gone.)
  const chatPage=()=>/\/(?:c|share)\/[\w-]+/.test(globalThis.location?.pathname||'');
  // Something of ChatGPT's in the slot's row that the buttons would cover (Share in a narrow window,
  // where ChatGPT does not cut a short title), or the window's edge.
  // Placed again as soon as the chat or the slot's row changes size (the Work panel opened or shut, ChatGPT's own
  // sidebar folded away), not at the next 800ms watch: until then the buttons could cover something.
  let rowsSeen=[];const rowSize=globalThis.ResizeObserver?new ResizeObserver(()=>placeDock()):null;
  function watchRow(...rows){rows=rows.filter(Boolean);if(!rowSize||rows.length===rowsSeen.length&&rows.every((r,i)=>r===rowsSeen[i]))return;
    rowSize.disconnect();rowsSeen=rows;for(const r of rows)rowSize.observe(r);}
  function clash(){const r=slot.getBoundingClientRect(),row=slot.closest('header');if(!row)return false;if(r.right>innerWidth-4)return true;
    for(const e of row.querySelectorAll('button,a')){const b=e.getBoundingClientRect();
      if(b.width&&b.bottom>r.top&&b.top<r.bottom&&b.left<r.right-2&&b.right>r.left+2)return true;}
    return false;}
  // The element the chat scrolls in, also when the chat is too short to scroll.
  const chatPane=()=>{let n=onScreen('[data-virtualized-turn],[data-turn-key]')[0];for(;n&&n!==document.body;n=n.parentElement)if(/(auto|scroll)/.test(getComputedStyle(n).overflowY))return n;return null;};
  // ChatGPT shows something over the whole chat (a picture opened large, its settings): the buttons, which
  // stand above everything, would lie on it. Asked of the page at the chat's title: is what is seen there
  // in a layer about as large as the window that does not hold the title.
  function overlaid(){const el=chatTitle(),r=el?.getBoundingClientRect();if(!r?.width||!document.elementsFromPoint)return false;
    let n=document.elementsFromPoint(r.left+r.width/2,r.top+r.height/2).find(e=>e!==dockHost&&e!==host);if(n&&el.contains(n))return false;
    for(;n&&!n.contains(el);n=n.parentElement){const b=n.getBoundingClientRect();if(b.width>=innerWidth*.9&&b.height>=innerHeight*.8)return true;}
    return false;}
  // Each way to stand somewhere: true when placed, false with no room there, null when the place is not on the page.
  // In the title bar: as icons once ChatGPT has to cut the chat's title or they would cover something.
  function inRow(pos){const spot=dockSpot(pos);if(!spot)return null;const dock=D('dock');
    dock.classList.add('inline','down');dock.classList.toggle('left',pos==='title');
    if(spot.after?spot.el.nextElementSibling!==slot:spot.el.previousElementSibling!==slot)spot.el[spot.after?'after':'before'](slot);
    // Its size !important: ChatGPT's rows give their children max-width:max-content, nothing for an empty slot (seen 2026-12-18).
    const fit=()=>{slot.style.setProperty('width',`${dock.offsetWidth}px`,'important');slot.style.setProperty('height',`${dock.offsetHeight}px`,'important');};
    fit();
    const title=chatTitle();
    if(title&&[title,...title.querySelectorAll('*')].some(e=>e.scrollWidth>e.clientWidth+1)||clash()){dock.classList.add('icons');fit();}
    return !clash();}
  // Two round icons in the free space right of the input box: left of the chat's scroll bar, of the panel
  // Work chats open on the right and of the open sidebar. With no room there: side by side above the input
  // box's right end (above, 1.5.22; the user's choice over going into the box). Measured on the real page
  // 2026-12-22: as large as ChatGPT's voice button (36px, 8px in from the box's edge) and right over it, on one line with
  // ChatGPT's own ↓ (its middle 40px above the box); a chat scrolled to its end stops 58px above the box, so
  // they cover nothing there. A shared chat has no input box.
  const CORNER=44,ABOVE={size:36,inset:8,gap:22};
  let aboveBox=null;
  function inCorner(pane){const c=composer()?.getBoundingClientRect(),b=pane?.getBoundingClientRect(),panel=onScreen('[data-summary-panel-variant]')[0]?.getBoundingClientRect();
    if(!chatPage()||!c?.width&&!/\/share\//.test(location.pathname))return null;
    let right=innerWidth-sideWidth();if(b?.width)right=Math.min(right,b.left+pane.clientLeft+pane.clientWidth);
    if(panel&&panel.width>20&&panel.left<innerWidth)right=Math.min(right,panel.left);
    const s=D('dock').style;D('dock').classList.add('round');
    if(c?.width&&right-c.right<CORNER+20){const el=composer();aboveBox=el.closest('form')||el;D('dock').classList.add('above');return true;}
    s.left=s.top='';s.right=`${Math.round(innerWidth-right+10)}px`;s.bottom='24px';return true;}
  const NEXT={title:'corner',share:'corner',corner:'title'};
  // Nor before the settings are read: the buttons would show in the default place first, then jump.
  let missing=0,missingIn='',settingsRead=false;{const go=()=>{settingsRead=true;if(host.isConnected)placeDock();};settings.ready.then(go,go);}
  function placeDock(){const v=cfg(),dock=D('dock'),s=dock.style,pos=v.dockPos,on=settingsRead&&resident&&v.dockShow,pane=on?chatPane():null;
    dock.classList.toggle('busy',busyFlag);
    const go=p=>{dock.classList.remove('inline','down','left','icons','round','above');aboveBox=null;return p==='corner'?inCorner(pane):inRow(p);};
    let at=null;
    // Shown to be measured: hidden, the buttons have no size.
    if(on){dockHost.hidden=false;const first=go(pos);
      // Counted in each chat anew, from its messages on: not on the home page, nor while a slow chat loads.
      if(first!==null||missingIn!==route()||!chatPage()||!onScreen('[data-virtualized-turn],[data-turn-key],[data-message-id]').length){missing=0;missingIn=route();}else missing||=Date.now();
      if(first)at=pos;else if(chatPage()&&(first===false||missing&&Date.now()-missing>6000)&&go(NEXT[pos]))at=NEXT[pos];}
    dockHost.hidden=!at;
    if(!at||at==='corner')slot.remove();
    if(!at){moved.place();return;}
    watchRow(pane,aboveBox||slot.closest('header'));dock.classList.toggle('away',overlaid());
    if(at!=='corner'||aboveBox){s.right=s.bottom='';overSlot();followSlot();}
    positionToast();notice.place();moved.place();}
  window.addEventListener('resize',()=>{if(host.isConnected)placeDock();});
  // Over the slot or above the input box, as long as they stand (every frame: ChatGPT moves them without
  // telling, the input box grows as one writes); what goes with the buttons follows when it moves.
  // While the sidebar is open it covers the window's right side: the buttons (beside Share) move left of it.
  const sideWidth=()=>host.hidden?0:Math.min(372,innerWidth);
  function overSlot(){const d=D('dock'),s=d.style;let r=(aboveBox||slot).getBoundingClientRect();
    if(aboveBox){if(!r.width)return false;r={left:r.right-ABOVE.inset-d.offsetWidth,top:r.top-ABOVE.gap-ABOVE.size};}
    const left=`${Math.round(Math.max(8,Math.min(r.left,innerWidth-sideWidth()-d.offsetWidth-8)))}px`,top=`${Math.round(r.top)}px`;
    if(s.left===left&&s.top===top)return false;s.left=left;s.top=top;return true;}
  let following=0;
  function followSlot(){if(following)return;
    const step=()=>{if(!(aboveBox||slot).isConnected||dockHost.hidden||!dockHost.isConnected){following=0;return;}if(overSlot()){positionToast();notice.place();moved.place();}following=requestAnimationFrame(step);};
    following=requestAnimationFrame(step);}
  // The exporter's message (「已导出 …」): under the buttons in the title bar, above them in the corner.
  function positionToast(){const d=D('dock'),r=d.getBoundingClientRect(),t=D('toast').style;t.left=t.right=t.top=t.bottom='';
    if(d.classList.contains('down')){t.top=`${r.bottom+8}px`;if(d.classList.contains('left'))t.left=`${Math.max(8,r.left)}px`;else t.right=`${Math.max(8,innerWidth-r.right)}px`;}
    else{t.right=`${Math.max(8,innerWidth-r.right)}px`;t.bottom=`${Math.max(8,innerHeight-r.top+8)}px`;}}
  // The first time the buttons show, and again each time another 按钮位置 is picked (1.5.23): a ring around them and
  // a card saying they are here, under them in the title bar, above them in the corner. 知道了, 选择 or 导出 put it away;
  // the position it was put away for is kept, and the other tabs follow. (Until 1.5.22 true was kept, for the title bar only.)
  // In the corner the exporter's messages and questions show in the same place: the card waits for them.
  const movedKey='dockMovedSeen';
  const moved=(()=>{let seen=null,ringing=false;
    // seen: the position the card was put away for; null until it is read.
    try{Promise.resolve(chrome.storage?.local?.get(movedKey)).then(r=>{if(r)seen=String(r[movedKey]??'');place();},()=>{});
      chrome.storage?.onChanged?.addListener((changes,area)=>{if(area==='local'&&changes[movedKey]&&host.isConnected){seen=String(changes[movedKey].newValue??'');place();}});}catch{}
    const known=()=>seen===null||seen===cfg().dockPos;
    const taken=()=>busyFlag||D('toast').classList.contains('show')||[...document.querySelectorAll('[data-archive-owned="fast-text-ask"],[data-archive-owned="fast-text-skip"]')].some(h=>h.shadowRoot?.querySelector('.nt.on'));
    function done(){if(known())return;seen=cfg().dockPos;place();try{chrome.storage.local.set({[movedKey]:seen});}catch{}}
    function place(){const b=D('moved'),d=D('dock');if(!b)return;const down=d.classList.contains('down');
      if(known()||dockHost.hidden||d.classList.contains('away')||dui.querySelector('.menu:not([hidden])')||!down&&taken()){b.hidden=true;d.classList.remove('ring');ringing=false;return;}
      if(!ringing){ringing=true;d.classList.add('ring');}
      b.hidden=false;const r=d.getBoundingClientRect(),w=b.offsetWidth,left=Math.max(8,Math.min(down?r.left+r.width/2-w/2:r.right-w,innerWidth-sideWidth()-w-8));
      b.style.left=`${left}px`;b.style.top=`${down?r.bottom+12:Math.max(8,r.top-12-b.offsetHeight)}px`;}
    return {place,done};})();
  // What stands on the page is light or dark as ChatGPT is, in the 主题色 picked; its accent is read
  // from the page itself (resident.js keeps it for the extension's own pages).
  function look(){const h=document.documentElement,dark=h.classList.contains('dark')||!h.classList.contains('light')&&!!globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches;
    const color=cfg().themeColor,seen=color==='chatgpt'?getComputedStyle(h).getPropertyValue('--color-accent').trim():'';
    return {dark,color,accent:/^#[0-9a-f]{3,8}$|^rgba?\(/i.test(seen)?seen:''};}
  let dressed='';
  function theme(){const now=look(),key=JSON.stringify(now);if(key===dressed)return;dressed=key;UI.dress($('sb'),now);UI.dress(D('droot'),now);notice.place();}
  const extOf=kind=>({md:'md',zip:'zip',html:cfg().htmlForm==='single'?'html':'html.zip',pdf:'pdf',obsidian:'md'})[kind];
  const dockLabel={md:'MD',zip:'MD',html:'HTML',pdf:'PDF',obsidian:'Obsidian'};
  function syncSettings(){const v=cfg(),k=v.exportKind;$('kind').value=k;
    // Obsidian: 「导出」 becomes the pill 保存到 Obsidian | 打开 (here, in the sidebar and the toolbar panel).
    // Beside the input box and in the sidebar it reads ◆ 保存 | 打开 (the full words in the tooltip), so it
    // keeps its text where 导出 · MD 压缩包 does.
    const obs=k==='obsidian';
    D('dExport').innerHTML=`<span class="lab">${Object.entries(dockLabel).map(([x,s])=>`<i class="${x===k?'on':''}"${x===k?'':' aria-hidden="true"'}>${icon(UI.kindIcon[x])}<span>${s}</span></i>`).join('')}</span>`;
    const into=obs&&v.obsSave!=='download';$('obsOpen').hidden=!into;$('exportPill').classList.toggle('two',into);fitPill();$('export').textContent=obs?t('side.save'):t('side.export');$('export').title=obs?Settings.kinds.obsidian.verb:'';
    // 1.5.10: the button says only the format: MD / HTML / PDF / Obsidian. MD text and MD package differ by icon (file / zipped
    // folder); the full name and the action are in the tooltip. 1.5.12: all five are stacked, only the chosen one shown, so the
    // button is as wide as the widest whatever the format.
    D('dExport').title=obs?Settings.kinds.obsidian.verb:`${t('dock.exportTip')} · ${Settings.kinds[k].short}`;obsidianState();
    for(const b of dui.querySelectorAll('[data-kind]'))b.classList.toggle('on',b.dataset.kind===k);
    dui.querySelector('[data-sub="html"]').textContent=v.htmlForm==='single'?t('dock.html.singleSub'):t('dock.html.zipSub');
    // Obsidian with 保存到 直接下载: a ZIP is downloaded, not saved to the vault (1.4.2).
    dui.querySelector('[data-sub="obsidian"]').textContent=v.obsSave==='download'?`.zip · ${t('set.obsSave.download')}`:t('dock.obsidian.sub');
    for(const r of ui.querySelectorAll('#list .role'))r.textContent=Settings.role(v,r.classList.contains('a')?'assistant':'user');
    theme();fileLine();placeDock();}
  // Pictures and files the export would carry: originals, attachments, tables, the code
  // interpreter's files and the pictures inside cards.
  function fileCount(messages){return messages.reduce((n,m)=>n+(m.images||[]).length+(m.attachments||[]).length+(m.tables||[]).length
    +new Set([...String(m.md||'').matchAll(sandboxLink)].map(x=>x[1])).size+(m.dil?uiImageUrls(m).length:0),0);}
  const chosen=()=>{const pick=new Set(ids());return (state?.messages||[]).filter(m=>pick.has(m.id));};
  // The line under 导出 shows the file name. When one HTML file would carry many pictures and files,
  // it shows instead the suggestion to use ZIP, which switches when clicked: the same one line, so
  // nothing above it moves.
  function fileLine(){const v=cfg(),k=v.exportKind,obs=k==='obsidian',n=state?fileCount(chosen()):0,big=k==='html'&&v.htmlForm==='single'&&n>Settings.bigHtmlFiles;
    $('useFolder').hidden=!big;$('useFolder').title=big?t('side.htmlBigTip',n):'';
    $('fname').textContent=big?'':k==='pdf'?t('side.pdfName'):obs?(state?v.obsSave==='download'?filename('zip'):`${(!Settings.incognito&&v.obsidianFolder)||'Obsidian'} / ${filename('md')}`:''):state?filename(extOf(k)):'';}
  settings.onChange(syncSettings);
  // Another language: the sidebar and the buttons are drawn again (after an export in progress),
  // and the chat is read again when the sidebar was open.
  let relocalizing=false;
  function relocalize(){if(relocalizing||busyFlag||!host.isConnected||I18n.setLocale(cfg().language)===shown)return;relocalizing=true;
    const open=!host.hidden,view=$('setView').hidden?'list':'settings';
    // The old settings are taken down first: their timer and listeners went on in the removed sidebar.
    try{panelSettings.destroy();}catch{}host.remove();dockHost.remove();slot.remove();watchRow(null);globalThis.__fastTextPanel=null;mount({language:cfg().language,open,view});}
  settings.onChange((v,changed)=>{if(changed.includes('language'))relocalize();});

  // Reads the chat if the sidebar has not, or if it changed since; waits for a read or export in progress.
  const idle=async()=>{for(let i=0;busyFlag&&i<6000;i++)await new Promise(r=>setTimeout(r,100));};
  async function ensureLoaded(){await idle();let fresh=!!state&&state.url===route();if(fresh)try{assertCurrent();}catch{fresh=false;}if(!fresh)await load();}
  // A quick selection picked before the chat was read applies once it is.
  let pending=null;
  async function preset(how){if(state&&state.url===route()&&!busyFlag)pick(how);else{pending=how;await ensureLoaded();}if(state)toast(t('dock.selected',ids().length,boxes().length));}
  // 「导出」 beside the input box (or the toolbar panel): the current selection (all by default) in the default format.
  async function quickExport(kind=cfg().exportKind){if(busyFlag)return;await settings.ready;await ensureLoaded();if(!state)return;return exportAs(kind);}
  // The toolbar panel asks for the chat's summary, opens the sidebar and exports through these.
  async function summary(){if(!target().id)return {version,page:'other'};await settings.ready;await ensureLoaded();const ms=state?.messages||[];
    return {version,page:'chat',ok:!!state,title:state?.title||document.title,messages:ms.length,cards:ms.reduce((n,m)=>n+(m.segments||[]).filter(s=>s.kind==='card').length,0),images:ms.reduce((n,m)=>n+(m.images||[]).length,0),files:fileCount(chosen()),obsidianNote:!!savedNote(),selected:ids().length,status:state?'':$('status').textContent};}
  try{chrome.runtime.onMessage?.addListener((m,sender,reply)=>{if(!host.isConnected||sender?.id!==chrome.runtime.id)return;
    const respond=p=>{p.then(reply,e=>reply({error:e?.message||String(e)}));return true;};
    if(m?.type==='panel:summary')return respond(summary());
    if(m?.type==='panel:open'){openSidebar(m.view);reply({ok:true});return;}
    if(m?.type==='panel:toggle'){if(host.hidden)openSidebar();else closeSidebar();reply({ok:true});return;}
    if(m?.type==='panel:export')return respond(quickExport(m.kind).then(()=>{const text=$('status').textContent;return {status:text,error:!!text&&text===lastError};}));
    if(m?.type==='panel:obsidianOpen'){reply({ok:!!openSaved()});return;}
    if(m?.type==='panel:raw')return respond(ensureLoaded().then(rawExport).then(()=>({status:$('status').textContent})));});}catch{}
  // ChatGPT switches chats without reloading the page; while the sidebar is open,
  // read the new chat once (a failed read is not retried until the chat changes again).
  const watch=setInterval(()=>{if(!host.isConnected)return clearInterval(watch);theme();placeDock();if(host.hidden||busyFlag||route()===readRoute||streaming())return;load();},800);
  addEventListener('resize',placeDock);
  // The reason is what the status line says; without one it was the browser's own "signal is aborted without reason".
  const halt=()=>controller?.abort(new DOMException(t('status.stopped'),'AbortError'));
  $('stop').onclick=halt;document.addEventListener('keydown',e=>{if(e.key==='Escape'&&busyFlag&&host.isConnected)halt();});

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
  function outline(el){const was=[el.style.outline,el.style.outlineOffset];el.style.outline=`3px solid ${getComputedStyle($('sb')).getPropertyValue('--btn').trim()||'#7D8F80'}`;el.style.outlineOffset='4px';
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
