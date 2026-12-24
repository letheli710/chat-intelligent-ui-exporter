// Obsidian's Markdown: cards as HTML, picture widths, search pictures in a row, PDFs in the note. The
// card HTML itself needs a browser's layout (scripts/card-html-check.cjs draws the fixtures' cards in
// Chrome); here the finished block, its checks and every fallback are tested, and generic Markdown.
const test = require('./private-fixtures.cjs'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const {JSDOM} = require('../scripts/i18n-env.cjs');
const MarkdownIt = require('markdown-it');
const card = require('../extension/card-html.js'), api = require('../extension/fast-text.js');
const {runExport} = require('../scripts/edge-harness.cjs');
const {DOMParser} = new JSDOM('').window;
const ch = c => String.fromCharCode(c), mark = (kind, n = '') => ch(0xe000) + kind + n + ch(0xe001);

// A picture-list card: one AsyncImage + bold title + body text per row.
function rawCard(extra = '') {
  const J = JSON.stringify, rows = ['甲', '乙'];
  const code = `DIL.render(__dil.jsx(()=>__dil.jsx("box",{gap:3},${rows.map((t, i) => `__dil.jsx("row",{gap:3},__dil.jsx(AsyncImage,{"__resolutionId":"r${i}"}),__dil.jsx("box",null,__dil.jsx("text",null,__dil.jsx("bold",null,${J(t)})),__dil.jsx("text",null,"说明")))`).join(',')}${extra})))`;
  const componentResults = Object.fromEntries(rows.map((r, i) => [`r${i}`, {componentName:'AsyncImage', status:'resolved', state:{images:[{content_url:`https://cdn.example/${i}.jpg`, title:`pic${i}`}]}}]));
  const dil = {code, constants:{}, requiredComponents:['AsyncImage'], appData:{opGenui:{componentResults}}, fallbackMarkdown:'x'};
  return {conversation_id:'6ad0d397-0000-83e9-a872-c74862120096', title:'cards', current_node:'m', mapping:{m:{parent:null, children:[], message:{id:'m', author:{role:'assistant'}, content:{content_type:'text', parts:['x']}, metadata:{model_dil_v2:dil}}}}};
}
// What the sandbox would make of it: two pictures, a formula, a drawing with a gradient of its own.
const made = () => ({card:{
  html:`<div style="color:var(--text-normal,#0d0d0d);margin:12px 0">${[0, 1].map(n => `<a${mark('h', n)}><img src="${mark('i', n)}" alt="pic${n}" style="width:160px"/></a>`).join('')}<div>甲乙 ${mark('t', 0)}</div><svg viewBox="0 0 9 9"><defs><linearGradient id="${mark('p')}g"></linearGradient></defs><rect fill="url(#${mark('p')}g)" width="9" height="9"></rect></svg></div>`,
  images:[0, 1].map(n => ({src:`https://cdn.example/${n}.jpg`, alt:`pic${n}`})), tex:[{tex:'a<b', block:false}]}});
const obsidian = {mode:'obsidian'};// Obsidian's Markdown: saved to Obsidian (as a download in the harness)
const exportCard = (options = {}) => runExport(rawCard(options.extra), {...obsidian, searchImages:true, cardHtml:made, ...options});

test('a card in an Obsidian note is one line of HTML; its pictures open on a click, its formula and drawing are whole', async () => {
  const r = await exportCard();
  assert.deepEqual([r.errors, r.warnings], [[], []]);
  assert.deepEqual(r.manifest.cards, [{messageId:'m', card:1, layout:'html'}]);
  assert.equal(r.manifest.exportProfile.format, 'obsidian');
  const line = r.md.split('\n').filter(l => l.startsWith('<div'));
  assert.equal(line.length, 1);
  const tokens = new MarkdownIt({html:true}).parse(r.md, {}).filter(t => t.type === 'html_block');
  assert.equal(tokens.length, 1);assert.equal(tokens[0].content.trim(), line[0]);
  const doc = new JSDOM(line[0]).window.document, links = [...doc.querySelectorAll('a')], pics = [...doc.querySelectorAll('img')].map(i => i.getAttribute('src'));
  for (const p of pics) assert.ok(r.files.has(p), p);
  // Obsidian opens a saved file only from an internal link.
  assert.deepEqual(links.map(a => [a.className, a.getAttribute('data-href'), a.getAttribute('href')]), pics.map(p => ['internal-link', p, p]));
  assert.ok(doc.querySelector('math'), 'the formula is MathML');assert.match(doc.querySelector('math').outerHTML, /a[\s\S]*&lt;[\s\S]*b/);
  assert.match(line[0], /id="c1-g"[\s\S]*url\(#c1-g\)/, 'the ids in a drawing are the card\'s own');
  assert.ok(![...line[0]].some(c => c === ch(0xe000) || c === ch(0xe001)));
  assert.doesNotMatch(r.md, /card-m-1\.png|卡片文字/);
});

test('generic Markdown, and an Obsidian note without HTML, have the table as before', async () => {
  const generic = await exportCard({mode:'zip'});
  assert.equal(generic.manifest.cards[0].layout, 'table');assert.match(generic.md, /^\| \[!\[pic0\]\(assets\/card-m-1-pic1\.jpg\)\]/m);assert.doesNotMatch(generic.md, /<div|\|\d+\]\(/);
  assert.match(generic.md, /^format: Markdown$/m);assert.equal(generic.manifest.exportProfile.format, 'generic');
  const plain = await exportCard({storage:{'chatExport.exportKind':'"obsidian"', 'chatExport.obsidianFormat':'false'}, preview:true, mode:'zip'});
  assert.match(plain.preview, /^format: Obsidian Markdown$/m);assert.doesNotMatch(plain.preview, /<div/)
});

test('Obsidian Markdown without HTML: the card is the table (or its picture, sized), the note holds no HTML', async () => {
  const r = await exportCard({mode:'obsidian', storage:{'chatExport.obsidianFormat':'false'}});
  assert.equal(r.manifest.cards[0].layout, 'table');assert.doesNotMatch(r.md, /<div/);assert.match(r.md, /^format: Obsidian Markdown$/m);
  const pic = await exportCard({mode:'obsidian', storage:{'chatExport.obsidianFormat':'false'}, extra:',__dil.jsx("button",{label:"购买"},"购买")'});
  assert.equal(pic.manifest.cards[0].layout, 'png');assert.match(pic.md, /!\[交互卡片\|600\]\(assets\/card-m-1\.png\)/);assert.doesNotMatch(pic.md, /<div/);
});

test('a card that cannot be HTML falls back to the table or its picture, with the reason', async () => {
  const reason = async o => {const r = await exportCard(o), c = r.manifest.cards[0];return [c.layout, c.fallback || ''];};
  let [layout, why] = await reason({fault:'html'});
  assert.equal(layout, 'table');assert.equal(why, 'HTML 未通过校验，改用表格：测试：HTML 校验失败');
  [layout, why] = await reason({cardHtml:() => ({cardError:'words'})});
  assert.equal(layout, 'table');assert.match(why, /words/);
  [layout, why] = await reason({cardHtml:() => {const m = made();m.card.html = m.card.html.replace('甲乙', '<script>甲乙</script>');return m;}});
  assert.equal(layout, 'table');assert.match(why, /<script>/);
  // A card with a control has no HTML at all: that is not a failure.
  [layout, why] = await reason({extra:',__dil.jsx("button",{label:"购买"},"购买")', cardHtml:() => ({card:null})});
  assert.equal(layout, 'png');assert.equal(why, '');
  const r = await exportCard({extra:',__dil.jsx("button",{label:"购买"},"购买")', cardHtml:() => ({card:null})});
  assert.match(r.md, /!\[交互卡片\|600\]\(assets\/card-m-1\.png\)/, 'the picture keeps the card\'s width');
  // A picture that could not be saved.
  [layout, why] = await reason({cardHtml:() => {const m = made();m.card.images[1].src = 'https://cdn.example/gone.jpg';return m;}});
  assert.equal(layout, 'table');assert.match(why, /2 张图片未下载/);
});

test('cards that do something, and cards with a picture missing, have no HTML', () => {
  const T = (type, children = [], props = {}) => ({type, props, children});
  assert.equal(card.usable(T('card', [T('text', ['x']), T('chart')])), true);
  for (const type of ['button', 'slider', 'select', 'checkbox', 'input', 'popover', 'map-image', 'learning-image', '__chatgptClientDefinedWidget']) assert.equal(card.usable(T('card', [T('box', [T(type)])])), false, type);
  assert.equal(card.usable(T('image', [], {src:'https://a/', data:'data:image/png;base64,AA'})), true);
  assert.equal(card.usable(T('image', [], {src:'https://a/'})), false);
  assert.equal(card.usable(T('image', [], {src:'sandbox:/mnt/data/a.png', data:'data:image/png;base64,AA'})), false);
});

test('the check refuses each way a block can break or do more than show', () => {
  const block = inner => `<div style="margin:12px 0">${inner}</div>`, why = inner => card.check(block(inner), DOMParser)?.join(' ') ?? null;
  for (const ok of ['甲', '<a href="https://e.com/?a=1&amp;b=2">x</a>', '<a class="internal-link" data-href="assets/a.png" href="assets/a.png"><img src="assets/a.png" alt="x" style="width:10px"/></a>', '<pre style="margin:0">a&#10;b</pre>',
    '<svg viewBox="0 0 9 9"><path d="M0 0" fill="url(#c1-g)" style="stroke:var(--text-normal,#000)"></path></svg>', '<math><semantics><mrow><mi>x</mi></mrow><annotation encoding="application/x-tex">x</annotation></semantics></math>']) assert.equal(why(ok), null, ok);
  assert.deepEqual(card.check('<p>x</p>', DOMParser), ['noDiv']);
  assert.deepEqual(card.check(block('x') + block('y'), DOMParser), ['noDiv']);
  assert.deepEqual(card.check(block('</div><div>'), DOMParser), ['noDiv']);
  for (const c of [10, 13, 0, 0x2028, 0x2029, 0xe000]) assert.deepEqual(card.check(block(`a${ch(c)}b`), DOMParser), ['blank'], String(c));
  assert.equal(card.check(block('长'.repeat(210000)), DOMParser)[0], 'long');
  for (const tag of ['script', 'iframe', 'style', 'form', 'input', 'video', 'object', 'h1', 'p', 'b']) assert.equal(why(`<${tag}></${tag}>`), `tag ${tag}`);
  assert.equal(why('<svg><foreignObject></foreignObject></svg>'), 'tag foreignobject');
  assert.equal(why('<svg><image href="https://e.com/a.png"></image></svg>'), 'tag image');
  for (const [bad, name] of [['<div onclick="x">', 'onclick'], ['<span class="x">', 'class'], ['<div id="x">', 'id'], ['<a href="javascript:alert(1)">', 'href'], ['<a href="data:text/html,x">', 'href'], ['<a href="assets/a.png">', 'href'],
    ['<a class="internal-link" data-href="../../x.md" href="../../x.md">', 'data-href'], ['<a class="internal-link" data-href="obsidian://x" href="obsidian://x">', 'data-href'], ['<a class="tag" href="https://e.com/">', 'class'],
    ['<img src="https://e.com/a.png" alt="">', 'src'], ['<img src="data:image/png;base64,AA" alt="">', 'src'], ['<img src="assets/../../a.png" alt="">', 'src'], ['<img src="assets/a.png" alt="" onerror="x">', 'onerror'],
    ['<div style="background:url(https://e.com/a.png)">', 'style'], ['<div style="position:fixed">', 'style'], ['<svg><path fill="url(https://e.com/#a)"></path></svg>', 'fill'], ['<svg><use href="https://e.com/#a"></use></svg>', 'href'], ['<svg onload="x"></svg>', 'onload'],
    ['<math><mi href="https://e.com/">x</mi></math>', 'href'], ['<math><mi onclick="x">x</mi></math>', 'onclick']]) assert.equal(why(bad), `attr ${name}`, bad);
});

test('finishing a card: paths escaped, a formula without MathML shows its source, a picture missing stops it', () => {
  const c = {html:`<div style="margin:0"><img src="${mark('i', 0)}" alt=""/>${mark('t', 0)}</div>`, images:[{src:'s', alt:''}], tex:[{tex:'x_1 < $y$\n', block:true}]};
  assert.equal(card.finish(c, {picture:() => 'assets/a"b.png', math:() => '<math>\n <mi>$</mi>\n</math>'}), '<div style="margin:0"><img src="assets/a&#34;b.png" alt=""/><math> <mi>&#36;</mi> </math></div>');
  assert.equal(card.finish(c, {picture:() => 'assets/a.png', math:() => null}), '<div style="margin:0"><img src="assets/a.png" alt=""/><code>x&#95;1 &#60; &#36;y&#36; </code></div>');
  assert.throws(() => card.finish(c, {picture:() => null}), /picture/);
});

// Generic and Obsidian Markdown alike.
test('headings of an answer start at ### whatever level it used; the levels below follow', () => {
  const md = texts => api.markdown({title:'t', messages:texts.map((x, i) => ({id:String(i), role:'assistant', md:x}))}, new Set(texts.map((x, i) => String(i))), 'u', {polish:true}).split('\n').filter(l => /^#{2,}/.test(l)).slice(1);
  assert.deepEqual(md(['# A\n\n## B\n\n### C']), ['### A', '#### B', '##### C']);
  assert.deepEqual(md(['## A\n\n### B\n\n```\n# code\n```']), ['### A', '#### B', '# code'].slice(0, 2));
  assert.deepEqual(md(['### A\n\n#### B']), ['### A', '#### B']);
  assert.deepEqual(md(['#### A\n\n###### B']), ['### A', '##### B']);
  // One answer in several messages has one shift.
  assert.deepEqual(md(['### B', '## A']), ['#### B', '### A']);
});

test('a bar in a formula in a table is \\vert or \\Vert; formulas and bars elsewhere stay as written', () => {
  const md = text => api.markdown({title:'t', messages:[{id:'a', role:'assistant', md:text}]}, new Set(['a']), 'u', {polish:true}).split('\n').slice(-text.split('\n').length - 1).join('\n');
  const out = md('| a | b |\n| --- | --- |\n| $\\|x\\|<1$ | a \\| b, $5 \\| $6 |\n| $\\\\|A\\\\|_2$ | `x \\| y` |\n\n$|x|$ and $\\|x\\|$');
  assert.ok(out.includes('| $\\vert x\\vert <1$ | a \\| b, $5 \\| $6 |'), out);
  assert.ok(out.includes('| $\\Vert A\\Vert _2$ | `x \\| y` |'), out);
  assert.ok(out.includes('$|x|$ and $\\|x\\|$'), out);
});

const fixture = (dir, name) => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', dir, `${name}.raw.json`), 'utf8'));
test('search pictures (其余放提示框): one large and two small in Obsidian with the rest folded, two pictures without HTML', async () => {
  for (const name of ['GENUI-L2', 'PF-TRAVEL']) {
    const raw = fixture(name === 'PF-TRAVEL' ? 'prefabs-2026-12' : 'genui-2026-12', name), box = {'chatExport.gallery':'"box"'}, [plain, obs] = await Promise.all([runExport(raw, {searchImages:true, storage:box}), runExport(raw, {searchImages:true, mode:'obsidian', storage:{...box}})]);
    assert.deepEqual(obs.errors, [], name);
    for (const [, p] of obs.md.matchAll(/\]\(((?:assets|files)\/[^)#\s]+)/g)) assert.ok(obs.files.has(p), `${name}: ${p}`);
    assert.match(plain.md, /\]\(assets\/strip-/, name);assert.doesNotMatch(obs.md, /assets\/strip-/, name);
    // One line of HTML on its own, each picture opening its original.
    const lines = obs.md.split('\n'), at = lines.findIndex(l => l.includes('aspect-ratio:1.82'));
    assert.equal(lines[at - 1], '', name);assert.equal(lines[at + 1], '', name);
    const doc = new DOMParser().parseFromString(lines[at], 'text/html');
    assert.equal(doc.body.children.length, 1, name);
    const links = [...doc.querySelectorAll('a.internal-link')];
    const all = {'GENUI-L2':12, 'PF-TRAVEL':9}[name];assert.equal(links.length, all, name);
    for (const a of links) {assert.ok(obs.files.has(a.dataset.href), name);assert.equal(a.querySelector('img').getAttribute('src'), a.dataset.href);}
    assert.equal(doc.querySelectorAll('details a').length, all - 3, name);assert.equal(doc.querySelector('summary').textContent, `其余 ${all - 3} 张`, name);
    assert.equal(doc.querySelector('a>span').textContent, String(all), name);
    // Obsidian without HTML (卡片用 HTML off): the three as one picture, the others as another, folded.
    const plainObs = await runExport(raw, {searchImages:true, mode:'obsidian', storage:{...box, 'chatExport.obsidianFormat':'false'}});
    assert.doesNotMatch(plainObs.md, /<(div|a|details|img)/, name);
    assert.ok(plainObs.md.includes(`\n\n> [!note]- 其余 ${all - 3} 张\n> ![搜索图片（${all - 3} 张）|700](assets/strip-`), name);assert.match(plainObs.md, /!\[搜索图片（3 张）\|700\]\(assets\/strip-/, name);
  }
});

const say = (id, parent, role, text, metadata = {}, parts = [text]) => ({parent, children:[], message:{id, author:{role}, recipient:'all', content:{content_type:parts.length > 1 ? 'multimodal_text' : 'text', parts}, metadata}});
test('a ChatGPT animation with its picture has one line under it; without one it keeps its words', async () => {
  const ref = words => ({type:'client_defined_widget', category:'learning_block', data:{content:'F=kx', encoded_content:Buffer.from('F=kx').toString('base64'), matched_type:'HOOKES_LAW', server_learning_block_version:3, widget_type:'learning_viz', locale:'zh-CN'}, matched_text:words, refs:[], alt:null});
  const a = ref('First spring demo.'), b = ref('Second spring demo.');
  const raw = {conversation_id:'c1', title:'动画', current_node:'m1', mapping:{q:say('q', null, 'user', '讲讲'), m1:say('m1', 'q', 'assistant', `第一段\n\n${a.matched_text}\n\n第二段\n\n${b.matched_text}\n\n第三段`, {content_references:[a, b]})}};
  // The first is still a preview on the page, the second drawn (640 wide, at twice its size).
  const setup = w => {w.HTMLImageElement.prototype.decode = async () => {};
    w.document.body.insertAdjacentHTML('beforeend', '<div data-dil-message-id="m1"><div data-learning-block="true" data-conversation-learning-type="HOOKES_LAW" data-learning-block-pending="true"></div><div data-learning-block="true" data-conversation-learning-type="HOOKES_LAW"></div></div>');
    for (const el of w.document.querySelectorAll('[data-learning-block]')) el.getBoundingClientRect = () => ({width:600, height:200, top:0, bottom:200, left:0, right:600});};
  const name = '🎞 ChatGPT 原生演示：Hookes Law';
  for (const [options, image, gap] of [[{}, '![ChatGPT 原生演示：Hookes Law]', '\n\n'], [obsidian, '![ChatGPT 原生演示：Hookes Law|320]', '\n']]) {
    const r = await runExport(raw, {link:'none', setup, ...options}), first = r.md.slice(r.md.indexOf('第一段'), r.md.indexOf('第二段')), second = r.md.slice(r.md.indexOf('第二段'));
    assert.match(first, /First spring demo\./);assert.ok(first.includes(`\n${name}\n`), first);
    assert.equal(second.split('第三段')[0].replace(/assets\/learning-[\w-]+\.png/, 'P').trim(), `第二段\n\n${image}(P)${gap}*${name}*`);
  }
});

test('a PDF can be read in an Obsidian note, folded under its link', async () => {
  const raw = fixture('pro-2026-10', 'PRO-03'), [plain, obs] = await Promise.all([runExport(raw), runExport(raw, obsidian)]);
  const embeds = [...obs.md.matchAll(/\n\n> \[!note\]- [^\n]+\n> !\[\]\((files\/[^)#]+\.pdf)#height=600\)/g)].map(x => x[1]);
  assert.ok(embeds.length && embeds.every(p => obs.files.has(p)), embeds.join());assert.doesNotMatch(plain.md, /#height/);
});

test('uploaded pictures stand side by side, sized; generic Markdown keeps them as they were', async () => {
  const pic = n => ({content_type:'image_asset_pointer', asset_pointer:`sediment://file_up${n}`, width:640, height:480});
  const raw = {conversation_id:'c1', title:'t', current_node:'m', mapping:{q:say('q', null, 'user', '', {}, [pic(1), pic(2), '看这两张图']), m:say('m', 'q', 'assistant', '好')}};
  const [plain, obs] = await Promise.all([runExport(raw), runExport(raw, obsidian)]);
  assert.equal(obs.md.match(/^!\[[^\]\n]*\|200\]\(assets\/[^)]+\) !\[[^\]\n]*\|200\]\(assets\/[^)]+\)$/m)?.length, 1, obs.md);
  assert.doesNotMatch(plain.md, /\|\d+\]\(/);
});

// Obsidian (1.3.111): pictures the image tool made in one answer stand side by side, three to a row at most; a plot does not.
test('pictures ChatGPT made stand side by side in Obsidian, three to a row; other styles keep one under another', async () => {
  const made = n => ({content_type:'image_asset_pointer', asset_pointer:`sediment://file_mk${n}`, width:1024, height:1024, metadata:{generation:{gen_id:`g${n}`}}});
  const raw = {conversation_id:'c2', title:'t', current_node:'m', mapping:{q:say('q', null, 'user', '画四张'), m:say('m', 'q', 'tool', '', {}, [made(1), made(2), made(3), made(4)])}};
  const [plain, obs] = await Promise.all([runExport(raw), runExport(raw, obsidian)]);
  const rows = obs.md.split('\n').filter(l => /^!\[/.test(l));
  assert.equal(rows.length, 2, obs.md);assert.equal(rows.every(l => l.match(/!\[/g).length === 2), true, obs.md);
  for (const w of rows.join(' ').match(/\|(\d+)\]/g).map(x => +x.slice(1, -1))) assert.ok(w <= 380, obs.md);
  assert.equal(plain.md.split('\n').filter(l => /^!\[/.test(l)).length, 4);
});

// A plain answer (no card): a group of pictures and a chart, which its text holds only as markers.
const groupRef = (n, layout, k = 0) => ({type:'image_group', layout, matched_text:`\uE200image_group\uE202${layout}${n}${k}\uE201`, images:Array.from({length:n}, (_, i) => ({image_result:{content_url:`https://images.openai.com/${k}/p${i}?a=1&b=$2`, title:`图 "${i}" <b>`}}))});
const chartRef = {type:'client_defined_widget', category:'visualization', alt:'', matched_text:'\uE200genui\uE202{"c":1}\uE201', data:{widget_type:'charts_widget_v2', content:{chartType:'bar', layout:'vertical', meta:{title:'多边形数量', footer:'口径不完全一致。'}, xKey:'character', series:[{dataKey:'polygons', label:'面数'}], data:[{character:'Snake', polygons:14000}, {character:'Drake', polygons:26584}]}}};
const plainRaw = (refs, text = refs.map((r, i) => `第 ${i} 段\n\n${r.matched_text}`).join('\n\n') + '\n\n完') => ({conversation_id:'c', title:'t', current_node:'a', mapping:{r:{id:'r', parent:null, children:['a'], message:null}, a:{id:'a', parent:'r', children:[], message:{id:'a', author:{role:'assistant'}, recipient:'all', content:{content_type:'text', parts:[text]}, metadata:{content_references:refs}}}}});
const drawnChart = s => ({card:{html:`<div style="margin:12px 0"><svg viewBox="0 0 9 9"><g id="${mark('p')}g"><rect width="4" height="2"/></g></svg></div>`, images:[], tex:[]}});
const htmlBlocks = md => new MarkdownIt({html:true}).parse(md, {}).filter(t => t.type === 'html_block').map(t => t.content.trim());

test('a plain answer in an Obsidian note: its groups of pictures and its chart are HTML, each one line of its own', async () => {
  const r = await runExport(plainRaw([groupRef(3, 'carousel', 1), groupRef(5, 'bento', 2), groupRef(1, 'carousel', 3), chartRef]), {...obsidian, cardHtml:drawnChart});
  assert.deepEqual(r.errors, []);
  const blocks = htmlBlocks(r.md);assert.equal(blocks.length, 3);assert.ok(blocks.every(b => !b.includes('\n')));
  const [row, bento] = blocks.map(b => new JSDOM(b).window.document);
  const srcs = d => [...d.querySelectorAll('img')].map(i => i.getAttribute('src'));
  assert.deepEqual(srcs(row), [0, 1, 2].map(i => `https://images.openai.com/1/p${i}?a=1&b=$2`));assert.equal(row.querySelector('img').alt, '图 "0" <b>');
  assert.equal(srcs(bento).length, 5);assert.equal(bento.querySelectorAll('details img').length, 2);assert.equal(bento.querySelector('summary').textContent, '其余 2 张');
  assert.deepEqual([...bento.querySelectorAll('a')].map(a => a.getAttribute('href')), srcs(bento));
  assert.match(r.md, /!\[图 "0" <b>\|480\]\(https:/, 'one picture alone needs no HTML');
  assert.match(blocks[2], /id="c1-g"/);assert.doesNotMatch(r.md, /\| Snake|[\uE000-\uF8FF]/);
  assert.deepEqual(r.manifest.cards, [{messageId:'a', card:1, layout:'html'}]);
  assert.match(r.md, /\n\n完/);
});

test('the same answer without HTML keeps the pictures and the chart\'s table; generic Markdown has no widths', async () => {
  const raw = () => plainRaw([groupRef(3, 'carousel'), chartRef]);
  const plain = await runExport(raw(), {mode:'obsidian', storage:{'chatExport.obsidianFormat':'false'}, cardHtml:drawnChart}), generic = await runExport(raw(), {cardHtml:drawnChart}), basic = await runExport(raw(), {storage:{chatExportProfile:'basic'}, cardHtml:drawnChart});
  for (const r of [plain, generic, basic]) {assert.deepEqual(htmlBlocks(r.md), []);assert.match(r.md, /\| Drake \| 26584 \|/);assert.match(r.md, /口径不完全一致。/);assert.equal(r.md.match(/https:\/\/images\.openai\.com/g).length, 3);}
  assert.equal(plain.md.match(/\|225\]\(/g).length, 3, 'three in a row fit a note 700 wide');for (const r of [generic, basic]) assert.doesNotMatch(r.md, /\|\d+\]\(/);
  // Not drawn, or refused by the check: the table, and the reason in the manifest.
  for (const bad of [() => ({cardError:'words'}), () => ({card:{html:'<div style="x"><script>1</script></div>', images:[], tex:[]}})]) {
    const r = await runExport(plainRaw([chartRef]), {...obsidian, cardHtml:bad});
    assert.equal(r.manifest.cards[0].layout, 'text');assert.ok(r.manifest.cards[0].fallback);assert.match(r.md, /\| Drake \| 26584 \|/);}
});

test('a chart whose bars run across has the names down the side, every one, and a long one cut short', () => {
  const R = require('../extension/dil-render.js'), name = '一个特别长的名字'.repeat(6);
  const draw = (layout, rows) => R.toHtml(R.evaluate({code:'x', contentReferences:[{...chartRef, data:{...chartRef.data, content:{...chartRef.data.content, layout, data:rows}}}], clientDefinedWidgets:{w:{refIndex:0}}}, (c, s) => s.DIL.render(s.__dil.jsx('__chatgptClientDefinedWidget', {invocationId:'w'}))));
  const rows = [...Array.from({length:20}, (_, i) => ({character:`角色 ${i}`, polygons:i * 100})), {character:name, polygons:-300}], svg = new JSDOM(draw('vertical', rows)).window.document.querySelector('svg');
  const words = [...svg.querySelectorAll('text')].map(t => t.textContent);for (let i = 0; i < 20; i++) assert.ok(words.includes(`角色 ${i}`));
  assert.ok(words.some(w => /^一个特别.*…$/.test(w)));
  const bars = [...svg.querySelectorAll('rect')].slice(0, 21), [, , W, H] = svg.getAttribute('viewBox').split(' ').map(Number);
  for (const b of bars) {const [x, y, w, h] = ['x', 'y', 'width', 'height'].map(k => Number(b.getAttribute(k)));assert.ok(x >= 0 && x + w <= W && y + h <= H && w > 0);}
  assert.equal(new JSDOM(draw('horizontal', rows)).window.document.querySelector('svg').getAttribute('viewBox'), '0 0 752 400');
});
