// One set of export settings for the three places that show them: the sidebar on the ChatGPT
// page, the toolbar panel (popup.html) and the settings tab (options.html). They live in
// chrome.storage.local, which all three can read; chrome.storage.onChanged keeps them in step.
// Without chrome.storage (tests, the live bundle in the page's main world) the page's
// localStorage holds them, the five older options under the keys they always had.
(root => {
  const I18n=root.ChatExportI18n||(typeof module!=='undefined'?require('./i18n.js'):null),t=I18n.t;
  const version='1.6.0';
  const defaults={
    saveAs:false,
    // profile (Markdown 写法): basic, Markdown any app shows; generic (GitHub 风格, the default), with GitHub's
    // alerts for what ChatGPT keeps aside; obsidian, Obsidian's own Markdown (卡片用 HTML picks HTML or none).
    exportKind:'zip', profile:'generic', htmlForm:'single', htmlMap:true, htmlCodeScroll:true, autoClose:false,
    // HTML 里的图集图片: a group of pictures ChatGPT found for an answer shows three, the others folded.
    // standard: the three at 1024 px at most, the folded at 480; full: all as downloaded; shown: the
    // three, and the folded ones are left out and not downloaded (fast-content.js, dropFolded, sizeGalleries).
    // shown is the default since 1.3.62 (2026-12-07): few readers want the folded ones.
    htmlGallery:'shown',
    // HTML 里的生成图片: original, a picture ChatGPT made is kept as made; small, as a JPEG of 1600 px at most.
    htmlMade:'original',
    // ChatGPT animations. learningAsk (导出原生演示时): ask on each export whether to make shared links, or
    // not ask and go by the three below. learningLink: the link under each animation, its own shared
    // link (share), the conversation with the place of the animation (locate), or none. learningShot:
    // copy a picture of each (scrolling the chat to find it), or not. learningMiss: for a picture not
    // copied, a placeholder that says why, or only the name. learningWait (没人回答时): how long the card
    // that asks waits, counted once the pictures are found; then it goes as 不生成.
    // learningFlow: set once the settings above were moved over from 1.2 (see create).
    learningAsk:true, learningLink:'share', learningShot:'on', learningMiss:'placeholder', learningWait:'8', learningFlow:'',
    // 免滚动截图不限次数: the pictures taken from a hidden copy of the chat (fast-content.js, frameShots)
    // are limited to 5 times in 10 minutes; on, they are not. The settings ask twice before it goes on.
    frameNoLimit:false,
    fileName:'title-date', filePrefix:'ChatGPT', fileVersion:false,
    // gallery (图集): ChatGPT shows three pictures of a group, the rest after a click. shown, only those three; box,
    // the others under them in a box; sheet, all in one picture. galleryOriginals (保留原图): every picture of the
    // cards and the groups is saved at its own size. cardText (卡片文字): a card's picture has its words under it, to copy
    // and search; off, the picture alone. All three for Markdown and Obsidian (their own group, 1.5.14); the HTML page
    // has htmlGallery and htmlMade.
    yaml:true, model:true, proseHtml:'escape', gallery:'shown', galleryOriginals:false, cardText:true, timestamps:false, sources:false, roleUser:'', roleAssistant:'ChatGPT',
    // Obsidian has its own copy of the file head (1.3.120): what is saved to Obsidian is set apart from the
    // Markdown file and ZIP. obsSave: written into the notes folder (folder) or downloaded as a ZIP of the note's
    // folder (download). obsidianFormat (卡片用 HTML): on, cards are HTML and the answers' own HTML is kept; off,
    // the note holds no HTML (cards are pictures). It took the place of 图文卡片用 HTML and Obsidian's 折叠块等
    // 特殊标签 in 1.5.14. obsFlow, mdFlow: set once older options were moved over (see create).
    obsSave:'folder', obsidianFormat:true, obsYaml:true, obsModel:true, obsTimestamps:false, obsFlow:'', mdFlow:'',
    // dockPos (按钮位置, placeDock in fast-content.js): in the bottom right corner (1.5.18, the default since
    // 1.5.23; input, beside the box until 1.5.0, falls back to it), in the title bar after the chat's title, or before Share.
    dockShow:true, dockPos:'corner',
    // 主题色 (the palette at the top right of the toolbar panel and the settings tab), for everything the
    // extension shows (ui-kit.js): 跟随 ChatGPT gives the export button, the switches and the group in view
    // the accent color ChatGPT shows (read by resident.js into ACCENT_KEY), black when none is read yet;
    // 默认, black and grey; 传统, the sage and linen of before 1.3.64. panelTheme: the moon/sun beside it,
    // for the extension's own pages (what is on the ChatGPT page follows ChatGPT); auto follows the system.
    themeColor:'chatgpt', panelTheme:'auto',
    uiFolder:false, htmlManifest:false, htmlPack:true,
    // The name of the folder 保存到 Obsidian writes into, for display; the folder itself (its handle)
    // is kept by obsidian.html, which also writes this name.
    obsidianFolder:'',
    language:'auto',
  };
  const choices={exportKind:['md','zip','html','pdf','obsidian'],learningLink:['share','locate','none'],learningShot:['on','off'],htmlGallery:['standard','full','shown'],htmlMade:['original','small'],learningMiss:['placeholder','name'],learningWait:['8','15','never'],obsSave:['folder','download'],profile:['basic','generic'],gallery:['shown','box','sheet'],htmlForm:['folder','single'],fileName:['title','title-date','date-title','prefix'],proseHtml:['escape','keep'],dockPos:['corner','title','share'],themeColor:['chatgpt','default','classic'],panelTheme:['auto','light','dark'],language:['auto',...I18n.LOCALES]};
  // 导出用途 Obsidian (until 1.3.120) gave the Markdown files the answers' HTML kept; a page that saved only that
  // keeps it (withDefaults). Markdown 写法 sets nothing else: 基础 and GitHub 风格 both start from 转成文字.
  const profiles={obsidian:{proseHtml:'keep'}};
  // Which Markdown an export writes: 'obsidian' or 'generic'; 'other' for the HTML page and the PDF,
  // which read their own. 保存到 Obsidian is Obsidian's, the files are generic (Markdown 写法 基础 and GitHub
  // differ only in where the asides go, see layout). The preview shows what the kind picked would write.
  const dialect=(values,mode)=>{const kind=mode==='preview'&&values.exportKind==='obsidian'?'obsidian':mode;
    return kind==='obsidian'?'obsidian':['md','zip','preview'].includes(kind)?'generic':'other';};
  // Where generic Markdown puts what ChatGPT keeps aside (the rest of a gallery, the words of a card): open
  // in basic, in GitHub's alerts otherwise. Obsidian folds it.
  const layout=(values,mode)=>dialect(values,mode)==='generic'?(values.profile==='basic'?'open':'box'):'fold';
  // HTML written in answers: Obsidian's Markdown keeps it with 卡片用 HTML on and makes it text with it off;
  // the others go by 折叠块等特殊标签.
  const escapesHtml=(values,mode)=>mode==='pdf'||(dialect(values,mode)==='obsidian'?!values.obsidianFormat:values.proseHtml==='escape');
  // Cards as HTML: only in Obsidian Markdown that keeps HTML; otherwise they are pictures.
  const cardsHtml=(values,mode)=>dialect(values,mode)==='obsidian'&&!escapesHtml(values,mode);
  // Where the page kept the first options before they moved to chrome.storage.local.
  const legacy={
    profile:{key:'chatExportProfile',read:v=>v,write:v=>v},
    proseHtml:{key:'chatExportProseHtml',read:v=>v,write:v=>v},
    htmlForm:{key:'chatExportHtmlForm',read:v=>v,write:v=>v},
    htmlMap:{key:'chatExportHtmlMap',read:v=>v!=='0',write:v=>v?'1':'0'},
  };
  const pageKey=key=>`chatExport.${key}`;
  // Anything unknown or of the wrong kind falls back to the default.
  function clean(key,value){
    if(!(key in defaults)||value==null)return undefined;
    const d=defaults[key];
    if(choices[key])return choices[key].includes(value)?value:undefined;
    if(typeof d==='boolean')return typeof value==='boolean'?value:undefined;
    if(typeof d==='string')return typeof value==='string'?value.slice(0,40):undefined;
    return undefined;
  }
  function withDefaults(stored){
    const values={...defaults};
    // An older page saved only a profile: its defaults apply to the options it sets.
    if(profiles[stored.profile])Object.assign(values,profiles[stored.profile]);
    for(const key of Object.keys(defaults)){const v=clean(key,stored[key]);if(v!==undefined)values[key]=v;}
    return values;
  }
  const safe=fn=>{try{return fn();}catch{return null;}};
  function readPage(page){
    const out={};if(!page)return out;
    for(const [key,l] of Object.entries(legacy)){const v=safe(()=>page.getItem(l.key));if(v!=null)out[key]=l.read(v);}
    for(const key of Object.keys(defaults)){if(key in legacy)continue;const v=safe(()=>page.getItem(pageKey(key)));if(v!=null){try{out[key]=JSON.parse(v);}catch{}}}
    return out;
  }
  // area: chrome.storage.local (or null); events: chrome.storage.onChanged; page: the page's localStorage.
  // memory: start values kept only in this page (the live bundle), nothing is written anywhere.
  function create({area=null,events=null,page=null,memory=null}={}){
    const listeners=new Set();let values=withDefaults({});
    const emit=(changed,source)=>{for(const fn of listeners){try{fn(values,changed,source);}catch(e){console.error(e);}}};
    const apply=(patch,source)=>{const changed=[];values={...values};
      for(const [key,value] of Object.entries(patch)){const v=value===undefined?defaults[key]:clean(key,value);if(v===undefined||values[key]===v)continue;values[key]=v;changed.push(key);}
      if(changed.length)emit(changed,source);return changed;};
    let ready;
    if(memory){values=withDefaults(memory);ready=Promise.resolve(values);}
    else if(area){
      ready=(async()=>{
        const stored=await area.get(null)||{};
        // The first time the page's older settings are seen, they move over (only where nothing is
        // stored yet) and are removed from the page, so they are not moved again after a reset.
        // frameNoLimit is never taken from the page: it goes on only by the answer to the settings'
        // question, and a value left in the page turned it on at the first load, and again after a reset.
        const old=readPage(page),moved={};
        for(const [key,value] of Object.entries(old))if(key!=='frameNoLimit'&&!(key in stored)&&clean(key,value)!==undefined)moved[key]=value;
        // 导出用途 Obsidian is gone (1.5.14): what it gave the Markdown files, the answers' HTML kept, moves on its own.
        if(profiles[old.profile]&&!('profile' in stored))for(const [k,v] of Object.entries(profiles[old.profile]))if(!(k in stored)&&!(k in old))moved[k]=v;
        if(Object.keys(moved).length)await area.set(moved);
        if(page)for(const l of Object.values(legacy))safe(()=>page.removeItem(l.key));
        // Before 1.3 the card asked only for shared links: whoever had picked the link to their place or
        // none was not asked. 导出原生演示时 now asks whatever the link, so they are set to not ask. Once.
        if(!stored.learningFlow){const all={...stored,...moved},fix={learningFlow:'2'};
          if((all.learningLink==='locate'||all.learningLink==='none')&&all.learningAsk!==false)fix.learningAsk=false;
          await area.set(fix);Object.assign(moved,fix);}
        // 1.3.120 gave Obsidian its own options: they start as the Markdown ones were, but for 折叠块等
        // 特殊标签, which in Obsidian shows its effect (the one 导出用途 → Obsidian gave). Once.
        if(!stored.obsFlow){const all={...stored,...moved},fix={obsFlow:'1'};
          for(const [from,to] of [['yaml','obsYaml'],['model','obsModel'],['timestamps','obsTimestamps']])if(clean(from,all[from])!==undefined&&!(to in stored))fix[to]=all[from];
          // Except a 转成文字 chosen by hand under 导出用途 → Obsidian (which itself gave 保留效果): that choice stays (1.4.2).
          if(all.profile==='obsidian'&&all.proseHtml==='escape'&&!('obsProseHtml' in stored))fix.obsProseHtml='escape';
          await area.set(fix);Object.assign(moved,fix);}
        // 1.5.14: 卡片用 HTML (obsidianFormat) took the place of 图文卡片用 HTML (htmlCards) and Obsidian's 折叠块等特殊标签
        // (obsProseHtml): a note that was to hold no HTML (转成文字) stays so; any other starts with it on. Once.
        // 导出用途 Obsidian saved only as a profile (1.5 reads it, but no longer offers it): what it set is written down.
        if(!stored.mdFlow){const all={...stored,...moved},fix={mdFlow:'1'};
          if(profiles[all.profile])for(const [k,v] of Object.entries(profiles[all.profile]))if(!(k in all))fix[k]=v;
          if(all.obsProseHtml==='escape'&&all.htmlCards!==true&&!('obsidianFormat' in stored))fix.obsidianFormat=false;
          await area.set(fix);await area.remove(['htmlCards','obsProseHtml']);Object.assign(moved,fix);}
        // Until 1.3.96 主题色 was a switch: off is 默认 now.
        if('followAccent' in stored){if(stored.followAccent===false&&!('themeColor' in stored)){await area.set({themeColor:'default'});moved.themeColor='default';}
          await area.remove('followAccent');}
        values=withDefaults({...stored,...moved});emit(Object.keys(defaults),'load');return values;
      })();
      events?.addListener((changes,name)=>{if(name!=='local')return;const patch={};
        for(const [key,c] of Object.entries(changes))if(key in defaults)patch[key]=c.newValue;
        apply(patch,'storage');});
    }else{values=withDefaults(readPage(page));ready=Promise.resolve(values);}
    async function set(patch){
      const changed=apply(patch,'local');
      if(!changed.length||memory)return values;
      const out=Object.fromEntries(changed.map(k=>[k,values[k]]));
      if(area){
        const removed=changed.filter(k=>patch[k]===undefined);
        if(removed.length)await area.remove(removed);
        const kept=Object.fromEntries(Object.entries(out).filter(([k])=>!removed.includes(k)));
        if(Object.keys(kept).length)await area.set(kept);
      }else if(page)for(const [k,v] of Object.entries(out)){const l=legacy[k];safe(()=>page.setItem(l?l.key:pageKey(k),l?l.write(v):JSON.stringify(v)));}
      return values;
    }
    // learningFlow, obsFlow and mdFlow are not choices but marks that older settings were moved over: they stay,
    // or the next start would move the defaults just chosen as if they were the older ones.
    async function reset(){
      const keys=Object.keys(defaults).filter(k=>!['learningFlow','obsFlow','mdFlow'].includes(k));
      const patch=Object.fromEntries(keys.map(k=>[k,undefined]));apply(patch,'local');
      if(memory)return values;
      if(area)await area.remove(keys);
      else if(page)for(const k of keys)safe(()=>page.removeItem(legacy[k]?.key||pageKey(k)));
      return values;
    }
    return {get values(){return values;},ready,set,reset,onChange:fn=>{listeners.add(fn);return ()=>listeners.delete(fn);}};
  }
  // The store for the place this script runs in.
  function open(){
    const chromeApi=root.chrome;let page=null;try{page=root.localStorage||null;}catch{}
    if(root.ChatExportSettingsMemory)return create({memory:root.ChatExportSettingsMemory});
    const area=safe(()=>chromeApi?.storage?.local);
    return area?create({area,events:chromeApi.storage.onChanged,page}):create({page});
  }

  // Read when shown, so they follow the language picked.
  const kinds={},fileNames={};
  for(const k of ['md','zip','html','pdf','obsidian'])Object.defineProperty(kinds,k,{enumerable:true,get:()=>({name:t(`kind.${k}.name`),file:{md:'.md',zip:'.zip',obsidian:'.md'}[k]||'',verb:t(`kind.${k}.verb`),short:t(`kind.${k}.short`)})});
  for(const k of ['title','title-date','date-title','prefix'])Object.defineProperty(fileNames,k,{enumerable:true,get:()=>t(`fileName.${k}`)});
  // The role names written into the export: an empty one is the language's own word ("Me", "我").
  const role=(values,who)=>who==='user'?values.roleUser||t('md.roleUser'):values.roleAssistant||'ChatGPT';
  const pad=n=>String(n).padStart(2,'0');
  const day=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  // Chrome refuses to save a name with an invisible format character (a joiner in "റിപ്പോർ‍ട്ട്" or 👨‍👩‍👧,
  // a direction mark) or a noncharacter: "Invalid filename", and nothing is saved. They are left out.
  const cleanPart=s=>String(s??'').replace(/[\p{Cf}\p{Noncharacter_Code_Point}]/gu,'').replace(/\s+/g,' ').trim().replace(/[<>:"/\\|?*\x00-\x1f]/g,'_');
  // Cut by characters, not UTF-16 units: half an emoji makes Chrome save replacement marks in the name.
  const cut=(s,n)=>[...s].slice(0,n).join('');
  // A title can end in a newline or spaces ("化工工艺教学 \n"); Windows also drops trailing dots, and
  // Chrome refuses a name that starts with a dot (".env 配置").
  function fileBase(values,{title,date=new Date()}){
    const t=cut(cleanPart(title),90).replace(/^[ .]+|[ .]+$/g,'')||'ChatGPT',d=day(date),p=cut(cleanPart(values.filePrefix),40).replace(/^[ .]+|[ .]+$/g,'')||'ChatGPT';
    const base={title:t,'title-date':`${t} - ${d}`,'date-title':`${d} - ${t}`,prefix:`${p} - ${t}`}[values.fileName]||`${t} - ${d}`;
    return values.fileVersion?`${base} - v${version}`:base;
  }
  // 整段 HTML as one file carries every picture and file inside it, about a third larger than they are.
  // With more than this many, the sidebar and the toolbar panel suggest the ZIP form (the fixtures have
  // at most 10, a set of small CSV tables).
  const bigHtmlFiles=10;
  // The limit on pictures taken without scrolling (fast-content.js, frameShots): FRAME_LIMIT uses in
  // FRAME_WINDOW, counted over all tabs under FRAME_KEY in chrome.storage.local (the time of each
  // use). The 10 minutes start at the first use and end for all the uses together: nothing runs while
  // it is not used, and when they are over every use is back at once. frameUses gives the uses that
  // count now, how many are left and when they come back (0: nothing is counted). The settings show
  // it; whoever raises the numbers in their own copy does so at their own risk.
  const FRAME_LIMIT=8,FRAME_WINDOW=10*60*1000,FRAME_KEY='chatExportFrameShots';
  function frameUses(stored,now=Date.now()){
    const times=(Array.isArray(stored)?stored:[]).filter(at=>typeof at==='number'&&at<=now).sort((a,b)=>a-b);
    const live=times.length&&now-times[0]<FRAME_WINDOW?times:[];
    return {times:live,left:Math.max(0,FRAME_LIMIT-live.length),resetAt:live.length?live[0]+FRAME_WINDOW:0};
  }
  // An incognito window (manifest "incognito": "split"): chrome.storage.local is one with the normal
  // windows, the Obsidian folder is not. The folder's name is neither written there nor shown from it.
  const incognito=!!safe(()=>root.chrome?.extension?.inIncognitoContext);
  // The accent color of ChatGPT, as the page last showed it: {light:'#53b559',dark:'#…'}, one per
  // theme of the page. Not a setting (reset leaves it): it is what ChatGPT has, written by resident.js.
  const ACCENT_KEY='chatExportAccent';
  const api={version,incognito,accentKey:ACCENT_KEY,frame:{LIMIT:FRAME_LIMIT,WINDOW:FRAME_WINDOW,KEY:FRAME_KEY,uses:frameUses},defaults,choices,profiles,dialect,layout,escapesHtml,cardsHtml,legacy,create,open,kinds,fileNames,fileBase,day,role,bigHtmlFiles};
  root.ChatExportSettings=api;
  if(typeof module!=='undefined')module.exports=api;
})(globalThis);
