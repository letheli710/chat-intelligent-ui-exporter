// The look (colors, buttons, menus, rows) of everything the extension shows, and the settings: the
// same ones in the sidebar (in the page's Shadow DOM), the toolbar panel and the settings tab.
// The settings are drawn once; a change updates only the control and its row, so the list neither
// jumps to the top nor loses focus.
(root => {
  const S=root.ChatExportSettings||(typeof module!=='undefined'?require('./settings.js'):null);
  const I18n=root.ChatExportI18n||(typeof module!=='undefined'?require('./i18n.js'):null),t=I18n.t;
  const ICONS={
    list:'<path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/><path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/>',
    chev:'<path d="m6 9 6 6 6-6"/>',
    archive:'<circle cx="15" cy="19" r="2"/><path d="M20.9 19.8A2 2 0 0 0 22 18V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h5.1"/><path d="M15 11v-1"/><path d="M15 17v-2"/>',
    file:'<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/>',
    code:'<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>',
    printer:'<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
    // Obsidian's own mark (Simple Icons, CC0), filled.
    obsidian:'<path fill="currentColor" stroke="none" d="M19.355 18.538a68.967 68.959 0 0 0 1.858-2.954.81.81 0 0 0-.062-.9c-.516-.685-1.504-2.075-2.042-3.362-.553-1.321-.636-3.375-.64-4.377a1.707 1.707 0 0 0-.358-1.05l-3.198-4.064a3.744 3.744 0 0 1-.076.543c-.106.503-.307 1.004-.536 1.5-.134.29-.29.6-.446.914l-.31.626c-.516 1.068-.997 2.227-1.132 3.59-.124 1.26.046 2.73.815 4.481.128.011.257.025.386.044a6.363 6.363 0 0 1 3.326 1.505c.916.79 1.744 1.922 2.415 3.5zM8.199 22.569c.073.012.146.02.22.02.78.024 2.095.092 3.16.29.87.16 2.593.64 4.01 1.055 1.083.316 2.198-.548 2.355-1.664.114-.814.33-1.735.725-2.58l-.01.005c-.67-1.87-1.522-3.078-2.416-3.849a5.295 5.295 0 0 0-2.778-1.257c-1.54-.216-2.952.19-3.84.45.532 2.218.368 4.829-1.425 7.531zM5.533 9.938c-.023.1-.056.197-.098.29L2.82 16.059a1.602 1.602 0 0 0 .313 1.772l4.116 4.24c2.103-3.101 1.796-6.02.836-8.3-.728-1.73-1.832-3.081-2.55-3.831zM9.32 14.01c.615-.183 1.606-.465 2.745-.534-.683-1.725-.848-3.233-.716-4.577.154-1.552.7-2.847 1.235-3.95.113-.235.223-.454.328-.664.149-.297.288-.577.419-.86.217-.47.379-.885.46-1.27.08-.38.08-.72-.014-1.043-.095-.325-.297-.675-.68-1.06a1.6 1.6 0 0 0-1.475.36l-4.95 4.452a1.602 1.602 0 0 0-.513.952l-.427 2.83c.672.59 2.328 2.316 3.335 4.711.09.21.175.43.253.653z"/>',
    gear:'<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
    refresh:'<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
    x:'<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    image:'<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
    camera:'<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
    info:'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    ext:'<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    check:'<path d="M20 6 9 17l-5-5"/>',
    moon:'<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    palette:'<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
    back:'<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    eye:'<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>',
    stop:'<rect x="6" y="6" width="12" height="12" rx="1"/>',
    alert:'<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    download:'<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
    listchecks:'<path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/>',
    link:'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  };
  const icon=(name,cls='ic')=>`<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]||''}</svg>`;
  // The extension's icon (icons/, as drawn for small sizes), inline: the page's Shadow DOM cannot load the file.
  const mark='<svg viewBox="0 0 128 128" aria-hidden="true"><defs><linearGradient id="cx-mark" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#566AFC"/><stop offset="1" stop-color="#A35DF0"/></linearGradient></defs><g transform="rotate(-16 44 64)"><rect x="13" y="19" width="62" height="90" rx="11" fill="#82C4F5"/></g><g transform="rotate(16 84 64)"><rect x="53" y="19" width="62" height="90" rx="11" fill="#B297F8"/></g><g transform="rotate(4.6 64 64)"><rect x="30" y="12" width="68" height="104" rx="11" fill="url(#cx-mark)"/></g><path d="M64 40V80M47 63L64 80L81 63" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><path d="M44 94H84" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const kindIcon={md:'file',zip:'archive',html:'code',pdf:'printer',obsidian:'obsidian'};
  // The words are looked up when the settings are drawn, in the language picked then.
  const TIPS={};
  for(const k of ['saveAs','prose','profile','obsidianFormat','mdGallery','galleryOriginals','cardText','htmlForm','map','codeScroll','share','fver','yaml','ui','htmlManifest','htmlPack','shortcut','obs','ver','language','animAsk','animShot','animMiss','animWait','frameLimit','gallery','made','dock','dockPos','kind','roles','stamps','model','raw','obsSave','obsYaml'])Object.defineProperty(TIPS,k,{enumerable:true,get:()=>t(`tip.${k}`)});
  // An ⓘ with help also opens the explanation page (help.html#<help>) on click or Enter.
  const info=(key,help)=>`<span class="info" tabindex="0" role="${help?'button':'img'}" aria-label="${esc(TIPS[key])}${help?esc(t('set.helpHint')):''}" data-tip="${esc(TIPS[key]+(help&&!TIPS[key].includes('ⓘ')?'\n\n'+t('tip.seeHelp'):''))}"${help?` data-help="${help}"`:''}>${icon('info')}</span>`;
  const onOff=(on,off)=>(v,ctx,own)=>own?t(on):t(off||'set.off');
  const kindLabel=k=>t(`kind.${k}.option`);
  const languageName=v=>v.language==='auto'?t('set.language.auto',I18n.NAMES[I18n.match(root.chrome?.i18n?.getUILanguage?.()||root.navigator?.language)]):I18n.NAMES[v.language];

  // Each row: the setting's name and its control. What a setting does goes in ⓘ; value: what it is set
  // to now in words, on hover of the name.
  const kindOptions=()=>['md','zip','html','pdf','obsidian'].map(k=>[k,kindLabel(k)]);
  const groups=()=>[
    // By format (1.3.120): 通用, then a group for each format with what only it uses; Obsidian has its own
    // copy of the Markdown options. A group's name says the format, so its rows do not.
    {key:'general',title:t('set.general'),rows:[
      {key:'exportKind',label:t('set.exportKind'),tip:'kind',help:'export-kind',value:v=>kindLabel(v.exportKind),control:'select',options:kindOptions()},
      saveRow(),
      {key:'autoClose',label:t('set.autoClose'),value:onOff('set.on'),control:'switch'},
      {key:'roles',label:t('set.roles'),tip:'roles',control:'roles'},
      // In each language with "Language" after it, so a page in a language one cannot read still shows where to change it.
      {key:'language',label:t('set.language')==='Language'?'Language':`${t('set.language')} · Language`,tip:'language',value:languageName,control:'select',options:[['auto',t('set.language.autoShort')],...I18n.LOCALES.map(l=>[l,I18n.NAMES[l]])]},
    ]},
    {key:'html',title:t('set.html'),rows:[
      {key:'htmlForm',label:t('set.htmlForm'),tip:'htmlForm',help:'html-form',value:v=>v.htmlForm==='single'?t('set.htmlForm.single'):t('set.htmlForm.folder'),control:'seg',options:[['single',t('set.htmlForm.singleShort')],['folder','ZIP']]},
      {key:'htmlGallery',label:t('set.htmlGallery'),tip:'gallery',help:'html-images',control:'seg',options:[['standard',t('set.htmlGallery.standard')],['full',t('set.htmlGallery.full')],['shown',t('set.htmlGallery.shown')]]},
      {key:'htmlMade',label:t('set.htmlMade'),tip:'made',help:'html-images',control:'seg',options:[['original',t('set.htmlMade.original')],['small',t('set.htmlMade.small')]]},
      {key:'htmlMap',label:t('set.html.map'),tip:'map',help:'html-map',value:onOff('set.on','set.htmlMap.off'),control:'switch'},
      {key:'htmlCodeScroll',label:t('set.htmlCodeScroll'),tip:'codeScroll',value:onOff('set.on','set.htmlCodeScroll.off'),control:'switch'},
    ]},
    // Markdown: the text file and the ZIP (and 折叠块等特殊标签 the HTML page too). Markdown 写法: where what ChatGPT
    // keeps aside goes (Settings.layout); Obsidian's own Markdown is 保存到 Obsidian's.
    {key:'md',title:t('set.md'),rows:[
      {key:'profile',label:t('set.profile'),tip:'profile',help:'md-style',value:v=>t(`set.profile.${v.profile}Short`),control:'seg',options:[['basic',t('set.profile.basicShort')],['generic',t('set.profile.genericShort')]]},
      {key:'proseHtml',label:t('set.proseHtml'),tip:'prose',help:'prose-html',value:v=>v.proseHtml==='keep'?t('set.proseHtml.keep'):t('set.proseHtml.escape'),control:'seg',options:[['escape',t('set.proseHtml.escapeShort')],['keep',t('set.proseHtml.keepShort')]]},
      {key:'yaml',label:t('set.yaml'),tip:'yaml',help:'file-head',sep:true,value:onOff('set.yaml.on','set.yaml.off'),control:'switch'},
      {key:'model',label:t('set.model'),tip:'model',help:'file-head',dim:v=>!v.yaml,value:onOff('set.model.on'),control:'switch'},
      {key:'timestamps',label:t('set.timestamps'),tip:'stamps',help:'file-head',value:onOff('set.timestamps.on'),control:'switch'},
    ]},
    // Where a note goes, then (sep) Obsidian's own options. In an incognito window the folder is that
    // window's own and its name is not kept (settings.js). 卡片用 HTML also keeps or makes text of the answers' HTML.
    {key:'obs',title:'Obsidian',rows:[
      {key:'obsSave',label:t('set.obsSave'),tip:'obsSave',help:'obs-save',control:'seg',options:[['folder',t('set.obsFolder')],['download',t('set.obsSave.download')]]},
      {key:'obsFolder',label:t('set.obsFolder'),tip:'obs',help:'obs-save',dim:v=>v.obsSave==='download',value:v=>S.incognito?t('set.obsFolder.incognito'):v.obsidianFolder?`${v.obsidianFolder} /`:t('set.obsFolder.none'),control:'button',text:t('set.obsFolder.button')},
      {key:'obsidianFormat',label:t('set.obsidianFormat'),tip:'obsidianFormat',help:'cards-html',sep:true,value:onOff('set.obsidianFormat.on','set.obsidianFormat.off'),control:'switch'},
      {key:'obsYaml',label:t('set.obsYaml'),tip:'obsYaml',help:'file-head',sep:true,control:'switch'},
      {key:'obsModel',label:t('set.model'),tip:'model',help:'file-head',dim:v=>!v.obsYaml,control:'switch'},
      {key:'obsTimestamps',label:t('set.timestamps'),tip:'stamps',help:'file-head',control:'switch'},
    ]},
    // The pictures of Markdown and Obsidian, one set for both (1.5.14): right after Obsidian, its name says whose they
    // are. The HTML page has its own (网络图片, 生成图片).
    {key:'pics',title:t('set.mdPics'),rows:[
      {key:'gallery',label:t('set.gallery'),tip:'mdGallery',help:'gallery',value:v=>t(`set.gallery.${v.gallery}`),control:'select',options:['shown','box','sheet'].map(k=>[k,t(`set.gallery.${k}`)])},
      {key:'galleryOriginals',label:t('set.galleryOriginals'),tip:'galleryOriginals',help:'gallery-originals',value:onOff('set.galleryOriginals.on','set.galleryOriginals.off'),control:'switch'},
      {key:'cardText',label:t('set.cardText'),tip:'cardText',help:'card-text',value:onOff('set.cardText.on','set.cardText.off'),control:'switch'},
    ]},
    // ChatGPT animations, in two parts with a line between (sep): asking (卡片等待 counts only while the card
    // asks), then the link and the pictures.
    {key:'anim',title:t('set.anim'),rows:[
      {key:'learningWait',label:t('set.learningWait'),tip:'animWait',help:'learning-ask',dim:v=>!v.learningAsk,control:'seg',options:[['8',t('set.learningWait.seconds',8)],['15',t('set.learningWait.seconds',15)],['never',t('set.learningWait.never')]]},
      {key:'learningAsk',label:t('set.learningAsk'),tip:'animAsk',help:'learning-ask',bool:true,control:'seg',options:[['on',t('set.learningAsk.ask')],['off',t('set.learningAsk.go')]]},
      {key:'learningLink',label:t('set.learningLinkShort'),tip:'share',help:'learning-link',sep:true,control:'seg',options:[['share',t('set.learningLink.shareShort')],['locate',t('set.learningLink.locateShort')],['none',t('set.learningLink.noneShort')]]},
      {key:'learningShot',label:t('set.learningShot'),tip:'animShot',help:'learning-shot',control:'seg',options:[['on',t('set.learningShot.on')],['off',t('set.learningShot.off')]]},
      {key:'learningMiss',label:t('set.learningMiss'),tip:'animMiss',help:'learning-ask',dim:v=>v.learningShot==='off',control:'seg',options:[['placeholder',t('set.learningMiss.placeholder')],['name',t('set.learningMiss.name')]]},
      // Asked twice before it goes on (confirm): the row's ⓘ and the question under it say the risk.
      {key:'frameNoLimit',label:t('set.frameNoLimit'),tip:'frameLimit',help:'learning-shot',dim:v=>v.learningShot==='off',value:(v,ctx)=>{if(v.frameNoLimit)return t('set.frameNoLimit.on');const u=S.frame.uses(ctx.frameTimes);
        return u.resetAt?t('set.frameNoLimit.reset',u.left,S.frame.LIMIT,Math.max(1,Math.ceil((u.resetAt-Date.now())/60000))):t('set.frameNoLimit.left',u.left,S.frame.LIMIT);},
        control:'switch',confirm:{text:t('set.frameNoLimit.confirm'),yes:t('set.frameNoLimit.yes'),no:t('set.frameNoLimit.no')}},
    ]},
    {key:'name',title:t('set.name'),rows:[
      {key:'fileName',label:t('set.fileName'),value:(v,ctx)=>t('set.fileName.example',ctx.example(v)),control:'select',options:Object.entries(S.fileNames)},
      {key:'filePrefix',label:t('set.filePrefix'),dep:true,hidden:v=>v.fileName!=='prefix',control:'text',width:120},
      {key:'fileVersion',label:t('set.fileVersion'),tip:'fver',value:v=>v.fileVersion?t('set.fileVersion.on',S.version):t('set.off'),control:'switch'},
    ]},
    {key:'btns',title:t('set.btns'),rows:[
      {key:'dockShow',label:t('set.dockShow'),tip:'dock',help:'page-buttons',value:onOff('set.dockShow.on','set.dockShow.off'),control:'switch'},
      {key:'dockPos',label:t('set.dockPos'),tip:'dockPos',help:'page-buttons',dep:true,dim:v=>!v.dockShow,value:v=>t(`set.dockPos.${v.dockPos}`),control:'select',options:[['corner',t('set.dockPos.corner')],['title',t('set.dockPos.title')],['share',t('set.dockPos.share')]]},
      // What Chrome really bound (ctx.keys, read by mountSettings): Chrome gives the suggested
      // Alt+Shift+E only on a first install, and a key put on its own toolbar-panel row opens that instead.
      {key:'shortcut',label:t('set.shortcut'),tip:'shortcut',help:'shortcut',value:(v,ctx)=>!ctx.keys?'':ctx.keys.sidebar?t('set.shortcut.value',ctx.keys.sidebar):ctx.keys.action?t('set.shortcut.onAction',ctx.keys.action):t('set.shortcut.none'),control:'button',text:t('set.shortcut.button')},
    ]},
    {key:'adv',title:t('set.adv'),rows:[
      {key:'uiFolder',label:t('set.uiFolder'),tip:'ui',value:onOff('set.uiFolder.on'),control:'switch'},
      // The page never reads manifest.json; a single HTML file has nowhere to put it.
      {key:'htmlManifest',label:t('set.htmlManifest'),tip:'htmlManifest',dim:v=>v.htmlForm==='single',value:(v,ctx,own)=>v.htmlForm==='single'?t('set.htmlManifest.single'):own?t('set.htmlManifest.on'):t('set.off'),control:'switch'},
      // Off: the cards' runtime goes into the HTML as it is, not gzipped (html-export.js).
      {key:'htmlPack',label:t('set.htmlPack'),tip:'htmlPack',value:onOff('set.htmlPack.on','set.htmlPack.off'),control:'switch'},
      {key:'raw',label:t('set.raw'),tip:'raw',value:()=>t('set.raw.value'),control:'button',text:t('set.raw.button')},
      {key:'reset',label:t('set.reset'),value:()=>t('set.reset.value'),control:'button',text:t('set.reset.button')},
    ]},
  ];
  // Obsidian writes into its 笔记文件夹, not 下载 (unless 保存到 is 直接下载): the row is greyed out and says so then.
  const noSaveAs=v=>v.exportKind==='obsidian'&&v.obsSave!=='download';
  const saveRow=()=>({key:'saveAs',label:t('set.saveAs'),tip:'saveAs',dim:noSaveAs,value:(v,ctx,own)=>noSaveAs(v)?t('set.saveAs.obsidian'):own?t('set.saveAs.on'):t('set.saveAs.off'),control:'switch'});

  // A segmented choice behaves like a form control: .value, and a change event when picked.
  function segControl(doc,row){
    const el=doc.createElement('span');el.className='seg2';el.id=row.key;el.setAttribute('role','radiogroup');el.setAttribute('aria-label',row.label);
    el.innerHTML=row.options.map(([v,l])=>`<button type="button" data-v="${esc(v)}" aria-pressed="false">${esc(l)}</button>`).join('');
    let value=row.options[0][0];
    Object.defineProperty(el,'value',{get:()=>value,set:v=>{value=v;for(const b of el.querySelectorAll('button')){const on=b.dataset.v===v;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));}}});
    el.addEventListener('click',e=>{const b=e.target.closest('button[data-v]');if(!b||b.disabled)return;el.value=b.dataset.v;el.dispatchEvent(new (doc.defaultView.Event)('change',{bubbles:true}));});
    return el;
  }
  function control(doc,row,ctx){
    if(row.control==='switch'){const el=doc.createElement('input');el.type='checkbox';el.className='tg';el.id=row.key;el.setAttribute('role','switch');el.setAttribute('aria-label',row.label);return el;}
    if(row.control==='seg')return segControl(doc,row);
    if(row.control==='select'){const el=doc.createElement('select');el.className='fs';el.id=row.key;el.setAttribute('aria-label',row.label);el.innerHTML=row.options.map(([v,l])=>`<option value="${esc(v)}">${esc(l)}</option>`).join('');return el;}
    if(row.control==='text'){const el=doc.createElement('input');el.className='rn';el.id=row.key;el.maxLength=40;el.style.width=(row.width||84)+'px';el.setAttribute('aria-label',row.label);return el;}
    if(row.control==='roles'){const el=doc.createElement('span');el.className='roles';el.innerHTML=`<input class="rn" id="roleUser" maxlength="40" style="width:64px" placeholder="${esc(t('md.roleUser'))}" aria-label="${esc(t('set.roles.user'))}"><input class="rn" id="roleAssistant" maxlength="40" style="width:84px" placeholder="ChatGPT" aria-label="${esc(t('set.roles.assistant'))}">`;return el;}
    const el=doc.createElement('button');el.type='button';el.className='xlink';el.id=row.key;el.textContent=row.text;return el;
  }
  // One line for each setting, its name on the left and its control on the right. Buttons for a choice
  // (seg) that do not fit beside the name give way to a list (segalt, the same choice), never to a line of
  // their own.
  function rowElement(doc,row,ctx){
    const el=doc.createElement('div');el.className=`xrow${row.dep?' dep':''}${row.head?' head':''}${row.tree?' tree':''}${row.sep?' sep':''}${row.control==='seg'?' hasseg':''}`;el.dataset.row=row.key;
    el.innerHTML=`<div class="lab"><b>${esc(row.label)}${row.beta?' <span class="beta">Beta</span>':''}${row.tip?info(row.tip,row.help):''}</b></div>`;
    const input=control(doc,row,ctx);el.append(input);
    if(row.control==='seg'){const alt=doc.createElement('select');alt.className='fs segalt';alt.setAttribute('aria-label',row.label);
      alt.innerHTML=row.options.map(([v,l])=>`<option value="${esc(v)}">${esc(l)}</option>`).join('');
      alt.addEventListener('change',e=>{e.stopPropagation();input.value=alt.value;input.dispatchEvent(new (doc.defaultView.Event)('change',{bubbles:true}));});el.append(alt);}
    return el;
  }
  // The buttons, or the list where they would go under the name. Measured with the buttons shown.
  function fitChoices(box){const rows=[...box.querySelectorAll('.xrow.hasseg')];for(const r of rows)r.classList.remove('narrow');
    const under=rows.filter(r=>{const lab=r.querySelector('.lab'),seg=r.querySelector('.seg2');return lab.offsetWidth&&seg.getBoundingClientRect().top-lab.getBoundingClientRect().top>4;});
    for(const r of under)r.classList.add('narrow');}

  // The mark before each group's name where they fold.
  const GROUP_ICONS={general:'download',html:'code',anim:'camera',name:'list',md:'file',obs:'obsidian',pics:'image',btns:'listchecks',adv:'gear'};
  // Draws the settings into container and keeps them in step with the store, 每次导出时选择保存位置 in
  // 通用 (unless save is false). fold: each group a card that opens and folds under its name, several
  // open at once if wanted (the toolbar panel and the sidebar, as before the new look); else every group is
  // open under its title (the settings tab).
  // ctx.action(name) runs the shortcut, raw and reset buttons. The example file name has a fixed title
  // (set.exampleTitle), so it shows the format at one length; the real name is under the sidebar's 导出.
  // ctx.visible(): whether the settings can be seen now (the sidebar's are drawn while it is closed).
  function mountSettings(container,store,ctx={},{save=true,fold=false}={}){
    const doc=container.ownerDocument,c={example:v=>exampleName(v),visible:()=>true,...ctx},rows=new Map();
    const wrap=doc.createElement('div');wrap.className=fold?'xset fold':'xset';
    // confirm: a switch that asks under its row before it goes on, and is not on until the answer.
    const addRow=(row,parent)=>{const el=rowElement(doc,row,c);let conf=null;parent.append(el);
      if(row.confirm){conf=doc.createElement('div');conf.className='xconf';conf.dataset.confirm=row.key;conf.hidden=true;conf.setAttribute('role','alertdialog');conf.setAttribute('aria-label',row.label);
        conf.innerHTML=`<p>${icon('info')}<span>${esc(row.confirm.text)}</span></p><div class="acts"><button type="button" data-answer="no">${esc(row.confirm.no)}</button><button type="button" class="yes" data-answer="yes">${esc(row.confirm.yes)}</button></div>`;parent.append(conf);}
      rows.set(row.key,{row,el,conf});};
    const section=(key,title)=>{const sec=doc.createElement('section');sec.className='xsecn';sec.dataset.group=key;
      sec.innerHTML=fold?`<div class="xbox"><button type="button" class="xgh" aria-expanded="false">${icon(GROUP_ICONS[key])}<span>${esc(title)}</span>${icon('chev')}</button></div>`:`<h3>${esc(title)}</h3><div class="xbox"></div>`;
      wrap.append(sec);return sec.querySelector('.xbox');};
    for(const g of groups()){const box=section(g.key,g.title);for(const row of g.rows)if(save||row.key!=='saveAs')addRow(row,box);}
    container.append(wrap);
    // Again whenever the list changes size: a group opened, the page or the window wider or narrower.
    // (In the next frame, so the change it makes is not seen as a resize while it is measured.)
    fitChoices(wrap);let fitting=0;const win=doc.defaultView;
    if(win.ResizeObserver)new win.ResizeObserver(()=>{if(!fitting)fitting=win.requestAnimationFrame(()=>{fitting=0;fitChoices(wrap);});}).observe(wrap);
    // 侧边栏快捷键: ctx.commands() gives chrome.commands.getAll(). Read when the settings are shown, and
    // again when the page comes back into view (after 更改 in chrome://extensions/shortcuts).
    function shown(){if(!c.commands||!c.visible())return;
      Promise.resolve().then(()=>c.commands()).then(list=>{const key=name=>list?.find(x=>x.name===name)?.shortcut||'';c.keys={sidebar:key('toggle-sidebar'),action:key('_execute_action')};refresh();},()=>{});}
    const back=()=>{if(doc.visibilityState==='visible')shown();};doc.addEventListener('visibilitychange',back);shown();
    // fold: the group of key opened, or folded (on false), and brought into view when opened (unless
    // show is false); the others stay as they are.
    function open(key,on=true,{show=true}={}){const sec=wrap.querySelector(`section.xsecn[data-group="${key}"]`);if(!sec)return;
      sec.classList.toggle('open',on);sec.querySelector('.xgh')?.setAttribute('aria-expanded',String(on));
      if(on&&fold&&show)bring(sec);}
    // As far as it shows whole, or its top under what covers the list (scroll-margin: the head of the
    // panel or of the sidebar, their foot).
    function bring(sec){const win=doc.defaultView;let sc=sec.parentElement;
      while(sc&&!/auto|scroll/.test(win.getComputedStyle(sc).overflowY))sc=sc.parentElement;if(!sc?.getBoundingClientRect)return;
      const st=win.getComputedStyle(sec),r=sec.getBoundingClientRect(),v=sc.getBoundingClientRect(),top=v.top+(parseFloat(st.scrollMarginTop)||0),bottom=v.bottom-(parseFloat(st.scrollMarginBottom)||0);
      const by=r.top<top?r.top-top:r.bottom>bottom?Math.min(r.bottom-bottom,r.top-top):0;if(by)sc.scrollBy?.({top:by,behavior:'smooth'});}
    wrap.addEventListener('click',e=>{const head=e.target.closest('.xgh');if(head){const sec=head.closest('section');open(sec.dataset.group,!sec.classList.contains('open'));return;}
      const help=e.target.closest('[data-help]');if(help){c.help?.(help.dataset.help);return;}
      const answer=e.target.closest('.xconf button[data-answer]');if(answer){const conf=answer.closest('.xconf');conf.hidden=true;
        if(answer.dataset.answer==='yes')store.set({[conf.dataset.confirm]:true});rows.get(conf.dataset.confirm)?.el.querySelector('.tg')?.focus();return;}
      const b=e.target.closest('button.xlink');if(b)c.action?.(b.id,b);});
    wrap.addEventListener('keydown',e=>{const help=e.target.closest?.('[data-help]');if(help&&(e.key==='Enter'||e.key===' ')){e.preventDefault();c.help?.(help.dataset.help);}});
    wrap.addEventListener('change',e=>{const el=e.target;if(!el.id)return;
      if(el.classList.contains('tg')){const conf=rows.get(el.id)?.conf;
        if(conf&&el.checked){el.checked=false;conf.hidden=false;conf.querySelector('[data-answer="no"]').focus();return;}
        if(conf)conf.hidden=true;store.set({[el.id]:el.checked});}
      else if(rows.get(el.id)?.row.bool)store.set({[el.id]:el.value==='on'});
      else if(el.id in S.defaults)store.set({[el.id]:el.id==='roleUser'||el.id==='roleAssistant'||el.id==='filePrefix'?el.value.trim()||S.defaults[el.id]:el.value});},true);
    // A wait was shown when the row was last drawn: it is drawn once more when the wait is over, even if it was over before the first look.
    let frameLive=false;
    function refresh(v=store.values){
      frameLive=!!S.frame.uses(c.frameTimes).resetAt;
      for(const {row,el} of rows.values()){
        const input=el.querySelector(`#${row.key}`);
        if(row.control==='switch'){input.checked=!!v[row.key];input.setAttribute('aria-checked',String(!!v[row.key]));}
        else if(row.control==='seg'||row.control==='select'){input.value=row.bool?(v[row.key]?'on':'off'):v[row.key];const alt=el.querySelector('.segalt');if(alt)alt.value=input.value;}
        else if(row.control==='text'){if(doc.activeElement!==input&&container.getRootNode().activeElement!==input)input.value=v[row.key];}
        else if(row.control==='roles')for(const k of ['roleUser','roleAssistant']){const i=el.querySelector('#'+k);if(container.getRootNode().activeElement!==i)i.value=v[k];}
        if(row.value)el.querySelector('.lab b').title=row.value(v,c,v[row.key]);
        el.classList.toggle('dim',!!row.dim?.(v));el.hidden=!!row.hidden?.(v);
        const conf=rows.get(row.key).conf;if(conf&&(v[row.key]||row.dim?.(v)))conf.hidden=true;
        for(const i of el.querySelectorAll('input,select,.seg2 button,button.xlink'))i.disabled=!!row.dim?.(v);
      }
    }
    refresh();const off=store.onChange(v=>refresh(v));
    // The uses of the pictures taken without scrolling (S.frame): read now, when another tab uses
    // one, and looked at again every 15 seconds while some are counted (the minutes left go down),
    // once more when they are back, and then no more: the old times stay stored until the next use.
    const frameArea=(()=>{try{return root.chrome?.storage?.local||null;}catch{return null;}})(),frameEvents=(()=>{try{return root.chrome?.storage?.onChanged||null;}catch{return null;}})();
    const onFrame=(changes,area)=>{if(area==='local'&&changes?.[S.frame.KEY]){c.frameTimes=changes[S.frame.KEY].newValue||[];refresh();}};
    if(frameArea)Promise.resolve().then(()=>frameArea.get(S.frame.KEY)).then(got=>{c.frameTimes=got?.[S.frame.KEY]||[];refresh();},()=>{});
    try{frameEvents?.addListener(onFrame);}catch{}
    const frameTick=setInterval(()=>{if(frameLive||S.frame.uses(c.frameTimes).resetAt)refresh();},15000);
    return {el:wrap,refresh,shown,open,groupOf:key=>rows.get(key)?.el.closest('section')?.dataset.group||'',destroy:()=>{off();clearInterval(frameTick);try{frameEvents?.removeListener?.(onFrame);}catch{}doc.removeEventListener('visibilitychange',back);wrap.remove();}};
  }
  function exampleName(v){const ext={md:'md',zip:'zip',html:v.htmlForm==='single'?'html':'html.zip',pdf:'pdf',obsidian:v.obsSave==='download'?'zip':'md'}[v.exportKind];return `${S.fileBase(v,{title:t('set.exampleTitle')})}.${ext}`;}

  // The row of groups over the settings: a click brings its group to the top, scrolling marks the group
  // in view. scroller: what scrolls (null: the page); head(): how much of its top is covered.
  function groupRow(nav,box,{scroller=null,head=()=>0}={}){
    const doc=nav.ownerDocument,win=doc.defaultView,sc=scroller||doc.scrollingElement||doc.documentElement,secs=[...box.querySelectorAll('section.xsecn')];
    nav.innerHTML=secs.map(s=>`<button type="button" data-go="${s.dataset.group}">${esc(s.querySelector('h3').textContent)}</button>`).join('');
    const at=s=>s.getBoundingClientRect().top-(scroller?scroller.getBoundingClientRect().top:0)-head();
    // A group picked in the row stays marked while it is in view, also when the end of the list is
    // reached before it comes to the top; scrolling by hand marks by position again.
    let lock=0,picked=null;
    for(const ev of ['wheel','touchstart','keydown'])sc.addEventListener(ev,()=>{picked=null;},{passive:true});
    const mark=key=>{for(const b of nav.children){const on=b.dataset.go===key;if(on&&!b.classList.contains('on'))nav.scrollBy?.({left:b.getBoundingClientRect().left-nav.getBoundingClientRect().left-(nav.clientWidth-b.offsetWidth)/2,behavior:'smooth'});b.classList.toggle('on',on);}};
    const spy=()=>{if(Date.now()<lock)return;let here=secs[0].dataset.group;
      for(const s of secs)if(at(s)<=40)here=s.dataset.group;
      if(sc.scrollTop>0&&sc.scrollTop+sc.clientHeight>=sc.scrollHeight-2)here=picked||secs[secs.length-1].dataset.group;mark(here);};
    nav.onclick=e=>{const b=e.target.closest('button[data-go]');if(!b)return;const s=secs.find(x=>x.dataset.group===b.dataset.go);
      lock=Date.now()+600;picked=b.dataset.go;mark(picked);sc.scrollBy?.({top:at(s),behavior:'smooth'});};
    (scroller||win).addEventListener('scroll',spy,{passive:true});mark(secs[0].dataset.group);
  }

  // The colors of one element with class cx: light or dark, and 主题色 (settings.js, themeColor). accent:
  // the color ChatGPT shows; words on a light one (yellow) are black.
  const pale=color=>{const h=color.match(/^#([0-9a-f]{3,8})$/i)?.[1],v=h?(h.length<6?[...h].map(x=>x+x):h.match(/../g)).map(x=>parseInt(x,16)):(color.match(/[\d.]+/g)||[]).map(Number);
    const [r,g,b]=v.slice(0,3).map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;});return .2126*r+.7152*g+.0722*b>.6;};
  function dress(el,{dark=false,color='default',accent=''}={}){
    const ac=color==='chatgpt'?accent:'';
    el.classList.toggle('dark',!!dark);el.classList.toggle('acc',!!ac);el.classList.toggle('classic',color==='classic');
    if(ac){el.style.setProperty('--ac',ac);el.style.setProperty('--onac',pale(ac)?'#0d0d0d':'#fff');}
    else{el.style.removeProperty('--ac');el.style.removeProperty('--onac');}
  }
  // The same for a page of the extension (the toolbar panel, the settings tab, the explanation, the
  // Obsidian page): 白天/黑夜 as picked (panelTheme), until then the system's; the accent as ChatGPT
  // showed it last (resident.js keeps one for its light page and one for its dark). buttons, where a
  // page has them: the moon/sun, the palette and its menu of three. Resolves once drawn.
  async function pageLook(store,buttons=null){
    const doc=root.document,body=doc.body,scheme=root.matchMedia?.('(prefers-color-scheme: dark)');
    let kept={},chosen=null;// chosen: the light or dark just clicked, drawn before the store has it
    const isDark=()=>{const v=chosen||store.values.panelTheme;return v==='dark'||(v!=='light'&&!!scheme?.matches);};
    const accent=()=>(isDark()?kept.dark||kept.light:kept.light||kept.dark)||'';
    function paint(){
      const dark=isDark(),now=store.values.themeColor;dress(body,{dark,color:now,accent:accent()});doc.documentElement.style.colorScheme=dark?'dark':'light';
      if(!buttons)return;
      const {mode,pal,menu}=buttons,tip=t(dark?'panel.toLight':'panel.toDark'),colors={chatgpt:accent()||'var(--muted)',default:dark?'#ececec':'#0d0d0d',classic:'#7D8F80'};
      mode.innerHTML=icon(dark?'sun':'moon');mode.dataset.tip=tip;mode.setAttribute('aria-label',tip);
      pal.style.setProperty('--palc',now==='default'||(now==='chatgpt'&&!accent())?'var(--fg2)':colors[now]);
      menu.innerHTML=`<div class="mlab">${esc(t('panel.accent'))}</div>`+[['chatgpt','panel.accentFollow'],['default','panel.accentDefault'],['classic','panel.accentClassic']].map(([v,key])=>`<button class="mi" type="button" role="menuitemradio" aria-checked="${v===now}" data-color="${v}"><span class="dot" style="background:${esc(colors[v])}"></span><span>${esc(t(key))}</span>${v===now?`<span class="ck">${icon('check')}</span>`:''}</button>`).join('');
    }
    scheme?.addEventListener?.('change',paint);
    store.onChange((v,changed)=>{if(changed.includes('panelTheme'))chosen=null;if(changed.includes('panelTheme')||changed.includes('themeColor'))paint();});
    if(buttons){const {mode,pal,menu}=buttons,close=()=>{menu.hidden=true;pal.setAttribute('aria-expanded','false');};
      // The other theme spreads out in a circle from the moon or sun (not where Chrome has no view
      // transitions, or the system asks for less motion).
      mode.onclick=e=>{
        const next=isDark()?'light':'dark',change=()=>{chosen=next;paint();store.set({panelTheme:next});};
        if(!doc.startViewTransition||root.matchMedia('(prefers-reduced-motion: reduce)').matches)return change();
        const r=mode.getBoundingClientRect(),x=e.detail?e.clientX:r.left+r.width/2,y=e.detail?e.clientY:r.top+r.height/2;
        const end=Math.hypot(Math.max(x,root.innerWidth-x),Math.max(y,root.innerHeight-y));
        doc.startViewTransition(change).ready.then(()=>doc.documentElement.animate(
          {clipPath:[`circle(0 at ${x}px ${y}px)`,`circle(${end}px at ${x}px ${y}px)`]},
          {duration:500,easing:'ease-in-out',pseudoElement:'::view-transition-new(root)'})).catch(()=>{});
      };
      pal.onclick=()=>{const open=menu.hidden;menu.hidden=!open;pal.setAttribute('aria-expanded',String(open));if(open)menu.querySelector('[aria-checked=true]')?.focus();};
      menu.onclick=e=>{const b=e.target.closest('[data-color]');if(!b)return;store.set({themeColor:b.dataset.color});close();pal.focus();};
      doc.addEventListener('click',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!pal.contains(e.target))close();});
      doc.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){e.preventDefault();close();pal.focus();}});
    }
    paint();
    const area=(()=>{try{return root.chrome?.storage||null;}catch{return null;}})();if(!area?.local)return;
    try{area.onChanged?.addListener((changes,name)=>{if(name==='local'&&changes[S.accentKey]){kept=changes[S.accentKey].newValue||{};paint();}});}catch{}
    try{kept=(await area.local.get(S.accentKey))?.[S.accentKey]||{};}catch{}
    paint();
  }
  // Their markup, for the head of a page.
  const lookButtons=()=>`<button class="ib" id="mode" type="button"></button><button class="ib pal" id="pal" type="button" aria-haspopup="menu" aria-expanded="false" data-tip="${esc(t('panel.accent'))}" aria-label="${esc(t('panel.accent'))}">${icon('palette')}</button>`;
  const lookMenu=()=>`<div class="menu tmenu" id="accMenu" role="menu" aria-label="${esc(t('panel.accent'))}" hidden></div>`;

  // ⓘ: a box floating over the page on hover or keyboard focus; nothing below it moves.
  function attachTips(scope,parent){
    const doc=parent.ownerDocument,box=doc.createElement('div');box.className='tipbox';box.setAttribute('role','tooltip');parent.append(box);
    const show=el=>{box.textContent=el.dataset.tip;box.classList.add('show');const r=el.getBoundingClientRect(),w=doc.defaultView,tw=box.offsetWidth,th=box.offsetHeight;
      const x=Math.min(Math.max(8,r.left+r.width/2-tw/2),w.innerWidth-tw-8);let y=r.top-th-8;if(y<8)y=r.bottom+8;box.style.left=x+'px';box.style.top=y+'px';};
    const hide=()=>box.classList.remove('show');
    scope.addEventListener('mouseover',e=>{const el=e.target.closest?.('[data-tip]');if(el)show(el);});
    scope.addEventListener('mouseout',e=>{const el=e.target.closest?.('[data-tip]');if(el&&!el.contains(e.relatedTarget))hide();});
    scope.addEventListener('focusin',e=>{const el=e.target.closest?.('[data-tip]');if(el)show(el);});
    scope.addEventListener('focusout',hide);
    return box;
  }

  // ---------- The look, one for everything the extension shows ----------
  // Grey paper, white cards and capsules with a hairline, one filled button; lists run on under a head
  // (and foot) that blur and fade. 主题色 (settings.js, themeColor) changes only these colors: .cx is 默认,
  // .acc takes ChatGPT's accent (--ac, and --onac on it), .classic is 传统, the sage and linen of before
  // 1.3.64. --btn is the filled button, --swon the switches, --pick the chosen capsule.
  const tokens=`
.cx{color-scheme:light;--text:#0d0d0d;--fg2:#5d5d5d;--muted:#8f8f8f;--pri:#0d0d0d;--onpri:#fff;--pri-deep:#0d0d0d;
  --line:rgba(13,13,13,.1);--line2:rgba(13,13,13,.06);--hover:rgba(13,13,13,.05);--track:rgba(13,13,13,.1);--seg-on:#fff;--pop:#fff;
  --bg:#f9f9f9;--surface:#fff;--hair:rgba(13,13,13,.1);--shade:rgba(0,0,0,.18);--float:0 0 0 1px var(--hair),0 8px 22px -10px var(--shade);
  --on:#d7d7db;--tint:#dfdfe3;--acc:#a3a3ab;--warn:#f0a500;--err:#e5484d;--ok:#3f9f6a;
  --swon:var(--pri);--thumb:var(--onpri);--pick:var(--on);--btn:var(--pri);--onbtn:var(--onpri);
  --sh-pop:0 10px 15px -3px rgba(0,0,0,.1),0 4px 6px -4px rgba(0,0,0,.1),0 0 0 1px rgba(0,0,0,.08)}
.cx.dark{color-scheme:dark;--text:#ececec;--fg2:#cdcdcd;--muted:#afafaf;--pri:#ececec;--onpri:#0d0d0d;--pri-deep:#ececec;
  --line:rgba(255,255,255,.14);--line2:rgba(255,255,255,.08);--hover:rgba(255,255,255,.07);--track:rgba(255,255,255,.16);--seg-on:#424242;--pop:#303030;
  --bg:#181818;--surface:#262626;--hair:rgba(255,255,255,.1);--shade:rgba(0,0,0,.6);--on:#4b4b50;--tint:#45454b;--acc:#8d8d96;
  --sh-pop:0 10px 15px -3px rgba(0,0,0,.3),0 4px 6px -4px rgba(0,0,0,.3),0 0 0 1px rgba(255,255,255,.1)}
.cx.acc{--swon:var(--ac);--thumb:var(--onac);--pick:color-mix(in srgb,var(--ac) 16%,transparent);--btn:var(--ac);--onbtn:var(--onac);
  --tint:color-mix(in srgb,var(--ac) 26%,var(--surface));--acc:color-mix(in srgb,var(--ac) 60%,var(--surface))}
.cx.classic{--text:#4A4A48;--fg2:#6b6a66;--muted:#8d8b85;--pri:#7D8F80;--onpri:#fff;--pri-deep:#5a675c;
  --line:rgba(74,74,72,.14);--line2:rgba(74,74,72,.08);--hover:rgba(74,74,72,.06);--track:rgba(74,74,72,.16);
  --bg:#F3F0EB;--hair:rgba(74,74,72,.12);--shade:rgba(74,60,40,.22);--on:#E4DDD2;--tint:#D9CFC1;--acc:#A68A85;--pick:#D9CFC1}
.cx.classic.dark{--text:#e8e9ec;--fg2:#c6c9c5;--muted:#9fa39f;--pri-deep:#bac5bc;
  --line:rgba(255,255,255,.12);--line2:rgba(255,255,255,.07);--hover:rgba(255,255,255,.06);--track:rgba(255,255,255,.16);--seg-on:#434a45;--pop:#2c302e;
  --bg:#191b1c;--surface:#25282a;--hair:rgba(255,255,255,.09);--shade:rgba(0,0,0,.6);--on:#3a403c;--tint:#3b443e;--pick:#47534a}
`;
  const css=()=>`${tokens}
.cx{color:var(--text);font:14px/20px ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,${I18n.cjkFonts()},Arial,sans-serif;-webkit-font-smoothing:antialiased;text-align:left}
.cx *,.cx *::before,.cx *::after{box-sizing:border-box}
.cx button,.cx select,.cx input{font:inherit;color:inherit}
.cx button{cursor:pointer}
.cx [hidden]{display:none!important}
.cx .ic{width:16px;height:16px;flex:none}
.cx .logo{width:28px;height:28px;flex:none}
.cx .logo svg{display:block;width:100%;height:100%}
.cx .ib{width:36px;height:36px;border-radius:8px;border:0;background:transparent;display:grid;place-items:center;color:var(--fg2);flex:none}
.cx .ib:hover{background:var(--hover);color:var(--text)}
.cx .ib:disabled{opacity:.4;cursor:default}
.cx .ib .ic{width:20px;height:20px}
.cx .ib.pal .ic{color:var(--palc,var(--fg2))}
/* The version: quiet, unless the extension needs reloading. */
.cx .xver{display:inline-flex;align-items:center;gap:5px;font-size:12px;line-height:16px;color:var(--muted);cursor:help;white-space:nowrap}
.cx .xver i{display:none;width:7px;height:7px;border-radius:50%;background:#d08a00}
.cx .xver.warn{color:color-mix(in srgb,var(--warn) 75%,var(--text))}
.cx .xver.warn i{display:inline-block}
.cx .xwarn{margin:0 12px 10px;padding:9px 11px;border-radius:12px;background:color-mix(in srgb,var(--warn) 16%,var(--surface));border:1px solid color-mix(in srgb,var(--warn) 55%,transparent);font-size:12px;display:flex;gap:8px;align-items:center}
.cx .xwarn span{flex:1}
.cx .xb{border:0;border-radius:999px;height:36px;padding:0 14px;font-size:14px;font-weight:500;display:inline-flex;gap:6px;align-items:center;justify-content:center;white-space:nowrap}
.cx .xb.pri{background:var(--btn);color:var(--onbtn);flex:1}
.cx .xb.pri:hover:not(:disabled){background:color-mix(in srgb,#000 10%,var(--btn))}
.cx .xb.ghost{background:var(--surface);color:var(--text);box-shadow:var(--float)}
.cx .xb.ghost:hover:not(:disabled){background:color-mix(in srgb,var(--text) 4%,var(--surface))}
.cx .xb.sm{height:28px;padding:0 12px;font-size:12.5px}
.cx .xb:disabled{opacity:.4;cursor:default}
/* A path (where a note is saved) in a grey box, so it reads as a place, not as prose. */
.cx .chip{display:inline;-webkit-box-decoration-break:clone;box-decoration-break:clone;padding:1px 7px;border-radius:6px;background:color-mix(in srgb,var(--text) 8%,transparent);color:var(--text);font-weight:500;overflow-wrap:anywhere;line-height:1.6}
/* A saved note's path opens the note in Obsidian. */
.cx .chip.link{cursor:pointer;text-decoration:none}
.cx .chip.link:hover{background:color-mix(in srgb,var(--btn) 22%,transparent);text-decoration:underline}
/* A menu: the kinds, the quick selections, 主题色. Each place says where it opens. */
.cx .menu{position:absolute;z-index:50;padding:6px;border-radius:18px;background:var(--pop);color:var(--text);box-shadow:var(--sh-pop);font-weight:400}
.cx .mlab{font-size:12px;line-height:16px;font-weight:500;color:var(--muted);padding:8px 10px 6px}
.cx .mi{display:flex;align-items:center;gap:10px;width:100%;min-height:36px;padding:6px 10px;border:0;border-radius:12px;background:none;color:inherit;text-align:left;font-size:14px;line-height:20px;white-space:nowrap}
.cx .mi:hover:not(:disabled),.cx .mi:focus-visible{background:var(--hover);outline:none}
.cx .mi:disabled{color:var(--muted);cursor:default}
.cx .mi .ic{width:18px;height:18px;color:var(--fg2)}
.cx .mi .ck{margin-left:auto;display:grid}
.cx .mi .dot{width:14px;height:14px;border-radius:50%;flex:none;box-shadow:inset 0 0 0 1px var(--line)}
.cx .msep{height:1px;background:var(--line2);margin:6px 8px}
/* The row of groups over the settings (groupRow). */
.cx .stoc{display:flex;gap:2px;padding:0 10px 8px;overflow-x:auto;scrollbar-width:none}
.cx .stoc::-webkit-scrollbar{display:none}
.cx .stoc button,.cx .fchip{height:28px;padding:0 10px;border:0;border-radius:999px;background:none;font-size:13px;color:var(--fg2);white-space:nowrap;flex:none}
.cx .stoc button:hover,.cx .fchip:hover:not(:disabled){background:var(--hover)}
.cx .stoc button.on,.cx .fchip.on{background:var(--pick);color:var(--text);font-weight:500}
/* What a list runs on under: it blurs what is behind it and fades out at its edge. */
.cx .fadetop{isolation:isolate}
.cx .fadetop::before,.cx .fadefoot::before{content:"";position:absolute;z-index:-1;pointer-events:none;background:color-mix(in srgb,var(--bg) 78%,transparent);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.cx .fadetop::before{inset:0 0 -24px 0;-webkit-mask-image:linear-gradient(to bottom,#000 calc(100% - 36px),transparent);mask-image:linear-gradient(to bottom,#000 calc(100% - 36px),transparent)}
.cx .fadefoot::before{inset:-24px 0 0 0;-webkit-mask-image:linear-gradient(to top,#000 calc(100% - 36px),transparent);mask-image:linear-gradient(to top,#000 calc(100% - 36px),transparent)}
/* The settings: each group a white card under its title. */
.cx .xset{padding:0 12px}
.cx .xsecn h3{margin:0;padding:14px 4px 8px;font-size:14px;line-height:20px;font-weight:600}
.cx .xbox{background:var(--surface);border-radius:14px;overflow:hidden;box-shadow:0 0 0 1px var(--hair)}
/* fold: a group shows its name only, until it is opened. */
.cx .fold .xsecn{margin-top:8px;scroll-margin-top:calc(var(--toph,0px) + var(--sbt,0px) + 8px);scroll-margin-bottom:calc(var(--sbb,0px) + 28px)}
.cx .fold .xsecn:not(.open) .xbox>:not(.xgh){display:none}
.cx .xgh{display:flex;align-items:center;gap:12px;width:100%;min-height:46px;padding:0 12px;border:0;background:none;text-align:left;font-size:14px;font-weight:500;color:var(--text)}
.cx .xgh:hover{background:var(--hover)}
.cx .xgh>.ic{color:var(--fg2)}
.cx .xgh>span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cx .xgh>.ic:last-child{color:var(--muted);transition:transform .2s}
/* An open group's name on grey, so it reads as the head of the rows under it. */
.cx .fold .xsecn.open .xgh{background:color-mix(in srgb,var(--text) 9%,var(--surface));box-shadow:inset 0 -1px 0 var(--line2)}
.cx .fold .xsecn.open .xgh:hover{background:color-mix(in srgb,var(--text) 12%,var(--surface))}
.cx .fold .xsecn.open .xgh>.ic:last-child{transform:rotate(180deg)}
.cx .xgh:focus-visible{outline:2px solid var(--btn);outline-offset:-2px}
/* A name too long beside its choices: the choices go under it, on the right. */
.cx .xrow{display:flex;align-items:center;flex-wrap:wrap;gap:6px 12px;padding:8px 12px;min-height:42px}
.cx .xrow .lab{flex:1 1 112px;min-width:0}
.cx .xrow>:not(.lab){margin-left:auto;flex:none}
.cx .xrow .lab b{display:flex;align-items:center;gap:6px;font-size:14px;font-weight:500}
.cx .xrow.head .lab b{font-weight:600}
.cx .xrow.tree,.cx .xrow.dep{padding-left:30px}
/* Where the buttons of a choice fit beside the name the name takes only its own width, so they are
   not pushed under it; where they do not (narrow), the list takes their place. */
.cx .xrow.hasseg:not(.narrow) .lab{flex:999 1 auto}
.cx .xrow .segalt,.cx .xrow.narrow .seg2{display:none}
.cx .xrow.narrow .segalt{display:inline-block;max-width:160px}
.cx .xrow.sep{box-shadow:inset 0 1px 0 var(--line2);margin-top:4px;padding-top:12px}
.cx .xrow.dim{opacity:.45}
.cx .tg{appearance:none;-webkit-appearance:none;margin:0;width:32px;height:20px;border:0;border-radius:999px;background:var(--track);position:relative;flex:none;cursor:pointer;transition:background .15s}
.cx .tg::after{content:"";position:absolute;left:2px;top:2px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.2);transition:left .15s}
.cx .tg:checked{background:var(--swon)}
.cx .tg:checked::after{left:14px;background:var(--thumb)}
.cx .tg:focus-visible,.cx .seg2 button:focus-visible,.cx select:focus-visible,.cx .xb:focus-visible,.cx .ib:focus-visible,.cx .xlink:focus-visible,.cx .stoc button:focus-visible,.cx .fchip:focus-visible{outline:2px solid var(--btn);outline-offset:2px}
.cx .tg:disabled{cursor:default}
.cx .seg2{display:inline-flex;gap:2px;padding:2px;border-radius:999px;background:color-mix(in srgb,var(--text) 7%,transparent)}
.cx .seg2 button{height:26px;padding:0 10px;border:0;border-radius:999px;background:none;font-size:13px;font-weight:500;color:var(--muted);white-space:nowrap}
.cx .seg2 button:hover{color:var(--text)}
.cx .seg2 button.on{background:var(--seg-on);color:var(--text);box-shadow:0 1px 4px -1px rgba(0,0,0,.2)}
.cx select.fs,.cx input.rn{height:30px;border:0;box-shadow:inset 0 0 0 1px var(--line);color:var(--text);font-size:13px}
.cx select.fs{max-width:190px;border-radius:999px;background:var(--surface);padding:0 6px 0 10px}
.cx input.rn{border-radius:10px;background:var(--bg);padding:0 8px}
.cx .roles{display:flex;gap:6px}
.cx .xlink{height:30px;padding:0 12px;border:0;border-radius:999px;background:var(--on);color:var(--text);font-weight:500;font-size:13px}
.cx .xlink:hover{background:color-mix(in srgb,var(--text) 10%,var(--on))}
.cx .beta{font-size:10px;font-weight:800;letter-spacing:.03em;padding:0 6px;border-radius:999px;background:color-mix(in srgb,var(--warn) 22%,var(--surface));color:#9a6500;border:1px solid color-mix(in srgb,var(--warn) 55%,transparent);line-height:15px}
.cx.dark .beta{color:#ffcf6b}
.cx .xconf{margin:2px 12px 10px 12px;padding:10px 12px;border-radius:10px;font-size:12.5px;line-height:1.55;background:color-mix(in srgb,var(--warn) 12%,var(--surface));border:1px solid color-mix(in srgb,var(--warn) 50%,transparent)}
.cx .xconf p{margin:0 0 8px;display:flex;gap:7px;align-items:flex-start}
.cx .xconf p .ic{width:15px;height:15px;margin-top:2px;color:color-mix(in srgb,var(--warn) 70%,var(--text))}
.cx .xconf .acts{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
.cx .xconf button{border:1px solid color-mix(in srgb,var(--text) 22%,transparent);background:var(--surface);border-radius:999px;padding:4px 12px;font-size:12.5px;font-weight:600}
.cx .xconf button.yes{border-color:color-mix(in srgb,var(--err) 60%,transparent);color:var(--err)}
.cx .xconf button:focus-visible{outline:2px solid var(--btn);outline-offset:2px}
.cx .info{cursor:help;display:inline-grid;place-items:center;width:18px;height:18px;border-radius:50%;color:var(--muted);flex:none}
.cx .info .ic{width:14px;height:14px}
.cx .info:hover,.cx .info:focus-visible{color:var(--text);outline:none}
.cx .info[data-help]{cursor:pointer}
.tipbox{position:fixed;z-index:2147483647;left:0;top:0;max-width:280px;white-space:pre-line;background:#0d0d0d;color:#fff;font:12px/1.6 ui-sans-serif,-apple-system,system-ui,"Segoe UI",${I18n.cjkFonts()},sans-serif;padding:8px 11px;border-radius:10px;box-shadow:0 0 0 1px rgba(255,255,255,.12),0 8px 24px rgba(0,0,0,.28);pointer-events:none;opacity:0;transform:translateY(3px);transition:opacity .12s,transform .12s}
.tipbox.show{opacity:1;transform:none}
.cx.classic .tipbox{background:#2d2b28;color:#f6f4f0}
.cx .xmsg{margin:0 12px 10px;padding:8px 11px;border-radius:12px;background:var(--on);font-size:12.5px;white-space:pre-wrap}
.cx .xmsg.err{background:color-mix(in srgb,var(--err) 11%,var(--surface))}
`;
  // The sidebar and the two buttons beside ChatGPT's input box (both in the page's Shadow DOM).
  const pageCss=`
:host{all:initial}
/* The sidebar's lists run on under its head (--sbt, its height) and its foot (--sbb). */
.sb{position:fixed;top:0;right:0;bottom:0;width:372px;max-width:100vw;z-index:2147483646;background:var(--bg);box-shadow:0 0 0 1px var(--hair),-14px 0 36px -20px rgba(0,0,0,.3);display:flex;flex-direction:column;overflow:hidden}
.sbtop{position:absolute;top:0;left:0;right:0;z-index:4}
.sbh{display:flex;align-items:center;gap:2px;min-height:48px;padding:6px 8px 6px 14px}
.sbh .ht{flex:1;min-width:0;display:flex;align-items:center;gap:8px;margin-right:6px}
.sbh b{font-size:15px;line-height:20px;font-weight:600;white-space:nowrap}
.sbh .logo{width:24px;height:24px;margin-right:8px}
.sbh #back{margin-left:-8px}
.vpill{font-size:12px;line-height:16px;color:var(--muted);white-space:nowrap}
.view{display:flex;flex-direction:column;flex:1;min-height:0}
.sbf{display:flex;gap:2px;flex-wrap:wrap;padding:0 10px 8px}
.fchip:disabled{opacity:.45;cursor:default}
#list{flex:1;overflow:auto;padding:calc(var(--sbt,90px) + 6px) 12px calc(var(--sbb,110px) + 10px);display:flex;flex-direction:column;gap:8px;overscroll-behavior:contain;scrollbar-width:thin}
.smsg{display:flex;align-items:flex-start;gap:10px;padding:11px 12px;border-radius:16px;background:var(--surface);box-shadow:0 0 0 1px var(--hair);cursor:pointer;transition:opacity .15s}
.smsg:has(input:not(:checked)){opacity:.5}
.smsg input{appearance:none;-webkit-appearance:none;margin:1px 0 0;width:18px;height:18px;border-radius:6px;border:1.5px solid color-mix(in srgb,var(--text) 28%,transparent);flex:none;display:grid;place-items:center;cursor:pointer}
.smsg input:checked{background:var(--swon);border-color:var(--swon)}
.smsg input:checked::after{content:"";width:9px;height:5px;border:2px solid var(--thumb);border-top:0;border-right:0;transform:translateY(-1px) rotate(-45deg)}
.smsg input:focus-visible{outline:2px solid var(--btn);outline-offset:2px}
.mbody{flex:1;min-width:0}
.mtop{display:flex;align-items:center;gap:6px;margin-bottom:3px;flex-wrap:wrap}
.role,.bdg{font-size:12px;line-height:18px;padding:1px 8px;border-radius:999px;white-space:nowrap}
.role{font-weight:500;background:color-mix(in srgb,var(--text) 7%,transparent)}
.role.a{background:var(--pick)}
.bdg{color:var(--muted);box-shadow:inset 0 0 0 1px var(--line)}
.time{margin-left:auto;font-size:12px;color:var(--muted)}
.mtx{font-size:13px;line-height:20px;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
.sbfoot{position:absolute;left:0;right:0;bottom:0;z-index:4;padding:6px 12px 10px;display:flex;flex-direction:column;gap:8px}
.stx{display:flex;gap:8px;align-items:flex-start;border-radius:16px;padding:9px 14px;font-size:13px;background:var(--surface);box-shadow:0 0 0 1px var(--hair)}
.stx:has(#status:empty){display:none}
#status{flex:1;min-width:0;white-space:pre-wrap;line-height:1.5;max-height:9em;overflow:auto}
.stx.warn{background:color-mix(in srgb,var(--warn) 14%,var(--surface))}
.stx.err{background:color-mix(in srgb,var(--err) 11%,var(--surface))}
#stop{border:0;box-shadow:inset 0 0 0 1px var(--line);background:var(--surface);border-radius:999px;padding:2px 10px;font-size:12px;display:inline-flex;gap:4px;align-items:center}
#stop .ic{width:12px;height:12px}
#stop:disabled{display:none}
/* One white capsule at the foot holds the count, the format and the one filled button. */
.sbrow{display:flex;align-items:center;gap:4px;padding:5px 5px 5px 16px;border-radius:999px;background:var(--surface);box-shadow:var(--float)}
#count{font-size:13px;color:var(--fg2);flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#kind{width:auto;max-width:136px;flex:none;height:36px;border:0;border-radius:999px;font-size:13.5px;background:transparent;color:var(--text);padding:0 6px 0 10px}
#kind:hover:not(:disabled){background-color:var(--hover)}
#kind option{background:var(--surface)}
/* Obsidian: 保存 | 打开 in one button. */
/* As wide for every format, so the row keeps its place. */
.opill{display:inline-flex;align-items:stretch;width:120px;flex:none;height:36px;border-radius:999px;overflow:hidden;background:var(--btn);color:var(--onbtn)}
.opill>button{border:0;background:none;color:inherit;font-weight:500;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center;gap:6px}
.opill>button:hover:not(:disabled){background:color-mix(in srgb,#000 10%,transparent)}
.opill>button:focus-visible{outline:2px solid var(--onbtn);outline-offset:-4px;border-radius:999px}
.opill>button:disabled,#kind:disabled{opacity:.5;cursor:default}
#export{flex:1;padding:0 10px;font-size:14px}
.opill>.oopen{border-left:1px solid color-mix(in srgb,var(--onbtn) 30%,transparent);padding:0 12px 0 10px;font-size:13.5px}
.oopen .ic{width:14px;height:14px}
#exportPill.tight>.oopen span{display:none}
.ftl{display:flex;align-items:center;gap:8px;font-size:12px;padding:0 6px;color:var(--muted);min-width:0}
.ftl .fname{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:right}
.ftl .fname,.ftl #useFolder{line-height:18px}
.ftl #useFolder{font-size:12px;white-space:nowrap;padding:0 2px;color:color-mix(in srgb,var(--warn) 75%,var(--text));text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.ftl #useFolder:hover{color:var(--text)}
.cx .lnk{border:0;background:none;color:var(--fg2);display:inline-flex;align-items:center;gap:5px;font-size:12.5px;padding:2px;font-weight:500}
.cx .lnk:hover{color:var(--text)}
.lnk .ic{width:14px;height:14px}
.cx .lnk:disabled{opacity:.45;cursor:default}
#output{width:100%;height:120px;border:0;border-radius:16px;background:var(--surface);color:var(--text);box-shadow:0 0 0 1px var(--hair);font:11.5px/1.5 ui-monospace,Consolas,monospace;padding:10px 12px;resize:vertical}
.setview{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;padding:calc(var(--sbt,90px) + 2px) 0 24px}
/* The two buttons: the same width whatever the format, as in the toolbar panel (the longest name fits). */
.dock{position:fixed;z-index:2147483645;display:flex;flex-direction:column;gap:8px;align-items:stretch}
.spl{display:flex;position:relative;border-radius:999px;background:var(--surface);box-shadow:var(--float);color:var(--text)}
.spl>button{height:36px;padding:0 12px 0 14px;border:0;border-radius:0;background:transparent;font-size:13.5px;font-weight:500;color:inherit;display:flex;align-items:center;gap:6px;white-space:nowrap}
.spl>button:hover:not(:disabled){background:var(--hover)}
.spl>button:focus-visible{outline:2px solid var(--btn);outline-offset:2px}
.spl .main{flex:1;min-width:0;border-radius:999px 0 0 999px}
.spl .main .ic{width:18px;height:18px}
.spl .main small{font-size:12px;opacity:.85;margin-left:auto;white-space:nowrap}
.spl .arr{padding:0 10px 0 8px;border-left:1px solid var(--hair);border-radius:0 999px 999px 0}
.spl .arr .ic{opacity:.7}
.spl.pri{background:var(--btn);color:var(--onbtn)}
.spl.pri>button:hover:not(:disabled){background:color-mix(in srgb,#000 10%,var(--btn))}
.spl.pri .arr,.spl.pri>.oopen{border-left:1px solid color-mix(in srgb,var(--onbtn) 30%,transparent)}
.spl.pri>.oopen{padding:0 10px}
.spl.pri>.oopen:disabled{opacity:.5;cursor:default}
.dock.busy .spl{opacity:.55;pointer-events:none}
.dock .menu{bottom:calc(100% + 8px);right:0;min-width:232px}
/* In ChatGPT's title bar (button position, 1.5.1): side by side and of one width, the white one outlined rather than lifted, the format left out (it is in the Export tooltip and its arrow's menu). */
.dock.inline{display:grid;grid-template-columns:1fr 1fr;gap:8px;min-width:0}
.dock.inline .spl{box-shadow:inset 0 0 0 1px var(--hair)}
.dock.inline .spl.pri{box-shadow:none}
.dock.inline .spl>button{height:34px}
.dock.inline .spl .main small{display:none}
.dock.inline .spl>.main{padding:0 6px 0 11px;gap:5px;font-size:13px;justify-content:center}
.dock.inline .spl .arr{padding:0 7px 0 5px}
.lab{display:grid;justify-items:center}
.lab>i{grid-area:1/1;font-style:normal;display:flex;align-items:center;gap:5px;visibility:hidden}
.lab>i.on{visibility:visible}
.dock.inline.icons .spl .main>span:not(.lab),.dock.inline.icons .lab span{display:none}
.dock.inline.icons .spl>.main{padding:0 8px 0 11px}
/* In the bottom right corner (按钮位置 右下角, 1.5.18): two round icons, the format's arrow a small one on the second. */
.dock.round{gap:10px;min-width:0;width:44px}
.dock.round .spl{width:44px;height:44px;border-radius:50%}
.dock.round .spl>.main{width:44px;height:44px;padding:0;justify-content:center;border-radius:50%}
.dock.round .spl .main .ic{width:20px;height:20px}
.dock.round .spl .main>span:not(.lab),.dock.round .lab span,.dock.round .spl:not(.pri)>.arr{display:none}
.dock.round .spl.pri>.arr{position:absolute;right:-4px;bottom:-4px;width:22px;height:22px;padding:0;justify-content:center;border:0;border-radius:50%;background:var(--surface);color:var(--text);box-shadow:var(--float)}
.dock.round .spl.pri>.arr:hover:not(:disabled){background:color-mix(in srgb,var(--text) 8%,var(--surface))}
.dock.round .spl.pri>.arr .ic{width:12px;height:12px}
/* With no room there, the same two above the input box, smaller, side by side (ABOVE in fast-content.js has the sizes). */
.dock.round.above{flex-direction:row;gap:8px;width:auto}
.dock.round.above .spl,.dock.round.above .spl>.main{width:36px;height:36px}
.dock.round.above .spl .main .ic{width:18px;height:18px}
.dock.round.above .spl.pri>.arr{width:18px;height:18px}
/* ChatGPT shows something over the whole chat (a picture, its settings). All of it: the icon shown in .lab says visible itself. */
.dock.away,.dock.away *{visibility:hidden!important}
.dock.down .menu{top:calc(100% + 8px);bottom:auto}
.dock.left .menu{left:0;right:auto}
.dock.ring{border-radius:999px;animation:cx-ring 1.2s ease-in-out 3}
@keyframes cx-ring{0%,100%{box-shadow:0 0 0 3px var(--btn)}50%{box-shadow:0 0 0 7px color-mix(in srgb,var(--btn) 30%,transparent)}}
@media (prefers-reduced-motion:reduce){.dock.ring{animation:none;box-shadow:0 0 0 3px var(--btn)}}
.moved{position:fixed;z-index:2147483646;width:280px;max-width:calc(100vw - 16px);box-sizing:border-box;padding:12px 14px;border-radius:18px;background:var(--surface);color:var(--text);box-shadow:var(--float);font-size:13px;line-height:1.5}
.moved b{display:block;font-size:13.5px;font-weight:600;margin-bottom:2px}
.moved p{margin:0 0 10px;white-space:pre-line}
.moved button{border:0;border-radius:999px;padding:6px 14px;background:var(--btn);color:var(--onbtn);font-size:13px;font-weight:500}
.mi small{color:var(--muted);font-size:12px}
.mi .ok{margin-left:auto;display:grid;visibility:hidden}
.mi .ok .ic{color:var(--text)}
.mi.on .ok{visibility:visible}
.mfoot{font-size:12px;line-height:16px;color:var(--muted);padding:6px 10px 4px}
.toast{position:fixed;z-index:2147483645;background:var(--surface);color:var(--text);font-size:13px;line-height:19px;padding:9px 14px;border-radius:18px;box-shadow:var(--float);max-width:320px;white-space:pre-wrap;opacity:0;transform:translateY(6px);transition:opacity .2s,transform .2s;pointer-events:none}
.toast.show{opacity:1;transform:none}
`;
  const api={icon,mark,esc,TIPS,get groups(){return groups();},get saveRow(){return saveRow();},get kindOptions(){return kindOptions();},kindIcon,mountSettings,groupRow,dress,pageLook,lookButtons,lookMenu,attachTips,exampleName,tokens,get css(){return css();},pageCss};
  root.ChatExportUI=api;
  if(typeof module!=='undefined')module.exports=api;
})(globalThis);
