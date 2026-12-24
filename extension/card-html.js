// Cards as HTML for Obsidian notes. draw() runs in the sandbox page, where a card has a layout: it
// turns one drawn card into a single line of HTML with inline styles, since Obsidian keeps those and
// drops <style>, class rules and scripts. Greys become Obsidian's theme variables (with the card's own
// colour behind them), so a card follows light and dark. finish() runs on the ChatGPT page at export:
// it puts in the saved pictures' paths and the formulas, and check() refuses anything but the short
// list of tags, attributes and styles below; such a card stays a picture.
(function(root) {
  'use strict';
  // Marks in the drawn HTML, filled in by finish(): picture n, formula n, and the prefix of SVG ids.
  const OPEN = '\ue000', CLOSE = '\ue001', mark = (kind, n = '') => `${OPEN}${kind}${n}${CLOSE}`;
  const MAX = 200 * 1024;
  // Cards that do something, and what a note has no HTML for (an embedded app, a map, a ChatGPT
  // animation), stay pictures. A code block's text is read from the tree by its type.
  const NOT_HTML = new Set(['input','textarea','checkbox','radio','radio-group','slider','select','segmented-control','date-picker','button','form','pressable','popover','popover-trigger','popover-content','__chatgptClientDefinedWidget','map-image','learning-image']);
  function usable(tree) {
    let ok = true, pictures = true;
    (function walk(n) {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) {n.forEach(walk);return;}
      if (NOT_HTML.has(n.type)) ok = false;
      // A picture that is not there would change the layout; one made by code has no path yet.
      if (n.type === 'image' && n.props?.src && (!n.props.data || /^sandbox:/.test(n.props.src))) pictures = false;
      walk(n.children);
    })(tree);
    return ok && pictures;
  }
  // The card's HTML with real links, every source of a citation, its pictures by their address and its
  // formulas as marks. R is ChatExportDilRender.
  function markup(tree, R) {
    const images = new Map();
    (function walk(n) {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) {n.forEach(walk);return;}
      if (n.type === 'image' && n.props?.data) images.set(n.props.data, {src:n.props.src, alt:String(n.props.alt || '')});
      walk(n.children);
    })(tree);
    const escape = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
    const html = R.toHtml(tree, {live:true, math:(tex, block) => `<span data-tex="${escape(tex)}"${block ? ' data-block="1"' : ''}>${R.texHtml(tex)}</span>`});
    return {html, images};
  }
  const KEEP = new Set(['a','details','summary','sup','sub','table','tbody','thead','tr','td','th','ul','ol','li','em','s','u','del','code','pre','mark','blockquote']);
  const BLOCK = new Set(['ul','ol','li','pre','blockquote','table']);
  const px = v => Math.round(parseFloat(v) * 10) / 10 || 0;
  const rgb = v => {const m = /rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/.exec(v);return m ? [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] : null;};
  const grey = c => Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]) < 12;
  const hex = v => {const c = rgb(v);return c && c[3] === 1 ? `#${c.slice(0, 3).map(x => Math.round(x).toString(16).padStart(2, '0')).join('')}` : String(v).replace(/, /g, ',');};
  const themed = (name, v) => `var(--${name},${hex(v)})`;
  // White words stand on a colour of their own.
  const ink = v => {const c = rgb(v);if (!c || !grey(c)) return hex(v);return c[0] > 220 ? hex(v) : themed(c[0] < 60 && c[3] > .9 ? 'text-normal' : c[0] < 115 ? 'text-muted' : 'text-faint', v);};
  const fill = v => {const c = rgb(v);if (!c || c[3] === 0) return '';if (!grey(c)) return hex(v);if (c[3] === 1 && c[0] > 252) return '';return c[0] > 200 || c[3] < .2 ? themed('background-secondary', v) : c[0] < 60 && c[3] > .9 ? themed('text-normal', v) : hex(v);};
  const line = v => {const c = rgb(v);return c && grey(c) && (c[3] < .4 || c[0] > 190) ? themed('background-modifier-border', v) : ink(v);};
  const SIDES = ['Top', 'Right', 'Bottom', 'Left'];
  // What Markdown or Obsidian would read as its own marks is written as character references.
  const esc = s => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\ue000\ue001\ufffe\uffff]/g, '').replace(/[&<>"$`*_~=|[\]#%^\\]/g, c => `&#${c.charCodeAt(0)};`);
  const attr = s => String(s).replace(/[&<>"$]/g, c => `&#${c.charCodeAt(0)};`).replace(/\s*[\r\n]+\s*/g, ' ');
  // host: the drawn card (.dil-root). images: the pictures' data: address → {src, alt}, from markup().
  // → {html, images:[{src, alt}], tex:[{tex, block}]}
  function draw(host, images = new Map()) {
    const view = host.ownerDocument.defaultView, computed = el => view.getComputedStyle(el), pics = [], tex = [];
    const spans = el => [...el.children].some(c => /span/.test(computed(c).gridColumnEnd + computed(c).gridColumnStart) && !/span 1\b/.test(computed(c).gridColumnEnd + computed(c).gridColumnStart));
    function style(el, parent, top) {
      const s = computed(el), p = parent && computed(parent), out = [], put = (k, v) => out.push(`${k}:${v}`), tag = el.tagName.toLowerCase();
      if (/flex|grid/.test(s.display)) {
        put('display', s.display);
        if (/grid/.test(s.display)) {
          const cols = s.gridTemplateColumns.split(' ').map(px), n = cols.length, even = cols.every(w => Math.abs(w - cols[0]) < 2);
          if (n > 1) put('grid-template-columns', even && !spans(el) ? `repeat(auto-fit,minmax(min(100%,${Math.max(90, Math.round(cols[0] * .7))}px),1fr))` : cols.map(w => `minmax(0,${w}fr)`).join(' '));
        } else {
          if (s.flexDirection !== 'row') put('flex-direction', s.flexDirection);
          if (s.flexWrap !== 'nowrap') put('flex-wrap', s.flexWrap);
          if (el.classList.contains('carousel')) put('overflow-x', 'auto');
        }
        if (s.alignItems !== 'normal') put('align-items', s.alignItems);
        // Chrome 158 names flex-end "flow-end", which the older Chromium in Obsidian does not know (the numbers stood on the left).
        if (s.justifyContent !== 'normal') put('justify-content', s.justifyContent.replace('flow-', 'flex-'));
        const [r, c = r] = s.gap.split(' ');
        if (px(r) || px(c)) put('gap', r === c ? r : `${r} ${c}`);
      }
      if (p && /flex/.test(p.display) && s.flex !== '0 1 auto') put('flex', s.flex);
      if (p && /grid/.test(p.display) && /span \d+/.test(s.gridColumnEnd)) put('grid-column', s.gridColumnEnd);
      if (s.minWidth === '0px' && p && /flex|grid/.test(p.display)) put('min-width', '0');
      for (const side of ['margin', 'padding']) {
        const v = SIDES.map(x => px(s[side + x]));
        // Obsidian has margins of its own for lists, quotes, code and tables.
        if (v.some(Boolean) || BLOCK.has(tag) || (side === 'padding' && (tag === 'td' || tag === 'th'))) put(side, v.every(x => x === v[0]) ? (v[0] ? v[0] + 'px' : '0') : v.map(x => x ? x + 'px' : '0').join(' '));
      }
      if (el.dataset.fill) put('align-self', 'stretch');else if (s.alignSelf !== 'auto') put('align-self', s.alignSelf);
      if (el.classList.contains('icon')) put('width', `${px(s.width)}px`);
      if (tag === 'img') {
        const r = el.getBoundingClientRect();
        // As wide as its box inside the padding: it fills the box on any screen, at its own ratio.
        const room = p ? parent.clientWidth - px(p.paddingLeft) - px(p.paddingRight) : 0, full = p && r.width > room - 4;
        put('width', full ? '100%' : `${px(r.width)}px`);put('max-width', '100%');
        if (full && r.height) {put('height', 'auto');put('aspect-ratio', `${px(r.width)}/${px(r.height)}`);}else put('height', `${px(r.height)}px`);put('object-fit', s.objectFit === 'fill' ? 'cover' : s.objectFit);put('margin', '0');put('display', 'block');
      } else {
        for (const [k, css] of [['width', 'width'], ['maxWidth', 'max-width'], ['minWidth', 'min-width'], ['height', 'height'], ['minHeight', 'min-height'], ['maxHeight', 'max-height']]) {
          const v = el.style[k];
          if (!/^[\d.]+(px|%)$/.test(v) || (k === 'minWidth' && v === '0px')) continue;
          put(css, k === 'width' && /px$/.test(v) && px(v) > 400 ? `min(100%,${v})` : v);
        }
        if (el.style.aspectRatio) put('aspect-ratio', el.style.aspectRatio.replace(/ /g, ''));
        // A bar (the filled part of a progress line, a divider) is a box with no words: its size is its own.
        if (!el.textContent && !el.firstElementChild && !el.style.height && px(s.height) && s.display !== 'inline') put('height', `${px(s.height)}px`);
      }
      const b = SIDES.map(x => [x, px(s[`border${x}Width`]), s[`border${x}Style`], s[`border${x}Color`]]), on = b.filter(x => x[1] && x[2] !== 'none');
      if (on.length === 4 && on.every(x => x[1] === on[0][1] && x[3] === on[0][3])) put('border', `${on[0][1]}px ${on[0][2]} ${line(on[0][3])}`);
      else {
        if (tag === 'td' || tag === 'th' || tag === 'blockquote' || tag === 'tr') put('border', '0');
        for (const x of on) put(`border-${x[0].toLowerCase()}`, `${x[1]}px ${x[2]} ${line(x[3])}`);
      }
      const corners = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map(x => s[`border${x}Radius`].split(' ')[0]);
      if (corners.some(px) || tag === 'pre' || tag === 'code') put('border-radius', corners.every(x => x === corners[0]) ? corners[0] : corners.join(' '));
      const bg = fill(s.backgroundColor);
      if (tag !== 'img' && (bg || /^(td|th|tr|pre|table)$/.test(tag))) put('background', bg || 'none');
      if (s.overflow !== 'visible' && corners.some(px) && tag !== 'img' && !el.classList.contains('carousel')) put('overflow', 'hidden');
      for (const [k, css] of [['fontSize', 'font-size'], ['fontWeight', 'font-weight'], ['lineHeight', 'line-height']]) if (top || s[k] !== p?.[k] || tag === 'code' || tag === 'th' || (tag === 'pre' && k !== 'fontWeight')) put(css, s[k]);
      // A link with no colour of its own (the browser's blue) has the reader's.
      const plain = tag === 'a' && s.color === 'rgb(0, 0, 238)';
      if (!plain && (top || s.color !== p?.color || tag === 'code' || tag === 'th')) put('color', ink(s.color));
      if (s.fontStyle !== p?.fontStyle && s.fontStyle === 'italic' && tag !== 'em') put('font-style', 'italic');
      if (/line-through/.test(s.textDecorationLine) && tag !== 's' && tag !== 'del' && !/line-through/.test(p?.textDecorationLine || '')) put('text-decoration', 'line-through');
      if (s.textAlign !== p?.textAlign && s.textAlign !== 'start') put('text-align', s.textAlign);
      // A long label may break on a phone.
      if (s.whiteSpace !== p?.whiteSpace && (s.whiteSpace === 'pre-wrap' || (s.whiteSpace === 'nowrap' && el.textContent.length <= 24))) put('white-space', s.whiteSpace);
      if (tag === 'ul' && s.listStyleType !== 'disc') put('list-style-type', s.listStyleType);
      if (s.opacity !== '1') put('opacity', s.opacity);
      return out.join(';');
    }
    // A drawing with a filled background of its own keeps its colours in every theme.
    const backdrop = el => [...el.querySelectorAll('rect')].some(x => {const a = x.getBoundingClientRect(), b = el.getBoundingClientRect(), c = rgb(computed(x).fill);return (c ? c[3] > .2 : computed(x).fill !== 'none') && a.width > b.width * .8 && a.height > b.height * .5;});
    function svg(el) {
      const c = el.cloneNode(true), r = el.getBoundingClientRect(), from = [el, ...el.querySelectorAll('*')], to = [c, ...c.querySelectorAll('*')];
      for (const x of to) for (const a of [...x.attributes]) {
        if (a.name === 'class' || /^on/i.test(a.name) || a.name.startsWith('data-') || a.name === 'xmlns') x.removeAttribute(a.name);
        // Several drawings in one note must not share the names of their gradients and arrows.
        else if (a.name === 'id') x.setAttribute('id', mark('p') + a.value);
        else if (/url\(\s*["']?#/.test(a.value)) x.setAttribute(a.name, a.value.replace(/url\(\s*["']?#([^)"']+)["']?\s*\)/g, (m, id) => `url(#${mark('p')}${id})`));
        else if (/^(xlink:)?href$/.test(a.name)) a.value.startsWith('#') ? x.setAttribute(a.name, `#${mark('p')}${a.value.slice(1)}`) : x.removeAttribute(a.name);
      }
      if (!backdrop(el)) from.forEach((x, i) => {
        const s = computed(x), name = x.tagName.toLowerCase(), paint = rgb(s.fill), edge = rgb(s.stroke);
        if (/^(text|tspan)$/.test(name) && grey(paint || [0, 99, 0]) && (paint?.[0] ?? 0) <= 220) {to[i].removeAttribute('fill');to[i].style.fill = ink(s.fill);}
        else if (/^(line|path|polyline|rect|circle|ellipse|polygon)$/.test(name) && x.getAttribute('stroke') && x.getAttribute('stroke') !== 'none' && edge && grey(edge) && (edge[0] > 190 || edge[3] < .4)) {to[i].removeAttribute('stroke');to[i].style.stroke = themed(edge[0] > 250 ? 'background-primary' : 'background-modifier-border', s.stroke);}
      });
      if (el.closest('.icon')) {c.setAttribute('width', px(r.width));c.setAttribute('height', px(r.height));}
      for (const x of to) for (const n of x.childNodes) if (n.nodeType === 3) n.data = n.data.replace(/\s+/g, ' ');
      return c.outerHTML.replace(/\s*[\r\n]+\s*/g, ' ').replace(/[$`]/g, ch => `&#${ch.charCodeAt(0)};`).replace(/&nbsp;/g, '&#160;');
    }
    function words(node, parent) {
      const s = computed(parent);
      if (/^pre/.test(s.whiteSpace)) return esc(node.data).replace(/\r\n?|\n/g, '&#10;').replace(/\t/g, '&#9;');
      if (node.data.trim()) return esc(node.data).replace(/\s*[\r\n\u2028\u2029]+\s*/g, ' ');
      return /^(block|flex|grid)$/.test(s.display) && !/^inline/.test(s.display) && !(node.previousSibling && node.nextSibling && s.display === 'block') ? '' : ' ';
    }
    function walk(node, parent) {
      if (node.nodeType === 3) return words(node, parent);
      if (node.nodeType !== 1) return '';
      const s = computed(node);
      if (s.display === 'none') return '';
      const tag = node.tagName.toLowerCase();
      if (tag === 'svg') return svg(node);
      if (tag === 'br') return '<br/>';
      if (node.dataset.tex != null) {tex.push({tex:node.dataset.tex, block:!!node.dataset.block});const m = mark('t', tex.length - 1);return node.dataset.block ? `<div style="margin:8px 0;text-align:center">${m}</div>` : m;}
      const st = style(node, parent), css = st ? ` style="${attr(st)}"` : '';
      if (tag === 'img') {
        const pic = images.get(node.getAttribute('src'));
        if (!pic) throw Error('picture');
        pics.push(pic);const n = pics.length - 1;
        return `<a${`${OPEN}h${n}${CLOSE}`}><img src="${mark('i', n)}" alt="${attr(esc(pic.alt))}"${css}/></a>`;
      }
      // The sources behind the first one open on hover on ChatGPT; a note shows them all.
      if (node.classList.contains('cite-more')) return [...node.querySelectorAll('.cite-list a')].map(a => ` · ${walk(a, node)}`).join('');
      if (tag === 'hr') return `<div${css}></div>`;
      const name = KEEP.has(tag) ? tag : /^inline(-block)?$/.test(s.display) ? 'span' : 'div';
      const href = tag === 'a' && /^(https?|mailto):/i.test(node.getAttribute('href') || '') ? ` href="${attr(node.getAttribute('href').replace(/[\s"<>]/g, encodeURIComponent))}"` : '';
      // Inside a <span> or <p>-like inline a block would end it early in the reader's parser.
      return `<${name}${href}${css}>${[...node.childNodes].map(c => walk(c, node)).join('')}</${name}>`;
    }
    const own = style(host, null, true).split(';').filter(x => !/^(display|padding|width|margin|background|min-width)/.test(x)).join(';');
    const html = `<div style="${attr(own)};margin:12px 0">${[...host.childNodes].map(c => walk(c, host)).join('')}</div>`;
    return {html, images:pics, tex};
  }
  // Lays the card out once more with its links and marks, reads it, and takes it away. The words are
  // read back from the HTML and must be the words of the drawn card.
  function cardHtml(tree, R, doc) {
    if (!usable(tree)) return null;
    const {html, images} = markup(tree, R), host = doc.createElement('div');
    host.style.cssText = 'position:absolute;left:0;top:0;width:720px';
    host.innerHTML = `<style>${R.CARD_CSS}</style><div class="dil-root">${html}</div>`;
    doc.body.append(host);
    try {
      const card = host.querySelector('.dil-root');
      if (!(card.getBoundingClientRect().height > 0)) throw Error('layout');
      // Nothing drawn: no HTML either.
      if (!card.textContent.trim() && !card.querySelector('svg,img')) return null;
      const out = draw(card, images);
      const read = doc.createElement('template');read.innerHTML = out.html;
      const squash = s => s.replace(/[\s\u0000-\u001f\u007f]+/g, ''), drawn = card.cloneNode(true);
      drawn.querySelectorAll('[data-tex]').forEach((x, n) => {x.textContent = mark('t', n);});
      drawn.querySelectorAll('.cite-more').forEach(x => {x.textContent = [...x.querySelectorAll('.cite-list a')].map(a => ` · ${a.textContent}`).join('');});
      if (squash(read.content.textContent) !== squash(drawn.textContent)) throw Error('words');
      return out;
    } finally {host.remove();}
  }
  // card: {html, images, tex} from cardHtml. picture(src) gives the saved picture's path or null,
  // math(tex, block) its MathML or null (then the source shows). prefix makes the SVG ids the card's own.
  // Throws when a picture is missing. A saved file opens on a click only as an internal link: Obsidian
  // does nothing for a plain <a href="assets/…">.
  function finish(card, {picture, math, prefix = ''}) {
    const path = n => {const src = card.images[n]?.src, p = src && picture(src);if (!p) throw Error('picture');return attr(p);};
    return card.html.replace(/\ue000([ithp])(\d*)\ue001/g, (m, kind, n) => {
      if (kind === 'p') return prefix;
      if (kind === 'i') return path(+n);
      if (kind === 'h') return ` class="internal-link" data-href="${path(+n)}" href="${path(+n)}"`;
      const {tex, block} = card.tex[+n], out = math?.(tex, block);
      return out ? out.replace(/\s*[\r\n]+\s*/g, ' ').replace(/\$/g, '&#36;') : `<code>${esc(tex).replace(/\s*[\r\n]+\s*/g, ' ')}</code>`;
    });
  }
  // Pictures of a plain answer side by side, at their web addresses: at most three in a row (two where the note is
  // narrow). images: [{src, alt}]. One line; a click opens the picture.
  const row = images => `<div style="margin:12px 0"><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(max(130px,30%),1fr));gap:6px">${images.map(i => `<a href="${attr(i.src)}" style="display:block;min-width:0;overflow:hidden;aspect-ratio:5/4;border-radius:12px"><img src="${attr(i.src)}" alt="${attr(i.alt)}" style="display:block;margin:0;width:100%;height:100%;max-width:none;object-fit:cover;object-position:50% 0"></a>`).join('')}</div></div>`;
  const TAGS = new Set(['div','span','a','img','br','details','summary','sup','sub','table','tbody','thead','tr','td','th','ul','ol','li','em','s','u','del','code','pre','mark','blockquote',
    'svg','g','path','rect','circle','ellipse','line','polyline','polygon','text','tspan','defs','marker','lineargradient','radialgradient','stop','clippath','pattern','use','title']);
  const ATTRS = {a:new Set(['href','class','data-href','style']), img:new Set(['src','alt','style']), td:new Set(['style','colspan']), th:new Set(['style','colspan'])}, STYLE_ONLY = new Set(['style']);
  const SVG_BAD = /^(on|xlink:href$|href$|src$|class$)/i;
  // Presentation MathML and its LaTeX note, as Temml and the cards' own reader write them.
  const MATH_TAGS = new Set(['math','semantics','annotation','mrow','mi','mn','mo','ms','mtext','mspace','mfrac','msqrt','mroot','mstyle','merror','mpadded','mphantom','menclose','msub','msup','msubsup','munder','mover','munderover','mmultiscripts','mprescripts','mtable','mtr','mtd','maction']);
  // The first problem found in a finished block, as [what, detail], or null.
  function check(html, Parser) {
    const block = String(html);
    if (!/^<div style="[^"]*">/.test(block) || !block.endsWith('</div>')) return ['noDiv'];
    if (/[\r\n\u0000\ue000\ue001\u2028\u2029]/.test(block)) return ['blank'];
    if (block.length > MAX) return ['long', Math.round(block.length / 1024)];
    const doc = new Parser().parseFromString(`<!doctype html><body>${block}</body>`, 'text/html');
    if (doc.body.childNodes.length !== 1) return ['noDiv'];
    const local = v => /^(assets|files)\/[^\s:?#"]+$/.test(v) && !v.includes('..');
    for (const el of doc.body.querySelectorAll('*')) {
      const tag = el.localName.toLowerCase(), inMath = !!el.closest('math');
      if (!(inMath ? MATH_TAGS : TAGS).has(tag)) return ['tag', tag];
      const inSvg = !inMath && !!el.closest('svg'), known = ATTRS[tag] || STYLE_ONLY;
      for (const a of el.attributes) {
        const name = a.name.toLowerCase(), value = a.value;
        if (name === 'style' ? /url\((?!#)|expression|@import|javascript:|position:/i.test(value) : inMath ? /^on|href$|^src$/i.test(name) : inSvg ? SVG_BAD.test(name) && !(tag === 'use' && name === 'href' && value.startsWith('#')) : !known.has(name)) return ['attr', name];
        if (inSvg && name !== 'style' && /url\((?!#)|javascript:/i.test(value)) return ['attr', name];
        if (tag === 'img' && name === 'src' && !local(value)) return ['attr', name];
        if (tag === 'a' && !inSvg && name === 'class' && value !== 'internal-link') return ['attr', name];
        if (tag === 'a' && name === 'data-href' && !local(value)) return ['attr', name];
        if (tag === 'a' && name === 'href' && !(/^(https?|mailto):/i.test(value) || (local(value) && el.getAttribute('data-href') === value))) return ['attr', name];
      }
    }
    return null;
  }
  const api = {usable, draw, cardHtml, finish, check, markup, row};
  root.ChatExportCardHtml = api;
  if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
