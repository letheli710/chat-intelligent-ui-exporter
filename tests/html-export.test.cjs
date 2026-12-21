const {test, needPrivate} = require('./private-fixtures.cjs');const assert = require('node:assert/strict');const fs = require('node:fs');const vm = require('node:vm');
const {JSDOM} = require('../scripts/i18n-env.cjs');
const render = require('../extension/dil-render');
const {runExport, runtimeOf, dataOf} = require('../scripts/edge-harness.cjs');
const {checkFixture, fixtures, missingLines, exerciseCard} = require('../scripts/html-check.cjs');
// The whole-conversation HTML export (html-export.js), checked offline with the real panel code.
const load = n => JSON.parse(fs.readFileSync(`tests/fixtures/edge-2026-10/EDGE-${n}.raw.json`, 'utf8'));
const page = html => new JSDOM(html).window.document;
const exec = (code, scope) => vm.runInNewContext(code, {...scope}, {timeout:3000});

test('html-check passes on a spread of fixtures (cards, AppBlocks, map, lab cards)', async () => {
  for (const name of ['EDGE-01', 'EDGE-04', 'EDGE-05', 'EDGE-09', 'PRO-09', 'lab-survey']) {
    const r = await checkFixture(needPrivate(fixtures().find(f => f.name === name), `tests/fixtures/${name}`));
    assert.deepEqual(r.errors, [], name);
  }
});
test('the check notices missing text, and a card whose controls do nothing', async () => {
  const md = '# T\n\n来源：https://chatgpt.com/c/x\n\n## ChatGPT\n\n第一行文字\n\n| 甲 | 乙 |\n| --- | --- |\n| 一 | $x^2$ |';
  assert.deepEqual(missingLines(md, 'T 来源：https://chatgpt.com/c/x ChatGPT 第一行文字 甲 乙 一 x^2'), []);
  assert.equal(missingLines(md, 'T 来源：https://chatgpt.com/c/x ChatGPT 甲 乙 一 x^2').length, 1);
  assert.equal(missingLines(md, 'T 来源：https://chatgpt.com/c/x ChatGPT 第一行文字 甲 乙 一').length, 1);
  const dead = {code:'DIL.render(__dil.jsx("card",null,__dil.jsx("button",{"onClick":()=>{}},"无效按钮")))'};
  const runtime = render.source();
  assert.equal((await exerciseCard(runtime, {frame:0, card:0, dil:dead})).ok, false);
  const broken = await exerciseCard(runtime, {frame:0, card:0, dil:{code:'throw Error("坏程序")'}});
  assert.match(broken.error, /坏程序/);
});
test('EDGE-01: the live card starts at its default state and its tab bar switches the content', async () => {
  const r = await runExport(load('01'), {html:'single'}), doc = page(r.html);
  const host = doc.querySelector('.card-host'), data = dataOf(doc);
  assert.match(host.querySelector('.card-static').textContent, /总览标签内容/);
  const dom = new JSDOM('<!doctype html><body><div id="root"></div>', {runScripts:'outside-only'}), w = dom.window, posted = [];
  w.eval(runtimeOf(doc));
  const m = data.messages[host.dataset.msg];
  w.ChatExportDilRender.mountLive({frame:0, card:0, dil:m.dil, images:m.images, blocks:m.blocks}, w.document, {postMessage:d => posted.push(d)});
  const root = w.document.getElementById('root');
  assert.match(root.textContent, /总览标签内容/);
  [...root.querySelectorAll('button.seg-opt')].find(b => b.textContent === '控件').click();
  await new Promise(r => setTimeout(r, 0));
  assert.match(root.textContent, /控件标签内容/);assert.doesNotMatch(root.textContent, /总览标签内容/);
  // The change is posted for the message's other cards; the slider keeps working too.
  assert.ok(posted.some(p => p.type === 'dil:state' && p.key === 'tab' && p.value === 'controls'));
  const slider = root.querySelector('input[type=range]');slider.value = '20';slider.dispatchEvent(new w.Event('input', {bubbles:true}));
  await new Promise(r => setTimeout(r, 0));
  assert.match(root.textContent, /滑块值：20/);
  assert.equal(root.querySelector('input[type=range]'), slider, 'the slider being dragged is kept, not rebuilt');
  w.close();
});
test('the two forms show the same page; the folder links its files, the single file inlines them', async () => {
  const raw = load('10'), [folder, single] = [await runExport(raw, {html:'folder'}), await runExport(raw, {html:'single'})];
  const text = d => {d.querySelectorAll('script,.meta').forEach(n => n.remove());return d.body.textContent;};
  assert.equal(text(page(folder.html)), text(page(single.html)));
  assert.match(folder.filename, /\.html\.zip$/);assert.match(single.filename, / - \d{4}-\d{2}-\d{2}\.html$/);
  assert.ok(folder.files.has('conversation.html'));assert.ok([...folder.files.keys()].some(k => k.startsWith('files/')));
  assert.doesNotMatch(single.html, /(?:src|href)="(?:assets|files)\//);
  assert.match(single.html, /href="data:[^"]+" download="data\.xlsx"/);
  assert.doesNotMatch(folder.html, /src="data:image\/png[^"]*" alt="[^"]*" loading/, 'prose pictures are files in the folder form');
});
test('EDGE-05: each AppBlock runs in a sandboxed srcdoc frame that reports its height', async () => {
  const doc = page((await runExport(load('05'), {html:'single'})).html), frames = [...doc.querySelectorAll('figure.appblock iframe.ab-frame')];
  assert.equal(frames.length, 3);
  for (const f of frames) {
    assert.equal(f.getAttribute('sandbox'), 'allow-scripts allow-popups allow-popups-to-escape-sandbox');
    assert.match(f.getAttribute('srcdoc'), /ab:size/);assert.match(f.getAttribute('srcdoc'), /tailwind-lite/);
  }
  assert.match(doc.querySelector('figure.appblock figcaption').textContent, /嵌入应用：应用A · 旋转动画/);
  assert.equal(doc.querySelectorAll('img.ab-poster').length, 3, 'previews kept for printing');
});
test('EDGE-09: the map keeps its places for the draggable map, the place list stays text', async () => {
  const doc = page((await runExport(load('09'), {html:'single'})).html), data = dataOf(doc);
  assert.equal(doc.querySelectorAll('figure.map').length, 1);
  assert.equal(data.maps, true);assert.equal(data.mapPlaces[0].length, 5);
  assert.ok(data.mapPlaces[0].every(p => typeof p.lat === 'number' && typeof p.lng === 'number' && p.name));
  assert.match(doc.querySelector('figure.map').textContent, /OpenStreetMap/);
  assert.match(doc.body.textContent, /Finjan Qahwa/);
  assert.equal(doc.querySelector('figure.map .map-load').textContent, '联网查看可拖动地图');
  const off = page((await runExport(load('09'), {html:'single', maps:false})).html);
  assert.equal(dataOf(off).maps, false);
  assert.equal(off.querySelector('figure.map .map-load'), null, 'with the option off the page never goes online');
});
test('EDGE-09: the page asks for no tile until the map button is clicked, and falls back to the picture', async () => {
  // Not packed, so that the page's data can be changed as text.
  const html = (await runExport(load('09'), {html:'single', storage:{'chatExport.htmlPack':'false'}})).html.replace('"maps":true', '"maps":true,"mapTimeout":60');
  const dom = new JSDOM(html, {runScripts:'dangerously', beforeParse:w => {w.TextDecoder = TextDecoder;}}), d = dom.window.document, tick = ms => new Promise(r => setTimeout(r, ms));
  const figure = d.querySelector('figure.map'), button = figure.querySelector('.map-load'), tiles = () => figure.querySelectorAll('.map-tiles img');
  assert.equal(tiles().length, 0, 'no network request when the page opens');
  // First tile fails: back to the picture at once, with a note and a retry.
  button.click();assert.ok(tiles().length > 0);assert.equal(button.textContent, '正在连接地图服务……');
  tiles()[0].dispatchEvent(new dom.window.Event('error'));
  assert.equal(figure.querySelector('.map-live'), null);assert.ok(!figure.classList.contains('map-online'));
  assert.equal(button.textContent, '重试联网地图');assert.match(figure.querySelector('.map-note').textContent, /地图服务连不上/);
  // No tile at all (a connection that hangs): the watchdog gives up (60 ms here, 4 s in a real page).
  button.click();await tick(120);
  assert.equal(figure.querySelector('.map-live'), null);assert.match(figure.querySelector('.map-note').textContent, /没有加载出地图图块/);
  // Tiles arrive: the map replaces the picture, and the same button returns to it.
  button.click();tiles()[0].dispatchEvent(new dom.window.Event('load'));
  assert.ok(figure.classList.contains('map-online'));assert.equal(button.textContent, '返回截图');assert.equal(figure.querySelector('.map-note').textContent, '');
  await tick(120);assert.ok(figure.querySelector('.map-live'), 'the watchdog is off once a tile has loaded');
  button.click();
  assert.equal(figure.querySelector('.map-live'), null);assert.ok(!figure.classList.contains('map-online'));assert.equal(button.textContent, '联网查看可拖动地图');
  dom.window.close();
});
test('formulas become MathML with their source kept; unreadable input is left to the caller', () => {
  const m = render.mathml(String.raw`\frac{a}{b}+\sum_{i=1}^{n} x_i`, true);
  assert.match(m, /^<math display="block"><semantics>/);assert.match(m, /<mfrac><mi>a<\/mi><mi>b<\/mi><\/mfrac>/);assert.match(m, /<munderover><mo largeop="true">∑<\/mo>/);
  assert.match(m, /<annotation encoding="application\/x-tex">\\frac\{a\}\{b\}\+\\sum_\{i=1\}\^\{n\} x_i<\/annotation>/);
  assert.match(render.mathml(String.raw`\begin{pmatrix}1&2\\3&4\end{pmatrix}`), /<mtable><mtr><mtd><mn>1<\/mn><\/mtd><mtd><mn>2<\/mn><\/mtd><\/mtr><mtr>/);
  assert.match(render.mathml(String.raw`a \rightarrow b`), /<mo>→<\/mo>/);
  assert.equal(render.mathml('a}b'), null);
});
test('prose HTML kept as is loses scripts, event attributes and script URLs; SVG stays', () => {
  const {sanitize} = require('../extension/html-export');
  const doc = new JSDOM('').window.document;
  const out = sanitize('<p onclick="x()">a<script>alert(1)</script><a href="javascript:alert(1)">b</a><iframe src="https://e.x"></iframe><svg viewBox="0 0 1 1"><circle r="1" onload="x()"/></svg><x-slot data-k="fake"></x-slot><img src="https://e.x/a.png"></p>', doc, 'real');
  assert.doesNotMatch(out, /<script|alert|onclick|onload|javascript:|<iframe|x-slot/);
  assert.match(out, /<svg viewBox="0 0 1 1"><circle r="1"><\/circle><\/svg>/);assert.match(out, /<img src="https:\/\/e\.x\/a\.png">/);
  // The frame leaves a notice in its place; the link keeps its text, marked, pointing at the explanation.
  assert.match(out, /<details class="fx-box"><summary>Removed: &lt;iframe&gt; — embedded page<\/summary>/);
  assert.match(out, /<a class="fx-inline" title="Removed: link address\.[^"]*" href="https:\/\/github\.com\/letheli710\/chat-intelligent-ui-exporter\/blob\/main\/docs\/html-filter\.md#links"[^>]*>b<\/a>/);
});
test('removed content that showed on the page leaves an English notice linking to its section; invisible parts go silently', () => {
  const {sanitize} = require('../extension/html-export');
  const doc = new JSDOM('').window.document;
  const notices = {iframe:'embedded-pages', object:'embedded-pages', embed:'embedded-pages', video:'media', audio:'media', canvas:'canvas', form:'forms', button:'forms', select:'forms', textarea:'forms', dialog:'forms'};
  for (const [tag, key] of Object.entries(notices)) {
    const out = sanitize(`<p>before</p>${tag === 'embed' ? '<embed src="CONTENT-OF-TAG.swf">' : `<${tag}>CONTENT-OF-TAG</${tag}>`}<p>after</p>`, doc, 'real');
    assert.match(out, new RegExp(`<summary>Removed: &lt;${tag}&gt; — [^<]+</summary><div class="why">[^<]+<a href="[^"]+#${key}" target="_blank" rel="noopener noreferrer">Learn more →</a>`), tag);
    assert.match(out, /<p>before<\/p>[\s\S]*<p>after<\/p>/, tag);assert.doesNotMatch(out, /CONTENT-OF-TAG/, tag);
  }
  for (const tag of ['script', 'style', 'template', 'noscript']) assert.equal(sanitize(`<p>a</p><${tag}>x</${tag}><p>b</p>`, doc, 'real'), '<p>a</p><p>b</p>', tag);
  // Inside SVG nothing is added, so the picture keeps its shape.
  assert.doesNotMatch(sanitize('<svg><title>t</title><a href="javascript:x()"><text>s</text></a></svg>', doc, 'real'), /fx-|Removed/);
  // Every section a notice links to is a heading in docs/html-filter.md (GitHub makes the anchor from it).
  const anchors = [...fs.readFileSync('docs/html-filter.md', 'utf8').matchAll(/^## (.+)$/gm)].map(m => m[1].toLowerCase().replace(/[^\w\- ]/g, '').replace(/ /g, '-'));
  for (const key of [...new Set(Object.values(notices)), 'links']) assert.ok(anchors.includes(key), key);
});
test('a code block keeps its own copy button and no "Removed" notice; a button written in the chat is still removed', async () => {
  const say = (id, role, text, parent, child) => ({parent, children:child ? [child] : [], message:{id, author:{role}, channel:'final', recipient:'all', content:{content_type:'text', parts:[text]}}});
  const raw = {conversation_id:'code', title:'code', current_node:'a', mapping:{u:say('u', 'user', 'print it', null, 'a'),
    a:say('a', 'assistant', 'Here:\n\n```python\nprint("hi")\n```\n\n<button>Click</button>', 'u', null)}};
  const html = (await runExport(raw, {html:'single', storage:{chatExportProseHtml:'keep'}})).html;
  const d = page(html), block = d.querySelector('.codeblock');
  assert.ok(block.querySelector('.code-head button.copy')?.getAttribute('aria-label'), 'the copy button is an icon that says what it is');
  assert.equal(block.querySelector('.fx-box'), null);
  assert.equal(d.querySelectorAll('.fx-box').length, 1, 'the chat\'s own <button> leaves its notice');
  assert.equal(d.querySelectorAll('button.copy').length, 1);
});
// 1.3.15: the page looks like ChatGPT's own. One made-up chat with a little of everything.
const chatOf = text => {
  const say = (id, role, text, parent, child) => ({parent, children:child ? [child] : [], message:{id, author:{role}, channel:'final', recipient:'all', content:{content_type:'text', parts:[text]}}});
  return {conversation_id:'look', title:'look', current_node:'a', mapping:{u:say('u', 'user', 'show me', null, 'a'), a:say('a', 'assistant', text, 'u', null)}};
};
const counter = n => ({
  type:'client_defined_widget', category:'app_block', name:'visualize', alt:null,
  matched_text:'\uE200visualize\uE202{"path":"/workspace/counter-' + n + '.html"}\uE201',
  data:{widget_type:'app_block', language:'html', variant:'inline', title:'Counter',
    content:'<button id="add">Add one</button><output>' + n + '</output><script>document.getElementById("add").onclick=()=>document.querySelector("output").value++;</script>'}
});
const withRefs = (text, ...refs) => {
  const chat = chatOf(text);chat.mapping.a.message.metadata = {content_references:refs};return chat;
};
for (const html of ['single', 'folder']) test('inline AppBlock in a plain reply stays between the paragraphs: ' + html, async () => {
  const ref = counter(0), chat = withRefs('Before\n\n' + ref.matched_text + '\n\nAfter', ref);
  const doc = page((await runExport(chat, {html})).html), box = doc.querySelector('.turn.assistant');
  const frames = box.querySelectorAll('figure.appblock iframe.ab-frame[srcdoc]');
  assert.equal(frames.length, 1);
  assert.equal(frames[0].getAttribute('sandbox'), 'allow-scripts allow-popups allow-popups-to-escape-sandbox');
  assert.match(frames[0].srcdoc, /ab:size/);assert.ok(frames[0].srcdoc.includes(ref.data.content));
  assert.equal(box.querySelectorAll('img.ab-poster').length, 1);
  assert.deepEqual([...box.querySelectorAll('p, iframe')].map(n => n.textContent.trim()), ['Before', '', 'After']);
  assert.equal(doc.querySelector('#add'), null);assert.doesNotMatch(box.textContent, /visualize|APPBLOCK/);
});
test('inline AppBlocks follow the text, even with identical titles and a repeated marker', async () => {
  const a = counter(1), b = counter(2), c = {...counter(3), matched_text:a.matched_text};
  const chat = withRefs(a.matched_text + b.matched_text + '\n\n' + c.matched_text, counter(4), b, a, c);
  const doc = page((await runExport(chat, {html:'folder'})).html);
  assert.deepEqual([...doc.querySelectorAll('.ab-frame')].map(f => f.srcdoc.match(/<output>(\d+)</)[1]), ['1','2','3']);
  const zip = await runExport(chat), links = [...zip.md.matchAll(/\]\((ui\/appblock-[^)]+\.html)\)/g)].map(m => m[1]);
  assert.equal(new Set(links).size, 3);assert.equal([...zip.files.keys()].filter(p => p.startsWith('ui/')).length, 3);
  links.forEach((path, i) => assert.ok(zip.files.get(path).includes(counter(i+1).data.content)));
  assert.equal([...zip.files.keys()].filter(p => /^assets\/appblock-.*\.png$/.test(p)).length, 3);
  const text = (await runExport(chat, {preview:true})).preview;
  assert.equal(text.match(/Counter/g).length, 3);assert.doesNotMatch(text + zip.md, /\0|APPBLOCK:|visualize|<script>/);
});
test('only matched inline AppBlocks in assistant prose reach the preview or the page', async () => {
  const code = counter(1), link = counter(2), other = counter(3), invalid = counter(4), missing = counter(5);
  const literal = counter(6), math = counter(7), raw = counter(8);
  other.data.widget_type = 'code_block';invalid.data.content = '   ';
  const text = ['visualize', '<button>demo</button>', '~~~html\n' + code.matched_text + '\n~~~', '`' + literal.matched_text + '`', '$$' + math.matched_text + '$$',
    '[' + link.matched_text + '](https://example.com)', other.matched_text, invalid.matched_text, 'Example: <code>' + raw.matched_text + '</code>',
    '> [!chatgpt-appblock] [demo](ui/appblock-a-ref-4.html)', 'CITE'].join('\n\n');
  const chat = withRefs(text, code, link, other, invalid, missing, literal, math, raw, {matched_text:'CITE', items:[{url:'https://example.org', attribution:'Source'}]});
  chat.mapping.u.message.metadata = {content_references:[missing]};chat.mapping.u.message.content.parts = [missing.matched_text];
  const seen = [], doc = page((await runExport(chat, {html:'single', appPreview:async b => {seen.push(b.title);return {};}})).html);
  assert.deepEqual(seen, []);assert.equal(doc.querySelector('.ab-frame'), null);
  assert.match(doc.querySelector('.turn.assistant').textContent, /visualize/);assert.ok(doc.querySelector('a[href^="https://example.org"]'));
});
for (const [name, template, order] of [
  ['a price before inline code', 'Price $5, example `$x={M}`'],
  ['code spans containing dollar signs', 'See `$$`.\n\n{M}\n\nClose `$$`.', ['See $$.', '', 'Close $$.']],
  ['an app after a price and code', 'Price $5, example `$x=3` then {M} and `abc`.', ['Price $5, example $x=3 then', '', 'and abc.']],
  ['a price and linked code', 'Price $5, see {M} then [`$HOME`](https://example.com).', ['Price $5, see', '', 'then $HOME.']],
  ['an indented display formula', ' $$\nx\n-\n{M}\n$$'],
  ['a formula in prose', 'See \\[{M}\\] here.']
]) test('inline AppBlock boundaries: ' + name, async () => {
  const ref = counter(0), text = template.replace('{M}', ref.matched_text), chat = withRefs(text, ref);
  const expected = order ? 1 : 0, example = text.includes('`$x=' + ref.matched_text);
  for (const html of ['single', 'folder', null]) {
    let calls = 0;
    const out = await runExport(chat, {html, appPreview:async () => {calls++;return {};}});
    assert.equal(calls, expected, 'sandbox previews');
    if (!html) {
      const files = [...out.files.keys()].filter(f => /^ui\/appblock-.*\.html$/.test(f));
      assert.equal(files.length, expected);
      for (const f of files) assert.ok(out.md.includes('](' + f + ')'));
      if (example) assert.ok(out.md.includes(text));
      continue;
    }
    const box = page(out.html).querySelector('.turn.assistant');
    assert.equal(box.querySelectorAll('iframe.ab-frame').length, expected);
    if (order) assert.deepEqual([...box.querySelectorAll('p, iframe')].map(n => n.textContent.trim()), order);
    if (example) assert.equal(box.querySelector('code')?.textContent, '$x=' + ref.matched_text);
  }
});
test('an inline AppBlock example leaves nearby formulas and prices alone', async () => {
  const ref = counter(0), api = require('../extension/fast-text');
  for (const [text, expected] of [
    ['Compare $5 and {M} then $10.', 1], ['Compare \\$5 and {M} then \\$10.', 1],
    ['Price $5, example `$x={M}` then {M} and `abc`.', 1],
    ['Price $5, see {M} then **`$HOME`**.', 1],
    ['See `\\[`.\n\n{M}\n\nClose `\\]`.', 1], ['$$\n{M}\n$$', 0], ['$x={M}$', 0], ['See \\({M}\\) here.', 0],
    ['$$\nx\n-\n{M}\n$$', 0], ['\\[\nx\n-\n{M}\n\\]', 0],
    ['   $$\nx\n-\n{M}\n$$', 0], [' \\[\nx\n-\n{M}\n\\]', 0], ['$$\nx\n-\n{M}\n$$。', 0],
    ['    $$\n    {M}\n    $$\n\n{M}', 1]
  ]) {
    const reply = api.parseTree(withRefs(text.replaceAll('{M}', ref.matched_text), ref)).messages.at(-1);
    assert.equal(reply.inlineApps?.length || 0, expected, text);
  }
  const mixed = 'See $x=\\text{`code`}+{M}$ and {M} then `x`.'.replaceAll('{M}', ref.matched_text);
  const inMath = {...ref, start_idx:mixed.indexOf(ref.matched_text)};
  assert.equal(api.parseTree(withRefs(mixed, inMath)).messages.at(-1).inlineApps, undefined);
  const after = counter(1), adjacent = ' $$\nx\n-\n' + ref.matched_text + '\n$$。 Next ' + after.matched_text;
  const reply = api.parseTree(withRefs(adjacent, ref, after)).messages.at(-1);
  assert.deepEqual(reply.inlineApps.map(b => b.content), [after.data.content]);
  const literals = 'Example `$x` and `$y=' + ref.matched_text + '`.';
  assert.ok(api.parseTree(withRefs(literals + '\n\n' + ref.matched_text, ref)).messages.at(-1).md.includes(literals));
  const example = withRefs('See $x=\\text{`hello`}$ and `' + ref.matched_text + '`.', ref);
  const box = page((await runExport(example, {html:'single'})).html).querySelector('.turn.assistant');
  assert.ok(box.querySelector('math'));assert.equal(box.querySelector('code').textContent, ref.matched_text);
});
test('editing earlier code keeps identical inline AppBlock markers in their original order', async () => {
  const a = counter(1), marker = a.matched_text, b = {...counter(2), matched_text:marker};
  const text = '~~~js\nx\n~~~\n\n' + marker + '\n\n' + marker;
  a.start_idx = text.indexOf(marker);b.start_idx = text.lastIndexOf(marker);
  // In the second edit the first marker moves exactly to the second marker's old offset.
  for (const [content, refs] of [['xyz', [b, a]], ['x'.repeat(marker.length + 3), [a, b]], [marker, [b, a]]]) {
    const chat = withRefs(text, ...refs);
    chat.mapping.a.message.metadata.code_blocks = {0:{edited:true, language:'js', content}};
    const box = page((await runExport(chat, {html:'single'})).html).querySelector('.turn.assistant');
    assert.equal(box.querySelector('pre code').textContent.trim(), content);
    assert.deepEqual([...box.querySelectorAll('.ab-frame')].map(f => f.srcdoc.match(/<output>(\d+)</)[1]), ['1','2']);
  }
});
test('inline AppBlock titles distinguish app-only replies in the sidebar', async () => {
  const first = counter(1), second = counter(2), unnamed = counter(3);second.data.title = 'Timer';delete unnamed.data.title;
  const chat = withRefs(first.matched_text, first);
  chat.mapping.a.children = ['b'];chat.current_node = 'b';
  chat.mapping.b = {parent:'a', children:[], message:{...withRefs(second.matched_text + '\n\n' + unnamed.matched_text, second, unnamed).mapping.a.message, id:'b'}};
  let summaries;
  await runExport(chat, {locale:'en', after(w) {
    const panel = w.document.querySelector('[data-archive-owned]').shadowRoot;
    summaries = [...panel.querySelectorAll('.smsg .mtx')].map(el => el.textContent);
  }});
  assert.deepEqual(summaries, ['show me', 'Embedded app: Counter', 'Embedded app: Timer Embedded app']);
});
test('an inline AppBlock uses the prose occurrence, never a copied link, code or token', async () => {
  const ref = counter(9), marker = ref.matched_text;
  const text = ['~~~\n' + marker + '\n~~~', '0', marker, 'ALT', '> [!chatgpt-appblock] [copy](ui/appblock-a-ref-1.html)'].join('\n\n');
  ref.start_idx = text.lastIndexOf(marker);ref.end_idx = ref.start_idx + marker.length;
  const chat = withRefs(text, {matched_text:'0', alt:'Start'}, ref, {matched_text:'ALT', alt:'\u0000APPBLOCK:ref-1\u0000'});
  const doc = page((await runExport(chat, {html:'single'})).html);
  assert.equal(doc.querySelectorAll('.ab-frame').length, 1);
  assert.equal(doc.querySelector('figure.appblock').previousElementSibling.textContent.trim(), 'Start');
  assert.ok(doc.querySelector('pre').textContent.includes(marker));
});
test('a failed inline AppBlock preview still leaves a working frame and a ZIP attachment', async () => {
  const ref = counter(8), chat = withRefs(ref.matched_text, ref), appPreview = async () => {throw Error('No picture');};
  const doc = page((await runExport(chat, {html:'single', appPreview})).html);
  assert.ok(doc.querySelector('.ab-frame').srcdoc.includes(ref.data.content));assert.equal(doc.querySelector('.ab-poster'), null);
  const zip = await runExport(chat, {appPreview, storage:{'chatExport.uiFolder':'false'}});
  assert.match(zip.md, /No picture/);
  assert.ok(zip.files.get(zip.md.match(/\]\((ui\/appblock-[^)]+\.html)\)/)[1]).includes(ref.data.content));
});
test('inline AppBlock parsing requires a structured HTML reference and a private marker', () => {
  const api = require('../extension/fast-text'), ref = counter(0);
  const parse = r => api.parseTree(withRefs(r.matched_text, r));
  for (const change of [{language:'js'}, {variant:'artifact'}, {content:null}, {content:{}}, {content_is_placeholder:true}, {content_type:'placeholder'}]) {
    assert.equal(parse({...ref, data:{...ref.data, ...change}}).messages.at(-1).inlineApps, undefined);
  }
  for (const change of [{type:'citation'}, {category:'other'}, {matched_text:'visualize'}, {matched_text:'[show](appblock:0)'}]) {
    assert.equal(parse({...ref, ...change}).messages.at(-1).inlineApps, undefined);
  }
  const chat = parse(ref), md = api.markdown(chat, ['a'], 'https://chatgpt.com/c/look');
  assert.equal(chat.messages.at(-1).dil, undefined);assert.match(md, /Counter/);assert.doesNotMatch(md, /\0|APPBLOCK:|<script>/);
});
test('a DIL AppBlock still follows the program even without a marker in the answer', async () => {
  const ref = counter(6), chat = withRefs('Fallback', counter(7), ref);
  chat.mapping.a.message.metadata.model_dil_v2 = {code:'DIL.render(__dil.jsx("__chatgptClientDefinedWidget",{invocationId:"w"}))',
    fallbackMarkdown:'Fallback', clientDefinedWidgets:{w:{refIndex:1}}};
  const frames = page((await runExport(chat, {html:'single'})).html).querySelectorAll('.ab-frame');
  assert.equal(frames.length, 1);assert.ok(frames[0].srcdoc.includes(ref.data.content));
});
test('a code block is titled with its language\'s name, has wrap and copy buttons, and Python, JavaScript and JSON are coloured', async () => {
  const source = 'def add(a, b):\n    return a + 1  # sum\n\nprint("x < y & z")';
  const d = page((await runExport(chatOf('```python\n' + source + '\n```\n\n```json\n{"k": 1, "on": true}\n```\n\n```haskell\nmain = pure ()\n```'), {html:'single'})).html);
  const [py, json, rust] = d.querySelectorAll('.codeblock');
  assert.deepEqual([...d.querySelectorAll('.code-head span')].map(n => n.textContent), ['Python', 'JSON', 'Haskell']);
  assert.equal(py.querySelector('code').textContent, source, 'the colours change no character of the code');
  assert.equal(py.querySelector('.tk-k').textContent, 'def');assert.equal(py.querySelector('.tk-s').textContent, '"x < y & z"');assert.equal(py.querySelector('.tk-m').textContent, '# sum');
  assert.deepEqual([...py.querySelectorAll('.tk-c')].map(n => n.textContent), ['return', '1']);
  assert.deepEqual([...json.querySelectorAll('.tk-p')].map(n => n.textContent), ['"k"', '"on"'], 'JSON keys');
  assert.equal(rust.querySelector('[class^=tk-]'), null, 'a language the scanner does not know stays one colour');
  for (const block of [py, json, rust]) assert.deepEqual([...block.querySelectorAll('.code-head button')].map(b => [b.className, !!b.getAttribute('aria-label'), b.dataset.tip === b.getAttribute('aria-label')]), [['cb-wrap', true, true], ['copy', true, true]]);
});
test('C++, Rust, shell, SQL and diffs are coloured too, and no character of the code changes', async () => {
  const blocks = {
    cpp:'#include <map>\nusing Index = std::map<std::string, int>; // names\nint main() { return 0x1F; }',
    rust:"pub fn parse<'a>(input: &'a str) -> Option<&'a str> { let c = 'x'; None }",
    bash:'#!/usr/bin/env bash\nDIR=`pwd`\necho "at $DIR" | grep -n at # find\nif [ -f "$1" ]; then cat $1; fi',
    sql:"select id from users WHERE name LIKE '%_x%' and n >= 10 -- all",
    diff:'diff --git a/x b/x\nindex 4ab..9dc 100644\n--- a/x\n+++ b/x\n@@ -1,2 +1,2 @@\n-old\n+new\n same'};
  const d = page((await runExport(chatOf(Object.entries(blocks).map(([k, v]) => '```' + k + '\n' + v + '\n```').join('\n\n')), {html:'single'})).html);
  const [cpp, rust, bash, sql, diff] = d.querySelectorAll('.codeblock'), of = (block, kind) => [...block.querySelectorAll('.tk-' + kind)].map(n => n.textContent);
  for (const [i, block] of [cpp, rust, bash, sql, diff].entries()) assert.equal(block.querySelector('code').textContent, Object.values(blocks)[i]);
  assert.deepEqual(of(cpp, 'x'), ['#include']);assert.deepEqual(of(cpp, 's'), [' <map>']);assert.deepEqual(of(cpp, 'm'), ['// names']);assert.deepEqual(of(cpp, 'c'), ['return', '0x1F']);
  assert.deepEqual(of(cpp, 'k').slice(0, 2), ['using', '=']);assert.ok(of(cpp, 'i').includes('std') && !of(cpp, 'p').length, 'std:: is a name, not a key');
  assert.deepEqual(of(rust, 's'), ["'x'"], 'a lifetime is not a string');assert.deepEqual(of(rust, 'k').slice(0, 2), ['pub', 'fn']);
  assert.deepEqual(of(bash, 'm'), ['#!/usr/bin/env bash', '# find']);assert.deepEqual(of(bash, 'i'), ['DIR', 'echo', 'grep', 'cat', '$1'], 'commands and variables, not their arguments');
  assert.deepEqual(of(bash, 'k'), ['=', '|', 'if', 'then', 'fi']);
  assert.deepEqual(of(sql, 'k'), ['select', 'from', 'WHERE', 'LIKE', 'and', '>=']);assert.deepEqual(of(sql, 's'), ["'%_x%'"]);assert.deepEqual(of(sql, 'm'), ['-- all']);
  assert.deepEqual(of(diff, 'd'), ['--- a/x', '-old']);assert.deepEqual(of(diff, 's'), ['+++ b/x', '+new']);assert.deepEqual(of(diff, 'p'), ['@@ -1,2 +1,2 @@']);assert.deepEqual(of(diff, 'i'), ['diff']);
});
test('a long code block scrolls inside itself on screen and is whole on paper', async () => {
  const html = (await runExport(chatOf('```js\nlet a = 1;\n```'), {html:'single'})).html;
  assert.match(html, /\.codeblock pre\{[^}]*overflow:auto;max-height:max\(260px,38vh\)/);
  assert.match(html, /@media print\{[^@]*\.codeblock pre\{max-height:none;overflow:visible\}/);
});
test('a chart the code interpreter drew sits in a card under its title (numbered when it has none); other pictures stay as they are', async () => {
  const d = page((await runExport(chatOf('Before\n\n![Chart from code: Sorting benchmark (8 runs)](https://example.com/a.png)\n\n![Chart from code](https://example.com/b.png)\n\n![A cat](https://example.com/c.png)'), {html:'single', locale:'en'})).html);
  const plots = [...d.querySelectorAll('.md figure.plot')];
  assert.deepEqual(plots.map(p => [p.querySelector('figcaption').textContent, p.querySelector('img').getAttribute('src'), p.parentElement.localName]), [['Sorting benchmark (8 runs)', 'https://example.com/a.png', 'div'], ['Chart from code 1', 'https://example.com/b.png', 'div']]);
  assert.equal(d.querySelector('.md img[alt="A cat"]').closest('figure'), null);assert.equal(d.querySelectorAll('.md p:empty').length, 0);
});
test('what the model says before it works is folded under "Worked for …", as on ChatGPT', async () => {
  const node = (id, parent, child, message) => ({parent, children:child ? [child] : [], message:{id, recipient:'all', ...message}});
  const text = (role, said, more = {}) => ({author:{role}, content:{content_type:'text', parts:[said]}, ...more});
  const chat = sec => ({conversation_id:'w', title:'w', current_node:'f', mapping:{
    u:node('u', null, 'p', text('user', 'run it')),
    p:node('p', 'u', 'q', text('assistant', 'I will run the benchmark first.', {channel:'commentary', metadata:{is_thinking_preamble_message:true}})),
    q:node('q', 'p', 'r', text('assistant', 'Then I will draw it.', {channel:'commentary'})),
    r:node('r', 'q', 'f', {author:{role:'assistant'}, content:{content_type:'reasoning_recap', content:''}, metadata:sec === null ? {} : {finished_duration_sec:sec}}),
    f:node('f', 'r', null, text('assistant', 'Done: **3 ms**.', {channel:'final'}))}});
  const d = page((await runExport(chat(75), {html:'single', locale:'en'})).html), fold = d.querySelectorAll('details.worked');
  assert.equal(fold.length, 1, 'two messages in a row share one fold');assert.equal(fold[0].open, false);
  assert.equal(fold[0].querySelector('summary').textContent, 'Worked for 1m 15s');
  assert.deepEqual([...fold[0].querySelectorAll('.md')].map(n => n.textContent.trim()), ['I will run the benchmark first.', 'Then I will draw it.']);
  assert.equal(d.querySelector('.md[data-message-id="f"]').closest('details'), null, 'the answer is not folded');
  assert.equal(page((await runExport(chat(9), {html:'single', locale:'en'})).html).querySelector('details.worked summary').textContent, 'Worked for 9s');
  const plain = page((await runExport(chat(null), {html:'single', locale:'en'})).html);
  assert.equal(plain.querySelector('details.worked'), null, 'with no recap giving the time, it stays as it was');assert.ok(plain.querySelector('.md[data-message-id="p"]'));
  // In Markdown (and so in the PDF, made from it) it is a note with the same title, not folded.
  const md = (await runExport(chat(9), {locale:'en'})).md;
  assert.match(md, /## ChatGPT\n\n> \[!note\] Worked for 9s\n> I will run the benchmark first\.\n\n> \[!note\] Worked for 9s\n> Then I will draw it\.\n\nDone: \*\*3 ms\*\*\./);
  assert.doesNotMatch((await runExport(chat(null), {locale:'en'})).md, /\[!note\]/);
});
test('long code blocks keep to a height unless the setting is off; the setting has its row and its words', async () => {
  const chat = chatOf('```js\nlet a = 1;\n```');
  assert.doesNotMatch((await runExport(chat, {html:'single'})).html, /<body class="code-full">/);
  const off = (await runExport(chat, {html:'single', storage:{'chatExport.htmlCodeScroll':'false'}})).html;
  assert.match(off, /<body class="code-full">/);assert.match(off, /\.code-full \.codeblock pre\{max-height:none\}/);
});
test('a task list has round marks in place of checkboxes, and says which are done', async () => {
  const d = page((await runExport(chatOf('- [x] packed\n- [ ] booked\n- plain item'), {html:'single'})).html);
  const items = [...d.querySelectorAll('.md li')];
  assert.deepEqual(items.map(li => [li.className, li.querySelector('.cx-check')?.className ?? null, li.textContent.trim()]), [['task', 'cx-check on', 'packed'], ['task', 'cx-check', 'booked'], ['', null, 'plain item']]);
  assert.equal(d.querySelector('.md input'), null);
  assert.notEqual(items[0].querySelector('.cx-check').getAttribute('aria-label'), items[1].querySelector('.cx-check').getAttribute('aria-label'));
});
test('formulas are read by Temml, which the export asks for only when there are formulas, and drawn by the browser; the page carries no formula font it does not use', async () => {
  const withMath = await runExport(chatOf('Energy \\(E=mc^2\\) and\n\n\\[\n\\int_0^1 x\\,dx=\\frac12\\psi^\\dagger\n\\]\n\nPrice: $5 and $10.'), {html:'single'});
  const d = page(withMath.html), block = d.querySelector('.md .math-block math');
  assert.equal(d.querySelectorAll('.md math').length, 2);assert.ok(block.classList.contains('tml-display'));
  assert.deepEqual([...d.querySelectorAll('.md annotation')].map(a => a.textContent), ['E=mc^2', '\\int_0^1 x\\,dx=\\frac12\\psi^\\dagger'], 'each formula keeps its source');
  // What the cards' own reader got wrong: \frac12 is one half, \dagger is a dagger.
  assert.deepEqual([...block.querySelector('mfrac').children].map(n => n.textContent), ['1', '2']);assert.match(block.textContent, /†/);assert.doesNotMatch(block.textContent.replace(/\\dagger/, ''), /dagger/);
  const css = d.querySelector('style').textContent;
  assert.match(css, /math\.tml-display\{/);assert.doesNotMatch(css, /@font-face/, 'no font: nothing here uses the script letters');
  assert.match(d.querySelector('.md').textContent, /Price: \$5 and \$10\./, 'prices are not formulas');
  assert.ok(withMath.html.length < (await runExport(chatOf('Energy and price: $5 and $10.'), {html:'single'})).html.length + 12000, 'formulas cost the stylesheet and their MathML, no more');
  // The font comes only with a formula that needs it (a prime, a script letter).
  assert.match(page((await runExport(chatOf('Then \\(f\'(x)=\\mathscr{F}\\).'), {html:'single'})).html).querySelector('style').textContent, /@font-face\{font-family:Temml;src:url\(data:font\/woff2;base64,/);
  const plain = await runExport(chatOf('No formulas here, only $5.'), {html:'single'});
  assert.doesNotMatch(plain.html, /tml-display/);
  // Without Temml (it could not be loaded) the formulas are drawn as before, by the cards' reader.
  const without = await runExport(chatOf('Energy \\(E=mc^2\\).'), {html:'single', math:false}), w = page(without.html);
  assert.ok(w.querySelector('.md math annotation'));assert.doesNotMatch(w.querySelector('style').textContent, /tml-display/);
  // A formula Temml cannot read (an environment it does not know) is still shown, by its source.
  const odd = page((await runExport(chatOf('\\[\n\\begin{tikzcd} A \\arrow[r] & B \\end{tikzcd}\n\\]\n\nand \\(x^2\\)'), {html:'single'})).html);
  assert.match(odd.querySelector('.md').textContent, /tikzcd/);assert.equal(odd.querySelectorAll('.md math').length >= 1, true);
});
test('a Mermaid block shows the diagram ChatGPT drew on the page, filtered, with the code behind it; without a diagram for every block, the code', async () => {
  const text = 'Flow:\n\n```mermaid\nflowchart TD\n  A --> B\n```\n\nDone.';
  const svg = '<svg id="chatgpt-mermaid-x" class="flowchart" viewBox="0 0 10 10" onload="bad()"><style>#chatgpt-mermaid-x .n{fill:#d9f4e4}</style><script>bad()</script><g class="n" onclick="bad()"><rect width="5" height="5"></rect><text>开始</text></g><a href="javascript:bad()"><text>x</text></a></svg>';
  const put = (w, n) => {w.document.body.insertAdjacentHTML('beforeend', `<div data-dil-message-id="a">${svg.repeat(n)}</div>`);};
  const drawn = await runExport(chatOf(text), {html:'single', setup:w => put(w, 1)}), d = page(drawn.html), box = d.querySelector('.md .diagram');
  assert.ok(box, 'the diagram is on the page');
  const kept = box.querySelector('.dg-view svg');
  assert.equal(kept.querySelector('style').textContent, '#chatgpt-mermaid-x .n{fill:#d9f4e4}');assert.equal(kept.querySelector('text').textContent, '开始');
  assert.equal(kept.querySelector('script'), null);assert.doesNotMatch(kept.outerHTML, /onload|onclick|javascript:/);
  assert.match(box.querySelector('.codeblock code').textContent, /^flowchart TD\n  A --> B$/, 'the code is still there');
  assert.deepEqual([...box.querySelectorAll('.dg-tools button, .dg-menu button')].map(b => b.className), ['dg-more', 'dg-expand', 'dg-src', 'dg-copy', 'dg-save']);
  assert.deepEqual([...box.querySelectorAll('.code-head button')].map(b => b.className), ['cb-wrap', 'copy', 'dg-back']);
  assert.equal(drawn.errors.length, 0);
  // None on the page (the turn is not near the screen), or not one for each block: the code block alone.
  for (const n of [0, 2]) {const p = page((await runExport(chatOf(text), {html:'single', setup:w => put(w, n)})).html);assert.equal(p.querySelector('.diagram'), null, `${n} diagrams`);assert.equal(p.querySelector('.code-head span').textContent, 'Mermaid');assert.equal(p.querySelector('.dg-back'), null);}
  // A style sheet that could load something is dropped; the drawing stays.
  const {cleanDiagram} = require('../extension/html-export'), doc = new JSDOM('').window.document;
  assert.doesNotMatch(cleanDiagram('<svg id="m"><style>@import url(https://x.example/a.css);#m{fill:red}</style><rect></rect></svg>', doc, 'k'), /style|import/);
  assert.equal(cleanDiagram('<div><svg></svg></div>', doc, 'k'), '');assert.equal(cleanDiagram('<svg></svg><script>bad()</script>', doc, 'k'), '');
});
// 1.3.56
test('a Mermaid block the page is not showing is drawn from its code by the bundled Mermaid; a kind it does not know keeps its code, and so does every block without the library', async () => {
  const text = 'Flow:\n\n```mermaid\nflowchart TD\n  A --> B\n```\n\nMap:\n\n```mermaid\nmindmap\n  root((x))\n```\n\nDone.', seen = {sent:[], boxes:[], set:0};
  const fake = w => {w.mermaid = {initialize:o => {seen.set++;seen.options = o;}, parse:async s => {if (/^mindmap/.test(s)) throw Error('No diagram type detected');return true;},
    render:async (id, s, box) => {seen.boxes.push(box.isConnected && box.style.left);return {svg:`<svg id="${id}" viewBox="0 0 10 10"><style>#${id} .node{fill:#e1f4e9}</style><g class="node"><rect width="5" height="5"></rect><text>A</text></g></svg>`};}};};
  const r = await runExport(chatOf(text), {html:'single', setup:fake, message:m => {seen.sent.push(m.type);}}), d = page(r.html), boxes = d.querySelectorAll('.md .diagram');
  assert.equal(boxes.length, 1, 'the flowchart is drawn, the mindmap is not');assert.equal(r.errors.length, 0);
  const svg = boxes[0].querySelector('.dg-view svg');assert.match(svg.id, /^cx-mermaid-/);assert.equal(svg.querySelector('style').textContent, `#${svg.id} .node{fill:#e1f4e9}`);
  assert.match(boxes[0].querySelector('.codeblock code').textContent, /^flowchart TD/);
  assert.deepEqual([...d.querySelectorAll('.md .codeblock')].map(c => !!c.closest('.diagram')), [true, false], 'the mindmap keeps its code block');
  assert.equal(seen.set, 1);assert.equal(seen.options.securityLevel, 'strict');assert.deepEqual(seen.boxes, ['-10000px'], 'measured off the screen');
  assert.equal(d.querySelector('script[src], link[href*="mermaid"]'), null, 'the page does not load the library');
  // No library (it could not be put into the tab): the code, and the export goes through.
  const none = await runExport(chatOf(text), {html:'single'}), p = page(none.html);
  assert.equal(p.querySelector('.diagram'), null);assert.equal(p.querySelectorAll('.md .codeblock').length, 2);assert.equal(none.errors.length, 0);
});
test('the worker puts Mermaid into the tab only when asked, and the file is in the package', () => {
  const fs = require('fs'), path = require('path'), ext = path.join(__dirname, '../extension');
  const manifest = JSON.parse(fs.readFileSync(path.join(ext, 'manifest.json'), 'utf8'));
  assert.ok(!manifest.content_scripts.some(c => c.js.includes('mermaid.tiny.js')), 'not a content script');
  assert.match(fs.readFileSync(path.join(ext, 'background.js'), 'utf8'), /archive:diagram'[\s\S]{0,300}files: \['mermaid\.tiny\.js'\]/);
  const lib = fs.readFileSync(path.join(ext, 'mermaid.tiny.js'), 'utf8');
  assert.ok(lib.length > 1e6 && lib.length < 2e6);assert.doesNotMatch(lib, /\beval\(|new Function\(|\uffff/);
});
test('the page\'s script: wrap, the diagram\'s menu, its code and back again', async () => {
  const svg = '<svg id="chatgpt-mermaid-y" viewBox="0 0 10 10"><rect width="5" height="5"></rect></svg>';
  const r = await runExport(chatOf('```mermaid\nflowchart TD\n  A --> B\n```\n\n```js\nlet a = 1;\n```'), {html:'single', setup:w => w.document.body.insertAdjacentHTML('beforeend', `<div data-dil-message-id="a">${svg}</div>`)});
  const w = new JSDOM(r.html, {runScripts:'dangerously', pretendToBeVisual:true}).window, d = w.document, box = d.querySelector('.diagram'), click = s => d.querySelector(s).click();
  click('.dg-more');assert.ok(box.classList.contains('menu'));
  d.body.click();assert.ok(!box.classList.contains('menu'), 'a click elsewhere closes the menu');
  click('.dg-more');click('.dg-src');assert.ok(box.classList.contains('src') && !box.classList.contains('menu'));
  click('.dg-back');assert.ok(!box.classList.contains('src'));
  click('.dg-expand');assert.ok(d.querySelector('.dg-full svg'));d.querySelector('.dg-full').click();assert.equal(d.querySelector('.dg-full'), null);
  const js = [...d.querySelectorAll('.codeblock')].at(-1);js.querySelector('.cb-wrap').click();
  assert.ok(js.classList.contains('wrap'));assert.equal(js.querySelector('.cb-wrap').getAttribute('aria-pressed'), 'true');
  w.close();
});
test('script URLs hidden by tabs, line breaks or control characters are removed too', () => {
  const {sanitize} = require('../extension/html-export');
  const doc = new JSDOM('').window.document;
  // Browsers read every one of these hrefs as a script URL.
  const hidden = ['java&#9;script:x()', 'java&#10;script:x()', 'java&#13;script:x()', 'java\tscript:x()', ' &#1;javascript:x()', 'jav&#x09;ascript:x()', 'JaVa&#9;ScRiPt:x()', 'vb&#9;script:x()', 'da&#9;ta:text/html,x'];
  for (const href of hidden) {
    const out = sanitize(`<a href="${href}">a</a><svg><a href="${href}"><text>b</text></a><a xlink:href="${href}"><text>c</text></a><use href="${href}"></use></svg>`, doc, 'real');
    // Only the explanation link is left, on the HTML link; the SVG ones lose theirs.
    assert.doesNotMatch(out.replace(/href="https:\/\/github\.com\/letheli710\/chat-intelligent-ui-exporter\/blob\/main\/docs\/html-filter\.md#links"/, ''), /href/, href);
    assert.match(out, /^<a class="fx-inline"/, href);
  }
  // Ordinary links, local files and inline pictures are kept as they were.
  const kept = sanitize('<a href="https://e.x/a">a</a><a href="files/a.csv">b</a><a href="#n">c</a><img src="data:image/png;base64,AA=="><svg><a href="https://e.x/b"><text>d</text></a></svg>', doc, 'real');
  assert.match(kept, /href="https:\/\/e\.x\/a"/);assert.match(kept, /href="files\/a\.csv"/);assert.match(kept, /href="#n"/);assert.match(kept, /src="data:image\/png;base64,AA=="/);assert.match(kept, /href="https:\/\/e\.x\/b"/);
  // An SVG is kept as a picture (a native demo's placeholder in the single file), never as a link.
  const svg = sanitize('<img src="data:image/svg+xml;base64,PHN2Zy8+"><a href="data:image/svg+xml;base64,PHN2Zy8+">e</a>', doc, 'real');
  assert.match(svg, /<img src="data:image\/svg\+xml;base64,PHN2Zy8\+">/);assert.doesNotMatch(svg, /href="data:/);
});
test('toHtml without options is unchanged by the live mode; live controls carry handler numbers', () => {
  const dil = {code:'const [v,setV]=DIL.useState(3,{key:"v"});DIL.render(__dil.jsx("card",null,__dil.jsx("slider",{"min":0,"max":10,"value":v,"onChange":setV}),__dil.jsx("link",{"href":"https://a.example/?utm_source=chatgpt.com"},"链接")))'};
  const tree = render.evaluate(dil, exec);
  assert.equal(render.toHtml(tree), '<div class="card"><div class="slider"><div class="slider-thumb" style="left:calc(2px + (100% - 24px) * 0.3000)"></div></div><span class="link">链接</span></div>');
  const live = {handlers:[], refs:[], get:(k, d) => d, set() {}};
  const html = render.toHtml(render.evaluate(dil, exec, {live}), {live:true});
  assert.match(html, /<input type="range" class="slider-input" min="0" max="10" step="1" value="3" data-on="0"/);
  assert.match(html, /<a class="link" href="https:\/\/a\.example\/" target="_blank" rel="noopener noreferrer">链接<\/a>/);
  assert.equal(typeof live.handlers[0], 'function');
});
test('the panel offers the HTML export, remembers its form and the background accepts .html', () => {
  const kit = require('../extension/ui-kit.js'), settings = require('../extension/settings.js'), background = fs.readFileSync('extension/background.js', 'utf8');
  const rows = kit.groups.flatMap(g => g.rows);
  // One file is the default and comes first; its ⓘ opens help.html#html-form, which the background allows.
  const form = rows.find(r => r.key === 'htmlForm');
  assert.deepEqual(form.options, [['single', '单文件'], ['folder', 'ZIP']]);assert.equal(settings.defaults.htmlForm, 'single');
  assert.equal(form.tip, 'htmlForm');assert.equal(form.help, 'html-form');assert.match(background, /'html-form', 'learning-link'[^\]]*\]\.includes\(message\.topic\)/);
  assert.match(fs.readFileSync('extension/help.html', 'utf8'), /<section id="html-form">/);
  assert.equal(rows.find(r => r.key === 'htmlMap').tip, 'map');assert.equal(settings.legacy.htmlForm.key, 'chatExportHtmlForm');
  // The words (language files, then i18n.js) load before every script that shows them.
  const scripts = JSON.parse(fs.readFileSync('extension/manifest.json', 'utf8')).content_scripts[0].js;
  assert.deepEqual(scripts.slice(0, 11), [...['en', 'zh_CN', 'zh_TW', 'ja', 'ko', 'es', 'pt_BR', 'fr', 'de', 'ru'].map(l => `locales/${l}.js`), 'i18n.js']);
  assert.deepEqual(scripts.slice(11, 16), ['jszip.min.js', 'marked.min.js', 'fast-text.js', 'dil-render.js', 'html-export.js']);
  assert.match(background, /\(zip\|md\|json\|html\)/);
});
test('a card keeps what its markup says: a donut\'s pathLength, a row box, a scrolling box, colour names, and an {#if} block is no box', () => {
  const J = (type, props, ...kids) => `__dil.jsx(${JSON.stringify(type)},${JSON.stringify(props)}${kids.map(k => ',' + k).join('')})`;
  const html = code => render.toHtml(render.evaluate({code:`DIL.render(${code})`}, exec));
  // pathLength is camelCase in SVG; as path-length the browser ignores it and the dashes repeat.
  assert.match(html(J('svg', {viewBox:'0 0 10 10'}, J('circle', {cx:5, cy:5, r:4, pathLength:100, strokeDasharray:'45 55'}))), /<circle cx="5" cy="5" r="4" pathLength="100" stroke-dasharray="45 55">/);
  // A stacked bar: its segments have no content, so only a row gives them a height.
  assert.match(html(J('box', {direction:'row', height:'24px', clip:true}, J('box', {width:'40%', background:'#357aa7'}))), /<div class="box dir-row" style="height:24px;overflow:hidden;flex-direction:row">/);
  assert.match(html(J('box', {height:'390px', scrollable:true}, J('text', null, '"a"'))), /style="height:390px;overflow:auto"/);
  assert.match(html(J('box', {height:'10px', background:'border', radius:'3xl'})), /border-radius:24px;background:rgba\(13,13,13,\.1\)/);
  // An {#if} block: its children are the card's own (so the card's gap applies), an empty one
  // leaves nothing, and in a table it is no stray <div> (which a browser moves in front of the table).
  const frag = (...kids) => `__dil.jsx(__dil.Fragment,null${kids.map(k => ',' + k).join('')})`;
  assert.equal(html(J('card', null, frag(J('title', null, '"T"')), frag())), '<div class="card"><div class="frag"><div class="title">T</div></div></div>');
  assert.match(render.CARD_CSS, /\.frag\{display:contents\}/);
  assert.doesNotMatch(html(J('table', null, J('table-row', null, J('table-cell', null, '"x"')), frag())), /<div/);
  // Icons a card names in its data, button variants and the smallest text size.
  for (const name of ['shirt', 'arrow-left-right', 'luggage', 'hotel', 'plug', 'gauge']) assert.doesNotMatch(html(J('icon', {name})), /<circle cx="12" cy="12" r="3"/, name);
  assert.match(html(J('button', {variant:'soft'}, '"a"')), /class="btn btn-lg btn-soft"/);assert.match(html(J('button', {variant:'link', size:'xs'}, '"a"')), /class="btn btn-xs btn-link"/);
  for (const rule of ['.btn-soft{', '.btn-danger{', '.btn-xl{', '.fs-3xs{', '.fw-regular,.fw-normal{']) assert.ok(render.CARD_CSS.includes(rule), rule);
});
test('what a user typed is shown as typed, tags and all; a table keeps its columns\' alignment', async () => {
  const chat = chatOf('| a | b |\n|:--|--:|\n| 1 | 2 |');chat.mapping.u.message.content.parts = ['a <details> tag, \<script>, &amp; and <b>bold</b>'];
  const d = page((await runExport(chat, {html:'single', locale:'en'})).html);
  assert.equal(d.querySelector('.bubble').textContent, 'a <details> tag, \<script>, &amp; and <b>bold</b>');assert.equal(d.querySelector('.bubble b'), null);
  assert.equal(d.querySelector('.md td[align=right]').textContent, '2');assert.match(d.querySelector('style').textContent, /\.md \[align=right\]\{text-align:right\}/);
});
test('HTML source shown as text keeps its closing tag after an address', async () => {
  const d = page((await runExport(chatOf('Link: \<a href="https://example.com">site\</a> end'), {html:'single', locale:'en'})).html);
  const p = [...d.querySelectorAll('.md p')].find(p => p.textContent.startsWith('Link'));
  assert.equal(p.textContent.replace(/\s*↗/g, ''), 'Link: <a href="https://example.com">site</a> end');assert.equal(p.querySelector('a').getAttribute('href'), 'https://example.com');
});

test('the cards\' runtime: none without a card, gzipped by default, as it is when the setting is off; every page with a card has it', async () => {
  const zlib = require('node:zlib'), path = require('node:path'), {gunzip} = require('../extension/html-export');
  const walk = d => fs.readdirSync(d, {withFileTypes:true}).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.raw.json') ? [path.join(d, e.name)] : []);
  const files = walk(path.join(__dirname, 'fixtures'));let withCards = 0, without = 0, source = null;
  for (const file of files) {
    let raw;try {raw = JSON.parse(fs.readFileSync(file, 'utf8'));} catch {continue;}
    if (!raw.mapping) continue;
    const r = await runExport(raw, {html:'single'}), d = page(r.html), el = d.getElementById('dil-runtime'), cards = d.querySelectorAll('.card-host').length;
    // The runtime is there exactly when the page has a card for it to run.
    assert.equal(!!el, cards > 0, `${path.basename(file)}: ${cards} cards, runtime ${el ? 'there' : 'missing'}`);
    if (!el) {without++;continue;}
    withCards++;assert.equal(el.type, 'application/gzip', path.basename(file));
    // Every page's script carries its own gunzip, and the note in front says what the block is.
    if (!source) {source = runtimeOf(d);assert.match(r.html, /^<!doctype html>\r?\n<!-- Two blocks at the end of this file are stored gzip-compressed[\s\S]{100,900}"export-data" is each card's own code and data\.[\s\S]{100,500}Settings > Advanced[^>]*-->\r?\n<html /);assert.match(r.html, /function gunzip\(src\)/);}
    // The page's own gunzip gives the same bytes as zlib, for every page.
    const bytes = Buffer.from(el.textContent, 'base64'), mine = Buffer.from(gunzip(new Uint8Array(bytes)));
    assert.ok(mine.equals(zlib.gunzipSync(bytes)), path.basename(file));assert.equal(mine.toString('utf8'), source);
    // export-data is packed with the runtime (1.3.77), and the page's own gunzip reads it back.
    const packed = d.getElementById('export-data');assert.equal(packed.type, 'application/gzip', path.basename(file));
    assert.deepEqual(JSON.parse(Buffer.from(gunzip(new Uint8Array(Buffer.from(packed.textContent, 'base64')))).toString('utf8')), dataOf(d));
    assert.match(r.html, /dataEl\.type === 'application\/gzip' \? new TextDecoder\(\)\.decode\(gunzip\(/);
  }
  assert.ok(withCards > 0 && without > 0, `${withCards} with cards, ${without} without`);
  // gunzip on other shapes of data: stored blocks, fixed codes, long repeats.
  for (const [data, level] of [[Buffer.alloc(0), 6], [Buffer.from('a'), 9], [Buffer.from('abc'.repeat(40000)), 9], [require('node:crypto').randomBytes(70000), 0], [require('node:crypto').randomBytes(70000), 6], [Buffer.from(source), 1], [Buffer.from('x'.repeat(300)), 9]]) {
    for (const strategy of [zlib.constants.Z_DEFAULT_STRATEGY, zlib.constants.Z_FIXED]) assert.ok(Buffer.from(gunzip(new Uint8Array(zlib.gzipSync(data, {level, strategy})))).equals(data), `${data.length} bytes, level ${level}`);
  }
  // The setting off: the runtime is in the page as it is.
  const first = files.map(f => {try {return JSON.parse(fs.readFileSync(f, 'utf8'));} catch {return null;}}).find(j => j?.mapping && JSON.stringify(j).includes('model_dil_v2'));
  const plain = page((await runExport(first, {html:'single', storage:{'chatExport.htmlPack':'false'}})).html);
  if (plain.querySelector('.card-host')) {assert.equal(plain.getElementById('dil-runtime').type, 'application/json');assert.equal(plain.getElementById('export-data').type, 'application/json');assert.equal(plain.documentElement.previousSibling.nodeType, 10, 'no note in front when nothing is packed');assert.equal(runtimeOf(plain), source);}
});
test('the page\'s script without a runtime, or with one it cannot read, leaves the still cards and throws nothing', async () => {
  const r = await runExport(load('01'), {html:'single'});
  for (const change of [h => h.replace(/<script type="application\/gzip" id="dil-runtime">[\s\S]*?<\/script>/, ''), h => h.replace(/(<script type="application\/gzip" id="dil-runtime">)[\s\S]*?(<\/script>)/, '$1AAAA$2'), h => h]) {
    const errors = [], dom = new JSDOM(change(r.html), {runScripts:'dangerously', pretendToBeVisual:true, beforeParse:w => {w.TextDecoder = TextDecoder;}, virtualConsole:new (require('jsdom').VirtualConsole)().on('jsdomError', e => errors.push(String(e.message || e)))});
    await new Promise(res => setTimeout(res, 300));
    const d = dom.window.document;
    assert.deepEqual(errors.filter(e => !/Not implemented/.test(e)), []);
    assert.ok(d.querySelector('.card-host .card-static'));assert.equal(d.querySelector('.card-host.live'), null);
    dom.window.close();
  }
});
test('sources stand in one pill ("A +1"), and the code a chart came from is folded under "Analyzed"', async () => {
  const node = (id, parent, child, message) => ({parent, children:child ? [child] : [], message:{id, recipient:'all', ...message}});
  const cite = 'citeturn0search0turn0search1', one = 'citeturn0search2';
  const refs = [{type:'grouped_webpages', matched_text:cite, items:[{title:'A page', url:'https://a.example/x', attribution:'A'}, {title:'B page', url:'https://b.example/y', attribution:'B'}]},
    {type:'grouped_webpages', matched_text:one, items:[{title:'C page', url:'https://c.example/', attribution:'C'}]}];
  const chat = {conversation_id:'c', title:'c', current_node:'f', mapping:{
    u:node('u', null, 'k', {author:{role:'user'}, content:{content_type:'text', parts:['go']}}),
    k:node('k', 'u', 'o', {author:{role:'assistant'}, recipient:'python', content:{content_type:'code', language:'unknown', text:'print(1)'}}),
    o:node('o', 'k', 'f', {author:{role:'tool', name:'python'}, content:{content_type:'execution_output', text:''}, metadata:{aggregate_result:{code:'import math\nprint("```")', messages:[{message_type:'image', image_url:'file-service://file-abc', width:10, height:10}]}}}),
    f:node('f', 'o', null, {author:{role:'assistant'}, channel:'final', content:{content_type:'text', parts:[`Rates fell.${cite} They rose later.${one}\n\nSee (also [the docs](https://d.example/)) and \`(x)\`.`]}, metadata:{content_references:refs}})}};
  for (const locale of ['en', 'zh_CN']) {
    const r = await runExport(chat, {html:'single', locale}), d = page(r.html), pills = [...d.querySelectorAll('.md[data-message-id="f"] .cite')];
    assert.equal(pills.length, 2, locale);
    assert.equal(pills[0].textContent, 'A +1B');assert.deepEqual([...pills[0].querySelectorAll('a')].map(a => a.getAttribute('href')), ['https://a.example/x', 'https://b.example/y']);
    assert.equal(pills[0].querySelector('.cite-list').textContent, 'B');assert.equal(pills[1].textContent, 'C');
    assert.equal(d.querySelector('.md[data-message-id="f"] p').textContent, 'Rates fell.A +1B They rose later.C', 'the brackets around the sources are gone');assert.match(d.querySelectorAll('.md[data-message-id="f"] p')[1].textContent, /\(also the docs\)/, 'brackets with other words in them stay');
    const fold = d.querySelector('details.worked.ran');
    assert.equal(fold.open, false);assert.equal(fold.querySelector('summary').textContent, locale === 'en' ? 'Analyzed' : '已分析');
    assert.equal(fold.querySelector('pre code').textContent.trim(), 'import math\nprint("```")');
    assert.equal(fold.nextElementSibling.getAttribute('data-message-id'), 'o');assert.ok(fold.nextElementSibling.querySelector('img'));
    // The Markdown keeps its plain form: the sources in brackets, no code.
    const md = (await runExport(chat, {locale})).md;
    assert.match(md, locale === 'en' ? /Rates fell\. \(\[A\]\(https:\/\/a\.example\/x\), \[B\]/ : /Rates fell\.（\[A\]\(https:\/\/a\.example\/x\)、\[B\]/);assert.doesNotMatch(md, /import math/);
  }
});

test('GENUI-L2: an email in its frame, the places folded under the map, the picture group as one large and two small', async () => {
  const d = page((await runExport(JSON.parse(fs.readFileSync('tests/fixtures/genui-2026-12/GENUI-L2.raw.json', 'utf8')), {html:'single'})).html);
  // The writing block: the subject on top, the text inside (ChatGPT: a card with the subject and the letter).
  const mail = d.querySelector('.wb.wb-email');
  assert.equal(mail.querySelector('.wb-head').textContent, '项目进度会议邀请');
  assert.equal(mail.querySelector('.wb-head + .wb-subject + .wb-body') && mail.querySelector('.wb-subject').textContent, '项目进度会议邀请', 'the subject and the letter are two parts');
  assert.match(mail.querySelector('.wb-body').textContent, /^\s*各位同事：[\s\S]*感谢大家的配合！\s*$/);
  assert.equal(d.querySelectorAll('x-slot').length, 0);assert.doesNotMatch(d.body.textContent, /WBEND|WB:email/);
  // The map's place list is not on ChatGPT's page: closed until asked for.
  const places = d.querySelector('figure.map + details.map-list');
  assert.ok(places && !places.open);assert.equal(places.querySelector('summary').textContent, '4 个地点');assert.equal(places.querySelectorAll('ul > li').length, 4);
  // Eight pictures: three show, five wait under "+5".
  assert.equal(d.querySelectorAll('.gallery.bento > img').length, 3);
  const more = d.querySelector('.gallery.bento + details.gallery-more');
  assert.equal(more.querySelector('summary').textContent, '+5');assert.equal(more.querySelectorAll('.gallery > img').length, 5);
  // A shop's card: its picture across the card (the server says 100%), its name opens the map.
  const card = d.querySelector('.card-static .card');
  assert.match(card.querySelector('img.img-real').getAttribute('style'), /^width:100%;max-width:100%;height:auto;aspect-ratio:16\/9$/);
  assert.match(card.querySelector('.title a.link').href, /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=Finjan%20Qahwa%20Cafe%2C%203188%20Mission%20St/);
});
test('a writing block keeps plain Markdown outside the HTML export; pictures written by hand stay a plain row', async () => {
  const raw = JSON.parse(fs.readFileSync('tests/fixtures/genui-2026-12/GENUI-L2.raw.json', 'utf8'));
  const md = (await runExport(raw, {})).md;
  assert.match(md, /^各位同事：$/m);assert.doesNotMatch(md, /\u0000|WBEND/);
  const d = page((await runExport(chatOf('![a](https://a.example/1.png) ![b](https://a.example/2.png) ![c](https://a.example/3.png) ![d](https://a.example/4.png)'), {html:'single'})).html);
  assert.equal(d.querySelectorAll('.gallery > img').length, 4);assert.equal(d.querySelector('.gallery.bento, .gallery-more'), null);
});

test('HTML 里的图集图片: the folded pictures of a group are left out when asked; the three shown stay', async () => {
  const raw = JSON.parse(fs.readFileSync('tests/fixtures/genui-2026-12/GENUI-L2.raw.json', 'utf8'));
  const pictures = html => (html.match(/<img\b/g) || []).length;
  const full = (await runExport(raw, {html:'single', searchImages:true, storage:{'chatExport.htmlGallery':'"full"'}})).html, d = page((await runExport(raw, {html:'single', searchImages:true, storage:{'chatExport.htmlGallery':'"shown"'}})).html);
  assert.equal(d.querySelectorAll('.gallery.bento > img').length, 3);assert.equal(d.querySelector('.gallery-more'), null);
  assert.equal(pictures(full) - pictures(d.documentElement.outerHTML), 5);
  const settings = require('../extension/settings.js');
  assert.equal(settings.defaults.htmlGallery, 'shown');
  // The default is the same, and the folded pictures are not downloaded (dropFolded): none of their addresses is left in the file.
  const plain = (await runExport(raw, {html:'single', searchImages:true})).html;
  assert.equal(pictures(plain), pictures(d.documentElement.outerHTML));assert.equal(page(plain).querySelector(".gallery-more"), null);
  assert.ok(fs.readFileSync('extension/fast-content.js', 'utf8').includes("shown?dropFolded(m):new Set()"));assert.deepEqual(settings.choices.htmlGallery, ['standard', 'full', 'shown']);
  // 1.3.68: with HTML chosen when the chat is read, the folded pictures are not downloaded for the cards either
  // (they were, and their small copies went into the file unseen). Every picture when asked for; a ZIP gets them all.
  const asked = async o => {const urls = [];const r = await runExport(raw, {...o, searchImages:true, setup:w => {const send = w.chrome.runtime.sendMessage;w.chrome.runtime.sendMessage = async m => {if (m?.type === 'archive:image') urls.push(m.url);return send(m);};}});return {urls, r};};
  const kind = {'chatExport.exportKind':'"html"'};
  const few = await asked({html:'single', storage:kind}), all = await asked({html:'single', storage:{...kind, 'chatExport.htmlGallery':'"full"'}}), zip = await asked({storage:kind}), plainZip = await asked({});
  // 1.3.85: a card's gallery folds its fourth and later too (4 more here, under the card's tabs).
  assert.equal(all.urls.length - few.urls.length, 9);assert.equal(pictures(few.r.html), pictures(plain));assert.equal(page(few.r.html).querySelectorAll('.gallery.bento > img').length, 3);
  // Nor are they in the file's data, whichever format was chosen when the chat was read (1.3.93).
  for (const html of [few.r.html, plain]) assert.ok(html.length < full.length, 'the folded pictures are not in the file\'s data either');
  assert.ok(Math.abs(few.r.html.length - plain.length) < 200);
  assert.equal(pictures(all.r.html), pictures(full));assert.deepEqual(new Set(zip.urls), new Set(plainZip.urls));assert.equal(zip.r.files.size, plainZip.r.files.size);assert.deepEqual(few.r.errors, []);
  const src = fs.readFileSync('extension/fast-content.js', 'utf8');
  assert.ok(src.includes("if(!html)await stripGalleries(m,images,assets);else await runSum('galleries',sizeGalleries(m,assets,localAssets));"));
  assert.ok(src.includes("const small=await thumbnail(a.blob,k>2?480:1024,'#fff');if(small.size<a.blob.size){a.blob=small;a.shrunk=true;}"));
});

test('HTML: a table with badges and a list with markers of its own are drawn as the card renderer draws them', async () => {
  const chart = JSON.parse(fs.readFileSync('tests/fixtures/prefabs-2026-12/PF-CHART.raw.json', 'utf8')), travel = JSON.parse(fs.readFileSync('tests/fixtures/prefabs-2026-12/PF-TRAVEL.raw.json', 'utf8'));
  const d = page((await runExport(chart, {html:'single'})).html);
  const table = [...d.querySelectorAll('.dil-root.rich table.tbl')].find(t => t.textContent.includes('堆叠柱状图'));
  assert.ok(table);assert.equal(table.querySelectorAll('.badge').length, 13);
  assert.equal(table.querySelector('.badge.b-success').textContent, '支持');assert.ok(table.querySelector('.badge.b-warning, .badge.b-danger'));
  assert.ok(!table.textContent.includes('［'));
  // The list of films: a year as each item's marker, a line down to the next, the poster beside its text at its width.
  const t = page((await runExport(travel, {html:'single', searchImages:true})).html), list = t.querySelector('.dil-root.rich ol.lst-m.lst-line');
  assert.ok(list);assert.equal(list.children.length, 13);
  assert.equal(list.querySelector('li > .li-mark > .caption').textContent, '1998');
  assert.match(list.querySelector('li > .li-body .row img.img-real').getAttribute('style'), /width:76px;height:114px/);
  assert.equal([...t.querySelectorAll('.md > ol > li > img')].length, 0);
  // When it cannot be done, the text is written as before.
  const plain = page((await runExport(chart, {html:'single', fault:'rich'})).html);
  assert.equal(plain.querySelector('.dil-root.rich'), null);assert.ok(plain.body.textContent.includes('［支持］'));
});

test('HTML: a deck of cards turns over from its own data; a widget ChatGPT has no data for shows the text ChatGPT keeps in its place', async () => {
  const raw = JSON.parse(fs.readFileSync('tests/fixtures/prefabs-2026-12/PF-DIAGRAM.raw.json', 'utf8')), d = page((await runExport(raw, {html:'single'})).html);
  const deck = d.querySelector('.dil-root.rich .dk');
  assert.ok(deck);assert.equal(deck.querySelectorAll('.dk-show').length, 5);
  assert.equal(deck.querySelectorAll('input.dk-r[checked]').length, 1);assert.ok(deck.querySelector('input.dk-r').hasAttribute('checked'));
  assert.equal(deck.querySelector('.dk-front').textContent, 'Bonjour');assert.ok(deck.querySelector('.dk-back').textContent.includes('你好／早上好'));
  assert.equal(deck.querySelectorAll('.dk-show')[0].querySelector('label.dk-go').getAttribute('for'), deck.querySelectorAll('input.dk-r')[1].id);
  // The pronunciation card: ChatGPT's own replacement text, not "not found".
  assert.ok(!d.body.textContent.includes('未找到'));
  assert.ok([...d.querySelectorAll('.md p')].some(p => p.textContent === 'Pronunciation: /ˌser.ənˈdɪp.ə.ti/'));
  const freeze = fs.readFileSync('extension/widget-freeze.js', 'utf8');
  assert.ok(freeze.includes("const PAINT = ['opacity', 'transform', 'transform-origin', 'backface-visibility'];"));
});

test('HTML 里的网络图片 / 生成图片: a picture is measured and only one larger than the limit is made smaller', async () => {
  const src = fs.readFileSync('extension/fast-content.js', 'utf8'), settings = require('../extension/settings.js');
  assert.ok(src.includes("if(larger&&k===1){bitmap.close?.();return blob;}"));
  assert.ok(src.includes("const small=await thumbnail(a.blob,1024,'#fff',true);if(small.size<a.blob.size){a.blob=small;a.shrunk=true;}"));
  assert.equal(settings.defaults.htmlMade, 'original');assert.deepEqual(settings.choices.htmlMade, ['original', 'small']);
  assert.ok(src.includes("async function shrinkMade(files,messages){if(cfg().htmlMade!=='small')return;"));
  // A PNG of the chat is kept as a WebP when that is smaller, after the choice above, in the HTML export only (1.3.76).
  assert.ok(src.includes("if(html){await shrinkMade(files,messages);await packPng(files);await fitPictures(messages);}runMark('shrink');"));
  assert.ok(src.includes("files.filter(f=>f.blob?.size>2e5&&/\\.png$/i.test(f.path))"));
  assert.ok(src.includes("const small=await canvasFile(canvas,'image/webp',.9);if(small.size<f.blob.size){f.blob=small;f.packed=true;f.path=f.path.replace(/\\.\\w+$/,'.webp');}"));
  assert.ok(src.includes("messages.filter(m=>m.role!=='user')"));
});

test('HTML: a picture ChatGPT found stands alone in its own frame (its width and shape), a logo whole in it', () => {
  const R = require('../extension/dil-render.js');
  const logo = {type:'image', props:{src:'https://x.example/a.png', width:'64px', ratio:'1:1', fit:'contain', alt:'logo'}, children:[]};
  assert.equal(R.rich(logo), true);assert.equal(R.rich({type:'image', props:{src:'assets/made.png'}, children:[]}), false);
  assert.match(R.toHtml(logo, {live:true, image:src => src}), /style="width:64px;height:64px;object-fit:contain"/);
  assert.match(R.toHtml({...logo, props:{...logo.props, width:'100%', ratio:'21:9', fit:undefined}}, {live:true, image:src => src}), /style="width:100%;max-width:100%;height:auto;aspect-ratio:21\/9"/);
  const src = fs.readFileSync('extension/html-export.js', 'utf8');
  assert.ok(src.includes("parseFloat(node.props?.width) <= 200"));
});

test('HTML: a picture the still cards show is stored once; the working cards get it from there', async () => {
  const travel = JSON.parse(fs.readFileSync('tests/fixtures/prefabs-2026-12/PF-TRAVEL.raw.json', 'utf8'));
  const html = (await runExport(travel, {html:'single', searchImages:true})).html, stored = dataOf(html).messages.flatMap(m => Object.entries(m.images || {}));
  const marked = [...html.matchAll(/<img[^>]* data-u="([^"]*)" src="([^"]*)"/g)];
  assert.ok(marked.length > 20);
  // (The test's pictures all have the same bytes, so only the addresses can be told apart here.)
  for (const [url] of stored) assert.ok(!marked.some(m => m[1] === url), url);
  assert.equal(new Set(marked.map(m => m[1])).size, marked.length);
  assert.ok(fs.readFileSync('extension/html-export.js', 'utf8').includes('images:{...shown(), ...message.images}'));
});

test('a table whose cells hold code with a pipe and formulas keeps every row and column', async () => {
  const B = String.fromCharCode(92);
  const chat = chatOf(['| x | code | use |', '|---|---|---|', '| or | `a ' + B + '| b` | flags |', '| m | $' + B + 'lvert x ' + B + 'rvert$ | abs |', '| n | $' + B + 'min_x f$ | min |'].join('\n'));
  const rows = [...page((await runExport(chat, {html:'single'})).html).querySelectorAll('.md table tr')].map(r => [...r.children].map(c => c.textContent.trim()));
  assert.equal(rows.length, 4);assert.ok(rows.every(r => r.length === 3));
  assert.equal(rows[1][1], 'a | b');assert.equal(rows[2][2], 'abs');assert.equal(rows[3][2], 'min');
  // In the Markdown the note about such a cell stands after the table, not inside a row.
  const md = (await runExport(chat, {})).md;
  assert.match(md, /\| n \| \$[^\n]*\$ \| min \|\n\n> /);assert.ok(md.includes('<code>a &#124; b</code>'));
  // A card's table: its code keeps the backslash the page shows.
  const R = require('../extension/dil-render.js'), c = (...k) => ({type:'table-cell', props:{}, children:k});
  assert.ok(R.toMarkdown({type:'table', props:{}, children:[{type:'table-row', props:{}, children:[c('x'), c('y')]}, {type:'table-row', props:{}, children:[c({type:'code', props:{}, children:['a ' + B + '| b']}), c('z')]}]}).includes('| <code>a &#92;&#124; b</code> | z |'));
});

// The browser passes the wheel from a card's frame on to the page, and Chrome was seen to stop doing so for a whole tab
// (2026-12-10). The card tells the page of each wheel turn it did not use; the page moves itself if it has not moved (1.3.78).
test('a card tells the page of the wheel turns it does not use', async () => {
  const {JSDOM} = require('jsdom'), {CARD_BOOT, pageController} = require('../extension/html-export');
  const w = new JSDOM(CARD_BOOT, {runScripts:'dangerously', pretendToBeVisual:true}).window, told = [];
  w.addEventListener('message', e => {if (e.data?.type === 'dil:wheel') told.push([e.data.x, e.data.y]);});
  const turn = (target, init) => target.dispatchEvent(new w.WheelEvent('wheel', {bubbles:true, cancelable:true, deltaY:100, ...init}));
  const root = w.document.getElementById('root'), stop = w.document.createElement('div');
  stop.addEventListener('wheel', e => e.preventDefault());root.append(stop);
  turn(root);turn(root, {ctrlKey:true});turn(stop);turn(root, {deltaY:-3, deltaMode:1});
  await new Promise(r => setTimeout(r, 30));
  assert.deepEqual(told, [[0, 100], [0, -120]]);
  const page = String(pageController);
  assert.ok(page.includes("else if (d.type === 'dil:wheel') wheelFromCard(d);"));
  assert.ok(page.includes("if (pageMoved >= at - 30) return;ownMove = performance.now() + 80;scrollBy(by(d.x), by(d.y));"));
});

// A card's picture is kept as large as the card shows it, twice over, and never larger than it came (1.3.79).
// The sizes come from the cards as the sandbox drew them; the copies are remade in the HTML export only.
test('a card picture is sized from the box the card shows it in', () => {
  const fs = require('node:fs'), path = require('node:path'), read = f => fs.readFileSync(path.join(__dirname, '..', 'extension', f), 'utf8');
  const src = read('fast-content.js'), render = read('dil-render.js'), sandbox = read('sandbox.js');
  assert.ok(render.includes("return url && r.width > 0 && r.height > 0 ? [url, Math.round(r.width), Math.round(r.height), doc.defaultView.getComputedStyle(img).objectFit] : null;"));
  assert.ok(sandbox.includes("for (const [url, ...box] of boxes || []) (shown[url] ||= []).push(box);"));
  assert.ok(sandbox.includes("return {segments, variants, shown, timings:{"));
  assert.ok(src.includes("function applySnapshot(m,result){m.pictureBoxes=result.shown||null;"));
  assert.ok(src.includes("if(html){await shrinkMade(files,messages);await packPng(files);await fitPictures(messages);}runMark('shrink');"));
  assert.ok(src.includes("const need=Math.min(long,Math.ceil(share*long*2*768/720))"));
  assert.ok(src.includes("if(!(need>0)||(need<=has*1.1&&need>=has*.75))return;"));
});

// 2026-12-11 (1.3.86): a pipe in a formula in a table row is the formula's, not a column's end. Tables come two
// ways: ChatGPT's own Markdown ("$|x|<1$"), and a card's table written out by toMarkdown, which says "|" as "\|"
// and "\|" as "\\|". PRO-09's "\|A\|_2" (a norm) was cut into three cells and its row lost "最大奇异值".
test('a formula in a table keeps its pipes, in ChatGPT\'s own table and in a card\'s', async () => {
  globalThis.marked = globalThis.marked || require('../extension/marked.umd.js');
  const exporter = require('../extension/html-export.js'), dom = new JSDOM('<!doctype html><body>');
  const build = md => exporter.build({title:'T', url:'https://chatgpt.com/c/x', version:'0', form:'single', items:[{id:'m1', role:'assistant', md}], assets:[], warnings:[], exportedAt:'2026-12-11T00:00:00Z', document:dom.window.document});
  const check = async (rows) => {
    const md = ['| 名称 | 公式 | 尾 |', '|---|---|---|', ...rows.map(([name, cell]) => `| ${name} | ${cell} | 尾 |`)].join('\n');
    const doc = page((await build(md)).html), seen = {};
    for (const tr of doc.querySelectorAll('tbody tr, table tr')) if (tr.cells.length && tr.cells[0].textContent.trim() !== '名称') seen[tr.cells[0].textContent.trim()] = tr;
    for (const [name, , tex, kind = 'math'] of rows) {
      const tr = seen[name];assert.ok(tr, name);
      assert.equal(tr.cells.length, 3, name);assert.equal(tr.cells[2].textContent.trim(), '尾', name);
      if (kind === 'math') assert.deepEqual([...tr.cells[1].querySelectorAll('annotation')].map(a => a.textContent), [].concat(tex), name);
      else assert.equal(tr.cells[1].textContent.trim(), tex, name);
    }
  };
  // ChatGPT's own Markdown: what a formula says is TeX; a backslash before a pipe is the table's escape (GFM).
  await check([
    ['绝对值', '$|x|<1$', '|x|<1'],
    ['条件概率', '$P(A|B)$', 'P(A|B)'],
    ['内积', '$\\langle x|y\\rangle$', '\\langle x|y\\rangle'],
    ['括号写法', '\\(|v|\\)', '|v|'],
    ['两个公式', '$|a|$ 和 $|b|$', ['|a|', '|b|']],
    ['大公式', '$$|z|^2$$', '|z|^2'],
    ['转义的竖线', '$\\|y\\|$', '|y|'],
    ['集合', '$\\{x \\mid x>0\\}$', '\\{x \\mid x>0\\}'],
    ['代码', '`a|b`', 'a|b', 'text'],
    ['美元', '价格 $5 和 $6', '价格 $5 和 $6', 'text'],
  ]);
  // A card's table (toMarkdown) writes a formula's pipes as \vert and \Vert, which draw the same: any Markdown
  // reader (here marked without formulas, as GitHub reads it) finds the row's three cells. The HTML page gives the
  // formula its source back, as ChatGPT's page has it.
  const cardRow = tex => render.toMarkdown({type:'table', props:{}, children:[{type:'table-row', props:{}, children:[
    {type:'table-cell', props:{}, children:['x']}, {type:'table-cell', props:{}, children:[{type:'math', props:{}, children:[tex]}]}, {type:'table-cell', props:{}, children:['尾']}]}]});
  const cell = tex => /\|\s*x\s*\|\s*(.+?)\s*\|\s*尾\s*\|/.exec(cardRow(tex).split('\n').find(l => l.includes('尾')))[1];
  const gfm = new (require('../extension/marked.umd.js').Marked)({gfm:true});
  for (const tex of ['\\|A\\|_2', '|x|<1', '\\langle x\\|y\\rangle', '\\left|a\\right|']) assert.deepEqual([...page(gfm.parse(cardRow(tex))).querySelectorAll('tbody tr td')].map(td => td.textContent.trim()).filter((c, i) => i !== 1), ['x', '尾'], tex);
  await check([
    ['范数', cell('\\|A\\|_2'), '\\|A\\|_2'],
    ['卡片绝对值', cell('|x|<1'), '|x|<1'],
    ['卡片内积', cell('\\langle x\\|y\\rangle'), '\\langle x\\|y\\rangle'],
    ['卡片定界符', cell('\\left|a\\right|'), '\\left|a\\right|'],
    // Written so by ChatGPT, \\vert and \\Vert come back the same way: the same TeX.
    ['原文 vert', '$\\vert x\\vert+\\Vert v\\Vert$', '|x|+\\|v\\|'],
  ]);
});

// 1.3.93, from a review: what stands around such a table. Its source in a code block is left as written; amounts of
// money in neighbouring cells are no formula; a table in a list, or without outer pipes, is read the same.
test('a pipe is set aside only in a real table, and money in two cells is not a formula', async () => {
  globalThis.marked = globalThis.marked || require('../extension/marked.umd.js');
  const exporter = require('../extension/html-export.js'), pdf = require('../extension/pdf-export.js'), dom = new JSDOM('<!doctype html><body>');
  const build = async md => page((await exporter.build({title:'T', url:'https://chatgpt.com/c/x', version:'0', form:'single', items:[{id:'m1', role:'assistant', md}], assets:[], warnings:[], exportedAt:'2026-12-11T00:00:00Z', document:dom.window.document})).html);
  const code = ['| h | i |', '|---|---|', '| $\\vert x\\vert$ | `a \\| b` |', '| $a \\| b$ | $|x|$ |'].join('\n');
  for (const [open, lead] of [['```markdown', ''], ['- ```markdown', '  ']]) {
    const d = await build(`${open}\n${code.replace(/^/gm, lead)}\n${lead}\`\`\`\n\n| a | b |\n|---|---|\n| $|x|$ | 尾 |`);
    assert.equal(d.querySelector('pre code').textContent.trim(), code);
    assert.deepEqual([...d.querySelectorAll('tbody tr')].map(r => [r.cells.length, r.cells[1].textContent]), [[2, '尾']]);
  }
  const body = d => [...d.querySelectorAll('tbody tr')].map(r => [...r.cells].map(c => c.querySelector('annotation')?.textContent ?? c.textContent.trim()));
  const money = [['$5', 'US$', 'X'], ['$100', 'A$ 150', 'X'], ['$5', '约 6$', 'X'], ['$5', '$6', 'X'], ['5$', '6$', 'X']], table = list => ['| 价格 | 货币 | 注 |', '|---|---|---|', ...list.map(r => `| ${r.join(' | ')} |`)].join('\n');
  assert.deepEqual(body(await build(table(money))), money);
  assert.deepEqual(body(page(pdf.markdownHtml(table(money), {math:false}))), money);
  assert.deepEqual([...page(pdf.markdownHtml(table(money))).querySelectorAll('tbody tr')].map(r => [...r.cells].map(c => c.textContent)), money);
  assert.deepEqual(body(await build(table([['$5', 'US$', '$|x|$'], ['$|x|$', '$a|b$', '$5']]))), [['$5', 'US$', '|x|'], ['|x|', 'a|b', '$5']]);
  assert.deepEqual(body(await build('a | b | c\n---|---|---\n1 | $|x|$ | 尾')), [['1', '|x|', '尾']]);
  assert.deepEqual(body(await build('- 项\n\n  | a | b |\n  |---|---|\n  | $|x|$ | 尾 |')), [['|x|', '尾']]);
  // 1.3.95, from a second review: a row may have fewer cells than its table, which is no reason to cut a formula; money
  // and a formula in one row; money with the sign last and no space. The PDF reads them the same.
  const mixed = [['| $P(A|B)$ | 注 |', ['P(A|B)', '注', '']], ['| $P(A | B)$ | 注 |', ['P(A | B)', '注', '']], ['|$5|US$|$P(A | B)$|', ['$5', 'US$', 'P(A | B)']], ['| $5 | US$ | $P(A | B)$ |', ['$5', 'US$', 'P(A | B)']], ['|5$|6$|注|', ['5$', '6$', '注']]];
  for (const [line, cells] of mixed) for (const d of [await build(`| a | b | c |\n|---|---|---|\n${line}`), page(pdf.markdownHtml(`| a | b | c |\n|---|---|---|\n${line}`))]) assert.deepEqual(body(d), [cells], line);
  // 1.3.97, from a third review: words before the second amount's sign, and a formula that starts with a number, whole
  // in a short row and beside money; a table of one column whose only pipes are in its line of dashes.
  const grid = (cells, n = cells.length) => `| ${Array(n).fill('h').join(' | ')} |\n|${'---|'.repeat(n)}\n| ${cells.join(' | ')} |`;
  for (const [cells, n] of [[['$5', '约 US$ 9', 'NEXT'], 3], [['$5', 'CAD$ 9', 'NEXT'], 3], [['$100', '￥700', 'USD$ 10'], 3], [['**$5**', '**US$ 9**', 'NEXT'], 3], [['$5', 'US$ 6', '$2|x|+1$'], 3], [['$2|x|+1$', 'V'], 5], [['$2|A|$', 'V'], 4], [['$5 + tax', 'US$ 9'], 2], [['$5 + tax', 'A$ 150', '注'], 3], [['$2x+1 | 3$', 'V'], 3], [['$2 + x | 3$', 'V'], 3], [['$5', '\\(|y|\\)', 'US$ 9'], 3]])
    for (const d of [await build(grid(cells, n)), page(pdf.markdownHtml(grid(cells, n)))]) assert.deepEqual(body(d), [[...cells.map(c => /^\$2.*\|/.test(c) ? c.slice(1, -1) : c.replace(/\*\*|\\[()]/g, '')), ...Array(n - cells.length).fill('')]], cells.join());
  for (const [cell, want] of [['$|x|$', '|x|'], ['`a|b`', 'a|b']]) for (const d of [await build(`Title\n|---|\n| ${cell} |`), page(pdf.markdownHtml(`Title\n|---|\n| ${cell} |`))]) assert.deepEqual(body(d), [[want]], cell);
  // 1.3.99: a formula that is nothing but pipes, alone in its cell; a link or a name with marks between two prices.
  for (const [line, want] of [['$|$ | 竖线 | KEEP', ['|', '竖线', 'KEEP']], ['$||$ | 范数 | KEEP', ['||', '范数', 'KEEP']], ['竖线 | \\$5 | $|$', ['竖线', '$5', '|']], ['$5 | [官网](https://example.org/p?id=1) | US$ 9', ['$5', '官网', 'US$ 9']], ['$5 | product_id | US$ 15', ['$5', 'product_id', 'US$ 15']], ['$5 | \\$10 | A$', ['$5', '$10', 'A$']]])
    for (const d of [await build(`| a | b | c |\n|---|---|---|\n| ${line} |`), page(pdf.markdownHtml(`| a | b | c |\n|---|---|---|\n| ${line} |`))]) {
      assert.deepEqual(body(d), [want], line);if (line.includes('官网')) assert.equal(d.querySelector('td a')?.getAttribute('href'), 'https://example.org/p?id=1');
    }
  for (const [line, want] of [['$|$ | 竖线', ['|', '竖线']], ['竖线 | $|$', ['竖线', '|']]]) for (const d of [await build('a | b\n---|---\n' + line), page(pdf.markdownHtml('a | b\n---|---\n' + line))]) assert.deepEqual(body(d), [want], line);
  assert.equal(page(pdf.markdownHtml('Title\n---\ntext')).querySelectorAll('table').length, 0);
  // Any prices and formulas in any order, in tables of one to five columns, with up to three cells missing: each cell
  // where it was written. ChatGPT writes "\$5"; a reader's own table may not.
  const formulas = ['$|$', '$|x|$', '$P(A|B)$', '$P(A | B)$', '$2|x|+1$', '$x^2$', '$0.9$'], prices = ['$5', '$1,200', '$20 (Plus)', 'US$', 'A$ 150', '约 US$ 9', 'US$157', '$5 + tax', '5$', '**$5**', '$0.15 / 1M'], words = ['注', '`a|b`', '3', 'a_b', '[x](https://e.org/?q=1)'];
  const alone = new Map([...formulas, ...prices, ...words].map(c => [c, page(pdf.markdownHtml(c)).body.textContent.trim()]));
  let seed = 3;const rnd = n => (seed = (seed * 1103515245 + 12345) & 0x7fffffff, (seed >> 8) % n);
  for (const escaped of [false, true]) {
    const rows = {};for (let k = 0; k < 2000; k++) {const n = 1 + rnd(5), all = [...formulas, ...prices, ...words];(rows[n] ??= []).push(Array.from({length:rnd(4) ? n : Math.max(1, n - 1 - rnd(3))}, () => all[rnd(all.length)]));}
    for (const [n, list] of Object.entries(rows)) {
      const said = list.map(r => `| ${r.map(c => escaped && prices.includes(c) ? c.replace(/\$/g, '\\$') : c).join(' | ')} |`).join('\n');
      const got = body(page(pdf.markdownHtml(`| ${Array(+n).fill('h').join(' | ')} |\n|${'---|'.repeat(+n)}\n${said}`)));
      list.forEach((r, i) => assert.deepEqual(got[i].map(c => c.trim()), Array.from({length:+n}, (_, k) => r[k] ? alone.get(r[k]) : ''), r.join(' | ')));
    }
  }
  // The PDF too: a table's source in a list's code block as written, and a table without outer pipes whole.
  assert.equal(page(pdf.markdownHtml('- ~~~md\n  | $\\|x\\|$ | END |\n  ~~~')).querySelector('pre').textContent, '| $\\|x\\|$ | END |');
  assert.deepEqual(body(page(pdf.markdownHtml('A | B\n---|---\n$|x|$ | END'))), [['|x|', 'END']]);
  // The line right under a table, with no empty line between (1.3.95: it was gone, in the HTML).
  for (const wrap of [s => s, s => s.replace(/^/gm, '> '), s => s.replace(/^/gm, '  ').replace(/^ /, '-')]) for (const [next, sel] of [['# NEXT\n后文', 'h1,h2,h3'], ['- NEXT', 'li'], ['> NEXT', 'blockquote'], ['```js\nNEXT\n```', 'pre'], ['***\nNEXT', 'p, li']]) {
    const text = wrap(`| a | b |\n|---|---|\n| $|x|$ | 尾 |\n${next}`);
    for (const d of [await build(text), page(pdf.markdownHtml(text))]) {assert.ok([...d.querySelectorAll(sel)].some(e => e.textContent.includes('NEXT')), text);assert.equal(d.body.textContent.split('NEXT').length, 2);assert.equal(d.querySelectorAll('tbody tr').length, 1);}
  }
  // What follows a table is all there.
  const after = await build('| a | b |\n|---|---|\n| $|x|$ | `c|d` |\n\n后文 $|y|$\n\n- 项');
  assert.match(after.querySelector('.md').textContent, /c\|d[\s\S]*后文[\s\S]*项/);
});

// With 保留效果, a name in angle brackets that is no HTML tag vanished ("Vec<T>" became "Vec", 1.3.93).
test('a name in angle brackets that is no tag stays in the HTML as text; tags keep working', async () => {
  globalThis.marked = globalThis.marked || require('../extension/marked.umd.js');
  const exporter = require('../extension/html-export.js'), dom = new JSDOM('<!doctype html><body>');
  const md = async text => page((await exporter.build({title:'T', url:'https://chatgpt.com/c/x', version:'0', form:'single', items:[{id:'m1', role:'assistant', md:text}], assets:[], warnings:[], exportedAt:'2026-12-11T00:00:00Z', document:dom.window.document})).html).querySelector('.md');
  assert.equal((await md('用 Vec<T> 和 Map<Key>，<my-part a="1">里</my-part>')).textContent.trim(), '用 Vec<T> 和 Map<Key>，<my-part a="1">里</my-part>');
  assert.equal((await md('<Config>\n内容\n</Config>')).textContent.trim(), '<Config>\n内容\n</Config>');
  const kept = await md('H<sub>2</sub>O <mark>重点</mark> <section>段</section>\n\n<details><summary>更多</summary>\n\n内\n\n</details>');
  assert.equal(kept.querySelector('sub').textContent, '2');assert.ok(kept.querySelector('mark') && kept.querySelector('details summary'));assert.doesNotMatch(kept.textContent, /</);
  const svg = await md('<svg viewBox="0 0 9 9"><linearGradient id="g"></linearGradient><circle r="4"><animate attributeName="r"></animate></circle></svg>');
  assert.ok(svg.querySelector('svg circle'));assert.doesNotMatch(svg.textContent, /</);
});

// Pictures the image tool made are drawn as on ChatGPT (2026-12-11): one alone at the width its shape gets there;
// two or more from one message, one large with a column of small ones (made by the page's script), and in print
// every one in turn. A picture not made by the tool (a plot, a user's) stays as it was.
test('导出设置 in the head: one row for each thing a setting decided, saying what was done and where to change it', async () => {
  globalThis.marked = globalThis.marked || require('../extension/marked.umd.js');
  const exporter = require('../extension/html-export.js'), dom = new JSDOM('<!doctype html><body>');
  const png = new Blob([Uint8Array.from([137, 80, 78, 71])], {type:'image/png'});
  const build = async (item, assets = [], more = {}) => page((await exporter.build({title:'T', url:'https://chatgpt.com/c/x', version:'0', form:'folder', exportedAt:'2026-12-11T00:00:00Z', document:dom.window.document, warnings:[], maps:true,
    items:[{id:'m1', role:'assistant', md:'文字', ...item}], assets:assets.map(a => ({blob:png, ...a})), ...more})).html);
  const rows = d => [...d.querySelectorAll('.set-box > div')].map(r => {const dd = r.querySelector('dd').cloneNode(true);dd.querySelector('.cx-info').remove();return [r.querySelector('dt').textContent, dd.textContent];});
  // Nothing a setting decided: no button, no table.
  let d = await build({});assert.equal(d.querySelector('.set-open, .set-box'), null);
  // Generated pictures: as made, or smaller when the file holds a smaller copy (not because the setting says so).
  const made = {md:'![a](assets/a.png)', images:[{fileId:'a', made:true, width:1254, height:1254}]};
  assert.deepEqual(rows(await build(made, [{path:'assets/a.png', fileId:'a'}])), [['生成图片', '原图']]);
  d = await build(made, [{path:'assets/a.png', fileId:'a', shrunk:true}]);assert.deepEqual(rows(d), [['生成图片', '已压缩']]);
  // A large PNG kept at its size is a WebP (packPng): not called the original file.
  assert.deepEqual(rows(await build(made, [{path:'assets/a.png', fileId:'a', packed:true}])), [['生成图片', '尺寸不变，转成 WebP']]);
  assert.ok(fs.readFileSync('extension/fast-content.js', 'utf8').includes("f.packed=true;f.path=f.path.replace(/\\.\\w+$/,'.webp')"));
  // Folded until asked; each row's ⓘ says where the setting is, for the eye and for a screen reader.
  assert.ok(d.querySelector('.set-box').hidden);assert.equal(d.querySelector('header.top .set-open button').textContent, '导出设置');
  const tip = d.querySelector('.set-box .cx-info');assert.match(tip.getAttribute('aria-label'), /在导出器里改：设置 › HTML 网页 › 生成图片 原图: /);assert.match(tip.querySelector('.cx-where').textContent, /HTML 网页 › 生成图片$/);
  // The choices stand one on a line, each with its name apart (1.3.94: they ran on in one line).
  assert.deepEqual([...tip.querySelectorAll('.cx-choices > b')].map(b => [b.textContent, b.nextElementSibling.textContent]), [['原图', '尺寸不变，大的 PNG 转成 WebP'], ['压缩', '存成 JPEG，最大 1600 px']]);
  // One Python drew is made smaller by the same setting, and said so (1.3.93). The reader's own picture is no generated one.
  assert.deepEqual(rows(await build({md:'![a](assets/a.png)', images:[{fileId:'a'}]}, [{path:'assets/a.png', fileId:'a', shrunk:true}])), [['生成图片', '已压缩']]);
  assert.equal((await build({role:'user', md:'![a](assets/a.png)', images:[{fileId:'a'}]}, [{path:'assets/a.png', fileId:'a'}])).querySelector('.set-box'), null);
  // Pictures from the web: what was left out and what was made smaller are said apart.
  const web = {md:'![a](assets/ui-1.png)'}, at = shrunk => [{path:'assets/ui-1.png', kind:'ui-image', shrunk}];
  assert.deepEqual(rows(await build(web, at())), [['网络图片', '原图']]);
  assert.deepEqual(rows(await build(web, at(true))), [['网络图片', '已压缩']]);
  assert.deepEqual(rows(await build({...web, leftOut:true}, at())), [['网络图片', '每组只留页面上显示的 3 张']]);
  assert.deepEqual(rows(await build({...web, leftOut:true}, at(true))), [['网络图片', '每组只留页面上显示的 3 张 · 已压缩']]);
  // Tags written in an answer that work here, as ChatGPT shows them as text; the setting is in another group.
  // Not for a tag the filter removes, nor for a name that is no tag and stays text (1.3.93).
  for (const none of [['button'], ['script', 'iframe'], ['T'], ['my-part'], []]) assert.deepEqual(rows(await build({keptHtml:none})), [], none.join());
  d = await build({keptHtml:['button', 'details']});assert.deepEqual(rows(d), [['折叠块等特殊标签', '保留效果']]);
  assert.match(d.querySelector('.set-box .cx-info').getAttribute('aria-label'), /设置 › Markdown[^›]* › 折叠块等特殊标签 转成文字: /);
  // The button opens and closes the table.
  const win = new JSDOM(d.documentElement.outerHTML, {runScripts:'dangerously', pretendToBeVisual:true}).window, button = win.document.querySelector('.set-open button'), box = win.document.querySelector('.set-box');
  button.click();assert.equal(box.hidden, false);assert.equal(button.getAttribute('aria-expanded'), 'true');
  button.click();assert.equal(box.hidden, true);win.close();
});
test('导出设置, from real exports: a gallery cut to three, and the map button on or off', async () => {
  const raw = JSON.parse(fs.readFileSync('tests/fixtures/genui-2026-12/GENUI-L2.raw.json', 'utf8'));
  const head = async storage => [...page((await runExport(raw, {html:'single', searchImages:true, storage})).html).querySelectorAll('.set-box > div')].map(r => r.textContent);
  const shown = await head({}), full = await head({'chatExport.htmlGallery':'"full"', 'chatExport.exportKind':'"html"'}), early = await head({'chatExport.exportKind':'"html"'});
  const web = rows => rows.find(r => r.startsWith('网络图片'));
  assert.match(web(shown), /^网络图片每组只留页面上显示的 3 张/);assert.match(web(early), /^网络图片每组只留页面上显示的 3 张/);
  assert.match(web(full), /^网络图片原图/);
  // A reply with <details> in it: the row is there only when the tags are kept, and not for a reply without any.
  const plain = md => ({title:'t', current_node:'m', mapping:{m:{parent:null, children:[], message:{id:'m', author:{role:'assistant'}, content:{parts:[md]}}}}});
  const tags = async (md, how) => [...page((await runExport(plain(md), {html:'single', storage:{chatExportProseHtml:how}})).html).querySelectorAll('.set-box dt')].map(x => x.textContent);
  const fold = '<details><summary>更多</summary>\n\n内容\n\n</details>';
  assert.deepEqual(await tags(fold, 'keep'), ['折叠块等特殊标签']);assert.deepEqual(await tags(fold, 'escape'), []);assert.deepEqual(await tags('a < b，`<br>`', 'keep'), []);
  assert.deepEqual(await tags('<button>点我</button>', 'keep'), []);
  // Read for another format first (every picture was downloaded), then exported as HTML: the folded ones go all the same (1.3.93).
  const url = /"content_url":"([^"]+)"/g, folded = require('../extension/fast-text').parseTree(raw).messages.flatMap(m => m.dil ? require('../extension/fast-text').dilFoldedUrls(m.dil) : []);
  assert.ok(folded.length >= 9 && url.test(JSON.stringify(raw)));
  const held = async storage => {const d = page((await runExport(raw, {html:'single', searchImages:true, storage})).html), has = new Set([...dataOf(d).messages.flatMap(m => Object.keys(m.images || {})), ...[...d.querySelectorAll('img[data-u]')].map(i => i.dataset.u)]);return folded.filter(u => has.has(u)).length;};
  assert.equal(await held({}), 0);assert.equal(await held({'chatExport.exportKind':'"html"'}), 0);
  assert.equal(await held({'chatExport.htmlGallery':'"full"', 'chatExport.exportKind':'"html"'}), folded.length);
  // A folded picture that stands alone in the answer too keeps its file there (1.3.95: only its name was left).
  // With a width and a shape of its own, as ChatGPT's pictures mostly have, it stands in the text as a mark (1.3.97).
  for (const size of ['', ',ratio:"4:3",width:"300px"', ',ratio:"4:3",width:"180px"']) for (const storage of [{}, {'chatExport.exportKind':'"html"'}]) {
    const again = JSON.parse(JSON.stringify(raw)), tail = '__dil.jsx("caption",null,__dilConstants["38"])';let put = 0;
    for (const n of Object.values(again.mapping)) {const dil = n.message?.metadata?.model_dil_v2;if (dil?.code?.includes(tail) && JSON.stringify(dil).includes(folded[0])) {put++;dil.code = dil.code.replace(tail, () => `__dil.jsx("image",{src:${JSON.stringify(folded[0])},alt:"再放一次"${size}}),${tail}`);}}
    assert.equal(put, 1);const d = page((await runExport(again, {html:'single', searchImages:true, storage})).html);
    assert.match(d.querySelector('img[alt="再放一次"]')?.getAttribute('src') || '', /^data:image/);assert.equal(d.querySelectorAll('.gallery.bento > img').length, 3);
  }
  // The same where ChatGPT puts a picture in a row of a table or a list (a place and its photo), or in a card (1.3.98).
  const again = '__dil.jsx(AsyncImage,{alt:"再放一次",__resolutionId:"again"})', places = [again, `__dil.jsx("list",null,__dil.jsx("list-item",null,${again}))`, `__dil.jsx("table",null,__dil.jsx("table-row",null,__dil.jsx("table-cell",null,"h")),__dil.jsx("table-row",null,__dil.jsx("table-cell",null,${again})))`, `__dil.jsx("card",null,${again})`];
  for (const place of places) for (const storage of [{}, {'chatExport.exportKind':'"html"'}]) {
    const tree = JSON.parse(JSON.stringify(raw)), tail = '__dil.jsx("caption",null,__dilConstants["38"])', dil = Object.values(tree.mapping).map(n => n.message?.metadata?.model_dil_v2).find(d => d?.code?.includes(tail) && JSON.stringify(d).includes(folded[0])), results = dil.appData.opGenui.componentResults;
    results.again = JSON.parse(JSON.stringify(Object.values(results).find(r => r.componentName === 'AsyncImage')));results.again.state.images = [{content_url:folded[0], url:'https://example.com/', title:'再放一次'}];
    dil.code = dil.code.replace(tail, () => `${place},${tail}`);const d = page((await runExport(tree, {html:'single', searchImages:true, storage})).html);
    assert.match(d.querySelector('img[alt="再放一次"]')?.getAttribute('src') || '', /^data:image/, place);assert.equal(d.querySelectorAll('.gallery.bento > img').length, 3);
  }
  // A map whose picture could not be taken is not said to show one (1.3.93).
  for (const maps of [true, false]) {const d = page((await runExport(load('09'), {html:'single', maps})).html);assert.ok(d.querySelector('.map-missing') && !d.querySelector('.map-shot'));
    assert.doesNotMatch(d.querySelector('.set-map .cx-info').getAttribute('aria-label') + d.querySelector('figure.map .info div').textContent, /画面|截图/);}
  const map = async maps => [...page((await runExport(load('09'), {html:'single', maps})).html).querySelectorAll('.set-map dd')].map(r => r.firstChild.textContent);
  assert.deepEqual(await map(true), ['可点按钮联网加载']);assert.deepEqual(await map(false), ['不联网']);
});
test('generated pictures: one alone by its shape, two or more as one large and a column of small ones', async () => {
  globalThis.marked = globalThis.marked || require('../extension/marked.umd.js');
  const exporter = require('../extension/html-export.js'), dom = new JSDOM('<!doctype html><body>');
  const png = new Blob([Uint8Array.from([137, 80, 78, 71])], {type:'image/png'});
  const pic = (id, width, height, made = true) => ({fileId:id, width, height, alt:'生成图片', ...(made ? {made} : {})});
  const build = async (images, md) => page((await exporter.build({title:'T', url:'https://chatgpt.com/c/x', version:'0', form:'folder', exportedAt:'2026-12-11T00:00:00Z', document:dom.window.document, warnings:[],
    items:[{id:'m1', role:'assistant', md, images}], assets:images.map(i => ({path:`assets/${i.fileId}.png`, blob:png, fileId:i.fileId}))})).html);
  const md = images => images.map(i => `![生成图片](assets/${i.fileId}.png)`).join('\n\n');
  // One alone: no column, its width by its shape.
  const one = [pic('a', 1055, 1491)];let doc = await build(one, md(one));
  assert.equal(doc.querySelectorAll('.gen-group').length, 0);assert.equal(doc.querySelector('figure.gen-one').dataset.size, 'w400');
  // Several, of different shapes: one group holding each once.
  const many = [pic('a', 1254, 1254), pic('b', 2172, 724), pic('c', 1448, 1086)];doc = await build(many, md(many));
  const group = doc.querySelector('.gen-group');assert.ok(group);
  assert.deepEqual([...group.querySelectorAll('.gen-main figure')].map(f => f.dataset.size), ['w400', 'wide', 'w480']);
  assert.equal(doc.querySelectorAll('.md img').length, 3);
  // A plot (not made by the image tool) beside them is left a picture of its own.
  const mixed = [pic('a', 1254, 1254), pic('p', 800, 600, false)];doc = await build(mixed, md(mixed));
  assert.equal(doc.querySelectorAll('.gen-group, .gen-one').length, 0);
  // The page's script: the column from the large pictures, a click shows that one; print shows them all.
  const css = exporter.PAGE_CSS;
  assert.match(css, /@media print\{\.gen-thumbs\{display:none\}\.gen-group\.js \.gen-main figure\{display:block\}/);
  const win = new JSDOM(`<!doctype html><body><div class="md"><div class="gen-group"><div class="gen-main">${many.map(i => `<figure data-size="w400"><img src="x${i.fileId}.png"></figure>`).join('')}</div></div></div><script type="application/json" id="export-data">{"messages":[]}</script>`, {runScripts:'outside-only', pretendToBeVisual:true}).window;
  win.eval(`(${exporter.pageController})(${exporter.gunzip})`);
  const buttons = win.document.querySelectorAll('.gen-thumbs button');assert.equal(buttons.length, 3);
  buttons[2].click();
  assert.deepEqual([...win.document.querySelectorAll('.gen-main figure')].map(f => f.classList.contains('on')), [false, false, true]);
});
