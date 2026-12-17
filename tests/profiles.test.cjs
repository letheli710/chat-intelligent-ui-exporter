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
test('Markdown escapes prose HTML by default; 保留效果 keeps it, and is remembered',async()=>{
  let p=await panel(),{s,w}=p;
  assert.ok(!s.getElementById('profile'),'导出用途 is gone (1.3.120)');
  assert.equal(s.getElementById('htmlCards').checked,false);assert.equal(s.getElementById('proseHtml').value,'escape');
  let md=await p.preview();
  assert.match(md,/&lt;details>&lt;summary>More&lt;\/summary>/);assert.match(md,/&lt;svg width="10"/);assert.doesNotMatch(md,/^<svg/m);
  assert.ok(md.includes('```html\n<div>code</div>\n```'),'code blocks are untouched');
  p.pick('proseHtml','keep');assert.equal(w.localStorage.getItem('chatExportProseHtml'),'keep');
  assert.match(await p.preview(),/^<details><summary>More<\/summary>$/m);
  p.close();
  // An older page that saved only the Obsidian profile keeps its Markdown as it was: the effect kept.
  p=await panel({chatExportProfile:'obsidian'});assert.equal(p.s.getElementById('proseHtml').value,'keep');p.close();
});
test('Obsidian has its own options: the effect kept and properties by default, whatever Markdown says',async()=>{
  const {runExport}=require('../scripts/edge-harness.cjs');
  const raw={conversation_id:'h06',title:'H06',current_node:'m',mapping:{m:{parent:null,children:[],message:{id:'m',author:{role:'assistant'},content:{content_type:'text',parts:[prose]}}}}};
  const [zip,obs,plain]=await Promise.all([runExport(raw),runExport(raw,{mode:'obsidian'}),
    runExport(raw,{mode:'obsidian',storage:{'chatExport.obsProseHtml':'"escape"','chatExport.obsYaml':'false','chatExport.yaml':'true'}})]);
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
test('raw HTML in the prose of a message with cards is escaped in every profile (it goes through the DIL tree)',()=>{
  const render=require('../extension/dil-render.js'),vm=require('node:vm');
  const dil={code:'DIL.render(__dil.jsx(()=>__dil.jsx(__dil.Fragment,null,__dil.jsx("text",null,"see <svg width=\\"1\\"></svg> and <details>"),__dil.jsx("card",null,__dil.jsx("text",null,"card")))))',constants:{},requiredComponents:[]};
  const prose=render.segments(render.evaluate(dil,(code,scope)=>vm.runInNewContext(code,{...scope},{timeout:1000}))).find(s=>s.kind!=='card');
  assert.equal(render.toMarkdown(prose.tree),'see \\<svg width="1">\\</svg> and \\<details>');
});
