// Real Chrome, synthetic 52-message conversation; no private fixtures or login.
const fs=require('fs'),path=require('path'),puppeteer=require('puppeteer-core');
process.chdir(path.join(__dirname,'..'));
fs.mkdirSync('tmp',{recursive:true});
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome'].find(p=>p&&fs.existsSync(p));
if(!executablePath)throw Error('Chrome not found; set CHROME_PATH');
(async()=>{const browser=await puppeteer.launch({executablePath,headless:true,args:['--no-first-run'],defaultViewport:{width:1440,height:900}});try{
const p=await browser.newPage();await p.setRequestInterception(true);p.on('request',r=>r.respond({status:200,contentType:'text/html',body:'<!doctype html><html><body></body></html>'}));await p.goto('https://editor-test.example/');
for(const f of ['locales/en.js','locales/zh_CN.js','i18n.js','marked.min.js','fast-text.js','dil-render.js','html-export.js','editor-workbench.js'])await p.addScriptTag({path:path.resolve('extension',f)});
await p.evaluate(()=>{const E=window.ChatExportEditor,H=window.ChatExportHtml;const items=Array.from({length:52},(_,i)=>({id:'m'+i,role:i%2?'assistant':'user',md:i===25?Array.from({length:80},(_,j)=>'Paragraph '+j+' content for scrolling.').join('\n\n'):'Message '+i+' — '+('Example content. '.repeat(i%2?20:4))}));window.testEditor=E.mount(E.createDraft({url:location.href,title:'52 message scroll check',items}),{renderPreview:async(d,focusMessageId,focusMessageOffset)=>(await H.build({title:d.title,url:d.url,version:'1.4.0',form:'single',roles:{user:'User',assistant:'ChatGPT'},items:E.composeHtmlItems(d),assets:[],warnings:[],editorPreview:true,focusMessageId,focusMessageOffset})).html});});
await p.waitForFunction(()=>!!document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot.querySelector('#frame').srcdoc,{timeout:10000});
const frameHandle=await p.evaluateHandle(()=>document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot.querySelector('#frame'));const frame=await frameHandle.asElement().contentFrame();
await frame.waitForSelector('[data-message-id="m51"]');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const select=async id=>{await p.evaluate(id=>document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot.querySelector('[data-action="message-select"][data-message-id="'+id+'"]').click(),id);await sleep(300);};
const active=()=>p.evaluate(()=>document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot.querySelector('.message.active').dataset.messageId);
const check=(v,m)=>{if(!v)throw Error(m);console.log('PASS '+m);};
await select('m51');check(await active()==='m51','last short message selection stable');
await select('m25');await frame.evaluate(()=>window.scrollBy(0,350));await sleep(150);
check(await active()==='m25','long message selected');
const offset=await frame.evaluate(()=>-document.querySelector('[data-message-id="m25"]').getBoundingClientRect().top);
await p.evaluate(()=>{const t=document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot.querySelector('#blocks textarea');t.value+=' edited';t.dispatchEvent(new Event('input',{bubbles:true}));});
await sleep(1000);const frame2=await frameHandle.asElement().contentFrame();const newOffset=await frame2.evaluate(()=>-document.querySelector('[data-message-id="m25"]').getBoundingClientRect().top);
check(Math.abs(newOffset-offset)<25,'preview offset retained '+offset+' -> '+newOffset);
await frame2.evaluate(()=>{document.querySelector('[data-message-id="m40"]').scrollIntoView();window.scrollBy(0,-100);});await sleep(700);check(await active()==='m40','preview to rail and editor '+await active());
await p.evaluate(()=>{const s=document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot;const rail=s.querySelector('#messages');rail.dispatchEvent(new Event('wheel'));s.querySelector('.message[data-message-id="m10"]').scrollIntoView({block:'start'});});await sleep(700);const selected=await active();check(selected==='m10'||selected==='m11','rail to preview '+selected);
await p.screenshot({path:'tmp/editor-sync-52.png'});console.log('all 52-message browser checks passed');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1);});
