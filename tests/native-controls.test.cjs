require('../scripts/i18n-env.cjs');
const {test} = require('node:test');const assert = require('node:assert/strict');const vm = require('node:vm');
const render = require('../extension/dil-render');
// Buttons and sliders drawn the way ChatGPT draws them (measured on real cards, Nov 2026).
const exec = (code, scope) => vm.runInNewContext(code, {...scope}, {timeout:1000});
const tree = body => render.evaluate({code:`DIL.render(__dil.jsx(()=>${body}))`, constants:{}, appData:{}, requiredComponents:[], clientDefinedWidgets:{}, contentReferences:[]}, exec);
const both = body => {const t = tree(body);return [render.toHtml(t), render.toHtml(t, {live:true})];};

test('a button with no size is the large one; sm, block and a secondary outline keep their look', () => {
  for (const html of both(`__dil.jsx("row",null,__dil.jsx("button",{"onClick":()=>{}},"暂停"),__dil.jsx("button",{"size":"sm","variant":"outline","color":"secondary","block":true},"🌕 月球"),__dil.jsx("button",{"size":"sm","variant":"solid","color":"primary"},"地球"))`)) {
    assert.match(html, /class="btn btn-lg btn-primary"/);
    assert.match(html, /class="btn btn-sm btn-outline btn-tone-secondary btn-block"/);
    assert.match(html, /class="btn btn-sm btn-primary"/);
  }
  const css = render.CARD_CSS;
  assert.match(css, /\.btn-sm\{padding:3px 13px\}/, '28px tall, 14px text');
  assert.match(css, /\.btn-lg\{padding:7px 16px\}/, '36px tall');
  assert.match(css, /\.btn-block\{display:flex;width:100%\}/);
  assert.match(css, /\.btn-outline\.btn-tone-secondary,\.btn-ghost\.btn-tone-secondary\{color:#5d5d5d\}/);
});
// A to-do card as ChatGPT compiles it (Nov 2026): the add button is a submit button inside a form.
const TODO = `const [todos,setTodos]=DIL.useState(["a"],{key:"todos"});const [newTodo,setNewTodo]=DIL.useState("",{key:"newTodo"});
DIL.render(__dil.jsx("card",null,__dil.jsx("list",null,todos.map(t=>__dil.jsx("list-item",{"key":t},t))),
  __dil.jsx("form",{"direction":"row","align":"center","onSubmit":()=>{if(newTodo.trim()){setTodos(old=>[...old,newTodo.trim()]);setNewTodo("")}}},
    __dil.jsx("input",{"value":newTodo,"onChange":setNewTodo,"placeholder":"添加新的待办事项"}),
    __dil.jsx("button",{"submit":true,"disabled":!newTodo.trim()},"添加"))))`;
test('HTML export: a form runs its onSubmit from its submit button or Enter, and a disabled button does nothing', async () => {
  const {JSDOM} = require('../scripts/i18n-env.cjs');
  const dom = new JSDOM('<!doctype html><body><div id="root"></div>', {runScripts:'outside-only'}), w = dom.window;
  w.eval(render.source());
  w.ChatExportDilRender.mountLive({frame:0, card:0, dil:{code:TODO}, blocks:{}}, w.document, {postMessage:() => {}});
  const root = w.document.getElementById('root'), tick = () => new Promise(r => setTimeout(r, 0));
  const items = () => [...root.querySelectorAll('li, .list-item')].map(e => e.textContent.trim());
  const input = () => root.querySelector('input.input'), button = () => root.querySelector('button[data-submit]');
  assert.ok(root.querySelector('[data-form]').classList.contains('form-row'), 'input and button on one line');
  assert.equal(button().disabled, true, 'empty: the button is disabled');
  button().click();await tick();assert.deepEqual(items(), ['a']);
  input().value = '买牛奶';input().dispatchEvent(new w.Event('input', {bubbles:true}));await tick();
  assert.equal(button().disabled, false);
  button().click();await tick();
  assert.deepEqual(items(), ['a', '买牛奶']);
  assert.equal(input().value, '', 'the input is cleared');assert.equal(button().disabled, true);
  input().value = '写报告';input().dispatchEvent(new w.Event('input', {bubbles:true}));await tick();
  input().dispatchEvent(new w.KeyboardEvent('keydown', {key:'Enter', bubbles:true}));await tick();
  assert.deepEqual(items(), ['a', '买牛奶', '写报告']);
  w.close();
});
// typed into with the input focused, as a reader does.
test('HTML export: Enter in a focused input adds the item and empties the input; the next item typed is only itself', async () => {
  const {JSDOM} = require('../scripts/i18n-env.cjs');
  const dom = new JSDOM('<!doctype html><body><div id="root"></div>', {runScripts:'outside-only'}), w = dom.window;
  w.eval(render.source());
  w.ChatExportDilRender.mountLive({frame:0, card:0, dil:{code:TODO}, blocks:{}}, w.document, {postMessage:() => {}});
  const root = w.document.getElementById('root'), tick = () => new Promise(r => setTimeout(r, 0));
  const items = () => [...root.querySelectorAll('li, .list-item')].map(e => e.textContent.trim());
  const input = () => root.querySelector('input.input');
  const type = async text => {const el = input();el.focus();for (const c of text) {el.value += c;el.dispatchEvent(new w.Event('input', {bubbles:true}));await tick();}
    el.dispatchEvent(new w.KeyboardEvent('keydown', {key:'Enter', bubbles:true}));await tick();};
  await type('milk');
  assert.deepEqual(items(), ['a', 'milk']);
  assert.equal(input().value, '', 'the input is emptied');assert.equal(w.document.activeElement, input(), 'and still focused');
  await type('eggs');
  assert.deepEqual(items(), ['a', 'milk', 'eggs']);assert.equal(input().value, '');
  w.close();
});
// a card that shows what is typed formatted (two decimals) leaves the
// input alone while the reader types in it; only a value the card sets for another reason is shown.
test('HTML export: typing 12 into an amount shown with two decimals gives 12, not 1.002', async () => {
  const {JSDOM} = require('../scripts/i18n-env.cjs');
  const dom = new JSDOM('<!doctype html><body><div id="root"></div>', {runScripts:'outside-only'}), w = dom.window;
  w.eval(render.source());
  const code = `const [amt,setAmt]=DIL.useState(0,{key:"amt"});
DIL.render(__dil.jsx("card",null,__dil.jsx("input",{"value":amt.toFixed(2),"onChange":v=>setAmt(Number(v)||0)}),__dil.jsx("text",null,"金额="+amt)))`;
  w.ChatExportDilRender.mountLive({frame:0, card:0, dil:{code}, blocks:{}}, w.document, {postMessage:() => {}});
  const root = w.document.getElementById('root'), tick = () => new Promise(r => setTimeout(r, 0));
  const input = () => root.querySelector('input.input');
  assert.equal(input().value, '0.00');
  input().focus();input().value = '1';input().dispatchEvent(new w.Event('input', {bubbles:true}));await tick();
  assert.equal(input().value, '1', 'what was typed stays as typed');
  input().value += '2';input().dispatchEvent(new w.Event('input', {bubbles:true}));await tick();
  assert.match(root.textContent, /金额=12(?!\.)/, root.textContent);
  w.close();
});
// typing that leaves the value as it was (1. is still 1) draws nothing; a
// change the card makes after that (reset by Enter, set by a button) is shown in the focused input.
const AMOUNT = `const [amt,setAmt]=DIL.useState(1,{key:"amt"});
DIL.render(__dil.jsx("card",null,__dil.jsx("form",{"onSubmit":()=>setAmt(0)},__dil.jsx("input",{"value":String(amt),"onChange":v=>setAmt(Number(v)||0)}),__dil.jsx("button",{"submit":true},"重置")),
  __dil.jsx("button",{"onClick":()=>setAmt(7)},"设为 7"),__dil.jsx("text",null,"金额="+amt)))`;
const amountCard = () => {
  const {JSDOM} = require('../scripts/i18n-env.cjs');
  const dom = new JSDOM('<!doctype html><body><div id="root"></div>', {runScripts:'outside-only'}), w = dom.window;
  w.eval(render.source());
  w.ChatExportDilRender.mountLive({frame:0, card:0, dil:{code:AMOUNT}, blocks:{}}, w.document, {postMessage:() => {}});
  const root = w.document.getElementById('root'), input = () => root.querySelector('input.input');
  const typeDot = async () => {input().focus();input().value = '1.';input().dispatchEvent(new w.Event('input', {bubbles:true}));await new Promise(r => setTimeout(r, 0));};
  return {w, root, input, typeDot};
};
const tick0 = () => new Promise(r => setTimeout(r, 0));
test('HTML export: 1. typed (still 1), then Enter resets the amount to 0: the focused input shows 0', async () => {
  const {w, root, input, typeDot} = amountCard();
  await typeDot();assert.equal(input().value, '1.');
  input().dispatchEvent(new w.KeyboardEvent('keydown', {key:'Enter', bubbles:true}));await tick0();
  assert.match(root.textContent, /金额=0/);assert.equal(input().value, '0');
  w.close();
});
test('HTML export: 1. typed (still 1), then a button sets the amount to 7: the focused input shows 7', async () => {
  const {w, root, input, typeDot} = amountCard();
  await typeDot();
  [...root.querySelectorAll('button')].find(b => /设为 7/.test(b.textContent)).click();await tick0();
  assert.match(root.textContent, /金额=7/);assert.equal(w.document.activeElement, input());assert.equal(input().value, '7');
  w.close();
});
test('a slider is a pale 24px track with a white 20px thumb kept inside its ends, in pictures and live', () => {
  const [still, live] = both(`__dil.jsx("slider",{"min":0,"max":4,"value":1})`);
  assert.match(still, /<div class="slider"><div class="slider-thumb" style="left:calc\(2px \+ \(100% - 24px\) \* 0\.2500\)"><\/div><\/div>/);
  assert.doesNotMatch(still, /slider-fill/);
  assert.match(live, /<input type="range" class="slider-input"/);
  assert.match(render.CARD_CSS, /\.slider\{position:relative;height:24px;width:100%;border-radius:9999px;background:rgba\(0,0,0,\.04\)\}/);
  assert.match(render.LIVE_CSS, /\.slider-input\{-webkit-appearance:none;appearance:none;[^}]*height:24px;[^}]*padding:2px;[^}]*background:rgba\(0,0,0,\.04\)/);
  assert.match(render.LIVE_CSS, /::-webkit-slider-thumb\{[^}]*width:20px;height:20px;[^}]*background:#fff/);
});
// A quiz the server filled in (LearningQuiz, Dec 2026): single choice, several choices, true or false.
test('HTML export: quiz options can be chosen: one per question, several where the question says so; true/false shows its words', async () => {
  const {JSDOM} = require('../scripts/i18n-env.cjs');
  const dom = new JSDOM('<!doctype html><body><div id="root"></div>', {runScripts:'outside-only'}), w = dom.window;
  w.eval(render.source());
  const questions = [{prompt:'单选', question_type:'single_select', options:[{value:'A', label:'安史之乱', feedback:'755 年。'}, {value:'B', label:'玄武门之变'}], correct_values:['A']},
    {prompt:'多选', question_type:'multi_select', options:[{value:'A', label:'帕特农神庙'}, {value:'B', label:'加尔桥'}, {value:'D', label:'罗马斗兽场'}], correct_values:['D', 'B']},
    {prompt:'判断', question_type:'true_false', options:[{value:'true', label:'正确', feedback:'更早。'}, {value:'false', label:'错误'}], correct_values:['true']}];
  const dil = {code:'DIL.render(__dil.jsx("card",null,__dil.jsx(LearningQuiz,{"title":"挑战","__resolutionId":"q"})))', requiredComponents:['LearningQuiz'], appData:{opGenui:{componentResults:{q:{componentName:'LearningQuiz', status:'resolved', state:{questions}}}}}};
  w.ChatExportDilRender.mountLive({frame:0, card:0, dil, blocks:{}}, w.document, {postMessage:() => {}});
  const root = w.document.getElementById('root'), tick = () => new Promise(r => setTimeout(r, 0));
  const groups = () => [...root.querySelectorAll('[role=radiogroup]')], on = list => list.map(e => e.getAttribute('aria-checked')).join();
  const radios = g => [...groups()[g].querySelectorAll('[role=radio]')], boxes = () => [...root.querySelectorAll('[role=checkbox]')];
  assert.equal(groups().length, 2);assert.equal(boxes().length, 3, 'several answers: boxes, not circles');
  assert.equal(on(radios(0)), 'false,false');
  radios(0)[1].click();await tick();assert.equal(on(radios(0)), 'false,true');
  radios(0)[0].click();await tick();assert.equal(on(radios(0)), 'true,false', 'one at a time');
  boxes()[1].click();await tick();boxes()[2].click();await tick();assert.equal(on(boxes()), 'false,true,true');
  boxes()[1].click();await tick();assert.equal(on(boxes()), 'false,false,true');
  radios(1)[1].click();await tick();assert.equal(on(radios(1)), 'false,true');assert.equal(on(radios(0)), 'true,false', 'questions do not share a choice');
  assert.doesNotMatch(root.textContent, /true\.|false\./);assert.match(root.textContent, /答案：正确。更早。/);assert.match(root.textContent, /答案：A。755 年。/);
  w.close();
});
