// One of ChatGPT's own widgets (scores, a stock chart, a weather card…) kept in the HTML export as
// HTML instead of a picture: its text can be selected and searched, its links work, and it is
// usually smaller than the picture. Nothing here knows any kind of widget: every element of the
// block is read as the page shows it now (its computed style, its box) and written again.
//
// The output is a fragment that needs no script,
//   <div class="fz"><template shadowrootmode="open"><style>…</style>…</template></div>
// the browser's own parser makes the shadow root, and inside it nothing of the export page's style
// applies and nothing of the widget's leaks out (Chrome 111, Safari 16.4, Firefox 123).
//
// What makes it safe is that nothing is copied through. Every tag, attribute and style declaration
// in the output is written here from a fixed list:
// - tags: div and span, a link, a picture, a table's own tags, a short list of SVG shapes; a button
//   becomes a div, scripts, frames and forms go;
// - attributes: none of the page's own, except colspan/rowspan, an https link, SVG geometry;
// - styles: computed values of the properties in PROPS only; a value with url( or any of <>{}\ is dropped;
// - pictures: only data: copies made here (nothing is loaded from the web when the file opens).
// One rule makes it small: inside the shadow root every element starts from all:unset, so a
// declaration is written only where the value differs from the property's initial value (or, for an
// inherited property, from the parent's).
//
// take() gives null when the block cannot be kept whole this way (something it shows was left out: a
// frame, a video, a canvas; or it shows nothing yet). The export then goes on to the picture, and
// from there to the placeholder, as before. A picture of another site that cannot be fetched does
// not count: the picture layer could not show it either; its place stays, as a placeholder.
(function (root) {
  const INHERITED = new Set(['color', 'font-family', 'font-size', 'font-weight', 'font-style', 'font-variant-numeric', 'font-feature-settings', 'line-height', 'letter-spacing', 'text-align', 'text-transform',
    'white-space-collapse', 'text-wrap-mode', 'white-space', 'visibility', 'border-collapse', '-webkit-border-horizontal-spacing', '-webkit-border-vertical-spacing', 'word-break', 'overflow-wrap', 'list-style-type',
    'fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'fill-opacity', 'stroke-opacity', 'text-anchor', 'dominant-baseline', 'direction']);
  const BOX = ['display', 'position', 'top', 'right', 'bottom', 'left', 'width', 'height', 'min-width', 'min-height', 'max-width', 'max-height',
    'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left', 'box-sizing',
    ...['top', 'right', 'bottom', 'left'].flatMap(s => [`border-${s}-width`, `border-${s}-style`, `border-${s}-color`]),
    'border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius',
    'background-color', 'background-image', 'background-clip', 'box-shadow', 'overflow-x', 'overflow-y', 'z-index',
    'flex-direction', 'flex-wrap', 'flex-grow', 'flex-shrink', 'flex-basis', 'align-items', 'align-content', 'justify-content', 'justify-items', 'align-self', 'justify-self', 'order', 'row-gap', 'column-gap',
    'grid-template-columns', 'grid-template-rows', 'grid-auto-flow', 'grid-column-start', 'grid-column-end', 'grid-row-start', 'grid-row-end',
    'vertical-align', 'object-fit', 'object-position', 'text-overflow', 'text-decoration-line', 'aspect-ratio', '-webkit-line-clamp', '-webkit-box-orient', 'table-layout'];
  const TEXT = ['color', 'font-family', 'font-size', 'font-weight', 'font-style', 'font-variant-numeric', 'line-height', 'letter-spacing', 'text-align', 'text-transform', 'white-space-collapse', 'text-wrap-mode',
    'visibility', 'border-collapse', '-webkit-border-horizontal-spacing', '-webkit-border-vertical-spacing', 'word-break', 'overflow-wrap', 'list-style-type', 'direction'];
  // backface-visibility: the back of a card that turns over is hidden while it faces away (it showed mirrored over the front, 2026-12-05).
  const PAINT = ['opacity', 'transform', 'transform-origin', 'backface-visibility'];
  const SVG = ['display', 'visibility', 'opacity', 'fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'fill-opacity', 'stroke-opacity', 'stop-color', 'stop-opacity', 'text-anchor', 'dominant-baseline',
    'font-family', 'font-size', 'font-weight', 'color', 'clip-path', 'transform'];
  const HTML_PROPS = [...BOX, ...TEXT, ...PAINT, 'fill', 'stroke'];
  const PROPS = [...new Set([...HTML_PROPS, ...SVG])];
  // The output is read back by the HTML parser, which moves things when a tag may not stand where it
  // is (a <div> inside a <p> ends the paragraph; ChatGPT builds its page by script, where anything
  // goes). Since every element starts from all:unset, the tag does not matter for how it looks, so
  // only tags the parser leaves alone are written.
  const TABLE_PARENT = {thead:['table'], tbody:['table'], tfoot:['table'], tr:['thead', 'tbody', 'tfoot'], td:['tr'], th:['tr']};
  const GONE = new Set(['script', 'style', 'iframe', 'frame', 'object', 'embed', 'video', 'audio', 'link', 'meta', 'base', 'template', 'noscript', 'form', 'select', 'option', 'title', 'desc']);
  const FRAMES = /^(iframe|frame|object|embed|video|audio)$/;
  const SVG_TAGS = new Set(['svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'tspan', 'defs', 'linearGradient', 'radialGradient', 'stop', 'clipPath', 'mask', 'foreignObject']);
  // Written on an SVG element as they stand when they are plain words and numbers (an icon's own fill-rule).
  const SVG_PLAIN = new Set(['fill', 'stroke', 'fill-rule', 'clip-rule', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'opacity', 'fill-opacity', 'stroke-opacity']);
  const SVG_ATTRS = new Set(['viewBox', 'preserveAspectRatio', 'd', 'points', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'width', 'height', 'dx', 'dy', 'offset', 'gradientUnits', 'gradientTransform', 'spreadMethod', 'clipPathUnits', 'maskUnits', 'transform', 'textLength', 'pathLength']);
  const INLINE = /^(inline|inline-block|inline-flex|inline-grid|contents)$/;
  // The paper a ChatGPT animation's placeholder is drawn on (fast-content.js placeholderSvg), for a
  // widget copied in the light theme and in the dark one (told by the colour of its text).
  const PAPER = {light:{paper:'#FBFBF9', line:'#ECECE6', edge:'#E2E2DD', curve:'#C3CFC5', tag:'#FFFFFF', tagEdge:'#D3DBD4', sign:'#7F8F83'},
    dark:{paper:'#2A2B29', line:'#353734', edge:'#40423E', curve:'#4C574E', tag:'#1F201E', tagEdge:'#4C574E', sign:'#9AA99E'}};
  // "No picture": the shape of Lucide's image-off, as one path (ISC, see THIRD_PARTY_NOTICES.md).
  const NO_PICTURE = 'M2 2L22 22M10.41 10.41a2 2 0 1 1-2.83-2.83M13.5 13.5L6 21M18 12L21 15M3.59 3.59A1.99 1.99 0 0 0 3 5v14a2 2 0 0 0 2 2h14c.55 0 1.052-.22 1.41-.59M21 15V5a2 2 0 0 0-2-2H9';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[c]));
  // A computed value as it may stand in the output, or '' to leave the declaration out.
  const safeValue = (v, ids) => {
    if (typeof v !== 'string' || v.length > 2000 || /[<>{}\\]|\/\*|@import|expression\s*\(|javascript:/i.test(v)) return '';
    if (/url\s*\(/i.test(v)) {const m = /^url\(\s*["']?#([\w:.-]+)["']?\s*\)$/.exec(v.trim());return m && ids ? `url(#${ids(m[1])})` : '';}
    return v.replace(/;/g, '');
  };

  // tree: {t tag, svg 0|1, a attributes, s computed style (the root's whole, the others' where it
  //   differs from the parent's), r [x, y, width, height], c children (strings and trees), v typed
  //   value, pic data: URL, before/after {content, s}}.
  // initial: {property: initial computed value} for every name in PROPS.
  // opts.prefix: unique per fragment. opts.lang. opts.backdrop: the colour behind the block where it is not white.
  function freeze(tree, initial, opts = {}) {
    const prefix = opts.prefix || 'fz';
    const ids = id => `${prefix}-${String(id).replace(/[^\w-]/g, '_')}`;
    const classes = new Map(), stats = {elements:0, pictures:0, pictureBytes:0, noPicture:0, shown:0, lost:[]};
    const cls = decl => {let c = classes.get(decl);if (!c) classes.set(decl, c = {name:'', n:0, decl});c.n++;return c;};
    const declare = (full, parent, props, skip) => {
      let s = '';
      const none = side => full[`border-${side}-style`] === 'none' || full[`border-${side}-width`] === '0px';
      for (const p of props) {
        if (skip && skip(p)) continue;
        const v = full[p];if (v == null) continue;
        const base = INHERITED.has(p) ? (parent ? parent[p] : initial[p]) : initial[p];
        let m;
        // A border is written whole or not at all: after all:unset a style alone would be 3px wide,
        // and its initial colour is the text colour of this element, not of the one the values came from.
        if ((m = /^border-(top|right|bottom|left)-(width|style|color)$/.exec(p))) {if (none(m[1])) continue;}
        else if (v === base) continue;
        if (/^(top|right|bottom|left|z-index)$/.test(p) && full.position === 'static') continue;
        if (p === 'transform-origin' && full.transform === 'none') continue;
        if (/^-webkit-border-(horizontal|vertical)-spacing$/.test(p) && !/^table/.test(full.display)) continue;
        const safe = safeValue(v, ids);if (!safe && p !== 'background-image') continue;
        s += `${p}:${safe || 'none'};`;
      }
      return s;
    };
    const sized = node => node.r[2] > 0 && node.r[3] > 0;
    // In a column narrower than the block was, the whole of it is made smaller, as a picture would be:
    // it is always laid out at the width it had. (ChatGPT itself changes the arrangement there, by
    // rules a computed style does not show.)
    const fit = Math.max(1, Math.ceil(tree.r[2]));
    const walk = (node, parentFull, inSvg, isRoot, parentName, inLink) => {
      const full = {...parentFull, ...node.s};
      const tag = node.t;
      if (GONE.has(tag) || full.display === 'none') {if (FRAMES.test(tag) && node.r[2] > 0) stats.lost.push(tag);return null;}
      stats.elements++;
      if (node.svg || inSvg) {
        if (!SVG_TAGS.has(tag)) {if (sized(node)) stats.lost.push(tag);return null;}
        let attrs = '';
        for (const a in node.a) {
          if (SVG_ATTRS.has(a)) {if (!/[<>"]/.test(node.a[a]) && node.a[a].length < 200000) attrs += ` ${a}="${esc(node.a[a])}"`;}
          else if (SVG_PLAIN.has(a)) {if (/^[\w#.%-]{1,40}$/.test(node.a[a])) attrs += ` ${a}="${node.a[a]}"`;}
          else if (a === 'id' && inSvg) attrs += ` id="${ids(node.a[a])}"`;
        }
        // The root <svg> is a box in the HTML around it; what is inside it is styled as SVG.
        const outer = tag === 'svg' && !inSvg;
        if (outer && sized(node)) stats.shown++;
        const item = {open:`<${tag}${attrs}`, c:cls(declare(full, parentFull, outer ? [...BOX.filter(p => !/^(flex|grid|justify|align|order|table)/.test(p)), ...SVG] : SVG, null)), kids:[], close:`</${tag}>`};
        // HTML inside a drawing (a chart's axis labels): back to the HTML rules from here.
        for (const ch of node.c) {if (typeof ch === 'string') {if (/^(text|tspan)$/.test(tag)) item.kids.push(esc(ch));} else {const k = walk(ch, full, tag !== 'foreignObject', false, '', inLink);if (k) item.kids.push(k);}}
        return item;
      }
      let name = INLINE.test(full.display) ? 'span' : 'div', attrs = '', missing = false;
      if (tag === 'table' || (TABLE_PARENT[tag] && TABLE_PARENT[tag].includes(parentName))) name = tag;
      if (tag === 'a' && !inLink) {const href = node.a.href || '';if (/^https:\/\/[^\s"<>]+$/i.test(href)) {name = 'a';attrs += ` href="${esc(href)}" target="_blank" rel="noopener noreferrer"`;}}
      if (name === 'td' || name === 'th') for (const a of ['colspan', 'rowspan']) if (/^\d{1,3}$/.test(node.a[a] || '')) attrs += ` ${a}="${node.a[a]}"`;
      // What a canvas shows cannot be trusted to come back (a map drawn with WebGL gave an empty picture, 2026-12-03).
      if (tag === 'canvas' && sized(node)) stats.lost.push('canvas');
      if (tag === 'img') {
        if (typeof node.pic === 'string' && /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(node.pic)) {name = 'img';attrs += ` src="${node.pic}" alt="${esc(node.a.alt || '')}"`;stats.pictures++;stats.shown++;stats.pictureBytes += node.pic.length;}
        else {name = 'span';if (sized(node)) {stats.noPicture++;missing = true;}}
      }
      // A browser sets what is in a button in the middle of its height; a div does that as a column.
      // What is in it stays laid out as it was, in a block of its own inside that column.
      const button = tag === 'button' && /^(block|inline-block|flow-root)$/.test(full.display);
      // The block stood in ChatGPT's column as an item of a flex box, so a margin of its first or last
      // child stayed inside it; alone in the shadow root it would fall out of it (a chart, 2026-12-03).
      const own = button ? {...full, display:full.display === 'inline-block' ? 'inline-flex' : 'flex', 'flex-direction':'column', 'justify-content':'center'} : isRoot && full.display === 'block' ? {...full, display:'flow-root'} : full;
      let decl = declare(own, isRoot ? null : parentFull, HTML_PROPS, isRoot ? p => /^margin-/.test(p) : null);
      // A picture that could not be copied: its place stays, as the placeholder of a ChatGPT animation
      // looks (graph paper, a faint line, a thin border), with a sign for a missing picture from 24 px
      // and no words (chosen 2026-12-04). Its address is not written anywhere.
      let label = null, paper = null;
      if (missing) {
        const w = node.r[2], h = node.r[3], side = Math.min(w, h), large = side >= 160, step = large ? 24 : 12, rgb = (full.color || '').match(/[\d.]+/g) || [];
        const c = /^rgb/.test(full.color || '') && (+rgb[0] + +rgb[1] + +rgb[2]) / 3 > 140 ? PAPER.dark : PAPER.light;
        decl += `display:${INLINE.test(full.display) ? 'inline-grid' : 'grid'};grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr);align-items:center;justify-items:center;overflow-x:hidden;overflow-y:hidden;background-color:${c.paper};box-shadow:inset 0 0 0 1px ${c.edge};`;
        if (side >= 24) decl += `background-image:linear-gradient(${c.line} 1px,transparent 1px),linear-gradient(90deg,${c.line} 1px,transparent 1px);background-size:${step}px ${step}px;background-position:center;`;
        // From 40 px a line: on a large place the curve of that placeholder in its own proportions, on a
        // smaller one a single rise stretched to the place (the curve was too busy there).
        if (side >= 40) paper = {open:large ? '<svg viewBox="0 0 720 260"' : '<svg viewBox="0 0 100 100" preserveAspectRatio="none"', c:cls('display:block;grid-area:1/1;width:100%;height:100%;'), close:'</svg>',
          kids:[{open:`<path d="${large ? 'M0 161C144 52 252 52 360 130S576 221 720 91' : 'M0 90C45 88 80 60 100 10'}"`, c:cls(`fill:none;stroke:${c.curve};stroke-width:${large ? 3 : side >= 72 ? 2 : 1.5};stroke-linecap:round;vector-effect:non-scaling-stroke;`), kids:[], close:'</path>'}]};
        // The sign: straight on the paper under 40 px, on a round white chip from there.
        if (side >= 24) {
          const px = side >= 72 ? 16 : side >= 40 ? 14 : 12, pad = side >= 72 ? 8 : 5;
          const sign = {open:'<svg viewBox="0 0 24 24"', c:cls(`display:block;flex-shrink:0;width:${px}px;height:${px}px;`), close:'</svg>',
            kids:[{open:`<path d="${NO_PICTURE}"`, c:cls(`fill:none;stroke:${c.sign};stroke-width:2;stroke-linecap:round;stroke-linejoin:round;`), kids:[], close:'</path>'}]};
          label = {open:'<span', close:'</span>', kids:[sign], c:cls('display:flex;grid-area:1/1;' + (side >= 40 ? `box-sizing:border-box;padding:${pad}px;border-radius:999px;background-color:${c.tag};box-shadow:inset 0 0 0 1.5px ${c.tagEdge};` : ''))};
        }
      }
      if (isRoot) decl += `zoom:min(1,tan(atan2(100cqw,${fit}px)));`;
      const item = {open:`<${name}${attrs}`, c:cls(decl), kids:[], close:name === 'img' ? '' : `</${name}>`};
      if (name === 'img') return item;
      if (missing) {if (paper) item.kids.push(paper);if (label) item.kids.push(label);return item;}
      const pseudo = key => {
        const p = node[key];if (!p) return;
        const pf = {...full, ...p.s};if (pf.display === 'none') return;
        const text = /^"(.*)"$/.exec(p.content)?.[1] || '';
        item.kids.push({open:'<span', c:cls(declare(pf, full, HTML_PROPS, null)), kids:text ? [esc(text.replace(/\\(.)/g, '$1'))] : [], close:'</span>'});stats.elements++;
      };
      pseudo('before');
      // What was typed in a box stands there as text.
      if (/^(input|textarea)$/.test(tag) && node.v) {item.kids.push(esc(node.v));stats.shown++;}
      for (const ch of node.c) {if (typeof ch === 'string') {item.kids.push(esc(ch));if (ch.trim() && sized(node)) stats.shown++;} else {const k = walk(ch, full, false, false, button ? '' : name, inLink || name === 'a');if (k) item.kids.push(k);}}
      pseudo('after');
      if (button) item.kids = [{open:'<div', c:cls('display:block;'), kids:item.kids, close:'</div>'}];
      return item;
    };
    const top = walk(tree, null, false, true, '', false);
    // A style used once stands on its element; one used more often becomes a class.
    let n = 0, css = '';const label = i => {let s = '';do {s = String.fromCharCode(97 + i % 26) + s;i = Math.floor(i / 26) - 1;} while (i >= 0);return s;};
    for (const c of [...classes.values()].sort((a, b) => b.n - a.n)) if (c.decl && c.n > 1) {c.name = label(n++);css += `.${c.name}{${c.decl}}`;}
    const print = item => typeof item === 'string' ? item : `${item.open}${item.c.name ? ` class="${item.c.name}"` : item.c.decl ? ` style="${esc(item.c.decl)}"` : ''}>${item.kids.map(print).join('')}${item.close}`;
    const body = top ? print(top) : '';
    // :host — nothing comes in from the page, a wide widget scrolls in its own box, and nothing inside
    // can be placed outside it (contain makes fixed positions stay in the box).
    const backdrop = /^rgba?\([\d., ]+\)$/.test(opts.backdrop || '') ? `;background-color:${opts.backdrop}` : '';
    const head = `:host{all:initial;display:block;max-width:100%;overflow-x:auto;contain:content;container-type:inline-size${backdrop}}:not(svg *),foreignObject *{all:unset}style{display:none}`;
    const html = `<div class="fz"${/^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(opts.lang || '') ? ` lang="${opts.lang}"` : ''}><template shadowrootmode="open"><style>${head}${css}</style>${body}</template></div>`;
    return {html, stats};
  }

  // The page side: a block of the page read into a tree, and frozen. null: not kept this way (see above).
  // opts.fetchImage(url) → Blob: the extension's own way to a picture the page may not read.
  const initials = new WeakMap(), sprites = new Map();let count = 0;
  async function take(block, opts = {}) {
    const doc = block.ownerDocument, win = doc.defaultView, style = (el, pseudo) => win.getComputedStyle(el, pseudo);
    const seen = el => {const r = el.getBoundingClientRect();return r.width > 0 && r.height > 0;};
    // Known before anything is read: something in it cannot be kept.
    if ([...block.querySelectorAll('iframe,frame,object,embed,video,audio,canvas')].some(seen)) return null;
    const read = cs => {const o = {};for (const p of PROPS) o[p] = cs.getPropertyValue(p);return o;};
    const diff = (o, base) => {const d = {};for (const p in o) if (o[p] !== base[p]) d[p] = o[p];return d;};
    let initial = initials.get(doc);
    if (!initial) {const probe = doc.createElement('div');probe.style.cssText = 'all:initial';doc.documentElement.append(probe);initial = read(style(probe));probe.remove();initials.set(doc, initial);}
    const dataUrl = blob => new Promise((ok, no) => {const fr = new win.FileReader();fr.onload = () => ok(fr.result);fr.onerror = no;fr.readAsDataURL(blob);});
    // As small as it is shown (twice that, for sharp screens).
    const shrink = async (source, w, h, box, contain) => {
      const k = w > 0 && h > 0 ? Math.min(1, 2 * Math.max(box.width / w, box.height / h)) : 0;
      const c = new OffscreenCanvas(Math.max(1, Math.round(k && !contain ? w * k : box.width * 2)), Math.max(1, Math.round(k && !contain ? h * k : box.height * 2))), g = c.getContext('2d');
      // A drawing (SVG) with no size of its own fills the box it is given without being stretched,
      // set in the middle; a picture of it has to be drawn the same way (a weather card's bars).
      if (contain && k) {const s = Math.min(c.width / w, c.height / h);g.drawImage(source, (c.width - w * s) / 2, (c.height - h * s) / 2, w * s, h * s);}
      else g.drawImage(source, 0, 0, c.width, c.height);
      return dataUrl(await c.convertToBlob({type:'image/webp', quality:.9}));
    };
    const picture = async el => {
      const box = el.getBoundingClientRect(), src = el.currentSrc || el.src || '';if (!(box.width > 0 && box.height > 0)) return null;
      // First the picture as the page already holds it (its own site's, or one written into the page as
      // data:); one of another site may not be read back, and is fetched: by the page, then by the extension.
      try {return await shrink(el, el.naturalWidth, el.naturalHeight, box, /^data:image\/svg|\.svg([?#]|$)/i.test(src) && style(el).objectFit === 'fill');} catch {}
      if (!/^https:/.test(src)) return null;
      for (const get of [async () => (await fetch(src)).blob(), opts.fetchImage && (() => opts.fetchImage(src))]) {
        if (!get) continue;
        try {const blob = await get();if (!/^image\//.test(blob.type) || blob.size > 8e6) continue;
          const bitmap = await createImageBitmap(blob);try {return await shrink(bitmap, bitmap.width, bitmap.height, box, false);} finally {bitmap.close?.();}} catch {}
      }
      return null;
    };
    // An icon drawn with <use>: the symbol's own shapes go in its place (ChatGPT keeps its icons in
    // one file on its own site; read once).
    const plain = el => ({t:el.localName, svg:1, a:Object.fromEntries([...el.attributes].map(a => [a.name, a.value])), s:{}, r:[0, 0, 0, 0], c:[...el.children].map(plain)});
    const symbol = async el => {
      const href = el.getAttribute('href') || el.getAttribute('xlink:href') || '', at = href.indexOf('#');if (at < 0) return null;
      const file = href.slice(0, at), id = href.slice(at + 1);let from = doc;
      if (file) {
        let url;try {url = new URL(file, doc.baseURI);} catch {return null;}
        if (url.origin !== win.location.origin) return null;
        if (!sprites.has(url.href)) sprites.set(url.href, fetch(url.href).then(r => r.ok ? r.text() : '').then(text => text ? new DOMParser().parseFromString(text, 'image/svg+xml') : null).catch(() => null));
        from = await sprites.get(url.href);
      }
      const sym = from?.getElementById(id);if (!sym) return null;
      return {viewBox:sym.getAttribute('viewBox') || '', c:[...sym.children].map(plain)};
    };
    const copy = async (el, parentStyle) => {
      const cs = read(style(el)), r = el.getBoundingClientRect(), tag = el.localName;
      const node = {t:tag, svg:el.namespaceURI === 'http://www.w3.org/2000/svg' ? 1 : 0, a:{}, s:parentStyle ? diff(cs, parentStyle) : cs, r:[r.x, r.y, r.width, r.height], c:[]};
      if (tag === 'use' && node.svg) {const sym = await symbol(el);if (sym) return {t:'svg', svg:1, a:{viewBox:sym.viewBox}, s:node.s, r:node.r, c:sym.c};return node;}
      for (const at of el.attributes) if (at.name !== 'style' && at.value.length < 200000) node.a[at.name] = at.value;
      if (/^(input|textarea)$/.test(tag) && typeof el.value === 'string') node.v = el.value;
      if (tag === 'img') node.pic = await picture(el);
      if (!node.svg) for (const [pseudo, key] of [['::before', 'before'], ['::after', 'after']]) {
        const p = style(el, pseudo);if (p.content === 'none' || p.content === 'normal') continue;
        node[key] = {content:p.content, s:diff(read(p), cs)};
      }
      if (GONE.has(tag)) return node;
      for (const ch of el.childNodes) {
        if (ch.nodeType === 3) {if (ch.nodeValue) node.c.push(ch.nodeValue);}
        else if (ch.nodeType === 1) node.c.push(await copy(ch, cs));
      }
      return node;
    };
    const tree = await copy(block, null);
    // On a dark page the block's own colours are meant for the dark behind it; a light page's own
    // off-white is left out (the export's page is white, and a grey box stood out on it, 2026-12-03).
    let backdrop = '';for (let el = block; el; el = el.parentElement) {const c = style(el).backgroundColor;if (c && !/^rgba\(.*,\s*0\)$|^transparent$/.test(c)) {const n = (c.match(/[\d.]+/g) || []).slice(0, 3).map(Number);backdrop = n.length === 3 && (n[0] + n[1] + n[2]) / 3 < 128 ? c : '';break;}}
    const out = freeze(tree, initial, {prefix:`fz${++count}`, lang:doc.documentElement.lang, backdrop});
    return out.stats.lost.length || !out.stats.shown ? null : out.html;
  }
  // A price chart kept as HTML is only its drawn line: the values ChatGPT shows under the pointer are
  // not in it. They are in the conversation's data (state: the widget's resolved result,
  // timeframe_configs[range].chart.data = [{close, formatted, price_formatted}]), and the line's own
  // path names where each one stands. Added only when the two agree: a line of exactly as many points
  // as one range has, left to right, its highest and lowest point at that range's highest and lowest
  // price (the chart on the page may be newer than the data, or show another range: then nothing).
  // No script: each point has a strip, and its label shows while the pointer is over the strip.
  const HOVER_CSS = '.x-hv>rect{fill:transparent}.x-tip{display:none;pointer-events:none}.x-hv:hover>.x-tip{display:inline}.x-tip path{fill:none;stroke:rgba(0,0,0,.25)}.x-tip circle{fill:#fff;stroke:#0d0d0d;stroke-width:2}.x-tip rect{fill:#fff;stroke:rgba(0,0,0,.15)}.x-tip text{fill:#0d0d0d;font:600 14px system-ui,sans-serif}.x-tip tspan{fill:#5d5d5d;font-weight:400;font-size:12px}';
  const vertices = d => {
    if (!/^M[\d\s.,eLC-]+$/.test(d)) return null;
    const out = [];
    for (const part of d.match(/[MLC][^MLC]*/g)) {const n = (part.match(/-?\d*\.?\d+(?:e-?\d+)?/g) || []).map(Number);if (n.length !== (part[0] === 'C' ? 6 : 2) || !n.every(Number.isFinite)) return null;out.push(n.slice(-2));}
    return out;
  };
  function hover(html, state) {
    try {
      const cfg = state?.timeframe_configs;if (typeof html !== 'string' || !cfg || typeof cfg !== 'object' || html.includes('x-hv')) return html;
      const ranges = [...new Set([state.default_range, ...Object.keys(cfg)])].map(k => cfg[k]?.chart?.data).filter(d => Array.isArray(d) && d.length > 1 && d.length <= 2000 && d.every(p => Number.isFinite(p?.close)));
      for (const m of html.matchAll(/<svg\b[^>]*>[\s\S]*?<\/svg>/g)) {
        const svg = m[0], box = /^<svg\b[^>]*\sviewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg);if (!box) continue;
        for (const p of svg.matchAll(/<path\b[^>]*\sd="([^"]*)"/g)) {
          const pts = vertices(p[1]);if (!pts || pts.some((q, i) => i && q[0] <= pts[i - 1][0])) continue;
          const ys = pts.map(q => q[1]), top = ys.indexOf(Math.min(...ys)), low = ys.indexOf(Math.max(...ys));
          const data = ranges.find(d => d.length === pts.length && d[top].close === Math.max(...d.map(q => q.close)) && d[low].close === Math.min(...d.map(q => q.close)));if (!data) continue;
          // The plot: the chart's own clip, else the whole drawing.
          const clip = /<clipPath\b[^>]*><rect\b([^>]*)>/.exec(svg), at = k => {const v = clip && new RegExp(`\\s${k}="([\\d.]+)"`).exec(clip[1]);return v ? Number(v[1]) : NaN;};
          const W = Number(box[1]), y0 = Number.isFinite(at('y')) ? at('y') : 0, H = Number.isFinite(at('height')) ? at('height') : Number(box[2]) - y0, n = v => +v.toFixed(1);
          const marks = pts.map(([x, y], i) => {
            const a = String(data[i].price_formatted ?? data[i].close), b = String(data[i].formatted ?? ''), w = Math.ceil(20 + Math.max(a.length * 8.6, b.length * 6.6));
            const last = pts.length - 1, left = (x + pts[i ? i - 1 : 1][0]) / 2 - (i ? 0 : pts[1][0] - x), right = (x + pts[i < last ? i + 1 : last - 1][0]) / 2 + (i < last ? 0 : x - pts[last - 1][0]);
            return `<g class="x-hv"><rect x="${n(left)}" y="${n(y0)}" width="${n(right - left)}" height="${n(H)}"></rect><g class="x-tip" transform="translate(${n(x)} 0)"><path d="M0 ${n(y0)}V${n(y0 + H)}"></path><circle cy="${n(y)}" r="4"></circle><g transform="translate(${x + 10 + w > W ? -10 - w : 10} ${n(y0 + 4)})"><rect width="${w}" height="${b ? 46 : 30}" rx="8"></rect><text x="10" y="20">${esc(a)}${b ? `<tspan x="10" dy="17">${esc(b)}</tspan>` : ''}</text></g></g></g>`;
          }).join('');
          const end = m.index + svg.length - 6, style = html.indexOf('</style>');if (style < 0 || style > m.index) return html;
          return html.slice(0, style) + HOVER_CSS + html.slice(style, end) + marks + html.slice(end);
        }
      }
    } catch {}
    return html;
  }
  // A chart kept as HTML is only its drawing: what ChatGPT shows under the pointer is made by its script.
  // The numbers are in the answer (items: one for each row of the chart's data, {title, lines:[{text, value}]}),
  // and the drawing says where each row stands: its points, when it has one for every row of every line
  // (in the order of the rows), else the rows share the plot evenly (bars; opts.across: from top to bottom).
  // The plot is the chart's own clip; a drawing without one (a pie) is left as it is. No script, as above.
  const LABEL_CSS = '.x-hv>rect,.x-hv>path{fill:transparent}.x-lb{display:none;pointer-events:none}.x-hv:hover>.x-lb{display:inline}.x-lb path{fill:none;stroke:rgba(0,0,0,.2)}.x-lb rect{fill:#fff;stroke:rgba(0,0,0,.14)}.x-lb text{fill:#5d5d5d;font:13px system-ui,sans-serif}.x-lb .x-t,.x-lb .x-v{fill:#0d0d0d;font-weight:600}';
  function labels(html, items, opts = {}) {
    try {
      if (typeof html !== 'string' || !Array.isArray(items) || items.length < 1 || items.length > 400 || html.includes('x-hv')) return html;
      const style = html.indexOf('</style>'), wide = s => [...String(s)].reduce((a, c) => a + (c.charCodeAt(0) > 0x2e7f ? 13 : 7.2), 0), n = v => +v.toFixed(1), N = items.length;
      // A pie has no rows across a plot: each row is a slice, in the order of the rows, and the label stands at
      // the slice. Kept only when the drawing has a slice for each row and each is as wide as its row's share
      // (items[i].share), so a label never names another slice.
      if (opts.pie) {
        const total = items.reduce((a, i) => a + (i.share > 0 ? i.share : 0), 0), arc = /^\s*M\s*(-?[\d.]+)[\s,]+(-?[\d.]+)\s*A\s*(-?[\d.]+)[\s,]+(-?[\d.]+)[\s,]+(-?[\d.]+)[\s,]+([01])[\s,]+([01])[\s,]+(-?[\d.]+)[\s,]+(-?[\d.]+)/;
        for (const m of html.matchAll(/<svg\b([^>]*)>[\s\S]*?<\/svg>/g)) {
          const svg = m[0], width = Number(/\swidth="([\d.]+)"/.exec(m[1])?.[1]);if (style < 0 || style > m.index || !(total > 0)) continue;
          const slices = [...svg.matchAll(/<path\b([^>]*)>/g)].map(c => {
            const cx = Number(/\scx="(-?[\d.]+)"/.exec(c[1])?.[1]), cy = Number(/\scy="(-?[\d.]+)"/.exec(c[1])?.[1]), d = /\sd="([^"]*)"/.exec(c[1])?.[1], a = arc.exec(d || '');
            if (!a || !Number.isFinite(cx) || !Number.isFinite(cy)) return null;
            const from = Math.atan2(a[2] - cy, a[1] - cx), to = Math.atan2(a[9] - cy, a[8] - cx), way = a[7] === '1' ? 1 : -1;
            let turn = ((to - from) * way) % (2 * Math.PI);if (turn < 0) turn += 2 * Math.PI;if (N === 1 || (a[6] === '1' && turn < .01)) turn = 2 * Math.PI;
            const mid = from + way * turn / 2, r = Number(a[3]) * .75;
            return {d, turn, x:cx + r * Math.cos(mid), y:cy + r * Math.sin(mid), fill:/\sfill="(#[0-9a-fA-F]{3,8})"/.exec(c[1])?.[1]};
          }).filter(Boolean);
          if (slices.length !== N || slices.some((s, i) => !(items[i].share >= 0) || Math.abs(s.turn / (2 * Math.PI) - items[i].share / total) > .03)) continue;
          const marks = slices.map((s, i) => {
            const rows = (items[i].lines || []).slice(0, 12), w = Math.ceil(24 + Math.max(...rows.map(r => 16 + wide(r.text ?? '') + 10 + wide(r.value ?? '')))), h = 14 + 18 * rows.length;
            const text = rows.map((r, j) => `${s.fill ? `<circle cx="16" cy="${16 + 18 * j}" r="4" fill="${s.fill}"></circle>` : ''}<text x="${s.fill ? 26 : 12}" y="${20 + 18 * j}">${esc(r.text ?? '')}<tspan class="x-v" dx="10">${esc(r.value ?? '')}</tspan></text>`).join('');
            return `<g class="x-hv"><path d="${s.d}"></path><g class="x-lb"><g transform="translate(${n(width > 0 && s.x + 12 + w > width ? s.x - 12 - w : s.x + 12)} ${n(Math.max(s.y - h / 2, 2))})"><rect width="${w}" height="${h}" rx="8"></rect>${text}</g></g></g>`;
          }).join('');
          const end = m.index + svg.length - 6;
          return html.slice(0, style) + LABEL_CSS + html.slice(style, end) + marks + html.slice(end);
        }
        return html;
      }
      for (const m of html.matchAll(/<svg\b[^>]*>[\s\S]*?<\/svg>/g)) {
        const svg = m[0], clip = /<clipPath\b[^>]*><rect\b([^>]*)>/.exec(svg);if (!clip || style < 0 || style > m.index) continue;
        const at = k => {const v = new RegExp(`\\s${k}="(-?[\\d.]+)"`).exec(clip[1]);return v ? Number(v[1]) : NaN;}, X = at('x'), Y = at('y'), W = at('width'), H = at('height');
        if (![X, Y, W, H].every(Number.isFinite) || !(W > 0 && H > 0)) continue;
        // A point is a circle, or the mark of a scatter chart (a path that names its centre).
        const dots = [...svg.matchAll(/<(?:circle|path)\b([^>]*)>/g)].map(c => ({x:Number(/\scx="(-?[\d.]+)"/.exec(c[1])?.[1]), y:Number(/\scy="(-?[\d.]+)"/.exec(c[1])?.[1]), fill:/\sfill="(#[0-9a-fA-F]{3,8})"/.exec(c[1])?.[1]})).filter(d => Number.isFinite(d.x) && Number.isFinite(d.y));
        const pointed = !opts.across && dots.length >= N && dots.length % N === 0, sets = pointed ? dots.length / N : 0;
        const pos = items.map((x, i) => pointed ? dots[i].x : opts.across ? Y + (i + .5) * H / N : X + (i + .5) * W / N);
        // Each row's strip reaches half way to the rows beside it (the rows of a scatter chart are not in order).
        const order = pos.map((p, i) => i).sort((a, b) => pos[a] - pos[b]), lo = opts.across ? Y : X, hi = lo + (opts.across ? H : W);
        const marks = order.map((i, k) => {
          const p = pos[i], from = k ? (p + pos[order[k - 1]]) / 2 : lo, to = k < N - 1 ? (p + pos[order[k + 1]]) / 2 : hi, rows = (items[i].lines || []).slice(0, 12), title = String(items[i].title ?? '');
          const w = Math.ceil(24 + Math.max(wide(title), ...rows.map(r => 16 + wide(r.text ?? '') + 10 + wide(r.value ?? '')))), h = 14 + 18 * (rows.length + (title ? 1 : 0));
          const text = (title ? `<text class="x-t" x="12" y="20">${esc(title)}</text>` : '') + rows.map((r, j) => {const y = 20 + 18 * (j + (title ? 1 : 0)), c = pointed && sets === rows.length ? dots[j * N + i].fill : null;
            return `${c ? `<circle cx="16" cy="${y - 4}" r="4" fill="${c}"></circle>` : ''}<text x="${c ? 26 : 12}" y="${y}">${esc(r.text ?? '')}<tspan class="x-v" dx="10">${esc(r.value ?? '')}</tspan></text>`;}).join('');
          const strip = opts.across ? `<rect x="${n(X)}" y="${n(from)}" width="${n(W)}" height="${n(to - from)}"></rect>` : `<rect x="${n(from)}" y="${n(Y)}" width="${n(to - from)}" height="${n(H)}"></rect>`;
          const box = opts.across ? `translate(${n(X + W - w - 8)} ${n(Math.min(Math.max(p - h / 2, Y), Y + H - h))})` : `translate(${n(p + 10 + w > X + W ? p - 10 - w : p + 10)} ${n(Y + 4)})`;
          return `<g class="x-hv">${strip}<g class="x-lb">${opts.across ? '' : `<path d="M${n(p)} ${n(Y)}V${n(Y + H)}"></path>`}<g transform="${box}"><rect width="${w}" height="${h}" rx="8"></rect>${text}</g></g></g>`;
        }).join('');
        const end = m.index + svg.length - 6;
        return html.slice(0, style) + LABEL_CSS + html.slice(style, end) + marks + html.slice(end);
      }
    } catch {}
    return html;
  }
  root.ChatExportWidgetFreeze = {freeze, take, hover, labels, PROPS};
  if (typeof module !== 'undefined') module.exports = root.ChatExportWidgetFreeze;
})(typeof globalThis !== 'undefined' ? globalThis : this);
