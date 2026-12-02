const {test} = require('node:test');
const assert = require('node:assert/strict');
const {JSDOM} = require('../scripts/i18n-env.cjs');
const {runExport} = require('../scripts/edge-harness.cjs');

function conversation(text) {
  return {conversation_id:'table',title:'Table',current_node:'b',mapping:{
    a:{parent:null,children:['b'],message:{id:'a',author:{role:'user'},content:{content_type:'text',parts:['Example']}}},
    b:{parent:'a',children:[],message:{id:'b',author:{role:'assistant'},content:{content_type:'text',parts:[text]}}}
  }};
}

test('HTML tables fill the message and retain a scrolling wrapper and column alignment', async () => {
  const text='| Metric | Value |\n| :--- | ---: |\n| k-anonymity | 3 |\n| l-diversity | 5 |';
  for (const html of ['single','folder']) {
    const out=await runExport(conversation(text),{html});assert.deepEqual(out.errors,[]);
    const dom=new JSDOM(out.html), doc=dom.window.document, table=doc.querySelector('.md .table-wrap table');
    assert.ok(table);assert.equal(dom.window.getComputedStyle(table).width,'100%');
    assert.equal(dom.window.getComputedStyle(table).lineHeight,'20px');
    assert.equal(dom.window.getComputedStyle(table.parentElement).overflowX,'auto');
    assert.equal(dom.window.getComputedStyle(table.querySelector('thead th:last-child')).textAlign,'right');
    const [first,last]=table.querySelectorAll('thead th');
    assert.equal(dom.window.getComputedStyle(first).paddingLeft,'0px');
    assert.equal(dom.window.getComputedStyle(last).paddingRight,'0px');
    assert.equal(dom.window.getComputedStyle(first).borderBottomColor,'var(--border-strong)');
    assert.equal(dom.window.getComputedStyle(table.querySelector('tbody tr:first-child td')).borderBottomColor,'var(--border-subtle)');
    assert.equal(table.querySelectorAll('tbody tr').length,2);
    dom.window.close();
  }
});
