const {test}=require('./private-fixtures.cjs');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');const {JSDOM}=require('../scripts/i18n-env.cjs');
const render=require('../extension/dil-render');
// Real Intelligent UI messages from a public, non-private test conversation (ui/msg-*.json exports).
const dir='tests/fixtures/mainlab',files=()=>fs.readdirSync(dir).sort();
const load=id=>JSON.parse(fs.readFileSync(`${dir}/${files().find(f=>f.includes(id))}`,'utf8'));
const exec=(code,scope)=>vm.runInNewContext(code,{...scope},{timeout:1000});
const segs=id=>{const j=load(id);return render.segments(render.evaluate({...j.dil,contentReferences:j.contentReferences},exec));};
const cards=id=>segs(id).filter(s=>s.kind==='card');
const mdOf=id=>segs(id).map(s=>render.toMarkdown(s.tree)).join('\n\n');
const parser=new (new JSDOM('').window.DOMParser)();
const xml=html=>parser.parseFromString(`<div xmlns="http://www.w3.org/1999/xhtml">${html}</div>`,'application/xml');

test('only real UI becomes an image; Markdown tables, lists, quotes and math stay text',()=>{
  const all=files().flatMap(f=>cards(f.slice(4,12)).map(c=>c.tree.type));
  assert.deepEqual(all.sort(),['box','box','box','box','box','box','box','box','grid']);
  assert.equal(cards('19a9ff6e').length,0);assert.equal(cards('c807990b').length,0);
});
test('Markdown side: GFM tables with alignment, $$ block math, nested numbered lists, headings by size',()=>{
  const md=mdOf('59cd99a4');
  assert.match(md,/\| 日期 \| 日照 \(h\) \| 发电 \(kWh\) \| 净余量 \(kWh\) \|\n\| --- \| ---: \| ---: \| ---: \|\n\| 第1天 \| 5 \| 1\.60 \| \+1\.12 \|/);
  assert.match(md,/\| \*\*合计\*\* \| \*\*26\*\* \| \*\*8\.32\*\* \| \*\*\+4\.96\*\* \|/);
  assert.match(md,/^\$\$\nE_\{\\mathrm\{net\}\}=E_\{\\mathrm\{solar\}\}-0\.48\n\$\$$/m);
  assert.match(md,/平均值为 \$26\/7\\approx3\.71\$ 小时/);
  assert.match(md,/^# 校园太阳能学习角｜R05 七天运行数据分析$/m);assert.match(md,/^## 一、七天运行记录$/m);assert.match(md,/^### 1\. 日照与发电波动$/m);
  const r01=mdOf('19a9ff6e');assert.match(r01,/^1\. \*\*能源自主性\*\*/m);assert.match(r01,/^   - /m);
});
test('Markdown side: UI text inside cards uses emphasis, controls and charts become readable text',()=>{
  const [chartCard,metrics]=cards('59cd99a4').map(c=>render.toMarkdown(c.tree));
  assert.match(chartCard,/选项：\*\*柱状图\*\* \/ 折线图/);assert.match(chartCard,/下拉选择：第7天/);
  assert.match(chartCard,/\| day \| 发电量 \| 负载能耗 \| 净余量 \|\n\| --- \| ---: \| ---: \| ---: \|\n\| 第1天 \| 1\.6 kWh \| 0\.48 kWh \| 1\.12 kWh \|/);
  assert.doesNotMatch(chartCard+metrics,/^#/m);assert.match(metrics,/累计发电\n\n\*\*8\.32\*\*\n\nkWh/);
  const sim=render.toMarkdown(cards('4bf3b0ef')[0].tree),quiz=render.toMarkdown(cards('4bf3b0ef')[1].tree);
  assert.match(sim,/滑块：400（100–1000）/);assert.match(quiz,/- \( \) 额定功率\n- \( \) 每日发电量/);
  assert.match(render.toMarkdown(cards('9a3073ce')[0].tree),/〔图示：方案B · 太阳能供电系统 · 太阳能板 · 400 W/);
});
test('card HTML is well-formed and draws each component kind',()=>{
  const html=Object.fromEntries(files().map(f=>[f.slice(4,12),cards(f.slice(4,12)).map(c=>render.toHtml(c.tree))]));
  for(const [id,list] of Object.entries(html))for(const h of list)assert.equal(xml(h).getElementsByTagName('parsererror').length,0,id);
  const [version]=html.a20b4d1b;
  assert.match(version,/<span class="seg-opt">旧方案 · 4小时<\/span><span class="seg-opt on">新方案 · 6小时<\/span>/);
  assert.match(version,/<span class="badge b-success">当前基线<\/span>/);assert.match(version,/background:#f9f9f9/);assert.match(version,/border:1px solid rgba\(13,13,13,\.1\)/);
  assert.match(version,/<table class="tbl">[\s\S]*<td style="text-align:right">/);assert.match(version,/<div class="box" data-fill="1" style="width:40%;background:#4389B8"/);
  const [sim,quiz]=html['4bf3b0ef'];
  assert.match(sim,/<div class="slider"><div class="slider-thumb" style="left:calc\(2px \+ \(100% - 24px\) \* 0\.3333\)">/);assert.match(sim,/<span class="icon icon-xs"><svg [^>]*><path d="M3 12a9 9 0 1 0 9-9 9\.75 9\.75 0 0 0-6\.74 2\.74L3 8"\/><path d="M3 3v5h5"\/><\/svg><\/span>/);assert.match(sim,/btn-outline/);
  assert.equal((quiz.match(/class="rb"/g)||[]).length,9);
  const [chart,grid]=html['59cd99a4'];
  assert.equal((chart.match(/<rect [^>]*rx="2" fill="#6bc67f"/g)||[]).length,7);assert.match(chart,/<span class="select"><span>第7天<\/span>/);
  assert.match(grid,/grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  const [flow]=html['9a3073ce'];
  assert.match(flow,/<svg viewBox="0 0 350 440" width="100%" xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);assert.match(flow,/<marker id="r03arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">/);
  assert.match(flow,/marker-end="url\(#r03arrow\)"/);assert.match(flow,/<text x="175" y="22" text-anchor="middle" font-size="13"/);
});
test('client-defined widgets: code blocks become fenced Markdown, visualizations become charts',()=>{
  const md=mdOf('c807990b');assert.doesNotMatch(md,/嵌入应用/);
  assert.match(md,/^```python\nfrom dataclasses import dataclass\n\n@dataclass\nclass SolarConfig:/m);
  assert.match(md,/^```text\nDay 1: battery=1\.12 kWh, unserved=0\.00 kWh, curtailed=0\.00 kWh\n/m);assert.match(md,/^```json\n\{\n  "project": "Campus Solar Learning Corner",/m);
  const card=cards('7fe02b34')[1];assert.match(render.toMarkdown(card.tree),/不同日照情景下的每日发电量\n\n概率分别为20%、50%、30%。\n\n\| hours \| 发电量 \|\n\| --- \| ---: \|\n\| 2 h · 20% \| 640 Wh \|/);
  assert.equal((render.toHtml(card.tree).match(/<rect [^>]*rx="2" fill="#6bc67f"/g)||[]).length,3);
  assert.match(render.toHtml({type:'code-block',props:{value:'\na < b\n'},children:[]}),/^<pre class="codeblk"><code>a &lt; b<\/code><\/pre>$/);
});
test('a checkbox inside a list item is a task-list item',()=>{
  assert.match(mdOf('22172b7f'),/^- \[ \] \*\*参数版本：\*\* 展示屏已改为每天6小时/m);assert.doesNotMatch(mdOf('22172b7f'),/^- - \[/m);
});
test('pie charts, unsafe style values and unknown icons degrade safely',()=>{
  const pie=render.toHtml({type:'pie-chart',props:{data:[{n:'A',v:3},{n:'B',v:1}],series:[{dataKey:'v'}],xAxis:'n'},children:[]});
  assert.equal((pie.match(/<path d="M/g)||[]).length,2);assert.match(pie,/A：3（75%）/);
  assert.match(render.toMarkdown({type:'pie-chart',props:{data:[{n:'A',v:3}],series:[{dataKey:'v',label:'值'}],xAxis:'n'},children:[]}),/\| n \| 值 \|\n\| --- \| ---: \|\n\| A \| 3 \|/);
  assert.doesNotMatch(render.toHtml({type:'box',props:{background:'red;position:fixed',width:'1px"/><script>'},children:['x']}),/position|script/);
  // An icon Lucide does not have is a small filled dot, drawn like the others.
  assert.match(render.toHtml({type:'icon',props:{name:'never-seen'},children:[]}),/<span class="icon"><svg [^>]*><circle cx="12" cy="12" r="3" fill="currentColor"\/><\/svg><\/span>/);
  // The icons EDGE-03's folded sections and EDGE-09's 按需求选择 use are vector shapes, not symbols.
  for (const name of ['chevron-up','chevron-down','folder-open','folder-closed','moon','sunrise','croissant','coffee']) assert.match(render.toHtml({type:'icon',props:{name},children:[]}),/^<span class="icon"><svg [^>]*><(path|circle|rect|line|polyline)\b/,name);
});
test('panel end to end: ZIP Markdown keeps widget code blocks and draws the widget chart',async()=>{
  // Two real messages: code blocks (c807990b) and a chart widget inside a card (7fe02b34).
  const [code,chart]=['c807990b','7fe02b34'].map(load),mapping={root:{parent:null,children:['u'],message:null},u:{parent:'root',children:[code.messageId],message:{id:'u',author:{role:'user'},content:{content_type:'text',parts:['问题']}}}};
  [code,chart].forEach((j,i,all)=>{mapping[j.messageId]={parent:i?all[i-1].messageId:'u',children:all[i+1]?[all[i+1].messageId]:[],message:{id:j.messageId,author:{role:'assistant'},channel:'final',recipient:'all',content:{content_type:'text',parts:[j.source]},metadata:{model_dil_v2:j.dil,content_references:j.contentReferences}}};});
  const conversation={conversation_id:'chat',title:'mainlab',current_node:chart.messageId,mapping};
  const dom=new JSDOM(`<div data-message-id="${chart.messageId}">x</div>`,{url:'https://chatgpt.com/c/chat',runScripts:'outside-only'}),w=dom.window,files=[];
  w.fetch=async path=>path==='/api/auth/session'?{ok:true,json:async()=>({accessToken:'t'})}:{ok:true,json:async()=>conversation};
  // The sandbox stand-in only sees what the panel sends it, like the real sandbox page.
  w.ChatExportDilEvaluate=async dil=>render.evaluate(JSON.parse(JSON.stringify(dil)),exec);
  w.ChatExportDilSnapshot=async dil=>({segments:render.segments(render.evaluate(JSON.parse(JSON.stringify(dil)),exec)).map(s=>s.kind==='card'?{...s,png:new Uint8Array([137,80,78,71]).buffer,width:10,height:10}:s)});
  w.chrome={runtime:{sendMessage:async()=>({id:1})}};w.URL.createObjectURL=()=> 'blob:https://chatgpt.com/t';w.URL.revokeObjectURL=()=>{};
  w.JSZip=class{file(name,data){files.push({name,data});}async generateAsync(){return new w.Blob(['zip']);}};
  w.ChatExportDilRender=render;w.eval(fs.readFileSync('extension/fast-text.js','utf8'));w.eval(fs.readFileSync('extension/settings.js','utf8'));w.eval(fs.readFileSync('extension/ui-kit.js','utf8'));w.eval(fs.readFileSync('extension/fast-content.js','utf8'));
  const s=w.document.querySelector('[data-archive-owned]').shadowRoot,idle=async()=>{for(let i=0;i<300&&s.getElementById('preview').disabled;i++)await new Promise(r=>setTimeout(r,5));};
  await idle();(s.getElementById('kind').value='zip',s.getElementById('export').click());await idle();
  const md=files.find(f=>f.name==='conversation.md')?.data||s.getElementById('status').textContent;
  assert.doesNotMatch(md,/嵌入应用/);assert.match(md,/^```python\nfrom dataclasses import dataclass/m);assert.match(md,/^```text\nDay 1: battery=1\.12 kWh/m);
  assert.match(md,/> 不同日照情景下的每日发电量\n>\n> 概率分别为20%、50%、30%。\n>\n> \| hours \| 发电量 \|/);
  dom.window.close();
});

// Read from the ChatGPT page (Dec 2026): the largest title, the round checkbox, the card's padding, and a chart with
// no frame, ChatGPT's series colours, faint dashed lines across and the key under it.
test('cards as ChatGPT draws them: 48px title, round checkbox, a chart without a frame and its key below',()=>{
  const css=render.CARD_CSS||render.css||'';const page=render.toHtml({type:'card',props:{},children:[{type:'title',props:{size:'3xl'},children:['¥134,750']},{type:'checkbox',props:{checked:false},children:['a']}]});
  assert.match(page,/class="[^"]*ts-3xl/);assert.match(page,/<span class="cb-box"><\/span>/);
  const src=fs.readFileSync('extension/dil-render.js','utf8');
  assert.match(src,/\.ts-3xl\{font-size:48px;line-height:48px\}/);assert.match(src,/\.cb-box\{flex:none;width:20px;height:20px;box-sizing:border-box;border:1px solid #cdcdcd;border-radius:50%/);assert.match(src,/\.card\{[^}]*padding:16px/);
  // The range a chart names is its axis (a rate drawn from 0 was a flat line), with the series' sign; its table keeps every digit.
  const rate=render.toHtml({type:'chart',props:{data:[{d:'Nov 2',r:.8935},{d:'Dec 2',r:.9213}],series:[{dataKey:'r',label:'EUR per USD',valuePrefix:'€'}],xAxis:{dataKey:'d'},showDots:true,yMin:.885,yMax:.925},children:[]},{live:true});
  assert.deepEqual([...rate.matchAll(/text-anchor="end">(€[^<]+)</g)].map(m=>m[1]),['€0.885','€0.895','€0.905','€0.915','€0.925']);assert.match(rate,/<td>Nov 2<\/td><td>€0\.8935<\/td>/);
  assert.match(rate,/<polyline points="[\d.]+,(3[0-9]{2}|2[89][0-9])\.[0-9] [\d.]+,[1-9]?[0-9]\.[0-9]"/);
  // Under the pointer: each place has its values in the drawing, hidden until .hv:hover (2026-12-04).
  assert.equal((rate.match(/<g class="hv">/g)||[]).length,2);assert.ok(rate.includes('<g class="tip" display="none" pointer-events="none">'));
  assert.ok(rate.includes('font-weight="600">Nov 2</text>')&&rate.includes('>EUR per USD: €0.8935</text>'));assert.ok(css.includes('.hv:hover>.tip{display:inline}'));
  const chart=render.toHtml({type:'chart',props:{data:[{n:'100',a:1,b:2},{n:'300',a:3,b:5}],series:[{dataKey:'a',label:'Quick'},{dataKey:'b',label:'Merge'}],xAxis:{dataKey:'n'},showDots:true},children:[]});
  assert.match(chart,/viewBox="0 0 752 400"/);assert.match(chart,/<polyline [^>]*stroke="#6bc67f"/);assert.match(chart,/<polyline [^>]*stroke="#ef8b57"/);assert.match(chart,/stroke-dasharray="3 3"/);
  assert.match(chart,/<circle [^>]*r="4" fill="#6bc67f" stroke="#f3f3f3"/);assert.match(chart,/text-anchor="start">100</);assert.match(chart,/text-anchor="end">300</);
  assert.match(chart,/<\/svg><div class="chart-key"><span><i style="background:#6bc67f"><\/i>Quick<\/span><span><i style="background:#ef8b57"><\/i>Merge<\/span><\/div>$/);
  assert.equal(xml(chart).getElementsByTagName('parsererror').length,0);
  // A series given a colour keeps it; one unnamed series has no key.
  assert.match(render.toHtml({type:'chart',props:{data:[{n:'a',v:1}],series:[{dataKey:'v',color:'#123456'}],xAxis:'n'},children:[]}),/rx="2" fill="#123456"\/><g class="hv">.*<\/g><\/g><\/svg>$/);
  // The chart ChatGPT draws from the answer's own data (PRO-01) stands without a frame.
  const viz=cards('7fe02b34')[1].tree;assert.equal(viz.type,'box');assert.equal(viz.props.border,undefined);assert.equal(viz.props.padding,undefined);
});

// In a column of a card (a shop's list: badge, name, price) a badge is as wide as its words, as on ChatGPT;
// the column would otherwise stretch it across the whole row (2026-12-10).
test('a badge in a column keeps the width of its words', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '../extension/dil-render.js'), 'utf8');
  assert.match(src, /\.badge\{display:inline-flex;align-items:center;width:fit-content;max-width:100%;/);
});

// 2026-12-10: a trip card's gallery (AsyncImageGroup, layout "bento" in its data) came out as a row of all seven
// pictures; ChatGPT shows one large and two small, as it does for a gallery in the answer's text.
test('a gallery in a card shows three pictures, the others folded or left out as the export asks', () => {
  const img = n => ({type:'image', props:{src:`https://a/${n}.jpg`, width:'248.89px', ratio:'16:9'}, children:[]});
  const group = (layout, n) => ({type:'image-group', props:{layout}, children:Array.from({length:n}, (_, i) => img(i))});
  const opts = {live:true, image:src => src};
  const all = render.toHtml(group('bento', 7), opts), shown = render.toHtml(group('bento', 7), {...opts, galleryRest:false});
  assert.match(all, /^<div class="img-bento">/);assert.equal((all.split('<details class="img-more">')[0].match(/<img /g) || []).length, 3);
  assert.match(all, /<summary>\+4<\/summary>/);assert.equal((all.match(/<img /g) || []).length, 7);
  assert.equal((shown.match(/<img /g) || []).length, 3);assert.doesNotMatch(shown, /img-more/);
  // Only what the data calls a bento, with three or more; a card's own picture (not the HTML export) is as before.
  assert.match(render.toHtml(group('', 7), opts), /^<div class="img-row">/);assert.match(render.toHtml(group('bento', 2), opts), /^<div class="img-row">/);
  assert.match(render.toHtml(group('bento', 7)), /^<div class="img-row">/);
  // The pictures past the third are known from the data, whatever tab the gallery is under; one shown elsewhere is kept.
  const api = require('../extension/fast-text.js'), im = (...n) => n.map(x => ({content_url:`https://a/${x}.jpg`}));
  const results = {a:{componentName:'AsyncImageGroup', state:{layout:'bento', images:im(1, 2, 3, 4, 5)}}, b:{componentName:'AsyncImageGroup', state:{layout:'bento', images:im(5, 6, 7)}}, c:{componentName:'AsyncImage', state:{images:im(8)}}, d:{componentName:'AsyncImageGroup', state:{images:im(9, 10, 11, 12)}}};
  assert.deepEqual(api.dilFoldedUrls({appData:{opGenui:{componentResults:results}}}), ['https://a/4.jpg']);
});
