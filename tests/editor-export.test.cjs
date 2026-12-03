
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {runExport}=require('../scripts/edge-harness.cjs');

test('edited DIL and AppBlock are re-rendered into the ZIP HTML companion with the selected theme',async()=>{
  const refs=[{data:{widget_type:'app_block',app_block_id:'app-editor-export',title:'Sample App',language:'html',content:'<!doctype html><html><body><h1>Original AppBlock source</h1></body></html>'}}];
  const dil={
    code:'DIL.render(__dil.jsx(()=>__dil.jsx("card",null,__dil.jsx("title",null,"Original DIL"),__dil.jsx("__chatgptClientDefinedWidget",{"invocationId":"app"}))))',
    constants:{},requiredComponents:[],clientDefinedWidgets:{app:{status:'resolved',refIndex:0}},visualEdits:[]
  };
  const raw={
    conversation_id:'editor-export-1',title:'Edited export',current_node:'m1',
    mapping:{m1:{parent:null,children:[],message:{id:'m1',author:{role:'assistant'},channel:'final',recipient:'all',
      content:{content_type:'text',parts:['Original assistant text']},
      metadata:{model_dil_v2:dil,content_references:refs}
    }}}
  };
  const result=await runExport(raw,{beforeEditorExport(draft){
    const item=draft.items.find(candidate=>candidate.id==='m1');
    item.dil.code='DIL.render(__dil.jsx(()=>__dil.jsx("card",null,__dil.jsx("title",null,"Edited DIL source"),__dil.jsx("text",null,"Edited body"),__dil.jsx("__chatgptClientDefinedWidget",{"invocationId":"app"}))))';
    item.dil.visualEdits=[{type:'insert-child',path:[],expectedType:'card',index:1,node:{type:'text',props:{},children:['Visual override survives']}}];
    item.editorUiDirty=true;item.dilEdited=true;item.appBlocksEdited=true;
    item.contentReferences[0].data.title='Edited prototype title';item.contentReferences[0].data.content='<!doctype html><html><body><h1>Edited AppBlock source</h1></body></html>';
    draft.theme='dark';
  }});
  const md=result.files.get('conversation.md'),html=result.files.get('conversation.html'),manifest=JSON.parse(result.files.get('manifest.json'));
  assert.ok(md,'ZIP includes Markdown');
  assert.ok(html,'ZIP includes the interactive HTML companion');
  assert.match(md,/Edited DIL source/);assert.match(md,/Visual override survives/);
  assert.match(html,/Edited DIL source/);assert.match(html,/Visual override survives/);
  assert.match(html,/Edited AppBlock source/);assert.match(html,/Edited prototype title/);
  assert.match(html,/html\\[data-theme="dark"\\]/);
  assert.equal(manifest.theme,'dark');assert.ok(manifest.html);
  assert.deepEqual(result.errors,[]);
});


test('PDF export receives the selected theme from the edited draft',async()=>{
  const raw={conversation_id:'editor-pdf-theme',title:'PDF theme',current_node:'m1',mapping:{m1:{parent:null,children:[],message:{id:'m1',author:{role:'assistant'},content:{content_type:'text',parts:['PDF theme check']}}}}};
  const result=await runExport(raw,{mode:'pdf',beforeEditorExport(draft){draft.theme='dark';}});
  assert.equal(result.pdf?.type,'pdf:document');assert.equal(result.pdf?.theme,'dark');
});

test('edited header is exported with title and details, and a removed source is absent',async()=>{
  const {JSDOM}=require('../scripts/i18n-env.cjs');
  const raw={conversation_id:'editor-header',title:'Before edit',current_node:'m1',mapping:{m1:{parent:null,children:[],message:{id:'m1',author:{role:'assistant'},content:{content_type:'text',parts:['Message stays']}}}}};
  const exportHeader={title:'After edit <tag>',source:'',details:'Edited details'};
  const change=draft=>{draft.exportHeader=exportHeader;};
  const result=await runExport(raw,{beforeEditorExport:change,storage:{yaml:true}});
  const page=new JSDOM(result.files.get('conversation.html')).window.document;
  assert.equal(page.querySelector('header h1').textContent,'After edit <tag>');
  assert.equal(page.querySelector('header a'),null);
  assert.equal(page.querySelector('header .meta').textContent,'Edited details');
  assert.match(result.files.get('conversation.md'),/# After edit <tag>/);
  assert.doesNotMatch(result.files.get('conversation.md'),/^source:/m);
  const printed=await runExport(raw,{mode:'pdf',beforeEditorExport:change});
  assert.deepEqual({...printed.pdf.exportHeader},exportHeader);
  const erased=await runExport(raw,{beforeEditorExport(draft){draft.exportHeader={title:'',source:'',details:''};}});
  const erasedPage=new JSDOM(erased.files.get('conversation.html')).window.document;
  assert.equal(erasedPage.querySelector('header.top'),null);
  assert.match(erasedPage.querySelector('main').textContent,/Message stays/);
});

test('preview maps every user paragraph to its own editor block but keeps standalone text intact',async()=>{
  const {JSDOM}=require('../scripts/i18n-env.cjs');
  const Editor=require('../extension/editor-workbench.js');
  globalThis.marked ||= require('../extension/marked.min.js');
  globalThis.ChatExportDilRender ||= require('../extension/dil-render.js');
  const Html=require('../extension/html-export.js');
  const dom=new JSDOM('<!doctype html><html></html>');
  const draft=Editor.createDraft({title:'Sample',items:[{id:'m1',role:'user',md:'First **literal** paragraph\n\nSecond paragraph'}]});
  const input={title:draft.title,url:'https://chatgpt.com/c/sample',version:'1.5.0',form:'single',items:Editor.composeHtmlItems(draft),assets:[],document:dom.window.document};
  const preview=new JSDOM((await Html.build({...input,editorPreview:true})).html).window.document;
  const fields=[...preview.querySelectorAll('header [data-editor-header]')];
  assert.deepEqual(fields.map(el=>el.dataset.editorHeader),['title','source','details']);
  assert.ok(fields.every(el=>el.getAttribute('contenteditable')==='plaintext-only'));
  assert.equal(preview.querySelectorAll('header [data-editor-header-remove]').length,4);
  const blocks=[...preview.querySelectorAll('.user-text[data-editor-block-id]')];
  assert.deepEqual(blocks.map(el=>el.dataset.editorBlockId),draft.blocksByMessage.m1.map(block=>block.id));
  assert.deepEqual(blocks.map(el=>el.textContent),['First **literal** paragraph','Second paragraph']);
  const exported=new JSDOM((await Html.build(input)).html).window.document;
  assert.equal(exported.querySelector('.bubble').textContent,'First **literal** paragraph\n\nSecond paragraph');
  assert.equal(exported.querySelector('[contenteditable]'),null);
});
