(function testScript(){
const fs=require('fs'),path=require('path'),puppeteer=require('puppeteer-core'),os=require('os');
process.chdir(path.join(__dirname,'..'));fs.mkdirSync('tmp',{recursive:true});
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome'].find(p=>p&&fs.existsSync(p));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const check=(v,m)=>{if(!v)throw Error(m);console.log('PASS '+m);};
(async()=>{
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'editor-preview-check-'));
const browser=await puppeteer.launch({executablePath,headless:true,pipe:true,userDataDir:profile,enableExtensions:[path.resolve('extension')],args:['--window-size=1440,900','--lang=zh-CN'],defaultViewport:{width:1440,height:900}});
try{
const sw=await (await browser.waitForTarget(t=>t.type()==='service_worker'&&t.url().endsWith('/background.js'),{timeout:15000})).worker();
const page=await browser.newPage(),url='https://chatgpt.com/c/editor-preview-integration-fixture';
page.on('pageerror',e=>console.log('PAGE ERROR',e.message));page.on('console',m=>{if(m.type()==='error')console.log('BROWSER',m.text().slice(0,500));});
await page.setRequestInterception(true);
const reply={conversation_id:'editor-preview-integration-fixture',title:'Entry flow fixture',current_node:'answer',mapping:{
  question:{id:'question',parent:null,children:['answer'],message:{id:'question',author:{role:'user'},create_time:1760000000,content:{content_type:'text',parts:['First entry-flow prompt']}}},
  answer:{id:'answer',parent:'question',children:[],message:{id:'answer',author:{role:'assistant'},create_time:1760000001,content:{content_type:'text',parts:['First entry-flow answer']}}}
}};
let readState='ok';
page.on('request',async r=>{
 if(r.url()===url)return r.respond({status:200,headers:{'Content-Security-Policy':"default-src 'self'; script-src 'self'; frame-src 'self' chrome-extension:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'"},contentType:'text/html',body:`<!doctype html><html><body><main></main><form data-chatgpt-composer style="position:fixed;left:240px;bottom:28px;width:830px;height:62px"><div data-composer-body style="width:740px;height:45px"><div contenteditable="true" data-composer-markdown style="height:30px">Fixture</div></div><button type="button" data-testid="send-button" style="position:absolute;right:4px;bottom:4px">Send</button></form></body></html>`});
 if(r.url().startsWith('https://chatgpt.com/')){
  const pathname=new URL(r.url()).pathname;
  if(pathname.startsWith('/backend-api/conversation/')){
    await sleep(300);
    if(readState==='error')return r.respond({status:500,contentType:'application/json',body:'{}'});
  }
  const json=pathname==='/api/auth/session'?{accessToken:'fixture'}:pathname.startsWith('/backend-api/conversation/')?reply:{};
  return r.respond({status:200,contentType:'application/json',body:JSON.stringify(json)});
 }
 return r.continue();
});
await page.goto(url);await page.waitForSelector('[data-archive-owned="fast-text-dock"]',{timeout:10000});
await sw.evaluate(()=>chrome.storage.local.set({dockPos:'input'}));
const dockGeometry=()=>page.evaluate(()=>{
 const d=document.querySelector('[data-archive-owned="fast-text-dock"]').shadowRoot.querySelector('#dock').getBoundingClientRect();
 const f=document.querySelector('form').getBoundingClientRect(),send=document.querySelector('[data-testid="send-button"]').getBoundingClientRect();
 return {left:d.left,right:d.right,bottom:d.bottom,composerTop:f.top,composerRight:f.right,sendRight:send.right,width:innerWidth};
});
await page.waitForFunction(()=>{
 const d=document.querySelector('[data-archive-owned="fast-text-dock"]').shadowRoot.querySelector('#dock').getBoundingClientRect();
 return d.left>=document.querySelector('form').getBoundingClientRect().right+12;
},{timeout:6000});
check((await dockGeometry()).left>(await dockGeometry()).sendRight,'the dock sits to the right of the entire composer, including Send');
await page.setViewport({width:1100,height:900});
await page.waitForFunction(()=>{
 const d=document.querySelector('[data-archive-owned="fast-text-dock"]').shadowRoot.querySelector('#dock').getBoundingClientRect(),f=document.querySelector('form').getBoundingClientRect();
 return d.bottom<=f.top-7&&d.right<=innerWidth;
},{timeout:6000});
check(true,'when space on the right is too narrow, the dock goes above the composer without covering Send');
await page.setViewport({width:1440,height:900});
await page.evaluate(()=>{
 const form=document.querySelector('form'),input=document.querySelector('[data-composer-markdown]');
 input.id='prompt-textarea';input.textContent='';
 const native=form.querySelector('button');native.hidden=true;
 const voice=document.createElement('button');voice.id='fixture-voice';voice.textContent='Voice';
 voice.style.cssText='position:fixed;left:1100px;bottom:30px;width:44px;height:44px';
 voice.addEventListener('click',()=>voice.dataset.hit='1');document.body.append(voice);
});
await page.waitForFunction(()=>{
 const voice=document.getElementById('fixture-voice'),r=voice.getBoundingClientRect();
 const d=document.querySelector('[data-archive-owned="fast-text-dock"]').shadowRoot.querySelector('#dock').getBoundingClientRect();
 return d.bottom<=document.querySelector('form').getBoundingClientRect().top-7&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===voice;
},{timeout:4000,polling:'raf'});
await page.click('#fixture-voice');
check(await page.$eval('#fixture-voice',b=>b.dataset.hit==='1'),'with an empty collapsed composer, an unlabelled native button outside the form still receives a real click');
await page.evaluate(()=>{
 document.getElementById('fixture-voice').remove();
 document.querySelector('[data-testid="send-button"]').hidden=false;
 document.getElementById('prompt-textarea').textContent='Fixture';
});
await page.waitForFunction(()=>{
 const d=document.querySelector('[data-archive-owned="fast-text-dock"]').shadowRoot.querySelector('#dock').getBoundingClientRect();
 return d.left>=document.querySelector('form').getBoundingClientRect().right+12;
},{timeout:4000});

const mountResult=await sw.evaluate(async url=>{
 const tabs=await chrome.tabs.query({url});
 const results=await chrome.scripting.executeScript({target:{tabId:tabs[0].id},func:async()=>{
  const E=globalThis.ChatExportEditor,H=globalThis.ChatExportHtml;
  if(!E||!H)throw Error('extension modules missing');
  const title=(value)=>({type:'title',props:{},children:[value]}),txt=(value)=>({type:'text',props:{},children:[value]}),card=(value,body)=>({type:'card',props:{},children:[title(value),txt(body),{type:'badge',props:{color:'success'},children:['Status label']}]});
  const tree1=card('First card title','First card description'),tree2=card('Second card title','Second card description');
  const listFixture=()=>({type:'list',props:{marker:'number'},children:[{type:'list-item',props:{},children:[txt('Nested stage'),{type:'list',props:{},children:['List alpha one','List beta two','List gamma three','List delta four'].map(value=>({type:'list-item',props:{},children:[txt(value)]}))}]}]});
  tree2.children.push(listFixture());
  tree2.children.push(...[['#f7f7f7','Hardcoded gray panel'],['surface-secondary','Semantic gray panel'],['#c96551','Brand color panel']].map(([background,label])=>({type:'box',props:{background,padding:3,radius:'lg'},children:[txt(label)]})));
  const code='DIL.render(__dil.jsx(__dil.Fragment,null,__dil.jsx("text",null,"Intro"),__dil.jsx("card",null,__dil.jsx("title",null,"First card title"),__dil.jsx("text",null,"First card description"),__dil.jsx("badge",{color:"success"},"Status label")),__dil.jsx("text",null,"Between"),__dil.jsx("card",null,__dil.jsx("title",null,"Second card title"),__dil.jsx("text",null,"Second card description"),__dil.jsx("badge",{color:"success"},"Status label"),...[["#f7f7f7","Hardcoded gray panel"],["surface-secondary","Semantic gray panel"],["#c96551","Brand color panel"]].map(([background,v])=>__dil.jsx("box",{background,padding:3,radius:"lg"},__dil.jsx("text",null,v))),__dil.jsx("list",{marker:"number"},__dil.jsx("list-item",null,__dil.jsx("text",null,"Nested stage"),__dil.jsx("list",null,...["List alpha one","List beta two","List gamma three","List delta four"].map(v=>__dil.jsx("list-item",null,__dil.jsx("text",null,v)))))))))';
  const items=Array.from({length:52},(_,i)=>({id:'m'+i,role:i%2?'assistant':'user',md:'Message '+i+'\n\n'+('Example content. '.repeat(i%2?35:5))}));
  items[0].md='User first paragraph\n\nUser second paragraph';
  const tick=String.fromCharCode(96);
  items[39].md=['Use '+tick+'gh-pages'+tick+' branch.', '| Work | Method | Time |\n| --- | --- | --- |\n| Layout | CSS | 1 day |', tick.repeat(3)+'js\nconst value = 1;\n'+tick.repeat(3)].join('\n\n');
  items[25]={id:'m25',role:'assistant',md:['Intro', '\u0000CARD:1\u0000',...Array.from({length:35},(_,i)=>'Paragraph '+i+' - '+('Content to scroll. '.repeat(8))),'\u0000CARD:3\u0000',...Array.from({length:35},(_,i)=>'Tail '+i+' - '+('More content. '.repeat(8)))].join('\n\n'),segments:[{kind:'md',tree:txt('Intro')},{kind:'card',tree:tree1},{kind:'md',tree:txt('Between')},{kind:'card',tree:tree2}],dil:{code,constants:{},visualEdits:[]}};
  const draft=E.createDraft({url:location.href,title:'52-message CSP integration',items});
  globalThis.__previewFixture=E.mount(draft,{renderPreview:async(d,focusMessageId,focusMessageOffset)=>(await H.build({title:d.title,url:d.url,version:'1.5.0',form:'single',roles:{user:'User',assistant:'ChatGPT'},items:E.composeHtmlItems(d),assets:[],warnings:[],editorPreview:true,theme:d.theme,exportHeader:d.exportHeader,focusMessageId,focusMessageOffset})).html,onExport:async(kind,d)=>{globalThis.__fixtureExport=(await H.build({title:d.title,url:d.url,version:'1.5.0',form:'single',roles:{user:'User',assistant:'ChatGPT'},items:E.composeHtmlItems(d),assets:[],warnings:[],editorPreview:false,theme:d.theme,exportHeader:d.exportHeader})).html;}});
  return {count:draft.order.length,extension:chrome.runtime.id};
 }});
 return results[0]?.result;
},url);
check(mountResult?.count===52,'actual unpacked extension mounted a 52-message fixture');
const host=()=>page.evaluateHandle(()=>document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot.querySelector('#frame'));
const frameHandle=await host(),wrapper=await frameHandle.asElement().contentFrame();
check(wrapper.url().startsWith('chrome-extension://'),'preview runs in the extension sandbox rather than the ChatGPT page');
const innerHandle=await wrapper.waitForSelector('iframe',{timeout:10000});
let frame=await innerHandle.contentFrame();
await frame.waitForSelector('[data-message-id="m51"]',{timeout:15000});
const active=()=>page.evaluate(()=>document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot.querySelector('.message.active')?.dataset.messageId);
const select=async id=>{await page.evaluate(id=>document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot.querySelector('[data-action="message-select"][data-message-id="'+id+'"]').click(),id);await sleep(250);};
const act=async action=>page.evaluate(action=>document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot.querySelector('[data-action="'+action+'"]').click(),action);
const editOpen=()=>page.evaluate(()=>document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot.querySelector('.body').classList.contains('editing-open'));
check(!(await editOpen()),'editor panel starts collapsed');
const heading=await frame.waitForSelector('[data-editor-header="title"]');
await heading.evaluate(el=>{
 el.focus();
 const range=document.createRange();range.selectNodeContents(el);
 const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
});
await page.keyboard.type('Updated export heading');
await frame.waitForFunction(()=>document.querySelector('[data-editor-header="title"]').textContent==='Updated export heading',{timeout:4000});
await frame.$eval('[data-editor-header-remove="source"]',el=>el.click());
await frame.waitForFunction(()=>!document.querySelector('[data-editor-header="source"]'),{timeout:6000});
const resultingTitle=await frame.$eval('[data-editor-header="title"]',el=>el.textContent);
check(resultingTitle==='Updated export heading','preview header can be edited and a field deleted while the editor stays closed: '+JSON.stringify(resultingTitle));
check(!(await editOpen()),'editing header does not unfold the editor');
await frame.click('[data-message-id="m0"] .user-text:nth-child(2)');
await act('toggle-editor');
const userBlock=await frame.$eval('[data-message-id="m0"] .user-text:nth-child(2)',el=>el.dataset.editorBlockId);
await page.waitForFunction(id=>document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot.querySelector('.block.sync-active')?.dataset.blockId===id,{timeout:4000},userBlock);
check(true,'second user paragraph maps to its own editor block');
await act('toggle-editor');
await frame.waitForFunction(()=>document.querySelectorAll('[data-message-id="m25"] .card-host.live iframe').length===2,{timeout:10000});await sleep(300);await select('m25');check(await active()==='m25','message selection updates active row');
await frame.waitForFunction(()=>Math.abs(document.querySelector('[data-message-id="m25"]').getBoundingClientRect().top)<20,{timeout:4000}).catch(async e=>{console.log('FOCUS DIAGNOSTIC',await frame.evaluate(()=>({scrollY,top:document.querySelector('[data-message-id="m25"]').getBoundingClientRect().top,body:document.body.scrollHeight})));throw e;});
check(true,'message selection scrolls to its actual preview under restrictive CSP');
const cardHosts=await frame.$$('[data-message-id="m25"] .card-host.live iframe.card-frame');
check(cardHosts.length===2,'both nested live cards render under restrictive CSP');
const firstCard=await cardHosts[0].contentFrame(),secondCard=await cardHosts[1].contentFrame();
await act('theme-dark');await frame.waitForFunction(()=>getComputedStyle(document.body).backgroundColor==='rgb(17, 20, 25)',{timeout:4000});
await secondCard.waitForFunction(()=>getComputedStyle(document.querySelector('.card')).backgroundColor==='rgb(32, 38, 48)',{timeout:4000});
check(true,'dark theme updates actual page and nested card computed colors');
const nestedColors=()=>secondCard.evaluate(()=>Object.fromEntries([...document.querySelectorAll('.box')].filter(el=>el.textContent.endsWith('panel')).map(el=>[el.textContent.trim(),getComputedStyle(el).backgroundColor])));
const darkBox=await nestedColors();
check(darkBox['Hardcoded gray panel']==='rgb(43, 51, 63)'&&darkBox['Semantic gray panel']==='rgb(43, 51, 63)'&&darkBox['Brand color panel']==='rgb(201, 101, 81)','near-white card panels follow dark mode without recoloring custom accents: '+JSON.stringify(darkBox));
const darkText=await frame.evaluate(()=>{
 const m=document.querySelector('[data-message-id="m39"]'),wrap=m.querySelector('.table-wrap'),table=wrap.querySelector('table');
 return {inline:getComputedStyle(m.querySelector('p code')).backgroundColor,header:getComputedStyle(m.querySelector('.code-head')).backgroundColor,
  table:table.getBoundingClientRect().width,wrap:wrap.clientWidth,th:getComputedStyle(table.querySelector('th')).backgroundColor};
});
check(darkText.inline==='rgb(43, 50, 61)'&&darkText.header==='rgb(37, 44, 54)'&&darkText.th==='rgb(37, 44, 54)'&&Math.abs(darkText.table-darkText.wrap)<3,'inline code and code headers are dark; table fills its background: '+JSON.stringify(darkText));
await act('export-toggle');
await page.evaluate(()=>document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot.querySelector('[data-action="export-kind"][data-kind="html"]').click());
await sleep(400);
const darkHtml=await sw.evaluate(async url=>{
 const [tab]=await chrome.tabs.query({url});
 return (await chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>globalThis.__fixtureExport}))[0]?.result;
},url);
const exportPage=await browser.newPage();
try{
 await exportPage.setContent(darkHtml);
 await exportPage.waitForSelector('[data-message-id="m39"] .table-wrap');
 const exportedProbe=await exportPage.evaluate(()=>{
  const m=document.querySelector('[data-message-id="m39"]');
  return {theme:document.documentElement.dataset.theme,code:getComputedStyle(m.querySelector('p code')).backgroundColor,table:m.querySelector('table').getBoundingClientRect().width,wrap:m.querySelector('.table-wrap').clientWidth};
 });
 check(exportedProbe.theme==='dark'&&exportedProbe.code==='rgb(43, 50, 61)'&&Math.abs(exportedProbe.table-exportedProbe.wrap)<3,'reopened dark HTML keeps the same code and table styles');
}finally{await exportPage.close();await page.bringToFront();}

await act('theme-light');await frame.waitForFunction(()=>getComputedStyle(document.body).backgroundColor==='rgb(255, 255, 255)',{timeout:4000});
await secondCard.waitForFunction(()=>getComputedStyle(document.querySelector('.card')).backgroundColor==='rgb(255, 255, 255)',{timeout:4000});
check(true,'light theme restores actual page and nested card computed colors');
const lightBox=await nestedColors();
check(lightBox['Hardcoded gray panel']==='rgb(247, 247, 247)'&&lightBox['Semantic gray panel']==='rgb(249, 249, 249)'&&lightBox['Brand color panel']==='rgb(201, 101, 81)','switching back restores the intended light palette');

await frame.evaluate(()=>document.querySelectorAll('[data-message-id="m25"] .card-host')[1].scrollIntoView({block:"center"}));await sleep(500);
const text=await secondCard.waitForSelector('.title .dil-editor-text');
await text.click();await secondCard.waitForFunction(()=>document.activeElement?.isContentEditable,{timeout:4000});
await page.keyboard.type('Edited second card title');
const beforeDilBlur=await frame.evaluate(()=>{window.__samePreviewAfterDilEdit='kept';return scrollY;});
await secondCard.evaluate(()=>{window.__sameCardAfterDilEdit='kept';document.activeElement?.blur();});
await sleep(1300); // The old blur handler reloaded the preview after a short debounce.
const afterDilBlur=await frame.evaluate(()=>({scrollY,identity:window.__samePreviewAfterDilEdit}));
check(afterDilBlur.identity==='kept'&&Math.abs(beforeDilBlur-afterDilBlur.scrollY)<3,'editing DIL text and leaving the field keeps the preview and scroll position: '+JSON.stringify({beforeDilBlur,...afterDilBlur}));
check(await secondCard.evaluate(()=>window.__sameCardAfterDilEdit)==='kept','editing a card does not replace its live frame');
await secondCard.$eval('.title .dil-editor-text',el=>{el.textContent='Transient QA marker';});
await frame.$eval('[data-message-id="m25"] .card-host[data-card="1"] iframe',el=>el.contentWindow.postMessage({type:'dil:set',key:'qa-redraw',value:true},'*'));
await secondCard.waitForFunction(()=>document.body.textContent.includes('Edited second card title'),{timeout:5000});
const listBefore=await frame.evaluate(()=>{window.__listEditPreview='kept';return scrollY;});
await secondCard.$eval('[data-dil-edit-list] li:last-child [data-dil-remove-list-item]',el=>el.click());
await secondCard.waitForFunction(()=>document.querySelectorAll('[data-dil-edit-list] > li').length===3&&!document.body.textContent.includes('List delta four'),{timeout:5000});
check(true,'a bullet inside a nested DIL list can be deleted as a whole row');
await secondCard.$eval('[data-dil-edit-list]',list=>{
 list.focus({preventScroll:true});
 const a=list.children[0].querySelector('.dil-editor-text').firstChild,b=list.children[1].querySelector('.dil-editor-text').firstChild;
 const range=document.createRange();range.setStart(a,5);range.setEnd(b,b.length);
 const s=getSelection();s.removeAllRanges();s.addRange(range);
});
await page.keyboard.press('Backspace');
await page.keyboard.type('cross-list edit');
await secondCard.evaluate(()=>document.activeElement?.blur());
await secondCard.waitForFunction(()=>{
 const list=document.querySelector('[data-dil-edit-list]');
 return list?.children.length===2&&list.children[0].textContent.includes('List cross-list edit')&&list.children[1].textContent.includes('List gamma three');
},{timeout:5000});
const listAfter=await frame.evaluate(()=>({scrollY,identity:window.__listEditPreview}));
check(listAfter.identity==='kept'&&Math.abs(listBefore-listAfter.scrollY)<3,'DIL list text can be edited across rows without reloading the preview');

frame=await innerHandle.contentFrame();
await frame.waitForFunction(()=>document.querySelectorAll('[data-message-id="m25"] .card-host.live iframe').length===2,{timeout:10000});
const fresh=await frame.$$('[data-message-id="m25"] .card-host.live iframe');
const a=await fresh[0].contentFrame(),b=await fresh[1].contentFrame();
await b.waitForFunction(()=>document.body.innerText.includes('Edited second card title'),{timeout:5000});
check((await a.evaluate(()=>document.body.innerText)).includes('First card title'),'direct editing second DIL card does not overwrite the first card');
check(await page.evaluate(()=>!document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot.querySelector('.body').classList.contains('editing-open')),'direct DIL editing keeps the separate editor collapsed');
await act('toggle-editor');await sleep(300);
await frame.evaluate(()=>{const target=[...document.querySelectorAll('[data-message-id="m25"] .editor-prose')].find(x=>x.textContent.startsWith('Paragraph 20'));target.scrollIntoView({block:'start'});window.dispatchEvent(new Event('scroll'));});
await sleep(400);
const blockId=await frame.evaluate(()=>[...document.querySelectorAll('[data-message-id="m25"] .editor-prose')].find(x=>x.textContent.startsWith('Paragraph 20')).dataset.editorBlockId);
check(await page.evaluate(id=>{const s=document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot,el=[...s.querySelectorAll('.block')].find(x=>x.dataset.blockId===id),pane=s.querySelector('#blocks').getBoundingClientRect(),r=el?.getBoundingClientRect();return !!r&&r.bottom>pane.top&&r.top<pane.bottom;},blockId),'scrolling preview locates corresponding editor block');
const targetId=await page.evaluate(()=>{const s=document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot,el=[...s.querySelectorAll('.block textarea')].find(x=>x.value.startsWith('Tail 15'));el.focus();return el.dataset.blockId;});
await frame.waitForFunction(id=>{const el=[...document.querySelectorAll('[data-editor-block-id]')].find(x=>x.dataset.editorBlockId===id),r=el?.getBoundingClientRect();return !!r&&r.top>=0&&r.top<innerHeight;},{timeout:4000},targetId);
check(true,'focusing a specific editor block navigates to that same preview block');
const scrolledId=await page.evaluate(()=>{
 const s=document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot,pane=s.querySelector('#blocks');
 const field=[...pane.querySelectorAll('textarea[data-block-id]')].find(x=>x.value.startsWith('Tail 20'));
 const row=field.closest('.block');pane.dispatchEvent(new WheelEvent('wheel',{deltaY:60,bubbles:true}));
 pane.scrollTop+=row.getBoundingClientRect().top-pane.getBoundingClientRect().top-23;
 return row.dataset.blockId;
});
await frame.waitForFunction(id=>{
 const el=[...document.querySelectorAll('[data-editor-block-id]')].find(x=>x.dataset.editorBlockId===id);
 return !!el&&Math.abs(el.getBoundingClientRect().top-23)<12;
},{timeout:5000},scrolledId);
check(await active()==='m25','editor pane scrolling aligns the same preview block and keeps the matching rail message');
await page.evaluate(()=>{const s=document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot;s.activeElement?.blur();});
await frame.evaluate(()=>{document.querySelector('[data-message-id="m40"]').scrollIntoView({block:'start'});});await page.waitForFunction(()=>document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot.querySelector('.message.active')?.dataset.messageId==='m40',{timeout:4000});
check(true,'preview scroll follows the corresponding message and editor');
await page.waitForFunction(()=>{
 const s=document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot;
 const list=s.querySelector('#messages').getBoundingClientRect(),row=s.querySelector('.message.active').getBoundingClientRect();
 return Math.abs((list.top+list.bottom-row.top-row.bottom)/2)<4;
},{timeout:4000});
check(true,'preview navigation centers the matching message row in the rail');
await page.evaluate(()=>{const s=document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot;s.querySelector('#messages').dispatchEvent(new Event('wheel'));s.querySelector('.message[data-message-id="m10"]').scrollIntoView({block:'center'});});
await sleep(500);const picked=await active();check(picked==='m10','manual message rail scroll follows the visible row');
await frame.waitForFunction(id=>Math.abs(document.querySelector('[data-message-id="'+id+'"]').getBoundingClientRect().top)<10,{timeout:4000},picked);
check(true,'rail scrolling moves the preview to the matching message');
await act('theme-dark');await select('m25');await page.screenshot({path:'tmp/editor-preview-csp-dark.png'});
await act('theme-light');await page.screenshot({path:'tmp/editor-preview-csp-light.png'});
await page.evaluate(()=>{const s=document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot;s.querySelector('[data-action="export-toggle"]').click();s.querySelector('[data-action="export-kind"][data-kind="html"]').click();});
await sleep(400);
const exportResult=await sw.evaluate(async url=>{const tabs=await chrome.tabs.query({url});return (await chrome.scripting.executeScript({target:{tabId:tabs[0].id},func:()=>({html:!!globalThis.__fixtureExport?.includes('Edited second card title'),light:globalThis.__fixtureExport?.includes('data-theme="light"'),header:new DOMParser().parseFromString(globalThis.__fixtureExport||'','text/html').querySelector('header.top')?.textContent})}))[0]?.result;},url);
check(exportResult?.html&&exportResult?.light,'edited DIL text and chosen theme carry into standalone HTML');
check(exportResult?.header?.includes('Updated export heading')&&!exportResult.header.includes('/c/editor-preview-integration-fixture'),'exported HTML keeps the edited title and omits the deleted source');
await act('toggle-editor');
await select('m25');
await page.evaluate(()=>{
 window.__editEvents=[];
 addEventListener('message',e=>{if(['chat-export:editing-session','chat-export:edit-text-run','chat-export:preview-focus'].includes(e.data?.type))window.__editEvents.push({type:e.data.type,active:e.data.active,id:e.data.id,updates:e.data.updates?.length,removed:e.data.removed?.length});});
});
await frame.evaluate(()=>{
 const all=[...document.querySelectorAll('[data-message-id="m25"] .editor-prose p')];
 const a=all.find(el=>el.textContent.startsWith('Paragraph 3 -')),b=all.find(el=>el.textContent.startsWith('Paragraph 5 -'));
 const run=a.closest('[data-editor-run]');
 if(!run||run!==b.closest('[data-editor-run]'))throw Error('paragraphs are not in one editing session');
 a.scrollIntoView({block:'center'});run.focus({preventScroll:true});
 const range=document.createRange();range.setStart(a.firstChild,11);range.setEnd(b.firstChild,11);
 const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
});
await page.keyboard.press('Backspace');
await frame.waitForFunction(()=>{
 const run=[...document.querySelectorAll('[data-message-id="m25"] [data-editor-run]')].find(e=>e.textContent.includes('Paragraph 3'));
 return !!run&&!run.textContent.includes('Paragraph 4 -')&&run.textContent.includes('Paragraph 6 -');
},{timeout:5000});
check(true,'cross-paragraph selection deletes a range and keeps adjacent text');
await page.keyboard.type('Replacement');
await frame.waitForFunction(()=>{
 const edited=[...document.querySelectorAll('[data-message-id="m25"] .editor-prose p')].find(e=>e.textContent.startsWith('Paragraph 3'));
 return edited?.textContent.includes('Replacement');
},{timeout:4000});
check(true,'typing after a cross-paragraph deletion continues at the selection instead of jumping');

await page.evaluate(()=>{
 const s=document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot;
 const rail=s.querySelector('#messages');rail.dispatchEvent(new WheelEvent('wheel',{deltaY:100}));
 s.querySelector('.message[data-message-id="m10"]').scrollIntoView({block:'center'});
 rail.dispatchEvent(new Event('scroll'));
});
await sleep(350);
const editingMessage=await active();
if(editingMessage!=='m25'){
 console.log('EDIT DIAGNOSTIC',await page.evaluate(()=>({events:window.__editEvents,element:document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot.activeElement?.tagName})));
 console.log('FRAME DIAGNOSTIC',await frame.evaluate(()=>({editing:document.activeElement?.outerHTML?.slice(0,120),range:window.getSelection()?.anchorNode?.parentElement?.outerHTML?.slice(0,120)})));
}
check(editingMessage==='m25','passive rail scrolling cannot steal focus during preview editing (active: '+editingMessage+')');
await frame.evaluate(()=>{
 document.activeElement?.blur();
 const card=document.querySelector('[data-message-id="m25"] .card-host');
 card.scrollIntoView({block:'center'});
 window.__samePreviewAfterDelete='kept';
});
await sleep(300);
const beforeDeleteY=await frame.evaluate(()=>window.scrollY);
const survivingCard=await (await frame.$$('[data-message-id="m25"] .card-host.live iframe'))[1].contentFrame();
await survivingCard.evaluate(()=>{window.__sameLiveCardAfterDelete='kept';});
await frame.$eval('[data-message-id="m25"] .card-host [data-editor-remove-ui]',el=>el.click());
await frame.waitForFunction(()=>document.querySelectorAll('[data-message-id="m25"] .card-host.live iframe').length===1,{timeout:8000});
await sleep(500); // A delayed iframe rebuild used to happen after the delete.
const scrollAfterDelete=await frame.evaluate(()=>({scrollY,identity:window.__samePreviewAfterDelete}));
check(scrollAfterDelete.identity==='kept'&&Math.abs(scrollAfterDelete.scrollY-beforeDeleteY)<3,'deleting a visible UI block leaves the same preview document and scroll position: '+JSON.stringify({beforeDeleteY,...scrollAfterDelete}));
const remainingFrame=await (await frame.$('[data-message-id="m25"] .card-host.live iframe')).contentFrame();
await remainingFrame.waitForFunction(()=>document.body.textContent.includes('Edited second card title')&&!document.body.textContent.includes('First card title'),{timeout:6000});
check(await remainingFrame.evaluate(()=>window.__sameLiveCardAfterDelete)==='kept','the neighboring interactive card is not rebooted');
check(true,'deleting the first UI block preserves the second card and its live runtime');
await page.evaluate(()=>{const s=document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot;s.querySelector('[data-action="export-toggle"]').click();s.querySelector('[data-action="export-kind"][data-kind="html"]').click();});
await sleep(400);
const afterDelete=await sw.evaluate(async url=>{
 const [tab]=await chrome.tabs.query({url});
 return (await chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>{
 const doc=new DOMParser().parseFromString(globalThis.__fixtureExport||'','text/html');
 const msg=doc.querySelector('[data-message-id="m25"]');
 const data=JSON.parse(doc.getElementById('export-data')?.textContent||'{}');
 const listOps=(data.messages||[]).flatMap(m=>m.dil?.visualEdits||[]).filter(op=>op.type==='set-list-items');
 return {cards:msg?.querySelectorAll('.card-host').length,body:msg?.textContent,controls:doc.querySelectorAll('[data-editor-remove-ui]').length,lists:listOps};
 }}))[0]?.result;
},url);
check(afterDelete?.lists?.some(op=>op.items.some(row=>row.value?.includes('cross-list edit'))),'edited DIL list rows reach the standalone HTML render model');
check(afterDelete?.cards===1&&afterDelete?.controls===0&&!afterDelete.body.includes('Paragraph 4 -')&&afterDelete.body.includes('Paragraph 6 -')&&afterDelete.body.includes('Replacement'),'standalone HTML preserves cross-line edits and omits the deleted UI block and edit controls');

await act('close');
const dockSelector='[data-archive-owned="fast-text-dock"]',sidebarSelector='[data-archive-owned="fast-text"]';
await page.evaluate(selector=>{
 const dock=document.querySelector(selector).shadowRoot;
 if(dock.querySelectorAll('.spl').length!==1||dock.querySelector('#dExport')||!dock.querySelector('[data-kind="html"]')||!dock.querySelector('[data-preset="answers"]'))throw Error('Expected one split entry with presets and formats');
 dock.querySelector('#dSelect').click();
},dockSelector);
await page.waitForFunction(selector=>{
 const s=document.querySelector(selector).shadowRoot;
 return !s.getElementById('stop').disabled&&getComputedStyle(s.getElementById('stx')).display!=='none';
},{timeout:5000},sidebarSelector);
check(true,'reading progress remains visible while loading');
await page.waitForFunction(selector=>{
 const host=document.querySelector(selector),panel=host.shadowRoot;
 return !host.hidden&&panel.querySelectorAll('#list input').length===2&&getComputedStyle(panel.getElementById('stx')).display==='none';
},{timeout:8000},sidebarSelector);
check(true,'one composer entry opens the selection sidebar with both messages and loading collapses on success');
readState='error';
const reload=()=>page.evaluate(selector=>document.querySelector(selector).shadowRoot.getElementById('reload').click(),sidebarSelector);
await reload();
await page.waitForFunction(selector=>{
 const s=document.querySelector(selector).shadowRoot,status=s.getElementById('stx');
 return status.classList.contains('err')&&getComputedStyle(status).display!=='none';
},{timeout:8000},sidebarSelector);
check(true,'a failed read still shows the error');
readState='ok';await reload();
await page.waitForFunction(selector=>{
 const s=document.querySelector(selector).shadowRoot;
 return s.querySelectorAll('#list input').length===2&&getComputedStyle(s.getElementById('stx')).display==='none';
},{timeout:8000},sidebarSelector);
await page.evaluate(selector=>{
 const side=document.querySelector(selector).shadowRoot;
 if(side.querySelector('#kind,#edit,#preview,#gear2,#fname')||!side.querySelector('#gear')||!side.querySelector('.vpill')||!side.querySelector('#useFolder'))throw Error('Unexpected sidebar controls');
 side.getElementById('answers').click();
 side.getElementById('export').click();
},sidebarSelector);
await page.waitForFunction(()=>{
 const workbench=document.querySelector('[data-archive-owned="editor-workbench"]')?.shadowRoot;
 return workbench?.querySelectorAll('.message').length===1;
},{timeout:8000});
check(true,'the sidebar opens the editor with the single selected message');
check(await page.evaluate(()=>[...document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot.querySelectorAll('[data-action="export-kind"]')].map(b=>b.dataset.kind).sort().join(',')==='html,md,obsidian,pdf,zip'),'all five format choices remain in the final export menu');

await page.setViewport({width:1440,height:650});
const recoveryFits=()=>page.evaluate(()=>{
 const s=document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot;
 const recovery=s.getElementById('recovery'),bar=recovery.getBoundingClientRect();
 const top=s.querySelector('.top').getBoundingClientRect(),body=s.querySelector('.body').getBoundingClientRect();
 const frame=s.getElementById('frame').getBoundingClientRect();
 return {show:recovery.classList.contains('show'),banner:bar.height,top:top.bottom,bodyTop:body.top,bodyBottom:body.bottom,preview:frame.height,viewport:innerHeight};
});
await page.waitForFunction(()=>{
 const r=document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot.getElementById('recovery');
 return r.classList.contains('show');
},{timeout:5000});
const withRecovery=await recoveryFits();
check(withRecovery.banner>=25&&withRecovery.banner<72&&Math.abs(withRecovery.bodyTop-withRecovery.top-withRecovery.banner)<2&&withRecovery.preview>withRecovery.viewport-withRecovery.bodyTop-85&&Math.abs(withRecovery.bodyBottom-withRecovery.viewport)<2,'draft recovery fits in one slim row and leaves the remaining height to the preview: '+JSON.stringify(withRecovery));
await act('recovery-restore');
const afterRecovery=await recoveryFits();
check(!afterRecovery.show&&afterRecovery.banner===0&&Math.abs(afterRecovery.bodyTop-afterRecovery.top)<2&&afterRecovery.preview>withRecovery.preview,'restoring the draft removes the row without leaving a blank gap');

console.log('all real extension CSP integration checks passed');
}finally{await browser.close();fs.rmSync(profile,{recursive:true,force:true,maxRetries:3,retryDelay:200});}
})().catch(e=>{console.error(e);process.exit(1);});
})();
