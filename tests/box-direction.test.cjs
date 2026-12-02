// A box with direction="row" lays its children side by side, as ChatGPT draws it. A stacked
// bar ("26/50": a 52 % and a 48 % segment in one 28px track) must not become two bars, one under
// the other, each sized against the whole card.
const {test} = require('./private-fixtures.cjs'), assert = require('node:assert/strict'), vm = require('node:vm');
const render = require('../extension/dil-render');
const exec = (code, scope) => vm.runInNewContext(code, {...scope}, {timeout:1000});
const J = JSON.stringify;
const segment = (pct, color) => `__dil.jsx("box",{"width":${J(pct + '%')},"background":${J(color)},"align":"center","justify":"center"},__dil.jsx("text",{"size":"sm","weight":"medium","color":"#ffffff"},${J(pct + ' %')}))`;
const barCard = direction => ({
  code:`DIL.render(__dil.jsx(()=>__dil.jsx("box",{"gap":1},`
    + `__dil.jsx("row",null,__dil.jsx("text",null,__dil.jsx("bold",null,"Beispielhafter Testdurchlauf")),__dil.jsx("spacer",null),__dil.jsx("title",null,"26/50")),`
    + `__dil.jsx("box",{${direction ? `"direction":${J(direction)},` : ''}"height":"28px","radius":"md","clip":true},${segment(52, '#16a34a')},${segment(48, '#dc2626')}),`
    + `__dil.jsx("row",null,__dil.jsx("caption",null,"26 erfolgreiche Tests"),__dil.jsx("spacer",null),__dil.jsx("caption",null,"24 nicht erfolgreiche Tests")))))`,
  constants:{}, fallbackMarkdown:'x',
});
const bar = html => html.match(/<div class="box[^"]*"[^>]*height:28px[^>]*>/)?.[0];

test('a box with direction="row" draws its children side by side', () => {
  for (const direction of ['row', 'horizontal']) {
    const html = render.toHtml(render.evaluate(barCard(direction), exec));
    assert.match(bar(html), /class="box dir-row"/, direction);
    // The segments keep their share of the track.
    assert.match(html, /width:52%;background:#16a34a/);assert.match(html, /width:48%;background:#dc2626/);
  }
});
test('a box without direction (or direction="col") still stacks its children', () => {
  for (const direction of [null, 'col', 'column', 'vertical']) {
    const html = render.toHtml(render.evaluate(barCard(direction), exec));
    assert.match(bar(html), /class="box"/, String(direction));
  }
});
test('a row with direction="col" stacks its children', () => {
  const html = render.toHtml({type:'row', props:{direction:'col'}, children:[{type:'text', props:{}, children:['a']}, {type:'text', props:{}, children:['b']}]});
  assert.match(html, /^<div class="row dir-col"/);
  assert.match(render.CARD_CSS, /\.row\.dir-col\{[^}]*flex-direction:column/);
});
test('the card text of a row bar is unchanged', () => {
  assert.match(render.toMarkdown(render.evaluate(barCard('row'), exec)), /52 %[\s\S]*48 %/);
});
