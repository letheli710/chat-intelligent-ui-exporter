const {installEditorHarness,exportViaEditor}=require('./editor-test-harness.cjs');
const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('fs');const {JSDOM}=require('../scripts/i18n-env.cjs');
const Settings=require('../extension/settings.js'),api=require('../extension/fast-text.js');
// chrome.storage.local and its onChanged, shared by every store made from it (the sidebar, the toolbar panel, the settings tab).
function fakeStorage(initial={}){const data={...initial},listeners=[];
  const fire=changes=>{if(Object.keys(changes).length)for(const l of listeners)l(changes,'local');};
  return {data,events:{addListener:l=>listeners.push(l)},area:{
    get:async()=>({...data}),
    set:async o=>{const c={};for(const [k,v] of Object.entries(o)){c[k]={oldValue:data[k],newValue:v};data[k]=v;}fire(c);},
    remove:async keys=>{const c={};for(const k of [].concat(keys))if(k in data){c[k]={oldValue:data[k]};delete data[k];}fire(c);}}};}
const page=(items={})=>{const m=new Map(Object.entries(items));return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),has:k=>m.has(k)};};

test('settings move from the page\'s localStorage to chrome.storage.local once, then stay there',async()=>{
  const s=fakeStorage(),old=page({chatExportProfile:'obsidian',chatExportHtmlCards:'1',chatExportHtmlMap:'0',chatExportHtmlForm:'single'});
  const store=Settings.create({area:s.area,events:s.events,page:old});await store.ready;
  assert.equal(store.values.profile,'obsidian');assert.equal(store.values.proseHtml,'keep','the profile\'s default applies');
  assert.equal(store.values.htmlCards,true);assert.equal(store.values.htmlMap,false);assert.equal(store.values.htmlForm,'single');
  assert.deepEqual(s.data,{profile:'obsidian',htmlCards:true,htmlMap:false,htmlForm:'single',learningFlow:'2'});
  assert.ok(!old.has('chatExportProfile')&&!old.has('chatExportHtmlCards'),'moved, so a reset does not bring them back');
  // Another ChatGPT origin still holding an old value does not override what is stored.
  const other=Settings.create({area:s.area,events:s.events,page:page({chatExportProfile:'generic'})});await other.ready;
  assert.equal(other.values.profile,'obsidian');
  // New settings start at their defaults (panel-spec section 4).
  for(const [k,v] of Object.entries({saveAs:false,exportKind:'zip',autoClose:false,fileName:'title-date',fileVersion:false,yaml:true,model:true,timestamps:false,sources:false,roleUser:'',roleAssistant:'ChatGPT',dockShow:true,dockPos:'input',uiFolder:false,language:'auto'}))
    assert.equal(store.values[k],v,k);
  // HTML now defaults to one file; a ZIP chosen before (stored, or in an old page key) stays ZIP.
  const fresh=Settings.create({area:fakeStorage().area,events:fakeStorage().events});await fresh.ready;assert.equal(fresh.values.htmlForm,'single');
  const kept=fakeStorage({htmlForm:'folder'}),keptStore=Settings.create({area:kept.area,events:kept.events});await keptStore.ready;assert.equal(keptStore.values.htmlForm,'folder');
  const oldZip=fakeStorage(),oldZipStore=Settings.create({area:oldZip.area,events:oldZip.events,page:page({chatExportHtmlForm:'folder'})});await oldZipStore.ready;
  assert.equal(oldZipStore.values.htmlForm,'folder');assert.equal(oldZip.data.htmlForm,'folder');
  // An empty role name is the language's own word.
  assert.equal(Settings.role(store.values,'user'),'我');assert.equal(Settings.role(store.values,'assistant'),'ChatGPT');
});

// 1.3: 导出原生演示时 asks whatever the link; who had picked the place link or none (not asked before) is set to not ask, once.
test('the animation settings from 1.2 move over once: a link to the place or none stops asking; later choices stay', async()=>{
  for (const [stored, ask] of [[{learningLink:'locate'}, false], [{learningLink:'none', learningAsk:true}, false], [{learningLink:'share'}, true], [{}, true], [{learningLink:'locate', learningAsk:false}, false]]) {
    const s=fakeStorage(stored),store=Settings.create({area:s.area,events:s.events});await store.ready;
    assert.equal(store.values.learningAsk, ask, JSON.stringify(stored));assert.equal(s.data.learningFlow, '2');}
  // Moved once: asking again with the place link, chosen after the move, is kept.
  const s=fakeStorage({learningFlow:'2', learningLink:'locate', learningAsk:true}),store=Settings.create({area:s.area,events:s.events});await store.ready;
  assert.equal(store.values.learningAsk, true);
  assert.deepEqual([store.values.learningShot, store.values.learningMiss, store.values.learningWait], ['on', 'placeholder', '8']);
});

test('one change reaches every place at once; a reset goes back to the defaults',async()=>{
  const s=fakeStorage(),a=Settings.create({area:s.area,events:s.events}),b=Settings.create({area:s.area,events:s.events});await a.ready;await b.ready;
  const seen=[];b.onChange((v,changed,source)=>seen.push([changed.join(),source]));
  await a.set({saveAs:true});assert.equal(b.values.saveAs,true);assert.deepEqual(seen.at(-1),['saveAs','storage']);
  // Picking a profile resets the two options it sets; each can still be changed by hand afterwards.
  await a.set({htmlCards:true});await a.set({profile:'obsidian'});
  assert.equal(b.values.proseHtml,'keep');assert.equal(b.values.htmlCards,false);
  await b.set({proseHtml:'escape'});assert.equal(a.values.proseHtml,'escape');assert.equal(a.values.profile,'obsidian');
  // Values of the wrong kind are ignored.
  await a.set({exportKind:'docx',roleUser:42});assert.equal(b.values.exportKind,'zip');assert.equal(b.values.roleUser,'');
  await a.set({language:'xx'});assert.equal(b.values.language,'auto');await a.set({language:'ja'});assert.equal(b.values.language,'ja');
  // The mark that the 1.2 settings were moved over is not a choice: it stays.
  await b.reset();assert.deepEqual(a.values,{...Settings.defaults,learningFlow:'2'});assert.deepEqual(s.data,{learningFlow:'2'});
});

test('after a reset, a link to the place chosen with 每次询问 still asks when the extension starts again',async()=>{
  const s=fakeStorage({learningFlow:'2',learningLink:'share',learningAsk:true}),a=Settings.create({area:s.area,events:s.events});await a.ready;
  await a.reset();await a.set({learningLink:'locate'});assert.equal(a.values.learningAsk,true);
  const again=Settings.create({area:s.area,events:s.events});await again.ready;
  assert.equal(again.values.learningAsk,true);assert.equal(again.values.learningLink,'locate');
});

test('file names: title and date in the chosen order, a prefix, the version only when asked',()=>{
  const v=Settings.defaults,date=new Date(2026,9,19),title=' 化工工艺教学 \n';
  assert.equal(Settings.fileBase(v,{title,date}),'化工工艺教学 - 2026-10-19');
  assert.equal(Settings.fileBase({...v,fileName:'title'},{title,date}),'化工工艺教学');
  assert.equal(Settings.fileBase({...v,fileName:'date-title'},{title,date}),'2026-10-19 - 化工工艺教学');
  assert.equal(Settings.fileBase({...v,fileName:'prefix',filePrefix:'课程/笔记'},{title,date}),'课程_笔记 - 化工工艺教学');
  assert.equal(Settings.fileBase({...v,fileVersion:true},{title:'a:b?',date}),`a_b_ - 2026-10-19 - v${Settings.version}`);
  assert.equal(Settings.fileBase(v,{title:'...',date}),'ChatGPT - 2026-10-19');
  // Chrome's downloads refuse these (checked in Chrome 156): format characters, noncharacters, a leading dot.
  assert.equal(Settings.fileBase(v,{title:'合同审查 റിപ്പോർ‍ട്ട്',date}),'合同审查 റിപ്പോർട്ട് - 2026-10-19');
  assert.equal(Settings.fileBase(v,{title:'家庭 👨‍👩‍👧 ‎‮﻿­⁠a﷐',date}),'家庭 👨👩👧 a - 2026-10-19');
  assert.equal(Settings.fileBase(v,{title:'.env 配置',date}),'env 配置 - 2026-10-19');
  assert.equal(Settings.fileBase({...v,fileName:'prefix',filePrefix:'.笔记'},{title:'a',date}),'笔记 - a');
  // Kept: Chrome saves these as they are.
  assert.equal(Settings.fileBase({...v,fileName:'title'},{title:'❤️ مرحبا é a~b#c%d',date}),'❤️ مرحبا é a~b#c%d');
  // A long title is cut by characters: an emoji at the cut is kept whole or left out, never halved.
  const long=Settings.fileBase({...v,fileName:'title'},{title:'长'.repeat(89)+'🧪📚',date});
  assert.equal(long,'长'.repeat(89)+'🧪');assert.ok(!/[\ud800-\udfff]/.test(long.replace(/[\ud800-\udbff][\udc00-\udfff]/g,'')));
});

test('Markdown settings: Obsidian properties with the model, timestamps and role names',()=>{
  const at=Date.UTC(2026,9,19,6,30)/1000,conversation={title:'标题 ',messages:[{id:'q',role:'user',md:'问',createTime:at},{id:'a',role:'assistant',md:'答',createTime:at+60,model:'gpt-6'},{id:'b',role:'assistant',md:'补充',model:'gpt-6'}],warnings:[]};
  const local=s=>{const d=new Date(s*1000),p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;};
  assert.equal(api.markdown(conversation,['q','a'],'https://chatgpt.com/c/x'),'# 标题\n\n来源：https://chatgpt.com/c/x\n\n## 我\n\n问\n\n---\n\n## ChatGPT\n\n答\n','without options nothing changes');
  const md=api.markdown(conversation,['q','a','b'],'https://chatgpt.com/c/x',{yaml:true,model:true,timestamps:true,roles:{user:'Me',assistant:'GPT'},created:at});
  assert.equal(md,`---\ntitle: "标题"\nsource: "https://chatgpt.com/c/x"\ncreated: 2026-10-19T06:30:00.000Z\nmodel: "gpt-6"\ntags:\n  - chatgpt\n---\n\n# 标题\n\n## Me · ${local(at)}\n\n问\n\n---\n\n## GPT · ${local(at+60)}\n\n答\n\n补充\n`);
  assert.doesNotMatch(api.markdown(conversation,['a'],'u',{yaml:true,model:false}),/model:/);
  const {messages:[m]}=api.records([{id:'r',create_time:at,author:{role:'assistant'},metadata:{model_slug:'gpt-6'},content:{parts:['x']}}]);
  assert.equal(m.createTime,at);assert.equal(m.model,'gpt-6');
});

function settingsPage(s=fakeStorage()){
  const dom=new JSDOM('<!doctype html><body><div id="box"></div></body>',{runScripts:'outside-only'}),w=dom.window;
  w.chrome={storage:{local:s.area,onChanged:s.events}};
  for(const f of ['settings.js','ui-kit.js'])w.eval(fs.readFileSync(`extension/${f}`,'utf8'));
  return {w,s,dom};
}
test('settings rows change in place: same elements, focus kept, values and summaries updated; ⓘ floats',async()=>{
  const {w,s}=settingsPage(),store=w.ChatExportSettings.open();await store.ready;
  const box=w.document.getElementById('box'),panel=w.ChatExportUI.mountSettings(box,store,{});
  const sw=box.querySelector('#saveAs'),row=sw.closest('.xrow'),wrap=panel.el;
  assert.equal(row.querySelector('.val').textContent,'关 · 自动存到「下载」文件夹');
  sw.focus();sw.click();await new Promise(r=>setTimeout(r));
  assert.equal(s.data.saveAs,true);assert.equal(box.querySelector('#saveAs'),sw,'not drawn again');assert.equal(w.document.activeElement,sw,'focus stays');
  assert.equal(row.querySelector('.val').textContent,'开 · 弹出「另存为」，从上次的文件夹开始');assert.equal(panel.el,wrap);
  // A group opens in place under its header; several can be open.
  const head=box.querySelector('[data-group="name"] .acch');head.click();box.querySelector('[data-group="md"] .acch').click();
  assert.equal(box.querySelectorAll('.acc.open').length,2);assert.equal(head.getAttribute('aria-expanded'),'true');
  assert.equal(box.querySelector('[data-row="fileName"] .val').textContent,`示例：对话标题 - ${w.ChatExportSettings.day()}.zip`);
  assert.ok(box.querySelector('[data-row="filePrefix"]').hidden,'the prefix shows only for its format');
  const fmt=box.querySelector('#fileName');fmt.value='prefix';fmt.dispatchEvent(new w.Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r));
  assert.ok(!box.querySelector('[data-row="filePrefix"]').hidden);assert.equal(box.querySelector('[data-group="name"] .acch .val').textContent,'前缀 - 标题');
  // A change made elsewhere (the toolbar panel) shows here too; the model row greys out with the properties.
  const other=w.ChatExportSettings.open();await other.ready;await other.set({yaml:false});
  assert.equal(box.querySelector('#yaml').checked,false);assert.ok(box.querySelector('[data-row="model"]').classList.contains('dim'));assert.ok(box.querySelector('#model').disabled);
  assert.match(box.querySelector('[data-group="md"] .acch .val').textContent,/^1 项开 · 特殊标签转成文字$/);
  // The Beta tag, and the explanation behind ⓘ in a floating box (nothing in the rows moves).
  assert.match(box.querySelector('#htmlCards').closest('.xrow').textContent,/图文卡片用 HTML Beta/);
  const tip=w.ChatExportUI.attachTips(box,w.document.body),info=box.querySelector('[data-row="htmlCards"] .info');
  const before=box.innerHTML;info.dispatchEvent(new w.MouseEvent('mouseover',{bubbles:true}));
  assert.ok(tip.classList.contains('show'));assert.match(tip.textContent,/左图右文/);assert.equal(box.innerHTML,before);assert.equal(tip.parentElement,w.document.body);
  // The segmented choice: picking Obsidian resets prose HTML to keep.
  box.querySelector('#profile button[data-v="obsidian"]').click();await new Promise(r=>setTimeout(r));
  assert.equal(s.data.profile,'obsidian');assert.equal(box.querySelector('#proseHtml').value,'keep');
  assert.equal(box.querySelector('#proseHtml button[data-v="keep"]').getAttribute('aria-pressed'),'true');
});

// The page as the manifest's content scripts leave it: buttons beside the input box, the sidebar closed.
async function residentPage({stored={},url='https://chatgpt.com/c/chat',conversation=null}={}){
  const dom=new JSDOM('<form><div id="prompt-textarea"></div></form><div data-message-id="b">answer</div>',{url,runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
  const s=fakeStorage(stored),downloads=[];let listener=null;
  const data=conversation||{title:'Sample',create_time:1790000000,current_node:'b',mapping:{a:{parent:null,children:['b'],message:{id:'a',create_time:1790000000,author:{role:'user'},content:{parts:['Question']}}},b:{parent:'a',children:[],message:{id:'b',create_time:1790000060,author:{role:'assistant'},metadata:{model_slug:'gpt-6'},content:{parts:['Answer']}}}}};
  w.fetch=async path=>({ok:true,json:async()=>path==='/api/auth/session'?{accessToken:'t'}:data});
  w.chrome={storage:{local:s.area,onChanged:s.events},runtime:{id:'ext',getManifest:()=>({version:Settings.version}),getURL:p=>'chrome-extension://ext/'+p,
    sendMessage:async m=>{downloads.push(m);return {id:1};},onMessage:{addListener:l=>{listener=l;}}}};
  w.URL.createObjectURL=()=>'blob:https://chatgpt.com/x';w.URL.revokeObjectURL=()=>{};
  installEditorHarness(w);for(const f of ['fast-text.js','settings.js','ui-kit.js','resident.js','fast-content.js'])w.eval(fs.readFileSync(`extension/${f}`,'utf8'));
  const ask=m=>new Promise(r=>{const sync=listener(m,{id:'ext'},r);if(sync!==true&&m.type!=='panel:open'&&m.type!=='panel:toggle')r(undefined);});
  const host=w.document.querySelector('[data-archive-owned="fast-text"]'),dock=w.document.querySelector('[data-archive-owned="fast-text-dock"]');
  await new Promise(r=>setTimeout(r,20));
  return {w,s,host,dock,ask,downloads,close:()=>dom.window.close()};
}
test('on chatgpt.com the buttons are there, the sidebar opens from them, and nothing is read before it is needed',async()=>{
  const p=await residentPage(),{host,dock,w}=p,d=dock.shadowRoot;
  assert.ok(host.hidden,'the sidebar starts closed');assert.ok(!dock.hidden,'the buttons show');
  assert.equal(d.getElementById('dSelect').textContent,'选择&导出');
  assert.equal(d.getElementById('dExport'),null,'only one primary entry beside the input');
  assert.equal(d.querySelectorAll('[data-menu]').length,1,'selection presets and formats share one dropdown');
  assert.equal(d.querySelector('.vtag'),null);
  assert.ok(d.querySelector('.mfoot').textContent.endsWith('v'+Settings.version));
  assert.equal(host.shadowRoot.querySelectorAll('#list input').length,0,'not read yet');
  d.querySelector('[data-kind="md"]').click();await new Promise(r=>setTimeout(r));
  assert.equal(p.s.data.exportKind,'md');assert.equal(d.querySelector('[data-kind="md"]').getAttribute('aria-checked'),'true');
  d.querySelector('[data-kind="obsidian"]').click();await new Promise(r=>setTimeout(r));
  assert.equal(p.s.data.exportKind,'obsidian');assert.equal(d.getElementById('dOpen'),null);
  assert.equal(host.shadowRoot.getElementById('export').textContent,'编辑&导出');assert.ok(!host.shadowRoot.getElementById('obsOpen').hidden);
  d.querySelector('[data-kind="md"]').click();await new Promise(r=>setTimeout(r));
  assert.ok(host.shadowRoot.getElementById('obsOpen').hidden);
  // Opened from 选择, the sidebar reads the chat; a quick selection keeps only the answers.
  d.getElementById('dSelect').click();assert.ok(!host.hidden);
  const s=host.shadowRoot;for(let i=0;i<100&&!s.querySelectorAll('#list input').length;i++)await new Promise(r=>setTimeout(r,5));
  assert.equal(s.querySelectorAll('#list input').length,2);assert.equal(s.getElementById('count').textContent,'已选 2 / 2');
  assert.match(s.querySelector('#list .smsg').textContent,/^我Question$|^我.*Question/);
  d.querySelector('[data-preset="answers"]').click();await new Promise(r=>setTimeout(r,20));
  assert.equal(s.getElementById('count').textContent,'已选 1 / 2');
  assert.equal(s.getElementById('kind'),null,'the message picker has no export format selector');
  assert.equal(s.getElementById('edit'),null);
  assert.equal(s.getElementById('preview'),null);
  assert.equal(s.getElementById('gear2'),null);assert.ok(s.getElementById('gear'));
  assert.equal(s.getElementById('fname'),null);assert.ok(s.querySelector('.vpill'));
  assert.equal(s.getElementById('stx').hidden,true,'successful reading status is hidden');
  s.getElementById('export').click();
  for(let i=0;i<100&&!w.__mountedEditor;i++)await new Promise(r=>setTimeout(r,5));
  assert.equal(w.__mountedEditor?.draft.order.length,1,'Edit & export opens the workbench with the selected message');
  assert.equal(p.downloads.some(m=>m.type==='archive:download'),false,'nothing downloads before editor confirmation');
  // 在输入框旁显示按钮 off hides them.
  await p.ask({type:'panel:open'});const other=Settings.create({area:p.s.area,events:p.s.events});await other.ready;await other.set({dockShow:false});
  assert.ok(dock.hidden);p.close();
});
test('the sidebar shows the clickable HTML size suggestion without a provisional file name',async()=>{
  // A chat whose answer holds n generated pictures.
  const chat=n=>({title:'Posters',create_time:1790000000,current_node:'b',mapping:{a:{parent:null,children:['b'],message:{id:'a',create_time:1790000000,author:{role:'user'},content:{parts:['Make posters']}}},
    b:{parent:'a',children:[],message:{id:'b',create_time:1790000000,author:{role:'assistant'},content:{content_type:'multimodal_text',parts:['Here:',...Array.from({length:n},(_,i)=>({content_type:'image_asset_pointer',asset_pointer:`file-service://file-${i}`}))]}}}}});
  const line=async p=>{await p.ask({type:'panel:open'});for(let i=0;i<100&&!p.host.shadowRoot.querySelector('#list input');i++)await new Promise(r=>setTimeout(r,5));
    const s=p.host.shadowRoot;const b=s.getElementById('useFolder');assert.equal(s.getElementById('fname'),null);return {suggestion:b.hidden?'':b.textContent,title:b.hidden?'':b.title};};
  
  // 10 is not more than the limit; 11 is.
  const ten=await residentPage({stored:{exportKind:'html'},conversation:chat(10)});
  assert.equal((await ten.ask({type:'panel:summary'})).files,10);assert.deepEqual(await line(ten),{suggestion:'',title:''});ten.close();
  const p=await residentPage({stored:{exportKind:'html'},conversation:chat(11)}),I18n=p.w.ChatExportI18n,t=k=>I18n.t(k);
  assert.equal((await p.ask({type:'panel:summary'})).files,11);
  // The only extra footer line is the clickable suggestion; the count and what a click does are on hover.
  assert.deepEqual(await line(p),{suggestion:t('side.htmlBig'),title:I18n.t('side.htmlBigTip',11)});assert.match(t('side.htmlBig'),/建议改用多文件/);
  // Only the selected messages count: with the answer unticked there is nothing to carry.
  const s=p.host.shadowRoot;s.getElementById('mine').click();await new Promise(r=>setTimeout(r,5));assert.equal((await line(p)).suggestion,'');s.getElementById('all').click();await new Promise(r=>setTimeout(r,5));
  // 改用多文件 is the same setting as HTML 网页的形式; the suggestion then disappears.
  s.getElementById('useFolder').click();await new Promise(r=>setTimeout(r,5));
  assert.equal(p.s.data.htmlForm,'folder');assert.deepEqual(await line(p),{suggestion:'',title:''});
  // Other kinds never show it.
  const zip=await residentPage({stored:{exportKind:'zip'},conversation:chat(11)});assert.equal((await line(zip)).suggestion,'');zip.close();
  p.close();
});
test('the toolbar panel\'s info line becomes the same clickable suggestion, before the kind, and switches to ZIP',async()=>{
  for(const [files,big] of [[11,true],[10,false]]){
    const dom=new JSDOM('<!doctype html><html><head></head><body data-page="popup"></body></html>',{url:'chrome-extension://x/popup.html',runScripts:'outside-only'}),w=dom.window,stored={language:'zh_CN',exportKind:'html'};
    w.matchMedia=()=>({matches:false,addEventListener(){}});
    const listeners=[];
    w.chrome={runtime:{getManifest:()=>({version:Settings.version,content_scripts:[{js:[]}]}),openOptionsPage(){},reload(){}},
      storage:{local:{get:async()=>({...stored}),set:async v=>{const c={};for(const [k,x] of Object.entries(v)){c[k]={newValue:x};stored[k]=x;}listeners.forEach(l=>l(c,'local'));},remove:async()=>{}},onChanged:{addListener:l=>listeners.push(l)}},
      tabs:{query:async()=>[{id:1,url:'https://chatgpt.com/c/x',title:'Posters'}],sendMessage:async(id,m)=>m.type==='panel:summary'?{version:Settings.version,page:'chat',ok:true,title:'Posters',messages:2,cards:0,images:files,files}:{},create(){},update(){},reload(){}},
      scripting:{executeScript:async()=>{}}};
    for(const f of ['settings.js','ui-kit.js','panel-page.js'])w.eval(fs.readFileSync(`extension/${f}`,'utf8'));
    const meta=()=>w.document.getElementById('chatMeta');
    for(let i=0;i<100&&!/·|⚠/.test(meta()?.textContent||'');i++)await new Promise(r=>setTimeout(r,5));
    const I18n=w.ChatExportI18n;
    if(!big){assert.equal(meta().textContent,'2 条消息 · '+I18n.t('count.images',10));assert.equal(w.document.getElementById('useFolder'),null);dom.window.close();continue;}
    // The info line is the suggestion itself, a button that switches to ZIP.
    const button=w.document.getElementById('useFolder');
    assert.equal(meta().textContent,I18n.t('side.htmlBig'));assert.equal(button.parentElement,meta());assert.equal(button.title,I18n.t('side.htmlBigTip',11));
    // 改用多文件 sits between the note and the kind picker, on the same line.
    assert.equal(meta().nextElementSibling.id,'kindSel');
    button.click();for(let i=0;i<100&&w.document.getElementById('useFolder');i++)await new Promise(r=>setTimeout(r,5));
    assert.equal(stored.htmlForm,'folder');assert.equal(meta().textContent,'2 条消息 · '+I18n.t('count.images',11));
    dom.window.close();
  }
});
test('the toolbar panel reads the chat\'s summary and exports through the page, closed sidebar or not',async()=>{
  const p=await residentPage({stored:{autoClose:true,fileName:'title'}});
  const summary=await p.ask({type:'panel:summary'});
  assert.deepEqual({...summary,status:undefined},{version:Settings.version,page:'chat',ok:true,title:'Sample',messages:2,cards:0,images:0,files:0,obsidianNote:false,selected:2,status:undefined});
  const r=await p.ask({type:'panel:export',kind:'md'});
  assert.equal(r.editorOpened,true);assert.equal(p.downloads.length,0,'the toolbar export opens the editor without creating a file');
  await p.w.__mountedEditor.options.onExport('md',p.w.__mountedEditor.draft);
  const sent=p.downloads.find(m=>m.type==='archive:download');assert.equal(sent.filename,'Sample.md');assert.equal(sent.saveAs,false);
  // With the sidebar open, the editor still comes first; the original auto-close runs after its export.
  await p.ask({type:'panel:open'});assert.ok(!p.host.hidden);
  const s=p.host.shadowRoot;const previous=p.w.__mountedEditor;s.getElementById('export').click();
  for(let i=0;i<100&&(!p.w.__mountedEditor||p.w.__mountedEditor===previous);i++)await new Promise(r=>setTimeout(r,5));
  assert.ok(p.w.__mountedEditor&&p.w.__mountedEditor!==previous);assert.equal(p.downloads.length,1,'opening the workbench is not itself an export');
  await p.w.__mountedEditor.options.onExport('md',p.w.__mountedEditor.draft);
  for(let i=0;i<100&&!p.host.hidden;i++)await new Promise(r=>setTimeout(r,5));
  assert.ok(p.host.hidden,'closed after the editor export');assert.equal(p.downloads.filter(m=>m.type==='archive:download').length,2);
  p.close();
  const home=await residentPage({url:'https://chatgpt.com/'});
  assert.deepEqual(JSON.parse(JSON.stringify(await home.ask({type:'panel:summary'}))),{version:Settings.version,page:'other'});home.close();
});
test('the ⓘ of 折叠块等特殊标签, 图文卡片用 HTML and HTML 网页的形式 open their explanation; the others only show a tip',async()=>{
  const {w}=settingsPage(),store=w.ChatExportSettings.open();await store.ready;const opened=[];
  const box=w.document.getElementById('box');w.ChatExportUI.mountSettings(box,store,{help:topic=>opened.push(topic)});
  box.querySelector('[data-row="proseHtml"] .info').click();
  box.querySelector('[data-row="htmlCards"] .info').dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
  box.querySelector('[data-row="htmlForm"] .info').click();
  box.querySelector('[data-row="htmlMap"] .info').click();
  box.querySelector('[data-row="learningLink"] .info').click();
  assert.deepEqual(opened,['prose-html','html-cards','html-form','learning-link']);
  assert.equal(box.querySelector('[data-row="htmlForm"] .info').dataset.tip,w.ChatExportI18n.t('tip.htmlForm'));
  assert.equal(box.querySelector('[data-row="proseHtml"] .info').getAttribute('role'),'button');assert.equal(box.querySelector('[data-row="htmlMap"] .info').getAttribute('role'),'img');
  // The page has a section for each, and the background opens only those.
  const help=fs.readFileSync('extension/help.html','utf8'),background=fs.readFileSync('extension/background.js','utf8');
  for(const topic of opened){assert.match(help,new RegExp(`<section id="${topic}">`));assert.ok(background.includes(`'${topic}'`),topic);}
  for(const s of ['settings.js','ui-kit.js','help.js'])assert.match(help,new RegExp(`<script src="${s}"></script>`));
});
test('侧边栏快捷键 shows the key Chrome bound, says when there is none, and when it sits on the toolbar-panel row',async()=>{
  const {w}=settingsPage(),store=w.ChatExportSettings.open();await store.ready;const t=w.ChatExportI18n.t;
  let commands=[{name:'_execute_action',shortcut:''},{name:'toggle-sidebar',shortcut:'Ctrl+Shift+Y'}];
  let asked=0;const box=w.document.getElementById('box'),panel=w.ChatExportUI.mountSettings(box,store,{commands:async()=>{asked++;return commands;}});
  // Asked only once its group is open, and again each time it opens.
  const shown=async()=>{panel.setOpen('btns',false);panel.setOpen('btns',true);await new Promise(r=>setTimeout(r,0));return box.querySelector('[data-row="shortcut"] .val').textContent;};
  await new Promise(r=>setTimeout(r,0));assert.equal(asked,0);
  assert.equal(await shown(),t('set.shortcut.value','Ctrl+Shift+Y'));
  // Chrome left it empty (not a first install, or the keys were taken).
  commands=[{name:'_execute_action',shortcut:''},{name:'toggle-sidebar',shortcut:''}];
  assert.equal(await shown(),t('set.shortcut.none'));
  // The key was put on Chrome's own row, which opens the toolbar panel.
  commands=[{name:'_execute_action',shortcut:'Alt+Shift+E'},{name:'toggle-sidebar',shortcut:''}];
  assert.equal(await shown(),t('set.shortcut.onAction','Alt+Shift+E'));assert.match(await shown(),/Alt\+Shift\+E/);
  // The background answers the sidebar's question with Chrome's list.
  assert.match(fs.readFileSync('extension/background.js','utf8'),/'commands:get'[^\n]*chrome\.commands\.getAll\(\)/);
});
test('the toolbar panel and the settings tab are extension pages; the manifest keeps the panel on ChatGPT',()=>{
  const m=JSON.parse(fs.readFileSync('extension/manifest.json','utf8'));
  assert.equal(m.action.default_popup,'popup.html');assert.equal(m.options_page,'options.html');
  assert.deepEqual(m.content_scripts[0].matches,['https://chatgpt.com/*','https://chat.openai.com/*']);
  assert.deepEqual(m.content_scripts[0].js.slice(-4),['settings.js','ui-kit.js','resident.js','fast-content.js']);
  assert.equal(m.commands['toggle-sidebar'].suggested_key.default,'Alt+Shift+E');
  for(const f of ['popup.html','options.html']){const html=fs.readFileSync(`extension/${f}`,'utf8');for(const s of ['settings.js','ui-kit.js','panel-page.js'])assert.match(html,new RegExp(`<script src="${s}"></script>`));}
  for(const f of m.content_scripts[0].js)assert.ok(fs.existsSync(`extension/${f}`),f);
});
test('a page opened with Obsidian already the kind shows the pill and 选择 still opens the sidebar',async()=>{
  const p=await residentPage({stored:{exportKind:'obsidian'}}),d=p.dock.shadowRoot,errors=[];p.w.addEventListener('error',e=>errors.push(e.message));
  assert.equal(d.getElementById('dSelect').textContent,'选择&导出');assert.ok(!p.host.shadowRoot.getElementById('obsOpen').hidden);
  d.getElementById('dSelect').click();assert.ok(!p.host.hidden,'选择 opens the sidebar');
  const s=p.host.shadowRoot;for(let i=0;i<100&&!s.querySelectorAll('#list input').length;i++)await new Promise(r=>setTimeout(r,5));
  assert.equal(s.querySelectorAll('#list input').length,2,s.getElementById('status').textContent);assert.deepEqual(errors,[]);
  p.close();
});
