// Markdown 写法 (profile): what 基础 and GitHub 风格 do with many pictures, a card's words, its other states and
// embedded apps. GitHub 风格 is the default and puts them in boxes GitHub draws; 基础 uses no callouts at all.
// Obsidian (its own Markdown) folds them, as the PDF does.
const test = require('./private-fixtures.cjs'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const {JSDOM} = require('../scripts/i18n-env.cjs');
const {runExport:exportIn} = require('../scripts/edge-harness.cjs');
// Since 1.5.14 Obsidian's Markdown is the one saved to Obsidian (保存到 → 直接下载 in the harness), not a 写法:
// style('obsidian') below stands for that.
const runExport = (raw, o = {}) => {const {chatExportProfile:p, ...storage} = o.storage || {};return exportIn(raw, p === 'obsidian' ? {mode:'obsidian', ...o, storage} : o);};
const S = require('../extension/settings.js');
const J = JSON.stringify, style = v => ({chatExportProfile:v}), originals = {'chatExport.galleryOriginals':'true'}, gallery = v => ({'chatExport.gallery':JSON.stringify(v)});
const noHtml = {...style('obsidian'), 'chatExport.obsidianFormat':'false'};

// n search pictures in a row, then (card) a card with a word in it.
function raw(n, {card = false, after = ''} = {}) {
  const code = `DIL.render(__dil.jsx(()=>__dil.jsx(__dil.Fragment,null,__dil.jsx("text",null,"图集"),__dil.jsx(AsyncImageGroup,{"__resolutionId":"g"}),__dil.jsx("text",null,"后文")${card ? ',__dil.jsx("box",{border:true},__dil.jsx("checkbox",{label:"开关",name:"c"}),__dil.jsx("text",null,"卡片里的字"))' : ''}${after})))`;
  const images = Array.from({length:n}, (_, i) => ({content_url:`https://cdn.example/${i + 1}.jpg`, title:`图 ${i + 1}`}));
  const dil = {code, constants:{}, requiredComponents:['AsyncImageGroup'], appData:{opGenui:{componentResults:{g:{componentName:'AsyncImageGroup', status:'resolved', state:{images}}}}}, fallbackMarkdown:'x'};
  return {conversation_id:'6ad0d397-0000-83e9-a872-c74862120096', title:'t', current_node:'m', mapping:{m:{parent:null, children:[], message:{id:'m', author:{role:'assistant'}, content:{content_type:'text', parts:['x']}, metadata:{model_dil_v2:dil}}}}};
}
const out = async (n, v, o = {}) => {const r = await runExport(raw(n, o), {searchImages:true, storage:{...v && style(v), ...gallery(o.gallery || 'sheet'), ...o.keep !== false && originals}, ...o.run});assert.deepEqual(r.errors, []);return r;};
const body = md => md.slice(md.indexOf('图集'));
const links = n => Array.from({length:n}, (_, i) => `[${i + 1}](assets/ui-m-${i + 1}.png)`).join(' · ');

test('GitHub 风格 is the default, 基础 the other; Obsidian is the note saved to Obsidian', () => {
  assert.equal(S.defaults.profile, 'generic');assert.deepEqual(S.choices.profile, ['basic', 'generic']);
  assert.equal('mdLayout' in S.defaults, false, 'the old setting is gone');
  const l = v => S.layout({...S.defaults, ...v}, 'zip');
  assert.deepEqual([l({profile:'basic'}), l({}), S.layout({...S.defaults}, 'obsidian')], ['open', 'box', 'fold']);
});

test('基础: one picture of them all and the originals under it; no callouts anywhere', async () => {
  for (const n of [2, 3, 4, 5, 8]) {
    const r = await out(n, 'basic', {card:true}), md = body(r.md);
    assert.ok(md.startsWith(`图集\n\n![搜索图片（${n} 张）](assets/strip-m-1.jpg)\n\n原图：${links(n)}\n\n后文`), md);
    assert.equal([...r.files.keys()].filter(f => f.startsWith('assets/strip-')).length, 1);
    for (const [, p] of r.md.matchAll(/\]\((assets\/[^)]+)\)/g)) assert.ok(r.files.has(p), p);
    assert.match(md, /!\[交互卡片\]\(assets\/card-m-1\.png\)\n\n> \*\*卡片文字\*\*\n>\n> /);
    assert.doesNotMatch(md, /\[!|<details/);
  }
});

test('a single picture stays itself', async () => {
  for (const v of ['basic', 'generic']) {const r = await out(1, v);assert.match(r.md, /\]\(assets\/ui-m-1\.png\)/);assert.doesNotMatch(r.md, /strip-|原图/);}
});

test('GitHub 风格: the picture of them all, words and links in boxes that GitHub draws, none folded', async () => {
  const md = body((await out(8, null, {card:true})).md);
  assert.ok(md.startsWith(`图集\n\n![搜索图片（8 张）](assets/strip-m-1.jpg)\n\n> [!NOTE]\n> 原图：${links(8)}\n\n后文`), md);
  assert.match(md, /> \[!NOTE\]\n> \*\*卡片文字\*\*\n>\n> /);
  // GitHub knows the type only alone on its line.
  assert.deepEqual(md.split('\n').filter(l => /\[!/.test(l)).filter(l => l !== '> [!NOTE]'), []);
});

test('Obsidian without HTML folds the card\'s words', async () => {
  const r = await runExport(raw(3, {card:true}), {searchImages:true, storage:noHtml});
  assert.deepEqual(r.errors, []);assert.match(r.md, /> \[!note\]- 卡片文字\n> /);assert.doesNotMatch(r.md, /\[!NOTE\]|<div/);
});

test('a picture that was not saved is left out of the sheet and linked at its web address', async () => {
  const respond = (p, w) => p === 'https://cdn.example/2.jpg' ? {ok:false, status:404, headers:{get:() => null}} : null;
  const message = m => {if (m?.type === 'archive:image') return m.url.endsWith('/2.jpg') ? {error:'HTTP 404'} : {data:'iVBORw0KGgo=', type:'image/png'};};
  const r = await out(5, 'basic', {run:{searchImages:false, respond, message}}), md = body(r.md);
  assert.match(md, /!\[搜索图片（4 张）\]\(assets\/strip-m-1\.jpg\)\n\n原图：\[1\]\(assets\/[^)]+\) · \[2\]\(https:\/\/cdn\.example\/2\.jpg\) · \[3\]/);
  const o = await runExport(raw(5), {respond, message, storage:{...style('obsidian'), ...gallery('box')}});
  assert.match(o.md, /<\/div>\n\n!\[图 2\|200\]\(https:\/\/cdn\.example\/2\.jpg\)\n\n后文/);
});

test('blank lines in code beside a gallery stay as they were', async () => {
  const r = await out(3, 'basic', {after:',__dil.jsx("text",null,"尾")'});
  assert.match(body(r.md), /后文\n\n?尾/);
  const code = raw(3);code.mapping.m.message.metadata.model_dil_v2.code = code.mapping.m.message.metadata.model_dil_v2.code.replace('__dil.jsx("text",null,"后文")', '__dil.jsx("codeblock",{language:"text"},"a\\n\\n\\nb")');
  const c = await runExport(code, {searchImages:true});
  if (c.md.includes('```')) assert.match(c.md, /a\n\n\nb/);
});

test('Obsidian goes its own way; its embedded shape for two, three and more pictures, the fourth folded as on ChatGPT', async () => {
  for (const [n, ratio, cut] of [[2, '2.6', 0], [3, '1.82', 0], [4, '1.82', 1], [6, '1.82', 3]]) {
    const r = await runExport(raw(n), {searchImages:true, storage:{...style('obsidian'), ...gallery('box')}}), line = r.md.split('\n').find(l => l.startsWith('<div style="margin:12px 0">'));
    assert.ok(line.includes(`aspect-ratio:${ratio};`), `${n}`);
    const doc = new JSDOM(line).window.document;
    assert.equal(doc.querySelectorAll('a.internal-link>img').length, n);assert.equal(doc.querySelectorAll('details a').length, cut);
    assert.doesNotMatch(r.md, /strip-|原图/);
  }
});

const fixture = (dir, name) => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', dir, `${name}.raw.json`), 'utf8'));
test('the PDF keeps the strip it had, whatever the style', async () => {
  for (const v of ['basic', 'generic']) {
    const r = await runExport(fixture('genui-2026-12', 'GENUI-L2'), {searchImages:true, mode:'pdf', storage:style(v)});
    assert.match(r.pdf.md, /!\[搜索图片（12 张）\]\(assets\/strip-[^)]+\)\n\n> \[!note\]- 原图（12 张）\n> - \[/, v);
  }
});

test('without 保留图集原图 (the default) only the one picture of them all is saved', async () => {
  assert.equal(S.defaults.galleryOriginals, false);
  const saved = r => [...r.files.keys()].filter(f => f.startsWith('assets/ui-')).sort();
  for (const v of ['basic', 'generic']) {
    let r = await out(3, v, {keep:false});
    assert.ok(body(r.md).startsWith('图集\n\n![搜索图片（3 张）](assets/strip-m-1.jpg)\n\n后文'), v);assert.deepEqual(saved(r), [], v);
    r = await out(8, v, {keep:false});
    assert.doesNotMatch(r.md, /原图/);assert.deepEqual(saved(r), [], v);
    for (const [, p] of r.md.matchAll(/\]\((assets\/[^)]+)\)/g)) assert.ok(r.files.has(p), p);
    assert.equal((await out(1, v, {keep:false})).md.includes('](assets/ui-m-1.png)'), true, 'a single picture stays');
  }
  // The raw data (附带界面数据) does not name files that are not there.
  const ui = await out(5, 'basic', {keep:false, run:{storage:{...gallery('sheet'), 'chatExport.uiFolder':'true'}}});
  assert.deepEqual(JSON.parse(String(await ui.files.get('ui/msg-m.json').text?.() ?? ui.files.get('ui/msg-m.json'))).localAssets, {});
  // Obsidian shows the originals themselves.
  const o = await runExport(raw(5), {searchImages:true, storage:{...style('obsidian'), ...gallery('box')}});assert.equal(saved(o).length, 5);
});

test('without 保留图集原图 a picture that was not saved is still linked', async () => {
  const respond = p => p === 'https://cdn.example/2.jpg' ? {ok:false, status:404, headers:{get:() => null}} : null;
  const message = m => {if (m?.type === 'archive:image') return m.url.endsWith('/2.jpg') ? {error:'HTTP 404'} : {data:'iVBORw0KGgo=', type:'image/png'};};
  for (const [v, want] of [['basic', '原图：[2](https://cdn.example/2.jpg)'], ['generic', '> [!NOTE]\n> 原图：[2](https://cdn.example/2.jpg)']]) {
    const r = await out(5, v, {keep:false, run:{searchImages:false, respond, message}});
    assert.ok(body(r.md).includes(want + '\n\n后文'), r.md);
  }
});

test('other states of a card: a heading, a box or a folded note', async () => {
  const load = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'edge-2026-10', 'EDGE-01.raw.json'), 'utf8'));
  for (const [storage, want] of [[style('basic'), /\n#{3,6} 卡片在其他状态下的内容（卡片图是默认状态）\n\n\*\*选择「控件」时\*\*/], [{}, /> \[!NOTE\]\n> \*\*卡片在其他状态下的内容（卡片图是默认状态）\*\*\n>\n> \*\*选择「控件」时\*\*/], [noHtml, /> \[!note\]- 卡片在其他状态下的内容（卡片图是默认状态）\n> \*\*选择「控件」时\*\*/]])
    assert.match((await runExport(load, {storage})).md, want, J(storage));
});

// The row in the settings and the ⓘ in the export menu.
function page(resident, stored = {}) {
  const dom = new JSDOM('<div></div>', {url:'https://chatgpt.com/c/chat', runScripts:'outside-only'}), w = dom.window;
  w.fetch = async p => ({ok:true, json:async () => p === '/api/auth/session' ? {accessToken:'t'} : raw(1)});
  w.Element.prototype.scrollIntoView = () => {};
  if (resident) w.ChatExportResident = true;
  for (const [k, v] of Object.entries(stored)) w.localStorage.setItem(k, v);
  for (const f of ['fast-text.js', 'settings.js', 'ui-kit.js', 'fast-content.js']) w.eval(fs.readFileSync(path.join(__dirname, '../extension', f), 'utf8'));
  return {w, dom, ui:w.document.querySelector('[data-archive-owned="fast-text"]').shadowRoot, dock:w.document.querySelector('[data-archive-owned="fast-text-dock"]').shadowRoot};
}
const tick = () => new Promise(r => setTimeout(r, 5));
// 1.5.14 (E): 写法 is Markdown's, two buttons; 卡片用 HTML is Obsidian's; the pictures of both have a group of their own.
test('the setting: 写法 has two buttons under Markdown; 卡片用 HTML is under Obsidian; the pictures in a group for both', async () => {
  const {w, dom, ui} = page(false), row = ui.querySelector('[data-row="profile"]'), seg = ui.getElementById('profile'), cards = ui.querySelector('[data-row="obsidianFormat"]');
  assert.deepEqual([...seg.querySelectorAll('button')].map(b => b.textContent), ['基础', 'GitHub 风格']);
  assert.equal(seg.value, 'generic');assert.equal(row.closest('[data-group]').dataset.group, 'md');assert.equal(row.querySelector('[data-help]').dataset.help, 'md-style');
  assert.equal(cards.closest('[data-group]').dataset.group, 'obs');assert.equal(cards.querySelector('[data-help]').dataset.help, 'cards-html');
  assert.deepEqual(['gallery', 'galleryOriginals', 'cardText'].map(k => ui.querySelector(`[data-row="${k}"]`).closest('[data-group]').dataset.group), ['pics', 'pics', 'pics']);
  for (const v of ['basic', 'generic']) {seg.querySelector(`[data-v="${v}"]`).click();await tick();assert.equal(w.localStorage.getItem('chatExportProfile'), v);}
  assert.equal(row.querySelector('.xnote'), null, 'no line under a row (decision 0017)');
  for (const r of [row, cards]) assert.equal(r.classList.contains('dim'), false);
  dom.window.close();
});
test('the switch 保留原图: off at first, its ⓘ opens the help, for every style', async () => {
  const {w, dom, ui} = page(false), row = ui.querySelector('[data-row="galleryOriginals"]'), sw = ui.getElementById('galleryOriginals');
  assert.equal(sw.checked, false);assert.equal(row.querySelector('.lab b').title, '关 · 大图缩小，ZIP 更小');
  sw.click();await tick();
  assert.equal(w.localStorage.getItem('chatExport.galleryOriginals'), 'true');assert.equal(row.querySelector('.lab b').title, '开 · 每张图按原来的大小存');
  const help = fs.readFileSync(path.join(__dirname, '../extension/help.html'), 'utf8');
  for (const topic of [row.querySelector('[data-help]').dataset.help, 'md-style', 'cards-html']) assert.ok(help.includes(`<section id="${topic}">`), topic);
  ui.getElementById('profile').querySelector('[data-v="basic"]').click();await tick();
  assert.equal(row.classList.contains('dim'), false);assert.equal(sw.disabled, false);
  dom.window.close();
});
// 1.3.109: 卡片文字, on at first. Off, a card is its picture alone in every style: no words under it, and a picture
// only those words named is not in the ZIP either.
test('卡片文字 off: the card picture alone in 基础, GitHub and Obsidian without HTML', async () => {
  assert.equal(S.defaults.cardText, true);
  for (const storage of [style('basic'), style('generic'), noHtml]) {
    const r = await runExport(raw(3, {card:true}), {searchImages:true, storage:{...storage, 'chatExport.cardText':'false'}});
    assert.deepEqual(r.errors, []);
    assert.match(r.md, /!\[交互卡片[^\]]*\]\(assets\/card-m-1\.(png|jpg)\)/, J(storage));
    assert.doesNotMatch(r.md, /卡片文字|开关/, J(storage));
    for (const [, p] of r.md.matchAll(/\]\((assets\/[^)]+)\)/g)) assert.ok(r.files.has(p), p);
    for (const f of r.files.keys()) if (f.startsWith('assets/ui-')) assert.ok(r.md.includes(f), `${f} is named in the note`);
  }
});
// 1.5.16: 保留原图 keeps every picture whatever 卡片文字 says. A card's words never name its pictures in a real
// chat (0 of 110), so 卡片文字 off took them away (26 of 110, PF-TRAVEL 58 → 16).
test('保留原图 with 卡片文字 off keeps every picture', async () => {
  for (const storage of [style('basic'), style('generic'), noHtml]) {
    const r = await runExport(raw(3, {card:true}), {searchImages:true, storage:{...storage, ...originals, 'chatExport.cardText':'false'}});
    assert.deepEqual(r.errors, []);
    assert.doesNotMatch(r.md, /卡片文字/, J(storage));
    for (const i of [1, 2, 3]) assert.ok([...r.files.keys()].some(f => f.startsWith(`assets/ui-m-${i}.`)), `${J(storage)} ui-m-${i}`);
  }
  const file = 'tests/fixtures/html-table-2026-10/HT-01.raw.json', real = JSON.parse(test.needPrivate(test.readPrivate(file, 'utf8'), file));
  const pics = async c => [...(await exportIn(real, {searchImages:true, storage:{...originals, 'chatExport.cardText':c}})).files.keys()].filter(f => f.startsWith('assets/ui-'));
  const on = await pics('true');
  assert.equal(on.length, 4);
  assert.deepEqual(await pics('false'), on);
});
test('the switch 卡片文字: on at first, says what it does, and goes off', async () => {
  const {w, dom, ui} = page(false), row = ui.querySelector('[data-row="cardText"]'), sw = ui.getElementById('cardText');
  assert.equal(sw.checked, true);assert.equal(row.querySelector('.lab b').title, '开 · 截图下面附上卡片里的字');
  assert.match(row.querySelector('.info').dataset.tip, /要复制就从这里复制/);
  sw.click();await tick();
  assert.equal(w.localStorage.getItem('chatExport.cardText'), 'false');assert.equal(row.querySelector('.lab b').title, '关 · 只留截图');
  dom.window.close();
});
// 1.3.111: what 只留显示的 left out is said at the end, as the HTML says it in its head; the other ways leave nothing out.
test('图集 只留显示的: the pictures left out are counted at the end', async () => {
  const shown = await out(8, null, {gallery:'shown'}), sheet = await out(8, null, {gallery:'sheet'});
  assert.match(shown.md, /^- m: 图集只放了 ChatGPT 先显示的 3 张，另外 5 张没放进来（设置「图集」可以改）$/m);
  assert.doesNotMatch(sheet.md, /没放进来/);
});
// 1.5.14 (E): one 图集 for Markdown and Obsidian; 基础 has no boxes, so 其余放提示框 leaves only those shown there (the help says so).
test('图集: only those ChatGPT shows at first; the choice is one for every style', async () => {
  assert.equal(S.defaults.gallery, 'shown');assert.deepEqual(S.choices.gallery, ['shown', 'box', 'sheet']);
  const {w, dom, ui} = page(false), sel = ui.getElementById('gallery');
  assert.equal(sel.value, 'shown');assert.equal(ui.querySelector('[data-row="gallery"] [data-help]').dataset.help, 'gallery');
  sel.value = 'box';sel.dispatchEvent(new w.Event('change', {bubbles:true}));await tick();assert.equal(w.localStorage.getItem('chatExport.gallery'), '"box"');
  ui.getElementById('profile').querySelector('[data-v="basic"]').click();await tick();assert.equal(sel.value, 'box', 'the choice is kept');
  dom.window.close();
});
const uiSaved = r => [...r.files.keys()].filter(f => f.startsWith('assets/ui-')).sort();
test('图集, 只留显示的 (the default): three pictures as one, the others nowhere', async () => {
  for (const [v, want] of [['basic', '![搜索图片（3 张）](assets/strip-m-1.jpg)'], ['generic', '![搜索图片（3 张）](assets/strip-m-1.jpg)']]) for (const n of [3, 4, 8]) {
    const r = await runExport(raw(n), {searchImages:true, storage:style(v)});
    assert.ok(body(r.md).startsWith(`图集\n\n${want}\n\n后文`), r.md);assert.deepEqual(uiSaved(r), []);
  }
  const two = await runExport(raw(2), {searchImages:true});assert.match(two.md, /搜索图片（2 张）/);
  const plain = await runExport(raw(8), {searchImages:true, storage:noHtml});
  assert.ok(body(plain.md).startsWith('图集\n\n![搜索图片（3 张）|700](assets/strip-m-1.jpg)\n\n后文'), plain.md);assert.deepEqual(uiSaved(plain), []);
  const html = await runExport(raw(8), {searchImages:true, storage:style('obsidian')});
  assert.match(html.md, /aspect-ratio:1\.82/);assert.doesNotMatch(html.md, /<details|strip-/);assert.deepEqual(uiSaved(html), ['assets/ui-m-1.png', 'assets/ui-m-2.png', 'assets/ui-m-3.png']);
  // 保留原图: the three can be opened, the others still are not there.
  const keep = await runExport(raw(8), {searchImages:true, storage:originals});
  assert.ok(body(keep.md).includes(`> [!NOTE]\n> 原图：${links(3)}\n\n后文`), keep.md);assert.equal(uiSaved(keep).length, 3);
});
test('图集, 其余放提示框: the others as one picture in a box; 基础 has none and shows three', async () => {
  const run = async (n, storage) => body((await runExport(raw(n), {searchImages:true, storage:{...storage, ...gallery('box')}})).md);
  assert.ok((await run(8, {})).startsWith('图集\n\n![搜索图片（3 张）](assets/strip-m-1.jpg)\n\n> [!NOTE]\n> **其余 5 张**\n>\n> ![搜索图片（5 张）](assets/strip-m-2.jpg)\n\n后文'));
  assert.ok((await run(8, noHtml)).startsWith('图集\n\n![搜索图片（3 张）|700](assets/strip-m-1.jpg)\n\n> [!note]- 其余 5 张\n> ![搜索图片（5 张）|700](assets/strip-m-2.jpg)\n\n后文'));
  assert.ok((await run(4, {})).includes('> **其余 1 张**\n>\n> ![搜索图片（1 张）](assets/ui-m-4.png)'));
  assert.ok((await run(8, style('basic'))).startsWith('图集\n\n![搜索图片（3 张）](assets/strip-m-1.jpg)\n\n后文'));
});
test('the pictures ChatGPT hides are not downloaded, unless the export wants them after all', async () => {
  for (const [kind, want] of [['zip', 3], ['html', 8]]) {
    const asked = new Set(), message = m => {if (m?.type === 'archive:image') {asked.add(m.url);return {data:'iVBORw0KGgo=', type:'image/png'};}};
    const respond = p => {if (p.startsWith('https://cdn.example/')) asked.add(p);return null;};
    await runExport(raw(8), {searchImages:true, respond, message, storage:{'chatExport.exportKind':J(kind), ...kind === 'html' ? {'chatExport.htmlGallery':J('full')} : {}}, mode:kind === 'html' ? 'html' : undefined});
    assert.equal(asked.size, want, kind);
  }
});
test('a large picture is made 1024 px at most and a PNG becomes a JPEG; 保留原图 keeps it', async () => {
  const data = Buffer.alloc(3e5, 1).toString('base64'), message = m => m?.type === 'archive:image' ? {data, type:'image/png'} : undefined;
  const respond = (p, w) => p.startsWith('https://cdn.example/') ? {ok:true, status:200, headers:{get:() => 'image/png'}, blob:async () => new w.Blob([new Uint8Array(3e5)], {type:'image/png'})} : null;
  const setup = w => {w.createImageBitmap = async () => ({width:2880, height:1920, close() {}});};
  for (const [storage, name] of [[{}, 'assets/ui-m-1.jpg'], [style('obsidian'), 'assets/ui-m-1.jpg'], [originals, 'assets/ui-m-1.png']]) {
    const r = await runExport(raw(1), {respond, message, storage, setup});
    assert.deepEqual(uiSaved(r), [name]);assert.ok(r.md.includes(`](${name})`), r.md);
    assert.equal(r.files.get(name).size < 1e5, name.endsWith('.jpg'));
  }
});
// From the HTML line (main 1.3.4x–1.3.103): what the model said before it worked is set apart under its time, in each
// style's own way; ChatGPT's own widgets in a plain answer are named, with no link that leads nowhere.
test('the words before a tool run stand under their time in each style; a widget of ChatGPT is named', async () => {
  const sport = JSON.parse(fs.readFileSync('tests/fixtures/prefabs-2026-12/PF2-SPORT.raw.json', 'utf8'));
  const want = {basic:/^#### 已工作 21s$/m, generic:/^> \[!NOTE\]\n> \*\*已工作 21s\*\*$/m, obsidian:/^> \[!note\]- 已工作 21s$/m};
  for (const [v, re] of Object.entries(want)) {
    const {md, errors} = await runExport(JSON.parse(J(sport)), {storage:style(v)});assert.deepEqual(errors, []);
    assert.match(md, re, v);assert.doesNotMatch(md, /learning:w/, v);assert.match(md, /^!\[ChatGPT 组件：Nba Scores\]\(assets\/learning-[^)]+\.svg\)$/m, v);
    if (v !== 'obsidian') assert.doesNotMatch(md, /\[!note\]/, v);
  }
  // 截不到时 只留名称: the widget's name stays, in italics.
  const bare = (await runExport(JSON.parse(J(sport)), {storage:{'chatExport.learningMiss':J('name')}})).md;
  assert.match(bare, /^\*ChatGPT 组件：Nba Scores\*$/m);assert.doesNotMatch(bare, /learning:w/);
});
// Mermaid (1.3.111): in a ZIP and in Obsidian the diagram is a picture, its code under it in a note, in a block not marked
// mermaid; one that cannot be drawn stays the code; a single .md keeps the code. (jsdom cannot lay Mermaid out: a stand-in draws.)
test('Mermaid: the diagram as a picture with its code under it in each style; one not drawn stays code', async () => {
  const say = (id, role, text, parent, child) => ({parent, children:child ? [child] : [], message:{id, author:{role}, channel:'final', recipient:'all', content:{content_type:'text', parts:[text]}}});
  const chat = {conversation_id:'mm', title:'mm', current_node:'a', mapping:{u:say('u', 'user', 'draw', null, 'a'), a:say('a', 'assistant', 'Two:\n\n```mermaid\ngraph TD\n  A-->B\n```\n\n```mermaid\nmindmap\n  root\n```\n\nDone.', 'u', null)}};
  const fake = w => {w.mermaid = {initialize() {}, parse:async s => {if (/^mindmap/.test(s)) throw Error('No diagram type detected');return true;},
    render:async () => ({svg:'<svg id="x" width="100%" style="max-width: 320px;" viewBox="0 0 320.5 140" xmlns="http://www.w3.org/2000/svg"><g><foreignObject width="40" height="20"><div>A<br>B</div></foreignObject></g></svg>'})};};
  const want = {basic:/^!\[Mermaid 图\]\(assets\/mermaid-a-1\.svg\)\n\n#{3,4} Mermaid 代码\n\n```\ngraph TD\n  A-->B\n```$/m,
    generic:/^!\[Mermaid 图\]\(assets\/mermaid-a-1\.svg\)\n\n> \[!NOTE\]\n> \*\*Mermaid 代码\*\*\n>\n> ```\n> graph TD\n>   A-->B\n> ```$/m,
    obsidian:/^!\[Mermaid 图\|321\]\(assets\/mermaid-a-1\.svg\)\n\n> \[!note\]- Mermaid 代码\n> ```\n> graph TD\n>   A-->B\n> ```$/m};
  for (const [v, re] of Object.entries(want)) {
    const r = await runExport(JSON.parse(J(chat)), {storage:style(v), setup:fake});assert.deepEqual(r.errors, []);
    assert.match(r.md, re, v);assert.match(r.md, /^```mermaid\nmindmap\n  root\n```$/m, v);
    const svg = r.files.get('assets/mermaid-a-1.svg'), text = String(await svg.text?.() ?? svg);
    // A file of its own: its own size, on white, as XML (<br/>, not the page's <br>).
    assert.match(text, /^<svg[^>]* width="321"/);assert.match(text, /^<svg[^>]* height="140"/);assert.doesNotMatch(text, /style=""/);assert.match(text, /<rect x="0" y="0" width="320.5" height="140" fill="#fff"/);assert.match(text, /<br\s*\/>/);assert.doesNotMatch(text, /max-width/);
  }
  const single = await runExport(JSON.parse(J(chat)), {preview:true, setup:fake});
  assert.match(single.preview, /^```mermaid\ngraph TD/m);assert.doesNotMatch(single.preview, /assets\/mermaid/);
});

