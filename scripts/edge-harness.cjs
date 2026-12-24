// Runs the real panel code (fast-text, dil-render, fast-content) in jsdom against a
// saved raw conversation JSON, clicks "下载 ZIP" and returns the archive contents.
// Network is faked: images and files resolve to small placeholder blobs (or what
// `respond` returns), and card PNGs are placeholders, since rasterizing needs a real
// browser. Used by tests/edge-cases.test.cjs; from the command line it writes the
// archive to a folder:
//   node scripts/edge-harness.cjs <raw.json> <outDir>
// With {mode:'obsidian'} it saves to Obsidian as a download (保存到 → 直接下载), the ZIP read as the ZIP's.
// With {mode:'pdf'} it clicks "导出 PDF" instead and returns what the panel posts to the print
// page (pdf). snapshot and appPreview replace the placeholder card and AppBlock images, and
// message answers what the panel asks the background worker (search images); all three are
// used by scripts/pdf-check.cjs, which draws the cards in a real browser.
// visible: the tab is in the foreground (document.visibilityState "visible"); jsdom is otherwise "prerender".
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const env = require('./i18n-env.cjs'), {JSDOM} = env;
const root = path.join(__dirname, '..');
const render = require('../extension/dil-render');
const exec = (code, scope) => vm.runInNewContext(code, {...scope}, {timeout:3000});

// cardHtml(segment): the HTML (or cardError) the sandbox would have made of a card, {html, images, tex}; it
// needs a real layout, so there is none here unless a test hands it in (profile obsidian uses it).
// html: 'folder' | 'single' clicks the HTML export in that form instead (maps: the map option).
// locale: the language to export in (the one the tests run in when not given).
async function runExport(raw, {locale, ...options} = {}) {
  const before = env.locale;if (locale) env.use(locale);
  try {return await exportIn(raw, options);} finally {env.use(before);}
}
// link: the link under each ChatGPT animation ('none' unless a test is about it), ask: ask before making
// shared links. answer: the button clicked on the card that asks ('yes', 'no', or with 记住我的选择
// ticked 'always' (then yes) or 'never' (then no)); its text comes back as asked. share/post answers with a link made from the message and its place.
// preview: 预览 is clicked instead of 导出 (its text comes back as preview). then: a second export of
// this kind ('md', 'zip' …) in the same page right after the first; the cards left after it come back.
// math: false when the background worker cannot put Temml into the tab (the formulas are then drawn as before).
// hash: the page is opened with it (a 「回到原对话」 link, #cx-anim=…). setup(w): runs before the panel
// code, to put the chat on the page or replace what the browser has. after(w): awaited once the
// export is done, before the results are read (to wait for what goes on in the page meanwhile).
async function exportIn(raw, {respond, storage = {}, fault, searchImages = false, html = null, maps = true, mode = 'zip', snapshot, cardHtml, appPreview, message, visible = false, link = 'none', ask = false, answer, preview = false, then, hash = '', setup, after, math = true} = {}) {
  const id = raw.conversation_id || 'chat';
  const dom = new JSDOM('<div></div>', {url:`https://chatgpt.com/c/${id}${hash}`, runScripts:'outside-only', ...(visible ? {pretendToBeVisual:true} : {})}), w = dom.window;
  // ChatGPT titles the tab after the chat.
  w.document.title = raw.title || 'ChatGPT';
  const files = [], errors = [], requests = [], sent = [], drawn = [];
  // jsdom's Blob has no text(); Chrome's does.
  if (!w.Blob.prototype.text) w.Blob.prototype.text = function() {return new Promise(r => {const f = new w.FileReader();f.onload = () => r(f.result);f.readAsText(this);});};
  const blob = (type = 'image/png') => new w.Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])], {type});
  w.fetch = async (url, init) => {
    const p = String(url);requests.push(p);
    const custom = respond?.(p, w, init);if (custom) return custom;
    if (p === '/api/auth/session') return {ok:true, status:200, json:async () => ({accessToken:'t'})};
    if (p === '/backend-api/share/post') {const a = JSON.parse(init.body).attachments_to_create[0];return {ok:true, status:200, json:async () => ({post:{permalink:`https://chatgpt.com/s/w_${a.message_id.replace(/\W/g, '')}${a.content_reference_index}`}})};}
    if (p.startsWith('/backend-api/conversation/') && !p.includes('/interpreter/')) return {ok:true, status:200, json:async () => raw};
    if (/\/backend-api\/(files|conversation)\//.test(p)) return {ok:true, status:200, json:async () => ({status:'success', download_url:'https://files.example/' + encodeURIComponent(p)})};
    return {ok:true, status:200, headers:{get:() => 'image/png'}, json:async () => ({}), blob:async () => blob(), text:async () => ''};
  };
  w.createImageBitmap = async () => ({width:640, height:480, close() {}});
  w.OffscreenCanvas = class {constructor(a, b) {this.width = a;this.height = b;}getContext() {return new Proxy({}, {get:() => () => ({})});}async convertToBlob() {return blob('image/jpeg');}};
  w.ChatExportDilEvaluate = async d => render.evaluate(d, exec);
  // Like sandbox.js snapshot(): segments plus the text of other states when there are cards.
  w.ChatExportDilSnapshot = snapshot ? async d => (drawn.push(...Object.keys(d.images || {})), snapshot(d)) : async d => (drawn.push(...Object.keys(d.images || {})), {variants:render.segments(render.evaluate(d, exec)).some(s => s.kind === 'card') ? render.stateVariants(d, exec) : [], segments:render.segments(render.evaluate(d, exec)).map(s => {
    if (s.kind !== 'card') return s;
    // The card HTML the sandbox would rasterize must be well-formed XHTML.
    try {const doc = new w.DOMParser().parseFromString(`<div xmlns="http://www.w3.org/1999/xhtml">${render.toHtml(s.tree)}</div>`, 'application/xml');if (doc.getElementsByTagName('parsererror').length) errors.push('card XHTML parse error');}
    catch (e) {errors.push('toHtml: ' + e.message);}
    return {...s, ...cardHtml?.(s), png:new Uint8Array([137, 80, 78, 71]).buffer, width:600, height:400};
  })});
  w.ChatExportAppBlockPreview = appPreview || (async () => ({png:new Uint8Array([137, 80, 78, 71]).buffer, width:600, height:400}));
  // The print page is a frame (another window): it says it is ready, then receives the export.
  // The tab's title while the print dialog is open (Chrome names the PDF after it), and after it closes.
  let printed = null, opened = null, printPage = null, titles = null;
  if (mode === 'pdf') w.ChatExportPrintFrame = url => {
    opened = url;const page = printPage = new JSDOM('', {url:'chrome-extension://x/print.html'}).window;
    page.postMessage = (data, origin) => {printed = {data, origin};titles = {printing:w.document.title};};
    setTimeout(() => w.dispatchEvent(new w.MessageEvent('message', {data:{type:'pdf:ready'}, origin:'chrome-extension://x', source:page})), 5);
    page.close = () => {printed = printed || {closed:true};};
    return page;
  };
  w.chrome = {runtime:{sendMessage:async m => {sent.push(m);
    // With searchImages, the background worker hands back image bytes for search images, as in Chrome.
    if (searchImages && m?.type === 'archive:image') return {data:'iVBORw0KGgo=', type:'image/png'};
    // The background worker puts Temml into the tab when an HTML export has formulas.
    // Mermaid cannot measure in jsdom: a test that wants diagrams puts its own w.mermaid in (setup).
    if (m?.type === 'archive:diagram') return w.mermaid ? {ok:true} : {error:'Mermaid could not be loaded'};
    if (m?.type === 'archive:math') {if (!math) return {error:'Temml could not be loaded'};for (const f of ['temml.min.js', 'temml-assets.js']) w.eval(fs.readFileSync(path.join(root, 'extension', f), 'utf8'));return {ok:true};}
    return (await message?.(m)) ?? {id:1};}, getManifest:() => JSON.parse(fs.readFileSync(path.join(root, 'extension/manifest.json'), 'utf8')), getURL:p => 'chrome-extension://x/' + p}};
  const blobs = [];w.URL.createObjectURL = b => {blobs.push(b);return 'blob:https://chatgpt.com/t';};w.URL.revokeObjectURL = () => {};
  w.JSZip = class {file(name, data) {files.push({name, data});}async generateAsync() {return new w.Blob(['zip']);}};
  w.addEventListener('error', e => errors.push('window error: ' + e.message));
  // Panel settings (e.g. chatExportProfile) as the page's localStorage holds them.
  // 高级 → 附带调试数据 on, so the checks can read manifest.json (a test can pass 'false').
  for (const [k, v] of Object.entries({'chatExport.uiFolder': 'true', 'chatExport.htmlManifest': 'true', 'chatExport.learningLink': JSON.stringify(link), 'chatExport.learningAsk': JSON.stringify(ask), ...(mode === 'obsidian' ? {'chatExport.obsSave': '"download"'} : {}), ...storage})) w.localStorage.setItem(k, v);
  // fault: force a card fallback ('list', 'image', 'thumb', 'table', 'html' or 'png').
  if (fault) w.chatExportFault = fault;
  // The HTML form and the map choice, as the settings hold them.
  if (html) {w.localStorage.setItem('chatExportHtmlForm', html);w.localStorage.setItem('chatExportHtmlMap', maps ? '1' : '0');}
  // jsdom has no CompressionStream; Node's is given so the page's runtime is gzipped as in Chrome.
  if (!w.CompressionStream && typeof CompressionStream === 'function') {w.CompressionStream = CompressionStream;w.TextEncoder ||= TextEncoder;}
  w.ChatExportDilRender = render;
  setup?.(w);
  w.eval(fs.readFileSync(path.join(root, 'extension/marked.min.js'), 'utf8'));w.eval(fs.readFileSync(path.join(root, 'extension/fast-text.js'), 'utf8'));w.eval(fs.readFileSync(path.join(root, 'extension/html-export.js'), 'utf8'));for (const file of ['card-html.js', 'settings.js', 'ui-kit.js', 'fast-content.js']) w.eval(fs.readFileSync(path.join(root, 'extension', file), 'utf8'));
  const s = w.document.querySelector('[data-archive-owned]').shadowRoot, status = () => s.getElementById('status').textContent;
  const idle = async () => {for (let i = 0; i < 2000 && s.getElementById('preview').disabled; i++) await new Promise(r => setTimeout(r, 5));};
  await idle();
  // In every ChatGPT tab (resident) the chat is read only when asked: 重新读取对话.
  if (w.ChatExportResident) {s.getElementById('reload').click();await new Promise(r => setTimeout(r, 20));await idle();}
  // The dialog asking about animation links is answered as soon as it shows.
  let asked = null;
  const answering = answer && (async () => {for (let i = 0; i < 2000; i++) {const ask = w.document.querySelector('[data-archive-owned="fast-text-ask"]');
    const card = ask?.shadowRoot.querySelector('.nt.asking');
    if (card && typeof answer === 'function') {asked = card.textContent;await answer(card, w);return;}
    if (card) {asked = card.textContent;const remember = answer === 'always' || answer === 'never';if (remember) card.querySelector('[data-a="mute"]').checked = true;
      card.querySelector(`button[data-a="${answer === 'always' ? 'yes' : answer === 'never' ? 'no' : answer}"]`).click();return;}await new Promise(r => setTimeout(r, 5));}})();
  s.getElementById('kind').value = html ? 'html' : mode === 'pdf' || mode === 'obsidian' ? mode : 'zip';s.getElementById(preview ? 'preview' : 'export').click();await new Promise(r => setTimeout(r, 20));await answering;await idle();
  const previewText = preview ? s.getElementById('output').value : null;
  // The reader closes what the first export left (×), then exports again.
  if (then) {w.document.querySelector('[data-archive-owned="fast-text-ask"]')?.shadowRoot.querySelector('[data-a="x"]')?.click();await new Promise(r => setTimeout(r, 400));
    s.getElementById('kind').value = then;s.getElementById('export').click();await new Promise(r => setTimeout(r, 20));await idle();}
  await after?.(w);
  if (mode === 'pdf') for (let i = 0; i < 400 && !printed; i++) await new Promise(r => setTimeout(r, 5));
  if (titles) {w.dispatchEvent(new w.MessageEvent('message', {data:{type:'pdf:done'}, origin:'chrome-extension://x', source:printPage}));titles.after = w.document.title;}
  const read = b => typeof b === 'string' ? Promise.resolve(b) : new Promise(r => {const f = new w.FileReader();f.onload = () => r(f.result);f.readAsText(b);});
  // Obsidian's download holds the note's folder: <name>/<name>.md is read as conversation.md, the rest without <name>/.
  if (mode === 'obsidian') for (const f of files) {const [dir, ...rest] = f.name.split('/');f.name = rest.join('/') === `${dir}.md` ? 'conversation.md' : rest.join('/');}
  const out = new Map();
  for (const f of files) out.set(f.name, /\.(md|json|html|txt|csv)$/.test(f.name) ? await read(f.data) : f.data);
  const manifest = out.has('manifest.json') ? JSON.parse(out.get('manifest.json')) : {};
  const page = html === 'single' ? (blobs.length ? await read(blobs.at(-1)) : '') : out.get('conversation.html') || '';
  const saved = {learningLink:w.localStorage.getItem('chatExport.learningLink'), learningAsk:w.localStorage.getItem('chatExport.learningAsk')};
  // The amber card left after the export (pictures missed in a background tab), if any.
  const warned = w.document.querySelector('[data-archive-owned="fast-text-ask"]')?.shadowRoot.querySelector('.nt.warn')?.textContent || null;
  // The small card about the shared links left after the export (its last words), if any.
  const shared = w.document.querySelector('[data-archive-owned="fast-text-ask"]')?.shadowRoot.querySelector('.nt.quiet:not(.say) .ttl')?.textContent || null;
  dom.window.close();
  return {asked, saved, warned, shared, preview:previewText, pdf:printed?.data, pdfOrigin:printed?.origin, pdfTitles:titles, opened, files:out, html:page, filename:sent.find(m => m?.type === 'archive:download')?.filename, md:out.get('conversation.md') || '', manifest, warnings:manifest.warnings || [], errors, status:status(), requests, drawn};
}

// The cards' runtime of an exported page (a jsdom document): gzipped, as it is, or '' when the page has none.
// The cards' code and data of an exported page, gzipped or not.
// Takes the parsed page or its HTML as text.
const dataOf = page => {const el = typeof page === 'string' ? (m => ({type:`application/${m[1]}`, textContent:m[2]}))(/<script type="application\/(json|gzip)" id="export-data">([\s\S]*?)<\/script>/.exec(page)) : page.getElementById('export-data');return JSON.parse(el.type === 'application/gzip' ? require('node:zlib').gunzipSync(Buffer.from(el.textContent, 'base64')).toString('utf8') : el.textContent);};
const runtimeOf = doc => {const el = doc.getElementById('dil-runtime');return !el ? '' : el.type === 'application/json' ? JSON.parse(el.textContent) : require('node:zlib').gunzipSync(Buffer.from(el.textContent, 'base64')).toString('utf8');};
module.exports = {runExport, runtimeOf, dataOf};

if (require.main === module) (async () => {
  const [rawPath, outDir] = process.argv.slice(2);
  const result = await runExport(JSON.parse(fs.readFileSync(rawPath, 'utf8')));
  require('./out-dir.cjs')(outDir);
  for (const [name, data] of result.files) {
    const p = path.join(outDir, name);fs.mkdirSync(path.dirname(p), {recursive:true});
    fs.writeFileSync(p, typeof data === 'string' ? data : '(binary placeholder)');
  }
  console.log(JSON.stringify({files:result.files.size, warnings:result.warnings, errors:result.errors, status:result.status}, null, 1));
})().catch(e => {console.error('HARNESS CRASH', e);process.exit(1);});
