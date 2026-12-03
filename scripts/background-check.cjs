// Exports ChatGPT animations from a tab in the background, in a real Chrome: something jsdom cannot
// show, since only a real Chrome stops drawing a tab that is not in front. Like panel-check.cjs it loads
// this checkout's extension into a fresh, temporary profile and answers chatgpt.com from a made-up chat
// (three animations drawn on the page), so no ChatGPT login is needed:
//   node scripts/background-check.cjs [outDir]
// Exports in front: from the end, searched upward; from the top, searched downward (a preview is not
// taken; the chat is put back where it was each time); 跳过 in a long chat; a preview that never ends
// (waited for once, the skip still offered); another chat opened during the search (it stops, nothing
// more is scrolled, no file); a picture the search went past, found by one more way down from the top
// of the chat (no turn known on the screen there). Then three with another tab in front:
//   - nobody answers the card: it gives up after 8 seconds, the links go to the place in the chat, and
//     each animation not on the page (not scrolled to, in the background) is a placeholder with its
//     name; no amber card;
//   - 截不到图时 只放名字: no pictures, no placeholders;
//   - 原生演示截图 不要: nothing searched for, no warnings.
// Exit code 1 if a check fails.
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const puppeteer = require('puppeteer-core');
const JSZip = require('../extension/jszip.min.js');
const root = path.join(__dirname, '..');
const out = path.resolve(process.argv[2] || path.join(root, 'tmp/background-check'));
const executablePath = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(p => p && fs.existsSync(p));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const failures = [];const check = (ok, what) => {console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);if (!ok) failures.push(what);};

// A chat with three ready-made animations in two answers, as ChatGPT's data holds them.
const KINDS = [['m1', 'OHMS_LAW', 'Explains voltage, current, and resistance.'], ['m1', 'HOOKES_LAW', 'Shows spring force as a function of displacement.'], ['m2', 'NEWTON_SECOND_LAW', 'Shows force, mass and acceleration.']];
const ref = (kind, text) => ({type:'client_defined_widget', category:'learning_block', matched_text:text, start_idx:0, end_idx:text.length, safe_urls:[], refs:[], alt:null, prompt_text:null,
  data:{content:'\\text{了解更多}', content_type:'placeholder', content_is_placeholder:true, matched_type:kind, server_learning_block_version:3, thumbnail_asset_key:`${kind.toLowerCase()}-v2`, widget_type:'learning_viz', locale:'zh-CN', source:'CHATGPT_MATH_BLOCK_RENDER_SOURCE_GENUI_LEARNING_BLOCK'}});
const id = 'background-check', title = '后台导出检查';
const say = (mid, parent, role, text, refs = []) => ({parent, children:[], message:{id:mid, create_time:1790000000, author:{role}, recipient:'all', content:{content_type:'text', parts:[text]}, metadata:{content_references:refs}}});
const refs = m => KINDS.filter(k => k[0] === m).map(([, kind, text]) => ref(kind, text));
const raw = {conversation_id:id, title, current_node:'m2', mapping:{
  q1:say('q1', null, 'user', '讲讲欧姆定律和胡克定律'), m1:say('m1', 'q1', 'assistant', `欧姆定律：\n\n${KINDS[0][2]}\n\n胡克定律：\n\n${KINDS[1][2]}`, refs('m1')),
  q2:say('q2', 'm1', 'user', '牛顿第二定律呢'), m2:say('m2', 'q2', 'assistant', `牛顿第二定律：\n\n${KINDS[2][2]}`, refs('m2'))}};
// The same chat with a file the second answer links (as the code interpreter writes one), for 1f.
const rawWithFile = JSON.parse(JSON.stringify(raw));rawWithFile.mapping.m2.message.content.parts[0] += '\n\n[数据.csv](sandbox:/mnt/data/data.csv)';
let withFile = false;
// The page: each turn as ChatGPT marks it, each animation drawn as a box (a real Chrome can copy it).
const block = kind => `<div data-learning-block="true" data-conversation-learning-type="${kind}" style="border:1px solid #cfd8d1;border-radius:14px;padding:18px;margin:12px 0;background:#f6f8f6"><b>${kind}</b><div style="height:60px;margin-top:8px;border-radius:8px;background:linear-gradient(90deg,#7D8F80,#c9d6cb)"></div></div>`;
// As ChatGPT first shows one: a preview (its formula only), marked as pending, smaller than the animation.
const preview = kind => `<div data-learning-block="true" data-conversation-learning-type="${kind}" style="border:1px solid #cfd8d1;border-radius:14px;padding:18px;margin:12px 0;background:#f6f8f6"><span data-learning-block-pending="true"><b>${kind}</b></span></div>`;
const turn = (mid, role, inner) => `<div data-turn-key="t-${mid}" data-chatgpt-search-message-ids="${mid}"><div data-message-id="${mid}" data-chatgpt-selection-message-id="${mid}" class="${role}">${inner}</div></div>`;
// Like ChatGPT, only the turns near the screen are on the page: the first answer, far above, is put in
// when the chat is scrolled near it (as a reader would), so its two animations need the chat scrolled.
// The chat opens at its end.
const lastTurn = turn('m2', 'assistant', `<p>牛顿第二定律：</p>${block('NEWTON_SECOND_LAW')}`);
const chatPage = () => `<!doctype html><html class="light"><head><meta charset="utf-8"><title>${title}</title><style>
body{margin:0;font:15px/1.6 system-ui;background:#fff;color:#0d0d0d}main{height:100vh;overflow-y:auto}.col{max-width:760px;margin:0 auto;padding:24px 24px 160px}
.user{background:#f4f4f4;border-radius:18px;padding:10px 16px;margin:16px 0 16px auto;max-width:70%}.gap{height:2400px;border-left:3px dotted #ddd;margin:12px 0}
form{position:fixed;bottom:28px;left:calc((100vw - 768px) / 2);width:768px}[data-composer-body]{border:1px solid #ccc;border-radius:28px;padding:13px 20px;background:#fff}
</style></head><body><main id="chat"><div class="col">
${turn('q1', 'user', '讲讲欧姆定律和胡克定律')}<div id="far" data-virtualized-turn="" style="height:420px"></div><div class="gap"></div>
${turn('q2', 'user', '牛顿第二定律呢')}${lastTurn}
</div></main><form data-chatgpt-composer=""><div data-composer-body=""><div contenteditable="true" role="textbox" data-composer-markdown="" aria-label="Ask ChatGPT">询问任何问题</div></div></form>
<script>const chat=document.getElementById('chat');chat.scrollTop=chat.scrollHeight;
chat.addEventListener('scroll',()=>{const far=document.getElementById('far');if(!far)return;const r=far.getBoundingClientRect();
  if(r.bottom>-200&&r.top<innerHeight+200)far.outerHTML=${JSON.stringify(turn('m1', 'assistant', `<p>欧姆定律：</p>${block('OHMS_LAW')}<p>胡克定律：</p>${block('HOOKES_LAW')}`))};});</script></body></html>`;

(async () => {
  if (!executablePath) throw Error('Chrome not found; set CHROME_PATH');
  require('./out-dir.cjs')(out, {fallback:!process.argv[2]});fs.mkdirSync(path.join(out, 'downloads'), {recursive:true});
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'background-check-')), downloads = path.join(out, 'downloads');
  fs.mkdirSync(path.join(profile, 'Default'), {recursive:true});
  fs.writeFileSync(path.join(profile, 'Default', 'Preferences'), JSON.stringify({download:{default_directory:downloads, prompt_for_download:false}}));
  const browser = await puppeteer.launch({executablePath, headless:true, pipe:true, userDataDir:profile, enableExtensions:[path.join(root, 'extension')], args:['--window-size=1440,900', '--lang=zh-CN'], defaultViewport:{width:1440, height:900}});
  try {
    const sw = await (await browser.waitForTarget(t => t.type() === 'service_worker' && t.url().endsWith('/background.js'), {timeout:15000})).worker();
    const downloaded = () => fs.readdirSync(downloads).filter(f => !/\.(crdownload|tmp)$/.test(f)).map(f => [f, fs.statSync(path.join(downloads, f)).mtimeMs]).sort((a, b) => a[1] - b[1]).map(([f]) => f);
    const nextZip = async n => {for (let i = 0; i < 240 && downloaded().length < n; i++) await sleep(250);const f = downloaded()[n - 1];
      if (!f) return null;const zip = await JSZip.loadAsync(fs.readFileSync(path.join(downloads, f)));const md = await zip.file('conversation.md')?.async('string') || '';
      const assets = Object.keys(zip.files).filter(n => /^assets\/learning-/.test(n));
      const svgs = await Promise.all(assets.filter(n => n.endsWith('.svg')).map(n => zip.file(n).async('string')));
      const manifest = zip.file('manifest.json') ? JSON.parse(await zip.file('manifest.json').async('string')) : {};
      // Each picture's height in pixels (from its PNG header).
      const heights = Object.fromEntries(await Promise.all(assets.filter(n => n.endsWith('.png')).map(async n => [n, (await zip.file(n).async('nodebuffer')).readUInt32BE(20)])));
      return {name:f, md, assets, svgs, heights, warnings:manifest.warnings || []};};
    const posts = [];
    const page = await browser.newPage();await page.setRequestInterception(true);
    page.on('request', r => {const u = new URL(r.url());
      if (u.host !== 'chatgpt.com') return r.continue();
      const json = body => r.respond({status:200, contentType:'application/json', body:JSON.stringify(body)});
      if (u.pathname === '/api/auth/session') return json({accessToken:'t'});
      if (u.pathname === '/backend-api/share/post') {posts.push(r.postData());return json({post:{permalink:`https://chatgpt.com/s/w_check${posts.length}`}});}
      // 1f: the answer links a file the export downloads first, slowly (3 s).
      if (u.pathname.includes('/interpreter/download')) return void setTimeout(() => json({}), 3000);
      if (u.pathname.startsWith('/backend-api/conversation/')) return json(withFile ? rawWithFile : raw);
      if (u.pathname.startsWith('/backend-api/')) return json({});
      return r.respond({status:200, contentType:'text/html; charset=utf-8', body:chatPage()});});
    const errors = [];page.on('pageerror', e => errors.push(e.message));
    // ZIP, with 附带调试数据 on so the warnings can be read from manifest.json.
    await sw.evaluate(() => chrome.storage.local.set({exportKind:'zip', htmlManifest:true, uiFolder:true}));
    await page.goto(`https://chatgpt.com/c/${id}`);await page.waitForSelector('[data-archive-owned="fast-text-dock"]', {timeout:10000});await sleep(1500);
    const openEditor = async () => {
      await page.waitForFunction(() => {const panel=document.querySelector('[data-archive-owned="fast-text-dock"]'),dock=panel?.shadowRoot?.getElementById('dock');return !!panel&&!panel.hidden&&!!dock&&!dock.classList.contains('busy');},{polling:100,timeout:30000});
      await page.evaluate(() => {
        document.querySelector('[data-archive-owned="editor-workbench"]')?.shadowRoot.querySelector('[data-action="close"]')?.click();
        const side=document.querySelector('[data-archive-owned="fast-text"]');
        if(side.hidden)document.querySelector('[data-archive-owned="fast-text-dock"]').shadowRoot.getElementById('dSelect').click();
      });
      await page.waitForFunction(()=>{const s=document.querySelector('[data-archive-owned="fast-text"]')?.shadowRoot;return s?.querySelector('#list input')&&!s.querySelector('#export')?.disabled;},{timeout:30000});
      await page.evaluate(()=>document.querySelector('[data-archive-owned="fast-text"]').shadowRoot.getElementById('export').click());
    };
    let editorScreenshotSaved=false;
    const chooseZip = async () => {
      await page.waitForFunction(() => !!document.querySelector('[data-archive-owned="editor-workbench"]')?.shadowRoot?.querySelector('[data-action="export-toggle"]'), {polling:100,timeout:30000});
      if(!editorScreenshotSaved){await page.waitForFunction(()=>{const s=document.querySelector('[data-archive-owned="editor-workbench"]')?.shadowRoot;return !!s?.querySelector('#frame')?.srcdoc&&!s.querySelector('#preview-status')?.textContent;},{timeout:6000}).catch(()=>{});await page.screenshot({path:path.join(out,'editor-workbench.png'),fullPage:false});editorScreenshotSaved=true;}
      await page.evaluate(() => {
        const s=document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot;
        s.querySelector('[data-action="export-toggle"]').click();
        s.querySelector('[data-action="export-kind"][data-kind="zip"]').click();
      });
    };
    const exportNow = async () => {await openEditor();await chooseZip();};
    // Settings reach the page a moment after they are stored: the export waits for that. In a tab in
    // the background Chrome slows the page's timers down, so 1 second was sometimes not enough (11-28).
    const settings = async values => {await sw.evaluate(v => chrome.storage.local.set(v), values);await sleep(3000);};
    // What the cards in the page show while it waits: every distinct one, and whether an amber one ever showed.
    const watchCards = () => page.evaluate(() => {window.__cards = [];window.__warn = false;clearInterval(window.__watch);
      window.__watch = setInterval(() => {const nt = document.querySelector('[data-archive-owned="fast-text-ask"]')?.shadowRoot?.querySelector('.nt');
        if (nt?.classList.contains('warn')) window.__warn = true;const s = nt ? `${[...nt.classList].filter(c => c !== 'nt' && c !== 'on' && c !== 'dark').join(' ')}: ${nt.textContent.trim()}` : '';
        if (s && window.__cards.at(-1) !== s) window.__cards.push(s);}, 100);});
    const cards = () => page.evaluate(() => ({cards:window.__cards, warn:window.__warn}));

    // 1. In front, not asked, links to the place: three pictures.
    await settings({learningAsk:false, learningLink:'locate', learningShot:'on', learningMiss:'placeholder'});
    check(await page.evaluate(() => document.visibilityState) === 'visible', 'the chat is in front for the first export');
    await openEditor();
    await page.waitForFunction(()=>!!document.querySelector('[data-archive-owned="editor-workbench"]')?.shadowRoot?.querySelector('#frame')?.srcdoc,{polling:100,timeout:30000});
    const selectMessage=id=>page.evaluate(id=>document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot.querySelector('[data-action="message-select"][data-message-id="'+id+'"]').click(),id);
    await selectMessage('m2');await sleep(300);
    check(await page.evaluate(()=>document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot.querySelector('.message.active')?.dataset.messageId)==='m2','editor: selecting the last message stays selected when preview scrolling is clamped');
    await selectMessage('q1');
    const editMarker='Please include a worked example.';
    await page.evaluate(marker=>{const editor=document.querySelector('[data-archive-owned="editor-workbench"]').shadowRoot.querySelector('#blocks textarea');editor.value+=' '+marker;editor.dispatchEvent(new Event('input',{bubbles:true}));},editMarker);
    check(await page.waitForFunction(marker=>document.querySelector('[data-archive-owned="editor-workbench"]')?.shadowRoot?.querySelector('#frame')?.srcdoc.includes(marker),{polling:100,timeout:10000},editMarker).then(()=>true,()=>false),'editor: editing text refreshes the actual HTML preview');
    await chooseZip();const front = await nextZip(1);
    check(!!front&&front.md.includes(editMarker),'editor: the ZIP contains the edited text');
    check(!!front, `in front: the ZIP is downloaded (${front?.name})`);
    if (front) {check(front.assets.filter(n => n.endsWith('.png')).length === 3 && !front.svgs.length, `in front: three pictures, no placeholder (${front.assets.join(', ')})`);
      check((front.md.match(/#cx-anim=/g) || []).length === 3, 'in front: three links to the place in the chat');}
    check(await page.evaluate(() => {const c = document.getElementById('chat');return c.scrollHeight - c.scrollTop - c.clientHeight < 8;}), 'in front: the chat is back at its end afterwards');

    // 1b. In front, read from the top, the last answer taken off the page (as ChatGPT does far from the
    // screen): it is searched for downward, and the chat is back at the top afterwards. It comes in
    // with its animation as a preview, drawn 0.6 s later (ChatGPT: about 0.5 s): the animation is taken,
    // not the preview.
    const full = block('NEWTON_SECOND_LAW');
    await page.evaluate((t, full) => {const chat = document.getElementById('chat');chat.scrollTop = 0;
      document.querySelector('[data-turn-key="t-m2"]').outerHTML = '<div id="far2" data-virtualized-turn="" style="height:300px"></div>';
      chat.addEventListener('scroll', () => {const far = document.getElementById('far2');if (!far) return;const r = far.getBoundingClientRect();
        if (r.bottom > -200 && r.top < innerHeight + 200) {far.outerHTML = t;setTimeout(() => {document.querySelector('[data-turn-key="t-m2"] [data-learning-block]').outerHTML = full;}, 600);}});},
    lastTurn.replace(full, preview('NEWTON_SECOND_LAW')), full);
    await sleep(500);check(await page.evaluate(() => !!document.getElementById('far2') && document.getElementById('chat').scrollTop === 0), 'from the top: the last answer is not on the page');
    await exportNow();const fromTop = await nextZip(2);
    check(!!fromTop && fromTop.assets.filter(n => n.endsWith('.png')).length === 3 && !fromTop.svgs.length, `from the top: three pictures, the last one found below (${fromTop?.assets.join(', ')})`);
    // The animation's box is 60 px taller than the preview: at twice the size, over 200 px high.
    const newton = fromTop?.heights['assets/learning-m2-1.png'];
    check(newton > 200, `from the top: the last one is the animation, not its preview (${newton} px high)`);
    check(await page.evaluate(() => document.getElementById('chat').scrollTop < 8 && !document.getElementById('far2')), 'from the top: the chat is back at the top afterwards');

    // 1c. 跳过: the first answer never comes onto the page and the chat is long, so the search goes on;
    // the search card shows from the start, and its 跳过 after 2 seconds. Skipped: the two missing are placeholders (截图失败时),
    // the file warns of neither, and the chat is back at its end.
    await page.goto(`https://chatgpt.com/c/${id}`);await page.waitForSelector('[data-archive-owned="fast-text-dock"]', {timeout:10000});await sleep(1500);
    await page.evaluate(() => {document.getElementById('far').removeAttribute('id');document.querySelector('.gap').style.height = '9000px';const c = document.getElementById('chat');c.scrollTop = c.scrollHeight;});
    await sleep(300);const skipStart = Date.now();await openEditor();
    const offered = await page.waitForFunction(() => document.querySelector('[data-archive-owned="fast-text-skip"]')?.shadowRoot?.querySelector('.nt.on [data-a="skip"]:not([hidden])'), {timeout:15000}).then(() => Date.now() - skipStart, () => 0);
    check(offered >= 2000, `跳过: the card offering it shows once the search has taken 2 seconds (${(offered / 1000).toFixed(1)} s)`);
    const offerText = await page.evaluate(() => document.querySelector('[data-archive-owned="fast-text-skip"]')?.shadowRoot?.querySelector('.nt')?.textContent.trim() || '');
    check(/正在找原生演示截图 1\/3/.test(offerText) && /跳过/.test(offerText), `跳过: it says how many are found (${offerText})`);
    await page.evaluate(() => document.querySelector('[data-archive-owned="fast-text-skip"]').shadowRoot.querySelector('[data-a="skip"]').click());
    await chooseZip();const skippedZip = await nextZip(3);
    check(!!skippedZip && skippedZip.assets.filter(n => n.endsWith('.png')).length === 1 && skippedZip.svgs.length === 2, `跳过: the one found is a picture, the two skipped are placeholders (${skippedZip?.assets.join(', ')})`);
    check(!!skippedZip && !skippedZip.warnings.some(w => /^m1:/.test(w)), `跳过: the file warns of neither skipped one (${skippedZip?.warnings.join(' | ')})`);
    check(await page.evaluate(() => {const c = document.getElementById('chat');return c.scrollHeight - c.scrollTop - c.clientHeight < 8 && !document.querySelector('[data-archive-owned="fast-text-skip"]')?.shadowRoot?.querySelector('.nt.on');}), '跳过: the chat is back at its end, and the card has gone (or is fading out)');

    // A long chat as in 1c, opened again and made long, the first answer never coming onto the page.
    const longChat = async () => {await page.goto(`https://chatgpt.com/c/${id}`);await page.waitForSelector('[data-archive-owned="fast-text-dock"]', {timeout:10000});await sleep(1500);
      await page.evaluate(() => {document.getElementById('far').removeAttribute('id');document.querySelector('.gap').style.height = '9000px';const c = document.getElementById('chat');c.scrollTop = c.scrollHeight;});await sleep(300);};
    const skipShown = () => page.waitForFunction(() => document.querySelector('[data-archive-owned="fast-text-skip"]')?.shadowRoot?.querySelector('.nt.on [data-a="skip"]:not([hidden])'), {timeout:20000, polling:100});

    // 1d. The animation on the screen stays a preview, and ChatGPT puts it in a new element
    // every second: it is waited for 3 s in all, and the skip comes 2 s into the
    // scrolling (6.6 s when it was waited for twice; never when each new element was waited for anew).
    await longChat();
    await page.evaluate(() => {const again = () => {const b = document.querySelector('[data-turn-key="t-m2"] [data-learning-block]');if (!b) return;
      const fresh = b.cloneNode(true);if (!fresh.querySelector('[data-learning-block-pending]')) fresh.insertAdjacentHTML('afterbegin', '<span data-learning-block-pending="true"></span>');b.replaceWith(fresh);};
      again();window.__again = setInterval(again, 1000);});
    let skipT0 = Date.now();await openEditor();
    const offeredAfter = await skipShown().then(() => Date.now() - skipT0, () => 0);
    check(offeredAfter > 0 && offeredAfter < 5800, `a preview that never ends: the skip is offered after ${(offeredAfter / 1000).toFixed(1)} s (under 5.8)`);
    if (offeredAfter) await page.evaluate(() => document.querySelector('[data-archive-owned="fast-text-skip"]').shadowRoot.querySelector('[data-a="skip"]').click());
    if(offeredAfter)await chooseZip();const stuck = offeredAfter ? await nextZip(4) : null;
    check(!!stuck && !stuck.assets.some(n => n.endsWith('.png')) && stuck.svgs.length === 3, `a preview that never ends is not taken: three placeholders (${stuck?.assets.join(', ')})`);

    // Another chat opened, the scrolls of the chat counted from that moment (a scroll
    // in the first second, or one there and back, was not seen when two moments were compared).
    const switchAndCount = () => page.evaluate(async () => {const c = document.getElementById('chat');let scrolls = 0;c.addEventListener('scroll', () => scrolls++);
      history.pushState(null, '', '/c/another-chat');dispatchEvent(new PopStateEvent('popstate'));
      await new Promise(r => setTimeout(r, 3500));return {scrolls, card:!!document.querySelector('[data-archive-owned="fast-text-skip"]')};});

    // 1e. Another chat opened while the search scrolls: the skip card goes, the chat now
    // open is not scrolled at all, and no file comes.
    await longChat();const base = downloaded().length;skipT0 = Date.now();await openEditor();await skipShown().catch(() => {});
    const after = await switchAndCount();
    check(after.scrolls === 0 && !after.card, `another chat opened during the search: not scrolled at all, the card gone (${JSON.stringify(after)})`);
    await sleep(3000);check(downloaded().length === base, `another chat opened during the search: no file (${downloaded().length - base} more)`);

    // 1f. Another chat opened while the export downloads a file, before the search starts (the
    // search took the chat then open for the one exported, and scrolled it): not scrolled at all.
    withFile = true;await longChat();
    await openEditor();await sleep(1200);
    const early = await page.evaluate(async () => {
      const c = document.getElementById('chat');let scrolls = 0;c.addEventListener('scroll', () => scrolls++);
      history.pushState(null, '', '/c/another-chat');dispatchEvent(new PopStateEvent('popstate'));
      await new Promise(r => setTimeout(r, 6000));return {scrolls, card:!!document.querySelector('[data-archive-owned="fast-text-skip"]')};});
    withFile = false;
    check(early.scrolls === 0 && !early.card, `another chat opened while a file downloads, before the search: not scrolled at all (${JSON.stringify(early)})`);
    await sleep(2000);check(downloaded().length === base, `another chat opened before the search: no file (${downloaded().length - base} more)`);

    // 1g. Without the search attribute: the turns are known by data-message-id, and an
    // animation comes 350 ms after its turn. The search waits where a message sought is on the screen.
    await page.goto(`https://chatgpt.com/c/${id}`);await page.waitForSelector('[data-archive-owned="fast-text-dock"]', {timeout:10000});await sleep(1500);
    await page.evaluate(() => {for (const n of document.querySelectorAll('[data-chatgpt-search-message-ids]')) n.removeAttribute('data-chatgpt-search-message-ids');
      document.querySelector('.gap').style.height = '6000px';const chat = document.getElementById('chat');
      const late = new MutationObserver(() => {for (const n of document.querySelectorAll('[data-chatgpt-search-message-ids]')) n.removeAttribute('data-chatgpt-search-message-ids');
        for (const t of document.querySelectorAll('[data-turn-key="t-m1"] [data-learning-block]:not([data-late])')) {
        t.setAttribute('data-late', '');const keep = t.outerHTML;t.style.display = 'none';t.removeAttribute('data-learning-block');
        const turn = t.closest('[data-turn-key]'), seen = new IntersectionObserver(es => {if (es.some(e => e.isIntersecting)) {seen.disconnect();setTimeout(() => {t.outerHTML = keep;}, 350);}}, {root:chat});seen.observe(turn);}});
      late.observe(chat, {childList:true, subtree:true});chat.scrollTop = chat.scrollHeight;});
    await sleep(300);const bareAt = downloaded().length + 1;await exportNow();const bare = await nextZip(bareAt);
    check(!!bare && bare.assets.filter(n => n.endsWith('.png')).length === 3, `without the search attribute, animations coming late: three pictures (${bare?.assets.join(', ')})`);

    // The counts the search card shows, in order, until the export's file comes.
    const watchCounts = () => page.evaluate(() => {window.__counts = [];clearInterval(window.__countWatch);
      window.__countWatch = setInterval(() => {const n = document.querySelector('[data-archive-owned="fast-text-skip"]')?.shadowRoot?.querySelector('.nt.on .ttl')?.textContent.match(/\d+\/\d+/)?.[0];
        if (n && window.__counts.at(-1) !== n) window.__counts.push(n);}, 20);});

    // 1h. Two pictures on one screen that take a moment each (thousands of elements to copy): the card
    // counts each as it comes, 1/3 → 2/3 → 3/3 (it went 1/3 → 3/3, the whole screen at once).
    await page.goto(`https://chatgpt.com/c/${id}`);await page.waitForSelector('[data-archive-owned="fast-text-dock"]', {timeout:10000});await sleep(1500);
    await page.evaluate(() => {const chat = document.getElementById('chat');new MutationObserver(() => {for (const b of document.querySelectorAll('[data-turn-key="t-m1"] [data-learning-block]:not([data-heavy])')) {
      b.setAttribute('data-heavy', '');b.insertAdjacentHTML('beforeend', `<div>${'<span>·</span>'.repeat(6000)}</div>`);}}).observe(chat, {childList:true, subtree:true});});
    await watchCounts();const heavyAt = downloaded().length + 1;await openEditor();await chooseZip();const heavy = await nextZip(heavyAt);const counts = await page.evaluate(() => window.__counts);
    check(!!heavy && heavy.assets.filter(n => n.endsWith('.png')).length === 3 && counts.includes('2/3'), `two pictures on one screen: the card counts each (${counts.join(' → ')})`);

    // 1i. The search ends with pictures still missing (the first answer never comes): 跳过 goes from the
    // card at once, while it still shows the count, and clicking it then does nothing, so the file says
    // why the two are missing (it stayed 0.4 s, and a click then dropped the reason).
    await longChat();const endAt = downloaded().length + 1;await openEditor();
    const atEnd = await page.evaluate(async () => {const card = () => document.querySelector('[data-archive-owned="fast-text-skip"]')?.shadowRoot;
      for (let i = 0;i < 1500;i++) {await new Promise(r => setTimeout(r, 20));const b = card()?.querySelector('[data-a="skip"]');
        if (b && !b.hidden) {window.__wasShown = true;continue;}
        if (window.__wasShown && b && b.hidden) {const title = card().querySelector('.ttl').textContent;b.hidden = false;b.disabled = false;b.click();return {title};}}
      return {title:null};});
    await chooseZip();const ended = await nextZip(endAt);
    check(/\d+\/\d+/.test(atEnd.title || ''), `the search over: 跳过 goes while the card still shows the count (${atEnd.title})`);
    check(!!ended && ended.warnings.filter(w => /^m1:/.test(w)).length === 2, `the search over: a click on 跳过 then changes nothing, the file says why the two are missing (${ended?.warnings.filter(w => /^m1:/.test(w)).length})`);

    // 1j. Both ways gone and a picture still missing, the search at the top with no turn it knows on the
    // screen (only an element ChatGPT has not filled yet): the one more way goes down, toward it. Read
    // from the first answer, the last one's animation not drawn until the chat has been at its end and
    // back at the top (as when ChatGPT lays the chat out again and a jump lands past it). It went up,
    // as the screen did not say where the turns were, and missed it (GPT review, 11-29).
    await page.goto(`https://chatgpt.com/c/${id}`);await page.waitForSelector('[data-archive-owned="fast-text-dock"]', {timeout:10000});await sleep(1500);
    await page.evaluate(() => {const chat = document.getElementById('chat');document.querySelector('.col').insertAdjacentHTML('afterbegin', '<div style="height:1500px"></div>');
      const last = document.querySelector('[data-turn-key="t-m2"] [data-learning-block]'), keep = last.outerHTML;last.remove();
      chat.scrollTop = 0;document.getElementById('far')?.scrollIntoView();
      window.__wentDown = false;window.__drawnLate = false;
      chat.addEventListener('scroll', () => {if (chat.scrollHeight - chat.scrollTop - chat.clientHeight < 8) window.__wentDown = true;
        if (chat.scrollTop <= 0 && window.__wentDown && !window.__drawnLate) {window.__drawnLate = true;document.querySelector('[data-turn-key="t-m2"] [data-message-id]').insertAdjacentHTML('beforeend', keep);}});});
    await sleep(500);check(await page.evaluate(() => !!document.querySelector('[data-turn-key="t-m1"] [data-learning-block]') && !document.querySelector('[data-turn-key="t-m2"] [data-learning-block]')), 'past the end: read from the first answer, the last one not drawn');
    const pastAt = downloaded().length + 1;await exportNow();const past = await nextZip(pastAt);
    check(await page.evaluate(() => window.__drawnLate), 'past the end: the search went to the end and back to the top');
    check(!!past && past.assets.filter(n => n.endsWith('.png')).length === 3 && !past.svgs.length, `past the end: the one more way goes down from the top and finds it, three pictures (${past?.assets.join(', ')})`);

    // 2. The chat opened again (only its end on the page), another tab in front; the card asks and nobody answers.
    await settings({learningAsk:true, learningLink:'share', learningWait:'8'});
    await page.goto(`https://chatgpt.com/c/${id}`);await page.waitForSelector('[data-archive-owned="fast-text-dock"]', {timeout:10000});await sleep(1500);
    check(await page.evaluate(() => !!document.getElementById('far')), 'the first answer is not on the page');
    const other = await browser.newPage();await other.goto('about:blank');await other.bringToFront();await sleep(500);
    check(await page.evaluate(() => document.visibilityState) === 'hidden', 'with another tab in front the chat is in the background');
    await watchCards();const started = Date.now(), awayAt = downloaded().length + 1;await exportNow();
    const away = await nextZip(awayAt);const gave = await cards();
    check(!!away, `in the background: the ZIP is downloaded (${away?.name}, ${((Date.now() - started) / 1000).toFixed(1)} s)`);
    check(gave.cards.some(c => /^asking/.test(c)), 'the card asked');
    check(gave.cards.some(c => /未操作，已按「不生成」继续/.test(c) && /原生演示链接：回到原对话/.test(c)), `nobody answering, it said it went with the place link (${gave.cards.filter(c => !/^asking/.test(c)).join(' | ')})`);
    check(!gave.warn, 'no amber card');check(!posts.length, `no shared link was made (${posts.length})`);
    if (away) {check(away.svgs.length === 2 && away.svgs.every(s => /ChatGPT 原生演示：/.test(s) && !/导出时页面处于后台/.test(s)) && away.assets.filter(n => n.endsWith('.png')).length === 1, `the two animations not on the page are placeholders with their names; the one on the page is a picture (${away.assets.join(', ')})`);
      check(away.svgs.every(s => /<svg[^>]*width="720"/.test(s)), 'each placeholder is 720 wide');
      check((away.md.match(/\]\(assets\/learning-[^)]+\.svg\)/g) || []).length === 2, 'the Markdown shows the placeholders where the pictures go');
      check((away.md.match(/#cx-anim=/g) || []).length === 3, 'three links to the place in the chat');
      fs.writeFileSync(path.join(out, 'placeholder.svg'), away.svgs[0] || '');}

    // 3. In the background, 截不到图时 只放名字: neither pictures nor placeholders.
    await settings({learningAsk:false, learningLink:'locate', learningMiss:'name'});await watchCards();const namesAt = downloaded().length + 1;await exportNow();
    const names = await nextZip(namesAt);
    if (names) {check(names.assets.length === 1 && names.assets[0].endsWith('.png') && (names.md.match(/!\[ChatGPT 原生演示/g) || []).length === 1, `只放名字: only the picture taken, no placeholder (${names.assets.join(', ')})`);
      check((names.md.match(/^🎞 ChatGPT 原生演示：/gm) || []).length === 3, '只放名字: the three names are there');
      check(names.warnings.filter(w => /没存到图/.test(w)).length === 2, `只放名字: the file says two pictures are missing (${names.warnings.length} warnings)`);}
    else check(false, '只放名字: the ZIP is downloaded');

    // 4. In the background, 原生演示截图 不要: nothing searched for, and nothing said about pictures.
    await settings({learningShot:'off', learningMiss:'placeholder'});const noneAt = downloaded().length + 1;await exportNow();
    const none = await nextZip(noneAt);
    if (none) {check(!none.assets.length && !/!\[ChatGPT 原生演示/.test(none.md) && (none.md.match(/^🎞 ChatGPT 原生演示：/gm) || []).length === 3, `原生演示截图 不要: names and links only, no picture, no placeholder (${none.name}: ${none.assets.join(', ')})`);
      check(!none.warnings.some(w => /没存到图/.test(w)), '原生演示截图 不要: no warning about missing pictures');}
    else check(false, '原生演示截图 不要: the ZIP is downloaded');
    check((await cards()).warn === false, 'no amber card in any export');
    check(!errors.length, `no page errors ${errors.join(' | ')}`);
    await other.close();await sleep(1000);
  } finally {
    await browser.close();fs.rmSync(profile, {recursive:true, force:true});
  }
  console.log(failures.length ? `${failures.length} check(s) failed; files in ${out}` : `all checks passed; files in ${out}`);
  process.exit(failures.length ? 1 : 0);
})().catch(e => {console.error(e);process.exit(1);});
