// Loads this checkout's extension into a real Chrome (a fresh, temporary profile) and goes through
// the new interface on a stand-in chatgpt.com: the page and the conversation API are answered from a
// saved conversation, so no ChatGPT login is needed. It checks the buttons in each place 按钮位置 offers, the
// sidebar, the toolbar panel and the settings tab, exports once from each, and saves screenshots:
//   node scripts/panel-check.cjs [raw.json] [outDir]
// Exit code 1 if a check fails. A real, logged-in chatgpt.com still needs a look by hand.
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const puppeteer = require('puppeteer-core');
const root = path.join(__dirname, '..');
const rawPath = process.argv[2] || path.join(root, 'tests/fixtures/edge-2026-10/EDGE-01.raw.json');
const out = path.resolve(process.argv[3] || path.join(root, 'tmp/panel-check'));
const executablePath = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(p => p && fs.existsSync(p));
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==', 'base64');
// Chrome's own language, which the extension follows (auto): the checks below are written for zh-CN.
const LANG = process.env.PANEL_LANG || 'zh-CN';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const failures = [];const check = (ok, what) => {console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);if (!ok) failures.push(what);};

// A page shaped like ChatGPT's: the messages, and the input box at the bottom centre.
const chatPage = (title, dark) => `<!doctype html><html class="${dark ? 'dark' : 'light'}"><head><meta charset="utf-8"><title>${title}</title><style>
:root{--color-accent:#53b559}
body{margin:0;font:15px/1.6 system-ui;background:${dark ? '#212121' : '#fff'};color:${dark ? '#ececec' : '#0d0d0d'}}
nav{position:fixed;left:0;top:0;bottom:0;width:260px;background:${dark ? '#171717' : '#f9f9f9'};padding:12px;box-sizing:border-box}
header{position:fixed;left:260px;right:0;top:0;height:52px;display:flex;align-items:center;gap:8px;padding:0 12px;box-sizing:border-box;contain:layout style;overflow:clip}header .t{display:flex;min-width:0}header .t button{border:0;background:none;font:inherit;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}header .sp{flex:1}
main{margin-left:260px;padding:64px 0 160px}.col{max-width:760px;margin:0 auto;padding:0 24px}
.u{background:${dark ? '#303030' : '#f4f4f4'};border-radius:18px;padding:10px 16px;margin:16px 0 16px auto;max-width:70%}
form{position:fixed;bottom:28px;left:calc(260px + (100vw - 260px - 768px) / 2);width:768px}
[data-composer-body]{display:flex;align-items:center;gap:6px;border:1px solid #ccc;border-radius:28px;padding:13px 20px;background:${dark ? '#303030' : '#fff'}}
</style></head><body><nav><b>ChatGPT</b><p>${title}</p></nav><header data-app-shell-titlebar=""><div class="t"><button data-chat-title-menu="">${title}</button></div><div class="sp"></div><button data-chat-share-button="">分享</button></header><main><div class="col">
<div class="u" data-message-id="q">问题</div><div data-message-id="a">回答……</div></div></main>
<form data-chatgpt-composer=""><div data-composer-body=""><button type="button" data-composer-navigation-target="add-context">+</button><div contenteditable="true" role="textbox" data-composer-markdown="" aria-label="Ask ChatGPT">询问任何问题</div></div></form></body></html>`;

(async () => {
  if (!executablePath) throw Error('Chrome not found; set CHROME_PATH');
  const raw = JSON.parse(fs.readFileSync(rawPath, 'utf8')), id = raw.conversation_id || 'demo-chat', title = raw.title || 'ChatGPT';
  // A second chat with 11 generated pictures, for the note that one HTML file may be large.
  const manyId = 'many-pictures', many = {title:'海报', conversation_id:manyId, current_node:'b', mapping:{a:{parent:null, children:['b'], message:{id:'a', create_time:1790000000, author:{role:'user'}, content:{parts:['做海报']}}},
    b:{parent:'a', children:[], message:{id:'b', create_time:1790000000, author:{role:'assistant'}, content:{content_type:'multimodal_text', parts:['给你：', ...Array.from({length:11}, (_, i) => ({content_type:'image_asset_pointer', asset_pointer:`file-service://file-${i}`}))]}}}}};
  require('./out-dir.cjs')(out, {fallback:!process.argv[3]});fs.mkdirSync(path.join(out, 'downloads'), {recursive:true});
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'panel-check-')), downloads = path.join(out, 'downloads');
  // The profile's own download folder, so the files keep the names the extension gives them.
  fs.mkdirSync(path.join(profile, 'Default'), {recursive:true});
  fs.writeFileSync(path.join(profile, 'Default', 'Preferences'), JSON.stringify({download:{default_directory:downloads, prompt_for_download:false}}));
  const browser = await puppeteer.launch({executablePath, headless:true, pipe:true, userDataDir:profile, enableExtensions:[path.join(root, 'extension')], args:['--window-size=1440,900', `--lang=${LANG}`], defaultViewport:{width:1440, height:900}});
  try {
    const worker = await browser.waitForTarget(t => t.type() === 'service_worker' && t.url().endsWith('/background.js'), {timeout:15000});
    const extId = new URL(worker.url()).host, base = `chrome-extension://${extId}/`;
    // Finished downloads (looked up by name: they can finish in either order).
    const downloaded = () => fs.readdirSync(downloads).filter(f => !/\.(crdownload|tmp)$/.test(f)).map(f => [f, fs.statSync(path.join(downloads, f)).mtimeMs]).sort((a, b) => a[1] - b[1]).map(([f]) => f);
    const waitDownload = async n => {for (let i = 0; i < 120 && downloaded().length < n; i++) await sleep(250);return downloaded();};
    const today = require('../extension/settings.js').day();
    let dark = false;
    const page = await browser.newPage();
    await page.setRequestInterception(true);
    const serve = r => {
      const u = new URL(r.url());
      if (u.host !== 'chatgpt.com' && u.host !== 'files.example') return r.continue();
      const json = body => r.respond({status:200, contentType:'application/json', body:JSON.stringify(body)});
      if (u.pathname === '/api/auth/session') return json({accessToken:'t'});
      if (u.pathname.startsWith(`/backend-api/conversation/${manyId}`)) return json(many);
      if (u.pathname.startsWith('/backend-api/conversation/') && !u.pathname.includes('/interpreter/')) return json(raw);
      if (/^\/backend-api\/(files|conversation)\//.test(u.pathname)) return json({status:'success', download_url:'https://files.example/f.png'});
      if (u.host === 'files.example' || u.pathname.startsWith('/backend-api/')) return r.respond({status:200, contentType:'image/png', body:PNG});
      return r.respond({status:200, contentType:'text/html; charset=utf-8', body:chatPage(title, dark)});
    };
    page.on('request', serve);
    const errors = [];page.on('pageerror', e => errors.push(e.message));
    await page.goto(`https://chatgpt.com/c/${id}`);
    const dock = await page.waitForSelector('[data-archive-owned="fast-text-dock"]', {timeout:10000});
    await sleep(1200);
    const inShadow = (host, sel) => page.evaluateHandle((h, s) => document.querySelector(`[data-archive-owned="${h}"]`).shadowRoot.querySelector(s), host, sel);
    const shadowText = (host, sel) => page.evaluate((h, s) => document.querySelector(`[data-archive-owned="${h}"]`).shadowRoot.querySelector(s)?.textContent, host, sel);
    // 按钮位置 (1.5.1): in the bottom right corner (the default since 1.5.23), after the chat's title, before Share;
    // there the buttons' slot stands in ChatGPT's own row, and the buttons over it.
    const sw0 = await worker.worker(), setPos = async v => {await sw0.evaluate(v => chrome.storage.local.set({dockPos:v}), v);await sleep(1200);};
    const where = () => page.evaluate(() => {const d = document.querySelector('[data-archive-owned="fast-text-dock"]').shadowRoot.getElementById('dock'), r = d.getBoundingClientRect(), q = s => document.querySelector(s)?.getBoundingClientRect().toJSON(), slot = q('[data-archive-owned="fast-text-dock-slot"]');
      return {r:{x:r.x, y:r.y, w:r.width, h:r.height}, cls:d.className, slot:slot && {x:slot.x, y:slot.y}, slotIn:document.querySelector('[data-archive-owned="fast-text-dock-slot"]')?.parentElement?.tagName, title:q('[data-chat-title-menu]'), share:q('[data-chat-share-button]'), plus:q('[data-composer-navigation-target]'), form:q('[data-composer-body]'), cut:(e => !!e && e.scrollWidth > e.clientWidth + 1)(document.querySelector('[data-chat-title-menu]'))};});
    let w = await where();
    check(/round/.test(w.cls) && !w.slot && w.r.x >= w.form.right + 8, `by default two round icons in the bottom right corner (${JSON.stringify(w.r)})`);
    // The card 「选择」和「导出」在这里 (1.5.23): the first time in the default place, again after each change of place, always in
    // the window, off the buttons and beside them; put away for that place only.
    const card = () => page.evaluate(() => {const R = document.querySelector('[data-archive-owned="fast-text-dock"]').shadowRoot, m = R.getElementById('moved'), d = R.getElementById('dock').getBoundingClientRect(), r = m.getBoundingClientRect();
      if (m.hidden) return null;const down = R.getElementById('dock').classList.contains('down'), gap = Math.round(down ? r.top - d.bottom : d.top - r.bottom);
      return {box:[r.left, r.top, r.right, r.bottom].map(Math.round), gap, down, ring:R.getElementById('dock').classList.contains('ring'), ok:gap === 12 && r.left >= 8 && r.right <= innerWidth - 7 && r.top >= 0 && r.bottom <= innerHeight && r.left < d.right && r.right > d.left && (down || Math.abs(r.right - Math.min(d.right, innerWidth - 8)) <= 1)};});
    const pressOk = () => page.evaluate(() => document.querySelector('[data-archive-owned="fast-text-dock"]').shadowRoot.getElementById('movedOk').click());
    for (const p of ['corner', 'title', 'share', 'corner']) {
      await setPos(p);const seen = [];
      for (const width of [1440, 1100, 640]) {await page.setViewport({width, height:900});await sleep(400);const c = await card();seen.push(c);await page.screenshot({path:path.join(out, `0-card-${p}-${width}.png`)});}
      check(seen.every(c => c?.ok && c.ring), `${p}: the card stands beside the buttons at 1440, 1100 and 640 (${JSON.stringify(seen)})`);
      await page.setViewport({width:1440, height:900});await sleep(300);await pressOk();await sleep(300);
      const kept = await sw0.evaluate(() => chrome.storage.local.get('dockMovedSeen'));await page.reload();await sleep(1500);
      check(kept.dockMovedSeen === p && !(await card()), `${p}: 知道了 puts the card away, also after a reload`);
    }
    await setPos('title');await pressOk();w = await where();
    check(/inline/.test(w.cls) && /down/.test(w.cls) && w.slot && Math.abs(w.r.x - w.slot.x) < 2 && w.r.x >= w.title.right && w.r.x < w.title.right + 24 && w.r.y < 52, `after the chat's title: the buttons stand right after it (${JSON.stringify(w.r)})`);
    check(w.r.w < 260 && !w.cut, `side by side, short, the title not cut (${w.r.w}px)`);
    check(await page.evaluate(() => document.querySelector('[data-archive-owned="fast-text"]').hidden), 'the sidebar starts closed');
    check((await shadowText('fast-text-dock', '.vtag')) === undefined, 'no version under the buttons');
    await page.screenshot({path:path.join(out, '1-buttons.png')});
    // A chat in a project: ChatGPT keeps the project and the title together in 320px; the buttons stand after that box, whole.
    await page.evaluate(() => {const t = document.querySelector('header .t'), box = document.createElement('div'), row = document.createElement('div'), p = document.createElement('span');
      box.id = 'cap';box.style.cssText = 'max-width:320px;min-width:0;overflow:hidden';row.style.cssText = 'display:flex;align-items:center;min-width:0';p.textContent = '项目 / ';p.style.flex = 'none';
      t.before(box);box.append(row);row.append(p, t);});await sleep(1000);w = await where();
    check(!/icons/.test(w.cls) && !w.cut && w.r.w > 200 && w.r.x >= w.title.right, `in a project's chat the buttons are whole too (${JSON.stringify(w.r)} ${w.cls})`);
    await page.evaluate(() => {const b = document.getElementById('cap');b.before(document.querySelector('header .t'));b.remove();});await sleep(1000);
    await setPos('share');w = await where();
    check(w.r.x + w.r.w <= w.share.left && w.r.x + w.r.w > w.share.left - 24 && w.r.y < 52, `beside Share: just left of it (${JSON.stringify(w.r)})`);
    await page.screenshot({path:path.join(out, '1b-buttons-share.png')});
    // A narrow window: in the title bar as icons once the title would be cut.
    await setPos('title');await page.setViewport({width:760, height:900});await sleep(1200);w = await where();
    check(w.r.x + w.r.w <= 760 && (/icons/.test(w.cls) || !w.cut), `in a narrow window the buttons stay in the window, as icons if the title is cut (${JSON.stringify(w)})`);
    await page.screenshot({path:path.join(out, '1d-buttons-narrow.png')});
    await page.setViewport({width:1440, height:900});await sleep(1000);
    // As icons the export button still shows its format's icon (gone 1.5.12 to 1.5.17).
    const shows = () => page.evaluate(() => {const R = document.querySelector('[data-archive-owned="fast-text-dock"]').shadowRoot, on = e => !!e && e.checkVisibility({visibilityProperty:true}) && e.getBoundingClientRect().width > 0;
      return {icon:on(R.querySelector('#dExport .lab>i.on svg')), any:[...R.querySelectorAll('#dock *')].filter(on).length, hidden:document.querySelector('[data-archive-owned="fast-text-dock"]').hidden};});
    await page.setViewport({width:760, height:900});await sleep(1000);check((await shows()).icon, 'as icons, the export button shows its format');await page.setViewport({width:1440, height:900});await sleep(500);
    // 右下角 (1.5.18): two round icons right of the input box; with no room there, above it, nothing left behind.
    await setPos('corner');w = await where();
    check(/round/.test(w.cls) && !/inline/.test(w.cls) && !w.slot && w.r.w === 44 && w.r.x >= w.form.right + 8 && w.r.x + w.r.w <= 1440, `bottom right corner: two round icons right of the input box (${JSON.stringify(w.r)})`);
    check((await shows()).icon, 'the round export button shows its format');
    await page.screenshot({path:path.join(out, '1f-buttons-round.png')});
    await page.setViewport({width:1100, height:900});await sleep(300);w = await where();
    const over = w => /above/.test(w.cls) && !w.slot && w.r.h === 36 && w.r.w === 80 && Math.abs(w.r.x + w.r.w - (w.form.right - 8)) <= 1 && Math.abs(w.r.y + w.r.h - (w.form.top - 22)) <= 1;
    check(over(w), `with no room beside it: above the input box's right end, over ChatGPT's voice button (${JSON.stringify([w.r, w.form])})`);
    {await page.evaluate(() => {document.querySelector('[data-composer-body]').style.minHeight = '180px';});await sleep(200);const tall = await where();
      check(over(tall) && tall.r.y < w.r.y - 50, `the input box grows, the buttons stay above it (${w.r.y} → ${tall.r.y})`);await page.evaluate(() => {document.querySelector('[data-composer-body]').style.minHeight = '';});await sleep(200);}
    await page.screenshot({path:path.join(out, '1g-buttons-round-narrow.png')});
    // ChatGPT's own sidebar folded in a narrow window: the menus stay in the window, wherever the buttons are.
    {const folded = await page.addStyleTag({content:'nav{display:none}header{left:0!important}main{margin-left:0!important}form{left:max(16px,calc((100vw - 768px)/2))!important;width:min(768px,calc(100vw - 32px))!important}'});
      for (const p of ['title', 'share', 'corner']) {await setPos(p);const outside = [];
        for (const width of [1100, 850, 560]) {await page.setViewport({width, height:900});await sleep(250);
          outside.push(...await page.evaluate(() => {const R = document.querySelector('[data-archive-owned="fast-text-dock"]').shadowRoot, bad = [];
            for (const b of R.querySelectorAll('[data-menu]')) {if (!b.getBoundingClientRect().width) continue;b.click();const r = R.getElementById(b.dataset.menu).getBoundingClientRect();b.click();
              if (!r.width || r.left < 0 || r.right > innerWidth) bad.push(`${innerWidth}: ${b.dataset.menu} ${Math.round(r.left)}..${Math.round(r.right)}`);}return bad;}));}
        check(!outside.length, `${p}: the menus stay in a narrow window (${outside.join(', ')})`);}
      await page.evaluate(() => document.querySelector('[data-archive-owned="fast-text-dock"]').shadowRoot.querySelector('[data-menu="mExport"]').click());await page.screenshot({path:path.join(out, '1h-menu-narrow.png')});await page.evaluate(() => document.querySelector('[data-archive-owned="fast-text-dock"]').shadowRoot.querySelector('[data-menu="mExport"]').click());await folded.evaluate(e => e.remove());}
    await page.setViewport({width:1440, height:900});await sleep(300);w = await where();
    check(/round/.test(w.cls) && !/inline/.test(w.cls) && !w.slot, 'wide again, back in the corner');
    // Opening a chat: the buttons show in the place picked and nowhere else first (they flashed elsewhere until 1.5.17).
    for (const p of ['title', 'corner']) {await setPos(p);const p2 = await browser.newPage();await p2.setRequestInterception(true);p2.on('request', serve);
      await p2.evaluateOnNewDocument(() => {window.__spots = [];const look = () => {const h = document.querySelector('[data-archive-owned="fast-text-dock"]'), d = h?.shadowRoot?.getElementById('dock');
        if (d && !h.hidden) {const r = d.getBoundingClientRect(), k = `${Math.round(r.x)},${Math.round(r.y)}`;if (window.__spots.at(-1) !== k) window.__spots.push(k);}requestAnimationFrame(look);};requestAnimationFrame(look);});
      await p2.goto(`https://chatgpt.com/c/${id}`);await p2.bringToFront();await sleep(2000);const spots = await p2.evaluate(() => window.__spots);await p2.close();await page.bringToFront();
      check(spots.length === 1, `${p}: opening a chat, the buttons show in one place only (${spots.join(' → ')})`);}
    // From the home page into a chat, its messages and title bar slow to come (about 3 seconds on the real page): nothing before them.
    {await setPos('title');const p2 = await browser.newPage();await p2.setRequestInterception(true);p2.on('request', serve);
      await p2.goto('https://chatgpt.com/');await p2.bringToFront();
      const shown = () => p2.evaluate(() => {const h = document.querySelector('[data-archive-owned="fast-text-dock"]');return h.hidden ? 'none' : h.shadowRoot.getElementById('dock').className;});
      await p2.evaluate(() => {window.__kept = [document.querySelector('header'), document.querySelector('main')];for (const e of window.__kept) e.remove();});await sleep(7000);
      await p2.evaluate(id => history.pushState({}, '', `/c/${id}`), id);
      const seenThen = new Set();for (let i = 0; i < 15; i++) {await sleep(200);seenThen.add(await shown());}
      await p2.evaluate(() => document.querySelector('form').before(...window.__kept));await sleep(1200);const after = await shown();await p2.close();await page.bringToFront();
      check([...seenThen].join() === 'none' && /inline/.test(after) && /down/.test(after), `from the home page into a slow chat: no buttons until its title is there (${[...seenThen]} → ${after})`);await setPos('corner');}
    // Something over the whole chat (a picture opened large): all of the buttons go, and come back.
    for (const p of ['corner', 'title']) {
      await setPos(p);
      await page.evaluate(() => {const o = document.createElement('div');o.id = 'over';o.style.cssText = 'position:fixed;inset:0;background:#fff;z-index:50';document.body.append(o);});await sleep(1000);
      check((await shows()).any === 0, `${p}: nothing of the buttons shows over a picture opened large`);
      await page.evaluate(() => document.getElementById('over').remove());await sleep(1000);
      check((await shows()).any > 0, `${p}: they come back after it`);
    }
    // No title bar yet: nothing shows (two larger buttons flashed in the corner until 1.5.17). Still none after
    // 6 seconds (ChatGPT redesigned): the round icons in the corner.
    await page.evaluate(() => document.querySelector('header').remove());await sleep(1200);
    check((await shows()).hidden, 'with no title bar yet, no buttons');
    await sleep(6500);w = await where();
    check(/round/.test(w.cls) && !w.slot && w.r.x >= w.form.right, `with none for 6 seconds, the round icons in the corner (${JSON.stringify(w.r)})`);
    await page.screenshot({path:path.join(out, '1e-buttons-corner.png')});
    // 导出 ▾ menu, then 导出 with the sidebar closed (all messages, the default Markdown 压缩包).
    await (await inShadow('fast-text-dock', '[data-menu="mExport"]')).click();await sleep(200);
    await page.screenshot({path:path.join(out, '2-export-menu.png')});
    await page.keyboard.press('Escape');
    await (await inShadow('fast-text-dock', '#dExport')).click();
    let files = await waitDownload(1);
    check(files[0] === `${title} - ${today}.zip`, `导出 beside the input box downloads the ZIP as title - date (${files.join(', ')})`);
    await page.screenshot({path:path.join(out, '3-toast.png')});
    // 选择 opens the sidebar.
    await (await inShadow('fast-text-dock', '#dSelect')).click();
    await page.waitForFunction(() => document.querySelector('[data-archive-owned="fast-text"]').shadowRoot.querySelectorAll('#list input').length > 0, {timeout:20000});
    await sleep(300);
    check(!(await page.evaluate(() => document.querySelector('[data-archive-owned="fast-text"]').hidden)), '选择 opens the sidebar');
    await page.screenshot({path:path.join(out, '4-sidebar.png')});
    await (await inShadow('fast-text', '#mine')).click();
    check(/^已选 \d+ \/ \d+$/.test(await shadowText('fast-text', '#count')), `filters update the count (${await shadowText('fast-text', '#count')})`);
    await (await inShadow('fast-text', '#all')).click();
    await page.evaluate(() => {const s = document.querySelector('[data-archive-owned="fast-text"]').shadowRoot;s.getElementById('kind').value = 'md';s.getElementById('kind').dispatchEvent(new Event('change'));});
    await (await inShadow('fast-text', '#export')).click();
    files = await waitDownload(2);
    check(files.includes(`${title} - ${today}.md`), `the sidebar's 导出 downloads the Markdown (${files.join(', ')})`);
    const md = fs.readFileSync(path.join(downloads, `${title} - ${today}.md`), 'utf8');
    check(md.startsWith('---\ntitle: '), 'the Markdown starts with the Obsidian properties');
    // ⚙: the settings in the sidebar. A switch flips in place: no jump, focus kept.
    await (await inShadow('fast-text', '#gear')).click();await sleep(200);
    // The same ⓘ in the sidebar opens it too (through the background worker).
    await (await inShadow('fast-text', '[data-row="proseHtml"] .info')).click();
    const fromPage = await browser.waitForTarget(t => t.url() === base + 'help.html#prose-html', {timeout:10000}).catch(() => null);
    check(!!fromPage, 'the sidebar\'s ⓘ opens the explanation page');if (fromPage) await (await fromPage.asPage()).close();await page.bringToFront();
    const flip = await page.evaluate(async () => {const s = document.querySelector('[data-archive-owned="fast-text"]').shadowRoot, view = s.getElementById('setView');
      const sw = s.getElementById('timestamps');sw.scrollIntoView({block:'center'});const before = view.scrollTop;sw.focus();sw.click();await new Promise(r => setTimeout(r, 150));
      return {before, after:view.scrollTop, focus:s.activeElement === sw, same:s.getElementById('timestamps') === sw, checked:sw.checked};});
    check(flip.same && flip.focus && flip.before === flip.after && flip.checked, `a switch flips in place (${JSON.stringify(flip)})`);
    await page.screenshot({path:path.join(out, '5-sidebar-settings.png')});
    // Where the groups fold (the sidebar, the toolbar panel): the name of the last opens it, leaves the
    // ones open open, and brings it into view under the head.
    const folds = root => (async () => {const r = eval(root), sec = r.querySelector('[data-group="adv"]');sec.querySelector('.xgh').click();await new Promise(x => setTimeout(x, 900));
      const head = r.querySelector('#sbtop, .top').getBoundingClientRect().bottom, box = sec.getBoundingClientRect();
      return {open:[...r.querySelectorAll('section.open')].map(s => s.dataset.group).join(), under:Math.round(box.top - head), bottom:Math.round(sec.closest('.pb, .setview').getBoundingClientRect().bottom - box.bottom)};})();
    // The row of groups over the settings tab brings a group under the head.
    const went = (root, scroller) => (async () => {const r = eval(root), b = r.querySelector('.stoc [data-go="md"]');b.click();await new Promise(x => setTimeout(x, 900));
      const head = r.querySelector('#sbtop, .top').getBoundingClientRect().bottom, at = r.querySelector('[data-group="md"]').getBoundingClientRect().top;return {on:b.classList.contains('on'), off:Math.round(at - head)};})();
    const sideGo = await page.evaluate(folds, `document.querySelector('[data-archive-owned="fast-text"]').shadowRoot`);
    check(sideGo.open === 'md,adv' && sideGo.under >= 0 && sideGo.bottom >= 0, `高级 opens in the sidebar beside Markdown 内容, in view (${JSON.stringify(sideGo)})`);
    // The settings tab: the same component; a change there reaches the page at once.
    const options = await browser.newPage();await options.goto(base + 'options.html');await sleep(500);
    check(await options.evaluate(() => document.getElementById('timestamps').checked), 'the settings tab shows the change made in the sidebar');
    check(await options.evaluate(() => document.querySelectorAll('section.xsecn').length === 9 && document.querySelectorAll('.stoc button').length === 9), 'the settings tab shows all nine groups, named in the row at the top');
    const tabGo = await options.evaluate(went, 'document');check(tabGo.on && Math.abs(tabGo.off) <= 2, `the row of groups goes to Markdown 内容 in the settings tab (${JSON.stringify(tabGo)})`);
    await options.evaluate(() => scrollTo(0, 0));await sleep(200);
    await options.screenshot({path:path.join(out, '6-options.png'), fullPage:true});
    await options.click('#autoClose');await sleep(200);
    check(await page.evaluate(() => document.querySelector('[data-archive-owned="fast-text"]').shadowRoot.getElementById('autoClose').checked), 'a change in the settings tab reaches the sidebar');
    // Scrolled into view first, so the hover itself does not scroll the page.
    const tip = await options.$('[data-row="proseHtml"] .info');await tip.scrollIntoView();await sleep(100);const rowBox = await (await options.$('[data-row="timestamps"]')).boundingBox();
    await tip.hover();await sleep(250);
    const tipShown = await options.evaluate(() => document.querySelector('.tipbox').classList.contains('show'));
    const rowAfter = await (await options.$('[data-row="timestamps"]')).boundingBox();
    check(tipShown && rowBox.y === rowAfter.y, 'ⓘ shows on hover without moving the rows');
    await options.screenshot({path:path.join(out, '7-tooltip.png')});
    await options.emulateMediaFeatures([{name:'prefers-color-scheme', value:'dark'}]);await sleep(200);
    await options.screenshot({path:path.join(out, '8-options-dark.png'), fullPage:true});await options.emulateMediaFeatures([]);
    // 主题色 picked there reaches the sidebar and the buttons on the page.
    for (const [color, btn] of [['classic', 'rgb(125, 143, 128)'], ['default', 'rgb(13, 13, 13)'], ['chatgpt', 'rgb(83, 181, 89)']]) {
      await options.click('#pal');await options.click(`#accMenu [data-color="${color}"]`);await sleep(400);
      const seen = await page.evaluate(() => {const r = n => document.querySelector(`[data-archive-owned="${n}"]`).shadowRoot, bg = e => getComputedStyle(e).backgroundColor;return [bg(r('fast-text').getElementById('exportPill')), bg(r('fast-text-dock').querySelector('.spl.pri'))];});
      check(seen.every(x => x === btn), `主题色 ${color} fills the export buttons of the page (${seen.join(' ')})`);
      await options.screenshot({path:path.join(out, `8b-options-${color}.png`)});await page.screenshot({path:path.join(out, `8b-sidebar-${color}.png`)});}
    // The ⓘ of 折叠块等特殊标签 opens its explanation in a new tab.
    await options.click('[data-row="proseHtml"] .info');
    const help = await (await browser.waitForTarget(t => t.url() === base + 'help.html#prose-html', {timeout:10000})).asPage();
    await help.setViewport({width:1000, height:900});await sleep(400);
    check(await help.evaluate(() => !!document.querySelector('section#prose-html') && document.body.classList.contains('cx')), 'clicking ⓘ opens the explanation page at its section');
    await help.screenshot({path:path.join(out, '7b-help.png'), fullPage:true});await help.close();
    // So does the ⓘ of HTML 网页的形式, at its own section.
    await options.click('[data-row="htmlForm"] .info');
    const formHelp = await (await browser.waitForTarget(t => t.url() === base + 'help.html#html-form', {timeout:10000})).asPage();
    await formHelp.setViewport({width:1000, height:900});await sleep(400);
    check(await formHelp.evaluate(() => {const s = document.querySelector('section#html-form');return !!s && s.querySelectorAll('.opt').length === 2 && !/\b(help|set)\.[a-z]/.test(s.textContent);}), 'the ⓘ of HTML 网页的形式 opens help.html#html-form, with both forms explained');
    await formHelp.screenshot({path:path.join(out, '7c-help-html-form.png'), fullPage:true});await formHelp.close();
    // And the ⓘ of HTML 里的网络图片, at the section on pictures: three choices drawn, the folded ones counted.
    await options.click('[data-row="htmlGallery"] .info');
    const imgHelp = await (await browser.waitForTarget(t => t.url() === base + 'help.html#html-images', {timeout:10000})).asPage();
    await imgHelp.setViewport({width:1000, height:900});await sleep(4500);
    check(await imgHelp.evaluate(() => {const s = document.querySelector('section#html-images');return !!s && s.querySelectorAll('.cmp3 .opt').length === 3 && s.querySelectorAll('.cmp .opt').length === 2 && /5/.test(s.querySelector('.gone').textContent) && !/\b(help|set|tip)\.[a-z]/.test(s.textContent);}), 'the ⓘ of HTML 里的网络图片 opens help.html#html-images, its three choices drawn');
    await imgHelp.evaluate(() => document.querySelector('#html-images').scrollIntoView());await sleep(200);
    await (await imgHelp.$('#html-images')).screenshot({path:path.join(out, '7d-help-html-images.png')});
    // The sections on the map button and the buttons by the input box, each drawn with its words, mid-loop.
    for(const id of ['html-map','page-buttons']){await imgHelp.evaluate(id => document.getElementById(id).scrollIntoView(), id);await sleep(300);
      check(await imgHelp.evaluate(id => {const s = document.getElementById(id);return !!s && s.querySelectorAll('.opt').length === 2 && !/\b(help|set|tip|html|dock)\.[a-z]/.test(s.textContent);}, id), `help.html#${id} has its two parts, every text filled`);
      await (await imgHelp.$('#' + id)).screenshot({path:path.join(out, `7e-help-${id}.png`)});}
    await imgHelp.close();
    await options.close();
    // The toolbar panel, opened over the chat tab.
    await page.bringToFront();
    const sw = await worker.worker();await sw.evaluate(() => chrome.action.openPopup());
    const popupTarget = await browser.waitForTarget(t => t.url() === base + 'popup.html', {timeout:10000});
    const popup = await popupTarget.asPage();
    await popup.waitForFunction(() => /条消息/.test(document.getElementById('chatTitle')?.title || ''), {timeout:20000});
    check(await popup.evaluate(() => /^v\d/.test(document.getElementById('ver').textContent) && document.getElementById('warn').hidden), 'the toolbar panel shows the version, no warning');
    check(await popup.evaluate(t => document.getElementById('chatTitle').textContent === t, title), 'the toolbar panel shows the current chat');
    await popup.screenshot({path:path.join(out, '9-popup.png'), fullPage:true});
    check(await popup.evaluate(() => !document.querySelector('section.open') && !document.querySelector('.stoc') && document.querySelectorAll('.xgh').length === 9), 'the toolbar panel opens with its nine groups folded');
    const popGo = await popup.evaluate(folds, 'document');check(popGo.open === 'adv' && popGo.under >= 0 && popGo.bottom >= 0, `高级 opens in the toolbar panel, in view (${JSON.stringify(popGo)})`);
    const both = await popup.evaluate(async () => {document.querySelector('[data-group="html"] .xgh').click();await new Promise(r => setTimeout(r, 300));return [...document.querySelectorAll('section.open')].map(s => s.dataset.group).join();});
    check(both === 'html,adv', `a second group opens beside the first (${both})`);
    await popup.screenshot({path:path.join(out, '10-popup-group.png'), fullPage:true});
    await popup.click('#export');
    files = await waitDownload(3);
    // The sidebar made Markdown 纯文字 the default, which the toolbar panel's button follows.
    check(files.length === 3 && files.includes(`${title} - ${today} (1).md`), `导出 in the toolbar panel downloads in the default format (${files.join(', ')})`);
    await popup.close().catch(() => {});
    // Obsidian as the export kind: 导出 becomes the pill 保存到 Obsidian | 打开 beside the input box, in
    // the sidebar, and 保存到 Obsidian with 打开 in the menu of the toolbar panel. 打开 stays off until this chat has a saved note.
    await page.bringToFront();
    await (await inShadow('fast-text-dock', '[data-menu="mExport"]')).click();await sleep(200);
    await (await inShadow('fast-text-dock', '[data-kind="obsidian"]')).click();await sleep(300);
    await (await inShadow('fast-text-dock', '[data-menu="mExport"]')).click();await sleep(200);
    await page.screenshot({path:path.join(out, '11-obsidian-menu.png')});await page.keyboard.press('Escape');await sleep(150);
    const dockObs = await page.evaluate(() => {const d = document.querySelector('[data-archive-owned="fast-text-dock"]').shadowRoot;return {main:d.querySelector('#dExport .on').textContent, open:d.getElementById('dOpen').offsetWidth>0||!d.getElementById('dOpen').hidden, off:d.getElementById('dOpen').disabled, narrow:d.getElementById('dock').classList.contains('narrow')};});
    check(dockObs.main === 'Obsidian' && !dockObs.narrow && !dockObs.open, `导出 becomes Obsidian, no 打开 beside it (${JSON.stringify(dockObs)})`);
    await page.screenshot({path:path.join(out, '12-obsidian-buttons.png')});
    if (await page.evaluate(() => document.querySelector('[data-archive-owned="fast-text"]').hidden)) {await (await inShadow('fast-text-dock', '#dSelect')).click();await sleep(400);}
    const sideObs = await page.evaluate(() => {const s = document.querySelector('[data-archive-owned="fast-text"]').shadowRoot;return {main:s.getElementById('export').textContent, open:!s.getElementById('obsOpen').hidden, pill:s.getElementById('exportPill').classList.contains('two')};});
    check(sideObs.main === '保存' && sideObs.open && sideObs.pill, `the sidebar's 导出 becomes the same pill (${JSON.stringify(sideObs)})`);
    await page.screenshot({path:path.join(out, '13-obsidian-sidebar.png')});
    // The bottom row keeps its place whatever the kind (the list and the button have fixed widths).
    const rowPos = await page.evaluate(async () => {const s = document.querySelector('[data-archive-owned="fast-text"]').shadowRoot, k = s.getElementById('kind'), at = [];
      for (const v of ['md', 'zip', 'html', 'pdf', 'obsidian']) {k.value = v;k.dispatchEvent(new Event('change'));await new Promise(r => setTimeout(r, 150));
        at.push(['kind', 'exportPill'].map(id => {const r = s.getElementById(id).getBoundingClientRect();return `${Math.round(r.left)}+${Math.round(r.width)}`;}).join(' '));}
      return at;});
    check(new Set(rowPos).size === 1, `the sidebar's bottom row stays put across the five kinds (${rowPos.join(' | ')})`);
    await sw.evaluate(() => chrome.action.openPopup());
    const obsPopup = await (await browser.waitForTarget(t => t.url() === base + 'popup.html', {timeout:10000})).asPage();
    await obsPopup.waitForFunction(() => /条消息/.test(document.getElementById('chatTitle')?.title || ''), {timeout:20000});
    const popupObs = await obsPopup.evaluate(() => {const b = document.getElementById('export');document.getElementById('kindBtn').click();
      return {main:b.textContent, open:document.getElementById('obsOpen')?.disabled === true, beside:Math.abs(b.getBoundingClientRect().top - document.getElementById('pick').getBoundingClientRect().top) < 2};});
    check(popupObs.main === '保存到 Obsidian' && popupObs.open && popupObs.beside, `the toolbar panel's button saves to Obsidian, 打开 is in its menu (${JSON.stringify(popupObs)})`);
    await obsPopup.screenshot({path:path.join(out, '14-obsidian-popup.png'), fullPage:true});
    await obsPopup.click('#kindMenu [data-kind="md"]');await sleep(200);
    check(await obsPopup.evaluate(() => /^导出/.test(document.getElementById('export').textContent) && !document.getElementById('obsOpen')), 'picking Markdown 纯文字 there turns the button back into 导出');
    await obsPopup.screenshot({path:path.join(out, '14b-popup-kind-md.png')});
    await obsPopup.click('#kindBtn');await obsPopup.click('#kindMenu [data-kind="obsidian"]');await sleep(200);
    // 每次导出时选择保存位置 does not apply to Obsidian: greyed out, and it says why on hover.
    check(await obsPopup.evaluate(() => {const row = document.querySelector('[data-row="saveAs"]');return row.classList.contains('dim') && document.getElementById('saveAs').disabled && /Obsidian 时不用/.test(row.querySelector('.lab b').title);}), '下载时选择保存位置 is greyed out while Obsidian is the kind');
    await obsPopup.close().catch(() => {});
    // 保存到 Obsidian: the relay tab receives the chat in the background and, with no folder chosen
    // yet, comes to the front to ask for one (the folder dialog itself needs a person).
    await page.bringToFront();
    await (await inShadow('fast-text-dock', '#dExport')).click();
    const relay = await (await browser.waitForTarget(t => t.url().startsWith(base + 'obsidian.html?tab='), {timeout:15000})).asPage();
    // Checked from before the page is built: no #status yet is "not yet", not a failure.
    const asked = await relay.waitForFunction(() => /第一次使用/.test(document.getElementById('status')?.textContent || '') && document.getElementById('pick')?.hidden === false, {timeout:30000, polling:200}).then(() => true, () => false);
    const seen = asked ? '' : await relay.evaluate(() => `${document.getElementById('status').textContent} | pick hidden: ${document.getElementById('pick').hidden}`).catch(e => e.message);
    check(asked, `the relay tab receives the chat and asks for the 笔记文件夹 the first time${seen ? ` (${seen})` : ''}`);
    await relay.setViewport({width:1000, height:700});await relay.screenshot({path:path.join(out, '15-obsidian-relay.png')});
    // A whole save, with a folder in the extension's private storage (OPFS) standing in for the one
    // a person would pick: Chrome lets the page write there without asking. The note and its image
    // land in <folder>/<title>/, the relay tab closes itself and the sidebar says where it went.
    await relay.evaluate(async () => {const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('Vault-Test', {create:true});
      await new Promise((ok, fail) => {const open = indexedDB.open('chat-export-obsidian', 1);open.onupgradeneeded = () => open.result.createObjectStore('kv');
        open.onsuccess = () => {const tx = open.result.transaction('kv', 'readwrite');tx.objectStore('kv').put(dir, 'vault');tx.oncomplete = () => {open.result.close();ok();};tx.onerror = () => fail(tx.error);};});});
    await relay.close().catch(() => {});
    // In a tab of its own: after writing, the page opens obsidian://, whose Chrome prompt would hold
    // up the clicks in the steps that follow.
    const savePage = await browser.newPage();await savePage.setRequestInterception(true);savePage.on('request', serve);
    await savePage.goto(`https://chatgpt.com/c/${id}`);await savePage.waitForSelector('[data-archive-owned="fast-text-dock"]');await sleep(1200);
    await (await savePage.evaluateHandle(() => document.querySelector('[data-archive-owned="fast-text-dock"]').shadowRoot.getElementById('dExport'))).click();
    const relay2 = await (await browser.waitForTarget(t => t.url().startsWith(base + 'obsidian.html?tab=') && t !== relay.target(), {timeout:15000})).asPage().catch(() => null);
    const closed = relay2 ? await new Promise(r => {relay2.once('close', () => r(true));setTimeout(() => r(relay2.isClosed()), 20000);}) : false;
    const saved = await savePage.waitForFunction(() => /已保存到 Vault-Test \/ /.test(document.querySelector('[data-archive-owned="fast-text"]').shadowRoot.getElementById('status').textContent), {timeout:20000}).then(() => true, () => false);
    const vaultFiles = await (async () => {const p = await browser.newPage();await p.goto(base + 'obsidian.html');
      const list = await p.evaluate(async () => {const out = [];const walk = async (d, pre) => {for await (const [n, h] of d.entries()) {if (h.kind === 'directory') await walk(h, `${pre}${n}/`);else out.push(`${pre}${n}`);}};
        await walk(await (await navigator.storage.getDirectory()).getDirectoryHandle('Vault-Test'), '');return out;});
      await p.close();return list;})();
    check(closed && saved && vaultFiles.some(f => /^[^/]+\/[^/]+\.md$/.test(f)), `保存 writes the note into <folder>/<title>/, then the relay tab closes (${JSON.stringify({closed, saved, vaultFiles})})`);
    const openOn = await savePage.evaluate(() => !document.querySelector('[data-archive-owned="fast-text"]').shadowRoot.getElementById('obsOpen').disabled);
    check(openOn, '打开 turns on once this chat has a saved note');
    // Where it went is a path in a grey box: in the toast (sidebar closed), the sidebar's status and
    // 设置 → 笔记文件夹. (Clicks are held up by Chrome's obsidian:// prompt here, so the sidebar is
    // shown directly for its picture.)
    check(await savePage.evaluate(() => document.querySelector('[data-archive-owned="fast-text-dock"]').shadowRoot.querySelector('#toast .chip')?.textContent.startsWith('Vault-Test / ')), 'the toast shows the path in a grey box');
    await savePage.screenshot({path:path.join(out, '16-obsidian-saved-toast.png')});
    await savePage.evaluate(() => {document.querySelector('[data-archive-owned="fast-text"]').hidden = false;});await sleep(300);
    check(await savePage.evaluate(() => {const c = document.querySelector('[data-archive-owned="fast-text"]').shadowRoot.querySelector('#status .chip');return c?.textContent.startsWith('Vault-Test / ') && c.classList.contains('link') && c.href.startsWith('obsidian://open?');}), 'the saved status shows the path in a grey box, as a link that opens the note');
    await savePage.screenshot({path:path.join(out, '16-obsidian-saved.png')});
    await savePage.close().catch(() => {});
    const opts = await browser.newPage();await opts.goto(base + 'options.html');await sleep(500);
    check(await opts.evaluate(() => document.querySelector('[data-row="obsFolder"] .lab b').title === 'Vault-Test /'), '设置 → 笔记文件夹 names the folder on hover: Vault-Test /');
    await (await opts.$('[data-group="obs"]')).screenshot({path:path.join(out, '17-obsidian-setting.png')});
    // 更改… opens the same page on its own: 保存路径 「Vault-Test /」, no 「对话」 label.
    await opts.goto(base + 'obsidian.html?setup=1');await opts.setViewport({width:1000, height:520});await sleep(500);
    check(await opts.evaluate(() => document.getElementById('dest').textContent === 'Vault-Test /' && document.getElementById('convLab').hidden && /保存路径/.test(document.querySelector('.dest').textContent)), '更改笔记文件夹 shows 保存路径 「Vault-Test /」');
    await opts.screenshot({path:path.join(out, '18-obsidian-setup.png')});
    await opts.close();await page.bringToFront();
    // Over a tab that is not a ChatGPT chat.
    const blank = await browser.newPage();await blank.goto('about:blank');await blank.bringToFront();
    await sw.evaluate(() => chrome.action.openPopup());
    const other = await (await browser.waitForTarget(t => t.url() === base + 'popup.html', {timeout:10000})).asPage();
    await other.waitForSelector('#openChat');
    check(await other.evaluate(() => document.getElementById('chatTitle').textContent === '这里没有 ChatGPT 对话'), 'the toolbar panel says when the tab is not a ChatGPT chat');
    await other.screenshot({path:path.join(out, '9b-popup-not-chat.png')});
    await other.close().catch(() => {});await blank.close();await page.bringToFront();
    // A chat with 11 pictures, HTML as one file: the file-name line of the sidebar and the info line of
    // the toolbar panel say it may be large, with 改用多文件; the rows around them do not move.
    await sw.evaluate(() => chrome.storage.local.set({exportKind:'html', htmlForm:'single'}));
    await page.goto(`https://chatgpt.com/c/${manyId}`);await page.waitForSelector('[data-archive-owned="fast-text-dock"]');await sleep(1200);
    await (await inShadow('fast-text-dock', '#dSelect')).click();
    await page.waitForFunction(() => document.querySelector('[data-archive-owned="fast-text"]').shadowRoot.querySelectorAll('#list input').length > 0, {timeout:20000});await sleep(300);
    const sideLine = () => page.evaluate(() => {const s = document.querySelector('[data-archive-owned="fast-text"]').shadowRoot, top = id => Math.round(s.getElementById(id).getBoundingClientRect().top);
      return {text:s.getElementById('useFolder').hidden ? s.getElementById('fname').textContent : s.getElementById('useFolder').textContent, button:!s.getElementById('useFolder').hidden, rows:[top('stx'), top('export'), top('preview')]};});
    const bigSide = await sideLine();
    check(bigSide.text === '⚠ 文件较大，建议改用多文件 →' && bigSide.button, `the sidebar's file-name line becomes the clickable suggestion to use ZIP (${bigSide.text})`);
    await page.screenshot({path:path.join(out, '19-sidebar-big-html.png')});
    await (await inShadow('fast-text', '#useFolder')).click();await sleep(300);
    const zipSide = await sideLine();
    check(zipSide.text.endsWith('.html.zip') && !zipSide.button && JSON.stringify(zipSide.rows) === JSON.stringify(bigSide.rows), `改用多文件 switches to ZIP and nothing in the sidebar moves (${bigSide.rows} → ${zipSide.rows})`);
    check((await sw.evaluate(() => chrome.storage.local.get('htmlForm'))).htmlForm === 'folder', '改用多文件 is the same setting as HTML 网页的形式');
    await sw.evaluate(() => chrome.storage.local.set({htmlForm:'single'}));
    await sw.evaluate(() => chrome.action.openPopup());
    const bigPopup = await (await browser.waitForTarget(t => t.url() === base + 'popup.html', {timeout:10000})).asPage();
    await bigPopup.waitForSelector('#useFolder', {timeout:20000}).catch(() => {});
    const popupLine = () => bigPopup.evaluate(() => ({text:document.getElementById('useFolder')?.textContent || '', rows:['export', 'pick'].map(id => Math.round(document.getElementById(id).getBoundingClientRect().top))}));
    const bigTop = await popupLine();
    check(bigTop.text === '⚠ 文件较大，建议改用多文件 →', `the line under the toolbar panel's buttons is the clickable suggestion to use ZIP (${bigTop.text})`);
    await bigPopup.screenshot({path:path.join(out, '20-popup-big-html.png'), fullPage:true});
    await bigPopup.click('#useFolder');await sleep(300);
    const zipTop = await popupLine();
    check(!zipTop.text && JSON.stringify(zipTop.rows) === JSON.stringify(bigTop.rows), `改用多文件 in the toolbar panel switches to ZIP and its buttons do not move (${bigTop.rows} → ${zipTop.rows})`);
    await bigPopup.close().catch(() => {});await page.goto(`https://chatgpt.com/c/${id}`);await page.waitForSelector('[data-archive-owned="fast-text-dock"]');await sleep(800);
    // Dark ChatGPT page.
    dark = true;await page.goto(`https://chatgpt.com/c/${id}`);await page.waitForSelector('[data-archive-owned="fast-text-dock"]');await sleep(1200);
    await (await inShadow('fast-text-dock', '#dSelect')).click();
    await page.waitForFunction(() => document.querySelector('[data-archive-owned="fast-text"]').shadowRoot.querySelectorAll('#list input').length > 0, {timeout:20000});await sleep(300);
    check(await page.evaluate(() => document.querySelector('[data-archive-owned="fast-text"]').shadowRoot.getElementById('sb').classList.contains('dark')), 'the sidebar follows ChatGPT\'s dark theme');
    await page.screenshot({path:path.join(out, '11-sidebar-dark.png')});
    check(!errors.length, `no page errors ${errors.join(' | ')}`);
  } finally {
    await browser.close();fs.rmSync(profile, {recursive:true, force:true});
  }
  console.log(failures.length ? `${failures.length} check(s) failed; screenshots in ${out}` : `all checks passed; screenshots in ${out}`);
  process.exit(failures.length ? 1 : 0);
})().catch(e => {console.error('PANEL CHECK CRASH', e);process.exit(1);});
