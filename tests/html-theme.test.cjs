const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {runExport} = require('../scripts/edge-harness.cjs');
const render = require('../extension/dil-render');

const chrome = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(p => p && fs.existsSync(p));

// Trusted, self-contained DIL: the state must survive a theme change, not a remount.
const code = `const [count,setCount]=DIL.useState(0,{key:"count"});
const [tab,setTab]=DIL.useState("a",{key:"tab"});
DIL.render(__dil.jsx("card",null,__dil.jsx("box",{background:"surface",padding:3},
  __dil.jsx("text",null,"Surface text"),__dil.jsx("text",null,"Count: "+count),
  __dil.jsx("segmented-control",{value:tab,onChange:setTab,options:[{value:"a",label:"Tab A"},{value:"b",label:"Tab B"}]}),
  __dil.jsx("code-block",{value:"const x = 1;"}),
  __dil.jsx("button",{onClick:()=>setCount(count+1)},"Increment"))))`;
const raw = {conversation_id:'theme-test', title:'Theme test', current_node:'b', mapping:{
  u:{parent:null,children:['a'],message:{id:'u',author:{role:'user'},content:{content_type:'text',parts:['Explain the card']}}},
  a:{parent:'u',children:['b'],message:{id:'a',author:{role:'assistant'},content:{content_type:'text',parts:['A readable conversation.']},metadata:{model_dil_v2:{code,constants:{}}}}},
  b:{parent:'a',children:[],message:{id:'b',author:{role:'assistant'},content:{content_type:'text',parts:[String.raw`Therefore,

$$\boxed{E(M_1)E(M_2) \bmod N = E(M_1M_2)}$$

However, textbook RSA is deterministic.`]}}}
}};

// Resolve transparent ancestors, then compute WCAG luminance and contrast in Node.
async function appearance(context, selector) {
  return context.$eval(selector, el => {
    const fg = getComputedStyle(el).color;
    let node = el, bg;
    while (node) {
      const c = getComputedStyle(node).backgroundColor;
      if (!/rgba\([^)]*,\s*0\s*\)$/.test(c) && c !== 'transparent') {bg = c; break;}
      node = node.parentElement;
    }
    return {fg, bg:bg || 'rgb(255, 255, 255)'};
  });
}
function luminance(color) {
  const rgb = color.match(/[\d.]+/g).slice(0, 3).map(Number).map(x => {
    x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}
function readable(a, label) {
  const x = luminance(a.fg), y = luminance(a.bg);
  assert.ok((Math.max(x,y) + 0.05) / (Math.min(x,y) + 0.05) >= 4.5, `${label}: ${JSON.stringify(a)}`);
}
async function scheme(page, value) {
  await page.emulateMediaFeatures([{name:'prefers-color-scheme', value}]);
}
async function open(browser, html, initial, javascript = true) {
  const page = await browser.newPage(), requests = [];
  await page.setRequestInterception(true);
  page.on('request', req => {
    if (/^(?:data:|blob:|about:)/.test(req.url())) req.continue();
    else {requests.push(req.url()); req.abort();}
  });
  await page.setJavaScriptEnabled(javascript);
  await scheme(page, initial);
  await page.setContent(html, {waitUntil:'load'});
  return {page, requests};
}
async function frameFor(page) {
  await page.waitForSelector('.card-host.live .card-frame', {timeout:5000});
  const element = await page.$('.card-frame');
  const sandbox = await element.evaluate(e => e.getAttribute('sandbox'));
  assert.match(sandbox, /allow-scripts/);
  assert.doesNotMatch(sandbox, /allow-same-origin/);
  const frame = await element.contentFrame();
  assert.ok(frame);
  await frame.waitForSelector('button', {timeout:5000});
  return frame;
}

for (const form of ['single', 'folder']) {
  test(`standalone ${form} adapts body and live card without losing state`, {skip:!chrome && 'local Chrome not found', timeout:30000}, async () => {
    const puppeteer = require('puppeteer-core');
    const result = await runExport(raw, {html:form, maps:false});
    assert.deepEqual(result.errors, []);
    assert.ok(result.html);
    const browser = await puppeteer.launch({executablePath:chrome, headless:true, args:process.getuid?.() === 0 ? ['--no-sandbox'] : []});
    try {
      for (const initial of ['light', 'dark']) {
        const {page, requests} = await open(browser, result.html, initial);
        try {
          const frame = await frameFor(page);
          const body1 = await appearance(page, 'body');
          const card1 = await appearance(frame, '.box p');
          if (initial === 'dark') {
            assert.equal(body1.bg, 'rgb(14, 14, 14)');
            assert.equal(await frame.$eval('.card', e=>getComputedStyle(e).backgroundColor), 'rgb(33, 33, 33)');
            assert.equal(card1.bg, 'rgb(48, 48, 48)');
          }
          readable(body1, `${initial} body`); readable(card1, `${initial} card`);
          const mathBox = await page.evaluate(() => {
            const md = document.querySelector('[data-message-id="b"]'), p = [...md.querySelectorAll(':scope > p')], box = md.querySelector('.math-block mrow[style]'), mod = md.querySelector('.math-block mo[lspace]'), prev = md.querySelectorAll('.math-block mo')[3], next = md.querySelectorAll('.math-block mi')[4];
            return {gapAbove:box.getBoundingClientRect().top - p[0].getBoundingClientRect().bottom, gapBelow:p[1].getBoundingClientRect().top - box.getBoundingClientRect().bottom, boxH:box.getBoundingClientRect().height, left:mod.getBoundingClientRect().left - prev.getBoundingClientRect().right, right:next.getBoundingClientRect().left - mod.getBoundingClientRect().right, text:box.textContent};
          });
          assert.doesNotMatch(mathBox.text, /bmod/);
          assert.ok(mathBox.gapAbove >= 30 && mathBox.gapBelow >= 30, JSON.stringify(mathBox));
          assert.ok(mathBox.boxH >= 30, JSON.stringify(mathBox));
          assert.ok(mathBox.left >= 3 && mathBox.right >= 3, JSON.stringify(mathBox));
          await frame.click('button:not(.seg-opt)');
          await frame.waitForFunction(() => document.body.textContent.includes('Count: 1'));
          await scheme(page, initial === 'light' ? 'dark' : 'light');
          await page.waitForFunction(old => getComputedStyle(document.body).backgroundColor !== old, {timeout:3000}, body1.bg);
          await frame.waitForFunction(old => getComputedStyle(document.querySelector('.box')).backgroundColor !== old, {timeout:3000}, card1.bg);
          const body2 = await appearance(page, 'body'), card2 = await appearance(frame, '.box p');
          readable(body2, 'switched body'); readable(card2, 'switched card');
          assert.notEqual(body1.bg, body2.bg, 'body background changes');
          assert.notEqual(card1.bg, card2.bg, 'semantic surface changes');
          assert.match(await frame.$eval('body', e => e.textContent), /Count: 1/, 'state survives theme switch');
          if (initial === 'light') {
            await frame.hover('button.seg-opt:not(.on)');
            readable(await appearance(frame, 'button.seg-opt:not(.on)'), 'dark hovered segmented-control tab');
          }
          await frame.click('button:not(.seg-opt)');
          await frame.waitForFunction(() => document.body.textContent.includes('Count: 2'));
          await page.setViewport({width:320,height:700,deviceScaleFactor:1});
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'page fits mobile width');
          assert.ok(await frame.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'card fits mobile width');
          assert.deepEqual(requests, [], 'standalone page makes no network requests');
        } finally {await page.close();}
      }
    } finally {await browser.close();}
  });

  test(`standalone ${form} static fallback adapts and prints light`, {skip:!chrome && 'local Chrome not found', timeout:30000}, async () => {
    const puppeteer = require('puppeteer-core');
    const result = await runExport(raw, {html:form, maps:false});
    assert.deepEqual(result.errors, []);
    const browser = await puppeteer.launch({executablePath:chrome, headless:true, args:process.getuid?.() === 0 ? ['--no-sandbox'] : []});
    try {
      const {page, requests} = await open(browser, result.html, 'dark', false);
      try {
        const staticText = '.card-static .box p';
        assert.ok(await page.$eval(staticText, e => e.getBoundingClientRect().height > 0), 'fallback is visible without JavaScript');
        assert.equal(await page.$eval('.card-static .codeblk code', e => getComputedStyle(e).paddingTop), '0px');
        const dark = await appearance(page, staticText);
        readable(dark, 'dark fallback');
        await scheme(page, 'light');
        assert.equal(await page.$eval('.card-static .codeblk code', e => getComputedStyle(e).backgroundColor), 'rgba(0, 0, 0, 0)');
        const light = await appearance(page, staticText);
        readable(light, 'light fallback');
        assert.notEqual(dark.bg, light.bg, 'static semantic surface adapts');
        await scheme(page, 'dark');
        await page.emulateMediaType('print');
        const printedBody = await appearance(page, 'body'), printedCard = await appearance(page, staticText);
        assert.ok(await page.$eval(staticText, e => e.getBoundingClientRect().height > 0), 'fallback is visible in print');
        readable(printedBody, 'print body'); readable(printedCard, 'print fallback');
        assert.ok(luminance(printedBody.bg) > 0.7, 'print background is light even in dark mode');
        assert.ok(luminance(printedCard.bg) > 0.7, 'printed card surface is light');
        assert.deepEqual(requests, [], 'fallback makes no network requests');
      } finally {await page.close();}
    } finally {await browser.close();}
  });
}

test('only semantic card colors become theme variables',()=>{
  const node=background=>({type:'box',props:{background,border:{size:1,color:'#123456'}},children:['Example']});
  const semantic=render.toHtml(node('surface'),{live:true,theme:true});
  const custom=render.toHtml(node('#abcdef'),{live:true,theme:true});
  const snapshot=render.toHtml(node('surface'));
  assert.match(semantic,/background:var\(--dil-bg-surface,#f3f3f3\)/);
  assert.match(custom,/background:#abcdef/);assert.match(custom,/border:1px solid #123456/);
  assert.match(snapshot,/background:#f3f3f3/);assert.doesNotMatch(snapshot,/--dil-/);
  assert.doesNotMatch(render.toHtml(node('red;display:none'),{live:true,theme:true}),/display:none/);
});

test('generated charts adapt labels and preserve explicit series colors', {skip:!chrome && 'local Chrome not found', timeout:30000}, async () => {
  const n=(type,props,...children)=>({type,props,children}),data=[{name:'A',a:3,b:4},{name:'B',a:5,b:6}];
  const tree=n('card',{},n('chart',{data,xAxis:'name',series:[{dataKey:'a'},{dataKey:'b',color:'#123456'}]}),n('pie-chart',{data,xAxis:'name',series:[{dataKey:'a'}]}));
  const html=`<!doctype html><style>${render.CARD_CSS}\n${render.LIVE_CSS}\n${render.HTML_THEME_CSS}</style><div class="dil-root live">${render.toHtml(tree,{live:true,theme:true})}</div>`;
  const browser=await require('puppeteer-core').launch({executablePath:chrome,headless:true,args:process.getuid?.()===0?['--no-sandbox']:[]});
  try {
    const {page,requests}=await open(browser,html,'light');
    try {
      const read=()=>page.evaluate(()=>[...document.querySelectorAll('.card > svg')].map(svg=>({text:getComputedStyle(svg.querySelector('text')).fill,grid:svg.querySelector('line')&&getComputedStyle(svg.querySelector('line')).stroke,custom:svg.querySelector('[fill="#123456"]')&&getComputedStyle(svg.querySelector('[fill="#123456"]')).fill,series:getComputedStyle(svg.querySelector('rect[fill^="var("]')).fill})));
      const light=await read();assert.equal(light.length,2);assert.equal(light[0].custom,'rgb(18, 52, 86)');
      await scheme(page,'dark');const dark=await read();
      for(let i=0;i<2;i++){assert.notEqual(dark[i].text,light[i].text);assert.notEqual(dark[i].series,light[i].series);}
      assert.notEqual(dark[0].grid,light[0].grid);assert.equal(dark[0].custom,light[0].custom);
      await page.emulateMediaType('print');const print=await read();assert.equal(print[0].text,light[0].text);assert.equal(print[0].series,light[0].series);
      assert.deepEqual(requests,[]);
    } finally {await page.close();}
    // Non-HTML card rendering feeds white-background PNG/PDF snapshots and stays light.
    const snapshot=`<!doctype html><style>${render.CARD_CSS}</style><div class="dil-root">${render.toHtml(tree)}</div>`;
    const {page:plain,requests:plainRequests}=await open(browser,snapshot,'dark');
    try {
      const get=()=>plain.$eval('.dil-root',e=>({bg:getComputedStyle(e).backgroundColor,fg:getComputedStyle(e).color,chart:getComputedStyle(e.querySelector('svg text')).fill}));
      const dark=await get();await scheme(plain,'light');assert.deepEqual(await get(),dark);readable(dark,'snapshot');assert.deepEqual(plainRequests,[]);
    } finally {await plain.close();}
  } finally {await browser.close();}
});

test('maps stay offline until requested and images are not recolored', {skip:!chrome && 'local Chrome not found', timeout:30000}, async()=>{
  const refs=[{type:'client_defined_widget',category:'map',data:{points:[{name:'Sample place',latitude:40.75,longitude:-73.83}]}}];
  const dil={code:'DIL.render(__dil.jsx(()=>__dil.jsx(__dil.Fragment,null,__dil.jsx("text",null,"Places"),__dil.jsx("__chatgptClientDefinedWidget",{invocationId:"w"}))))',constants:{},requiredComponents:[],clientDefinedWidgets:{w:{status:'resolved',refIndex:0}},appData:{},fallbackMarkdown:'Places'};
  const chat={conversation_id:'map',title:'Map',current_node:'m',mapping:{u:{parent:null,children:['m'],message:{id:'u',author:{role:'user'},content:{content_type:'text',parts:['Show places']}}},m:{parent:'u',children:[],message:{id:'m',author:{role:'assistant'},content:{content_type:'text',parts:['Places']},metadata:{model_dil_v2:dil,content_references:refs}}}}};
  const result=await runExport(chat,{html:'single',maps:true});assert.deepEqual(result.errors,[]);
  const browser=await require('puppeteer-core').launch({executablePath:chrome,headless:true,args:process.getuid?.()===0?['--no-sandbox']:[]});
  try{
    const page=await browser.newPage(),requests=[];await page.setRequestInterception(true);
    page.on('request',r=>{if(/^(data:|about:|blob:)/.test(r.url()))return r.continue();requests.push(r.url());return r.respond({status:200,contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"><rect width="1" height="1" fill="red"/></svg>'});});
    await scheme(page,'light');await page.setContent(result.html,{waitUntil:'load'});
    const image=await page.evaluate(()=>{const i=document.createElement('img');i.id='theme-image';i.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"><rect width="1" height="1" fill="red"/></svg>');document.querySelector('main').append(i);return i.src;});
    await page.waitForFunction(()=>document.querySelector('#theme-image')?.naturalWidth>0);
    const pixels=()=>page.$eval('#theme-image',i=>{const c=document.createElement('canvas');c.width=c.height=1;c.getContext('2d').drawImage(i,0,0);return {src:i.src,filter:getComputedStyle(i).filter,pixel:[...c.getContext('2d').getImageData(0,0,1,1).data]};});
    const light=await pixels();await scheme(page,'dark');assert.deepEqual(await pixels(),light);assert.equal(light.src,image);assert.equal(light.filter,'none');assert.deepEqual(requests,[]);
    await page.click('.map-load');await page.waitForSelector('.map-pin span');
    const pin=await page.$eval('.map-pin span',e=>({fg:getComputedStyle(e).color,bg:getComputedStyle(e).backgroundColor}));readable(pin,'map pin');
    assert.ok(requests.length>0);assert.ok(requests.every(u=>new URL(u).hostname==='tile.openstreetmap.org'));
    await page.close();
  } finally {await browser.close();}
});

test('PNG card snapshots remain light in either system appearance', {skip:!chrome && 'local Chrome not found', timeout:30000}, async()=>{
  const tree={type:'card',props:{},children:[{type:'box',props:{background:'surface',padding:3},children:[{type:'text',props:{},children:['Snapshot']}]},{type:'chart',props:{data:[{name:'A',value:3},{name:'B',value:5}],xAxis:'name',series:[{dataKey:'value'}]},children:[]}]};
  const browser=await require('puppeteer-core').launch({executablePath:chrome,headless:true,args:process.getuid?.()===0?['--no-sandbox']:[]});
  try{
    const {page,requests}=await open(browser,'<!doctype html><body></body>','light');
    try{
      await page.evaluate(source=>(0,eval)(source),render.source());
      const capture=()=>page.evaluate(async tree=>Array.from(new Uint8Array((await globalThis.ChatExportDilRender.snapshotPng(tree,document,{scale:1})).png)),tree);
      const light=await capture();await scheme(page,'dark');const dark=await capture();
      assert.deepEqual(dark,light,'the PNG pixels and encoding do not change with system appearance');assert.deepEqual(requests,[]);
    } finally {await page.close();}
  } finally {await browser.close();}
});

test('nested card apps receive the export theme only when requested',()=>{
  const {JSDOM}=require('../scripts/i18n-env.cjs'),code='DIL.render(__dil.jsx("card",null,__dil.jsx("__chatgptClientDefinedWidget",{invocationId:"w1"})))';
  const block={id:'w1',title:'App',content:'<div>Example</div>'};
  for(const theme of [false,true]){
    const dom=new JSDOM('<!doctype html><div id="root"></div>',{runScripts:'outside-only'});dom.window.eval(render.source());
    dom.window.ChatExportDilRender.mountLive({frame:0,card:0,theme,dil:{code,constants:{}},blocks:{w1:block}},dom.window.document,{postMessage(){}});
    const src=dom.window.document.querySelector('iframe.ab-frame').getAttribute('srcdoc');
    assert.equal(src.includes('--viz-bg:#0e0e0e'),theme);dom.window.close();
  }
});

test('embedded app defaults follow appearance without overriding authored tokens', {skip:!chrome && 'local Chrome not found', timeout:30000}, async () => {
  const block={id:'theme',title:'Theme demo',content:'<style>:root{--viz-accent:#123456}</style><div id="probe" style="background:var(--viz-card);color:var(--viz-text);border:1px solid var(--viz-accent)">App content</div>'};
  const app=render.appBlockFrame(block,undefined,true),capture=render.appBlockCaptureHtml(block,'test');
  assert.doesNotMatch(capture,/--viz-bg:#0e0e0e/, 'preview capture keeps light defaults');
  const headless={...block,content:'<html><body><div>Example</div></body></html>'};
  assert.match(render.appBlockFrameHtml(headless,true),/<head>[\s\S]*data-exporter="tailwind-lite"/);
  assert.doesNotMatch(render.standaloneHtml(headless),/data-exporter="tailwind-lite"/, 'capture and other existing callers stay unchanged');
  const browser=await require('puppeteer-core').launch({executablePath:chrome,headless:true,args:process.getuid?.()===0?['--no-sandbox']:[]});
  try {
    const {page,requests}=await open(browser,'<!doctype html><style>html{color-scheme:light dark}</style><div id="direct"></div><iframe id="outer" sandbox="allow-scripts"></iframe>','light');
    try {
      await page.evaluate(app=>{document.querySelector('#direct').innerHTML=app;document.querySelector('#outer').srcdoc='<!doctype html><style>html{color-scheme:light dark}</style>'+app;},app);
      const direct=await (await page.$('#direct iframe')).contentFrame(),outer=await (await page.$('#outer')).contentFrame();
      await outer.waitForSelector('iframe');const nested=await (await outer.$('iframe')).contentFrame();
      for(const frame of [direct,nested])await frame.waitForSelector('#probe');
      const get=frame=>frame.$eval('#probe',e=>({bg:getComputedStyle(e).backgroundColor,fg:getComputedStyle(e).color,border:getComputedStyle(e).borderTopColor}));
      const light=await Promise.all([direct,nested].map(get));await scheme(page,'dark');
      for(let i=0;i<2;i++){const dark=await get([direct,nested][i]);assert.notEqual(dark.bg,light[i].bg);assert.notEqual(dark.fg,light[i].fg);assert.equal(dark.border,'rgb(18, 52, 86)');readable(dark,'AppBlock');}
      assert.deepEqual(requests,[]);
    } finally {await page.close();}
  } finally {await browser.close();}
});
