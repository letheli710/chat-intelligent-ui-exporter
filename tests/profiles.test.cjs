const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('fs');const {JSDOM}=require('../scripts/i18n-env.cjs');
const api=require('../extension/fast-text.js');
// Prose as in H06: raw <details> and <svg> written in the answer.
const prose=['Here is the picture:','','<details><summary>More</summary>','','<svg width="10" height="10"><circle r="4"/></svg>','','</details>','<!-- note -->','',
  'Code `<br>` and math $a<b$ stay; so do a < b and <https://example.com>.','','```html','<div>code</div>','```'].join('\n');
test('prose HTML is escaped only when asked, outside code, inline code and math',()=>{
  assert.equal(api.normalizeText(prose).md,prose,'kept as-is by default');
  const md=api.normalizeText(prose,{escapeHtml:true}).md;
  for(const tag of ['&lt;details>&lt;summary>More&lt;/summary>','&lt;svg width="10" height="10">&lt;circle r="4"/>&lt;/svg>','&lt;/details>','&lt;!-- note -->'])assert.ok(md.includes(tag),tag);
  for(const kept of ['`<br>`','$a<b$','a < b','<https://example.com>','```html\n<div>code</div>\n```'])assert.ok(md.includes(kept),kept);
  // Repaired table cells still get the exporter's own <code>.
  assert.match(api.normalizeText('| a |\n| --- |\n| `x|y` <b>z</b> |',{escapeHtml:true}).md,/<code>x&#124;y<\/code> &lt;b>z&lt;\/b>/);
  const {messages:[m]}=api.records([{id:'a',author:{role:'assistant'},content:{parts:[prose]}}]);
  assert.equal(m.md,prose);assert.match(m.mdEscaped,/&lt;svg/);
});
const ready=async s=>{for(let i=0;i<100&&s.getElementById('preview').disabled;i++)await new Promise(r=>setTimeout(r,5));};
async function panel(storage={}){
  const dom=new JSDOM('<div></div>',{url:'https://chatgpt.com/c/h06',runScripts:'outside-only'}),w=dom.window;
  for(const [k,v] of Object.entries(storage))w.localStorage.setItem(k,v);
  const chat={title:'H06',current_node:'m',mapping:{m:{parent:null,children:[],message:{id:'m',author:{role:'assistant'},content:{parts:[prose]}}}}};
  w.fetch=async path=>({ok:true,json:async()=>path==='/api/auth/session'?{accessToken:'t'}:chat});
  w.eval(fs.readFileSync('extension/fast-text.js','utf8'));w.eval(fs.readFileSync('extension/settings.js','utf8'));w.eval(fs.readFileSync('extension/ui-kit.js','utf8'));w.eval(fs.readFileSync('extension/fast-content.js','utf8'));
  const s=w.document.querySelector('[data-archive-owned]').shadowRoot;await ready(s);
  const preview=async()=>{s.getElementById('preview').click();await ready(s);return s.getElementById('output').value;};
  const pick=(id,value)=>{s.getElementById(id).value=value;s.getElementById(id).dispatchEvent(new w.Event('change'));};
  return {w,s,preview,pick,close:()=>dom.window.close()};
}
test('Markdown 写法: GitHub 风格 by default, or 基础; prose HTML escaped by default, 保留效果 keeps it and is remembered, whatever the style',async()=>{
  let p=await panel(),{s,w}=p;
  assert.equal(s.getElementById('profile').value,'generic');
  assert.deepEqual([...s.getElementById('profile').querySelectorAll('button')].map(o=>o.textContent),['基础','GitHub 风格']);
  assert.equal(s.getElementById('htmlCards'),null,'图文卡片用 HTML is gone (1.5.14)');assert.equal(s.getElementById('proseHtml').value,'escape');
  let md=await p.preview();
  assert.match(md,/&lt;details>&lt;summary>More&lt;\/summary>/);assert.match(md,/&lt;svg width="10"/);assert.doesNotMatch(md,/^<svg/m);
  assert.ok(md.includes('```html\n<div>code</div>\n```'),'code blocks are untouched');
  p.pick('proseHtml','keep');assert.equal(w.localStorage.getItem('chatExportProseHtml'),'keep');
  assert.match(await p.preview(),/^<details><summary>More<\/summary>$/m);
  // Another style leaves 折叠块等特殊标签 as it was.
  p.pick('profile','basic');assert.equal(w.localStorage.getItem('chatExportProfile'),'basic');assert.equal(s.getElementById('proseHtml').value,'keep');
  assert.match(await p.preview(),/^<details><summary>More<\/summary>$/m);
  p.close();
  // An older page that saved only the Obsidian profile keeps its Markdown as it was: the effect kept.
  p=await panel({chatExportProfile:'obsidian'});assert.equal(p.s.getElementById('proseHtml').value,'keep');p.close();
});
test('Obsidian has its own options: the effect kept and properties by default, whatever Markdown says; no HTML with 卡片用 HTML off',async()=>{
  const {runExport}=require('../scripts/edge-harness.cjs');
  const raw={conversation_id:'h06',title:'H06',current_node:'m',mapping:{m:{parent:null,children:[],message:{id:'m',author:{role:'assistant'},content:{content_type:'text',parts:[prose]}}}}};
  const [zip,obs,plain]=await Promise.all([runExport(raw),runExport(raw,{mode:'obsidian'}),
    runExport(raw,{mode:'obsidian',storage:{'chatExport.obsidianFormat':'false','chatExport.obsYaml':'false','chatExport.yaml':'true'}})]);
  assert.match(zip.md,/&lt;details>/);assert.match(zip.md,/^---\ntitle:/);
  assert.match(obs.md,/^<details><summary>More<\/summary>$/m,'kept in Obsidian');assert.match(obs.md,/^---\ntitle:/);
  assert.match(plain.md,/&lt;details>/);assert.doesNotMatch(plain.md,/^---/,'no properties when Obsidian has them off, though Markdown has them on');
  // 保存到 → 直接下载: a ZIP, not written into the notes folder.
  assert.match(obs.filename,/\.zip$/);
});
// 1.4.2: a question shows as typed whatever the setting, as on ChatGPT and in the HTML page; only answers keep the effect.
test('保留效果 keeps the tags of answers, not of the questions',async()=>{
  const {runExport}=require('../scripts/edge-harness.cjs');const say=(id,role,text,parent,child)=>({parent,children:child?[child]:[],message:{id,author:{role},content:{content_type:'text',parts:[text]}}});
  const raw={conversation_id:'q',title:'Q',current_node:'a',mapping:{u:say('u','user','<details><summary>Asked</summary>typed</details>',null,'a'),a:say('a','assistant',prose,'u',null)}};
  for(const r of [await runExport(raw,{mode:'obsidian'}),await runExport(raw,{storage:{chatExportProseHtml:'keep'}})]){
    assert.match(r.md,/&lt;details>&lt;summary>Asked/);assert.match(r.md,/^<details><summary>More<\/summary>$/m);}
});
test('which Markdown: the files are generic (基础 or GitHub 风格), 保存到 Obsidian is Obsidian (HTML by 卡片用 HTML); HTML and PDF neither',()=>{
  const S=require('../extension/settings.js'),d=(v,mode)=>S.dialect({...S.defaults,...v},mode),e=(v,mode)=>S.escapesHtml({...S.defaults,...v},mode);
  assert.equal(S.defaults.obsidianFormat,true);assert.deepEqual(S.choices.profile,['basic','generic']);
  for(const mode of ['md','zip','preview'])for(const profile of ['basic','generic'])assert.equal(d({profile},mode),'generic');
  assert.equal(d({},'obsidian'),'obsidian');assert.equal(d({obsidianFormat:false},'obsidian'),'obsidian');
  assert.equal(d({exportKind:'obsidian'},'preview'),'obsidian','the preview shows what the kind picked writes');
  for(const mode of ['html','pdf'])assert.equal(d({},mode),'other');
  const c=(v,mode)=>S.cardsHtml({...S.defaults,...v},mode);
  assert.equal(c({},'obsidian'),true);assert.equal(c({obsidianFormat:false},'obsidian'),false,'no HTML: cards are pictures');
  assert.equal(c({proseHtml:'keep'},'zip'),false,'Markdown files have cards as pictures');for(const mode of ['html','pdf'])assert.equal(c({},mode),false);
  const l=(v,mode)=>S.layout({...S.defaults,...v},mode);
  assert.equal(l({},'zip'),'box');assert.equal(l({profile:'basic'},'zip'),'open');assert.equal(l({profile:'basic'},'obsidian'),'fold');
  assert.equal(e({},'zip'),true);assert.equal(e({proseHtml:'keep'},'zip'),false);assert.equal(e({proseHtml:'keep'},'pdf'),true);
  assert.equal(e({proseHtml:'escape'},'obsidian'),false);assert.equal(e({obsidianFormat:false},'obsidian'),true);
  assert.equal(e({exportKind:'obsidian',proseHtml:'escape'},'preview'),false);
});
// 1.5.14: 卡片用 HTML took the place of 图文卡片用 HTML and Obsidian's 折叠块等特殊标签, once.
test('the Obsidian options of 1.5 move to 卡片用 HTML: 转成文字 stays without HTML, anything else has it',async()=>{
  const S=require('../extension/settings.js');
  const moved=async stored=>{const data={obsFlow:'1',...stored},area={get:async()=>({...data}),set:async v=>Object.assign(data,v),remove:async k=>{for(const x of [].concat(k))delete data[x];}};
    const s=S.create({area});await s.ready;return {v:s.values,data};};
  for(const [stored,want] of [[{},true],[{obsProseHtml:'keep'},true],[{obsProseHtml:'escape'},false],[{obsProseHtml:'escape',htmlCards:true},true],[{obsProseHtml:'escape',obsidianFormat:true},true]]){
    const {v,data}=await moved(stored);assert.equal(v.obsidianFormat,want,JSON.stringify(stored));assert.ok(!('obsProseHtml' in data)&&!('htmlCards' in data)&&data.mdFlow==='1');}
});

// 导出用途 Obsidian saved by an older page and never changed in 1.5: its 保留效果 is written down, so it stays
// after another Markdown 写法 is picked; one 1.5 saved by hand is left as it is.
test('an Obsidian profile from before 1.5 keeps 保留效果 once another style is picked',async()=>{
  const S=require('../extension/settings.js');
  for(const [stored,want] of [[{profile:'obsidian'},'keep'],[{profile:'obsidian',proseHtml:'escape'},'escape'],[{profile:'generic'},'escape']]){
    const data={learningFlow:'2',obsFlow:'1',...stored},area={get:async()=>({...data}),set:async v=>Object.assign(data,v),remove:async k=>{for(const x of [].concat(k))delete data[x];}};
    let s=S.create({area});await s.ready;assert.equal(s.values.proseHtml,want,JSON.stringify(stored));
    await s.set({profile:'basic'});s=S.create({area});await s.ready;assert.equal(s.values.proseHtml,want,JSON.stringify(stored));}
});
test('the properties name the Markdown of the file; there is no such line without the properties',async()=>{
  const line=async storage=>{const p=await panel(storage),md=await p.preview();p.close();return /^format: .*$/m.exec(md)?.[0]||null;};
  const J=JSON.stringify,obs={'chatExport.exportKind':J('obsidian')};
  assert.equal(await line({}),'format: Markdown');assert.equal(await line({chatExportProfile:'basic'}),'format: Markdown');
  assert.equal(await line(obs),'format: Obsidian Markdown');assert.equal(await line({...obs,'chatExport.obsidianFormat':J(false)}),'format: Obsidian Markdown');
  assert.equal(await line({...obs,'chatExport.yaml':J(false)}),null);
  assert.equal(await line({'chatExport.language':J('en')}),'format: Markdown','the same words in every language');
});
test('raw HTML in the prose of a message with cards is escaped in every profile (it goes through the DIL tree)',()=>{
  const render=require('../extension/dil-render.js'),vm=require('node:vm');
  const dil={code:'DIL.render(__dil.jsx(()=>__dil.jsx(__dil.Fragment,null,__dil.jsx("text",null,"see <svg width=\\"1\\"></svg> and <details>"),__dil.jsx("card",null,__dil.jsx("text",null,"card")))))',constants:{},requiredComponents:[]};
  const prose=render.segments(render.evaluate(dil,(code,scope)=>vm.runInNewContext(code,{...scope},{timeout:1000}))).find(s=>s.kind!=='card');
  assert.equal(render.toMarkdown(prose.tree),'see \\<svg width="1">\\</svg> and \\<details>');
});
