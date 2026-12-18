// 2026-12-11 (1.3.86): what the reader left on ChatGPT is exported as the page shows it. A card starts from
// the state ChatGPT kept for it (metadata.view_state.root, every state by its key), and a code block the reader
// edited (metadata.code_blocks) shows the edited code. Made-up cards and replies first, so that any card or
// reply is covered, not only the samples; then every sample that has a kept state.
const {test} = require('./private-fixtures.cjs');const assert = require('node:assert/strict');const fs = require('node:fs');const path = require('node:path');const vm = require('node:vm');
require('../scripts/i18n-env.cjs');const I18n = globalThis.ChatExportI18n;
const render = require('../extension/dil-render');const text = require('../extension/fast-text');
const exec = (code, scope) => vm.runInNewContext(code, {...scope}, {timeout:1000});
const md = dil => render.toMarkdown(render.evaluate(dil, exec));
const jsx = (type, kids) => `__dil.jsx(${JSON.stringify(type)},null,${kids})`;
// One state of each kind (on/off, a choice, a number, a list, a form), and one the compiler gave no key.
const CARD = `const [open,setOpen]=DIL.useState(false,{key:"open"});const [tab,setTab]=DIL.useState("a",{key:"tab"});
const [n,setN]=DIL.useState(5,{key:"n"});const [tags,setTags]=DIL.useState(["x"],{key:"tags"});
const [form,setForm]=DIL.useState(()=>({name:"",sent:false}),{key:"form"});const [k,setK]=DIL.useState("own");
DIL.render(${jsx('card', [jsx('text', '"open="+open'), jsx('text', '"tab="+tab'), jsx('text', '"n="+n'), jsx('text', '"tags="+tags.join("+")'), jsx('text', '"form="+form.name+(form.sent?" sent":"")'), jsx('text', '"k="+k')].join(','))});`;
const lines = dil => md(dil).split('\n').filter(Boolean);

test('a card starts from the state ChatGPT kept, whatever kind each state is', () => {
  assert.deepEqual(lines({code:CARD}), ['open=false', 'tab=a', 'n=5', 'tags=x', 'form=', 'k=own']);
  assert.deepEqual(lines({code:CARD, savedState:{open:true, tab:'b', n:7.5, tags:['x', 'y'], form:{name:'Ann', sent:true}}}), ['open=true', 'tab=b', 'n=7.5', 'tags=x+y', 'form=Ann sent', 'k=own']);
  // Only some states kept: the others start from the card's own values.
  assert.deepEqual(lines({code:CARD, savedState:{n:0}}), ['open=false', 'tab=a', 'n=0', 'tags=x', 'form=', 'k=own']);
  // Nothing kept, or not a set of states: as before.
  for (const savedState of [undefined, null, {}, [], 'x']) assert.deepEqual(lines({code:CARD, savedState}), ['open=false', 'tab=a', 'n=5', 'tags=x', 'form=', 'k=own']);
});

test('a kept value of another kind than the card\'s own is not used; one the card cannot be drawn from leaves the card as it starts', () => {
  // The card was changed since (a number became a choice, a list became text): that state starts as the card says.
  assert.deepEqual(lines({code:CARD, savedState:{n:'7', tags:'x,y', open:1, tab:'b'}}), ['open=false', 'tab=b', 'n=5', 'tags=x', 'form=', 'k=own']);
  // A kept null (nothing chosen) is a value like any other.
  const CHOICE = `const [pick,setPick]=DIL.useState("a",{key:"pick"});DIL.render(${jsx('text', '"pick="+pick')});`;
  assert.equal(md({code:CHOICE, savedState:{pick:null}}), 'pick=null');
  // Kept values the card throws on: the whole card is drawn from its own values, not half of it.
  const DEEP = `const [a,setA]=DIL.useState({b:{c:1}},{key:"a"});const [t,setT]=DIL.useState("x",{key:"t"});DIL.render(${jsx('text', '"c="+a.b.c+" t="+t')});`;
  assert.equal(md({code:DEEP, savedState:{a:{}, t:'y'}}), 'c=1 t=x');
  // The kept object is not changed by the card.
  const saved = {tags:['x']}, PUSH = `const [tags,setTags]=DIL.useState([],{key:"tags"});tags.push("z");DIL.render(${jsx('text', 'tags.join("+")')});`;
  assert.equal(md({code:PUSH, savedState:saved}), 'x+z');assert.equal(md({code:PUSH, savedState:saved}), 'x+z');assert.deepEqual(saved, {tags:['x']});
});

test('the live card, the states list and the other states all start from the kept state', () => {
  const seen = {}, live = {handlers:[], refs:[], get:(key, value) => (seen[key] = value), set() {}};
  render.evaluate({code:CARD, savedState:{n:9, open:true}}, exec, {live});
  assert.equal(seen.n, 9);assert.equal(seen.open, true);assert.equal(seen.tab, 'a');
  const states = [];render.evaluate({code:CARD, savedState:{n:9}}, exec, {states});
  assert.deepEqual(states.find(s => s.key === 'n'), {key:'n', value:9});assert.equal(states.length, 6);
  // A value tried for "other states" is drawn over the kept one.
  assert.match(render.toMarkdown(render.evaluate({code:CARD, savedState:{n:9}}, exec, {overrides:{n:1}})), /n=1/);
  // The other states are the ones the reader did not leave the card in.
  const SWITCH = `const [open,setOpen]=DIL.useState(false,{key:"open"});DIL.render(${jsx('card', [jsx('text', 'open?"detail A":"summary B"'), '__dil.jsx("switch",{checked:open,onChange:setOpen,label:"More"})'].join(','))});`;
  assert.deepEqual(render.stateVariants({code:SWITCH}, exec).map(v => [v.value, v.md]), [[true, 'detail A']]);
  assert.match(md({code:SWITCH, savedState:{open:true}}), /detail A/);
  assert.deepEqual(render.stateVariants({code:SWITCH, savedState:{open:true}}, exec).map(v => [v.value, v.md]), [[false, 'summary B']]);
});

// A conversation of one reply, as the API gives it.
const chat = (message) => ({title:'T', current_node:'m', mapping:{root:{parent:null, children:['m'], message:null}, m:{parent:'root', children:[], message:{id:'m', author:{role:'assistant'}, recipient:'all', content:{content_type:'text', parts:[message.text]}, metadata:message.metadata || {}}}}});
const reply = message => text.parseTree(chat(message)).messages[0];
const edited = (content, more) => ({content, edited:true, previewable:false, ...more});

test('a card reply keeps its kept state, and its edited code and writing blocks, by their reference number', () => {
  const refs = [
    {type:'client_defined_widget', data:{widget_type:'code_block', language:'python', content:'print(1)'}},
    {type:'client_defined_widget', data:{widget_type:'code_block', language:'python', content:'print(2)'}},
    {type:'client_defined_widget', data:{widget_type:'writing_block', variant:'email', content:'Hi Bob'}},
    {type:'client_defined_widget', data:{widget_type:'code_block', language:'js', content:'a()'}},
    {type:'hidden'}];
  const m = reply({text:'<card/>', metadata:{model_dil_v2:{code:CARD}, view_state:{root:{n:3}, widgets:{}}, content_references:refs, code_blocks:{
    0:edited('print(10)  # edited', {language:'python'}), 1:{id:'x', edited:false, content:'ignored'}, 2:edited('Hi Bob,\nsee you'),
    3:edited('b()', {language:'python'}), 4:edited('nothing here'), 9:edited('no such block')}}});
  assert.deepEqual(m.dil.savedState, {n:3});assert.match(md({...m.dil, contentReferences:m.contentReferences}), /n=3/);
  assert.deepEqual(m.contentReferences.map(r => r.data?.content), ['print(10)  # edited', 'print(2)', 'Hi Bob,\nsee you', 'a()', undefined]);
  // The message itself is left as it came.
  assert.equal(refs[0].data.content, 'print(1)');
  // No kept state: the card's program is the message's own.
  const plainCard = reply({text:'<card/>', metadata:{model_dil_v2:{code:CARD}, view_state:{root:{}}}});
  assert.equal(plainCard.dil.savedState, undefined);
});

test('a plain reply shows the code the reader edited, by the block\'s place among the fenced blocks', () => {
  const body = ['Intro', '```python', 'print(1)', '```', '', '1. step', '   ~~~bash', '   ls', '   ~~~', '', '````md', '```', 'inner', '```', '````', '', '```', 'last', '```', 'Inline ```x``` is not a block.'].join('\n');
  const out = reply({text:body, metadata:{code_blocks:{0:edited('print(10)\n'), 1:edited('ls -la\ncd /'), 2:{edited:false, content:'x'}, 3:edited('uses ``` and ````` inside')}}}).md;
  assert.match(out, /```python\nprint\(10\)\n```/);
  assert.match(out, /1\. step\n\s+~~~bash\n\s+ls -la\n\s+cd \/\n\s+~~~/);
  assert.match(out, /````md\n```\ninner\n```\n````/);
  // A block whose new code has a longer fence of its own is fenced longer.
  assert.match(out, /``````\nuses ``` and ````` inside\n``````\nInline ```x``` is not a block\./);
  // Nothing edited: the reply is as written.
  assert.equal(reply({text:body, metadata:{code_blocks:{0:{edited:false}}}}).md, reply({text:body}).md);
});

// 1.3.93, from a review: a fence in a list item or a quote was not seen, its end was taken for the start of the next
// block, and everything after it was lost.
test('edited code goes into its own block wherever the fence stands, and the text after it stays', () => {
  const edit = (body, blocks) => reply({text:body, metadata:{code_blocks:blocks}}).md;
  for (const [lead, next] of [['- ', '  '], ['1. ', '   '], ['> ', '> '], ['> - ', '>   ']]) {
    const body = (a, b) => [`${lead}~~~js`, `${next}${a}`, `${next}~~~`, '', 'IMPORTANT', '', '~~~js', b, '~~~', '', 'END'].join('\n');
    assert.equal(edit(body('A', 'B'), {0:edited('NEW')}), body('NEW', 'B'), lead);
    assert.equal(edit(body('A', 'B'), {1:edited('NEW')}), body('A', 'NEW'), lead);
  }
  // A list item or a quote that ends without the fence's end: the next block is the next one, not its end.
  for (const open of ['- ```js\n  A', '> ```js\n> A']) {
    const body = b => `${open}\n\nIMPORTANT\n\n\`\`\`js\n${b}\n\`\`\`\n\nEND`;
    assert.equal(edit(body('B'), {1:edited('NEW')}), body('NEW'));assert.equal(edit(body('B'), {0:edited('NEW')}), body('B'));
  }
  // 1.3.95, from a second review: marks further in than an end may stand are a line of the code; a list item in a quote
  // ends with its lines; an example of a fence (indented code) is none. Where that leaves doubt, nothing is replaced.
  const deep = lead => [`${lead}~~~md`, `${' '.repeat(lead.length)}    ~~~`, `${' '.repeat(lead.length)}A`, `${' '.repeat(lead.length)}~~~`, '', 'IMPORTANT', '', '~~~md', 'B', '~~~'].join('\n');
  for (const lead of ['- ', '1. ', '']) assert.equal(edit(deep(lead), {1:edited('NEW')}), deep(lead).replace('\nB\n', '\nNEW\n'), lead);
  for (const body of ['> - ~~~js\n>   OLD\n>\n> KEEP\n>\n> ~~~js\n> B\n> ~~~', '    ~~~js\n    shown\n    ~~~\n\ntext\n\n~~~js\nB\n~~~', '1. a\n\n   ~~~js\n   OLD\n\nKEEP\n\n~~~js\nB\n~~~']) assert.equal(edit(body, {0:edited('NEW')}), body);
  // A fence that never ends, and an edit of another language: as written. Two names of one language are one.
  assert.equal(edit('a\n\n```js\nA\n\nrest', {0:edited('NEW')}), 'a\n\n```js\nA\n\nrest');
  const block = (lang, code) => `\`\`\`${lang}\n${code}\n\`\`\``;
  assert.equal(edit(block('python', 'A'), {0:edited('NEW', {language:'javascript'})}), block('python', 'A'));
  for (const [fence, language] of [['js', 'javascript'], ['', 'python'], ['sh', 'bash'], ['python', null], ['c++', 'cpp']]) assert.equal(edit(block(fence, 'A'), {0:edited('NEW', {language})}), block(fence, 'NEW'), fence);
});

// 1.3.100, from a review: what the reader took out of a code block was still in the exported file. The HTML's data
// kept the block as it was written (matched_text), and a card that cannot be drawn showed ChatGPT's text as written.
const block = (content, language = 'python') => ({type:'client_defined_widget', matched_text:'```' + language + '\n' + content + '\n```', data:{widget_type:'code_block', language, content}});
const letter = content => ({type:'client_defined_widget', matched_text:':::writing{variant="email"}\n' + content + '\n:::', data:{widget_type:'writing_block', variant:'email', content}});
test('a card that cannot be drawn shows the edited code and writing too, each in its own place', () => {
  const said = (refs, blocks, body = refs.map(r => r.matched_text).join('\n\n')) => reply({text:'<card/>', metadata:{model_dil_v2:{code:CARD, fallbackMarkdown:'Intro\n\n' + body + '\n\nEND'}, content_references:refs, code_blocks:blocks}}).md;
  const shown = list => 'Intro\n\n' + list.map(r => r.matched_text).join('\n\n') + '\n\nEND';
  const A = block('key = "SECRET"\nrun(key)'), B = block('print(2)'), NEW = 'run(ask())';
  assert.equal(said([A, B], {0:edited(NEW)}), shown([block(NEW), B]));
  // Two blocks alike: the one edited, not the other. What else the reply refers to does not count.
  assert.equal(said([{type:'hidden', matched_text:''}, A, B, A], {3:edited(NEW)}, shown([A, B, A]).slice(7, -5)), shown([A, B, block(NEW)]));
  assert.equal(said([A, A], {0:edited(NEW), 1:edited('two()')}), shown([block(NEW), block('two()')]));
  // Code inside a card has no matched_text; in a quote; new code with a fence of its own.
  assert.equal(said([{...A, matched_text:''}], {0:edited(NEW)}, A.matched_text), shown([block(NEW)]));
  assert.equal(said([A], {0:edited(NEW)}, A.matched_text.replace(/^/gm, '> ')), shown([{matched_text:block(NEW).matched_text.replace(/^/gm, '> ')}]));
  const fenced = said([A, B], {0:edited('```\nx\n```')});
  assert.ok(!fenced.includes('SECRET') && fenced.includes('````python\n```\nx') && fenced.includes('print(2)') && fenced.endsWith('END'), fenced);
  // Writing: two alike, the second edited.
  assert.equal(said([letter('Hi Bob'), letter('Hi Bob')], {1:edited('Hi Ann,\nsee you')}), shown([letter('Hi Bob'), letter('Hi Ann,\nsee you')]));
  assert.equal(said([letter('Hi Bob'), letter('Hi Bob')], {0:edited('Hi Ann'), 1:edited('Hi Cy')}), shown([letter('Hi Ann'), letter('Hi Cy')]));
  // The same words in the answer itself are not the writing block.
  assert.equal(said([letter('Hi Bob')], {0:edited('Hi Ann')}, 'Hi Bob\n\n' + letter('Hi Bob').matched_text), 'Intro\n\nHi Bob\n\n' + letter('Hi Ann').matched_text + '\n\nEND');
  // Not as often there as the reply says, or not there: the text stays as written. Nothing edited: the same.
  assert.equal(said([A], {0:edited(NEW)}, A.matched_text + '\n\n' + A.matched_text), shown([A, A]));
  assert.equal(said([A], {0:edited(NEW)}, 'no code'), 'Intro\n\nno code\n\nEND');
  assert.equal(said([A, B], {0:{...edited(NEW), edited:false}}), shown([A, B]));
});

test('what the reader took out of a block is nowhere in the exported HTML, Markdown or PDF', async () => {
  const {runExport, dataOf} = require('../scripts/edge-harness.cjs');
  const off = {'chatExport.uiFolder':'false', 'chatExport.htmlManifest':'false'};
  for (const broken of [false, true]) {
    const refs = [block('key = "SECRET"\nrun(key)'), letter('Call SECRET')];
    const code = broken ? 'throw Error("broken")' : 'const [on,setOn]=DIL.useState(false,{key:"on"});DIL.render(' + jsx('card', ['__dil.jsx("switch",{checked:on,onChange:setOn,label:"More"})', '__dil.jsx("__chatgptClientDefinedWidget",{invocationId:"w0"})', '__dil.jsx("__chatgptClientDefinedWidget",{invocationId:"w1"})'].join(',')) + ');';
    const raw = () => JSON.parse(JSON.stringify(chat({text:'<card/>', metadata:{model_dil_v2:{code, clientDefinedWidgets:{w0:{refIndex:0}, w1:{refIndex:1}}, fallbackMarkdown:refs.map(r => r.matched_text).join('\n\n')}, content_references:refs, code_blocks:{0:edited('run(ask())'), 1:edited('Call me')}}})));
    const page = await runExport(raw(), {html:'single', storage:off}), zip = await runExport(raw(), {storage:off}), pdf = await runExport(raw(), {mode:'pdf', storage:off});
    const body = page.html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '');
    const all = {data:JSON.stringify(dataOf(page.html)) + body, html:body, md:zip.md, pdf:JSON.stringify(pdf.pdf)};
    for (const [kind, out] of Object.entries(all)) {assert.ok(!out.includes('SECRET'), kind + ' ' + broken);assert.ok(out.includes('run(ask())') && out.includes('Call me'), kind + ' ' + broken);}
  }
});

// Every sample with a kept card state: each kept key is one of the card's states, and the card is drawn from them.
test('every sample card with a kept state is drawn from it', () => {
  const files = [];
  (function walk(d) {for (const e of fs.readdirSync(d, {withFileTypes:true})) {const p = path.join(d, e.name);if (e.isDirectory()) walk(p);else if (/\.raw\.json$/.test(e.name)) files.push(p);}})('tests/fixtures');
  let cards = 0, keys = 0;
  for (const file of files) {
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!Object.values(raw.mapping || {}).some(n => Object.keys(n.message?.metadata?.view_state?.root || {}).length)) continue;
    for (const m of text.parseTree(raw).messages.filter(m => m.dil?.savedState)) {
      const states = [], dil = {...m.dil, contentReferences:m.contentReferences};
      render.evaluate({...dil, savedState:undefined}, exec, {states});
      const own = new Set(states.map(s => s.key)), kept = Object.keys(m.dil.savedState);
      assert.deepEqual(kept.filter(k => !own.has(k)), [], `${file} ${m.id}`);
      const drawn = [];render.evaluate(dil, exec, {states:drawn});
      for (const k of kept) assert.deepEqual(drawn.find(s => s.key === k).value, m.dil.savedState[k], `${file} ${m.id} ${k}`);
      cards++;keys += kept.length;
    }
  }
  if (!cards) return;
  assert.ok(cards >= 10 && keys >= 80, `${cards} cards, ${keys} keys`);
  const sample = (file, id) => {const m = text.parseTree(JSON.parse(fs.readFileSync(file, 'utf8'))).messages.find(m => m.id.startsWith(id));return md({...m.dil, contentReferences:m.contentReferences});};
  assert.match(sample('tests/fixtures/prefabs-2026-12/PF2-CHART.raw.json', '40dfee67'), /8\.9%[\s\S]*¥234,573/);
  const form = sample('tests/fixtures/genui-2026-12/GENUI-L3.raw.json', '7183757f');
  assert.match(form, /已提交/);assert.match(form, /def greet\(name\):  # edited/);
});

// 1.3.87 drew a card as the reader left it, and what only its first view showed was then nowhere in the Markdown
// (G62-L: day 1 folded by the reader, its six exercises gone). That first view is one more "other state" now.
test('a card drawn as the reader left it keeps in its Markdown what it showed at first', () => {
  const OPEN = `const [opened,setOpened]=DIL.useState([0],{key:"opened"});DIL.render(${jsx('card', [jsx('text', '"Day 1"'), 'opened.includes(0)&&' + jsx('text', '"Bench press 3x10"')].join(','))});`;
  const own = render.stateVariants({code:OPEN}, exec);
  assert.equal(own.length, 0);
  const left = render.stateVariants({code:OPEN, savedState:{opened:[]}}, exec);
  assert.deepEqual(left.map(v => [v.first, v.md]), [[true, 'Bench press 3x10']]);
  // Left as it first showed: nothing more to say.
  assert.equal(render.stateVariants({code:OPEN, savedState:{opened:[0]}}, exec).length, 0);
});

// 1.3.93, from a review: three ways something the card said before was still missing.
test('what a folded part held is whole: its own switch, a formula like E[x], the same line under two headings', () => {
  const card = (kids, more = '') => `const [opened]=DIL.useState([0],{key:"opened"});${more}const on=opened.length>0;DIL.render(${jsx('card', kids.join(','))});`;
  const left = code => render.stateVariants({code, savedState:{opened:[]}}, exec).map(v => [v.label, v.md]);
  const note = I18n.t('dil.asFirstShown'), on = x => `on?${x}:null`, line = s => jsx('text', JSON.stringify(s)), formula = s => jsx('col', jsx('math', JSON.stringify(s)));
  // A switch inside the folded part: what it shows when it is on.
  const show = 'const [show]=DIL.useState(false,{key:"show"});';
  const inner = left(card([line('Day 1'), on(jsx('text', 'show?"Details":"Summary"'))], show));
  assert.deepEqual(inner.map(v => v[1]), ['Summary', 'Details']);assert.equal(inner[0][0], note);assert.ok(inner[1][0].startsWith(`${note} · `));
  assert.deepEqual(left(card([formula('E'), line('mid'), on(formula('E[x]'))])), [[note, '$E[x]$']]);
  assert.deepEqual(left(card([line('top'), ...['A', 'B'].flatMap(h => [on(line(`Part ${h}`)), on(line('Dose: 10 mg'))])])), [[note, 'Part A\n\nDose: 10 mg\n\nPart B\n\nDose: 10 mg']]);
  // The same with a space before it, and a formula's or code's own "**" (1.3.95).
  for (const [a, b] of [['E = 5', 'E [x] = 5'], ['a b', 'a ** b']]) assert.deepEqual(left(card([`on?${formula(b)}:${formula(a)}`])), [[note, `$${b}$`]]);
  // A control's own mark is still no difference, and neither is the same list in another order.
  const tick = 'const [done]=DIL.useState(false,{key:"done"});';
  assert.deepEqual(render.stateVariants({code:`${tick}DIL.render(__dil.jsx("checkbox",{checked:done,label:"Ready"}));`, savedState:{done:true}}, exec), []);
  const order = `const [up]=DIL.useState([1],{key:"up"});const rows=["a","b","c"];DIL.render(${jsx('card', '...(up.length?rows:[...rows].reverse()).map(r=>' + jsx('text', '"Row "+r') + ')')});`;
  assert.deepEqual(render.stateVariants({code:order, savedState:{up:[]}}, exec), []);
});

test('G62-L: the day the reader folded is still in the Markdown, under the card\'s first view', async () => {
  const file = 'tests/fixtures/genui-2026-12/G62-L.raw.json';if (!fs.existsSync(file)) return;
  const {runExport} = require('../scripts/edge-harness.cjs');
  const z = await runExport(JSON.parse(fs.readFileSync(file, 'utf8')), {locale:'zh_CN'});
  const all = [...z.files].filter(([n]) => n.endsWith('.md')).map(([, v]) => String(v)).join('\n');
  const note = all.slice(all.indexOf('卡片在其他状态下的内容（卡片图是读者离开时的样子）'));
  assert.ok(note.length < all.length, 'the note says the picture is as the reader left it');
  for (const line of ['卡片最初的样子', '跑步机热身 · 5–10 分钟', '训练后放松 · 5 分钟', '标记当天全部完成']) assert.ok(note.includes(line), line);
});
