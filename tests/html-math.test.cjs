const {test} = require('node:test');
const assert = require('node:assert/strict');
const {JSDOM} = require('../scripts/i18n-env.cjs');
const {runExport} = require('../scripts/edge-harness.cjs');

function conversation(text) {
  return {conversation_id:'math',title:'Math',current_node:'b',mapping:{
    a:{parent:null,children:['b'],message:{id:'a',author:{role:'user'},content:{content_type:'text',parts:['Explain']}}},
    b:{parent:'a',children:[],message:{id:'b',author:{role:'assistant'},content:{content_type:'text',parts:[text]}}}
  }};
}

test('HTML uses native MathML for inline and display math without KaTeX', async () => {
  const source = String.raw`Inline $x^2$ and $\href{javascript:alert(1)}{x}$.

$$\frac{a}{b}$$

Broken $a}b$.`;
  for (const form of ['single','folder']) {
    const result = await runExport(conversation(source), {html:form});
    assert.deepEqual(result.errors, []);
    const doc = new JSDOM(result.html).window.document;
    assert.equal(doc.querySelectorAll('.md .katex').length, 0);
    assert.ok(doc.querySelector('.math-block math[display="block"]'));
    assert.equal(doc.querySelector('.md math annotation').textContent, 'x^2');
    assert.ok(doc.querySelector('code.tex'));
    assert.equal(doc.querySelector('.md a[href^="javascript:"]'), null);
    assert.equal(doc.getElementById('katex-style'), null);
    const style = doc.querySelector('head style').textContent;
    assert.doesNotMatch(style, /url\(fonts\//);
    assert.match(style, /@media screen and \(max-width:600px\)\{\.page\{padding-left:4px;padding-right:4px\}\}/);
  }
});

test('card text widths and native MathML survive live hydration', async () => {
  const raw = conversation('example');
  raw.mapping.b.message.metadata = {model_dil_v2:{constants:{},code:String.raw`DIL.render(__dil.jsx("card",{gap:2},__dil.jsx("row",null,__dil.jsx("text",{width:"45px"},"ε = 1"),__dil.jsx("box",{flex:1}),__dil.jsx("text",{width:"85px",textAlign:"end"},"2.72×")),__dil.jsx("math",{value:"\\Delta f=\\frac{1}{n}"})))`}};
  const result = await runExport(raw,{html:'single'}), doc = new JSDOM(result.html).window.document;
  const card = doc.querySelector('.card-static .card');
  assert.equal(card.querySelectorAll('p')[0].style.width, '45px');
  assert.equal(card.querySelectorAll('p')[1].style.width, '85px');
  assert.ok(card.querySelector('math annotation'));
  const data=JSON.parse(doc.getElementById('export-data').textContent), host=doc.querySelector('.card-host'), m=data.messages[host.dataset.msg];
  const dom=new JSDOM('<!doctype html><div id="root"></div>',{runScripts:'outside-only'});
  dom.window.eval(JSON.parse(doc.getElementById('dil-runtime').textContent));
  dom.window.ChatExportDilRender.mountLive({frame:0,card:0,...m},dom.window.document,{postMessage(){}});
  assert.ok(dom.window.document.querySelector('#root math annotation'));
  assert.equal(dom.window.document.querySelector('#root p').style.width,'45px');
  assert.doesNotMatch(dom.window.document.head.textContent,/data:font\/woff2;base64,/);
  dom.window.close();
});

test('surface panels and connected steps are preserved in static and live cards', async () => {
  const raw=conversation('example');
  raw.mapping.b.message.metadata={model_dil_v2:{constants:{},code:String.raw`DIL.render(__dil.jsx("card",null,__dil.jsx("box",{background:"surface",border:{size:1,color:"#64748b55"},padding:3},__dil.jsx("math",{block:true,value:"x=1"}),__dil.jsx("caption",null,"Explanation")),__dil.jsx("list",{connector:"solid",marker:"number",gap:2},__dil.jsx("list-item",null,__dil.jsx("text",null,"First"),__dil.jsx("math",{block:true,value:"x=1"})),__dil.jsx("list-item",null,__dil.jsx("text",null,"Second")))))`}};
  const result=await runExport(raw,{html:'single'}),doc=new JSDOM(result.html).window.document,host=doc.querySelector('.card-host');
  const check=root=>{const panel=root.querySelector('.box'),list=root.querySelector('.lst-connector');assert.match(panel.getAttribute('style'),/background:var\(--dil-bg-surface,#f3f3f3\)/);assert.match(panel.getAttribute('style'),/border:1px solid #64748b55/);assert.equal(list.children.length,2);assert.equal(list.style.gap,'8px');};
  check(host.querySelector('.card-static'));
  const data=JSON.parse(doc.getElementById('export-data').textContent),dom=new JSDOM('<!doctype html><div id="root"></div>',{runScripts:'outside-only'});
  dom.window.eval(JSON.parse(doc.getElementById('dil-runtime').textContent));
  dom.window.ChatExportDilRender.mountLive({frame:0,card:0,theme:true,...data.messages[host.dataset.msg]},dom.window.document,{postMessage(){}});
  check(dom.window.document.getElementById('root'));dom.window.close();
});

test('boxed formulas and mod operators keep proper text, spacing, and block rhythm', async () => {
  const render = require('../extension/dil-render');
  const text = String.raw`Therefore,

$$\boxed{E(M_1)E(M_2) \bmod N = E(M_1M_2)}$$

However, textbook RSA is deterministic.`;
  const result = await runExport(conversation(text), {html:'single'});
  assert.deepEqual(result.errors, []);
  const dom = new JSDOM(result.html), doc = dom.window.document;
  const block = doc.querySelector('.md .math-block'), mrow = block.querySelector('mrow[style]'), mod = block.querySelector('mo[lspace]');
  assert.equal(block.querySelector('semantics > mrow').textContent, 'E(M1)E(M2)modN=E(M1M2)');
  assert.doesNotMatch(block.querySelector('semantics > mrow').textContent, /bmod/);
  assert.equal(mod.textContent, 'mod');
  assert.equal(mod.getAttribute('lspace'), '0.2222em');
  assert.equal(mod.getAttribute('rspace'), '0.2222em');
  assert.equal(mrow.getAttribute('style'), 'border:1px solid;padding:0.3em 0.4em');
  const cs = dom.window.getComputedStyle(block);
  assert.equal(cs.paddingTop, '16px');
  assert.equal(cs.paddingBottom, '16px');
  assert.match(doc.querySelector('head style').textContent, /math\{font-size:1\.21em\}/);
  dom.window.close();
  assert.match(render.mathml(String.raw`a \mod N`, true), /<mo lspace="1em" rspace="0.3333em">mod<\/mo>/);
  assert.match(render.mathml(String.raw`a \pmod N`, true), /<mspace width="1em"><\/mspace><mo>\(<\/mo><mi mathvariant="normal">mod<\/mi><mspace width="0.3333em"><\/mspace>/);
  assert.match(render.mathml(String.raw`a \pod N`), /<mspace width="0.4444em"><\/mspace><mo>\(<\/mo><mi>N<\/mi><mo>\)<\/mo>/);
  assert.equal(render.texHtml(String.raw`a\bmod N`), 'a mod  N');
});
