'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Editor = require('../extension/editor-workbench.js');

const card = label => ({kind:'card',md:label,tree:{type:'text',text:label},png:null});
const text = md => ({kind:'text',md});
const fence = String.fromCharCode(96).repeat(3);

test('Markdown blocks keep fenced code and blank lines inside it intact', () => {
  const input = 'Intro\n\n' + fence + 'js\nconst a = 1;\n\nconst b = 2;\n' + fence + '\n\nAfter';
  const blocks = Editor.splitMarkdown(input);
  assert.equal(blocks.length,3);
  assert.equal(blocks[1],fence + 'js\nconst a = 1;\n\nconst b = 2;\n' + fence);
});

test('Markdown parser classifies text, tables, lists, images, quotes and code', () => {
  const item = {id:'m1',md:'A paragraph\n\n| Name | Value |\n| --- | --- |\n| A | 1 |\n\n- one\n- two\n\n![A](assets/a.png)\n\n> quoted\n\n' + fence + 'js\nconst a = 1;\n' + fence};
  const kinds = Editor.parseItem(item).map(block=>block.kind);
  assert.deepEqual(kinds,['text','table','list','image','quote','code']);
});

test('special card and AppBlock tokens remain separate editable blocks', () => {
  const item = {
    id:'m2',
    md:'Before\n\n\u0000CARD:1\u0000\n\n\u0000APPBLOCK:widget-7\u0000\n\nAfter',
    segments:[text('Before'),card('live card')]
  };
  const blocks = Editor.parseItem(item);
  assert.deepEqual(blocks.map(block=>block.kind),['text','card','appblock','text']);
  assert.equal(blocks[1].segmentIndex,1);
  assert.equal(blocks[2].token,'\u0000APPBLOCK:widget-7\u0000');
});

test('HTML composition preserves message order, editable block order and live cards', () => {
  const item = {
    id:'m3',role:'assistant',md:'Opening\n\n\u0000CARD:1\u0000\n\nClosing',
    segments:[text('Opening'),card('first card'),card('second card')]
  };
  const draft = Editor.createDraft({url:'https://chatgpt.com/c/1',title:'Test',items:[item]});
  const blocks = draft.blocksByMessage.m3;
  blocks.reverse();
  const htmlItems = Editor.composeHtmlItems(draft);
  assert.equal(htmlItems.length,1);
  assert.deepEqual(htmlItems[0].segments,[item.segments[1]]);
  assert.equal(htmlItems[0].md,'Closing\n\n\u0000CARD:0\u0000\n\nOpening');
  assert.equal(item.md,'Opening\n\n\u0000CARD:1\u0000\n\nClosing');
});

test('removed messages and cards are omitted without mutating the source items', () => {
  const first = {id:'m1',role:'user',md:'Question',segments:[]};
  const second = {id:'m2',role:'assistant',md:'A\n\n\u0000CARD:0\u0000',segments:[card('card')]};
  const draft = Editor.createDraft({items:[first,second]});
  draft.order = ['m2'];
  draft.blocksByMessage.m2 = draft.blocksByMessage.m2.filter(block=>block.kind!=='card');
  const result = Editor.composeHtmlItems(draft);
  assert.deepEqual(result.map(item=>item.id),['m2']);
  assert.equal(result[0].md,'A');
  assert.equal(result[0].segments.length,0);
  assert.equal(second.md,'A\n\n\u0000CARD:0\u0000');
});

test('original blocks remain independent for undo and restore', () => {
  const draft = Editor.createDraft({items:[{id:'m1',role:'user',md:'Original'}]});
  const original = Editor.cloneBlocks(draft.originalBlocks);
  draft.blocksByMessage.m1[0].raw = 'Changed';
  draft.blocksByMessage.m1.push({id:'new',kind:'text',raw:'Added'});
  assert.equal(original.m1.length,1);
  assert.equal(original.m1[0].raw,'Original');
});

test('live preview ignores an older render that finishes after a newer edit', async () => {
  const {JSDOM} = require('../scripts/i18n-env.cjs');
  const dom = new JSDOM('<!doctype html><html><body></body></html>', {url:'https://chatgpt.com/c/editor-test'});
  const oldDocument = globalThis.document, oldMatchMedia = globalThis.matchMedia;
  globalThis.document = dom.window.document;
  globalThis.matchMedia = () => ({matches:false});
  const pending = [];
  let instance;
  try {
    const draft = Editor.createDraft({url:'https://chatgpt.com/c/editor-test',items:[{id:'m1',role:'assistant',md:'Original'}]});
    instance = Editor.mount(draft,{renderPreview:()=>new Promise(resolve=>pending.push(resolve))});
    const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));
    await wait(390);
    assert.equal(pending.length,1,'initial preview started');
    const host = dom.window.document.querySelector('[data-archive-owned="editor-workbench"]');
    const textarea = host.shadowRoot.querySelector('textarea');
    textarea.value = 'Newer edit';
    textarea.dispatchEvent(new dom.window.Event('input',{bubbles:true}));
    await wait(900);
    assert.equal(pending.length,2,'preview for the new edit started');
    pending[1]('<!doctype html><title>newer</title>');
    await wait(0);
    assert.match(host.shadowRoot.getElementById('frame').srcdoc,/newer/);
    pending[0]('<!doctype html><title>older</title>');
    await wait(0);
    assert.match(host.shadowRoot.getElementById('frame').srcdoc,/newer/,'late older render cannot overwrite the latest preview');
  } finally {
    instance?.close();
    globalThis.document = oldDocument;
    globalThis.matchMedia = oldMatchMedia;
    dom.window.close();
  }
});

test('message selection, preview scrolling and the message rail stay synchronized by message id', async () => {
  const {JSDOM} = require('../scripts/i18n-env.cjs');
  const dom = new JSDOM('<!doctype html><html><body></body></html>', {url:'https://chatgpt.com/c/editor-sync'});
  const oldDocument = globalThis.document, oldMatchMedia = globalThis.matchMedia;
  globalThis.document = dom.window.document;globalThis.matchMedia = () => ({matches:false});
  let instance;
  try {
    const draft = Editor.createDraft({url:'https://chatgpt.com/c/editor-sync',items:[
      {id:'m1',role:'user',md:'Question one'},
      {id:'m2',role:'assistant',md:'Answer two'}
    ]});
    instance = Editor.mount(draft,{renderPreview:async()=> '<!doctype html><html></html>'});
    const host = dom.window.document.querySelector('[data-archive-owned="editor-workbench"]'),shadow=host.shadowRoot;
    const frame=shadow.getElementById('frame'),sent=[],previewWindow={postMessage:message=>sent.push(message)};
    Object.defineProperty(frame,'contentWindow',{configurable:true,value:previewWindow});
    const previewReady = () => dom.window.dispatchEvent(new dom.window.MessageEvent('message',{
      data:{type:'chat-export:preview-ready'},source:previewWindow
    }));
    previewReady();
    shadow.querySelector('[data-action="message-select"][data-message-id="m2"]').click();
    assert.ok(shadow.querySelector('.message[data-message-id="m2"]').classList.contains('active'));
    assert.equal(sent.at(-1)?.id,'m2','selecting a message focuses the matching preview message');
    dom.window.dispatchEvent(new dom.window.MessageEvent('message',{data:{type:'chat-export:preview-focus',id:'m1'},source:frame.contentWindow}));
    assert.ok(shadow.querySelector('.message[data-message-id="m1"]').classList.contains('active'));
    assert.equal(shadow.querySelector('.message[data-message-id="m2"]').classList.contains('active'),false);
    assert.equal(shadow.querySelector('#blocks textarea')?.value,'Question one','preview scrolling changes the editor content');
    dom.window.dispatchEvent(new dom.window.MessageEvent('message',{data:{type:'chat-export:preview-focus',id:'m1',offset:325},source:frame.contentWindow}));
    await new Promise(resolve=>setTimeout(resolve,400));
    frame.dispatchEvent(new dom.window.Event('load'));
    previewReady();
    assert.equal(sent.at(-1)?.offset,325,'preview rebuild restores the offset within a long message');
    const list=shadow.getElementById('messages'),rows=[...shadow.querySelectorAll('.message')];
    list.getBoundingClientRect=()=>({top:0,bottom:200,height:200});
    rows[0].getBoundingClientRect=()=>({top:-35,bottom:8});rows[1].getBoundingClientRect=()=>({top:14,bottom:70});
    list.dispatchEvent(new dom.window.Event('scroll'));
    await new Promise(resolve=>setTimeout(resolve,30));
    assert.ok(rows[1].classList.contains('active'),'scrolling the message rail selects the message at its reading position');
    assert.equal(shadow.querySelector('#blocks textarea')?.value,'Answer two');
    assert.equal(sent.at(-1)?.id,'m2','message rail scrolling moves the preview to the same message');
    // The preview scrolls the rail; its intermediate scroll events must not bounce back.
    rows[0].scrollIntoView=()=>list.dispatchEvent(new dom.window.Event('scroll'));
    dom.window.dispatchEvent(new dom.window.MessageEvent('message',{data:{type:'chat-export:preview-focus',id:'m1'},source:frame.contentWindow}));
    await new Promise(resolve=>setTimeout(resolve,30));
    assert.ok(rows[0].classList.contains('active'),'programmatic rail scrolling does not change preview selection');
    list.dispatchEvent(new dom.window.Event('wheel'));
    list.dispatchEvent(new dom.window.Event('scroll'));
    await new Promise(resolve=>setTimeout(resolve,30));
    assert.ok(rows[1].classList.contains('active'),'user scrolling interrupts the programmatic scroll guard');
  } finally {
    instance?.close();globalThis.document=oldDocument;globalThis.matchMedia=oldMatchMedia;dom.window.close();
  }
});
test('an editor block selected during a preview rebuild stays selected after the new preview is ready', async () => {
  const {JSDOM} = require('../scripts/i18n-env.cjs');
  const dom = new JSDOM('<!doctype html><html><body></body></html>',{url:'https://chatgpt.com/c/queued-block'});
  const oldDocument=globalThis.document;globalThis.document=dom.window.document;
  let instance;
  try {
    let started, finish;
    const building=new Promise(resolve=>{started=resolve;});
    const draft=Editor.createDraft({url:'https://chatgpt.com/c/queued-block',items:[{id:'m1',role:'assistant',md:'First block\n\nSecond block'}]});
    instance=Editor.mount(draft,{renderPreview:()=>new Promise(resolve=>{finish=resolve;started();})});
    const shadow=dom.window.document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot;
    const frame=shadow.getElementById('frame'),sent=[],source={postMessage:message=>sent.push(message)};
    Object.defineProperty(frame,'contentWindow',{configurable:true,value:source});
    const ready=()=>dom.window.dispatchEvent(new dom.window.MessageEvent('message',{source,data:{type:'chat-export:preview-ready'}}));
    ready();
    await building;
    const field=shadow.querySelectorAll('#blocks textarea')[1];
    field.dispatchEvent(new dom.window.FocusEvent('focusin',{bubbles:true}));
    assert.equal(sent.at(-1).blockId,field.dataset.blockId);
    finish('<!doctype html><html></html>');
    await new Promise(resolve=>setTimeout(resolve,0));
    ready();
    assert.equal(sent.at(-1).id,'m1');
    assert.equal(sent.at(-1).blockId,field.dataset.blockId);
  } finally {instance?.close();globalThis.document=oldDocument;dom.window.close();}
});
test('preview selection updates the rail without unfolding the editor, and header edits are undoable', async () => {
  const {JSDOM}=require('../scripts/i18n-env.cjs');
  const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'https://chatgpt.com/c/header-edit'});
  const oldDocument=globalThis.document;globalThis.document=dom.window.document;
  let instance;
  try {
    const draft=Editor.createDraft({items:[{id:'m1',role:'user',md:'First'},{id:'m2',role:'assistant',md:'Second'}]});
    const exports=[];instance=Editor.mount(draft,{onExport:(kind,value)=>exports.push({...value.exportHeader})});
    const shadow=dom.window.document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot;
    const source=shadow.querySelector('#frame').contentWindow;
    const send=data=>dom.window.dispatchEvent(new dom.window.MessageEvent('message',{source,data:{type:'chat-export:'+data.type,...Object.fromEntries(Object.entries(data).filter(([k])=>k!=='type'))}}));
    const click=action=>shadow.querySelector('[data-action="'+action+'"]').click();
    send({type:'preview-ready'});
    send({type:'select-block',id:'m2',blockId:draft.blocksByMessage.m2[0].id});
    assert.equal(shadow.querySelector('.message.active').dataset.messageId,'m2');
    assert.equal(shadow.querySelector('#toggle-editor').getAttribute('aria-expanded'),'false');
    assert.ok(!shadow.querySelector('.body').classList.contains('editing-open'));
    click('toggle-editor');
    assert.equal(shadow.querySelector('.block.sync-active').dataset.blockId,draft.blocksByMessage.m2[0].id);
    shadow.querySelector('#blocks').dispatchEvent(new dom.window.WheelEvent('wheel',{deltaY:-30,bubbles:true,cancelable:true}));
    assert.equal(shadow.querySelector('.message.active').dataset.messageId,'m1');
    click('toggle-editor');
    send({type:'header-edit',field:'title',value:'Edited title'});
    send({type:'header-delete',field:'source'});
    click('undo');
    click('export-kind');await Promise.resolve();
    assert.deepEqual(exports.pop(),{title:'Edited title'});
    click('redo');
    click('export-kind');await Promise.resolve();
    assert.deepEqual(exports.pop(),{title:'Edited title',source:''});
    assert.ok(!shadow.querySelector('.body').classList.contains('editing-open'));
  } finally {instance?.close();globalThis.document=oldDocument;dom.window.close();}
});
test('long conversations keep message cards and editable blocks at usable heights', () => {
  const {JSDOM} = require('../scripts/i18n-env.cjs');
  const dom = new JSDOM('<!doctype html><html><body></body></html>', {url:'https://chatgpt.com/c/editor-stress'});
  const oldDocument = globalThis.document, oldMatchMedia = globalThis.matchMedia;
  globalThis.document = dom.window.document;
  globalThis.matchMedia = () => ({matches:false});
  let instance;
  try {
    const markdown = Array.from({length:120}, (_,i)=>'Paragraph '+(i+1)+' — editable conversation content.').join('\n\n');
    const draft = Editor.createDraft({url:'https://chatgpt.com/c/editor-stress',items:[{id:'long',role:'assistant',md:markdown}]});
    instance = Editor.mount(draft,{renderPreview:()=>Promise.resolve('<!doctype html><html></html>')});
    const host = dom.window.document.querySelector('[data-archive-owned="editor-workbench"]');
    const style = host.shadowRoot.querySelector('style').textContent;
    assert.match(style,/\.block\{flex:0 0 auto;/,'content blocks must not shrink inside the scrolling column');
    assert.match(style,/\.message\{flex:0 0 auto;/,'message rows must keep their intrinsic height');
    assert.equal(host.shadowRoot.querySelectorAll('.block').length,120);
    assert.equal(host.shadowRoot.querySelectorAll('.block textarea').length,120);
  } finally {
    instance?.close();
    globalThis.document = oldDocument;
    globalThis.matchMedia = oldMatchMedia;
    dom.window.close();
  }
});

test('preview drafts default to light, preserve an explicit dark theme, and expose editable block metadata',()=>{
  const draft=Editor.createDraft({theme:'dark',items:[{id:'m-theme',role:'assistant',md:'Title\n\n![Photo](assets/photo.png)'}]});
  assert.equal(draft.theme,'dark');
  const htmlItems=Editor.composeHtmlItems(draft);
  assert.equal(htmlItems[0].editorBlocks.length,2);
  assert.equal(htmlItems[0].editorBlocks[1].kind,'image');
  assert.equal(htmlItems[0].editorBlocks[1].raw,'![Photo](assets/photo.png)');
});

test('image edits are deep-cloned for undo and serialized into Markdown width syntax',()=>{
  const draft=Editor.createDraft({items:[{id:'m-image',role:'assistant',md:'![Old](assets/photo.png)'}]});
  const block=draft.blocksByMessage['m-image'][0];block.imageEdits=[{alt:'New alt',caption:'A caption',width:'320px',ratio:'4:3',align:'center'}];
  const copy=Editor.cloneBlocks(draft.blocksByMessage);copy['m-image'][0].imageEdits[0].caption='Changed';
  assert.equal(block.imageEdits[0].caption,'A caption','undo snapshot does not share nested image metadata');
  assert.equal(Editor.composeBlockRaw(block),'![New alt|320](assets/photo.png)');
  const htmlItem=Editor.composeHtmlItems(draft)[0];
  assert.equal(htmlItem.editorBlocks[0].imageEdits[0].align,'center');assert.equal(htmlItem.editorBlocks[0].imageEdits[0].ratio,'4:3');
});

test('nested image metadata is deep-cloned across undo snapshots',()=>{
  const draft=Editor.createDraft({items:[{id:'m-image-undo',role:'assistant',md:'![Photo](assets/photo.png)'}]});
  const block=draft.blocksByMessage['m-image-undo'][0];block.imageEdits=[{alt:'Edited',caption:'Caption',width:'320px',align:'center'}];
  const copy=Editor.cloneBlocks(draft.blocksByMessage);copy['m-image-undo'][0].imageEdits[0].caption='Changed';
  assert.equal(block.imageEdits[0].caption,'Caption');
});
