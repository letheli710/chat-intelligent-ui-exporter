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
  const s=fakeStorage(),old=page({chatExportProfile:'obsidian',chatExportHtmlMap:'0',chatExportHtmlForm:'single'});
  const store=Settings.create({area:s.area,events:s.events,page:old});await store.ready;
  // 导出用途 Obsidian is gone (1.5.14): what it gave the files, the answers' HTML kept, is moved by itself.
  assert.equal(store.values.profile,'generic');assert.equal(store.values.proseHtml,'keep','the profile\'s default applies');
  assert.equal(store.values.htmlMap,false);assert.equal(store.values.htmlForm,'single');
  assert.deepEqual(s.data,{proseHtml:'keep',htmlMap:false,htmlForm:'single',learningFlow:'2',obsFlow:'1',mdFlow:'1'});
  assert.ok(!old.has('chatExportProfile')&&!old.has('chatExportHtmlMap'),'moved, so a reset does not bring them back');
  // Another ChatGPT origin still holding an old value does not override what is stored.
  const other=Settings.create({area:s.area,events:s.events,page:page({chatExportProseHtml:'escape'})});await other.ready;
  assert.equal(other.values.proseHtml,'keep');
  // New settings start at their defaults (panel-spec section 4).
  for(const [k,v] of Object.entries({saveAs:false,exportKind:'zip',autoClose:false,fileName:'title-date',fileVersion:false,yaml:true,model:true,timestamps:false,sources:false,roleUser:'',roleAssistant:'ChatGPT',dockShow:true,dockPos:'corner',uiFolder:false,language:'auto'}))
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

// 1.3.120: Obsidian's own options start as the Markdown ones were, once; 折叠块等特殊标签 keeps the effect there.
test('Obsidian gets its own copy of the Markdown options once; later Markdown changes stay Markdown\'s',async()=>{
  const s=fakeStorage({yaml:false,timestamps:true,proseHtml:'escape'}),store=Settings.create({area:s.area,events:s.events});await store.ready;
  assert.deepEqual([store.values.obsYaml,store.values.obsModel,store.values.obsTimestamps,store.values.obsidianFormat,store.values.obsSave],[false,true,true,true,'folder']);
  assert.equal(s.data.obsFlow,'1');
  await store.set({yaml:true,timestamps:false});
  const again=Settings.create({area:s.area,events:s.events});await again.ready;
  assert.deepEqual([again.values.obsYaml,again.values.obsTimestamps],[false,true],'copied only the first time');
  const fresh=fakeStorage(),f2=Settings.create({area:fresh.area,events:fresh.events});await f2.ready;
  assert.deepEqual(fresh.data,{learningFlow:'2',obsFlow:'1',mdFlow:'1'},'nothing to copy: only the marks are written');
  // 1.4.2: 转成文字 picked by hand under 导出用途 → Obsidian (1.4.0) stays without HTML in Obsidian (1.5.14: 卡片用 HTML off).
  const hand=fakeStorage({profile:'obsidian',proseHtml:'escape'}),h=Settings.create({area:hand.area,events:hand.events});await h.ready;
  assert.equal(h.values.obsidianFormat,false);assert.equal(hand.data.obsidianFormat,false);assert.ok(!('obsProseHtml' in hand.data));
  const chosen=fakeStorage({profile:'obsidian',proseHtml:'escape',obsProseHtml:'keep'}),c=Settings.create({area:chosen.area,events:chosen.events});await c.ready;
  assert.equal(c.values.obsidianFormat,true,'one already set in Obsidian\'s options is not touched');
});

test('one change reaches every place at once; a reset goes back to the defaults',async()=>{
  const s=fakeStorage(),a=Settings.create({area:s.area,events:s.events}),b=Settings.create({area:s.area,events:s.events});await a.ready;await b.ready;
  const seen=[];b.onChange((v,changed,source)=>seen.push([changed.join(),source]));
  await a.set({saveAs:true});assert.equal(b.values.saveAs,true);assert.deepEqual(seen.at(-1),['saveAs','storage']);
  // Markdown 写法 changes nothing else (1.5.14).
  await a.set({profile:'basic'});assert.equal(b.values.profile,'basic');assert.equal(b.values.proseHtml,'escape');
  await b.set({proseHtml:'keep'});assert.equal(a.values.proseHtml,'keep');assert.equal(a.values.profile,'basic');
  // Values of the wrong kind are ignored.
  await a.set({exportKind:'docx',roleUser:42});assert.equal(b.values.exportKind,'zip');assert.equal(b.values.roleUser,'');
  await a.set({language:'xx'});assert.equal(b.values.language,'auto');await a.set({language:'ja'});assert.equal(b.values.language,'ja');
  // The mark that the 1.2 settings were moved over is not a choice: it stays.
  await b.reset();assert.deepEqual(a.values,{...Settings.defaults,learningFlow:'2',obsFlow:'1',mdFlow:'1'});assert.deepEqual(s.data,{learningFlow:'2',obsFlow:'1',mdFlow:'1'});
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
test('settings rows change in place: same elements, focus kept, values updated; ⓘ floats',async()=>{
  const {w,s}=settingsPage(),store=w.ChatExportSettings.open();await store.ready;
  const box=w.document.getElementById('box'),panel=w.ChatExportUI.mountSettings(box,store,{});
  const sw=box.querySelector('#saveAs'),row=sw.closest('.xrow'),wrap=panel.el;
  const val=key=>box.querySelector(`[data-row="${key}"] .lab b`).title;// what it is set to, on hover of the name
  assert.equal(val('saveAs'),'关 · 自动存到「下载」文件夹');
  sw.focus();sw.click();await new Promise(r=>setTimeout(r));
  assert.equal(s.data.saveAs,true);assert.equal(box.querySelector('#saveAs'),sw,'not drawn again');assert.equal(w.document.activeElement,sw,'focus stays');
  assert.equal(val('saveAs'),'开 · 弹出「另存为」，从上次的文件夹开始');assert.equal(panel.el,wrap);
  // Every group is open under its title, by format (1.3.120): 通用 first; no line of words stands under a name.
  assert.deepEqual([...box.querySelectorAll('section.xsecn')].map(x=>x.dataset.group),['general','html','md','obs','pics','anim','name','btns','adv']);
  assert.deepEqual([...box.querySelectorAll('[data-group="md"] .xrow')].map(r=>r.dataset.row),['profile','proseHtml','yaml','model','timestamps']);
  assert.deepEqual([...box.querySelectorAll('[data-group="obs"] .xrow')].map(r=>r.dataset.row),['obsSave','obsFolder','obsidianFormat','obsYaml','obsModel','obsTimestamps']);
  // 1.5.14: the pictures of both Markdown kinds, one copy under the two groups.
  assert.deepEqual([...box.querySelectorAll('[data-group="pics"] .xrow')].map(r=>r.dataset.row),['gallery','galleryOriginals','cardText']);
  // 直接下载: no notes folder to pick, and 每次导出时选择保存位置 counts again for Obsidian.
  await store.set({exportKind:'obsidian'});assert.ok(box.querySelector('[data-row="saveAs"]').classList.contains('dim'));
  await store.set({obsSave:'download'});assert.ok(!box.querySelector('[data-row="saveAs"]').classList.contains('dim'));assert.ok(box.querySelector('[data-row="obsFolder"]').classList.contains('dim'));
  await store.set({exportKind:'zip',obsSave:'folder'});assert.equal(box.querySelector('.lab>span'),null);
  assert.equal(val('fileName'),`示例：对话标题 - ${w.ChatExportSettings.day()}.zip`);
  assert.ok(box.querySelector('[data-row="filePrefix"]').hidden,'the prefix shows only for its format');
  const fmt=box.querySelector('#fileName');fmt.value='prefix';fmt.dispatchEvent(new w.Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r));
  assert.ok(!box.querySelector('[data-row="filePrefix"]').hidden);assert.match(val('fileName'),/：ChatGPT - 对话标题\.zip$/);
  // A change made elsewhere (the toolbar panel) shows here too; the model row greys out with the properties.
  const other=w.ChatExportSettings.open();await other.ready;await other.set({yaml:false});
  assert.equal(box.querySelector('#yaml').checked,false);assert.ok(box.querySelector('[data-row="model"]').classList.contains('dim'));assert.ok(box.querySelector('#model').disabled);
  // The explanation behind ⓘ in a floating box (nothing in the rows moves); no Beta tag any more.
  assert.doesNotMatch(box.textContent,/Beta/);
  const tip=w.ChatExportUI.attachTips(box,w.document.body),info=box.querySelector('[data-row="obsidianFormat"] .info');
  const before=box.innerHTML;info.dispatchEvent(new w.MouseEvent('mouseover',{bubbles:true}));
  assert.ok(tip.classList.contains('show'));assert.ok(tip.textContent.includes(w.ChatExportI18n.t('tip.obsidianFormat').slice(0,20)));assert.equal(box.innerHTML,before);assert.equal(tip.parentElement,w.document.body);
  // The segmented choice: 基础 is remembered and leaves 折叠块等特殊标签 as it was.
  box.querySelector('#profile button[data-v="basic"]').click();await new Promise(r=>setTimeout(r));
  assert.equal(s.data.profile,'basic');assert.equal(box.querySelector('#proseHtml').value,'escape');assert.equal(s.data.proseHtml,undefined);
  assert.equal(box.querySelector('#profile button[data-v="basic"]').getAttribute('aria-pressed'),'true');
  // 卡片用 HTML off: remembered, the row says so.
  box.querySelector('#obsidianFormat').click();await new Promise(r=>setTimeout(r));assert.equal(s.data.obsidianFormat,false);
});

// The page as the manifest's content scripts leave it: buttons beside the input box, the sidebar closed.
async function residentPage({stored={},url='https://chatgpt.com/c/chat',conversation=null,scripts=[]}={}){
  const dom=new JSDOM('<header><button data-chat-title-menu>Sample</button></header><form><div id="prompt-textarea"></div></form><div data-message-id="b">answer</div>',{url,runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
  // The input box has a size, as on the page: the buttons stand beside it by default (1.5.23).
  w.document.querySelector('form').getBoundingClientRect=()=>({left:100,right:500,top:600,bottom:650,width:400,height:50});
  const s=fakeStorage(stored),downloads=[];let listener=null;
  const data=conversation||{title:'Sample',create_time:1790000000,current_node:'b',mapping:{a:{parent:null,children:['b'],message:{id:'a',create_time:1790000000,author:{role:'user'},content:{parts:['Question']}}},b:{parent:'a',children:[],message:{id:'b',create_time:1790000060,author:{role:'assistant'},metadata:{model_slug:'gpt-6'},content:{parts:['Answer']}}}}};
  w.fetch=async path=>({ok:true,json:async()=>path==='/api/auth/session'?{accessToken:'t'}:data});
  w.chrome={storage:{local:s.area,onChanged:s.events},runtime:{id:'ext',getManifest:()=>({version:Settings.version}),getURL:p=>'chrome-extension://ext/'+p,
    sendMessage:async m=>{downloads.push(m);return {id:1};},onMessage:{addListener:l=>{listener=l;}}}};
  w.URL.createObjectURL=()=>'blob:https://chatgpt.com/x';w.URL.revokeObjectURL=()=>{};
  for(const f of [...scripts,'fast-text.js','settings.js','ui-kit.js','resident.js','fast-content.js'])w.eval(fs.readFileSync(`extension/${f}`,'utf8'));
  const ask=m=>new Promise(r=>{const sync=listener(m,{id:'ext'},r);if(sync!==true&&m.type!=='panel:open'&&m.type!=='panel:toggle')r(undefined);});
  const host=w.document.querySelector('[data-archive-owned="fast-text"]'),dock=w.document.querySelector('[data-archive-owned="fast-text-dock"]');
  await new Promise(r=>setTimeout(r,20));
  return {w,s,host,dock,ask,downloads,close:()=>dom.window.close()};
}
// 1.3.96: 主题色 has three choices in place of a switch, and reaches everything the extension shows.
test('主题色 was a switch: off becomes 默认, on stays 跟随 ChatGPT, and the old value is gone',async()=>{
  for(const [stored,color] of [[{followAccent:false},'default'],[{followAccent:true},'chatgpt'],[{},'chatgpt'],[{followAccent:false,themeColor:'classic'},'classic']]){
    const s=fakeStorage(stored),store=Settings.create({area:s.area,events:s.events});await store.ready;
    assert.equal(store.values.themeColor,color,JSON.stringify(stored));assert.ok(!('followAccent' in s.data));
    const again=Settings.create({area:s.area,events:s.events});await again.ready;assert.equal(again.values.themeColor,color);}
  const s=fakeStorage({themeColor:'purple'}),store=Settings.create({area:s.area,events:s.events});await store.ready;assert.equal(store.values.themeColor,'chatgpt','not one of the three');
});
test('on chatgpt.com the sidebar and the buttons take the 主题色 picked anywhere, at once; the sidebar\'s settings fold, its kind\'s group open',async()=>{
  const p=await residentPage(),s=p.host.shadowRoot,two=[s.getElementById('sb'),p.dock.shadowRoot.getElementById('droot')];
  const other=Settings.create({area:p.s.area,events:p.s.events});await other.ready;
  for(const color of ['classic','default','chatgpt','classic']){await other.set({themeColor:color});
    for(const el of two)assert.equal(el.classList.contains('classic'),color==='classic',`${el.id} ${color}`);}
  await p.ask({type:'panel:open'});assert.ok(!s.getElementById('sbf').hidden);
  for(let i=0;i<100&&s.getElementById('gear').disabled;i++)await new Promise(r=>setTimeout(r,5));// off while the chat is read
  // As before the new look: ⚙ opens at the group of the kind picked (MD 压缩包: Markdown 内容); more
  // groups can be open at once, each folds on its own.
  const opened=()=>[...s.querySelectorAll('#setView section.open')].map(x=>x.dataset.group);
  s.getElementById('gear').click();assert.ok(s.getElementById('sbf').hidden);assert.equal(s.querySelector('.stoc'),null,'no row of groups');
  assert.deepEqual(opened(),['md']);assert.equal(s.querySelector('[data-group="md"] .xgh').getAttribute('aria-expanded'),'true');
  s.querySelector('[data-group="name"] .xgh').click();assert.deepEqual(opened(),['md','name']);
  s.querySelector('[data-group="md"] .xgh').click();assert.deepEqual(opened(),['name']);
  s.getElementById('back').click();
  p.close();
});

test('on chatgpt.com the buttons are there, the sidebar opens from them, and nothing is read before it is needed',async()=>{
  const p=await residentPage(),{host,dock,w}=p,d=dock.shadowRoot;
  assert.ok(host.hidden,'the sidebar starts closed');assert.ok(!dock.hidden,'the buttons show');
  assert.equal(d.querySelector('#dExport .on').textContent,'MD');assert.equal(d.querySelector('.vtag'),null,'no version under the buttons (the user, 2026-10-20)');assert.match(d.querySelector('.mfoot').textContent,new RegExp(`v${Settings.version.replace(/\./g,'\\.')}$`));
  assert.equal(host.shadowRoot.querySelectorAll('#list input').length,0,'not read yet');
  // The export menu switches the default. Obsidian turns 「导出」 into the pill 保存到 Obsidian | 打开
  // (打开 off until this chat has a saved note), here and in the sidebar.
  d.querySelector('[data-kind="md"]').click();await new Promise(r=>setTimeout(r));
  assert.equal(p.s.data.exportKind,'md');assert.equal(d.querySelector('#dExport .on').textContent,'MD');assert.equal(d.querySelector('.mi.soon'),null);assert.ok(d.getElementById('dOpen').hidden);
  d.querySelector('[data-kind="obsidian"]').click();await new Promise(r=>setTimeout(r));
  assert.equal(p.s.data.exportKind,'obsidian');assert.equal(d.querySelector('#dExport .on').textContent,'Obsidian');assert.equal(d.getElementById('dExport').title,'保存到 Obsidian');assert.ok(d.getElementById('dOpen').hidden,'no 打开 on the page buttons (1.5.11)');assert.ok(d.getElementById('dOpen').disabled);
  assert.equal(host.shadowRoot.getElementById('export').textContent,'保存');assert.ok(!host.shadowRoot.getElementById('obsOpen').hidden);
  d.querySelector('[data-kind="md"]').click();await new Promise(r=>setTimeout(r));assert.ok(d.getElementById('dOpen').hidden);assert.equal(host.shadowRoot.getElementById('export').textContent,'导出');
  // Opened from 选择, the sidebar reads the chat; a quick selection keeps only the answers.
  d.getElementById('dSelect').click();assert.ok(!host.hidden);
  const s=host.shadowRoot;for(let i=0;i<100&&!s.querySelectorAll('#list input').length;i++)await new Promise(r=>setTimeout(r,5));
  assert.equal(s.querySelectorAll('#list input').length,2);assert.equal(s.getElementById('count').textContent,'已选 2 / 2');
  assert.match(s.querySelector('#list .smsg').textContent,/^我Question$|^我.*Question/);
  d.querySelector('[data-preset="answers"]').click();await new Promise(r=>setTimeout(r,20));
  assert.equal(s.getElementById('count').textContent,'已选 1 / 2');
  // 在输入框旁显示按钮 off hides them.
  await p.ask({type:'panel:open'});const other=Settings.create({area:p.s.area,events:p.s.events});await other.ready;await other.set({dockShow:false});
  assert.ok(dock.hidden);p.close();
});
test('with HTML as one file and more than 10 pictures and files, the file-name line becomes a clickable suggestion to use ZIP',async()=>{
  // A chat whose answer holds n generated pictures.
  const chat=n=>({title:'Posters',create_time:1790000000,current_node:'b',mapping:{a:{parent:null,children:['b'],message:{id:'a',create_time:1790000000,author:{role:'user'},content:{parts:['Make posters']}}},
    b:{parent:'a',children:[],message:{id:'b',create_time:1790000000,author:{role:'assistant'},content:{content_type:'multimodal_text',parts:['Here:',...Array.from({length:n},(_,i)=>({content_type:'image_asset_pointer',asset_pointer:`file-service://file-${i}`}))]}}}}});
  const line=async p=>{await p.ask({type:'panel:open'});for(let i=0;i<100&&!p.host.shadowRoot.getElementById('fname').textContent;i++)await new Promise(r=>setTimeout(r,5));
    const s=p.host.shadowRoot;const b=s.getElementById('useFolder');return {text:s.getElementById('fname').textContent,suggestion:b.hidden?'':b.textContent,title:b.hidden?'':b.title};};
  
  // 10 is not more than the limit; 11 is.
  const ten=await residentPage({stored:{exportKind:'html'},conversation:chat(10)});
  assert.equal((await ten.ask({type:'panel:summary'})).files,10);assert.deepEqual(await line(ten),{text:'Posters - '+Settings.day()+'.html',suggestion:'',title:''});ten.close();
  const p=await residentPage({stored:{exportKind:'html'},conversation:chat(11)}),I18n=p.w.ChatExportI18n,t=k=>I18n.t(k);
  assert.equal((await p.ask({type:'panel:summary'})).files,11);
  // The file name gives way to one clickable suggestion; the count and what a click does are on hover.
  assert.deepEqual(await line(p),{text:'',suggestion:t('side.htmlBig'),title:I18n.t('side.htmlBigTip',11)});assert.match(t('side.htmlBig'),/建议改用多文件/);
  // Only the selected messages count: with the answer unticked there is nothing to carry.
  const s=p.host.shadowRoot;s.getElementById('mine').click();await new Promise(r=>setTimeout(r,5));assert.equal((await line(p)).suggestion,'');s.getElementById('all').click();await new Promise(r=>setTimeout(r,5));
  // 改用多文件 is the same setting as HTML 网页的形式; the line goes back to the file name.
  s.getElementById('useFolder').click();await new Promise(r=>setTimeout(r,5));
  assert.equal(p.s.data.htmlForm,'folder');assert.deepEqual(await line(p),{text:'Posters - '+Settings.day()+'.html.zip',suggestion:'',title:''});
  // Other kinds never show it.
  const zip=await residentPage({stored:{exportKind:'zip'},conversation:chat(11)});assert.equal((await line(zip)).suggestion,'');zip.close();
  p.close();
});
// 1.3.51: the toolbar panel is a fixed frame. The chat's title (what it holds on hover), its export
// with the kinds under ▾, a row of the groups; the suggestion to use ZIP is a line under the buttons.
test('the toolbar panel: the title says what the chat holds on hover, ▾ picks the kind, the ZIP suggestion switches the form',async()=>{
  const wait=async ok=>{for(let i=0;i<100&&!ok();i++)await new Promise(r=>setTimeout(r,5));};
  for(const [files,big] of [[11,true],[10,false]]){
    const dom=new JSDOM('<!doctype html><html><head></head><body data-page="popup"></body></html>',{url:'chrome-extension://x/popup.html',runScripts:'outside-only'}),w=dom.window,stored={language:'zh_CN',exportKind:'html',chatExportAccent:{light:'#53b559'}};
    w.matchMedia=()=>({matches:false,addEventListener(){}});
    const listeners=[];
    w.chrome={runtime:{getManifest:()=>({version:Settings.version,content_scripts:[{js:[]}]}),openOptionsPage(){},reload(){}},
      storage:{local:{get:async()=>({...stored}),set:async v=>{const c={};for(const [k,x] of Object.entries(v)){c[k]={newValue:x};stored[k]=x;}listeners.forEach(l=>l(c,'local'));},remove:async()=>{}},onChanged:{addListener:l=>listeners.push(l)}},
      tabs:{query:async()=>[{id:1,url:'https://chatgpt.com/c/x',title:'Posters'}],sendMessage:async(id,m)=>m.type==='panel:summary'?{version:Settings.version,page:'chat',ok:true,title:'Posters',messages:2,cards:0,images:files,files}:{},create(){},update(){},reload(){}},
      scripting:{executeScript:async()=>{}}};
    for(const f of ['settings.js','ui-kit.js','panel-page.js'])w.eval(fs.readFileSync(`extension/${f}`,'utf8'));
    const d=w.document,title=()=>d.getElementById('chatTitle');
    await wait(()=>/·/.test(title()?.title||''));
    const I18n=w.ChatExportI18n;
    assert.equal(title().textContent,'Posters');assert.equal(title().title,'2 条消息 · '+I18n.t('count.images',files));
    if(!big){
      assert.equal(d.getElementById('useFolder'),null);
      // ▾ opens the kinds, the one in use ticked; a pick is the default kind and closes the menu.
      d.getElementById('kindBtn').click();const menu=d.getElementById('kindMenu');assert.ok(!menu.hidden);
      assert.equal(menu.querySelector('[aria-checked=true]').dataset.kind,'html');
      menu.querySelector('[data-kind="md"]').click();await wait(()=>stored.exportKind==='md');
      assert.equal(stored.exportKind,'md');assert.equal(d.querySelector('#export span').textContent,I18n.t('kind.md.verb'));assert.ok(d.getElementById('kindMenu').hidden);
      dom.window.close();continue;
    }
    // The suggestion is a line under the buttons, a button that switches to ZIP.
    const button=d.getElementById('useFolder');
    assert.equal(button.textContent,I18n.t('side.htmlBig'));assert.equal(button.title,I18n.t('side.htmlBigTip',11));assert.ok(button.closest('#hero'));
    button.click();await wait(()=>!d.getElementById('useFolder'));
    assert.equal(stored.htmlForm,'folder');assert.equal(d.getElementById('useFolder'),null);
    // The groups fold, all folded at first, as before the new look; a name opens or folds its group,
    // the others stay as they are; no row of groups at the top.
    const heads=[...d.querySelectorAll('#settings .xgh')],opened=()=>[...d.querySelectorAll('#settings section.open')].map(x=>x.dataset.group);
    assert.equal(heads[0].textContent,I18n.t('set.general'));assert.equal(heads.length,9);assert.equal(d.getElementById('toc'),null);assert.deepEqual(opened(),[]);
    heads[1].click();assert.deepEqual(opened(),['html']);heads[2].click();assert.deepEqual(opened(),['html','md']);assert.equal(heads[1].getAttribute('aria-expanded'),'true');
    heads[1].click();assert.deepEqual(opened(),['md']);assert.equal(heads[1].getAttribute('aria-expanded'),'false');
    // 主题色 at the top right: 跟随 ChatGPT takes the accent ChatGPT showed (the palette in it); 默认 is
    // black; 传统 is the sage of before.
    const pal=d.getElementById('pal'),acc=d.getElementById('accMenu'),pick=async v=>{pal.click();assert.ok(!acc.hidden);acc.querySelector(`[data-color="${v}"]`).click();await wait(()=>stored.themeColor===v);assert.ok(acc.hidden);assert.equal(acc.querySelector('[aria-checked=true]').dataset.color,v);};
    assert.ok(d.body.classList.contains('acc'));assert.equal(d.body.style.getPropertyValue('--ac'),'#53b559');assert.equal(d.body.style.getPropertyValue('--onac'),'#fff');assert.equal(pal.style.getPropertyValue('--palc'),'#53b559');
    assert.ok(acc.hidden);assert.deepEqual([...acc.querySelectorAll('.mi')].map(b=>b.dataset.color),['chatgpt','default','classic']);assert.equal(acc.querySelector('[aria-checked=true]').dataset.color,'chatgpt');
    await pick('default');assert.ok(!d.body.classList.contains('acc')&&!d.body.classList.contains('classic'));assert.equal(pal.style.getPropertyValue('--palc'),'var(--fg2)');assert.equal(d.body.style.getPropertyValue('--ac'),'');
    await pick('classic');assert.ok(d.body.classList.contains('classic')&&!d.body.classList.contains('acc'));assert.equal(pal.style.getPropertyValue('--palc'),'#7D8F80');
    await pick('chatgpt');assert.ok(d.body.classList.contains('acc')&&!d.body.classList.contains('classic'));
    // 白天/黑夜: the moon turns the panel dark and becomes the sun; the sun turns it light.
    const mode=d.getElementById('mode');assert.ok(!d.body.classList.contains('dark'));assert.equal(mode.dataset.tip,I18n.t('panel.toDark'));
    mode.click();await wait(()=>stored.panelTheme==='dark');
    assert.ok(d.body.classList.contains('dark'));assert.equal(mode.dataset.tip,I18n.t('panel.toLight'));
    mode.click();await wait(()=>stored.panelTheme==='light');assert.ok(!d.body.classList.contains('dark'));
    dom.window.close();
  }
});
test('the toolbar panel reads the chat\'s summary and exports through the page, closed sidebar or not',async()=>{
  const p=await residentPage({stored:{autoClose:true,fileName:'title'}});
  const summary=await p.ask({type:'panel:summary'});
  assert.deepEqual({...summary,status:undefined},{version:Settings.version,page:'chat',ok:true,title:'Sample',messages:2,cards:0,images:0,files:0,obsidianNote:false,selected:2,status:undefined});
  const r=await p.ask({type:'panel:export',kind:'md'});
  assert.equal(r.error,false,r.status);const sent=p.downloads.find(m=>m.type==='archive:download');assert.equal(sent.filename,'Sample.md');assert.equal(sent.saveAs,false);
  // With the sidebar open, 导出后自动关闭侧边栏 closes it after the export.
  await p.ask({type:'panel:open'});assert.ok(!p.host.hidden);
  const s=p.host.shadowRoot;s.getElementById('kind').value='md';s.getElementById('export').click();
  for(let i=0;i<100&&!p.host.hidden;i++)await new Promise(r=>setTimeout(r,5));
  assert.ok(p.host.hidden,'closed after the export');assert.equal(p.downloads.filter(m=>m.type==='archive:download').length,2);
  p.close();
  const home=await residentPage({url:'https://chatgpt.com/'});
  assert.deepEqual(JSON.parse(JSON.stringify(await home.ask({type:'panel:summary'}))),{version:Settings.version,page:'other'});home.close();
});
test('the ⓘ of 折叠块等特殊标签, 卡片用 HTML, HTML 网页的形式, the pictures and the native demos open their explanation; the others only show a tip',async()=>{
  const {w}=settingsPage(),store=w.ChatExportSettings.open();await store.ready;const opened=[];
  const box=w.document.getElementById('box');w.ChatExportUI.mountSettings(box,store,{help:topic=>opened.push(topic)});
  box.querySelector('[data-row="proseHtml"] .info').dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
  box.querySelector('[data-row="htmlForm"] .info').click();
  box.querySelector('[data-row="htmlMap"] .info').click();
  box.querySelector('[data-row="learningLink"] .info').click();
  box.querySelector('[data-row="learningShot"] .info').click();box.querySelector('[data-row="frameNoLimit"] .info').click();
  for(const k of ['htmlGallery','htmlMade','learningAsk','learningWait','obsidianFormat','dockShow','dockPos'])box.querySelector(`[data-row="${k}"] .info`).click();
  // 1.5.0: 默认导出格式, the properties and times of both groups, 保存到 Obsidian, 截图失败时 and 侧边栏快捷键 too.
  for(const k of ['exportKind','yaml','model','timestamps','obsYaml','obsModel','obsTimestamps','obsSave','obsFolder','learningMiss','shortcut'])box.querySelector(`[data-row="${k}"] .info`).click();
  // 1.5.14: Markdown 写法 and the three picture rows of Markdown and Obsidian.
  for(const k of ['profile','gallery','galleryOriginals','cardText'])box.querySelector(`[data-row="${k}"] .info`).click();
  assert.deepEqual(opened,['prose-html','html-form','html-map','learning-link','learning-shot','learning-shot','html-images','html-images','learning-ask','learning-ask','cards-html','page-buttons','page-buttons',
    'export-kind','file-head','file-head','file-head','file-head','file-head','file-head','obs-save','obs-save','learning-ask','shortcut','md-style','gallery','gallery-originals','card-text']);
  // A tip with an explanation page says so, once.
  const T=w.ChatExportI18n.t;assert.equal(box.querySelector('[data-row="htmlForm"] .info').dataset.tip,`${T('tip.htmlForm')}\n\n${T('tip.seeHelp')}`);
  assert.equal(box.querySelector('[data-row="learningLink"] .info').dataset.tip,T('tip.share'));assert.equal(box.querySelector('[data-row="htmlCodeScroll"] .info').dataset.tip,T('tip.codeScroll'));
  // The settings that had none now have a tip: 默认导出格式, 角色名称, 消息时间戳, 模型名称, 导出原始 JSON. 网页来源汇总 is gone (not yet in the export).
  for(const [k,tip] of [['roles','roles'],['raw','raw']])assert.equal(box.querySelector(`[data-row="${k}"] .info`)?.dataset.tip,T(`tip.${tip}`),k);
  for(const [k,tip] of [['exportKind','kind'],['timestamps','stamps'],['model','model']])assert.equal(box.querySelector(`[data-row="${k}"] .info`)?.dataset.tip,`${T(`tip.${tip}`)}\n\n${T('tip.seeHelp')}`,k);
  assert.equal(box.querySelector('[data-row="sources"]'),null);assert.equal(box.querySelector('[data-row="htmlCards"]'),null,'图文卡片用 HTML is gone (1.5.14)');
  for(const [k,tip] of [['obsSave','obsSave'],['obsYaml','obsYaml'],['obsModel','model'],['obsTimestamps','stamps']])assert.equal(box.querySelector(`[data-row="${k}"] .info`)?.dataset.tip,`${T(`tip.${tip}`)}\n\n${T('tip.seeHelp')}`,k);
  assert.equal(box.querySelector('[data-row="proseHtml"] .info').getAttribute('role'),'button');assert.equal(box.querySelector('[data-row="htmlCodeScroll"] .info').getAttribute('role'),'img');
  // The page has a section for each, and the background opens only those.
  const help=fs.readFileSync('extension/help.html','utf8'),background=fs.readFileSync('extension/background.js','utf8');
  for(const topic of opened){assert.match(help,new RegExp(`<(?:section|div)(?: class="[^"]*")? id="${topic}">`));assert.ok(background.includes(`'${topic}'`),topic);}
  for(const s of ['settings.js','ui-kit.js','help.js'])assert.match(help,new RegExp(`<script src="${s}"></script>`));
});
// 1.3.21: the page says how the pictures of native demos are taken, with two drawings that can be paused.
test('the explanation page draws the two ways pictures are taken, and the drawings can be paused',async()=>{
  const html=fs.readFileSync('extension/help.html','utf8'),part=new JSDOM(html).window.document.getElementById('learning-shot');
  assert.equal(part.querySelectorAll('svg.stage').length,2);assert.ok(part.closest('section#learning-link'));
  // Every moving part names keyframes that are there, and reduced motion stops them all.
  const moves=[...html.matchAll(/animation:(shot-[\w-]+) /g)].map(m=>m[1]),frames=new Set([...html.matchAll(/@keyframes (shot-[\w-]+)\{/g)].map(m=>m[1]));
  assert.ok(moves.length>15);for(const m of moves){assert.ok(frames.has(m),m);assert.ok(part.querySelector('.'+m),m);}assert.equal(frames.size,moves.length);
  assert.match(html,/prefers-reduced-motion:reduce\)\{\.stage \*\{animation:none!important\}/);
  const w=new JSDOM(html.replace(/<script[^>]*><\/script>/g,''),{runScripts:'outside-only',url:'https://x.test/help.html'}).window;
  w.matchMedia=()=>({matches:false,addEventListener(){}});
  for(const f of ['locales/en.js','locales/zh_CN.js','i18n.js','settings.js','ui-kit.js','help.js'])w.eval(fs.readFileSync('extension/'+f,'utf8'));
  await new Promise(r=>setTimeout(r,20));
  const d=w.document,b=d.getElementById('shotpause'),box=d.getElementById('learning-shot');
  assert.equal(b.textContent,'暂停动画');b.click();assert.ok(box.classList.contains('still'));assert.equal(b.textContent,'继续动画');
  b.click();assert.ok(!box.classList.contains('still'));assert.equal(b.textContent,'暂停动画');
});
// 1.3.23: 导出原生演示时 is four loops with words under each; the cards in them say what the real ones say.
test('the explanation page shows what each answer to the card does, in four loops with words under each',async()=>{
  const html=fs.readFileSync('extension/help.html','utf8'),w=new JSDOM(html.replace(/<script[^>]*><\/script>/g,''),{runScripts:'outside-only',url:'https://x.test/help.html'}).window;
  w.matchMedia=()=>({matches:false,addEventListener(){}});
  for(const f of ['locales/en.js','locales/zh_CN.js','i18n.js','settings.js','ui-kit.js','help.js'])w.eval(fs.readFileSync('extension/'+f,'utf8'));
  await new Promise(r=>setTimeout(r,20));
  const part=w.document.getElementById('learning-ask'),t=w.ChatExportI18n.t,cells=[...part.querySelectorAll('.opt')];
  assert.equal(cells.length,4);for(const c of cells){assert.equal(c.querySelectorAll('.am-box[aria-hidden=true]').length,1);assert.equal(c.querySelectorAll('.am-say p').length,2);assert.ok([...c.querySelectorAll('.am-say p')].every(p=>p.textContent.length>5));}
  const said=[...part.querySelectorAll('[data-fill]')].map(n=>n.textContent);
  for(const x of [t('side.share.title',3),t('status.learningShare',2,3),t('status.learningShareDone',3),t('side.skip.title',1,3)])assert.ok(said.includes(x),x);
  const moves=[...html.matchAll(/animation:(ask-[\w-]+) /g)].map(m=>m[1]),frames=new Set([...html.matchAll(/@keyframes (ask-[\w-]+)\{/g)].map(m=>m[1]));
  assert.ok(moves.length>15);assert.equal(frames.size,moves.length);for(const m of moves){assert.ok(frames.has(m),m);assert.ok(part.querySelector('.'+m),m);}
  assert.match(html,/prefers-reduced-motion:reduce\)\{\.am-box \*\{animation:none!important\}/);
  const b=w.document.getElementById('askpause');b.click();assert.ok(part.classList.contains('still'));assert.ok(!w.document.getElementById('learning-shot').classList.contains('still'));assert.equal(b.textContent,t('help.shot.play'));
});
test('侧边栏快捷键 shows the key Chrome bound, says when there is none, and when it sits on the toolbar-panel row',async()=>{
  const {w}=settingsPage(),store=w.ChatExportSettings.open();await store.ready;const t=w.ChatExportI18n.t;
  let commands=[{name:'_execute_action',shortcut:''},{name:'toggle-sidebar',shortcut:'Ctrl+Shift+Y'}];
  let asked=0,open=false;const box=w.document.getElementById('box'),panel=w.ChatExportUI.mountSettings(box,store,{commands:async()=>{asked++;return commands;},visible:()=>open});
  // Asked only once the settings show (the sidebar's are drawn while it is closed), and again each time.
  const shown=async()=>{open=true;panel.shown();await new Promise(r=>setTimeout(r,0));return box.querySelector('[data-row="shortcut"] .lab b').title;};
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
  assert.equal(d.querySelector('#dExport .on').textContent,'Obsidian');assert.ok(d.getElementById('dOpen').hidden);
  d.getElementById('dSelect').click();assert.ok(!p.host.hidden,'选择 opens the sidebar');
  const s=p.host.shadowRoot;for(let i=0;i<100&&!s.querySelectorAll('#list input').length;i++)await new Promise(r=>setTimeout(r,5));
  assert.equal(s.querySelectorAll('#list input').length,2,s.getElementById('status').textContent);assert.deepEqual(errors,[]);
  p.close();
});
// 1.3.10: 免滚动截图不限次数 asks under its row before it goes on; nothing is saved until 确定.
test('免滚动截图不限次数 asks before it goes on: 保持限制 leaves it off, 确定 turns it on, off needs no question; ⓘ says the risk',async()=>{
  const {w,s}=settingsPage(),store=w.ChatExportSettings.open();await store.ready;
  const box=w.document.getElementById('box');w.ChatExportUI.mountSettings(box,store,{});
  const sw=box.querySelector('#frameNoLimit'),row=sw.closest('.xrow'),conf=box.querySelector('.xconf[data-confirm="frameNoLimit"]'),tick=()=>new Promise(r=>setTimeout(r));
  assert.equal(row.querySelector('.lab b').title,'还剩 8/8 次');assert.match(row.querySelector('.info').dataset.tip,/请注意控制使用频率/);
  assert.equal(conf.hidden,true);
  sw.click();await tick();
  assert.equal(sw.checked,false,'not on yet');assert.equal(conf.hidden,false);assert.equal(s.data.frameNoLimit,undefined,'nothing saved');
  assert.match(conf.textContent,/打开后请留意使用频率。确定要打开吗/);assert.ok(conf.querySelector('.ic'),'the info icon');
  conf.querySelector('[data-answer="no"]').click();await tick();
  assert.equal(conf.hidden,true);assert.equal(sw.checked,false);assert.equal(s.data.frameNoLimit,undefined);
  sw.click();await tick();conf.querySelector('[data-answer="yes"]').click();await tick();
  assert.equal(s.data.frameNoLimit,true);assert.equal(sw.checked,true);assert.equal(conf.hidden,true);assert.equal(row.querySelector('.lab b').title,'不限次数');
  sw.click();await tick();
  assert.equal(s.data.frameNoLimit,false);assert.equal(conf.hidden,true,'no question to turn it off');
  // 恢复默认设置 puts the limit back.
  await store.set({frameNoLimit:true});await store.reset();assert.equal(store.values.frameNoLimit,false);
});
// 1.3.11: a value left in the page never turns it on; only the answer to the question does.
test('免滚动截图不限次数 is not taken from the page: off at the first load, and off again after 恢复默认设置 and a reload',async()=>{
  const {w,s}=settingsPage(),mem={'chatExport.frameNoLimit':'true','chatExport.timestamps':'true'};
  const page={getItem:k=>mem[k]??null,setItem:(k,v)=>{mem[k]=v;},removeItem:k=>{delete mem[k];}};
  const a=w.ChatExportSettings.create({area:s.area,page});await a.ready;
  assert.equal(a.values.frameNoLimit,false);assert.equal(s.data.frameNoLimit,undefined);assert.equal(a.values.timestamps,true,'the other settings still move over');
  await a.reset();const b=w.ChatExportSettings.create({area:s.area,page});await b.ready;assert.equal(b.values.frameNoLimit,false);
});
// 1.3.13: the row says, on hover of its name, how many uses are left and when they come back.
test('免滚动截图不限次数 shows the uses left: 8/8 with nothing counted, then fewer with the minutes until they come back, and follows other tabs',async()=>{
  const now=Date.now(),{w,s}=settingsPage(fakeStorage({chatExportFrameShots:[now-4*60000-5000,now-60000]})),store=w.ChatExportSettings.open();await store.ready;
  const box=w.document.getElementById('box'),panel=w.ChatExportUI.mountSettings(box,store,{}),tick=()=>new Promise(r=>setTimeout(r,5));
  const row=box.querySelector('#frameNoLimit').closest('.xrow'),val=()=>row.querySelector('.lab b').title;
  await tick();
  assert.equal(val(),'还剩 6/8 次 · 6 分钟后恢复');
  // Another tab uses one: the row follows.
  await s.area.set({chatExportFrameShots:[now-4*60000-5000,now-60000,now]});await tick();
  assert.equal(val(),'还剩 5/8 次 · 6 分钟后恢复');
  // Ten minutes after the first use all are back, whatever came after it.
  await s.area.set({chatExportFrameShots:[now-10*60000-1,now-60000,now-30000,now-20000,now-10000]});await tick();
  assert.equal(val(),'还剩 8/8 次');
  await s.area.set({chatExportFrameShots:[now-8,now-7,now-6,now-5,now-4,now-3,now-2,now-1]});await tick();
  assert.equal(val(),'还剩 0/8 次 · 10 分钟后恢复');
  panel.destroy();
});
test('the ten minutes start at the first use and end for all uses together; nothing is counted while it is not used',()=>{
  const {frame}=require('../extension/settings.js'),now=1e12,min=60000;
  assert.deepEqual(frame.uses(undefined,now),{times:[],left:8,resetAt:0});
  assert.deepEqual(frame.uses([now-9*min,now-min],now),{times:[now-9*min,now-min],left:6,resetAt:now+min});
  assert.deepEqual(frame.uses([now-10*min,now-min,now-2],now),{times:[],left:8,resetAt:0},'all back with the first');
  assert.equal(frame.uses([now-1,now-2,now-3,now-4,now-5,now-6,now-7,now-8,now-9],now).left,0);
  assert.deepEqual(frame.uses([now+5000,'x',null],now),{times:[],left:8,resetAt:0},'times from the future and anything else are dropped');
});
// 1.3.14: the row is looked at again only while uses are counted, once more when they are back, then no more.
test('the uses are drawn again every 15 seconds only while some are counted: not with old times left in storage, and once more when they come back',async()=>{
  const real=Date.now(),{w,s}=settingsPage(fakeStorage({chatExportFrameShots:[real-20*60000]}));
  const ticks=[];w.setInterval=(fn,ms)=>{if(ms===15000)ticks.push(fn);return 0;};w.clearInterval=()=>{};
  const store=w.ChatExportSettings.open();await store.ready;
  const box=w.document.getElementById('box'),panel=w.ChatExportUI.mountSettings(box,store,{}),tick=()=>new Promise(r=>setTimeout(r,5));
  await tick();assert.equal(ticks.length,1);
  const val=box.querySelector('#frameNoLimit').closest('.xrow').querySelector('.lab b'),drawn=()=>{val.title='x';ticks[0]();return val.title!=='x';};
  assert.equal(val.title,'还剩 8/8 次');assert.equal(drawn(),false,'old times left in storage: nothing is drawn again');assert.equal(drawn(),false);
  await s.area.set({chatExportFrameShots:[real-60000]});await tick();
  assert.equal(drawn(),true);assert.equal(val.title,'还剩 7/8 次 · 9 分钟后恢复');assert.equal(drawn(),true);
  // The ten minutes are over: drawn once more, as 8/8, then left alone.
  w.Date.now=()=>real+11*60000;
  assert.equal(drawn(),true);assert.equal(val.title,'还剩 8/8 次');assert.equal(drawn(),false);assert.equal(drawn(),false);
  panel.destroy();
  // 1.3.30: opened in the last seconds, the wait is over before the first look, which still draws it.
  w.Date.now=()=>real;await s.area.set({chatExportFrameShots:Array(8).fill(real-10*60000+1000)});ticks.length=0;
  box.innerHTML='';const late=w.ChatExportUI.mountSettings(box,store,{},{open:['anim']});await tick();
  const said=()=>box.querySelector('#frameNoLimit').closest('.xrow').querySelector('.lab b').title;assert.equal(said(),'还剩 0/8 次 · 1 分钟后恢复');
  w.Date.now=()=>real+16000;ticks[0]();assert.equal(said(),'还剩 8/8 次');late.destroy();
});

// 1.3.27: found on real ChatGPT with 1.3.26 installed.
test('a message card in the sidebar shows pictures and links by their words, not their addresses',async()=>{
  const said=(id,parent,children,role,text)=>[id,{parent,children,message:{id,create_time:1790000000,author:{role},metadata:{model_slug:'gpt-6'},content:{parts:[text]}}}];
  const p=await residentPage({conversation:{title:'Sample',create_time:1790000000,current_node:'b',mapping:Object.fromEntries([
    said('a',null,['b'],'user','why does arr[0](x) fail?'),
    said('b','a',[],'assistant','See [the file](https://x.test/a_(1).csv "t") and ![a chart](asset:file_0001) and [![badge](https://x.test/b.svg)](https://x.test/c).')])}});
  p.dock.shadowRoot.getElementById('dSelect').click();
  const s=p.host.shadowRoot;for(let i=0;i<100&&!s.querySelectorAll('#list input').length;i++)await new Promise(r=>setTimeout(r,5));
  const [q,a]=[...s.querySelectorAll('#list .mtx')].map(n=>n.textContent);
  assert.equal(q,'why does arr[0](x) fail?');assert.equal(a,'See the file and a chart and badge.');p.close();
});

// 1.3.29
test('stopped by the reader (停止 or Esc) says so in the language picked, not in the browser\'s own words, and is not an error',async()=>{
  for(const how of ['button','escape']){
    const p=await residentPage(),s=p.host.shadowRoot,status=s.querySelector('#status');
    // A server that does not answer until the reading is stopped.
    p.w.fetch=(path,{signal}={})=>new Promise((_,no)=>{if(signal?.aborted)return no(signal.reason);signal?.addEventListener('abort',()=>no(signal.reason));});
    p.dock.shadowRoot.getElementById('dSelect').click();await new Promise(r=>setTimeout(r,20));
    assert.match(status.textContent,/正在读取/);
    if(how==='button')s.getElementById('stop').click();else p.w.document.dispatchEvent(new p.w.KeyboardEvent('keydown',{key:'Escape'}));
    for(let i=0;i<50&&status.textContent!=='已停止。';i++)await new Promise(r=>setTimeout(r,10));
    assert.equal(status.textContent,'已停止。');assert.ok(!s.getElementById('stx').classList.contains('err'));p.close();}
});

// 1.3.30
// The links have their own signal, which takes the stop's reason with it.
test('stopped while the shared links are made (the request already sent) says so in the language picked too, and writes no file',async()=>{
  const ref={type:'client_defined_widget',category:'learning_block',data:{matched_type:'OHMS_LAW',widget_type:'learning_viz',content:'',locale:'zh-CN'},matched_text:'Explains voltage.',start_idx:0,end_idx:17};
  const say=(id,parent,children,role,text,refs=[])=>[id,{parent,children,message:{id,author:{role},recipient:'all',content:{content_type:'text',parts:[text]},metadata:{content_references:refs}}}];
  const chat={conversation_id:'chat',title:'Sample',create_time:1790000000,current_node:'b',mapping:Object.fromEntries([say('a',null,['b'],'user','Question'),say('b','a',[],'assistant',`One\n\n${ref.matched_text}`,[ref])])};
  const p=await residentPage({stored:{learningFlow:'2',learningAsk:false,learningLink:'share',learningShot:'off',exportKind:'md'},conversation:chat,scripts:['dil-render.js']}),s=p.host.shadowRoot,status=s.querySelector('#status');
  let posted=0;const plain=p.w.fetch;
  p.w.fetch=(path,{signal}={})=>path==='/backend-api/share/post'?(posted++,new Promise((_,no)=>signal.addEventListener('abort',()=>no(signal.reason)))):plain(path);
  p.dock.shadowRoot.getElementById('dExport').click();
  for(let i=0;i<200&&!posted;i++)await new Promise(r=>setTimeout(r,10));assert.equal(posted,1);
  s.getElementById('stop').click();
  for(let i=0;i<50&&status.textContent!=='已停止。';i++)await new Promise(r=>setTimeout(r,10));
  assert.equal(status.textContent,'已停止。');assert.ok(!s.getElementById('stx').classList.contains('err'));
  assert.ok(!p.downloads.some(m=>m.type==='archive:download'));p.close();
});
