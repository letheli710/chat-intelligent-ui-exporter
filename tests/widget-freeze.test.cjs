const {test} = require('node:test');const assert = require('node:assert/strict');const fs = require('node:fs');
const {JSDOM} = require('../scripts/i18n-env.cjs');
const {freeze, PROPS} = require('../extension/widget-freeze.js');
// One of ChatGPT's own widgets kept as HTML in the HTML export (widget-freeze.js): what the output may
// hold, when a block is not kept this way, and where the HTML export puts it.
const el = (t, a = {}, s = {}, c = [], more = {}) => ({t, svg:0, a, s, r:[0, 0, 300, 100], c, ...more});
const initial = Object.fromEntries(PROPS.map(p => [p, '']));
const PNG = 'data:image/png;base64,AAAA';

test('nothing of a hostile widget comes through: no script, frame, handler, outside address or broken-out markup', () => {
  const tree = el('div', {onclick:'x()', id:'x', class:'y', style:'background:url(https://example.invalid/a.png)'}, {display:'block', width:'300px', 'background-image':'url("https://example.invalid/bg.png")', color:'red;}</style><script>x()</script>', 'font-family':'"a</style><script>x()</script>"'}, [
    '</template></div><script>x()</script><img src=x onerror="x()">',
    el('script', {}, {}, ['x()']),
    el('iframe', {src:'https://example.invalid/', srcdoc:'<script>x()</script>'}, {}, [], {r:[0, 0, 0, 0]}),
    el('a', {href:'javascript:x()', onclick:'x()'}, {display:'inline'}, ['one']),
    el('a', {href:'https://example.com/"><script>x()</script>'}, {display:'inline'}, ['two']),
    el('a', {href:'https://example.com/ok'}, {display:'inline'}, ['three']),
    el('img', {src:'https://example.invalid/track.gif', onerror:'x()'}, {display:'inline'}),
    el('img', {}, {display:'inline'}, [], {pic:'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='}),
    el('img', {}, {display:'inline'}, [], {pic:'data:image/png;base64,AAAA" onerror="x()'}),
    el('img', {alt:'ok'}, {display:'inline'}, [], {pic:PNG}),
    el('form', {action:'https://example.invalid/'}, {}, [el('input', {type:'password'}, {display:'inline'}, [], {v:'typed<script>x()</script>'})]),
    el('div', {}, {display:'block'}, [], {before:{content:'"</span><script>x()</script>"', s:{display:'inline'}}}),
    {t:'svg', svg:1, a:{viewBox:'0 0 10 10', onload:'x()'}, s:{display:'block'}, r:[0, 0, 10, 10], c:[
      {t:'script', svg:1, a:{}, s:{}, r:[0, 0, 0, 0], c:['x()']},
      {t:'image', svg:1, a:{href:'https://example.invalid/i.png'}, s:{}, r:[0, 0, 0, 0], c:[]},
      {t:'path', svg:1, a:{d:'M0 0"><script>x()</script>', fill:'url(https://example.invalid/f)'}, s:{fill:'url("https://example.invalid/f.svg#a")'}, r:[0, 0, 0, 0], c:[]},
    ]},
  ]);
  const {html} = freeze(tree, initial, {prefix:'t'});
  const doc = new JSDOM(`<body>${html.replace('<template shadowrootmode="open">', '<section>').replace('</template></div>', '</section></div>')}`).window.document;
  assert.equal(doc.body.children.length, 1);assert.equal(doc.body.firstElementChild.className, 'fz');
  const all = [...doc.querySelectorAll('section *')];
  assert.deepEqual([...new Set(all.map(e => e.localName))].sort(), ['a', 'div', 'img', 'path', 'span', 'style', 'svg']);
  assert.deepEqual([...new Set(all.flatMap(e => [...e.attributes].map(a => a.name)))].sort(), ['alt', 'class', 'd', 'href', 'preserveAspectRatio', 'rel', 'src', 'style', 'target', 'viewBox'].sort());
  assert.deepEqual(all.filter(e => e.hasAttribute('href')).map(e => e.getAttribute('href')), ['https://example.com/ok']);
  assert.deepEqual(all.filter(e => e.hasAttribute('src')).map(e => e.getAttribute('src')), [PNG]);
  assert.doesNotMatch(html, /url\(|example\.invalid|javascript:/);
  // What looked like markup in a text or a style is text.
  assert.match(doc.querySelector('section').textContent, /<script>x\(\)<\/script>/);
});
test('a block is not kept as HTML when it shows a frame, a video or a canvas, or shows nothing yet', () => {
  const lost = tree => freeze(tree, initial).stats;
  assert.deepEqual(lost(el('div', {}, {display:'block'}, ['text', el('canvas')])).lost, ['canvas']);
  assert.deepEqual(lost(el('div', {}, {display:'block'}, ['text', el('iframe')])).lost, ['iframe']);
  assert.deepEqual(lost(el('div', {}, {display:'block'}, ['text', el('video')])).lost, ['video']);
  assert.deepEqual(lost(el('div', {}, {display:'block'}, ['text', el('canvas', {}, {}, [], {r:[0, 0, 0, 0]})])).lost, []);
  // A widget whose content has not come: boxes only.
  assert.equal(lost(el('div', {}, {display:'block'}, [el('div', {}, {display:'block'}, [el('span', {}, {display:'inline'}, ['  '])])])).shown, 0);
  assert.ok(lost(el('div', {}, {display:'block'}, ['Final'])).shown > 0);
});
test('a picture that could not be fetched leaves its place, as a placeholder, and the block is still kept', () => {
  const big = freeze(el('div', {}, {display:'block'}, ['Title', el('img', {src:'https://shop.example/a.jpg'}, {display:'inline', width:'116px', height:'116px'}, [], {r:[0, 0, 116, 116]})]), initial);
  assert.equal(big.stats.noPicture, 1);assert.deepEqual(big.stats.lost, []);assert.ok(big.stats.shown > 0);
  assert.match(big.html, /<span style="[^"]*width:116px;height:116px;[^"]*display:inline-grid;[^"]*background-color:#FBFBF9;[^"]*linear-gradient[^"]*"><svg viewBox="0 0 100 100" preserveAspectRatio="none"[^>]*><path d="M0 90C45 88 80 60 100 10"/);
  assert.match(big.html, /border-radius:999px;background-color:#FFFFFF;[^"]*"><svg viewBox="0 0 24 24"/);
  assert.doesNotMatch(big.html, /shop\.example|<img/);
  // An icon of 12 px: paper and border, no grid.
  const icon = freeze(el('div', {}, {display:'block'}, ['Source', el('img', {}, {display:'block', width:'12px', height:'12px'}, [], {r:[0, 0, 12, 12]})]), initial);
  assert.match(icon.html, /background-color:#FBFBF9/);assert.doesNotMatch(icon.html, /linear-gradient|<svg/);
  // A site icon of 32 px: the grid and the sign straight on the paper, no line and no chip.
  const site = freeze(el('div', {}, {display:'block'}, ['Site', el('img', {}, {display:'block', width:'32px', height:'32px'}, [], {r:[0, 0, 32, 32]})]), initial);
  assert.match(site.html, /linear-gradient[^"]*"><span[^>]*><svg viewBox="0 0 24 24"/);assert.doesNotMatch(site.html, /preserveAspectRatio|border-radius:999px/);
  // A photo: the curve of the large card and the sign, no words (not its alt either); in a widget copied in the dark theme, dark paper.
  const photo = freeze(el('div', {}, {display:'block', color:'rgb(236, 236, 236)'}, ['Hotel', el('img', {src:'https://shop.example/a.jpg', alt:'Lobby <b>'}, {display:'block', width:'294px', height:'201px'}, [], {r:[0, 0, 294, 201]})]), initial);
  assert.match(photo.html, /background-color:#2A2B29/);assert.match(photo.html, /<svg viewBox="0 0 720 260"[^>]*><path d="M0 161C/);assert.doesNotMatch(photo.html, /Lobby|shop\.example|<img|<a /);
});
test('the fragment is a closed box: a shadow root made by the parser, smaller as a whole in a narrow column', () => {
  const {html} = freeze(el('div', {}, {display:'block'}, ['x'], {r:[0, 0, 768.4, 100]}), initial, {lang:'en-US', backdrop:'rgb(33, 33, 33)'});
  assert.match(html, /^<div class="fz" lang="en-US"><template shadowrootmode="open"><style>:host\{all:initial;[^}]*container-type:inline-size;background-color:rgb\(33, 33, 33\)\}/);
  assert.match(html, /zoom:min\(1,tan\(atan2\(100cqw,769px\)\)\)/);assert.match(html, /<\/template><\/div>$/);
  assert.doesNotMatch(freeze(el('div', {}, {display:'block'}, ['x']), initial, {lang:'"><script>', backdrop:'red;}</style>'}).html, /script|red/);
});
test('the HTML export puts a kept widget where its picture would stand; the Markdown side and the manifest', async () => {
  const src = fs.readFileSync('extension/fast-content.js', 'utf8');
  // Only for the HTML export, and the picture is not made when the widget was kept.
  assert.match(src, /freezeOn=html&&!!globalThis\.ChatExportWidgetFreeze\?\.take;/);
  assert.match(src, /if\(whole&&freezeOn\)\{try\{const frozen=await globalThis\.ChatExportWidgetFreeze\.take\(block,\{fetchImage\}\);if\(frozen&&!left\(\)\)return \{frozen\};\}catch\{\}\}/);
  const scripts = JSON.parse(fs.readFileSync('extension/manifest.json', 'utf8')).content_scripts[0].js;
  assert.ok(scripts.indexOf('widget-freeze.js') > 0 && scripts.indexOf('widget-freeze.js') < scripts.indexOf('fast-content.js'));
  globalThis.marked = require('../extension/marked.umd.js');require('../extension/dil-render.js');
  const exporter = require('../extension/html-export.js');
  const dom = new JSDOM('<!doctype html><body>'), frozen = freeze(el('div', {}, {display:'block'}, ['Grizzlies 97']), initial).html;
  const item = (md, kept) => ({id:'m1', role:'assistant', md, frozen:kept});
  const build = items => exporter.build({title:'T', url:'https://chatgpt.com/c/x', version:'0', form:'single', items, assets:[], warnings:[], exportedAt:'2026-12-03T00:00:00Z', document:dom.window.document});
  const out = await build([item('Before\n\n![ChatGPT 组件：Nba Scores](learning:wabc)\n\nAfter', {wabc:frozen})]);
  assert.equal(out.html.split(frozen).length, 2);assert.equal(out.stats.widgets, 1);
  assert.doesNotMatch(out.html, /<p><div class="fz"/);
  // Nothing kept for this place, or something that is not a kept widget: no markup goes in.
  const none = await build([item('![ChatGPT 组件：Nba Scores](learning:wabc)', undefined)]);
  assert.doesNotMatch(none.html, /shadowrootmode/);assert.equal(none.stats.widgets, 0);
  const bad = await build([item('![x](learning:wabc)', {wabc:'<script>alert(1)</script>'})]);
  assert.doesNotMatch(bad.html, /<script>alert\(1\)/);
  // A widget's markup written in the message itself is cleaned away like any other.
  const typed = await build([item(`${frozen}\n\ntext`, undefined)]);
  assert.doesNotMatch(typed.html, /shadowrootmode/);
});

// 2026-12-04 (1.3.37): ChatGPT's own charts are kept as its page drew them; the drawing from the numbers is what is left when one was not.
test('the HTML export shows a chart as the page drew it, with its title and numbers; not kept, it is drawn from the numbers', async () => {
  const src = fs.readFileSync('extension/fast-content.js', 'utf8');
  // Looked for only in the HTML export, by the page's own marks, and only when page and answer hold as many.
  assert.match(src, /m\.charts=freezeOn&&m\.segments&&dilRender\?\.chartNodes\?dilRender\.chartNodes\(m\.segments\)\.length:0/);
  assert.match(src, /\[data-client-defined-widget\]`\)\.filter\(el=>el\.querySelector\('\[data-w-component="chart"\],\[data-w-component="pie-chart"\]'\)\)/);
  assert.match(src, /if\(els\.length!==n\)return \[\];/);
  // Kept by their own number, on the page and in the frame that draws the turns not on it: among the places of
  // the widgets, a chart drawn a moment later moved a widget's place and was passed over (2026-12-04).
  assert.equal(src.split('await takeCharts(id,list,').length, 3);
  assert.doesNotMatch(src, /widgetEls\(id,\w+\),\.\.\.chartEls/);
  // Taken only when drawn, and when the drawing is the same a moment later.
  assert.match(src, /const was=open\.map\(drawing\);await pause\(250\);/);
  assert.ok(src.includes("if(chartAt.has(b)&&(drawing(b)!==was[i]||covered(b))){why[n]=covered(b)?'covered':'changing';continue;}"));
  assert.match(src, /for\(const \[n,s\] of \(list\.charts\|\|\[\]\)\.entries\(\)\)if\(s\?\.frozen&&n>=nodes\.length\)/);
  // One that could not be kept gets no picture and no warning.
  assert.ok(src.includes("if(chartAt.has(block)){const n=(chartTries.get(block)||0)+1;chartTries.set(block,n);return n<3?null:BLANK_SHOT;}"));
  globalThis.marked = require('../extension/marked.umd.js');const render = require('../extension/dil-render.js');
  const exporter = require('../extension/html-export.js');
  const dom = new JSDOM('<!doctype html><body>'), frozen = freeze(el('div', {}, {display:'block'}, ['the page\'s chart']), initial).html;
  const chart = () => ({type:'box', props:{gap:2, pageCopy:true}, children:[{type:'text', props:{weight:'semibold'}, children:['Sales']},
    {type:'chart', props:{data:[{m:'Jan', a:1}, {m:'Feb', a:2}], series:[{dataKey:'a', label:'A'}], xAxis:{dataKey:'m'}, pageCopy:true}, children:[]}]});
  assert.equal(render.chartNodes([{kind:'card', tree:chart()}, {kind:'md', tree:{type:'Fragment', props:{}, children:['x']}}, {kind:'card', tree:{type:'card', props:{}, children:[chart()]}}]).length, 2);
  // A chart the answer's own card code draws (no pageCopy) is not one of these.
  assert.equal(render.chartNodes([{kind:'card', tree:{type:'chart', props:{data:[], series:[]}, children:[]}}]).length, 0);
  const build = (segments, kept) => exporter.build({title:'T', url:'https://chatgpt.com/c/x', version:'0', form:'single', assets:[], warnings:[], exportedAt:'2026-12-04T00:00:00Z', document:dom.window.document,
    items:[{id:'m1', role:'assistant', md:segments.map((s, i) => `\u0000CARD:${i}\u0000`).join('\n\n'), segments, frozen:kept}]});
  const kept = await build([{kind:'card', tree:chart()}], {c0:frozen});
  assert.equal(kept.html.split(frozen).length, 2);assert.equal(kept.stats.widgets, 1);
  assert.match(kept.html, /<div class="dil-root live chart-kept">[^]*Sales[^]*<div class="fz"[^]*<details class="chart-data">/);
  assert.doesNotMatch(kept.html, /<div class="card-host"/);
  // Not kept (not on the page, or the two counts differed): the working card, drawn from the numbers.
  for (const none of [await build([{kind:'card', tree:chart()}], undefined), await build([{kind:'card', tree:chart()}], {c0:'<script>alert(1)</script>'})]) {
    assert.match(none.html, /<div class="card-host"[^]*<svg xmlns="[^"]+" viewBox=/);assert.doesNotMatch(none.html, /shadowrootmode|<script>alert/);assert.equal(none.stats.widgets, 0);}
  // A chart inside a larger card with nothing to press stands in that card as the page drew it (1.3.43: a card
  // with a title, a caption and a chart had the chart drawn from the numbers, 2026-12-04); one with something
  // to press stays a working card, which draws the chart from the numbers.
  const inside = await build([{kind:'card', tree:{type:'card', props:{}, children:[{type:'title', props:{}, children:['Income']}, chart()]}}], {c0:frozen});
  assert.doesNotMatch(inside.html, /<div class="card-host"/);assert.match(inside.html, /<div class="dil-root live widget-kept">[^]*Income[^]*<div class="fz"/);assert.equal(inside.stats.widgets, 1);
  const pressed = await build([{kind:'card', tree:{type:'card', props:{}, children:[chart(), {type:'button', props:{}, children:['Go']}]}}], {c0:frozen});
  assert.match(pressed.html, /<div class="card-host"/);assert.doesNotMatch(pressed.html, /shadowrootmode/);
});

// 2026-12-04 (1.3.40): a kept chart shows each row's values under the pointer, from the answer's numbers.
test('labels: a kept chart gets a label for each row, at its points or sharing the plot; a drawing without a plot is left', () => {
  const {labels} = require('../extension/widget-freeze.js'), render = require('../extension/dil-render.js');
  const kept = body => `<div class="fz"><template shadowrootmode="open"><style>:host{all:initial}</style><svg width="752" height="432" viewBox="0 0 752 432">${body}</svg></template></div>`;
  const plot = '<defs><clipPath id="c"><rect x="44" y="5" height="354" width="703"></rect></clipPath></defs>';
  const tips = render.chartLabels({type:'chart', props:{xAxis:{dataKey:'d'}, series:[{dataKey:'hi', label:'High', valueSuffix:'°C'}, {dataKey:'lo', label:'Low <b>', valueSuffix:'°C'}],
    data:[{d:'12/2', hi:17, lo:10}, {d:'12/3', hi:19, lo:10}, {d:'12/4', hi:16, lo:8}]}});
  assert.deepEqual(tips.items[1], {title:'12/3', lines:[{text:'High', value:'19°C'}, {text:'Low <b>', value:'10°C'}]});
  assert.equal(render.chartLabels({type:'pie-chart', props:{data:[]}}), null);
  // Two lines of three points each: the label stands at the row's own point, with each line's colour.
  const dots = [56, 395.5, 735].map(x => `<circle cx="${x}" cy="70" r="4" fill="#6bc67f"></circle>`).join('') + [56, 395.5, 735].map(x => `<circle cx="${x}" cy="220" r="4" fill="#ef8b57"></circle>`).join('');
  const lines = labels(kept(plot + dots), tips.items);
  assert.equal(lines.split('<g class="x-hv">').length, 4);
  assert.match(lines, /\.x-hv:hover>\.x-lb\{display:inline\}[^<]*<\/style>/);
  assert.match(lines, /<path d="M395\.5 5V359"><\/path>[^]*?<text class="x-t" x="12" y="20">12\/3<\/text><circle cx="16" cy="34" r="4" fill="#6bc67f"><\/circle><text x="26" y="38">High<tspan class="x-v" dx="10">19°C<\/tspan><\/text><circle cx="16" cy="52" r="4" fill="#ef8b57">/);
  assert.match(lines, /Low &lt;b&gt;/);assert.match(lines, /<\/g><\/svg><\/template><\/div>$/);
  // The strips meet half way between the points and cover the plot from side to side.
  assert.match(lines, /<rect x="44" y="5" width="181\.8" height="354">/);assert.match(lines, /<rect x="565\.3" y="5" width="181\.8" height="354">/);
  // A scatter chart's marks are paths that name their centre, in the order of the rows (not from left to right).
  const scatter = labels(kept(plot + [600, 100, 300].map(x => `<path fill="#6bc67f" cx="${x}" cy="90" transform="translate(${x}, 90)" d="M4,0A4,4,0,1,1,-4,0"></path>`).join('')), tips.items.map(i => ({...i, lines:i.lines.slice(0, 1)})));
  assert.match(scatter, /<path d="M100 5V359"><\/path>[^]*?<text class="x-t" x="12" y="20">12\/3<\/text>/);
  // The last label opens to the left, inside the plot.
  assert.match(lines, /<path d="M735 5V359"><\/path><g transform="translate\((\d+(\.\d)?) 9\)">/);
  // Bars have no points: the rows share the plot; across, from top to bottom.
  const bars = labels(kept(plot), tips.items);
  assert.match(bars, /<rect x="44" y="5" width="234\.3" height="354"><\/rect><g class="x-lb"><path d="M161\.2 5V359">/);assert.doesNotMatch(bars, /<circle/);
  const across = labels(kept(plot), tips.items, {across:true});
  assert.match(across, /<rect x="44" y="5" width="703" height="118"><\/rect><g class="x-lb"><g transform=/);
  // Points that are not one for each row (a value missing): the rows share the plot.
  assert.match(labels(kept(plot + dots.slice(0, dots.lastIndexOf('<circle'))), tips.items), /<path d="M161\.2 5V359">/);
  // Nothing to stand on (a pie has no plot), nothing to say, or done already: left as it is.
  for (const same of [kept(dots), kept(plot).replace(/<style>.*?<\/style>/, ''), lines]) assert.equal(labels(same, tips.items), same);
  assert.equal(labels(kept(plot), []), kept(plot));assert.equal(labels(null, tips.items), null);
  const src = fs.readFileSync('extension/fast-content.js', 'utf8');
  assert.match(src, /const tips=dilRender\.chartLabels\?\.\(nodes\[n\]\);\(m\.frozen\|\|\(m\.frozen=\{\}\)\)\[`c\$\{n\}`\]=tips&&freeze\?\.labels\?freeze\.labels\(s\.frozen,tips\.items,\{across:tips\.across,pie:tips\.pie\}\):s\.frozen;/);
});
// 2026-12-04 (1.3.40): a card's picture that could not be downloaded keeps its address, as one in the text does.
test('a picture in a card that was not downloaded is shown from its address, in the page and in the working card', async () => {
  globalThis.marked = require('../extension/marked.umd.js');require('../extension/dil-render.js');
  const exporter = require('../extension/html-export.js'), dom = new JSDOM('<!doctype html><body>');
  const card = src => ({kind:'card', tree:{type:'card', props:{}, children:[{type:'image', props:{src, width:'124px', ratio:'3:4', alt:'Headphones'}, children:[]}]}});
  const build = segments => exporter.build({title:'T', url:'https://chatgpt.com/c/x', version:'0', form:'single', assets:[], warnings:[], exportedAt:'2026-12-04T00:00:00Z', document:dom.window.document,
    items:[{id:'m1', role:'assistant', md:'\u0000CARD:0\u0000', segments}]});
  assert.match((await build([card('https://shop.example/a.jpg')])).html, /<img class="img-real" alt="Headphones" src="https:\/\/shop\.example\/a\.jpg" style="width:124px;height:165px"\/>/);
  // Only an https address: anything else stays the empty box with the picture's name.
  for (const src of ['http://shop.example/a.jpg', 'javascript:alert(1)', 'file:///c:/a.jpg']) {const out = (await build([card(src)])).html;assert.match(out, /class="img img-ph"/);assert.doesNotMatch(out, /<img class="img-real"/);}
  assert.match(fs.readFileSync('extension/dil-render.js', 'utf8'), /image:src => init\.images\?\.\[src\] \|\| \(\/\^https:\\\/\\\/\/\.test\(String\(src\)\) \? src : null\)/);
});

// 2026-12-04: a price chart kept as HTML shows the value under the pointer, from the conversation's data.
test('hover: a kept price chart gets a label for each point, only when the data fits its line', () => {
  const {hover} = require('../extension/widget-freeze.js');
  const html = '<div class="fz"><template shadowrootmode="open"><style>:host{all:initial}</style><div><svg viewBox="0 0 100 60"><defs><clipPath id="c"><rect x="5" y="5" height="50" width="90"></rect></clipPath></defs><path d="M5,40L50,10L95,30L95,55L5,55Z"></path><path d="M5,40L50,10L95,30"></path></svg></div></template></div>';
  const data = closes => closes.map((close, i) => ({close, formatted:`1${i}:00 <AM>`, price_formatted:`$${close}`}));
  const state = closes => ({default_range:'1D', timeframe_configs:{'5D':{chart:{data:data([1, 2, 3, 4])}}, '1D':{chart:{data:data(closes)}}}});
  const out = hover(html, state([10, 30, 20]));
  assert.equal((out.match(/class="x-hv"/g) || []).length, 3);
  assert.ok(out.includes('<text x="10" y="20">$30<tspan x="10" dy="17">11:00 &lt;AM&gt;</tspan></text>'));
  assert.ok(out.includes('transform="translate(50 0)"') && out.includes('<circle cy="10" r="4">') && out.includes('d="M0 5V55"'));
  assert.ok(out.includes('.x-hv:hover>.x-tip{display:inline}') && out.includes('.x-tip{display:none'));
  assert.ok(out.endsWith('</g></g></g></svg></div></template></div>') && !out.includes('url(') && !out.includes('<script'));
  // Applied once; data that does not fit the line (another count, or its top elsewhere) changes nothing.
  assert.equal(hover(out, state([10, 30, 20])), out);
  assert.equal(hover(html, state([10, 30])), html);
  assert.equal(hover(html, state([30, 10, 20])), html);
  assert.equal(hover(html, null), html);
  assert.equal(hover(html, {timeframe_configs:{'1D':{chart:{data:[{close:'x'}, {close:1}, {close:2}]}}}}), html);
});

// 2026-12-04 (1.3.41): a stock chart's line is uncovered from left to right as the widget comes onto the
// page; taken at the start of that, the export had the axes and no line.
test('a widget is copied once its drawing has settled and nothing in it is still fully covered', () => {
  const src = fs.readFileSync(require('node:path').join(__dirname, '../extension/fast-content.js'), 'utf8');
  assert.ok(src.includes("if(now===was&&!covered(block))break;"));
  assert.ok(src.includes("drawing(b)!==was[i]||covered(b))"));
  assert.ok(src.indexOf('!covered(block)') < src.indexOf('ChatExportWidgetFreeze.take(block'));
});

// 2026-12-04 (1.3.42): three clocks in a card's grid had only their name in the export.
test('a widget of ChatGPT inside a card is found by its way down the card and stands in the HTML export as the page drew it', async () => {
  globalThis.marked = require('../extension/marked.umd.js');
  const R = require('../extension/dil-render.js');
  const clock = id => ({type:'native-widget', props:{id, name:'Clock'}, children:[]});
  const grid = {type:'grid', props:{columns:2}, children:[{type:'grid-item', props:{}, children:[{type:'Fragment', props:{}, children:[clock('a1')]}]}, 'loose text', {type:'grid-item', props:{}, children:[clock('b2')]}]};
  const found = R.innerWidgets(grid);
  assert.deepEqual(found.map(w => [w.node.props.id, w.path]), [['a1', [[0, 2], [0, 1]]], ['b2', [[1, 2], [0, 1]]]]);
  assert.deepEqual(R.innerWidgets(clock('x')), []);
  assert.equal(R.operated(grid), false);
  assert.equal(R.operated({type:'col', props:{}, children:[grid, {type:'button', props:{}, children:['Go']}]}), true);
  const kept = id => `<div class="fz"><template shadowrootmode="open"><style></style><b>${id}</b></template></div>`;
  const html = R.toHtml(grid, {live:true, native:n => n.props.id === 'a1' ? kept('a1') : null});
  assert.ok(html.includes(kept('a1')));
  assert.equal((html.match(/class="caption"/g) || []).length, 1);
  const src = fs.readFileSync(require('node:path').join(__dirname, '../extension/html-export.js'), 'utf8');
  assert.ok(src.includes("inner.length + charts.length && inner.every(keptWidget) && charts.every(c => keptCharts.get(c)) && !R.operated(seg.tree)"));
});

// 2026-12-04 (1.3.43): a score board was not found where the answer held one part more than the page had elements.
test('the parts of an answer are matched to the page by their kind when the two counts differ; a widget is what is left between its neighbours', () => {
  const src = fs.readFileSync(require('node:path').join(__dirname, '../extension/fast-content.js'), 'utf8');
  const code = src.slice(src.indexOf('const INLINE_PARTS='), src.indexOf('const widgetEls='));
  const placeTops = new Function(`${code};return placeTops;`)();
  const page = kinds => {const dom = new JSDOM(`<div id="r">${kinds.map((k, i) => k.endsWith(':inline') ? `<span id="k${i}" data-d-component="${k.split(':')[0]}" data-d-inline=""></span>` : `<div id="k${i}" data-d-component="${k}"></div>`).join('')}</div>`);return dom.window.document.getElementById('r');};
  const tops = types => types.map(type => ({type, widget:type === 'native-widget'}));
  const ids = els => els.map(el => el ? el.id : null);
  // The same count: by place, whatever the kinds.
  assert.deepEqual(ids(placeTops(page(['title', 'card', 'text']), tops(['title', 'native-widget', 'text']))), ['k0', 'k1', 'k2']);
  // The answer has a source mark and a link of its own that the page has put inside a paragraph.
  const a = placeTops(page(['title', 'text', 'card', 'table', 'text:inline', 'text', 'list', 'text']), tops(['title', 'text', 'native-widget', 'table', 'cite', 'text', 'list', 'cite', 'text', 'link']));
  assert.equal(a[2].id, 'k2');assert.equal(a[3].id, 'k3');
  // Two widgets side by side, and one element too many somewhere else.
  const b = placeTops(page(['title', 'col', 'card', 'text', 'table', 'text']), tops(['title', 'native-widget', 'native-widget', 'text', 'table']));
  assert.deepEqual([b[1].id, b[2].id], ['k1', 'k2']);
  // Not as many elements left as widgets, or a part of another kind unplaced beside it: not found.
  assert.equal(placeTops(page(['title', 'card', 'card', 'text', 'x']), tops(['title', 'native-widget', 'text']))[1], null);
  assert.equal(placeTops(page(['title', 'card', 'text', 'x', 'y']), tops(['title', 'grid', 'native-widget', 'text']))[2], null);
});

test('labels: a kept pie gets a label on each slice, only when the slices are the rows', () => {
  const {labels} = require('../extension/widget-freeze.js'), render = require('../extension/dil-render.js');
  // The slices as ChatGPT draws them (2026-12-05): from the top, clockwise, in the order of the rows.
  const slice = (fill, d) => `<path cx="384" cy="197" fill="${fill}" stroke-width="2" d="${d}"></path>`;
  const drawn = slice('#6bc67f', 'M 384,47.24\n A 149.76,149.76,0,\n 0,1,\n 384.1513,346.7599 L 384.0776,273.8 A 76.8,76.8,0, 0,0, 384,120.2 Z')
    + slice('#ef8b57', 'M 382.8444,346.7555 A 149.76,149.76,0, 0,1, 238.0027,163.6407 L 309.1296,179.8927 A 76.8,76.8,0, 0,0, 383.4074,273.7977 Z')
    + slice('#f8d45d', 'M 238.2994,162.3679 A 149.76,149.76,0, 0,1, 382.6931,47.2457 L 383.3298,120.2029 A 76.8,76.8,0, 0,0, 309.2817,179.24 Z');
  const kept = `<div class="fz"><template shadowrootmode="open"><style>:host{all:initial}</style><svg cx="50%" width="768" height="432" viewBox="0 0 768 432"><g>${drawn}</g></svg></template></div>`;
  const pie = rows => render.chartLabels({type:'pie-chart', props:{xAxis:'channel', series:[{dataKey:'revenue', label:'收入', valueSuffix:' 万'}], data:rows}});
  const tips = pie([{channel:'线上', revenue:650}, {channel:'门店', revenue:370}, {channel:'批发 <b>', revenue:275}]);
  assert.equal(tips.pie, true);assert.deepEqual(tips.items[1], {title:'', share:370, lines:[{text:'门店', value:'370 万'}]});
  const out = labels(kept, tips.items, {pie:true});
  assert.equal((out.match(/<g class="x-hv"><path d="M /g) || []).length, 3, 'each slice has its own place to point at');
  assert.match(out, /<circle cx="16" cy="16" r="4" fill="#ef8b57"><\/circle><text x="26" y="20">门店<tspan class="x-v" dx="10">370 万<\/tspan>/);
  assert.match(out, /批发 &lt;b&gt;/);assert.match(out, /\.x-hv>rect,\.x-hv>path\{fill:transparent\}/);
  // The first slice is the right half: its label stands to its right, inside the drawing.
  assert.match(out, /<g class="x-hv"><path d="M 384,47\.24[^"]*"><\/path><g class="x-lb"><g transform="translate\(508\.3 /);
  // Rows in another order than the slices, a row too few, or no numbers: the drawing is left as it is.
  assert.equal(labels(kept, pie([{channel:'门店', revenue:370}, {channel:'线上', revenue:650}, {channel:'批发', revenue:275}]).items, {pie:true}), kept);
  assert.equal(labels(kept, tips.items.slice(0, 2), {pie:true}), kept);
  assert.equal(labels(kept, tips.items.map(i => ({...i, share:NaN})), {pie:true}), kept);
  assert.equal(labels(out, tips.items, {pie:true}), out);
});

test('a map whose answer is not in the page is read from the iframe with the rest, and used when the page has none', () => {
  const src = fs.readFileSync('extension/fast-content.js', 'utf8');
  // Wanted: only the maps the page does not have now; they count in the search and keep the iframe open.
  assert.ok(src.includes("filter(([id,n])=>n&&onScreen(mapCanvases(id)).length<n));"));
  assert.ok(src.includes("if((!total&&!mapNeed)||moved()){searched();return shots;}"));
  assert.ok(src.includes("const wanted=()=>(count()<total||mapGot()<mapNeed)&&!hidden()&&!skipped&&!moved()&&!stopped.aborted;"));
  assert.ok(src.includes("()=>count()>=total&&mapGot()>=mapNeed,pending,()=>skipped||moved()||stopped.aborted,told,mapWant)"));
  // Read in the iframe by the same reader as on the page, kept only when every map of the answer was drawn.
  assert.ok(src.includes("const found=all(mapCanvases(id));if(found.length<n)continue;const got=await mapShots(found);if(got.filter(Boolean).length<n)continue;"));
  // Not at first sight (its ground alone, no streets yet): once its pictures have stayed the same for 2 s, or 8 s after it was first seen.
  assert.ok(src.includes("if(!w||w.sig!==sig){mapWait.set(id,{sig,since:at,first:w?.first??at});if(!w||at-w.first<8000)continue;}else if(at-w.since<2000)continue;"));
  // The page's own map first; the iframe's where the page has none.
  assert.ok(src.includes("for(const [k,index] of order.entries()){const blob=shots[k]||kept[k];"));
  assert.ok(src.includes("shotSkipped=false;quietStatus='';shotRun='';mapKept.clear();"), 'nothing is carried over from the export before');
});
