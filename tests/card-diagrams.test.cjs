// Diagrams in a card saved as a picture (issue #18). A drawing without words says nothing in the text
// folded under the picture, and Mermaid code is put below the picture, unfolded, where Obsidian and
// GitHub draw it. Ported to 1.5 (1.5.13): Obsidian is the 保存到 Obsidian export, which has no HTML cards here.
const test = require('./private-fixtures.cjs'), assert = require('node:assert/strict');
require('../scripts/i18n-env.cjs');
const render = require('../extension/dil-render');
const {runExport} = require('../scripts/edge-harness.cjs');

const J = JSON.stringify;
const el = (type, props, ...children) => `__dil.jsx(${J(type)},${props ? J(props) : 'null'}${children.map(c => ',' + c).join('')})`;
const words = s => el('text', null, J(s)), button = el('button', {label:'购买'}, J('购买'));
const icon = el('svg', {viewBox:'0 0 9 9'}, el('rect', {width:9, height:9}));
const drawing = el('svg', {viewBox:'0 0 9 9'}, el('text', null, J('方案B')));
const FLOW = 'flowchart LR\n  A["电话\n``` x"] --> B', flow = (language = 'mermaid', value = 'flowchart LR\n  A --> B') => el('code-block', {language, value});
const rawOf = body => ({m:{parent:null, children:[], message:{id:'m', author:{role:'assistant'}, content:{content_type:'text', parts:['x']}, metadata:{model_dil_v2:
  {code:`DIL.render(__dil.jsx(()=>${body}))`, constants:{}, requiredComponents:[], appData:{}, fallbackMarkdown:'x'}}}}});
const raw = (...parts) => ({conversation_id:'6ad0d397-0000-83e9-a872-c74862120096', title:'cards', current_node:'m', mapping:rawOf(el('box', {gap:3}, ...parts))});
const exportCard = async (parts, options = {}) => {const r = await runExport(raw(...parts), options);assert.deepEqual([r.errors, r.warnings], [[], []]);return r.md.replace(/^---\n[\s\S]*?\n---\n/, '');};
const obsidian = {mode:'obsidian'};
const folded = md => md.split('\n').filter(l => /^>/.test(l)).join('\n');
// The card's words under its picture (1.5.14): a note box in GitHub 风格 (the default), folded in Obsidian.
const cardWords = {generic:'> \\[!NOTE\\]\\n> \\*\\*卡片文字\\*\\*\\n>\\n', obsidian:'> \\[!note\\]- 卡片文字\\n'};

test('a drawing without words leaves nothing in the text folded under the card\'s picture', async () => {
  const md = await exportCard([words('甲'), icon, el('row', null, icon, words('乙'))]);
  assert.match(md, new RegExp(`!\\[交互卡片\\]\\(assets/card-m-1\\.png\\)\\n\\n${cardWords.generic}> 甲\\n>\\n> 乙\\n`));assert.doesNotMatch(md, /〔图示〕/);
});

test('a card with nothing but such drawings has its picture and no folded text', async () => {
  const md = await exportCard([icon, icon]);
  assert.match(md, /card-m-1\.png/);assert.doesNotMatch(md, /卡片文字|〔图示〕/);
});

test('a drawing\'s words stay, and so does the same wording as text or code', async () => {
  const md = await exportCard([words('〔图示〕 是什么'), drawing, icon, flow('js', '〔图示〕\n\nx'), button]);
  assert.match(folded(md), /〔图示〕 是什么[\s\S]*〔图示：方案B〕/);assert.match(folded(md), /> ```js\n> 〔图示〕\n>\n> x\n> ```/);
  assert.equal(md.match(/〔图示〕/g).length, 2);
});

test('a card without a picture still says where a drawing is, and keeps its Mermaid in place', async () => {
  const r = await runExport(raw(words('甲'), icon, flow(), words('乙')), {fault:'png'});
  assert.match(r.md, /甲\n\n〔图示〕\n\n```mermaid\nflowchart LR\n  A --> B\n```\n\n乙/);assert.equal(r.md.match(/```mermaid/g).length, 1);
});

for (const [name, options, style] of [['generic Markdown', {}, 'generic'], ['Obsidian', obsidian, 'obsidian']]) test(`Mermaid in a card stands below the picture, not in the folded text: ${name}`, async () => {
  const md = await exportCard([words('甲'), flow(), el('row', null, flow('Mermaid', FLOW)), words('乙')], options);
  assert.match(md, new RegExp(`card-m-1\\.png(?:\\|\\d+)?\\)\\n\\n\`\`\`mermaid\\nflowchart LR\\n  A --> B\\n\`\`\`\\n\\n\`\`\`\`mermaid\\nflowchart LR\\n  A\\["电话\\n\`\`\` x"\\] --> B\\n\`\`\`\`\\n\\n${cardWords[style]}> 甲\\n>\\n> 乙\\n`));
  assert.doesNotMatch(folded(md), /mermaid|flowchart/);
});

test('a card of only Mermaid has the diagram and no folded text; an empty block is left out', async () => {
  const md = await exportCard([flow(), flow('mermaid', ' \n')]);
  assert.equal(md.match(/```mermaid/g).length, 1);assert.doesNotMatch(md, /卡片文字/);
});

test('other code stays in the folded text', async () => {
  const md = await exportCard([flow('js', 'let mermaid = 1'), button]);
  assert.match(folded(md), /> ```js\n> let mermaid = 1\n> ```/);assert.doesNotMatch(md, /^```/m);
});


test('two cards: each diagram is under its own card', async () => {
  const r = await runExport({...raw(), mapping:rawOf(`__dil.jsx(__dil.Fragment,null,${el('card', null, words('甲'), flow('mermaid', 'graph A'))},${words('中间')},${el('card', null, words('乙'), flow('mermaid', 'graph B'))})`)});
  assert.match(r.md, /card-m-1\.png\)\n\n```mermaid\ngraph A\n```[\s\S]*甲[\s\S]*中间[\s\S]*card-m-2\.png\)\n\n```mermaid\ngraph B\n```[\s\S]*乙/);
});

// The PDF and the HTML page show Mermaid as code: the picture has it already.
test('the PDF keeps Mermaid in the folded text', async () => {
  const r = await runExport(raw(words('甲'), flow(), button), {mode:'pdf'});
  assert.equal((J(r.pdf).match(/flowchart LR/g) || []).length, 1);assert.match(J(r.pdf), /卡片文字[^]*flowchart LR/);
});

// 卡片文字 is for Markdown and Obsidian only (its tip says so): the PDF keeps the card's words and links.
test('卡片文字 off: the Markdown has the picture alone, the PDF still has the words', async () => {
  const off = {'chatExport.cardText':'false'};
  assert.doesNotMatch((await runExport(raw(words('甲'), flow(), button), {storage:off})).md, /卡片文字/);
  assert.match(J((await runExport(raw(words('甲'), flow(), button), {mode:'pdf', storage:off})).pdf), /卡片文字[^]*甲/);
});

test('the text of a tree is as before when no picture stands for it', () => {
  const svg = {type:'svg', props:{}, children:[]}, code = {type:'code-block', props:{language:'mermaid', value:'graph A'}, children:[]}, tree = {type:'box', props:{}, children:[svg, code]};
  assert.equal(render.toMarkdown(tree), '〔图示〕\n\n```mermaid\ngraph A\n```');
  const mermaid = [];assert.equal(render.toMarkdown(tree, {pictured:true, mermaid}), '');assert.deepEqual(mermaid, ['```mermaid\ngraph A\n```']);
});
