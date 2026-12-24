// Exports test conversations as Obsidian Markdown with their cards drawn by headless Chrome, as the
// sandbox page does, and looks at every card written as HTML:
//   node scripts/card-html-check.cjs [raw.json …] [--out dir]
// Without files: every *.raw.json in tests/fixtures. Each card is one line; it shows something, and
// nothing is wider than the note at 700 and 360 px. Pictures are placeholders. The notes go to
// <out>/<name>/ (default tmp/card-html-check), to open in Obsidian.
const fs = require('node:fs'), path = require('node:path'), {pathToFileURL} = require('node:url');
const puppeteer = require('puppeteer-core');
const {runExport} = require('./edge-harness.cjs');
const root = path.join(__dirname, '..'), FIX = path.join(root, 'tests/fixtures');
const chromePath = () => [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && fs.existsSync(p));
async function main() {
  const args = process.argv.slice(2), at = args.indexOf('--out'), out = path.resolve(at < 0 ? path.join(root, 'tmp/card-html-check') : args.splice(at, 2)[1]);
  const files = args.length ? args.map(f => path.resolve(f)) : fs.readdirSync(FIX, {withFileTypes:true}).flatMap(d => d.isDirectory() ? fs.readdirSync(path.join(FIX, d.name)).map(f => path.join(FIX, d.name, f)) : [path.join(FIX, d.name)]).filter(f => f.endsWith('.raw.json'));
  require('./out-dir.cjs')(out, {fallback:at < 0});
  const executablePath = chromePath();if (!executablePath) throw Error('Chrome not found: set CHROME_PATH');
  const browser = await puppeteer.launch({executablePath, headless:true, args:['--allow-file-access-from-files']});
  let bad = 0;const layouts = {}, reasons = new Map();
  try {
    const page = await browser.newPage();
    await page.goto(pathToFileURL(path.join(root, 'extension/sandbox.html')).href);
    const note = await browser.newPage();
    // A picture of its own for each address, so each is told apart in the card.
    const draw = text => page.evaluate(t => {const c = document.createElement('canvas');c.width = 480;c.height = 320;const g = c.getContext('2d');g.fillStyle = '#dfe3e8';g.fillRect(0, 0, 480, 320);g.fillStyle = '#7a8594';g.font = '20px system-ui';g.textAlign = 'center';g.fillText(t, 240, 170);return c.toDataURL('image/png');}, text);
    const placeholder = Buffer.from((await draw('图片占位')).split(',')[1], 'base64');
    const toBuffer = b64 => {const b = Buffer.from(b64, 'base64');return b.buffer.slice(b.byteOffset, b.byteOffset + b.length);};
    const snapshot = async dil => {
      const images = {};let n = 0;for (const k of Object.keys(dil.images || {})) images[k] = await draw(`${++n}`);
      const r = await page.evaluate(async d => {
        const b64 = buf => {let s = '';const a = new Uint8Array(buf);for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode(...a.subarray(i, i + 0x8000));return btoa(s);};
        const r = await ChatExportDilSandbox.snapshot({dil:d});if (r.error) return r;
        for (const s of r.segments) if (s.png) s.png = b64(s.png);
        return r;
      }, {...dil, images});
      if (r.error) throw Error(r.error);
      for (const s of r.segments) if (s.png) s.png = toBuffer(s.png);
      return r;
    };
    for (const file of files) {
      const name = path.basename(file, '.raw.json'), raw = JSON.parse(fs.readFileSync(file, 'utf8')), problems = [];
      let r;try {r = await runExport(raw, {mode:'obsidian', searchImages:true, snapshot});} catch (e) {console.log(`FAIL ${name}: ${e.message}`);bad++;continue;}
      problems.push(...r.errors);
      if (!r.md) problems.push(`no Markdown: ${r.status}`);
      for (const c of r.manifest.cards || []) {layouts[c.layout] = (layouts[c.layout] || 0) + 1;if (c.fallback) {reasons.set(c.fallback, [...reasons.get(c.fallback) || [], name]);}}
      const blocks = r.md.split('\n').filter(l => /^<div style="/.test(l)), want = (r.manifest.cards || []).filter(c => c.layout === 'html').length;
      // The groups of pictures in plain answers are HTML too, and no card (a grid of web pictures, or saved ones side by side).
      const groups = blocks.filter(l => /^<div style="margin:12px 0"><div style="display:(?:grid|flex)[^>]*><a /.test(l)).length;
      if (blocks.length - groups !== want) problems.push(`${blocks.length - groups} HTML lines for ${want} cards`);
      let dir = path.join(out, name);while (fs.existsSync(dir)) dir += '-';
      for (const [f, data] of r.files) {
        const p = path.join(dir, f === 'conversation.md' ? `${name}.md` : f);fs.mkdirSync(path.dirname(p), {recursive:true});
        fs.writeFileSync(p, typeof data === 'string' ? data : f.endsWith('.svg') ? '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320"><rect width="480" height="320" fill="#dfe3e8"/></svg>' : placeholder);
      }
      if (blocks.length) {
        // Obsidian's own measures matter here only by their width.
        fs.writeFileSync(path.join(dir, 'cards.html'), `<!doctype html><meta charset="utf-8"><body style="margin:20px;font:16px/1.5 system-ui"><main style="max-width:700px">${blocks.join('\n\n')}</main>`);
        await note.goto(pathToFileURL(path.join(dir, 'cards.html')).href);
        for (const width of [740, 400]) {
          await note.setViewport({width, height:900});
          const found = await note.evaluate(() => [...document.querySelector('main').children].map((b, n) => {
            const r = b.getBoundingClientRect(), wide = [...b.querySelectorAll('*')].filter(e => !e.closest('svg') && !e.closest('math') && !e.closest('[style*="overflow-x:auto"],[style*="overflow:hidden"],pre') && e.getBoundingClientRect().right > r.right + 1.5);
            return r.height < 8 ? `card ${n + 1} shows nothing` : wide.length ? `card ${n + 1}: ${wide[0].localName} "${wide[0].textContent.slice(0, 30)}" is ${Math.round(wide[0].getBoundingClientRect().right - r.right)} px too wide` : null;
          }).filter(Boolean));
          for (const f of found) problems.push(`${width - 40} px: ${f}`);
        }
      }
      if (problems.length) {bad++;console.log(`FAIL ${name}\n  ${problems.join('\n  ')}`);} else console.log(`ok   ${name}  ${(r.manifest.cards || []).map(c => c.layout).join(' ')}`);
    }
  } finally {await browser.close();}
  console.log(`\ncards: ${Object.entries(layouts).map(([k, n]) => `${k} ${n}`).join(', ')}`);
  for (const [why, names] of reasons) console.log(`  ${why}: ${[...new Set(names)].join(' ')}`);
  console.log(`${files.length - bad} of ${files.length} conversations fine; notes in ${out}`);
  if (bad) process.exitCode = 1;
}
main().catch(e => {console.error(e);process.exit(1);}).then(() => setTimeout(() => process.exit(), 300));
