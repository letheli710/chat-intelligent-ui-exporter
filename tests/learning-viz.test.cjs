const {JSDOM} = require('../scripts/i18n-env.cjs');
const {test} = require('node:test');const assert = require('node:assert/strict');const vm = require('node:vm');
const render = require('../extension/dil-render');
// Issue #12: ChatGPT's ready-made learning animations, and AppBlocks bound to their card's state.
const exec = (code, scope) => vm.runInNewContext(code, {...scope}, {timeout:1000});
const run = (body, {refs = [], widgets = {}} = {}) => render.evaluate({code:`DIL.render(__dil.jsx(()=>${body}))`, constants:{}, appData:{opGenui:{componentResults:{}}}, requiredComponents:[], clientDefinedWidgets:widgets, contentReferences:refs}, exec);
const md = tree => render.segments(tree).map(s => render.toMarkdown(s.tree)).join('\n\n');
// The shape stored on a real message (Nov 2026): no formula, only the animation's name.
const vizRef = type => ({type:'client_defined_widget', category:'learning_block', data:{content:'\\text{了解更多}', encoded_content:'XHRleHR75LqG6Kej5pu05aSafQ==', content_type:'placeholder', content_is_placeholder:true, matched_type:type, server_learning_block_version:3, thumbnail_asset_key:`${type.toLowerCase()}-v2`, widget_type:'learning_viz', locale:'zh-CN', source:'CHATGPT_MATH_BLOCK_RENDER_SOURCE_GENUI_LEARNING_BLOCK'},
  matched_text:'Shows electron flow along the inner mitochondrial membrane. The stored proton gradient then drives ATP synthase.', start_idx:89, end_idx:368, safe_urls:[], refs:[], alt:null, prompt_text:null});
const viz = type => run(`__dil.jsx(__dil.Fragment,null,__dil.jsx("text",null,"化学渗透假说："),__dil.jsx("__chatgptClientDefinedWidget",{"invocationId":"w1"}))`, {refs:[vizRef(type)], widgets:{w1:{status:'resolved', refIndex:0, isStreaming:false}}});

test('a ready-made learning animation becomes its picture marker, description and a link that opens it on its own, not a placeholder formula', () => {
  const tree = viz('CHEMIOSMOSIS'), out = md(tree);
  assert.ok(render.segments(tree).every(s => s.kind === 'md'), 'prose, not a card picture');
  assert.doesNotMatch(out, /了解更多|\$\$/);
  assert.match(out, /^!\[ChatGPT 原生演示：Chemiosmosis\]\(learning:0\)$/m);
  assert.match(out, /Shows electron flow along the inner mitochondrial membrane\. The stored proton gradient then drives ATP synthase\./);
  assert.match(out, /🎞 ChatGPT 原生演示：Chemiosmosis · \[在 ChatGPT 中单独打开这个原生演示\]\(chatgpt:learning:0:CHEMIOSMOSIS\)/);
  assert.doesNotMatch(out, /chatgpt\.com\/s\//, 'no shared link of anyone else');
  assert.deepEqual(render.unknownComponents(render.segments(tree).map(s => s.tree)), []);
});
test('every kind of animation ends with its name and a link marker that names it, nothing after', () => {
  for (const [kind, name] of [['SIMPLE_PENDULUM', 'Simple Pendulum'], ['CHEMIOSMOSIS', 'Chemiosmosis']]) {
    const out = md(viz(kind));
    assert.match(out, new RegExp(`!\\[ChatGPT 原生演示：${name}\\]\\(learning:0\\)`));
    assert.match(out, new RegExp(`🎞 ChatGPT 原生演示：${name} · \\[在 ChatGPT 中单独打开这个原生演示\\]\\(chatgpt:learning:0:${kind}\\)$`));
  }
});
test('a plain reply that is only an animation (a chat opened from its shared link) keeps it, not an empty reply', () => {
  const text = require('../extension/fast-text');
  const ref = vizRef('CHEMIOSMOSIS'), message = {id:'m1', author:{role:'assistant'}, recipient:'all', content:{content_type:'text', parts:[ref.matched_text]}, metadata:{content_references:[ref]}};
  const [record] = text.records([message]).messages;
  assert.ok(record, 'the reply is exported');
  assert.match(record.md, /^!\[/, 'no blank lines before it');assert.doesNotMatch(record.md, /\n{3,}|\n$/);
  assert.match(record.md, /^!\[ChatGPT 原生演示：Chemiosmosis\]\(learning:0\)$/m);
  assert.match(record.md, /^Shows electron flow along the inner mitochondrial membrane\./m);
  assert.match(record.md, /🎞 ChatGPT 原生演示：Chemiosmosis · \[在 ChatGPT 中单独打开这个原生演示\]\(chatgpt:learning:0:CHEMIOSMOSIS\)/);
  assert.equal(record.contentReferences[0], ref, 'kept, so the picture is matched by its type');
  // Other references in plain replies are unchanged.
  assert.equal(text.applyReferences('a x b', [{matched_text:'x', alt:'X'}]), 'a X b');
});
// Each animation's own link is made as its Share → Copy link makes it (POST /backend-api/share/post, Nov 2026).
test('each animation gets its own shared link; a failure is kept per animation, and no login sends nothing', async () => {
  const text = require('../extension/fast-text'), sent = [];
  const fetch = async (url, init = {}) => {
    sent.push({url, method:init.method || 'GET', auth:init.headers?.Authorization, body:init.body && JSON.parse(init.body)});
    if (url === '/api/auth/session') return {ok:true, json:async () => ({accessToken:'tok'})};
    const a = JSON.parse(init.body).attachments_to_create[0];
    if (a.message_id === 'bad') return {ok:false, status:500, json:async () => ({})};
    return {ok:true, json:async () => ({post:{id:`w_${a.message_id}${a.content_reference_index}`, permalink:`https://chatgpt.com/s/w_${a.message_id}${a.content_reference_index}`}})};
  };
  const links = await text.shareLearning({conversationId:'c1', items:[{messageId:'m1', refIndex:0}, {messageId:'m1', refIndex:2}, {messageId:'bad', refIndex:0}], fetch, gap:0});
  assert.equal(links.get('m1:0'), 'https://chatgpt.com/s/w_m10');assert.equal(links.get('m1:2'), 'https://chatgpt.com/s/w_m12');
  assert.ok(links.get('bad:0') instanceof Error);assert.match(links.get('bad:0').message, /500/);
  const posts = sent.filter(s => s.method === 'POST');
  assert.equal(posts.length, 3);assert.ok(posts.every(p => p.url === '/backend-api/share/post' && p.auth === 'Bearer tok'));
  assert.deepEqual(posts[1].body, {attachments_to_create:[{kind:'widget', conversation_id:'c1', message_id:'m1', content_reference_index:2}]});
  // Not signed in: every animation says why, and nothing is posted.
  sent.length = 0;
  const none = await text.shareLearning({conversationId:'c1', items:[{messageId:'m1', refIndex:0}], fetch:async url => (sent.push({url}), {ok:true, json:async () => ({})}), gap:0});
  assert.ok(none.get('m1:0') instanceof Error);assert.deepEqual(sent.map(s => s.url), ['/api/auth/session']);
  // A link that is not ChatGPT's own share page is not used.
  const odd = await text.shareLearning({conversationId:'c1', items:[{messageId:'m1', refIndex:0}], fetch:async url => url === '/api/auth/session' ? {ok:true, json:async () => ({accessToken:'t'})} : {ok:true, json:async () => ({post:{permalink:'https://example.com/x'}})}, gap:0});
  assert.ok(odd.get('m1:0') instanceof Error);
});
// A chat with three animations in plain replies: two in m1, one in m2.
const vizChat = () => {
  const a = vizRef('CHEMIOSMOSIS'), b = {...vizRef('HOOKES_LAW'), matched_text:'Shows spring force as a function of displacement.'}, c = {...vizRef('OHMS_LAW'), matched_text:'Explains voltage, current, and resistance.'};
  const say = (id, parent, role, text, refs = []) => ({parent, children:[], message:{id, author:{role}, recipient:'all', content:{content_type:'text', parts:[text]}, metadata:{content_references:refs}}});
  return {conversation_id:'c1', title:'动画', current_node:'m2', mapping:{q:say('q', null, 'user', '讲讲'), m1:say('m1', 'q', 'assistant', `第一段\n\n${a.matched_text}\n\n第二段\n\n${b.matched_text}`, [a, b]), m2:say('m2', 'm1', 'assistant', `再看\n\n${c.matched_text}`, [c])}};
};
const LOCATE = '[回到 ChatGPT 原对话看这个原生演示](https://chatgpt.com/c/c1#cx-anim=';
const ON_ITS_OWN = '[在 ChatGPT 中单独打开这个原生演示](https://chatgpt.com/s/';
test('export: the card asks first; after 生成链接 each animation links to its own shared page', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  const r = await runExport(vizChat(), {link:'share', ask:true, answer:'yes'});
  assert.match(r.asked, /是否为这 3 个原生演示生成分享链接？/);assert.match(r.asked, /共享链接/);assert.match(r.asked, /记住选择，以后不再询问/);
  assert.equal(r.requests.filter(p => p === '/backend-api/share/post').length, 3);
  for (const [name, link] of [['Chemiosmosis', 'w_m10'], ['Hookes Law', 'w_m11'], ['Ohms Law', 'w_m20']]) assert.ok(r.md.includes(`🎞 ChatGPT 原生演示：${name} · ${ON_ITS_OWN}${link})`), name);
  assert.doesNotMatch(r.md, /chatgpt:learning|cx-anim/);
  assert.equal(r.saved.learningAsk, 'true', 'asked again next time: the box was not ticked');assert.equal(r.saved.learningLink, '"share"');
  // In a background tab (the harness's default) no picture is drawn: the file and links are made all
  // the same, each animation with a placeholder with its name; no card is left on the page.
  assert.equal(r.warned, null);
  const holders = [...r.files.keys()].filter(n => /^assets\/learning-.*\.svg$/.test(n));
  assert.equal(holders.length, 3, [...r.files.keys()].join(' '));
  for (const n of holders) assert.ok(r.md.includes(`](${n})`), n);
});
test('export: 不生成 makes no request; each animation links to its place in the conversation instead', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  const r = await runExport(vizChat(), {link:'share', ask:true, answer:'no'});
  assert.ok(r.asked);assert.ok(!r.requests.includes('/backend-api/share/post'));
  assert.ok(r.md.includes(`🎞 ChatGPT 原生演示：Ohms Law · ${LOCATE}m2~OHMS_LAW "仅你自己能用 · 需登录 ChatGPT，并在装了本插件的 Chrome 打开`), r.md);
  assert.ok(r.md.includes(`${LOCATE}m1~CHEMIOSMOSIS "`) && r.md.includes(`${LOCATE}m1~HOOKES_LAW "`));
  assert.doesNotMatch(r.md, /chatgpt:learning|chatgpt\.com\/s\//);
  assert.equal(r.saved.learningLink, '"share"', 'only this time: the box was not ticked');
});
test('export: 记住我的选择 is remembered for either button; locate and none ask nothing', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  const always = await runExport(vizChat(), {link:'share', ask:true, answer:'always'});
  assert.equal(always.saved.learningAsk, 'false');assert.ok(always.md.includes(`${ON_ITS_OWN}w_m20)`));
  // Ticked with 不生成: the same as 导出原生演示时 不问, every animation linking to its place from then on.
  const never = await runExport(vizChat(), {link:'share', ask:true, answer:'never'});
  assert.equal(never.saved.learningLink, '"locate"');assert.equal(never.saved.learningAsk, 'false');
  assert.ok(!never.requests.includes('/backend-api/share/post'));assert.equal(never.md.split(LOCATE).length - 1, 3);
  const quiet = await runExport(vizChat(), {link:'share', ask:false});
  assert.equal(quiet.asked, null);assert.ok(quiet.md.includes(`${ON_ITS_OWN}w_m10)`));
  // 不问 with the place link or none: nothing asked.
  const locate = await runExport(vizChat(), {link:'locate', ask:false});
  assert.equal(locate.asked, null);assert.ok(!locate.requests.includes('/backend-api/share/post'));assert.equal(locate.md.split(LOCATE).length - 1, 3);
  const none = await runExport(vizChat(), {link:'none'});
  assert.ok(!none.requests.includes('/backend-api/share/post'));assert.doesNotMatch(none.md, /cx-anim|chatgpt\.com\/s\/|chatgpt:learning|在 ChatGPT 中/);
  assert.match(none.md, /^🎞 ChatGPT 原生演示：Ohms Law$/m);
});
test('export: 预览 never makes a shared link nor asks, even when links are made without asking', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  const r = await runExport(vizChat(), {link:'share', ask:false, preview:true});
  assert.equal(r.asked, null);assert.ok(!r.requests.includes('/backend-api/share/post'), r.requests.join(' '));
  assert.equal((r.preview || '').split(LOCATE).length - 1, 3, r.preview);
});
test('export: a picture not copied is a placeholder with only the animation\'s name (截图失败时), or only the name in the text; 原生演示截图 不要 copies none and says nothing', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  const holder = await runExport(vizChat(), {link:'none'});
  const svg = holder.files.get([...holder.files.keys()].find(n => n.endsWith('.svg')));
  const text = String(await svg.text?.() ?? svg);
  assert.deepEqual([...text.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(m => m[1]), ['ChatGPT 原生演示：Chemiosmosis'], text);
  assert.match(text, /text-anchor="middle"/);
  assert.match(holder.md, /!\[ChatGPT 原生演示：Chemiosmosis\]\(assets\/learning-m1-1\.svg\)/);
  // In the single-file HTML the placeholder is inside the page (11-28: the filter took it out).
  const single = await runExport(vizChat(), {link:'none', html:'single'});
  assert.match(single.html, /<img src="data:image\/svg\+xml;[^"]+" alt="ChatGPT 原生演示：Chemiosmosis"/, single.html.match(/<img[^>]*Chemiosmosis[^>]*>/)?.[0]);
  const name = await runExport(vizChat(), {link:'none', storage:{'chatExport.learningMiss':'"name"'}});
  assert.ok(![...name.files.keys()].some(n => n.endsWith('.svg')));assert.doesNotMatch(name.md, /!\[ChatGPT 原生演示/);
  assert.equal(name.warnings.filter(w => /没存到图/.test(w)).length, 3);
  // 图片 → 显示占位图 (learningShot 'off'): the placeholder, then the name and link, and nothing looked for (1.4.2).
  const off = await runExport(vizChat(), {link:'none', visible:true, storage:{'chatExport.learningShot':'"off"'}});
  assert.ok([...off.files.keys()].filter(n => /^assets\/learning-/.test(n)).every(n => n.endsWith('.svg')));assert.match(off.md, /!\[ChatGPT 原生演示：Ohms Law\]\(assets\/learning-[^)]+\.svg\)/);
  assert.equal(off.warnings.filter(w => /没存到图/.test(w)).length, 0);
  assert.match(off.md, /^🎞 ChatGPT 原生演示：Ohms Law$/m);
});
test('export: the chat changed while the card waited — 生成链接 makes no link and the export stops', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  const answer = async (card, w) => {w.history.pushState({}, '', '/c/another');card.querySelector('[data-a="yes"]').click();};
  const r = await runExport(vizChat(), {link:'share', ask:true, answer});
  assert.ok(!r.requests.includes('/backend-api/share/post'), r.requests.join(' '));
  assert.match(r.status, /等待时对话变了，导出已取消（未生成链接）/);
  assert.equal(r.files.size, 0);
});
test('export: another chat opened while the card waits — the card goes by itself and nothing is made', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  let left = null;
  const answer = async (card, w) => {w.history.pushState({}, '', '/c/another');await new Promise(r => setTimeout(r, 1200));
    left = !!w.document.querySelector('[data-archive-owned="fast-text-ask"]')?.shadowRoot.querySelector('.nt.asking');};
  const r = await runExport(vizChat(), {link:'share', ask:true, answer});
  assert.equal(left, false, 'the card closed without an answer');
  // (The panel, seeing another chat, reads it and stops the export itself: its own message shows.)
  assert.ok(!r.requests.includes('/backend-api/share/post'));assert.equal(r.files.size, 0);
});
test('export: an animation whose shared link fails links to its place instead and says why; HTML gives that link an ⓘ', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  const respond = (p, w, init) => p === '/backend-api/share/post' && JSON.parse(init.body).attachments_to_create[0].message_id === 'm2' ? {ok:false, status:429, json:async () => ({})} : null;
  const r = await runExport(vizChat(), {link:'share', respond});
  assert.ok(r.md.includes(`${ON_ITS_OWN}w_m11)`));assert.ok(r.md.includes(`${LOCATE}m2~OHMS_LAW "`));
  assert.ok(r.warnings.some(w => w.startsWith('m2:') && /这个 ChatGPT 原生演示的分享链接生成失败（HTTP 429），已改放「回到原对话」链接/.test(w)), r.warnings.join('\n'));
  const page = await runExport(vizChat(), {link:'share', respond, html:'single'});
  // (The page carries the card renderer's own source, which names the marker; no link is left on it.)
  assert.match(page.html, /href="https:\/\/chatgpt\.com\/s\/w_m10"/);assert.doesNotMatch(page.html, /href="chatgpt:|\]\(chatgpt:/);
  assert.match(page.html, /<a href="https:\/\/chatgpt\.com\/c\/c1#cx-anim=m2~OHMS_LAW"[^>]*>回到 ChatGPT 原对话看这个原生演示<\/a><span class="cx-info" tabindex="0" role="note" aria-label="仅你自己能用 · [^"]*">i<span class="cx-tip" aria-hidden="true"><span class="cx-pt">仅你自己能用<\/span><span class="cx-pt">需登录 ChatGPT[^<]*<\/span><span class="cx-pt">[^<]*<\/span><span class="cx-pt">若提问被改过，会停在改过的那条提问<\/span><\/span><\/span>/, page.html.match(/class="cx-tip.{0,300}/)?.[0]);
});
// An animation hung on a formula the answer wrote, as stored on a real message (Nov 2026).
const formulaRef = {type:'client_defined_widget', category:'learning_block', data:{content:'P = VI', encoded_content:'UCA9IFZJ', content_type:'canonical_formula', matched_type:'DC_CIRCUIT_POWER', server_learning_block_version:4, thumbnail_asset_key:null, encoded_initial_values:'eyJyZXNpc3RhbmNlT2htcyI6Ni4wLCJ2b2x0YWdlVm9sdHMiOjEyLjB9', widget_type:'learning_viz', locale:'zh-CN', source:'CHATGPT_MATH_BLOCK_RENDER_SOURCE_GENUI_LEARNING_BLOCK'},
  matched_text:"Shows an adjustable DC source powering one resistor. Changing voltage or resistance updates current, load power, moving conventional-current markers, and the resistor's glow; use for power in a simple DC resistive circuit, not AC, capacitor/capacitance, or multi-branch analysis.\n\nInitial values:\n- voltageVolts: 12\n- resistanceOhms: 6", start_idx:264, end_idx:599, safe_urls:[], refs:[], alt:null, prompt_text:null};
test('an animation hung on a formula keeps the formula, and is exported like any other animation', () => {
  const tree = run(`__dil.jsx(__dil.Fragment,null,__dil.jsx("title",null,"1. 直观理解"),__dil.jsx("__chatgptClientDefinedWidget",{"invocationId":"w1"}),__dil.jsx("text",null,"调整上方电路的电压和电阻。"))`, {refs:[formulaRef], widgets:{w1:{status:'resolved', refIndex:0}}});
  const out = md(tree);
  assert.ok(render.isLearningViz(formulaRef));
  assert.match(out, /!\[ChatGPT 原生演示：DC Circuit Power\]\(learning:0\)\n\n\$\$\nP = VI\n\$\$\n\nShows an adjustable DC source powering one resistor\./);
  assert.match(out, /multi-branch analysis\.\n\n🎞 ChatGPT 原生演示：DC Circuit Power · \[在 ChatGPT 中单独打开这个原生演示\]\(chatgpt:learning:0:DC_CIRCUIT_POWER\)/);
  assert.doesNotMatch(out, /Initial values|voltageVolts/, 'the starting values written for the model are left out');
  assert.match(out, /调整上方电路的电压和电阻。/);
});
test('inside a card the animation keeps its words; the card picture draws no empty image', () => {
  const tree = run(`__dil.jsx("card",null,__dil.jsx("__chatgptClientDefinedWidget",{"invocationId":"w1"}))`, {refs:[vizRef('CHEMIOSMOSIS')], widgets:{w1:{status:'resolved', refIndex:0}}});
  const html = render.toHtml(tree);
  assert.match(html, /Shows electron flow/);assert.doesNotMatch(html, /learning:0|<img/);
  assert.match(render.toHtml(tree, {live:true}), /在 ChatGPT 中单独打开这个原生演示/);
});

// A card whose slider and buttons drive an AppBlock through bind={{…}}, as ChatGPT compiles it.
const BOUND = `const [pump,setPump]=DIL.useState(70,{key:"pump"});
DIL.render(__dil.jsx("card",null,
  __dil.jsx("slider",{"value":pump,"min":0,"max":100,"onChange":v=>setPump(v)}),
  __dil.jsx("button",{"onClick":()=>setPump(5)},"停止质子泵"),
  __dil.jsx("__chatgptClientDefinedWidget",{"invocationId":"w1","bind":Object.fromEntries(Object.entries(({pump,reset:()=>setPump(70)})??{}).map(([name,value])=>[name,typeof value==="function"?{"__appBlockBindEntry":"callback","value":value}:{"__appBlockBindEntry":"value","value":JSON.stringify(value)}]))})))`;
const APP = {id:'w1', title:'化学渗透动态模拟', content:'<canvas id="c"></canvas><script>let p=70;globalThis.__effect?.(()=>{p=globalThis.__bindings?.pump??70});</script>'};
const tick = () => new Promise(r => setTimeout(r, 0));

test('HTML export: the card sends its bound values to the AppBlock frame, and runs the functions it calls', async () => {
  const dom = new JSDOM('<!doctype html><body><div id="root"></div>', {runScripts:'outside-only'}), w = dom.window;
  w.eval(render.source());
  w.ChatExportDilRender.mountLive({frame:0, card:0, dil:{code:BOUND}, blocks:{w1:APP}}, w.document, {postMessage:() => {}});
  const root = w.document.getElementById('root'), frame = root.querySelector('iframe.ab-frame');
  assert.equal(frame.getAttribute('data-invocation'), 'w1');
  assert.match(frame.getAttribute('srcdoc'), /__effect/);assert.match(frame.getAttribute('srcdoc'), /ab:bind/);
  const got = [];frame.contentWindow.postMessage = m => got.push(JSON.parse(JSON.stringify(m)));
  // The frame says it is ready once its scripts run; it gets the card's current values.
  w.dispatchEvent(new w.MessageEvent('message', {data:{type:'ab:ready'}, source:frame.contentWindow}));
  assert.deepEqual(got.at(-1), {type:'ab:bind', values:{pump:70}, callbacks:['reset']});
  root.querySelector('button.btn').click();await tick();
  assert.deepEqual(got.at(-1).values, {pump:5});
  assert.equal(root.querySelector('iframe.ab-frame'), frame, 'the running app is kept, not reloaded');
  const slider = root.querySelector('input[type=range]');slider.value = '33';slider.dispatchEvent(new w.Event('input', {bubbles:true}));await tick();
  assert.deepEqual(got.at(-1).values, {pump:33});
  const sent = got.length;root.querySelector('input[type=range]').dispatchEvent(new w.Event('input', {bubbles:true}));await tick();
  assert.equal(got.length, sent, 'an unchanged value is not sent again');
  // A bound function the app calls runs in the card.
  w.dispatchEvent(new w.MessageEvent('message', {data:{type:'ab:call', name:'reset', args:[]}, source:frame.contentWindow}));await tick();
  assert.deepEqual(got.at(-1).values, {pump:70});
  w.close();
});
test('HTML export: two AppBlocks in one card each get only their own bound values', async () => {
  const code = `const [a,setA]=DIL.useState(1,{key:"a"});const [b,setB]=DIL.useState(2,{key:"b"});
const bind=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,{"__appBlockBindEntry":"value","value":JSON.stringify(v)}]));
DIL.render(__dil.jsx("card",null,__dil.jsx("button",{"onClick":()=>setB(b+1)},"b+1"),__dil.jsx("__chatgptClientDefinedWidget",{"invocationId":"w1","bind":bind({a})}),__dil.jsx("__chatgptClientDefinedWidget",{"invocationId":"w2","bind":bind({b})})))`;
  const dom = new JSDOM('<!doctype html><body><div id="root"></div>', {runScripts:'outside-only'}), w = dom.window;
  w.eval(render.source());
  w.ChatExportDilRender.mountLive({frame:0, card:0, dil:{code}, blocks:{w1:{...APP, id:'w1'}, w2:{...APP, id:'w2', title:'二'}}}, w.document, {postMessage:() => {}});
  const root = w.document.getElementById('root'), [f1, f2] = root.querySelectorAll('iframe.ab-frame'), got = {w1:[], w2:[]};
  f1.contentWindow.postMessage = m => got.w1.push(JSON.parse(JSON.stringify(m)));f2.contentWindow.postMessage = m => got.w2.push(JSON.parse(JSON.stringify(m)));
  for (const f of [f1, f2]) w.dispatchEvent(new w.MessageEvent('message', {data:{type:'ab:ready'}, source:f.contentWindow}));
  assert.deepEqual([got.w1.at(-1).values, got.w2.at(-1).values], [{a:1}, {b:2}]);
  const before = got.w1.length;root.querySelector('button.btn').click();await tick();
  assert.deepEqual(got.w2.at(-1).values, {b:3});
  assert.equal(got.w1.length, before, 'the other app is not sent an unchanged value');
  w.close();
});
test('HTML export: inside the AppBlock, __bindings and __effect follow what the card sends', () => {
  const frame = render.appBlockFrame(APP, 'w1'), srcdoc = new JSDOM(frame).window.document.querySelector('iframe').getAttribute('srcdoc');
  const source = /<script>\((function bindings\(\)[\s\S]*?)\)\(\);\(function reportSize/.exec(srcdoc)[1];
  // Messages are copied out of the app's realm before comparing.
  const listeners = [], toCard = [], parent = {postMessage:m => toCard.push(JSON.parse(JSON.stringify(m)))};
  const ctx = vm.createContext({console, parent, addEventListener:(type, fn) => listeners.push(fn)});ctx.window = ctx;
  vm.runInContext(`(${source})();let p=70,runs=0;__effect(()=>{runs++;p=globalThis.__bindings?.pump??70;});`, ctx);
  assert.deepEqual(toCard, [{type:'ab:ready'}]);
  assert.equal(vm.runInContext('p', ctx), 70);
  const deliver = (data, source = parent) => listeners.forEach(fn => fn({data, source}));
  deliver({type:'ab:bind', values:{pump:5}, callbacks:['reset']});
  assert.equal(vm.runInContext('p', ctx), 5);assert.equal(vm.runInContext('runs', ctx), 2);
  deliver({type:'ab:bind', values:{pump:99}}, {});
  assert.equal(vm.runInContext('p', ctx), 5, 'only the card frame can change the values');
  vm.runInContext('__bindings.reset(1)', ctx);
  assert.deepEqual(toCard.at(-1), {type:'ab:call', name:'reset', args:[1]});
});
// the links counted as made, a chat left midway, blank lines, two of one kind.
test('the shared-link card counts the links made, not the ones tried; none made says nothing', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  const some = await runExport(vizChat(), {link:'share', visible:true, respond:(p, w, init) => p === '/backend-api/share/post' && JSON.parse(init.body).attachments_to_create[0].message_id === 'm2' ? {ok:false, status:429, json:async () => ({})} : null});
  assert.match(some.shared || '', /已生成 2 个原生演示分享链接/);
  const none = await runExport(vizChat(), {link:'share', visible:true, respond:p => p === '/backend-api/share/post' ? {ok:false, status:500, json:async () => ({})} : null});
  assert.doesNotMatch(none.shared || '', /已生成/);assert.equal(none.md.split(LOCATE).length - 1, 3);
});
test('another chat opened while the links are being made: no more are asked for, and the export stops', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  const respond = (p, w) => {if (p === '/backend-api/share/post') w.history.pushState({}, '', '/c/another');return null;};
  const r = await runExport(vizChat(), {link:'share', ask:false, respond});
  assert.equal(r.requests.filter(p => p === '/backend-api/share/post').length, 1, r.requests.join(' '));
  assert.match(r.status, /已切换对话/);assert.equal(r.files.size, 0);
});
test('blank lines in a code block stay as they are in a reply with an animation; only those around it are tidied', () => {
  const text = require('../extension/fast-text.js'), ref = vizRef('OHMS_LAW');
  const out = text.applyReferences(`\n\n看代码：\n\n\`\`\`\na = 1\n\n\n\nb = 2\n\`\`\`\n\n\n\n${ref.matched_text}\n\n\n结尾\n\n`, [ref]);
  assert.ok(out.includes('a = 1\n\n\n\nb = 2'), out);
  assert.match(out, /^看代码：/);assert.match(out, /结尾$/);
  assert.match(out, /```\n\n!\[/);assert.match(out, /\)\n\n结尾$/);assert.doesNotMatch(out, /\n{3,}!\[|\)\n{3,}结尾/);
});
test('two animations of one kind in a message: the second one\'s place link says it is the second', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  const a = {...vizRef('OHMS_LAW'), matched_text:'First circuit.'}, b = {...vizRef('OHMS_LAW'), matched_text:'Second circuit.'};
  const say = (id, parent, role, t, refs = []) => ({parent, children:[], message:{id, author:{role}, recipient:'all', content:{content_type:'text', parts:[t]}, metadata:{content_references:refs}}});
  const chat = {conversation_id:'c1', title:'两个', current_node:'m1', mapping:{q:say('q', null, 'user', '讲讲'), m1:say('m1', 'q', 'assistant', `一\n\n${a.matched_text}\n\n二\n\n${b.matched_text}`, [a, b])}};
  const r = await runExport(chat, {link:'locate'});
  assert.ok(r.md.includes(`${LOCATE}m1~OHMS_LAW "`) && r.md.includes(`${LOCATE}m1~OHMS_LAW~1 "`), r.md);
});
// card Markdown keeps code blocks; two animations with the same text.
test('card Markdown keeps a code block as written (blank lines, spaces at line ends), in a list and a quote too; only the rest is tidied', () => {
  const code = {type:'code-block', props:{language:'js', value:'a = 1  \n\n\n\nb = 2'}, children:[]};
  const tree = {type:'Fragment', props:{}, children:[{type:'text', props:{}, children:['上面   ']}, code,
    {type:'list', props:{}, children:[{type:'list-item', props:{}, children:[code]}]},
    {type:'blockquote', props:{}, children:[code]}, {type:'text', props:{}, children:['下面']}]};
  const out = render.toMarkdown(tree);
  assert.equal(out.split('a = 1  \n\n\n\nb = 2').length - 1, 1, out);
  assert.ok(/ +a = 1  \n *\n *\n *\n +b = 2/.test(out), out);
  assert.ok(/> a = 1  \n>? ?\n>? ?\n>? ?\n> b = 2/.test(out), out);
  assert.match(out, /^上面\n/);assert.doesNotMatch(out.replace(/```[\s\S]*?```/g, 'X'), /\n{3,}/);
});
test('two animations with the same words in one reply: one picture and one link each, nothing put in twice', () => {
  const text = require('../extension/fast-text.js');
  const a = {...vizRef('OHMS_LAW'), matched_text:'Same circuit.'}, b = {...vizRef('OHMS_LAW'), matched_text:'Same circuit.'};
  const out = text.applyReferences(`一\n\nSame circuit.\n\n二\n\nSame circuit.`, [a, b]);
  assert.deepEqual([...out.matchAll(/\]\(learning:(\d+)\)/g)].map(m => m[1]), ['0', '1'], out);
  assert.equal(out.split('chatgpt:learning:').length - 1, 2, out);
  assert.match(out, /^一\n\n!\[[\s\S]*\n\n二\n\n!\[/);
});
// a 「回到原对话」 link still being found touches only its own card; the
// links stop without AbortSignal.any too; a card's folded text keeps its code blocks in the ZIP.
const sleep = ms => new Promise(r => setTimeout(r, ms));
// The chat on the page with m2's animation drawn, as ChatGPT shows it; opened from a place link.
const onPage = w => {w.ChatExportResident = true;w.Element.prototype.scrollIntoView = function() {};
  w.document.body.insertAdjacentHTML('beforeend', '<div data-turn-key="t2" data-chatgpt-search-message-ids="m2"><div data-dil-message-id="m2"><div data-learning-block="true" data-conversation-learning-type="OHMS_LAW"></div></div></div>');};
const noticeText = w => w.document.querySelector('[data-archive-owned="fast-text-ask"]')?.shadowRoot.querySelector('.nt')?.textContent || '';
test('an export started while a place link is still being found (by a shortcut: no click on the page): the finding leaves the card that asks alone', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  let still = null;
  const answer = async card => {await sleep(3000);still = card.isConnected;card.querySelector('[data-a="yes"]')?.click();};
  const r = await runExport(vizChat(), {link:'share', ask:true, answer, visible:true, hash:'#cx-anim=m2~OHMS_LAW', setup:onPage});
  assert.equal(still, true, 'the card was still there to answer');
  assert.equal(r.requests.filter(p => p === '/backend-api/share/post').length, 3, r.requests.join(' '));
});
test('another chat opened while a place link waits for the page to settle: nothing is said about the first chat', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  let said = '';
  const after = async w => {await sleep(300);w.history.pushState({}, '', '/c/another');await sleep(3000);said = noticeText(w);};
  await runExport(vizChat(), {link:'none', visible:true, hash:'#cx-anim=gone~OHMS_LAW', setup:onPage, after});
  assert.doesNotMatch(said, /原消息已删除|没找到/, said);
});
test('without AbortSignal.any (older Chrome): another chat opened while the links are made still stops the rest', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  const respond = (p, w) => {if (p === '/backend-api/share/post') w.history.pushState({}, '', '/c/another');return null;};
  const r = await runExport(vizChat(), {link:'share', ask:false, respond, setup:w => {w.AbortSignal.any = undefined;}});
  assert.equal(r.requests.filter(p => p === '/backend-api/share/post').length, 1, r.requests.join(' '));
  assert.match(r.status, /已切换对话/);assert.equal(r.files.size, 0);
});
test('ZIP: the folded text under a card picture keeps its code block as written', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  const dil = {code:'DIL.render(__dil.jsx(()=>{const C=DIL.useConstants();return __dil.jsx("card",null,__dil.jsx("text",null,"上面"),__dil.jsx("code-block",{language:"js",value:C["0"]}),__dil.jsx("text",null,"下面"))},{}))', constants:{0:'a = 1\n\n\n\nb = 2'}};
  const chat = {conversation_id:'c1', title:'卡片', current_node:'m', mapping:{m:{parent:null, children:[], message:{id:'m', author:{role:'assistant'}, content:{content_type:'text', parts:['x']}, metadata:{model_dil_v2:dil}}}}};
  const r = await runExport(chat);
  assert.match(r.md, /!\[[^\]]*\]\(assets\/card-/, r.md);
  assert.ok(r.md.includes('> a = 1\n>\n>\n>\n> b = 2'), r.md);
});
test('a place link with nothing else going on: found, its own card closes, nothing said', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  let finding = '', said = null;
  const after = async w => {finding = noticeText(w);await sleep(3000);said = noticeText(w);};
  await runExport(vizChat(), {link:'none', visible:true, hash:'#cx-anim=m2~OHMS_LAW', setup:onPage, after});
  assert.match(finding, /正在寻找这个 ChatGPT 原生演示/);assert.equal(said, '');
});
// the other way round, in the same tab.
test('a place link opened in the same tab while an export waits for the answer: the card stays; the animation is found once the export is done', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  let still = null, found = 0;
  const setup = w => {onPage(w);w.Element.prototype.scrollIntoView = function() {found++;};};
  const answer = async (card, w) => {w.location.hash = '#cx-anim=m2~OHMS_LAW';await sleep(3000);
    still = card.isConnected && !!card.closest('.nt')?.classList.contains('asking') && !!card.querySelector('[data-a="yes"]');card.querySelector('[data-a="yes"]')?.click();};
  const r = await runExport(vizChat(), {link:'share', ask:true, answer, visible:true, setup, after:async () => {await sleep(3000);}});
  assert.equal(still, true, 'the card was still there to answer');
  assert.equal(r.requests.filter(p => p === '/backend-api/share/post').length, 3, r.requests.join(' '));
  assert.ok(found > 0, 'the animation was found after the export');
});
// a link waiting behind an export leaves the amber card; the last link opened wins.
// The page in the background until shown(); both of m1's animations and m2's on the page; each animation
// put in the middle is noted (its message id).
const behind = () => {let vis = 'hidden';const centred = [];
  const setup = w => {onPage(w);Object.defineProperty(w.document, 'visibilityState', {configurable:true, get:() => vis});
    w.document.body.insertAdjacentHTML('beforeend', '<div data-turn-key="t1" data-chatgpt-search-message-ids="m1"><div data-dil-message-id="m1"><div data-learning-block="true" data-conversation-learning-type="CHEMIOSMOSIS"></div><div data-learning-block="true" data-conversation-learning-type="HOOKES_LAW"></div></div></div>');
    w.Element.prototype.scrollIntoView = function() {centred.push(this.closest('[data-dil-message-id]')?.getAttribute('data-dil-message-id'));};};
  return {setup, centred, shown:() => {vis = 'visible';}};};
test('a place link waiting behind an export made in the background: the animation is found when the tab is shown; the missing pictures are placeholders in the file', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  const page = behind();
  const answer = async (card, w) => {w.location.hash = '#cx-anim=m2~OHMS_LAW';await sleep(300);card.querySelector('[data-a="no"]').click();};
  const after = async () => {await sleep(500);page.shown();await sleep(3000);};
  const r = await runExport(vizChat(), {link:'share', ask:true, answer, setup:page.setup, after});
  assert.equal(r.warned, null);assert.equal([...r.files.keys()].filter(n => /^assets\/learning-.*\.svg$/.test(n)).length, 3);
  assert.deepEqual(page.centred, ['m2']);
});
test('two place links opened one after the other while an export waits: the last one is found, and the address is left without either', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  const page = behind();let hash = null;
  const answer = async (card, w) => {w.location.hash = '#cx-anim=m1~CHEMIOSMOSIS';await sleep(300);w.location.hash = '#cx-anim=m2~OHMS_LAW';await sleep(300);card.querySelector('[data-a="no"]').click();};
  const after = async w => {page.shown();await sleep(3500);hash = w.location.hash;};
  await runExport(vizChat(), {link:'share', ask:true, answer, setup:page.setup, after});
  assert.deepEqual(page.centred, ['m2']);assert.equal(hash, '');
});
// Next version (11-28): the card that asks gives up after a while; 导出原生演示时 governs the link settings.
test('nobody answers: the card counts 8 seconds once the pictures are searched for, flashes in the last 3, then says the export went with the place link (ⓘ explains it); nothing is shared', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  let early = null, flashed = false, over = '', info = '';
  const answer = async (card, w) => {
    await sleep(4000);early = card.classList.contains('asking') && !card.classList.contains('flash');
    for (let i = 0; i < 120 && !over; i++) {await sleep(100);
      const nt = w.document.querySelector('[data-archive-owned="fast-text-ask"]')?.shadowRoot.querySelector('.nt');
      if (nt?.classList.contains('flash')) flashed = true;
      if (nt && /未操作/.test(nt.textContent)) {over = nt.querySelector('.as')?.textContent || '';info = nt.querySelector('.qt')?.textContent || '';}}};
  const r = await runExport(vizChat(), {link:'share', ask:true, answer});
  assert.equal(early, true, 'still asking, not flashing, after 4 seconds');assert.equal(flashed, true, 'flashed before giving up');
  assert.match(over, /原生演示链接：回到原对话/);assert.match(info, /仅你自己能打开/);
  assert.ok(!r.requests.includes('/backend-api/share/post'));assert.equal(r.md.split(LOCATE).length - 1, 3);
  assert.equal(r.saved.learningAsk, 'true', 'giving up is not remembered');
});
test('没人回答时 一直等: the card has no countdown', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  let bar = null, look = '';
  const answer = async card => {bar = card.querySelector('.cnt');look = card.className;card.querySelector('[data-a="no"]').click();};
  await runExport(vizChat(), {link:'share', ask:true, answer, storage:{'chatExport.learningWait':'"never"', 'chatExport.themeColor':'"classic"'}});
  assert.match(look, /\bcx\b.*\bclassic\b/, 'the card takes the 主题色 too');
  assert.equal(bar, null);
});
test('导出原生演示时 每次先问 asks whatever the link: 不生成 keeps the link setting (none stays none), 生成链接 makes shared links; 记住选择 keeps the answer and stops asking', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  const none = await runExport(vizChat(), {link:'none', ask:true, answer:'no'});
  assert.ok(none.asked);assert.ok(!none.requests.includes('/backend-api/share/post'));assert.doesNotMatch(none.md, /cx-anim|chatgpt\.com\/s\//);
  const yes = await runExport(vizChat(), {link:'locate', ask:true, answer:'yes'});
  assert.equal(yes.requests.filter(p => p === '/backend-api/share/post').length, 3);assert.ok(yes.md.includes(`${ON_ITS_OWN}w_m20)`));
  const kept = await runExport(vizChat(), {link:'none', ask:true, answer:'never'});
  assert.equal(kept.saved.learningLink, '"none"');assert.equal(kept.saved.learningAsk, 'false');
});
// a link that names a kind takes only that kind; a link waiting behind an export
// in another chat is not lost. (The amber card is gone in this version.)
test('a place link to an animation not drawn yet, while another kind in its message is: that other one is not taken; the chat is left at the message, saying it was not found', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  const centred = [];let said = '';
  // (jsdom has no CSS.escape; the ids here need none.)
  const setup = w => {onPage(w);w.CSS ??= {escape:s => String(s)};w.document.body.insertAdjacentHTML('beforeend', '<div data-turn-key="t1" data-chatgpt-search-message-ids="m1"><div data-dil-message-id="m1"><div data-learning-block="true" data-conversation-learning-type="CHEMIOSMOSIS"></div></div></div>');
    w.Element.prototype.scrollIntoView = function() {centred.push(this.getAttribute('data-conversation-learning-type') || 'message');};};
  await runExport(vizChat(), {link:'none', visible:true, hash:'#cx-anim=m1~HOOKES_LAW', setup, after:async w => {for (let i = 0;i < 40 && !/没找到/.test(said = noticeText(w));i++) await sleep(200);}});
  assert.ok(!centred.includes('CHEMIOSMOSIS'), centred.join(' '));
  assert.ok(centred.includes('message'), centred.join(' '));
  assert.match(said, /对话里没找到这个原生演示/);
});
test('two animations without a kind in one message: the second one\'s place link finds the second, not the first', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  const centred = [];let said = '';
  const setup = w => {onPage(w);w.CSS ??= {escape:s => String(s)};
    w.document.body.insertAdjacentHTML('beforeend', '<div data-turn-key="t1" data-chatgpt-search-message-ids="m1"><div data-dil-message-id="m1"><div data-learning-block="true" data-n="first"></div><div data-learning-block="true" data-n="second"></div></div></div>');
    w.Element.prototype.scrollIntoView = function() {centred.push(this.getAttribute('data-n') || 'message');};};
  await runExport(vizChat(), {link:'none', visible:true, hash:'#cx-anim=m1~~1', setup, after:async w => {await sleep(3500);said = noticeText(w);}});
  assert.ok(centred.includes('second') && !centred.includes('first'), centred.join(' '));
  assert.doesNotMatch(said, /没找到/);
});
test('an animation with a kind, then one without, in one message: the link without a kind finds the one without', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  const centred = [];
  const setup = w => {onPage(w);w.CSS ??= {escape:s => String(s)};
    w.document.body.insertAdjacentHTML('beforeend', '<div data-turn-key="t1" data-chatgpt-search-message-ids="m1"><div data-dil-message-id="m1"><div data-learning-block="true" data-conversation-learning-type="CHEMIOSMOSIS" data-n="typed"></div><div data-learning-block="true" data-n="untyped"></div></div></div>');
    w.Element.prototype.scrollIntoView = function() {centred.push(this.getAttribute('data-n') || 'message');};};
  await runExport(vizChat(), {link:'none', visible:true, hash:'#cx-anim=m1~', setup, after:async () => {await sleep(3500);}});
  assert.ok(centred.includes('untyped') && !centred.includes('typed'), centred.join(' '));
});
test('a place link waiting behind an export, then another chat opened in the tab and its own link: that link is found', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  const page = behind();let hash = null;
  const answer = async (card, w) => {w.location.hash = '#cx-anim=m1~CHEMIOSMOSIS';await sleep(300);
    w.history.pushState({}, '', '/c/other');w.location.hash = '#cx-anim=m2~OHMS_LAW';await sleep(300);card.querySelector('[data-a="no"]').click();};
  const after = async w => {page.shown();await sleep(3500);hash = w.location.hash;};
  // The other chat, read when its link is found: the same turns under its own id.
  const respond = p => p.startsWith('/backend-api/conversation/other') ? {ok:true, status:200, json:async () => ({...vizChat(), conversation_id:'other'})} : null;
  await runExport(vizChat(), {link:'share', ask:true, answer, respond, setup:page.setup, after});
  assert.deepEqual(page.centred, ['m2']);assert.equal(hash, '');
});
// 1.3.9: the animations not on the page are copied from an iframe of the same chat that cannot be seen,
// at most 5 times in 10 minutes over all tabs (chrome.storage.local); after that, by scrolling as before.
const frameSetup = (times, seen, more = {}, inside = null) => w => {
  const store = {chatExportFrameShots:times, ...more};seen.store = store;seen.frames = 0;
  w.chrome.storage = {local:{get:async k => k == null ? {...store} : typeof k === 'string' ? {[k]:store[k]} : Object.fromEntries([].concat(k).map(x => [x, store[x]])), set:async o => {Object.assign(store, o);}, remove:async k => {for (const x of [].concat(k)) delete store[x];}}, onChanged:{addListener() {}}};
  w.HTMLImageElement.prototype.decode = async () => {};
  // ChatGPT in the iframe: every turn of the chat, each animation drawn.
  new w.MutationObserver(() => {const f = w.document?.querySelector('iframe[data-archive-owned="fast-text-frame"]');if (!f || f.dataset.filled) return;
    f.dataset.filled = '1';seen.frames++;seen.src = f.getAttribute('src');seen.inert = f.inert ?? f.hasAttribute('inert');seen.style = f.getAttribute('style');
    setTimeout(() => {const d = f.contentDocument;if (!d) return;
      const html = d.documentElement || d.appendChild(d.createElement('html')), body = d.body || html.appendChild(d.createElement('body'));
      body.innerHTML = inside || '<div data-turn-key="t1" data-chatgpt-search-message-ids="m1"><div data-dil-message-id="m1"><div data-learning-block="true" data-conversation-learning-type="CHEMIOSMOSIS"></div><div data-learning-block="true" data-conversation-learning-type="HOOKES_LAW"></div></div></div><div data-turn-key="t2" data-chatgpt-search-message-ids="m2"><div data-dil-message-id="m2"><div data-learning-block="true" data-conversation-learning-type="OHMS_LAW"></div></div></div>';
      for (const b of d.querySelectorAll('[data-learning-block]')) b.getBoundingClientRect = () => b.hasAttribute('data-flat') ? {width:0, height:0, top:0, bottom:0, left:0, right:0} : {width:600, height:200, top:0, bottom:200, left:0, right:600};}, 50);
  }).observe(w.document.documentElement, {childList:true, subtree:true});
};
test('animations not on the page are copied from the hidden iframe of the same chat: all three pictures, one use counted, the iframe gone after', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs'), seen = {};
  let left = null;
  const r = await runExport(vizChat(), {link:'none', visible:true, setup:frameSetup([], seen), after:async w => {left = w.document.querySelectorAll('iframe[data-archive-owned="fast-text-frame"]').length;}});
  assert.equal(seen.frames, 1);assert.equal(seen.src, '/c/c1');assert.match(seen.style, /opacity:\s*0/);assert.doesNotMatch(seen.style, /visibility/);
  assert.deepEqual([...r.files.keys()].filter(n => /learning-.*\.png$/.test(n)).sort(), ['assets/learning-m1-1.png', 'assets/learning-m1-2.png', 'assets/learning-m2-1.png']);
  assert.equal(left, 0, 'the iframe is removed');
  assert.equal(seen.store.chatExportFrameShots.length, 1);
  assert.deepEqual(r.warnings.filter(x => /原生演示/.test(x)), []);assert.deepEqual(r.errors, []);
});
// 1.3.63: the iframe is 3000 px tall, so ChatGPT draws only the turns near its screen; it is scrolled to each message wanted.
test('the hidden iframe stays small and is scrolled to a message whose turn is not in it: all three pictures', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs'), seen = {};let wheels = [];
  const turn = (k, id, kinds) => '<div data-turn-key="' + k + '" data-chatgpt-search-message-ids="' + id + '"><div data-dil-message-id="' + id + '">' + kinds.map(x => '<div data-learning-block="true" data-conversation-learning-type="' + x + '"></div>').join('') + '</div></div>';
  // ChatGPT in the iframe: only the last turn is there; scrolled up, only the first.
  const setup = w => {frameSetup([], seen, {}, '<div id="box" style="overflow-y:auto">' + turn('t2', 'm2', ['OHMS_LAW']) + '</div>')(w);
    const iv = setInterval(() => {const d = w.document?.querySelector('iframe[data-archive-owned="fast-text-frame"]')?.contentDocument, box = d?.getElementById('box');if (!box) return;clearInterval(iv);
      Object.defineProperty(box, 'scrollHeight', {get:() => 9000});Object.defineProperty(box, 'clientHeight', {get:() => 3000});box.scrollBy = () => {};
      box.addEventListener('wheel', e => {wheels.push(Math.sign(e.deltaY));if (e.deltaY >= 0) return;box.innerHTML = turn('t1', 'm1', ['CHEMIOSMOSIS', 'HOOKES_LAW']);
        for (const b of d.querySelectorAll('[data-learning-block]')) b.getBoundingClientRect = () => ({width:600, height:200, top:0, bottom:200, left:0, right:600});});}, 10);
    setTimeout(() => clearInterval(iv), 5000);};
  const r = await runExport(vizChat(), {link:'none', visible:true, setup});
  assert.match(seen.style, /height:\s*3000px/);assert.deepEqual(wheels, [-1], 'one step up, to the first message');
  assert.deepEqual([...r.files.keys()].filter(n => /learning-.*\.png$/.test(n)).sort(), ['assets/learning-m1-1.png', 'assets/learning-m1-2.png', 'assets/learning-m2-1.png']);
  assert.deepEqual(r.warnings.filter(x => /原生演示/.test(x)), []);assert.deepEqual(r.errors, []);
});
test('the limit: eight uses in ten minutes, over all tabs; a ninth export opens no iframe, and uses older than ten minutes do not count', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs'), now = Date.now();
  const full = {}, r = await runExport(vizChat(), {link:'none', visible:true, setup:frameSetup([1, 2, 3, 4, 5, 6, 7, 8].map(i => now - i * 60000), full)});
  assert.equal(full.frames, 0);assert.equal(full.store.chatExportFrameShots.length, 8, 'nothing counted');
  assert.equal([...r.files.keys()].filter(n => /learning-.*\.png$/.test(n)).length, 0);assert.equal([...r.files.keys()].filter(n => /learning-.*\.svg$/.test(n)).length, 3, 'placeholders, as before');
  const old = {}, again = await runExport(vizChat(), {link:'none', visible:true, setup:frameSetup([1, 2, 3, 4, 5].map(i => now - 11 * 60000 - i), old)});
  assert.equal(old.frames, 1);assert.equal(old.store.chatExportFrameShots.length, 1, 'the old ones are dropped');
  assert.equal([...again.files.keys()].filter(n => /learning-.*\.png$/.test(n)).length, 3);
});
test('no iframe in a background tab, with 原生演示截图 off, or without chrome.storage (no count over the tabs)', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  const back = {};await runExport(vizChat(), {link:'none', setup:frameSetup([], back)});assert.equal(back.frames, 0);
  const off = {};await runExport(vizChat(), {link:'none', visible:true, storage:{'chatExport.learningShot':'"off"'}, setup:frameSetup([], off)});assert.equal(off.frames, 0);
  let frames = 0;await runExport(vizChat(), {link:'none', visible:true, setup:w => {new w.MutationObserver(() => {if (w.document?.querySelector('iframe[data-archive-owned="fast-text-frame"]')) frames++;}).observe(w.document.documentElement, {childList:true, subtree:true});}});
  assert.equal(frames, 0);
});
// 1.3.10. ChatGPT can keep a hidden copy of a chat's messages in the page (a project chat does). Its
// animations are not counted in the iframe either: with the first one still a preview on the page
// itself, the picture taken in the iframe went out as a placeholder.
test('a hidden copy of the messages in the iframe is not counted: with the first animation still a preview on the page, all three come out as pictures', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs'), seen = {}, fill = frameSetup([], seen);
  const setup = w => {fill(w);
    w.document.body.insertAdjacentHTML('beforeend', '<div data-dil-message-id="m1"><div data-learning-block="true" data-conversation-learning-type="CHEMIOSMOSIS" data-learning-block-pending="true"></div></div>');
    const timer = w.setInterval(() => {const d = w.document?.querySelector('iframe[data-archive-owned="fast-text-frame"]')?.contentDocument;
      if (!d?.body?.querySelector('[data-turn-key]') || d.body.querySelector('[data-copy]')) return;w.clearInterval(timer);
      d.defaultView.Element.prototype.checkVisibility = function () {return !this.closest('[data-copy]');};
      d.body.insertAdjacentHTML('afterbegin', '<div data-copy style="display:none"><div data-dil-message-id="m1"><div data-learning-block="true" data-conversation-learning-type="CHEMIOSMOSIS"></div><div data-learning-block="true" data-conversation-learning-type="HOOKES_LAW"></div></div></div>');}, 5);};
  const r = await runExport(vizChat(), {link:'none', visible:true, setup});
  assert.equal(seen.frames, 1);
  assert.deepEqual([...r.files.keys()].filter(n => /learning-.*\.(png|svg)$/.test(n)).sort(), ['assets/learning-m1-1.png', 'assets/learning-m1-2.png', 'assets/learning-m2-1.png']);
  assert.deepEqual(r.warnings.filter(x => /原生演示/.test(x)), []);
});
test('免滚动截图不限次数 on: the iframe is used although eight uses are counted, and nothing more is counted', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs'), now = Date.now(), seen = {};
  const r = await runExport(vizChat(), {link:'none', visible:true, setup:frameSetup([1, 2, 3, 4, 5, 6, 7, 8].map(i => now - i * 60000), seen, {frameNoLimit:true})});
  assert.equal(seen.frames, 1);assert.equal(seen.store.chatExportFrameShots.length, 8);
  assert.equal([...r.files.keys()].filter(n => /learning-.*\.png$/.test(n)).length, 3);
});
// The reader goes to another box, and the iframe takes the keyboard before the next look (every
// 50 ms): the keyboard goes back to the box the reader went to, not to the one from before.
test('the keyboard taken by the iframe goes back to the box the reader last went to', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs'), seen = {}, fill = frameSetup([], seen);
  let got = null;
  const setup = w => {fill(w);
    w.document.body.insertAdjacentHTML('beforeend', '<input id="boxA"><input id="boxB">');w.document.getElementById('boxA').focus();
    const timer = w.setInterval(() => {const f = w.document?.querySelector('iframe[data-archive-owned="fast-text-frame"]');if (!f) return;w.clearInterval(timer);
      w.document.getElementById('boxB').focus();f.focus();seen.took = w.document.activeElement === f;
      const look = w.setInterval(() => {if (w.document.activeElement !== f) {got = w.document.activeElement?.id;w.clearInterval(look);}}, 5);}, 1);};
  await runExport(vizChat(), {link:'none', visible:true, setup});
  assert.equal(seen.took, true, 'the iframe had the keyboard');assert.equal(got, 'boxB');
});
test('the count is read and added to under one lock for all ChatGPT tabs', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs'), seen = {}, fill = frameSetup([], seen), locks = [];
  await runExport(vizChat(), {link:'none', visible:true, setup:w => {fill(w);Object.defineProperty(w.navigator, 'locks', {configurable:true, value:{request:async (name, fn) => {locks.push(name);return fn();}}});}});
  assert.deepEqual(locks, ['chat-export-frame-shots']);assert.equal(seen.frames, 1);assert.equal(seen.store.chatExportFrameShots.length, 1);
});
// 1.3.11. Each picture stays at its own place: of two animations of one kind in a message, the first
// still a preview and the second drawn, the first is the placeholder and the second the picture.
test('two animations of one kind, the first not drawn and the second taken: the placeholder is at the first place, the picture at the second', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  const a = {...vizRef('HOOKES_LAW'), matched_text:'First spring demo.'}, b = {...vizRef('HOOKES_LAW'), matched_text:'Second spring demo.'};
  const say = (id, parent, role, text, refs = []) => ({parent, children:[], message:{id, author:{role}, recipient:'all', content:{content_type:'text', parts:[text]}, metadata:{content_references:refs}}});
  const chat = {conversation_id:'c1', title:'动画', current_node:'m1', mapping:{q:say('q', null, 'user', '讲讲'), m1:say('m1', 'q', 'assistant', `第一段\n\n${a.matched_text}\n\n第二段\n\n${b.matched_text}`, [a, b])}};
  const setup = w => {w.HTMLImageElement.prototype.decode = async () => {};
    w.document.body.insertAdjacentHTML('beforeend', '<div data-dil-message-id="m1"><div data-learning-block="true" data-conversation-learning-type="HOOKES_LAW" data-learning-block-pending="true"></div><div data-learning-block="true" data-conversation-learning-type="HOOKES_LAW"></div></div>');
    for (const el of w.document.querySelectorAll('[data-learning-block]')) el.getBoundingClientRect = () => ({width:600, height:200, top:0, bottom:200, left:0, right:600});};
  const r = await runExport(chat, {link:'none', setup});
  const pictures = [...r.md.matchAll(/\]\((assets\/learning-[^)]+)\)/g)].map(x => x[1]);
  assert.equal(pictures.length, 2);assert.match(pictures[0], /\.svg$/, 'the first place has no picture');assert.match(pictures[1], /\.png$/, 'the second place has its own picture');
  assert.ok(r.md.indexOf('第一段') < r.md.indexOf(pictures[0]) && r.md.indexOf(pictures[0]) < r.md.indexOf('第二段') && r.md.indexOf('第二段') < r.md.indexOf(pictures[1]));
});
// The use is not counted, and no iframe opened, when the tab went to the background while the lock was waited for.
test('the tab goes to the background while the lock is waited for: no iframe, no use counted', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs'), seen = {}, fill = frameSetup([], seen);
  await runExport(vizChat(), {link:'none', visible:true, setup:w => {fill(w);
    Object.defineProperty(w.navigator, 'locks', {configurable:true, value:{request:async (name, fn) => {await new Promise(r => setTimeout(r, 60));Object.defineProperty(w.document, 'visibilityState', {configurable:true, get:() => 'hidden'});return fn();}}});}});
  assert.equal(seen.frames, 0);assert.equal(seen.store.chatExportFrameShots.length, 0);
});
// 1.3.12. The same in the iframe, where the message is not on the page at all: the first of two of one
// kind stays a preview, or its picture fails (no size); the second's picture stays at the second place.
for (const [how, first] of [['still a preview', 'data-learning-block-pending="true"'], ['with no size, so its picture fails', 'data-flat']]) {
  test(`in the iframe, two animations of one kind, the first ${how}: the placeholder is at the first place, the picture at the second`, async () => {
    const {runExport} = require('../scripts/edge-harness.cjs'), seen = {};
    const a = {...vizRef('HOOKES_LAW'), matched_text:'First spring demo.'}, b = {...vizRef('HOOKES_LAW'), matched_text:'Second spring demo.'};
    const say = (id, parent, role, text, refs = []) => ({parent, children:[], message:{id, author:{role}, recipient:'all', content:{content_type:'text', parts:[text]}, metadata:{content_references:refs}}});
    const chat = {conversation_id:'c1', title:'动画', current_node:'m1', mapping:{q:say('q', null, 'user', '讲讲'), m1:say('m1', 'q', 'assistant', `第一段\n\n${a.matched_text}\n\n第二段\n\n${b.matched_text}`, [a, b])}};
    const inside = `<div data-turn-key="t1" data-chatgpt-search-message-ids="m1"><div data-dil-message-id="m1"><div data-learning-block="true" data-conversation-learning-type="HOOKES_LAW" ${first}></div><div data-learning-block="true" data-conversation-learning-type="HOOKES_LAW"></div></div></div>`;
    const r = await runExport(chat, {link:'none', visible:true, setup:frameSetup([], seen, {}, inside)});
    assert.equal(seen.frames, 1);
    const pictures = [...r.md.matchAll(/\]\((assets\/learning-[^)]+)\)/g)].map(x => x[1]);
    assert.equal(pictures.length, 2);assert.match(pictures[0], /\.svg$/, 'the first place has no picture');assert.match(pictures[1], /\.png$/, 'the second place has its own picture');
    assert.ok(r.md.indexOf('第一段') < r.md.indexOf(pictures[0]) && r.md.indexOf(pictures[0]) < r.md.indexOf('第二段') && r.md.indexOf('第二段') < r.md.indexOf(pictures[1]));
  });
}
// 1.3.13: the ten minutes start at the first use: once they are over, the later uses do not count either.
test('the limit starts at the first use: eight uses with the first ten minutes old are all back, and the new use is the only one counted', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs'), now = Date.now(), seen = {};
  const r = await runExport(vizChat(), {link:'none', visible:true, setup:frameSetup([now - 10 * 60000 - 500, now - 60000, now - 50000, now - 40000, now - 30000, now - 20000, now - 10000, now - 5000], seen)});
  assert.equal(seen.frames, 1);assert.equal(seen.store.chatExportFrameShots.length, 1);
  assert.equal([...r.files.keys()].filter(n => /learning-.*\.png$/.test(n)).length, 3);
  const full = {};await runExport(vizChat(), {link:'none', visible:true, setup:frameSetup([now - 9 * 60000, now - 60000, now - 50000, now - 40000, now - 30000, now - 20000, now - 10000, now - 5000], full)});
  assert.equal(full.frames, 0, 'within the ten minutes of the first use the eight are used up');
});
// 1.3.14. The kind of the first one comes after it is first seen (a preview without a kind), and its
// picture then fails: it is still the first place of its kind.
test('in the iframe, the first of two animations gets its kind after it is first seen and its picture fails: the placeholder is at the first place, the picture at the second', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs'), seen = {};
  const a = {...vizRef('HOOKES_LAW'), matched_text:'First spring demo.'}, b = {...vizRef('HOOKES_LAW'), matched_text:'Second spring demo.'};
  const say = (id, parent, role, text, refs = []) => ({parent, children:[], message:{id, author:{role}, recipient:'all', content:{content_type:'text', parts:[text]}, metadata:{content_references:refs}}});
  const chat = {conversation_id:'c1', title:'动画', current_node:'m1', mapping:{q:say('q', null, 'user', '讲讲'), m1:say('m1', 'q', 'assistant', `第一段\n\n${a.matched_text}\n\n第二段\n\n${b.matched_text}`, [a, b])}};
  const inside = '<div data-turn-key="t1" data-chatgpt-search-message-ids="m1"><div data-dil-message-id="m1"><div id="late" data-learning-block="true" data-learning-block-pending="true" data-flat></div><div data-learning-block="true" data-conversation-learning-type="HOOKES_LAW"></div></div></div>';
  const fill = frameSetup([], seen, {}, inside);
  const r = await runExport(chat, {link:'none', visible:true, setup:w => {fill(w);
    const timer = w.setInterval(() => {const el = w.document?.querySelector('iframe[data-archive-owned="fast-text-frame"]')?.contentDocument?.getElementById('late');if (!el) return;w.clearInterval(timer);
      w.setTimeout(() => {el.setAttribute('data-conversation-learning-type', 'HOOKES_LAW');el.removeAttribute('data-learning-block-pending');}, 400);}, 5);}});
  const pictures = [...r.md.matchAll(/\]\((assets\/learning-[^)]+)\)/g)].map(x => x[1]);
  assert.equal(pictures.length, 2);assert.match(pictures[0], /\.svg$/, 'the first place has no picture');assert.match(pictures[1], /\.png$/, 'the second place has its own picture');
  assert.ok(r.md.indexOf('第一段') < r.md.indexOf(pictures[0]) && r.md.indexOf(pictures[0]) < r.md.indexOf('第二段') && r.md.indexOf('第二段') < r.md.indexOf(pictures[1]));
});
// 1.3.108 (main 1.3.52): a map whose answer is not on the page is copied from the hidden iframe, with the
// animations, and the chat the reader sees is not scrolled for it.
test('a map not on the page comes from the hidden iframe: its picture is in the export and the page is not scrolled', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs'), seen = {};
  const refs = [{type:'client_defined_widget', category:'map', data:{points:[{name:'Jmart', latitude:40.759, longitude:-73.829, entity:{rating:3}}]}}];
  const dil = {code:'DIL.render(__dil.jsx(()=>__dil.jsx(__dil.Fragment,null,__dil.jsx("text",null,"去哪里买"),__dil.jsx("__chatgptClientDefinedWidget",{"invocationId":"w"}))))', constants:{}, requiredComponents:[], clientDefinedWidgets:{w:{status:'resolved', refIndex:0}}, appData:{}, fallbackMarkdown:'去哪里买'};
  const chat = {conversation_id:'c1', title:'地图', current_node:'m', mapping:{q:{parent:null, children:['m'], message:{id:'q', author:{role:'user'}, content:{content_type:'text', parts:['哪里买']}, metadata:{}}},
    m:{parent:'q', children:[], message:{id:'m', author:{role:'assistant'}, recipient:'all', content:{content_type:'text', parts:['x']}, metadata:{model_dil_v2:dil, content_references:refs}}}}};
  const inside = '<div data-turn-key="t1" data-chatgpt-search-message-ids="m"><div data-dil-message-id="m"><div class="mapboxgl-map"><canvas class="mapboxgl-canvas" width="768" height="400"></canvas></div></div></div>';
  let wheels = 0;
  const setup = w => {frameSetup([], seen, {}, inside)(w);w.CSS ??= {escape:s => String(s)};
    const context = new Proxy({}, {get:(t, k) => k === 'measureText' ? () => ({width:20}) : k === 'getImageData' ? (x, y, cw, ch) => ({data:new Uint8ClampedArray(cw * ch * 4).fill(255)}) : k in t ? t[k] : () => {}, set:(t, k, v) => (t[k] = v, true)});
    w.OffscreenCanvas = class {constructor(a, b) {this.width = a;this.height = b;}getContext() {return context;}async convertToBlob() {return new w.Blob(['map'], {type:'image/jpeg'});}};
    w.addEventListener('wheel', () => wheels++, true);};
  const r = await runExport(chat, {link:'none', visible:true, setup});
  assert.equal(seen.frames, 1, 'the iframe was opened for the map');
  assert.ok(r.files.has('assets/map-m-1.jpg'), [...r.files.keys()].join(' '));
  assert.match(r.md, /!\[地图：1 个地点\]\(assets\/map-m-1\.jpg\)/);
  assert.deepEqual(r.warnings.filter(x => /地图/.test(x)), []);
  assert.equal(wheels, 0, 'the chat on the page is not scrolled');
});

// ChatGPT's own widgets (scores, a stock chart, a clock…): the server fills them in and only the page draws them.
const widgetDil = (body, results) => ({code:`DIL.render(__dil.jsx(()=>${body}))`, constants:{}, appData:{opGenui:{componentResults:results}}, requiredComponents:['NbaScores', 'CurrencyConverterWidgetWithSource', 'Cite'], clientDefinedWidgets:{}, contentReferences:[]});
const SCORES = '__dil.jsx(__dil.Fragment,null,__dil.jsx("title",null,"昨晚的比分"),__dil.jsx(NbaScores,{"__resolutionId":"r-1","game_ids":["a"]}),__dil.jsx("text",null,"八场都打完了。"))';
test('a widget the server filled in keeps its place as a picture marker named after it; one that failed, or with no result, leaves nothing', () => {
  const ok = {'r-1':{status:'resolved', componentName:'NbaScores', state:{rows:[]}}};
  const tree = render.evaluate(widgetDil(SCORES, ok), exec), parts = render.segments(tree);
  assert.deepEqual(parts.map(s => s.kind), ['md'], 'the answer stays text');
  assert.deepEqual(parts[0].tree.children.map(n => n.type), ['title', 'native-widget', 'text']);
  assert.equal(md(tree), '### 昨晚的比分\n\n![ChatGPT 组件：Nba Scores](learning:wr-1)\n\n八场都打完了。');
  assert.deepEqual(render.unknownComponents(tree), []);
  for (const results of [{}, {'r-1':{status:'failed', componentName:'NbaScores'}}, {'r-1':{status:'resolved', componentName:'StockChart', state:{}}}]) assert.equal(md(render.evaluate(widgetDil(SCORES, results), exec)), '### 昨晚的比分\n\n八场都打完了。');
  const long = render.evaluate(widgetDil('__dil.jsx(CurrencyConverterWidgetWithSource,{"__resolutionId":"r2","amount":100})', {r2:{status:'resolved', componentName:'CurrencyConverterWidgetWithSource', state:{}}}), exec);
  assert.equal(md(long), '![ChatGPT 组件：Currency Converter](learning:wr2)');
  // Inside a card it is not copied from the page: the card says its name.
  const inCard = render.evaluate(widgetDil('__dil.jsx("card",null,__dil.jsx("text",null,"今晚"),__dil.jsx(NbaScores,{"__resolutionId":"r-1"}))', ok), exec);
  assert.match(render.toHtml(inCard, {live:true}), /<p class="caption">ChatGPT 组件：Nba Scores<\/p>/);
});
const widgetChat = () => ({conversation_id:'c1', title:'比分', current_node:'m1', mapping:{
  q:{parent:null, children:['m1'], message:{id:'q', author:{role:'user'}, recipient:'all', content:{content_type:'text', parts:['昨晚的比分']}, metadata:{}}},
  m1:{parent:'q', children:[], message:{id:'m1', author:{role:'assistant'}, recipient:'all', content:{content_type:'text', parts:['<NbaScores/>']}, metadata:{content_references:[], model_dil_v2:widgetDil(SCORES, {'r-1':{status:'resolved', componentName:'NbaScores', state:{rows:[]}}})}}}}});
// The answer on the page: its parts in order, one element each; the widget is the second of three.
const widgetPage = parts => w => {
  w.HTMLImageElement.prototype.decode = async () => {};
  const turn = w.document.createElement('div');turn.setAttribute('data-turn-key', 't1');turn.setAttribute('data-chatgpt-search-message-ids', 'm1');
  turn.innerHTML = `<div data-dil-message-id="m1">${parts}</div>`;w.document.body.append(turn);
  for (const el of turn.querySelectorAll('*')) el.getBoundingClientRect = () => ({width:768, height:275, top:0, bottom:275, left:0, right:768});
};
test('export: a widget standing in the answer is copied from the page, found by its place among the answer\'s parts; the picture is a WebP', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  const made = [];
  const setup = parts => w => {widgetPage(parts)(w);const Canvas = w.OffscreenCanvas;w.OffscreenCanvas = class extends Canvas {async convertToBlob(o) {made.push(o?.type);return new w.Blob(['x'], {type:o?.type || 'image/png'});}};};
  const r = await runExport(widgetChat(), {link:'none', visible:true, setup:setup('<h2>昨晚的比分</h2><div data-d-component="card"><button><span>Grizzlies • 97</span></button></div><p>八场都打完了。</p>')});
  // Copied as a WebP. The Markdown then makes it a JPEG that says its display size, as the cards (1.3.111); jsdom's Blob
  // cannot be read back, so here that step is only tried (image/jpeg) and the WebP stays; it was checked in Chrome (1.3.111).
  assert.deepEqual([...r.files.keys()].filter(n => /^assets\/learning-/.test(n)), ['assets/learning-m1-1.webp']);assert.deepEqual(made, ['image/webp', 'image/jpeg']);
  assert.match(r.md, /## 昨晚的比分\n\n!\[ChatGPT 组件：Nba Scores\]\(assets\/learning-m1-1\.webp\)\n\n八场都打完了。/);
  assert.deepEqual(r.warnings.filter(x => /没存到图/.test(x)), []);assert.deepEqual(r.errors, []);
  // The page has one part more than the tree (ChatGPT changed something): nothing is guessed, it is a placeholder.
  made.length = 0;
  const off = await runExport(widgetChat(), {link:'none', visible:true, setup:setup('<h2>昨晚的比分</h2><div>新东西</div><div data-d-component="card"></div><p>八场都打完了。</p>')});
  assert.deepEqual(made, []);assert.deepEqual([...off.files.keys()].filter(n => /^assets\/learning-/.test(n)), ['assets/learning-m1-1.svg']);
  assert.match(String(await off.files.get('assets/learning-m1-1.svg').text?.() ?? off.files.get('assets/learning-m1-1.svg')), />ChatGPT 组件：Nba Scores</);
  assert.equal(off.warnings.filter(x => /没存到图/.test(x)).length, 1);
  // Nothing in it a picture can show (a video from another site): a placeholder, not a blank picture.
  const blank = await runExport(widgetChat(), {link:'none', visible:true, setup:setup('<h2>昨晚的比分</h2><div><iframe></iframe></div><p>八场都打完了。</p>')});
  assert.deepEqual(made, []);assert.deepEqual([...blank.files.keys()].filter(n => /^assets\/learning-/.test(n)), ['assets/learning-m1-1.svg']);
  // A widget the page itself shows blank (a converter whose fields are empty): nothing stands there, nothing is said.
  const empty = await runExport(widgetChat(), {link:'none', visible:true, setup:setup('<h2>昨晚的比分</h2><div data-d-component="card"><label><span></span><input type="text" value=""></label></div><p>八场都打完了。</p>')});
  assert.deepEqual(made, []);assert.ok(![...empty.files.keys()].some(n => /^assets\/learning-/.test(n)));assert.equal(empty.md.includes('ChatGPT 组件'), false);assert.equal(empty.warnings.filter(x => /没存到图/.test(x)).length, 0);
  assert.match(empty.md, /昨晚的比分[\s\S]*八场都打完了。/);
  // The progress line names what is looked for: widgets only here, so not "native demos" (1.3.35).
  {const fs = require('node:fs'), src = fs.readFileSync('extension/fast-content.js', 'utf8'), zh = fs.readFileSync('extension/locales/zh_CN.js', 'utf8');
    assert.match(src, /shotWhat=!widgets\?SHOT_TEXT\[0\]:widgets<all\?SHOT_TEXT\[2\]:SHOT_TEXT\[1\];/);
    assert.match(zh, /'side\.skip\.title\.widget': '正在找 ChatGPT 组件 \{0\}\/\{1\}'/);assert.match(zh, /'side\.skip\.title\.both': '正在找原生演示和 ChatGPT 组件 \{0\}\/\{1\}'/);}
  // 图片 → 显示占位图: nothing is looked for; the widget gets the placeholder with its name, and nothing is said (1.4.2).
  const none = await runExport(widgetChat(), {link:'none', visible:true, setup:setup('<h2>昨晚的比分</h2><div data-d-component="card"></div><p>八场都打完了。</p>'), storage:{'chatExport.learningShot':'"off"'}});
  const kept = [...none.files.keys()].filter(n => /^assets\/learning-/.test(n));
  assert.equal(kept.length, 1);assert.match(kept[0], /\.svg$/);assert.match(none.md, /!\[ChatGPT 组件：[^\]]+\]\(assets\/learning-[^)]+\.svg\)/);
  assert.equal(none.warnings.filter(x => /没存到图/.test(x)).length, 0);
});

test('widgets on the screen wait for their drawings at the same time, not one after another', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  const ids = ['m1', 'm2', 'm3'], chat = widgetChat(), one = chat.mapping.m1;
  chat.mapping.m1 = {...one, children:['m2']};
  chat.mapping.m2 = {parent:'m1', children:['m3'], message:{...one.message, id:'m2'}};
  chat.mapping.m3 = {parent:'m2', children:[], message:{...one.message, id:'m3'}};chat.current_node = 'm3';
  const firstLook = new Map();
  const setup = w => {w.HTMLImageElement.prototype.decode = async () => {};
    for (const id of ids) {const turn = w.document.createElement('div');turn.setAttribute('data-turn-key', 't-' + id);turn.setAttribute('data-chatgpt-search-message-ids', id);
      turn.innerHTML = `<div data-dil-message-id="${id}"><h2>昨晚的比分</h2><div data-d-component="card"><button><span>Grizzlies • 97</span></button><svg width="10" height="10"><path d="M0 0L5 5"/></svg></div><p>八场都打完了。</p></div>`;w.document.body.append(turn);
      for (const el of turn.querySelectorAll('*')) el.getBoundingClientRect = () => ({width:768, height:275, top:0, bottom:275, left:0, right:768});
      const svg = turn.querySelector('svg'), html = svg.outerHTML;
      Object.defineProperty(svg, 'outerHTML', {get() {if (!firstLook.has(id)) firstLook.set(id, performance.now());return html;}});}};
  const r = await runExport(chat, {link:'none', visible:true, setup});
  assert.deepEqual(r.errors, []);assert.equal(firstLook.size, 3);
  const at = [...firstLook.values()];
  // One after another, each widget's drawing is first looked at a quarter of a second after the one before.
  assert.ok(Math.max(...at) - Math.min(...at) < 200, `first looks ${at.map(t => Math.round(t - at[0])).join(', ')} ms apart`);
});

test('a widget ChatGPT puts in a new element while it is being copied: the old element is not copied, the new one is', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  const copied = [];
  const inner = '<button><img src="https://example.com/badge.png" width="20" height="20"><span>Grizzlies • 97</span></button>';
  const setup = w => {widgetPage('<h2>昨晚的比分</h2><div data-d-component="card">' + inner + '</div><p>八场都打完了。</p>')(w);
    const Canvas = w.OffscreenCanvas;w.OffscreenCanvas = class extends Canvas {async convertToBlob(o) {return new w.Blob(['x'], {type:o?.type || 'image/png'});}};
    Object.defineProperty(w.HTMLImageElement.prototype, 'complete', {get: () => true});
    const box = {width:768, height:275, top:0, bottom:275, left:0, right:768}, none = {width:0, height:0, top:0, bottom:0, left:0, right:0};
    const old = w.document.querySelector('[data-d-component]');let swapped = false;
    const watch = (el, name) => {const clone = el.cloneNode.bind(el);el.cloneNode = deep => {copied.push(name);return clone(deep);};
      for (const x of [el, ...el.querySelectorAll('*')]) x.getBoundingClientRect = () => x.isConnected ? box : none;};
    watch(old, 'old');
    // Its picture is fetched before it is copied; the element is replaced during that.
    Object.defineProperty(old.querySelector('img'), 'currentSrc', {get() {if (!swapped) {swapped = true;const fresh = w.document.createElement('div');fresh.setAttribute('data-d-component', 'card');
      fresh.innerHTML = inner;old.replaceWith(fresh);watch(fresh, 'new');}return 'https://example.com/badge.png';}});};
  const r = await runExport(widgetChat(), {link:'none', visible:true, setup});
  assert.deepEqual(r.errors, []);
  assert.equal(copied.includes('old'), false, 'the element that left the page was copied');
  assert.deepEqual(copied, ['new']);
  assert.deepEqual([...r.files.keys()].filter(n => n.startsWith('assets/learning-')), ['assets/learning-m1-1.webp']);
});

// 1.3.68: a video from another site is never kept (neither a copy nor a picture can show it). When it is
// not on the page it is not looked for: the hidden iframe was opened and waited 5 s for it.
test('a video widget that is not on the page: the placeholder at once, no hidden iframe; another widget is still looked for there', async () => {
  const {runExport} = require('../scripts/edge-harness.cjs');
  const chat = (name, body) => {const c = widgetChat();c.mapping.m1.message.metadata.model_dil_v2 = {...widgetDil(body, {'r-9':{status:'resolved', componentName:name, state:{url:'https://www.youtube.com/watch?v=x'}}}), requiredComponents:[name]};return c;};
  const body = name => `__dil.jsx(__dil.Fragment,null,__dil.jsx("title",null,"预告片"),__dil.jsx(${name},{"__resolutionId":"r-9"}),__dil.jsx("text",null,"两分钟。"))`;
  const seen = {}, r = await runExport(chat('AsyncVideo', body('AsyncVideo')), {link:'none', visible:true, setup:frameSetup([], seen)});
  assert.equal(seen.frames, 0, 'no iframe for the video');
  assert.deepEqual([...r.files.keys()].filter(n => /^assets\/learning-/.test(n)), ['assets/learning-m1-1.svg']);
  assert.match(r.md, /!\[ChatGPT 组件：Async Video\]\(assets\/learning-m1-1\.svg\)/);assert.deepEqual(r.errors, []);
  const other = {};await runExport(chat('NbaScores', body('NbaScores')), {link:'none', visible:true, setup:frameSetup([], other, {}, '<div></div>')});
  assert.equal(other.frames, 1, 'a widget that can be kept is looked for in the iframe');
});
