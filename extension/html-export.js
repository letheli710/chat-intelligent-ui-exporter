(function htmlExportModule(root) {
  'use strict';
  const I18n = root.ChatExportI18n || (typeof module !== 'undefined' ? require('./i18n.js') : null), t = I18n.t;
  // Whole-conversation export as one HTML page that looks like the chat: prose, code, formulas,
  // tables, pictures, and Intelligent UI cards that work (each in a sandboxed frame running the
  // message's model_dil_v2 program from its default state), AppBlocks running in their own
  // sandboxed frames, and maps (draggable when online, else the picture taken from the page).
  // Two forms with the same page: "folder" (conversation.html + assets/ + files/, zipped by the
  // panel) and "single" (one file, every asset a data: URL). Opened from file://, a page cannot
  // fetch its neighbours, so all data the page needs is inside it and frames use srcdoc.
  // The page loads map tiles only when the reader asks for the online map; web pictures, and
  // anything an embedded app or the chat's own HTML points to, load as in any web page.
  const escapeHtml = text => String(text ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'})[c]);
  // JSON inside <script type="application/json">: nothing in it can end the element.
  const jsonScript = value => JSON.stringify(value).replace(new RegExp('[<>&\u2028\u2029]', 'g'), c => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
  const safeName = id => String(id).replace(/[^\w-]/g, '_');
  const stripTracking = url => String(url).replace(/\?utm_source=chatgpt\.com&/, '?').replace(/[?&]utm_source=chatgpt\.com(?![\w%.~-])/, '');
  // Browsers drop tabs and line breaks inside a URL and control characters at its ends, so
  // "java&#9;script:" opens as javascript:. Schemes are checked on the URL with all of them removed.
  const urlAsRead = href => String(href ?? '').replace(/[\u0000- \u007f]/g, '');
  const isLocal = href => {const url = urlAsRead(href);return !!url && !/^(?:[a-z][\w+.-]*:|#|\/\/)/i.test(url);};
  const blobDataUrl = blob => new Promise((ok, fail) => {const reader = new root.FileReader();reader.onload = () => ok(String(reader.result));reader.onerror = () => fail(reader.error);reader.readAsDataURL(blob);});
  const MIME = {png:'image/png', jpg:'image/jpeg', jpeg:'image/jpeg', gif:'image/gif', webp:'image/webp', svg:'image/svg+xml', csv:'text/csv', json:'application/json', pdf:'application/pdf', txt:'text/plain', html:'text/html'};
  const mimeOf = (path, blob) => {const type = String(blob?.type || '').split(';')[0].trim();return type && type !== 'application/octet-stream' ? type : MIME[String(path).split('.').pop().toLowerCase()] || 'application/octet-stream';};
  // A data URL with the type the file name says (some downloads arrive without a type).
  async function dataUrlOf(path, blob) {const url = await blobDataUrl(blob);return url.replace(/^data:[^;,]*/, `data:${mimeOf(path, blob)}`);}

  // Icons (Lucide shapes, as the cards' icons use), drawn by the page's CSS as pictures.
  const ICON = {code:'<path d="m18 16 4-4-4-4"/><path d="m6 8-4 4 4 4"/><path d="m14.5 4-5 16"/>', copy:'<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    wrap:'<path d="m16 16-3 3 3 3"/><path d="M3 12h14.5a1 1 0 0 1 0 7H13"/><path d="M3 19h6"/><path d="M3 5h18"/>', play:'<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>',
    more:'<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>', expand:'<path d="M15 3h6v6"/><path d="m21 3-7 7"/><path d="m3 21 7-7"/><path d="M9 21H3v-6"/>',
    download:'<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>', out:'<path d="M7 7h10v10"/><path d="M7 17 17 7"/>', check:'<path d="M20 6 9 17l-5-5"/>', chevron:'<path d="m9 18 6-6-6-6"/>'};
  const iconUrl = (name, color = '#0d0d0d', width = 2) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${ICON[name]}</svg>`)}")`;

  // A code block is titled with its language's own name, as on ChatGPT ("JavaScript", not "javascript").
  const LANGUAGE_NAMES = {python:'Python', py:'Python', javascript:'JavaScript', js:'JavaScript', jsx:'JSX', typescript:'TypeScript', ts:'TypeScript', tsx:'TSX', json:'JSON', markdown:'Markdown', md:'Markdown', mermaid:'Mermaid', html:'HTML', css:'CSS', scss:'SCSS', sql:'SQL', bash:'Bash', sh:'Shell', shell:'Shell', zsh:'Shell', powershell:'PowerShell', yaml:'YAML', yml:'YAML', toml:'TOML', xml:'XML', cpp:'C++', 'c++':'C++', c:'C', csharp:'C#', cs:'C#', java:'Java', kotlin:'Kotlin', swift:'Swift', go:'Go', rust:'Rust', ruby:'Ruby', php:'PHP', r:'R', latex:'LaTeX', tex:'TeX', diff:'Diff', text:'Text', plaintext:'Text', txt:'Text'};
  const languageName = language => LANGUAGE_NAMES[language.toLowerCase()] || (language ? language[0].toUpperCase() + language.slice(1) : t('html.code'));
  // Code colours in ChatGPT's kinds: keywords and operators (k), literals and numbers (c), names
  // (i), strings (s), keys (p), comments (m), preprocessor lines (x), a diff's removed lines (d).
  // Small scanners, not parsers, for Python, JavaScript / TypeScript, JSON, C / C++, Rust, the
  // other curly-brace languages, shell, SQL and diffs; other languages stay one colour.
  // Returns HTML, or null.
  const CODE_KIND = {python:'py', py:'py', javascript:'js', js:'js', jsx:'js', typescript:'js', ts:'js', tsx:'js', json:'json',
    c:'c', h:'c', cpp:'c', 'c++':'c', cc:'c', cxx:'c', hpp:'c', rust:'rs', rs:'rs',
    java:'cl', csharp:'cl', cs:'cl', 'c#':'cl', go:'cl', golang:'cl', kotlin:'cl', kt:'cl', swift:'cl', php:'cl', scala:'cl', dart:'cl',
    bash:'sh', sh:'sh', shell:'sh', zsh:'sh', shellscript:'sh', sql:'sql', mysql:'sql', postgresql:'sql', postgres:'sql', pgsql:'sql', sqlite:'sql', plsql:'sql', tsql:'sql', diff:'diff', patch:'diff'};
  const words = text => new Set(text.split(' '));
  const CODE_KEYWORDS = {
    py:words('def class if elif else for while in not and or is import from as with try except finally lambda pass global nonlocal assert del async await raise'),
    js:words('const let var function class if else for while do of in new typeof instanceof import from export default async await try catch finally switch case extends static get set throw delete void'),
    json:new Set(),
    c:words('alignas alignof auto bool case catch char class const constexpr const_cast decltype default delete do double dynamic_cast else enum explicit export extern final float for friend goto if inline int long mutable namespace new noexcept operator override private protected public register reinterpret_cast short signed sizeof static static_cast struct switch template this throw try typedef typeid typename union unsigned using virtual void volatile while'),
    rs:words('as async await const crate dyn else enum extern fn for if impl in let loop match mod move mut pub ref self Self static struct super trait type unsafe use where while'),
    cl:words('abstract as async await boolean byte case catch chan char class const default defer do double else enum extends final finally float for foreach fun func function go guard if implements import in instanceof int interface internal is let long namespace new operator override package private protected protocol public readonly sealed short static struct super switch synchronized this throw throws trait try typeof using val var void volatile when where while'),
    sh:words('if then else elif fi for while until do done case esac in function select time'),
    sql:words('add all alter and as asc begin between bigint boolean by case char check column commit constraint create cross date decimal default delete desc distinct double drop else end escape except exists fetch first float foreign from full group having if in index inner insert int integer intersect into is join key left like limit natural not numeric offset on only or order outer over partition primary real recursive references returning right rollback rows select serial set smallint table text then timestamp top transaction union unique update using values varchar view when where window with')};
  const CODE_LITERALS = words('return yield break continue None True False null true false undefined NaN Infinity nullptr NULL nil');
  const CODE_PARTS = (() => {
    const slashes = '\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/', quoted = '"(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\'', number = '\\b(?:0x[\\da-f_]+|\\d[\\d_]*(?:\\.\\d+)?(?:e[+-]?\\d+)?)\\b', name = '[A-Za-z_$][\\w$]*', sign = '=>|[=+\\-*/%<>!&|^~?]+';
    const join = (comment, string, word = name, op = sign, extra = '') => `(${comment})|(${string})|(${number})|(${word})|(${op})${extra}`;
    const curly = join(slashes, quoted + '|`(?:\\\\.|[^`\\\\])*`');
    return {
      py:join('#[^\\n]*', '(?:[rbfu]{0,2})(?:"""[\\s\\S]*?"""|\'\'\'[\\s\\S]*?\'\'\'|' + quoted + ')', '[A-Za-z_]\\w*', '=>|[=+\\-*/%<>!&|^~]+'),
      js:curly, json:curly, cl:curly,
      // #include <map>, #define: the directive, and the header it names.
      c:join(slashes, quoted, name, sign, '|(^[ \\t]*#[ \\t]*[a-z_]+)([ \\t]*<[^>\\n]*>)?'),
      // 'a' is a character, 'a alone a lifetime (left as it is).
      rs:join(slashes, 'b?"(?:\\\\[\\s\\S]|[^"\\\\])*"|b?\'(?:\\\\[^\\n\']{1,8}|[^\'\\\\\\n])\''),
      // $HOME, ${HOME}, $1, $? are names; # starts a comment only at the start of a word.
      sh:join('(?<![^\\s;(])#[^\\n]*', '"(?:\\\\[\\s\\S]|[^"\\\\])*"|\'[^\']*\'|`[^`]*`', '[A-Za-z_][\\w-]*', '[|&]+|[=<>!]+', '|(\\$\\{[^}\\n]*\\}|\\$\\w+|\\$[#?@*!$-])'),
      sql:join('--[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/', '\'(?:\'\'|[^\'])*\'|"[^"\\n]*"', '[A-Za-z_]\\w*', '[=<>!+\\-*/%|]+')};
  })();
  function highlight(code, language) {
    const kind = CODE_KIND[String(language).toLowerCase()];if (!kind || code.length > 200000) return null;
    const span = (c, text) => `<span class="tk-${c}">${escapeHtml(text)}</span>`;
    // A diff is coloured by the line: its header, the place (@@), what went and what came.
    if (kind === 'diff') return code.split('\n').map(line => /^diff /.test(line) ? span('i', 'diff') + escapeHtml(line.slice(4)) : /^(index |new file|deleted file|old mode|new mode|similarity|rename |copy )/.test(line) ? span('c', line)
      : /^@@/.test(line) ? span('p', line) : line[0] === '+' ? span('s', line) : line[0] === '-' ? span('d', line) : escapeHtml(line)).join('\n');
    const re = new RegExp(CODE_PARTS[kind], kind === 'c' ? 'gim' : 'gi'), keywords = CODE_KEYWORDS[kind], keys = kind === 'py' || kind === 'js' || kind === 'json';
    // In a shell script a word is a name where a command starts, or where it is given a value.
    let out = '', last = 0, m, command = true;
    while ((m = re.exec(code))) {
      const gap = code.slice(last, m.index);out += escapeHtml(gap);last = re.lastIndex;
      if (kind === 'sh' && gap.trim()) command = /[\n;(][ \t]*$/.test(gap);else if (kind === 'sh' && gap.includes('\n')) command = true;
      const isKey = keys && /^\s*:/.test(code.slice(last, last + 8)), word = kind === 'sql' ? m[4]?.toLowerCase() : m[4];
      let next = false;
      if (m[1]) {out += span('m', m[1]);next = command;}
      else if (m[2]) out += span(isKey && kind !== 'js' ? 'p' : 's', m[2]);
      else if (m[3]) out += span('c', m[3]);
      else if (m[4] && kind === 'sh') {
        if (keywords.has(word)) {out += span('k', m[4]);next = word !== 'in' && word !== 'function' && word !== 'for' && word !== 'case' && word !== 'select';}
        else out += command || code[last] === '=' ? span('i', m[4]) : escapeHtml(m[4]);
      }
      else if (m[4]) out += CODE_LITERALS.has(word) ? span('c', m[4]) : keywords.has(word) ? span('k', m[4]) : kind === 'json' ? escapeHtml(m[4]) : span(isKey && kind === 'js' ? 'p' : 'i', m[4]);
      else if (m[5]) {out += kind === 'json' ? escapeHtml(m[5]) : span('k', m[5]);next = kind === 'sh' && /^[|&]/.test(m[5]);}
      else if (kind === 'c') out += span('x', m[6]) + (m[7] ? span('s', m[7]) : '');
      else out += span('i', m[6]);
      command = next;
    }
    return out + escapeHtml(code.slice(last));
  }

  // Raw HTML in prose (kept when the panel says to keep it) is reduced to formatting, SVG and
  // MathML: no scripts, frames, styles sheets, forms, event attributes or script URLs.
  const SVG_ELEMENTS = 'svg g path rect circle ellipse line polyline polygon text tspan textPath defs marker linearGradient radialGradient stop clipPath mask pattern use symbol title desc foreignObject image filter feGaussianBlur feOffset feBlend feColorMatrix feMerge feMergeNode feFlood feComposite'.split(' ');
  const MATH_ELEMENTS = 'math semantics annotation mrow mi mn mo mfrac msqrt mroot msub msup msubsup munder mover munderover mtable mtr mtd mtext mspace mstyle mpadded mphantom menclose'.split(' ');
  const ALLOWED = new Set(['a','abbr','b','bdi','bdo','blockquote','br','caption','center','cite','code','col','colgroup','dd','del','details','dfn','div','dl','dt','em','figcaption','figure','font','h1','h2','h3','h4','h5','h6','hr','i','img','input','ins','kbd','li','mark','ol','p','pre','q','rp','rt','ruby','s','samp','small','span','strike','strong','sub','summary','sup','table','tbody','td','tfoot','th','thead','tr','tt','u','ul','var','wbr','x-slot', ...SVG_ELEMENTS.map(t => t.toLowerCase()), ...MATH_ELEMENTS]);
  const DROPPED = new Set(['script','style','iframe','frame','frameset','object','embed','applet','link','meta','base','template','noscript','portal','audio','video','source','track','canvas','dialog','select','textarea','button','form','option','title']);
  // SVG and MathML names that are dropped or opened up by the filter; any other name is asked of the browser.
  const DRAWN = /^(?:animate\w*|set|mpath|switch|view|metadata|fe[A-Z]\w*|mglyph|mlabeledtr|maction|mprescripts|none|annotation-xml|maligngroup|malignmark|ms|x-slot)$/i;
  function isHtmlTag(tag, doc) {
    const name = tag.toLowerCase();
    if (ALLOWED.has(tag) || ALLOWED.has(name) || DROPPED.has(name) || DRAWN.test(tag)) return true;
    if (!doc || /[:.-]/.test(name)) return !doc;
    return Object.prototype.toString.call(doc.createElement(name)) !== '[object HTMLUnknownElement]';
  }
  // A tag written in an answer that does something in the page: not removed by the filter, nor shown as text.
  const worksHere = (tag, doc) => !DROPPED.has(tag.toLowerCase()) && isHtmlTag(tag, doc);
  const URL_ATTRS = new Set(['href','src','xlink:href','action','formaction','poster','background','cite','data']);
  // Where something the reader would have seen is removed, a dashed box says what and why, and links
  // to that section of docs/html-filter.md. Technical notes, so English only, like an HTTP error page.
  // Things that never showed (scripts, styles, meta) go silently.
  const FILTER_DOC = 'https://github.com/letheli710/chat-intelligent-ui-exporter/blob/main/docs/html-filter.md';
  const FILTER_NOTES = {
    'embedded-pages': {what:'embedded page', why:'Embedded pages and objects can run their own code inside this file, so they are not kept.'},
    media: {what:'audio or video player', why:'Players load and run content from the web, so they are not kept.'},
    canvas: {what:'canvas', why:'A canvas is drawn by a script, and scripts are not kept, so it would stay empty.'},
    forms: {what:'form control', why:'Forms and buttons from the chat do nothing outside ChatGPT, so they are not kept.'},
    links: {what:'link address', why:'Only web (http, https), mailto and local file links are kept; this one would run code or open something the page cannot check, so only its text is kept.'},
  };
  const NOTED = {iframe:'embedded-pages', frame:'embedded-pages', frameset:'embedded-pages', portal:'embedded-pages', object:'embedded-pages', embed:'embedded-pages', applet:'embedded-pages',
    audio:'media', video:'media', canvas:'canvas', form:'forms', button:'forms', select:'forms', textarea:'forms', dialog:'forms'};
  function filterNotice(doc, tag, key) {
    const note = FILTER_NOTES[key], box = doc.createElement('details'), summary = doc.createElement('summary'), why = doc.createElement('div'), more = doc.createElement('a');
    box.className = 'fx-box';summary.textContent = `Removed: <${tag}> — ${note.what}`;why.className = 'why';
    more.href = `${FILTER_DOC}#${key}`;more.target = '_blank';more.rel = 'noopener noreferrer';more.textContent = 'Learn more →';
    why.append(note.why + ' ', more);box.append(summary, why);return box;
  }
  function sanitize(html, doc, nonce) {
    const tpl = doc.createElement('template');tpl.innerHTML = html;
    (function clean(node) {
      for (const el of [...node.children]) {
        const tag = el.localName, isHtml = el.namespaceURI === 'http://www.w3.org/1999/xhtml';
        if (DROPPED.has(tag) || (tag === 'x-slot' && el.getAttribute('data-k') !== nonce)) {if (isHtml && NOTED[tag]) el.replaceWith(filterNotice(doc, tag, NOTED[tag]));else el.remove();continue;}
        if (!ALLOWED.has(tag) && !ALLOWED.has(tag.toLowerCase())) {clean(el);el.replaceWith(...el.childNodes);continue;}
        let linkGone = false;
        for (const at of [...el.attributes]) {
          const name = at.name.toLowerCase(), value = at.value.trim(), url = urlAsRead(at.value);
          if (/^on/.test(name) || name === 'srcdoc' || name === 'formaction' || name === 'action') el.removeAttribute(at.name);
          else if (name === 'style' && /javascript:|expression\s*\(|url\s*\(|@import/i.test(value)) el.removeAttribute(at.name);
          // An SVG as a picture (<img src>) runs no script and loads nothing, so it stays: a ChatGPT
          // native demo's placeholder is one (11-28: in the single-file HTML it was an empty frame).
          else if (URL_ATTRS.has(name) && !(isLocal(url) || /^(https?:|mailto:|#)/i.test(url) || /^data:image\/(png|jpe?g|gif|webp);/i.test(url) || (tag === 'img' && name === 'src' && /^data:image\/svg\+xml[;,]/i.test(url)) || (tag === 'a' && el.hasAttribute('download') && /^data:/i.test(url)))) {el.removeAttribute(at.name);linkGone ||= tag === 'a' && name === 'href';}
        }
        // The text stays, marked with a dashed underline; hovering says why, clicking opens the section.
        if (linkGone && isHtml) {const note = FILTER_NOTES.links;el.className = 'fx-inline';el.title = `Removed: ${note.what}. ${note.why}`;el.href = `${FILTER_DOC}#links`;el.target = '_blank';el.rel = 'noopener noreferrer';el.removeAttribute('download');}
        if (tag === 'input') {if (el.getAttribute('type') !== 'checkbox') {el.remove();continue;}el.setAttribute('disabled', '');}
        clean(el);
      }
    })(tpl.content);
    return tpl.innerHTML;
  }

  // A Mermaid diagram as ChatGPT drew it (an <svg> copied from its page) or as the exporter drew it
  // from the block's code when the page had none: through the same filter
  // as any HTML, with its own style sheet kept (its rules are all under the diagram's id) unless
  // it could load or run something.
  function cleanDiagram(source, doc, nonce) {
    if (typeof source !== 'string' || source.length > 2e6 || !/^<svg[\s>]/i.test(source.trim())) return '';
    const raw = doc.createElement('template');raw.innerHTML = source.trim();
    const svg = raw.content.firstElementChild;if (!svg || svg.localName !== 'svg' || raw.content.children.length !== 1) return '';
    const css = [...svg.querySelectorAll('style')].map(s => s.textContent).join('\n');
    const cssOk = css && !/@import|@font-face|@namespace|expression\s*\(|javascript:|<|\\|url\s*\(\s*(?!["']?#)/i.test(css);
    const clean = doc.createElement('template');clean.innerHTML = sanitize(svg.outerHTML, doc, nonce);
    const out = clean.content.firstElementChild;if (!out || out.localName !== 'svg') return '';
    if (cssOk) {const style = doc.createElementNS('http://www.w3.org/2000/svg', 'style');style.textContent = css;out.insertBefore(style, out.firstChild);}
    out.removeAttribute('class');out.setAttribute('role', 'img');
    return out.outerHTML;
  }
  // After the filter (so the buttons made here stay): task lists get round marks in place of the
  // browser's checkboxes, and a Mermaid code block whose diagram was taken from the page shows the
  // diagram, with its code one click away, as ChatGPT's own "Show source" / "Preview".
  function polish(html, doc, nonce, diagrams) {
    const tpl = doc.createElement('template');tpl.innerHTML = html;const content = tpl.content;
    for (const box of content.querySelectorAll('li > input[type=checkbox]:first-child, li > p:first-child > input[type=checkbox]:first-child')) {
      if (box.previousSibling?.textContent.trim()) continue;
      const li = box.closest('li'), mark = doc.createElement('span'), body = doc.createElement('div');
      mark.className = box.hasAttribute('checked') ? 'cx-check on' : 'cx-check';mark.setAttribute('role', 'img');mark.setAttribute('aria-label', t(box.hasAttribute('checked') ? 'html.taskDone' : 'html.taskOpen'));
      box.remove();body.append(...li.childNodes);li.append(mark, body);li.classList.add('task');
    }
    // Sources: the Markdown says "(A, B)", each a link; the page shows them as ChatGPT does, in
    // one pill with the first source's name and "+1", the others listed when the pointer is on it.
    const forms = [['md.cite', 'list.sep'], ['dil.cite', 'dil.sep']].map(([c, s]) => {const [before, after] = t(c, '\u0000').split('\u0000');return {before:before.trimStart(), after:after ?? '', sep:t(s)};}).filter(f => f.before && f.after);
    for (const first of content.querySelectorAll('a[href]')) {
      if (first.closest('pre,code,.cite,h1,h2,h3,h4,h5,h6')) continue;
      const lead = first.previousSibling;
      for (const f of forms) {
        if (lead?.nodeType !== 3 || !lead.data.endsWith(f.before)) continue;
        const links = [first];let node = first.nextSibling;
        while (node?.nodeType === 3 && node.data === f.sep && node.nextSibling?.localName === 'a' && node.nextSibling.hasAttribute('href')) {links.push(node.nextSibling);node = node.nextSibling.nextSibling;}
        if (node?.nodeType !== 3 || !node.data.startsWith(f.after) || links.some(a => a.children.length)) continue;
        const pill = doc.createElement('span');pill.className = 'cite';
        lead.data = lead.data.slice(0, -f.before.length).replace(/\s+$/, '');node.data = node.data.slice(f.after.length);
        first.before(pill);
        for (let n = pill.nextSibling; n !== node;) {const next = n.nextSibling;n.remove();n = next;}
        pill.append(links[0]);
        if (links.length > 1) {const more = doc.createElement('span'), list = doc.createElement('span');more.className = 'cite-more';list.className = 'cite-list';more.append(` +${links.length - 1}`, list);list.append(...links.slice(1));pill.append(more);}
        break;
      }
    }
    for (const slot of content.querySelectorAll('x-slot[data-diagram]')) {
      const block = slot.nextElementSibling, svg = slot.getAttribute('data-k') === nonce && block?.classList.contains('codeblock') ? cleanDiagram(diagrams?.[Number(slot.getAttribute('data-diagram'))], doc, nonce) : '';
      if (!svg) {slot.remove();continue;}
      const box = doc.createElement('div'), button = (cls, label, more = '') => `<button type="button" class="${cls}"${more}${label}</button>`, named = key => ` aria-label="${escapeHtml(t(key))}">`, said = key => `>${escapeHtml(t(key))}`;
      box.className = 'diagram';
      box.innerHTML = `<div class="dg-view">${svg}</div><div class="dg-tools">${button('dg-more', named('html.diagramOptions'), ' aria-haspopup="menu"')}${button('dg-expand', named('html.diagramExpand'))}</div>`
        + `<div class="dg-menu" role="menu">${button('dg-src', said('html.diagramSource'), ' role="menuitem"')}${button('dg-copy', said('html.diagramCopy'), ' role="menuitem"')}${button('dg-save', said('html.diagramSave'), ' role="menuitem"')}</div>`;
      slot.replaceWith(box);box.append(block);
      const back = doc.createElement('button');back.type = 'button';back.className = 'dg-back';back.setAttribute('data-tip', t('html.diagramPreview'));back.setAttribute('aria-label', t('html.diagramPreview'));
      block.querySelector('.code-head')?.append(back);
    }
    return tpl.innerHTML;
  }

  // Pictures the image tool made in one message, as ChatGPT shows them (measured on chatgpt.com, 2026-12-11): a
  // square or tall one 400 px wide at most, one about 4:3 480 px, a wider one (3:1 seen) as wide as there is room.
  // Two or more: one large, and the page's script puts a column of small ones beside it (made from the large ones,
  // so the file holds each once). Without the script, and in print, every one shows, one under the other.
  // Shapes between 4:3 and 3:1 were not seen: the bounds are a guess.
  function genPictures(pictures) {
    const size = ({width:w, height:h}) => !(w > 0 && h > 0) || w / h <= 1.1 ? 'w400' : w / h <= 1.6 ? 'w480' : 'wide';
    const figure = (p, cls = '') => `<figure${cls} data-size="${size(p)}"><img src="${escapeHtml(p.url)}" alt="${escapeHtml(p.alt.trim())}"${p.width > 0 && p.height > 0 ? ` width="${p.width}" height="${p.height}"` : ''} loading="lazy"></figure>`;
    if (pictures.length === 1) return figure(pictures[0], ' class="gen-one"');
    return `<div class="gen-group"><div class="gen-main">${pictures.map(p => figure(p)).join('')}</div></div>`;
  }

  // Markdown to HTML with the vendored marked, plus what ChatGPT answers and this exporter's
  // Markdown contain: formulas ($…$, $$…$$, \(…\), \[…\]), Obsidian callouts (folded notes),
  // "|200" thumbnail widths, and slots for cards, maps and AppBlocks (filled in afterwards,
  // outside the sanitizer).
  function markdownRenderer(ctx) {
    const lib = root.marked, R = root.ChatExportDilRender;
    if (!lib?.Marked) throw Error(t('err.marked'));
    const md = new lib.Marked({gfm:true, breaks:true, async:false});
    const slot = attrs => `<x-slot data-k="${ctx.nonce}" ${Object.entries(attrs).map(([k, v]) => `data-${k}="${escapeHtml(v)}"`).join(' ')}></x-slot>`;
    // Formulas: Temml (loaded by the export when an answer has some, see build) reads the TeX and
    // writes MathML, which the browser draws with the computer's own math font. So the page needs
    // no formula fonts, and the TeX is read by a full reader (a KaTeX fork), not by the cards' small
    // one, which draws a formula only when Temml is not there or gives up; else the source shows.
    const math = (tex, display) => {
      tex = tex.replace(/\uE0FC/g, '|').replace(/\\([Vv])ert(?![A-Za-z]) ?/g, (x, v) => v === 'V' ? '\\|' : '|');
      if (ctx.temml) try {const html = ctx.temml.renderToString(tex.trim(), {displayMode:display, throwOnError:true, annotate:true, strict:false, trust:false, maxExpand:1000});ctx.formulas = (ctx.formulas || 0) + 1;return display ? `<div class="math-block">${html}</div>` : html;} catch {}
      const out = R.mathml(tex.trim(), display);
      return out ? (display ? `<div class="math-block">${out}</div>` : out) : `<code class="tex">${escapeHtml(display ? `$$${tex}$$` : `$${tex}$`)}</code>`;
    };
    // The title of a code interpreter's chart, read from the alt text the export gave it ("" when
    // it has none); null for any other picture.
    // (One without a title is numbered, as ChatGPT numbers its "Analysis output 1", 2 …)
    let plots = 0;
    const plotNamed = new RegExp(`^${I18n.pattern('md.plotNamed').source.replace('(.+?)', '(.+)')}$`);
    const plotTitle = alt => {const text = String(alt).trim(), m = plotNamed.exec(text);return m ? m[1].trim() : text === t('md.plot') ? `${t('md.plot')} ${++plots}` : null;};
    md.use({extensions:[
      {name:'blockMath', level:'block', start:src => src.match(/^(?:\$\$|\\\[)/m)?.index,
        tokenizer(src) {const m = /^(?:\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\])[ \t]*(?:\n+|$)/.exec(src);if (m) return {type:'blockMath', raw:m[0], text:m[1] ?? m[2]};},
        renderer:t => math(t.text, true)},
      // Inline $…$ follows pandoc: no space inside either dollar, and none followed by a digit ("$5 and $10" stays text).
      {name:'inlineMath', level:'inline', start:src => {const m = /\$|\\\(/.exec(src);return m ? m.index : undefined;},
        tokenizer(src) {
          let m = /^\$\$((?:\\.|[^\\$])+?)\$\$/.exec(src);if (m) return {type:'inlineMath', raw:m[0], text:m[1], display:true};
          m = /^\\\(((?:\\.|[^\\])+?)\\\)/.exec(src);if (m) return {type:'inlineMath', raw:m[0], text:m[1]};
          m = /^\$(?!\s)((?:\\.|[^\\$\n])+?)(?<!\s)\$(?!\d)/.exec(src);if (m) return {type:'inlineMath', raw:m[0], text:m[1]};
        },
        renderer:t => math(t.text, !!t.display)}
    ], renderer:{
      heading({tokens, depth}) {const n = Math.min(6, depth + 2);return `<h${n}>${this.parser.parseInline(tokens)}</h${n}>\n`;},
      code({text, lang}) {
        const language = String(lang || '').trim().split(/\s/)[0], source = text.replace(/\n$/, '');
        // A Mermaid block is numbered in the message, for the diagram taken from the page (polish).
        const diagram = language.toLowerCase() === 'mermaid' ? slot({diagram:(ctx.diagramCount = (ctx.diagramSources = [...ctx.diagramSources || [], source]).length) - 1}) : '';
        return `${diagram}<div class="codeblock"><div class="code-head"><i class="ic"></i><span>${escapeHtml(languageName(language))}</span>${slot({copy:1})}</div><pre><code${language ? ` class="language-${escapeHtml(language)}"` : ''}>${highlight(source, language) ?? escapeHtml(source)}</code></pre></div>\n`;
      },
      table(token) {return `<div class="table-wrap">${lib.Renderer.prototype.table.call(this, token)}</div>\n`;},
      // A name in angle brackets that is no tag of HTML ("Vec<T>") is text, as on ChatGPT: the browser would take it for an
      // element and show nothing (1.3.93).
      html({text}) {return text.replace(/<\/?([A-Za-z][\w:.-]*)(?=[\s/>])/g, (x, tag) => isHtmlTag(tag, ctx.doc) ? x : `&lt;${x.slice(1)}`);},
      paragraph({tokens}) {
        const pictures = tokens.filter(t => t.type === 'image');
        if (pictures.length > 1 && tokens.every(t => t.type === 'image' || (t.type === 'text' && !t.text.trim()))) {
          // A group of pictures ChatGPT found for the answer (each "|200", dil-render image-group): on the page
          // one large and two small show, and the count of the others. The same here; the others are folded under it.
          const each = pictures.map(p => this.parser.parseInline([p]));
          if (pictures.length > 2 && pictures.every(p => /\|200$/.test(p.text)) && each.every(h => h.startsWith('<img ')))
            return `<div class="gallery bento">${each.slice(0, 3).join('')}</div>${each.length > 3 ? `<details class="gallery-more"><summary>+${each.length - 3}</summary><div class="gallery">${each.slice(3).join('')}</div></details>` : ''}\n`;
          // A row of them in a plain answer ("|250", fast-text applyReferences): three beside each other, all of one size.
          return `<div class="gallery${pictures.every(p => /\|250$/.test(p.text)) ? ' row' : ''}">${each.join('')}</div>\n`;
        }
        const html = this.parser.parseInline(tokens);
        return /^\s*<figure class="plot">.*<\/figure>\s*$/s.test(html) ? html + '\n' : `<p>${html}</p>\n`;
      },
      link({href, title, tokens, raw = ''}) {
        // A bare address inside HTML source shown as text (\<a href="https://a.b">site\</a>) is read up
        // to the next space, quote and tag included: a link nobody can open. The address ends at the
        // quote or bracket; the rest is text again (as in pdf-export.js).
        const cut = /^(?:https?:\/\/|www\.)/i.test(raw) ? /["<>]|&(?:lt|gt|quot);/.exec(raw) : null;
        if (cut) {
          const url = raw.slice(0, cut.index), rest = raw.slice(cut.index).replace(/&(?!(?:lt|gt|amp|quot|#\d+);)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\\$/, '\uE0FE');
          return `<a href="${escapeHtml(stripTracking(/^www\./i.test(url) ? `http://${url}` : url))}" target="_blank" rel="noopener noreferrer">${escapeHtml(url)}</a>${rest}`;
        }
        const text = this.parser.parseInline(tokens);
        if (ctx.blockPaths.has(href)) return ctx.inCard.has(href) ? t('html.inCardAbove', text) : slot({app:href});
        if (isLocal(href)) {const url = ctx.resolve(href);if (!url) return t('html.fileNotSaved', text);return `<a href="${escapeHtml(url)}"${/^data:/.test(url) ? ` download="${escapeHtml(href.split('/').pop())}"` : ' target="_blank"'}>${text}</a>`;}
        if (!/^(https?:|mailto:)/i.test(href)) return text;
        // A link to a ChatGPT animation's place in the conversation: what it needs is said by an ⓘ after it,
        // one point a line (the title gives them joined by " · ").
        if (/^https:\/\/chatgpt\.com\/[^#]*#cx-anim=/.test(href)) return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${text}</a>${title ? `<span class="cx-info" tabindex="0" role="note" aria-label="${escapeHtml(title)}">i<span class="cx-tip" aria-hidden="true">${title.split(' · ').map(p => `<span class="cx-pt">${escapeHtml(p)}</span>`).join('')}</span></span>` : ''}`;
        return `<a href="${escapeHtml(stripTracking(href))}"${title ? ` title="${escapeHtml(title)}"` : ''} target="_blank" rel="noopener noreferrer">${text}</a>`;
      },
      image({href, text}) {
        if (/^map:\d+$/.test(href)) return slot({map:href.slice(4)});
        // One of ChatGPT's own widgets kept as HTML (widget-freeze.js), put in after the cleaning.
        if (/^learning:w[\w-]+$/.test(href) && ctx.frozen?.[href.slice(9)]) return slot({frozen:href.slice(9)});
        const [alt, width] = String(text).split('|');
        // The AppBlock frame below carries its own preview (shown when printing).
        if (I18n.pattern('md.appPreview').test(alt)) return '';
        const url = isLocal(href) ? ctx.resolve(href) : /^https:\/\//i.test(href) ? href : null;
        if (!url) return escapeHtml(t('html.imageNotSavedNamed', alt));
        const picture = `<img src="${escapeHtml(url)}" alt="${escapeHtml(alt.trim())}"${/^\d+$/.test(width || '') ? ` width="${width}"${width > 250 ? '' : ' class="thumb"'}` : ''} loading="lazy">`;
        // A chart the code interpreter drew sits in a card under its title, as on ChatGPT.
        const title = plotTitle(alt);
        return title === null ? picture : `<figure class="plot"><figcaption>${escapeHtml(title)}</figcaption>${picture}</figure>`;
      },
      blockquote(token) {
        const m = /^\[!([\w-]+)\]([+-]?)[ \t]*(.*)(?:\n|$)/.exec(token.text);
        if (!m) return `<blockquote>\n${this.parser.parse(token.tokens)}</blockquote>\n`;
        const [first, type, fold, title] = m, body = token.text.slice(first.length);
        if (type === 'chatgpt-appblock' && !fold) {const link = /\]\((ui\/appblock-[^)\s]+\.html)\)/.exec(title);if (link && ctx.blockPaths.has(link[1])) return ctx.inCard.has(link[1]) ? '' : slot({app:link[1]});}
        const head = md.parseInline(title || type), inner = body.trim() ? md.parse(body) : '';
        return fold ? `<details class="callout c-${escapeHtml(type)}"${fold === '+' ? ' open' : ''}><summary>${head}</summary><div class="callout-body">${inner}</div></details>\n`
          : `<div class="callout c-${escapeHtml(type)}"><div class="callout-title">${head}</div><div class="callout-body">${inner}</div></div>\n`;
      }
    }});
    // (\uE0FE: the backslash that ended a cut address; the tag it escaped comes next as raw HTML and stays text.)
    // A table row: a pipe inside code is not a column's end. Markdown cannot say so when a backslash stands
    // before it (`a \| b` lost its last column, 2026-12-06), so each such pipe is set aside (\uE0FD) until the
    // table is made. The Markdown export's own repair of such a cell (<code>\u2026&#124;\u2026</code> and its note,
    // fast-text.js) is taken back first: here the cell is drawn as code.
    // A formula in a row ($…$, \(…\), $$…$$) is the same: its pipes are its own ("\|A\|_2" was cut into
    // three cells, 2026-12-11), whoever wrote the table: ChatGPT ("$|x|<1$") or a card's table, which says
    // "|" as "\|" and "\|" as "\\|" (dil-render.js toMarkdown). A backslash before a pipe is the table's
    // escape (GFM), and goes, as in the PDF export (protectTablePipes). \uE0FC stands for such a pipe
    // until the formula is drawn (math). A formula is found as the inline reader below finds one.
    const formula = /^(?:\$\$(?:\\.|[^\\$])+?\$\$|\\\((?:\\.|[^\\])+?\\\)|\$(?!\s)(?:\\.|[^\\$\n])+?(?<!\s)\$(?!\d))/;
    // A row of a card's table wrote "|" and "\|" as \vert and \Vert (dil-render toMarkdown): here they are given back,
    // so the formula's source is the one ChatGPT's page has (the same TeX).
    const inFormula = s => s.replace(/\\?\|/g, '\uE0FC').replace(/\\([Vv])ert(?![A-Za-z]) ?/g, (x, v) => v === 'V' ? '\\\uE0FC' : '\uE0FC');
    const tableRow = (row, columns) => R.rowPipes(row
      .replace(/<code>([^<`\n]*?#124;[^<`\n]*?)<\/code>/g, (x, s) => `\`${s.replace(/&amp;/g, '&').replace(/\\?&#124;/g, '\uE0FD').replace(/&#92;/g, '\\').replace(/&lt;/g, '<').replace(/&gt;/g, '>')}\``)
      .replace(/(`+)([^`\n]*\|[^`\n]*)\1/g, (x, ticks, s) => ticks + s.replace(/\\?\|/g, '\uE0FD') + ticks), columns, {formula, inFormula});
    md.use({tokenizer:R.tableReader(lib, tableRow)});
    const note = `\n\n> ${t('md.tableRepaired')}`;
    return text => md.parse(text.split(note).join('')).replace(/[\uE0FD\uE0FC]/g, '|').replace(/\uE0FE</g, '&lt;').replace(/\uE0FE/g, '');
  }

  // What a user typed shows as plain text, as on ChatGPT; attachments and pictures sit above it.
  function userHtml(md, ctx) {
    const chips = [], pictures = [], lines = [];
    // "Attachment: [name](files/name)" as the Markdown wrote it, in the language of the export.
    const [before, after] = t('md.attachment', '\u0001').split('\u0001').map(I18n.quote);
    const chipLine = new RegExp(`^${before}(?:\\[((?:\\\\.|[^\\]\\\\])*)\\]\\(([^)\\s]+)\\)|(.+))${after}$`);
    for (const line of md.split('\n')) {
      const chip = chipLine.exec(line.trim()), picture = /^!\[([^\]]*)\]\(((?:assets\/|https:\/\/)[^)\s]+)\)$/.exec(line.trim());
      if (chip) {const name = (chip[1] ?? chip[3]).replace(/\\(.)/g, '$1'), url = chip[2] && ctx.resolve(chip[2]);chips.push(url ? `<a class="chip" href="${escapeHtml(url)}"${/^data:/.test(url) ? ` download="${escapeHtml(chip[2].split('/').pop())}"` : ' target="_blank"'}>📎 ${escapeHtml(name)}</a>` : `<span class="chip">📎 ${escapeHtml(name)}</span>`);}
      else if (picture) {const url = isLocal(picture[2]) ? ctx.resolve(picture[2]) : picture[2];pictures.push(url ? `<img src="${escapeHtml(url)}" alt="${escapeHtml(picture[1])}" loading="lazy">` : `<span class="chip">${escapeHtml(t('html.imageNotSaved'))}</span>`);}
      else lines.push(line);
    }
    const text = lines.join('\n').replace(/^\n+|\s+$/g, '');
    return `${chips.length ? `<div class="attachments">${chips.join('')}</div>` : ''}${pictures.length ? `<div class="user-images">${pictures.join('')}</div>` : ''}${text ? `<div class="bubble">${escapeHtml(text)}</div>` : ''}`;
  }

  // The frame every card runs in: it asks the page for the renderer and its card, then runs it.
  const CARD_BOOT = '<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:transparent;overflow:hidden}</style></head><body><div id="root"></div><script>'
    + 'addEventListener("message",function boot(e){var d=e.data;if(!d||d.type!=="dil:init"||e.source!==parent)return;removeEventListener("message",boot);'
    + 'try{(0,eval)(d.runtime);ChatExportDilRender.mountLive(d,document,parent);}catch(err){parent.postMessage({type:"dil:error",frame:d.frame,message:String(err&&err.message||err)},"*");}});'
    // A wheel turn the card has no use for is told to the page (1.3.78): the page moves itself when the browser has not moved it.
    + 'addEventListener("wheel",function(e){if(e.defaultPrevented||e.ctrlKey)return;var u=e.deltaMode===1?40:e.deltaMode===2?innerHeight:1,x=e.deltaX*u,y=e.deltaY*u;'
    + 'for(var n=e.target;n&&n.nodeType===1;n=n.parentElement){var s=getComputedStyle(n);'
    + 'if(y&&/auto|scroll/.test(s.overflowY)&&(y>0?n.scrollTop+n.clientHeight<n.scrollHeight-1:n.scrollTop>0))return;'
    + 'if(x&&/auto|scroll/.test(s.overflowX)&&(x>0?n.scrollLeft+n.clientWidth<n.scrollWidth-1:n.scrollLeft>0))return;}'
    + 'parent.postMessage({type:"dil:wheel",x:x,y:y},"*");},{passive:true});'
    + 'parent.postMessage({type:"dil:hello"},"*");</script></body></html>';

  // The cards' runtime goes into the page gzipped (base64): it is the exporter's own program, two
  // thirds of a small page, and nobody reads it. The cards' own code and data (export-data) are
  // gzipped with it since 1.3.77 (468 KB to 141 KB in one long chat, 2026-12-09); the same switch
  // turns both off, for a file another program or an AI is to read. Without CompressionStream
  // both go in as they are.
  async function gzipBase64(text) {
    if (typeof CompressionStream !== 'function' || typeof TextEncoder !== 'function') return null;
    try {
      const stream = new CompressionStream('gzip'), writer = stream.writable.getWriter(), reader = stream.readable.getReader(), chunks = [];
      writer.write(new TextEncoder().encode(text)).catch(() => {});writer.close().catch(() => {});
      for (;;) {const {done, value} = await reader.read();if (done) break;chunks.push(value);}
      let out = '';for (const c of chunks) for (let i = 0; i < c.length; i += 0x8000) out += String.fromCharCode.apply(null, c.subarray(i, i + 0x8000));
      return btoa(out);
    } catch {return null;}
  }
  // Runs in the exported page where the browser has no DecompressionStream (before 2023): gzip
  // bytes to the bytes they held (RFC 1951/1952; stored, fixed and dynamic blocks).
  function gunzip(src) {
    if (src[0] !== 31 || src[1] !== 139 || src[2] !== 8) throw Error('gzip');
    let pos = 10, bit = 0, buf = 0, n = 0;const flags = src[3], end = src.length;
    if (flags & 4) pos += 2 + src[pos] + (src[pos + 1] << 8);
    if (flags & 8) while (src[pos++]);
    if (flags & 16) while (src[pos++]);
    if (flags & 2) pos += 2;
    const out = new Uint8Array((src[end - 4] | src[end - 3] << 8 | src[end - 2] << 16 | src[end - 1] << 24) >>> 0);
    const bits = count => {while (bit < count) {buf |= src[pos++] << bit;bit += 8;}const v = buf & ((1 << count) - 1);buf >>>= count;bit -= count;return v;};
    const table = lengths => {
      const count = new Uint16Array(16), symbol = new Uint16Array(lengths.length), offs = new Uint16Array(16);
      for (let i = 0; i < lengths.length; i++) count[lengths[i]]++;
      count[0] = 0;for (let i = 1; i < 16; i++) offs[i] = offs[i - 1] + count[i - 1];
      for (let i = 0; i < lengths.length; i++) if (lengths[i]) symbol[offs[lengths[i]]++] = i;
      return {count, symbol};
    };
    const decode = t => {
      for (let len = 1, code = 0, first = 0, index = 0; len < 16; len++) {code |= bits(1);const c = t.count[len];if (code - c < first) return t.symbol[index + (code - first)];index += c;first = first + c << 1;code <<= 1;}
      throw Error('gzip code');
    };
    const LBASE = [3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258], LEXT = [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
    const DBASE = [1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577], DEXT = [0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
    const ORDER = [16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
    for (let last = 0; !last;) {
      last = bits(1);const type = bits(2);let lit, dist;
      if (type === 0) {bit = 0;buf = 0;const len = src[pos] | src[pos + 1] << 8;pos += 4;out.set(src.subarray(pos, pos + len), n);n += len;pos += len;continue;}
      if (type === 1) {const l = new Uint8Array(288).fill(8);l.fill(9, 144, 256);l.fill(7, 256, 280);lit = table(l);dist = table(new Uint8Array(30).fill(5));}
      else if (type === 2) {
        const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, cl = new Uint8Array(19), all = new Uint8Array(nl + nd);
        for (let i = 0; i < nc; i++) cl[ORDER[i]] = bits(3);
        const ct = table(cl);
        for (let i = 0; i < nl + nd;) {const sym = decode(ct);if (sym < 16) {all[i++] = sym;continue;}let prev = 0, times;if (sym === 16) {prev = all[i - 1];times = 3 + bits(2);} else times = sym === 17 ? 3 + bits(3) : 11 + bits(7);while (times--) all[i++] = prev;}
        lit = table(all.subarray(0, nl));dist = table(all.subarray(nl));
      } else throw Error('gzip block');
      for (;;) {
        const sym = decode(lit);if (sym === 256) break;
        if (sym < 256) {out[n++] = sym;continue;}
        const len = LBASE[sym - 257] + bits(LEXT[sym - 257]), d = decode(dist), from = DBASE[d] + bits(DEXT[d]);
        for (let i = 0; i < len; i++, n++) out[n] = out[n - from];
      }
    }
    return out;
  }

  // Runs in the exported page (not in the extension): starts the card frames and relays their
  // state, sizes the frames, draws the maps when online, and handles copy, zoom and "open".
  function pageController(gunzip) {
    // The cards' code and data: as text, or gzipped like the runtime (unpacked here at once, by the page's own gunzip).
    const dataEl = document.getElementById('export-data');
    const data = JSON.parse(dataEl.type === 'application/gzip' ? new TextDecoder().decode(gunzip(Uint8Array.from(atob(dataEl.textContent.trim()), c => c.charCodeAt(0)))) : dataEl.textContent);
    // The cards' runtime: gzipped (the browser unpacks it, or gunzip above where it cannot), as
    // it is, or not there at all (a page without cards). Without it, or if anything here fails,
    // no frame is made and every card stays the still picture the page already shows.
    let runtime = null;
    const unpack = async text => {
      const bytes = Uint8Array.from(atob(text.trim()), c => c.charCodeAt(0));
      if (typeof DecompressionStream === 'function') try {
        const stream = new DecompressionStream('gzip'), writer = stream.writable.getWriter(), reader = stream.readable.getReader(), chunks = [];let size = 0;
        writer.write(bytes).catch(() => {});writer.close().catch(() => {});
        for (;;) {const {done, value} = await reader.read();if (done) break;chunks.push(value);size += value.length;}
        const all = new Uint8Array(size);let at = 0;for (const c of chunks) {all.set(c, at);at += c.length;}
        return new TextDecoder().decode(all);
      } catch (x) {}
      return new TextDecoder().decode(gunzip(bytes));
    };
    const loading = (async () => {const el = document.getElementById('dil-runtime');if (!el) return null;return el.type === 'application/json' ? JSON.parse(el.textContent) : unpack(el.textContent);})().catch(() => null);
    const frames = [];
    // The export settings in the page's head (settingsHead): opens and closes its small table.
    const settings = document.querySelector('.set-open button');
    if (settings) settings.onclick = () => {const box = document.getElementById('export-settings');box.hidden = !box.hidden;settings.setAttribute('aria-expanded', String(!box.hidden));};
    // Two or more pictures the image tool made (genPictures): the column of small ones, made from the large ones;
    // a click on one shows it large. The column is as tall as the picture shown, less 16 px, and scrolls.
    for (const group of document.querySelectorAll('.gen-group')) {
      const main = group.querySelector('.gen-main'), figures = [...main.children], column = document.createElement('div');
      if (figures.length < 2) continue;
      column.className = 'gen-thumbs';
      const fit = () => {column.style.maxHeight = Math.max(64, main.offsetHeight - 16) + 'px';column.classList.toggle('fade', column.scrollHeight > column.clientHeight + 1);};
      const show = n => {
        figures.forEach((f, k) => f.classList.toggle('on', k === n));
        [...column.children].forEach((b, k) => b.classList.toggle('on', k === n));
        main.classList.toggle('wide', figures[n].dataset.size === 'wide');
        requestAnimationFrame(fit);
      };
      figures.forEach((figure, n) => {
        const button = document.createElement('button'), small = document.createElement('img');
        button.type = 'button';button.setAttribute('aria-label', (n + 1) + ' / ' + figures.length);
        small.src = figure.querySelector('img')?.src || '';small.alt = '';
        button.append(small);button.addEventListener('click', e => {e.stopPropagation();show(n);});
        column.append(button);
      });
      group.append(column);group.classList.add('js');show(0);
      if (typeof ResizeObserver === 'function') new ResizeObserver(fit).observe(main);
    }
    // The wheel over a card is the browser's to pass on to the page, and Chrome sometimes stops doing so for a whole tab until it
    // is loaded again (2026-12-10: the wheel reached the card, nothing had stopped it, the page stayed still; over the margins it
    // scrolled). So each card tells the page of a wheel turn it did not use, and if the page has not moved 0.1 s later it moves
    // itself. While the browser does its part this does nothing.
    let pageMoved = -1e9, ownMove = 0;
    addEventListener('scroll', () => {if (performance.now() > ownMove) pageMoved = performance.now();}, {capture:true, passive:true});
    const wheelFromCard = d => {
      const at = performance.now(), by = v => Math.max(-3000, Math.min(3000, Number(v) || 0));
      setTimeout(() => requestAnimationFrame(() => {if (pageMoved >= at - 30) return;ownMove = performance.now() + 80;scrollBy(by(d.x), by(d.y));}), 100);
    };
    // The pictures the still cards show, by address: the working cards use the same ones (not stored twice).
    let stills = null;
    const shown = () => stills || (stills = Object.fromEntries([...document.querySelectorAll('img[data-u]')].map(i => [i.dataset.u, i.getAttribute('src')])));
    const resize = (frame, height) => {
      const n = Number(frame.dataset.resizes || 0), next = Math.min(4000, Math.round(Number(height)));
      if (!(next >= 60) || n > 30 || Math.abs(next - (parseFloat(frame.style.height) || frame.offsetHeight || 0)) < 4) return;
      frame.dataset.resizes = String(n + 1);frame.style.height = next + 'px';
    };
    loading.then(code => {if (typeof code !== 'string' || !code) return;runtime = code;document.querySelectorAll('.card-host').forEach((host, id) => {
      const frame = document.createElement('iframe');
      frame.className = 'card-frame';frame.title = data.text.card;frame.setAttribute('sandbox', 'allow-scripts allow-popups allow-popups-to-escape-sandbox');
      frame.srcdoc = data.boot;host.append(frame);
      frames.push({id, host, frame, msg:Number(host.dataset.msg), card:Number(host.dataset.card), ready:false});
    });});
    addEventListener('message', e => {
      const d = e.data || {}, f = frames.find(x => x.frame.contentWindow === e.source);
      if (!f) {
        if (d.type === 'ab:size') {const ab = [...document.querySelectorAll('iframe.ab-frame')].find(x => x.contentWindow === e.source);if (ab) resize(ab, d.height);}
        return;
      }
      const message = data.messages[f.msg] || {};
      if (d.type === 'dil:hello') f.frame.contentWindow.postMessage({type:'dil:init', runtime, frame:f.id, card:f.card, dil:message.dil, images:{...shown(), ...message.images}, blocks:message.blocks, text:data.dilText, rest:data.rest}, '*');
      else if (d.type === 'dil:ready') f.ready = true;
      else if (d.type === 'dil:size' && d.height > 0) {f.frame.style.height = Math.ceil(d.height) + 'px';if (f.ready) f.host.classList.add('live');}
      else if (d.type === 'dil:wheel') wheelFromCard(d);
      else if (d.type === 'dil:error') {f.host.dataset.error = String(d.message || '');f.frame.remove();}
      else if (d.type === 'dil:state') for (const o of frames) if (o !== f && o.msg === f.msg) o.frame.contentWindow?.postMessage({type:'dil:set', key:d.key, value:d.value}, '*');
    });
    document.addEventListener('click', e => {
      const copy = e.target.closest('.codeblock .copy');
      if (copy) {
        const text = copy.closest('.codeblock').querySelector('code').textContent, done = () => {copy.dataset.tip = data.text.copied;setTimeout(() => copy.dataset.tip = data.text.copy, 1500);};
        const fallback = () => {const t = document.createElement('textarea');t.value = text;document.body.append(t);t.select();try {document.execCommand('copy');done();} catch (x) {}t.remove();};
        try {navigator.clipboard.writeText(text).then(done, fallback);} catch (x) {fallback();}
        return;
      }
      const wrap = e.target.closest('.codeblock .cb-wrap');
      if (wrap) {wrap.setAttribute('aria-pressed', String(wrap.closest('.codeblock').classList.toggle('wrap')));return;}
      // A Mermaid diagram: ⋯ opens its menu (the code, a copy of it, the picture as a file), the
      // arrows show it large; in the code, ▷ goes back to the diagram. A click elsewhere closes the menu.
      const button = e.target.closest('.diagram button'), diagram = button?.closest('.diagram'), is = name => button.classList.contains(name);
      document.querySelectorAll('.diagram.menu').forEach(d => {if (d !== diagram || !is('dg-more')) d.classList.remove('menu');});
      if (button && is('dg-more')) {diagram.classList.toggle('menu');return;}
      if (button && (is('dg-src') || is('dg-back'))) {diagram.classList.toggle('src');return;}
      if (button && is('dg-copy')) {diagram.querySelector('.codeblock .copy')?.click();return;}
      if (button && is('dg-save')) {const a = document.createElement('a'), svg = diagram.querySelector('.dg-view svg').cloneNode(true);svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');a.href = URL.createObjectURL(new Blob([svg.outerHTML], {type:'image/svg+xml'}));a.download = 'diagram.svg';a.click();setTimeout(() => URL.revokeObjectURL(a.href), 1000);return;}
      if (button && is('dg-expand')) {const box = document.createElement('div');box.className = 'lightbox dg-full';box.append(diagram.querySelector('.dg-view svg').cloneNode(true));box.onclick = () => box.remove();document.body.append(box);return;}
      const open = e.target.closest('.ab-open');
      if (open) {const src = open.closest('.appblock').querySelector('iframe.ab-frame')?.getAttribute('srcdoc');if (src) window.open(URL.createObjectURL(new Blob([src], {type:'text/html'})), '_blank');return;}
      const picture = e.target.closest('.md img, .user-images img');
      if (picture && !picture.closest('a')) {const box = document.createElement('div');box.className = 'lightbox';const big = document.createElement('img');big.src = picture.src;big.alt = picture.alt;box.append(big);box.onclick = () => box.remove();document.body.append(box);return;}
    });
    document.addEventListener('keydown', e => {if (e.key === 'Escape') document.querySelectorAll('.lightbox').forEach(n => n.remove());});
    // Maps open as the picture taken at export, with no network request. Only the reader's click
    // on the map's online button asks for tiles; the same button then returns to the picture.
    document.addEventListener('click', e => {
      const button = e.target.closest('figure.map .map-load');if (!button) return;
      const figure = button.closest('figure.map');
      if (figure.mapView) return closeMap(figure, '');
      const places = (data.mapPlaces[Number(figure.dataset.map)] || []).filter(p => typeof p.lat === 'number' && typeof p.lng === 'number');
      if (!places.length) return;
      button.disabled = true;button.textContent = data.text.mapConnecting;note(figure, '');
      figure.mapView = slippyMap(figure, places);
    });
    const note = (figure, text) => {const n = figure.querySelector('.map-note');if (n) n.textContent = text;};
    function closeMap(figure, reason) {
      figure.mapView?.stop();figure.mapView = null;figure.classList.remove('map-online');
      const button = figure.querySelector('.map-load');button.disabled = false;button.textContent = reason ? data.text.mapRetry : data.text.mapOnline;
      note(figure, reason ? data.text.mapFailed.replace('{0}', reason) : '');
    }
    // A small draggable map of raster tiles (OpenStreetMap's standard tiles); no script is
    // loaded. A watchdog falls back to the picture: no tile within 4 seconds, an error before the
    // first tile, or 3 errors later. A tile can also arrive as an image saying access is blocked,
    // which the page cannot tell apart; the reader then returns with the same button.
    function slippyMap(figure, places) {
      const T = 256, view = document.createElement('div'), tiles = document.createElement('div'), pins = document.createElement('div');
      view.className = 'map-live';tiles.className = 'map-tiles';pins.className = 'map-pins';view.append(tiles, pins);
      const W = () => view.clientWidth || figure.clientWidth || 700, H = () => view.clientHeight || 360;
      const project = (lat, lng, z) => {const s = T * 2 ** z, r = Math.sin(Math.max(-85, Math.min(85, lat)) * Math.PI / 180);return [(lng + 180) / 360 * s, (0.5 - Math.log((1 + r) / (1 - r)) / (4 * Math.PI)) * s];};
      let z = 15, cx = 0, cy = 0, loaded = false, errors = 0, stopped = false;
      const fail = reason => {if (!stopped) closeMap(figure, reason);};
      const watchdog = setTimeout(() => {if (!loaded) fail(data.text.mapTimeout);}, data.mapTimeout || 4000);
      const fit = () => {
        for (z = 17; z > 2; z--) {const pts = places.map(p => project(p.lat, p.lng, z)), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);if (Math.max(...xs) - Math.min(...xs) < W() - 80 && Math.max(...ys) - Math.min(...ys) < H() - 80) break;}
        const pts = places.map(p => project(p.lat, p.lng, z)), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);cx = (Math.max(...xs) + Math.min(...xs)) / 2;cy = (Math.max(...ys) + Math.min(...ys)) / 2;
      };
      const cache = new Map();
      const draw = () => {
        const w = W(), h = H(), left = cx - w / 2, top = cy - h / 2, n = 2 ** z, keep = new Set();
        for (let ty = Math.floor(top / T); ty <= Math.floor((top + h) / T); ty++) for (let tx = Math.floor(left / T); tx <= Math.floor((left + w) / T); tx++) {
          if (ty < 0 || ty >= n) continue;
          const key = `${z}/${tx}/${ty}`, wrapped = ((tx % n) + n) % n;keep.add(key);
          let img = cache.get(key);
          if (!img) {
            img = document.createElement('img');img.alt = '';img.draggable = false;
            img.onload = () => {
              if (loaded || stopped) return;
              loaded = true;clearTimeout(watchdog);figure.classList.add('map-online');
              const button = figure.querySelector('.map-load');button.disabled = false;button.textContent = data.text.mapBack;
            };
            img.onerror = () => {if (!stopped && (!loaded || ++errors >= 3)) fail(loaded ? data.text.mapTilesFailed : data.text.mapTileFailed);};
            img.src = `https://tile.openstreetmap.org/${z}/${wrapped}/${ty}.png`;
            cache.set(key, img);tiles.append(img);
          }
          img.style.transform = `translate(${tx * T - left}px,${ty * T - top}px)`;
        }
        for (const [key, img] of cache) if (!keep.has(key)) {img.remove();cache.delete(key);}
        pins.replaceChildren(...places.map(p => {
          const [x, y] = project(p.lat, p.lng, z), pin = document.createElement(p.href ? 'a' : 'div');
          pin.className = 'map-pin';pin.style.transform = `translate(${x - left}px,${y - top}px)`;
          if (p.href) {pin.href = p.href;pin.target = '_blank';pin.rel = 'noopener noreferrer';}
          const label = document.createElement('span');label.textContent = (p.rating ? p.rating.replace(/\s*[（(].*$/, '') + ' ' : '') + p.name;pin.append(label);
          return pin;
        }));
      };
      const zoom = (dz, ax = W() / 2, ay = H() / 2) => {const nz = Math.max(2, Math.min(18, z + dz));if (nz === z) return;const k = 2 ** (nz - z), wx = cx - W() / 2 + ax, wy = cy - H() / 2 + ay;cx = wx * k - ax + W() / 2;cy = wy * k - ay + H() / 2;z = nz;draw();};
      let drag = null;
      view.addEventListener('pointerdown', e => {if (e.target.closest('a,button')) return;drag = [e.clientX, e.clientY];view.setPointerCapture(e.pointerId);});
      view.addEventListener('pointermove', e => {if (!drag) return;cx -= e.clientX - drag[0];cy -= e.clientY - drag[1];drag = [e.clientX, e.clientY];draw();});
      view.addEventListener('pointerup', () => {drag = null;});
      // The wheel scrolls the page; with Ctrl (or ⌘) held it zooms the map, so reading on never gets stuck.
      view.addEventListener('wheel', e => {if (!e.ctrlKey && !e.metaKey) {note(figure, data.text.mapCtrl);return;}e.preventDefault();const r = view.getBoundingClientRect();zoom(e.deltaY < 0 ? 1 : -1, e.clientX - r.left, e.clientY - r.top);}, {passive:false});
      const controls = document.createElement('div');controls.className = 'map-zoom';
      for (const [label, dz] of [['+', 1], ['−', -1]]) {const b = document.createElement('button');b.type = 'button';b.textContent = label;b.onclick = () => zoom(dz);controls.append(b);}
      const credit = document.createElement('div');credit.className = 'map-credit';credit.textContent = '© OpenStreetMap contributors';
      view.append(controls, credit);
      figure.insertBefore(view, figure.firstChild);
      fit();draw();
      return {stop:() => {stopped = true;clearTimeout(watchdog);view.remove();}};
    }
  }

  const pageCss = () => `:root{color-scheme:light;--text:#0d0d0d;--muted:#5d5d5d;--faint:#8f8f8f;--border:rgba(13,13,13,.1);--bubble:#f4f4f4;--code:#e7e7e7;--link:#2964aa}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:#fff;color:var(--text);font:16px/26px ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";-webkit-font-smoothing:antialiased}
.page{max-width:808px;margin:0 auto;padding:32px 20px 96px}
header.top{border-bottom:1px solid var(--border);padding-bottom:16px;margin-bottom:8px}header.top h1{font-size:26px;line-height:1.3;margin:0 0 8px;font-weight:600}
.meta{margin:0;color:var(--muted);font-size:13px;line-height:1.7;overflow-wrap:anywhere}.meta a{color:inherit}
.sr-only{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.turn{margin:40px 0}.turn.user{display:flex;flex-direction:column;align-items:flex-end;gap:8px}
.bubble{max-width:70%;background:var(--bubble);border-radius:22px;padding:10px 16px;line-height:24px;white-space:pre-wrap;overflow-wrap:anywhere}
.attachments,.user-images{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;max-width:78%}
.chip{display:inline-flex;align-items:center;gap:6px;max-width:320px;border:1px solid var(--border);border-radius:12px;padding:8px 12px;font-size:14px;line-height:1.4;color:inherit;text-decoration:none;background:#fff;overflow-wrap:anywhere}a.chip:hover{background:#f9f9f9}
.user-images img{max-width:260px;max-height:260px;border-radius:12px;object-fit:cover;cursor:zoom-in}
/* One rhythm, ChatGPT's: a block sits 16px under the one before it, a heading 24px under and its text 8px under it. Margins are on top only, so neighbours never fold into one. */
.md{overflow-wrap:break-word}.md>:first-child,.md blockquote>:first-child,.md li>p:first-child,.callout-body>:first-child{margin-top:0}.md>:last-child{margin-bottom:0}
.md p{margin:16px 0 0}.md p:empty{display:none}
/* A table, a list or a card drawn in the text by the card renderer keeps that renderer's spacing. */
.md .dil-root p{margin:0}.md .dil-root .lst{margin:0;padding-left:28px}.md .dil-root .lst li{margin:2px 0;padding-left:0}.md .dil-root .lst-m{padding:0;list-style:none}.md .dil-root .lst-m>li{margin:0}.md .rich{margin-top:16px}.md .rich .tbl th,.md .rich .tbl td{padding:10px 8px 10px 0;vertical-align:middle}
.md h3,.md h4,.md h5,.md h6{margin:24px 0 0;line-height:28px;font-weight:600}.md h3{font-size:20px}.md h4{font-size:18px}.md h5{font-size:16px}.md h6{font-size:15px;color:var(--muted)}.md :is(h3,h4,h5,h6)+*{margin-top:8px}.md :is(h3,h4,h5,h6)+:is(h3,h4,h5,h6){margin-top:14px}
.md ul,.md ol{margin:8px 0 0;padding-left:32px}.md ul{list-style-type:disc}.md li{margin:0 0 0 -4px;padding-left:4px}.md li>p{margin:0}.md li>p+p{margin-top:8px}.md li>ul,.md li>ol{margin:8px 0 0}
.md :is(.math-block,.table-wrap,.codeblock,.card-host,.diagram)+:is(ul,ol){margin-top:16px}
/* Task lists: round marks, no bullets. */
.md li.task{display:flex;gap:8px;list-style:none;margin-left:-30px;padding-left:0}.md li.task>div{flex:1;min-width:0}
.cx-check{flex:none;box-sizing:border-box;width:20px;height:20px;margin-top:3px;border-radius:50%;border:1px solid #cdcdcd}.cx-check.on{border-color:#181818;background:#181818 ${iconUrl('check', '#fff', 3)} center/12px no-repeat}
/* Links: the text's colour, a dotted line under them, an arrow after those that leave the page. */
.md a{color:inherit;text-decoration:underline dotted 1px var(--faint);text-underline-offset:2px}.md strong{font-weight:600}
.md :is(p,li,td)>a[href^="http"]:not(.fx-inline,.dil-root a):not(:has(img))::after{content:"";display:inline-block;width:16px;height:16px;margin-left:4px;vertical-align:-3px;background:${iconUrl('out')} center/13px no-repeat}
.cx-info{position:relative;display:inline-block;width:16px;height:16px;margin-left:5px;border:1.5px solid var(--faint);border-radius:50%;color:var(--faint);font:600 10px/13px Georgia,serif;text-align:center;vertical-align:1px;cursor:help}
.cx-tip{position:absolute;left:50%;bottom:calc(100% + 8px);transform:translateX(-50%);width:300px;max-width:80vw;padding:10px 12px;border-radius:10px;background:#0d0d0d;color:#fff;font:400 12.5px/1.5 -apple-system,"Segoe UI",system-ui,sans-serif;text-align:left;box-shadow:0 8px 24px rgba(0,0,0,.2);opacity:0;pointer-events:none;transition:opacity .15s;z-index:3}
.cx-info:hover .cx-tip,.cx-info:focus .cx-tip{opacity:1}
/* The export settings in the head. Their tips open downward: above them is the top of the page. On paper the table is
   there, as nobody can open it, without the button, the tips and the map's row (there is no button to click). */
.set-open button{border:0;padding:0;background:none;font:inherit;color:inherit;cursor:pointer;text-decoration:underline dotted 1px;text-underline-offset:3px}
.set-open button::after{content:"";display:inline-block;width:5px;height:5px;margin:0 2px 3px 6px;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:rotate(45deg)}.set-open button[aria-expanded=true]::after{margin-bottom:0;transform:rotate(-135deg)}
.set-box{width:fit-content;max-width:100%;box-sizing:border-box;margin:8px 0 0;padding:8px 14px;border:1px solid var(--border);border-radius:10px;font-size:13px;line-height:1.7}.set-box[hidden]{display:none}
.set-box>div{display:flex;gap:14px;margin:2px 0}.set-box dt{flex:none;min-width:5em;color:var(--muted)}.set-box dd{position:relative;flex:1;min-width:0;margin:0}
.set-box .cx-info{position:static}.set-box .cx-tip{left:0;top:calc(100% + 6px);bottom:auto;transform:none;width:340px;max-width:calc(100vw - 140px)}.set-box .cx-tip>span{display:block}.set-box .cx-tip>span+span{margin-top:4px}.set-box .cx-tip>span+.cx-where{margin-top:10px;padding-top:9px;border-top:1px solid #3d3d3d}.set-box .cx-where{color:#b4b4b4}
.set-box .cx-tip>.cx-choices{display:grid;grid-template-columns:auto 1fr;gap:2px 12px;margin-top:6px}.cx-choices b{font-weight:600}
@media print{.set-open,.set-box .cx-info,.set-map{display:none!important}.set-box[hidden]{display:block}.set-box:not(:has(>div:not(.set-map))){display:none}}
.cx-pt{display:block;position:relative;padding-left:12px;margin:2px 0}.cx-pt::before{content:"•";position:absolute;left:0}
.md blockquote{position:relative;margin:16px 0 0;padding:0 0 0 16px}.md blockquote::before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;border-radius:2px;background:#e2e2e2}
.md hr{border:0;border-top:1px solid var(--border);margin:24px 0 0}.md hr+*{margin-top:24px}
.md code{font-family:ui-monospace,SFMono-Regular,"SF Mono",Menlo,Consolas,"Liberation Mono",monospace;font-size:.93em;font-weight:500;background:#f4f4f4;border-radius:.25em;padding:.05em .28em}
.md code.tex{background:#f3f0ff}
/* Code blocks. ChatGPT gives them 20px more room above and below; the room below is put on what follows. */
.codeblock{margin:36px 0 0;border-radius:24px;background:var(--code);border:1px solid rgba(0,0,0,.05)}.md>.codeblock:first-child{margin-top:0}
.md .codeblock+*{margin-top:36px}.md .codeblock+.codeblock{margin-top:56px}.md blockquote .codeblock,.md blockquote .codeblock+*{margin-top:20px}
.code-head{display:flex;align-items:center;gap:8px;min-height:48px;padding:6px 6px 6px 20px;font-size:14px;line-height:20px;font-weight:500}
.code-head .ic{flex:none;width:20px;height:20px;background:${iconUrl('code')} center/16px no-repeat}.code-head .ic+span{flex:1;min-width:0}
.code-head button{position:relative;flex:none;width:36px;height:36px;border:0;border-radius:50%;padding:0;font-size:0;cursor:pointer;background:center/18px no-repeat}.code-head button:hover,.code-head button[aria-pressed=true]{background-color:rgba(0,0,0,.07)}
.code-head .cb-wrap{background-image:${iconUrl('wrap')}}.code-head .copy{background-image:${iconUrl('copy')}}.code-head .dg-back{background-image:${iconUrl('play')}}
/* What a button is, in a black pill over it. */
[data-tip]:hover::after,[data-tip]:focus-visible::after{content:attr(data-tip);position:absolute;left:50%;bottom:calc(100% + 8px);transform:translateX(-50%);z-index:6;padding:5px 12px;border-radius:999px;background:#0d0d0d;color:#fff;font:600 13px/18px ui-sans-serif,system-ui,"Segoe UI",sans-serif;white-space:nowrap;pointer-events:none}
.codeblock pre{margin:0;padding:0 20px 12px;overflow:auto;max-height:max(260px,38vh);border-radius:0 0 24px 24px;scrollbar-width:thin;font:12px/20px ui-monospace,SFMono-Regular,"SF Mono",Menlo,Consolas,"Liberation Mono",monospace;tab-size:4}
.md .codeblock code{background:none;padding:0;border-radius:0;font-size:inherit;font-weight:inherit;white-space:pre}.md .codeblock.wrap code{white-space:pre-wrap;overflow-wrap:anywhere}
.code-full .codeblock pre{max-height:none}.tk-k{color:#ab4f7a}.tk-c{color:#ac4f23}.tk-i{color:#643cae}.tk-s{color:#3a843f}.tk-p{color:#b8802b}.tk-m{color:#8f8f8f}.tk-x{color:#1f4e94}.tk-d{color:#ba2623}
.plot{margin:20px 0 0;border:1px solid rgba(0,0,0,.1);border-radius:16px;overflow:hidden;background:#fff}.plot figcaption{padding:12px 16px 0;font-size:14px;line-height:20px;font-weight:600}.md *+.plot,.md .plot+*{margin-top:20px}.md>.plot:first-child{margin-top:0}.plot img{display:block;margin:0 auto;padding:12px 16px 16px;box-sizing:border-box;border-radius:0}
/* A Mermaid diagram as ChatGPT drew it. Over it, top right: ⋯ (its menu) and the arrows that show it large. */
.diagram{position:relative;margin:16px 0 0}.dg-view{display:flex;justify-content:center;overflow-x:auto}.dg-view svg{max-width:100%;height:auto}
.dg-tools{position:absolute;top:2px;right:6px;display:flex;gap:1px;border-radius:999px;background:#f1f1f1;opacity:0;transition:opacity .15s}.diagram:hover .dg-tools,.dg-tools:focus-within,.diagram.menu .dg-tools{opacity:1}
.dg-tools button{width:36px;height:36px;border:0;border-radius:50%;padding:0;cursor:pointer;background:center/18px no-repeat}.dg-tools button:hover,.diagram.menu .dg-more{background-color:#e3e3e3}
.dg-tools .dg-more{background-image:${iconUrl('more', '#5d5d5d')}}.dg-tools .dg-expand{background-image:${iconUrl('expand', '#8f8f8f')};background-size:15px}
.dg-menu{display:none;position:absolute;top:46px;right:48px;z-index:5;min-width:172px;padding:8px;border-radius:18px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,.06),0 8px 24px rgba(0,0,0,.12)}.diagram.menu .dg-menu{display:block}
.dg-menu button{display:flex;align-items:center;gap:10px;width:100%;border:0;border-radius:10px;padding:8px 12px;background:none;color:var(--text);font:inherit;font-size:14px;line-height:20px;text-align:left;cursor:pointer}.dg-menu button:hover{background:#f3f3f3}
.dg-menu button::before{content:"";flex:none;width:16px;height:16px;background:center/16px no-repeat}.dg-menu .dg-src::before{background-image:${iconUrl('code', '#5d5d5d')}}.dg-menu .dg-copy::before{background-image:${iconUrl('copy', '#5d5d5d')}}.dg-menu .dg-save::before{background-image:${iconUrl('download', '#5d5d5d')}}
.diagram.src .dg-view,.diagram.src .dg-tools,.diagram.src .dg-menu,.diagram:not(.src)>.codeblock{display:none}
.md .diagram>.codeblock{margin-top:20px}.md .diagram.src+*{margin-top:36px}
.lightbox.dg-full{background:#fff}.dg-full svg{width:min(92vw,900px);height:auto;max-height:92vh}
/* Tables fill the column; a hairline under each row but the last. */
.table-wrap{overflow-x:auto;margin:16px 0 0}.md table{width:100%;border-collapse:collapse;font-size:14px;line-height:20px}
.md th,.md td{padding:8px 8px 8px 0;text-align:left;vertical-align:top}.md [align=right]{text-align:right}.md [align=center]{text-align:center}.md th{font-weight:600}.md tr{border-bottom:1px solid rgba(0,0,0,.05)}.md tbody tr:last-child{border-bottom:0}
.md img{max-width:100%;height:auto;border-radius:12px;cursor:zoom-in;vertical-align:middle}
.md .fz{margin:12px 0}.md img.thumb{height:150px;width:auto;object-fit:cover}
.gallery{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0 0}.gallery img{height:150px;width:auto;max-width:100%;object-fit:cover}
.math-block{margin:16px 0 0;padding:16px 0;overflow-x:auto;overflow-y:hidden;text-align:center}math{font-size:1.13em}
details.worked>summary{display:inline-flex;align-items:center;gap:6px;list-style:none;cursor:pointer;color:#8f8f8f}details.worked>summary::-webkit-details-marker{display:none}details.worked>summary:hover{color:var(--text,#0d0d0d)}
details.worked>summary::after{content:"";width:16px;height:16px;background:${iconUrl('chevron', '#8f8f8f')} center/16px no-repeat}details.worked[open]>summary::after{transform:rotate(90deg)}details.worked>.md{margin-top:12px}details.worked+*,.turn.assistant>.md+.md{margin-top:16px}
.gallery.row{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.gallery.row img{width:100%;height:200px;max-width:none;object-position:50% 0}
.gallery.bento{display:grid;grid-template-columns:2fr 1fr;grid-template-rows:1fr 1fr;gap:4px;aspect-ratio:2/1;border-radius:16px;overflow:hidden}.gallery.bento img{width:100%;height:100%;max-width:none;object-fit:cover;border-radius:0}.gallery.bento img:first-child{grid-row:1/3}
.gen-one,.gen-main figure{margin:0}.gen-one{margin:16px 0}.md .gen-one img,.md .gen-main img{display:block;width:100%;height:auto;max-width:none;border-radius:16px;background:#fcfcfc}
.gen-one[data-size=w400],.gen-main figure[data-size=w400]{width:400px;max-width:100%}.gen-one[data-size=w480],.gen-main figure[data-size=w480]{width:480px;max-width:100%}
.gen-group{display:flex;align-items:flex-start;gap:8px;margin:16px 0}.gen-main{flex:0 1 auto;min-width:0}.gen-main.wide{flex:1 1 auto}.gen-main figure+figure{margin-top:12px}
.gen-group.js .gen-main figure{display:none;margin-top:0}.gen-group.js .gen-main figure.on{display:block}
.gen-thumbs{display:flex;flex-direction:column;gap:8px;padding:4px;overflow-y:auto;flex:none}.gen-thumbs.fade{-webkit-mask-image:linear-gradient(#000 calc(100% - 28px),transparent);mask-image:linear-gradient(#000 calc(100% - 28px),transparent)}
.gen-thumbs button{flex:none;width:56px;height:56px;padding:0;margin:0;border:1px solid var(--border);border-radius:8px;overflow:hidden;background:#fff;cursor:pointer}.gen-thumbs button.on{box-shadow:0 0 0 2px var(--text)}
.md .gen-thumbs img{display:block;width:100%;height:100%;max-width:none;object-fit:cover;border-radius:0;cursor:pointer}
@media print{.gen-thumbs{display:none}.gen-group.js .gen-main figure{display:block}.gen-group.js .gen-main figure+figure{margin-top:12px}.gen-main{flex:1 1 auto}}
.gallery-more,.map-list{margin:8px 0 0}.gallery-more>summary,.map-list>summary{cursor:pointer;color:var(--muted);font-size:14px}.gallery-more>.gallery{margin-top:8px}.map-list>ul{margin-top:8px}
.wb{margin:16px 0 0;border:1px solid var(--border);border-radius:16px;overflow:hidden}.wb-head{padding:12px 16px 4px;color:var(--muted);font-size:14px}.wb-subject{margin:0 16px;padding:10px 0;border-bottom:1px solid var(--border)}.wb-body{padding:14px 16px}.wb-body>:first-child{margin-top:0}.md .wb+*{margin-top:16px}
.callout{margin:16px 0 0;border:1px solid var(--border);border-radius:12px;padding:10px 14px;background:#fafafa}
.callout>summary,.callout-title{cursor:pointer;color:var(--muted);font-size:14px}.callout-title{cursor:default;margin-bottom:6px}.callout[open]>summary{margin-bottom:8px}
.callout-body{font-size:15px}.callout-body>:last-child{margin-bottom:0}
.card-host{position:relative;margin:16px 0 0}.card-static{pointer-events:none}
.card-frame{position:absolute;left:0;top:0;display:block;width:100%;height:0;border:0;visibility:hidden}
.card-host.live .card-static{display:none}.card-host.live .card-frame{position:static;visibility:visible}
.appblock{margin:16px 0 0;border:1px solid var(--border);border-radius:16px;overflow:hidden;background:#fff}
.appblock figcaption{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 14px;font-size:13px;line-height:20px;color:var(--muted);border-bottom:1px solid var(--border)}
.appblock .ab-frame{border-radius:0}.ab-open{border:1px solid var(--border);background:#fff;border-radius:999px;padding:2px 10px;font:inherit;color:inherit;cursor:pointer}.ab-open:hover{color:var(--text)}
.ab-poster{display:none}.ab-static{display:flex;flex-direction:column;gap:6px;padding:10px;border:1px dashed #c9c9c9;border-radius:10px;font-size:13px;color:#5d5d5d}.ab-static img{max-width:100%;border-radius:8px}
figure.map{position:relative;margin:16px 0 0;border:1px solid var(--border);border-radius:16px;overflow:hidden;background:#f3f3f3}
.map-shot{display:block;width:100%;height:auto}.map-missing{padding:24px;text-align:center;color:var(--muted);font-size:14px}
figure.map.map-online .map-shot,figure.map.map-online .map-missing{display:none}figure.map:not(.map-online) .map-live{position:absolute;left:0;top:0;width:100%;visibility:hidden}
.map-load{margin-left:auto;border:1px solid var(--border);background:#fff;border-radius:999px;padding:1px 10px;font:inherit;color:var(--text);cursor:pointer}.map-load:disabled{color:var(--faint);cursor:wait}.map-note{flex-basis:100%;color:#b45309}.map-note:empty{display:none}figure.map figcaption{flex-wrap:wrap}
.map-live{position:relative;height:360px;overflow:hidden;touch-action:none;cursor:grab;background:#e8e8e8;user-select:none}.map-live:active{cursor:grabbing}
.map-tiles img{position:absolute;left:0;top:0;width:256px;height:256px;max-width:none;border-radius:0;cursor:inherit}
.map-pin{position:absolute;left:0;top:0;width:0;height:0;color:var(--text);text-decoration:none}
.map-pin span{position:absolute;left:0;bottom:6px;transform:translateX(-50%);white-space:nowrap;background:#fff;border-radius:999px;padding:2px 9px;font-size:12px;font-weight:600;line-height:18px;box-shadow:0 1px 4px rgba(0,0,0,.25)}
.map-pin::after{content:"";position:absolute;left:-4px;top:-4px;width:8px;height:8px;border-radius:50%;background:#0d0d0d;border:2px solid #fff}
.map-zoom{position:absolute;right:10px;top:10px;display:flex;flex-direction:column;gap:4px}.map-zoom button{width:30px;height:30px;border:0;border-radius:8px;background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.25);font-size:18px;cursor:pointer}
.map-credit{position:absolute;right:0;bottom:0;padding:1px 6px;background:rgba(255,255,255,.85);font-size:10px;color:#555}
figure.map figcaption{display:flex;align-items:center;gap:6px;padding:6px 12px;font-size:13px;color:var(--muted);background:#fff}
details.info{display:inline}details.info>summary{display:inline;list-style:none;cursor:pointer;color:var(--faint)}details.info>summary::-webkit-details-marker{display:none}details.info[open]>div{margin-top:4px;font-size:12px;line-height:1.6}
.fx-box{margin:16px 0 0;border:1px dashed #d8cfb7;border-radius:10px;background:#fcfaf4;color:#6d6040;font:13px/1.6 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}.fx-box>summary{cursor:pointer;padding:8px 14px;list-style:none}.fx-box>summary::-webkit-details-marker{display:none}.fx-box>summary::before{content:"▸ ";color:#a89668}.fx-box[open]>summary::before{content:"▾ "}.fx-box .why{padding:0 14px 10px 28px;font-family:-apple-system,"Segoe UI",system-ui,sans-serif}.fx-box .why a{color:inherit}
.md .cite{display:inline-flex;gap:3px;position:relative;margin-left:4px;padding:0 8px;border-radius:9999px;background:#f3f3f3;color:var(--muted);font-size:12px;line-height:20px;white-space:nowrap;vertical-align:middle}.md .cite a{text-decoration:none}.cite:hover{background:#e8e8e8}
.cite-list{display:none;position:absolute;left:0;top:100%;z-index:2;flex-direction:column;gap:2px;padding:6px 10px;background:#fff;border:1px solid var(--border);border-radius:10px;box-shadow:0 4px 16px rgba(0,0,0,.08)}.cite:hover .cite-list,.cite:focus-within .cite-list{display:flex}
details.ran>summary::after{opacity:0}details.ran>summary:hover::after,details.ran[open]>summary::after{opacity:1}details.ran+.md{margin-top:8px}
.md a.fx-inline{text-decoration:none;border-bottom:1px dashed #c9b98d;color:#7a6a3c;cursor:help}
footer.notes{margin-top:48px;border-top:1px solid var(--border);padding-top:16px;color:var(--muted);font-size:14px}footer.notes h2{font-size:15px;margin:0 0 8px;color:var(--text)}footer.notes ul{padding-left:22px;margin:0 0 12px}
.lightbox{position:fixed;inset:0;z-index:10;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.82);cursor:zoom-out}.lightbox img{max-width:96vw;max-height:96vh;border-radius:6px;background:#fff}
@media print{.card-frame,.ab-frame,.map-live,.map-load,.code-head button,.ab-open,.dg-tools,.dg-menu,.diagram>.codeblock{display:none!important}.diagram .dg-view{display:flex!important}figure.map .map-shot,figure.map .map-missing{display:block!important}.card-host.live .card-static{display:block!important}.ab-poster{display:block;max-width:100%}.page{max-width:none}.codeblock pre{max-height:none;overflow:visible}.md .codeblock code{white-space:pre-wrap;overflow-wrap:anywhere}}`;

  // 导出设置, at the end of the line with the export time: folded, one row for each thing of this conversation
  // that is not as on ChatGPT and that a setting can change (decision 0018), what was done, and an ⓘ that says where to change it.
  // web, made: {left: some left out, small: some made smaller, packed: some PNG kept at its size as a WebP}, null when the page has none. prose: tags written in an answer work here. map: 'on', 'off' or null.
  function settingsHead({web, made, prose, map}) {
    const rows = [], row = (name, setting, value, facts, choices = [], group = 'set.html') => {
      // The tip, in blocks: what was done to this file; where to change it; the choices there, one on a line.
      const where = t('html.setWhere', [t('set.heading'), t(group), t(setting)].join(' › ')), said = [...facts, where, ...choices.map(c => c.join(': '))];
      const tip = facts.map(p => `<span>${escapeHtml(p)}</span>`).join('') + `<span class="cx-where">${escapeHtml(where)}</span>` + (choices.length ? `<span class="cx-choices">${choices.map(([n, d]) => `<b>${escapeHtml(n)}</b><span>${escapeHtml(d)}</span>`).join('')}</span>` : '');
      rows.push(`<div${setting === 'set.html.map' ? ' class="set-map"' : ''}><dt>${escapeHtml(name)}</dt><dd>${escapeHtml(value.join(' · '))}<span class="cx-info" tabindex="0" role="note" aria-label="${escapeHtml(said.join(' '))}">i<span class="cx-tip" aria-hidden="true">${tip}</span></span></dd></div>`);
    };
    if (web) row(t('html.set.web'), 'set.htmlGallery', web.left || web.small ? [...(web.left ? [t('html.set.webShown')] : []), ...(web.small ? [t('html.set.small')] : [])] : [t('html.set.original')],
      [...(web.left ? [t('html.set.webShownTip')] : []), ...(web.small ? [t('html.set.webSmallTip')] : [])], [[t('set.htmlGallery.standard'), t('html.set.web.standard')], [t('set.htmlGallery.full'), t('html.set.web.full')], [t('set.htmlGallery.shown'), t('html.set.web.shown')]]);
    if (made) row(t('html.set.made'), 'set.htmlMade', [made.small ? t('html.set.small') : made.packed ? t('html.set.packed') : t('html.set.original')], [], [[t('set.htmlMade.original'), t('html.set.made.original')], [t('set.htmlMade.small'), t('html.set.made.small')]]);
    if (prose) row(t('set.proseHtml'), 'set.proseHtml', [t('set.proseHtml.keepShort')], [t('html.set.proseTip')], [[t('set.proseHtml.escapeShort'), t('html.set.prose.escape')], [t('set.proseHtml.keepShort'), t('html.set.prose.keep')]], 'set.md');
    if (map) row(t('html.set.map'), 'set.html.map', [t(map === 'on' ? 'html.set.mapOn' : 'html.set.mapOff')], [map === 'on' ? t('html.set.mapOnTip', t('html.mapOnline')) : t('html.set.mapOffTip')]);
    return rows.length ? {button:`<span class="set-open"> · <button type="button" aria-expanded="false" aria-controls="export-settings">${escapeHtml(t('html.settings'))}</button></span>`, box:`<dl class="set-box" id="export-settings" hidden>${rows.join('')}</dl>`} : {button:'', box:''};
  }

  // input: {title, url, version, exportedAt, form:'folder'|'single', maps:boolean,
  //   items:[the panel's messages after its archive pass: id, role, md (cards as \u0000CARD:n\u0000),
  //     segments, dil, contentReferences, smallImages, uiImages, cardFiles, mapImages],
  //   assets:[{path, blob, kind, messageId}], warnings:[...], document?}
  // Returns {html, files:[{path, blob}] (folder form: the assets the page links), stats}.
  async function build(input) {
    const R = root.ChatExportDilRender, doc = input.document || root.document, single = input.form === 'single';
    if (!R?.mountLive) throw Error(t('err.renderModule'));
    const nonce = `s${Math.random().toString(36).slice(2, 10)}`;
    // Temml is not on the page until an export needs it: the panel loads it (loadMath) when an
    // answer has something that reads as a formula. Without it the formulas are drawn as before.
    if (!root.temml && input.loadMath && input.items.some(item => item.role !== 'user' && /\$|\\\(|\\\[/.test(item.md || ''))) try {await input.loadMath();} catch {}
    const temml = root.temml?.renderToString && root.ChatExportTemmlAssets?.css ? root.temml : null;
    const usable = (input.assets || []).filter(a => a.blob && !['ui-data', 'appblock'].includes(a.kind));
    const byPath = new Map(usable.map(a => [a.path, a]));
    const inline = new Map();
    if (single) await Promise.all(usable.map(async a => inline.set(a.path, await dataUrlOf(a.path, a.blob))));
    const used = new Set();
    const resolve = href => {let path = href;try {path = decodeURI(href);} catch {}const asset = byPath.get(path) || byPath.get(href);if (!asset) return null;used.add(asset.path);return single ? inline.get(asset.path) : asset.path;};
    const messages = [], mapPlaces = [], madeIds = new Set();let onlineMaps = 0, cards = 0, appFrames = 0, maps = 0, diagrams = 0, formulas = 0, widgets = 0;
    const body = [];let turn = null;
    for (const item of input.items) {
      if (!turn || turn.role !== item.role) body.push(turn = {role:item.role, parts:[]});
      if (item.role === 'user') {turn.parts.push(userHtml(item.md, {resolve}));continue;}
      // Per message: its program, the pictures its cards show (small copies, as data URLs in
      // both forms so the frames look the same) and its AppBlocks.
      const k = messages.length, blocks = item.dil ? R.appBlocks(item.dil, item.contentReferences) : [];
      const blockOf = new Map(blocks.map(b => [`ui/appblock-${safeName(item.id)}-${safeName(b.id)}.html`, b]));
      const images = {};
      for (const [url, blob] of item.smallImages instanceof Map ? item.smallImages : []) try {images[url] = await dataUrlOf('x.jpg', blob);} catch {}
      for (const i of item.uiImages || []) if (i.blob && !images[i.url]) try {images[i.url] = await dataUrlOf(i.path, i.blob);} catch {}
      for (const f of item.cardFiles || []) if (f.blob && !images[`sandbox:${f.path}`]) try {images[`sandbox:${f.path}`] = await dataUrlOf(f.path, f.blob);} catch {}
      const cardTrees = (item.segments || []).map((s, i) => ({...s, index:i})).filter(s => s.kind === 'card' && s.tree);
      // AppBlocks inside a card run in the card's frame; the page's static copy shows their preview.
      const inCardIds = new Set();(function walk(n) {if (!n || typeof n !== 'object') return;if (Array.isArray(n)) return n.forEach(walk);if (n.type === '__chatgptClientDefinedWidget') inCardIds.add(n.props?.invocationId);walk(n.children);})(cardTrees.map(s => s.tree));
      const preview = b => {const p = `ui/appblock-${safeName(item.id)}-${safeName(b.id)}.html`.replace(/^ui\//, 'assets/').replace(/\.html$/, '.png');return resolve(p);};
      const inCard = new Set([...blockOf].filter(([, b]) => inCardIds.has(b.invocationId)).map(([p]) => p));
      const ctx = {nonce, resolve, blockPaths:new Set(blockOf.keys()), inCard, temml, frozen:item.frozen, doc};
      const toHtml = markdownRenderer(ctx);
      let md = String(item.md || '').replace(/\u0000CARD:(\d+)\u0000/g, (x, i) => `\n\n<x-slot data-k="${nonce}" data-card="${i}"></x-slot>\n\n`)
        .replace(/\u0000RICH:(\d+):(\d+)\u0000/g, (x, i, j) => `\n\n<x-slot data-k="${nonce}" data-rich="${i}-${j}"></x-slot>\n\n`)
        .replace(/\u0000WB:([\w-]*):([^\u0000]*)\u0000/g, (x, kind, subject) => {let said = '';try {said = decodeURIComponent(subject);} catch {}return `\n\n<x-slot data-k="${nonce}" data-wb="${kind}" data-subject="${escapeHtml(said)}"></x-slot>\n\n`;})
        .replace(/\u0000WBEND\u0000/g, `\n\n<x-slot data-k="${nonce}" data-wbend="1"></x-slot>\n\n`);
      // Pictures the image tool made (fast-text toolImages, made), as on ChatGPT (measured 2026-12-11): one alone at
      // the width its shape gets there; two or more from one message, one large and a column of small ones (genPictures).
      const gens = [], made = new Map((item.images || []).filter(i => i.made).map(i => [i.fileId, i]));
      // Those the setting 生成图片 is about (fast-content shrinkMade): the ones Python drew too.
      if (item.role !== 'user') for (const i of item.images || []) madeIds.add(i.fileId);
      if (made.size) md = md.replace(/(?:^!\[[^\]\n]*\]\([^)\s]+\)[ \t]*(?:\n[ \t]*)*(?:\n|$))+/gm, run => {
        const pictures = [...run.matchAll(/!\[([^\]\n]*)\]\(([^)\s]+)\)/g)].map(([, alt, href]) => {
          let path = href;try {path = decodeURI(href);} catch {}
          const own = made.get(byPath.get(path)?.fileId), url = own && resolve(href);
          return url ? {alt, url, width:own.width, height:own.height} : null;
        });
        if (pictures.some(p => !p)) return run;
        gens.push(pictures);return `\n\n<x-slot data-k="${nonce}" data-gen="${gens.length - 1}"></x-slot>\n\n`;
      });
      // The code a result came from stands first, and is folded under "Analyzed" below.
      if (item.ran?.code) {const fence = '`'.repeat(Math.max(3, ...(String(item.ran.code).match(/`+/g) || []).map(x => x.length + 1)));md = `${fence}${/^[\w+-]+$/.test(item.ran.language || '') ? item.ran.language : ''}\n${item.ran.code}\n${fence}\n\n<x-slot data-k="${nonce}" data-ran="1"></x-slot>\n\n${md}`;}
      // The diagrams taken from the page are used only when there is one for each Mermaid block.
      // Without them the panel draws each block itself (drawDiagrams: the bundled Mermaid, no page
      // of ChatGPT's opened or scrolled for it); a block it cannot draw keeps its code.
      const rendered = toHtml(md);let drawn = Array.isArray(item.diagrams) && item.diagrams.length === (ctx.diagramCount || 0) ? item.diagrams : null;
      if (!drawn && ctx.diagramCount && item.role !== 'user' && input.drawDiagrams) try {const own = await input.drawDiagrams(ctx.diagramSources);if (Array.isArray(own) && own.length === ctx.diagramCount) drawn = own;} catch {}
      let html = polish(sanitize(rendered, doc, nonce), doc, nonce, drawn);
      formulas += ctx.formulas || 0;
      diagrams += (html.match(/<div class="diagram">/g) || []).length;
      // A code block's buttons (wrap long lines, copy) go in after the filter, which drops every button.
      const tip = key => `data-tip="${escapeHtml(t(key))}" aria-label="${escapeHtml(t(key))}"`;
      html = html.replace(new RegExp(`<x-slot data-k="${nonce}" data-copy="1"></x-slot>`, 'g'), `<button type="button" class="cb-wrap" aria-pressed="false" ${tip('html.wrap')}></button><button type="button" class="copy" ${tip('html.copy')}></button>`);
      // A card's picture that could not be downloaded keeps its address, as one in the text does (a shop's
      // picture: in the text it showed, in the card above it there was an empty box, 2026-12-04).
      const remotePicture = src => /^https:\/\//.test(String(src)) ? src : null;
      const keptCharts = new Map(R.chartNodes(item.segments).map((c, i) => [c, item.frozen?.[`c${i}`]]).filter(([, own]) => typeof own === 'string' && own.startsWith('<div class="fz"')));
      const keptWidget = n => {const own = item.frozen?.[`w${n?.props?.id}`];return typeof own === 'string' && own.startsWith('<div class="fz"') ? own : null;};
      const staticOpts = {live:true, galleryRest:input.gallery !== 'shown', image:src => images[src] || remotePicture(src), math:R.mathml,
        widget:id => {const b = blocks.find(x => x.invocationId === id);if (!b) return null;const shot = preview(b);return `<div class="ab-static">${shot ? `<img src="${escapeHtml(shot)}" alt="">` : ''}<span>🧩 ${escapeHtml(t('html.appInCard', b.title))}</span></div>`;}};
      // A slot alone in a paragraph takes the paragraph's place (a figure cannot sit inside <p>).
      html = html.replace(new RegExp(`<p>(<x-slot data-k="${nonce}" [^>]*></x-slot>)</p>`, 'g'), '$1');
      // A writing block (an email, a document) in its frame, as on ChatGPT. An email there is in parts, as its data
      // is (subject, content): the card's title, the subject on its own line, then the letter.
      html = html.replace(new RegExp(`<x-slot data-k="${nonce}" data-wb="([\\w-]*)" data-subject="([^"]*)"></x-slot>([\\s\\S]*?)<x-slot data-k="${nonce}" data-wbend="1"></x-slot>`, 'g'),
        (x, kind, subject, inner) => `<div class="wb${kind ? ` wb-${kind}` : ''}">${subject ? (said => `<div class="wb-head">${said}</div><div class="wb-subject">${said}</div>`)(subject.replace(/</g, '&lt;').replace(/>/g, '&gt;')) : ''}<div class="wb-body">${inner}</div></div>`);
      html = html.replace(new RegExp(`<x-slot data-k="${nonce}" ([^>]*)></x-slot>`, 'g'), (x, attrs) => {
        const card = /data-card="(\d+)"/.exec(attrs), map = /data-map="(\d+)"/.exec(attrs), app = /data-app="([^"]+)"/.exec(attrs);
        if (/data-ran="1"/.test(attrs)) return `<!--ran:${nonce}-->`;
        const gen = /data-gen="(\d+)"/.exec(attrs);
        if (gen) return genPictures(gens[Number(gen[1])] || []);
        // A table or a list with badges, pictures or markers of its own, or a deck of cards: drawn where it stands.
        const rich = /data-rich="(\d+)-(\d+)"/.exec(attrs);
        if (rich) {const node = item.segments?.[Number(rich[1])]?.tree?.children?.[Number(rich[2])];
          // A picture standing alone wider than 200 px is the downloaded one (the cards' small copies are 400 px); a smaller one is the small copy.
          const whole = src => {const own = (item.uiImages || []).find(i => i.url === src && i.blob);return own ? resolve(own.path) : null;};
          const opts = node?.type === 'image' && !(parseFloat(node.props?.width) <= 200 && /px$/.test(String(node.props?.width))) ? {...staticOpts, image:src => whole(src) || staticOpts.image(src)} : staticOpts;
          try {return node ? `<div class="dil-root live rich">${R.toHtml(node, opts)}</div>` : '';} catch {return '';}}
        const frozen = /data-frozen="([\w-]+)"/.exec(attrs);
        if (frozen) {const own = item.frozen?.[frozen[1]];widgets += own ? 1 : 0;return typeof own === 'string' && own.startsWith('<div class="fz"') ? own : '';}
        if (card) {
          const seg = cardTrees.find(s => s.index === Number(card[1]));if (!seg) return '';
          const n = cardTrees.indexOf(seg);
          // One of ChatGPT's own charts, kept as its page drew it (widget-freeze.js): it stands in the text, with
          // its title and its numbers; no working card is made for it. Not kept: the card below, drawn from the numbers.
          if (seg.tree.props?.pageCopy) {const own = R.chartNodes([seg]).map(c => keptCharts.get(c));
            if (own.length && own.every(Boolean)) {widgets += own.length;return `<div class="dil-root live chart-kept">${R.toHtml(seg.tree, {...staticOpts, chart:c => keptCharts.get(c)})}</div>`;}}
          // ChatGPT's own widgets inside the card, each kept as its page drew it: they stand where they stood.
          // The working card would draw them again from the answer, where there is only a name, so a card
          // with nothing to press is shown as it is here; one with something to press stays a working card.
          // The same for ChatGPT's own charts inside a card (a card with a title, a caption and a chart, 2026-12-04).
          {const inner = R.innerWidgets(seg.tree).map(w => w.node), charts = R.chartNodes([seg]);
            if (inner.length + charts.length && inner.every(keptWidget) && charts.every(c => keptCharts.get(c)) && !R.operated(seg.tree)) {widgets += inner.length + charts.length;return `<div class="dil-root live widget-kept">${R.toHtml(seg.tree, {...staticOpts, native:keptWidget, chart:c => keptCharts.get(c)})}</div>`;}}
          cards++;
          return `<div class="card-host" data-msg="${k}" data-card="${n}"><div class="card-static"><div class="dil-root live">${R.toHtml(seg.tree, staticOpts)}</div></div></div>`;
        }
        if (map) {
          const ref = (item.contentReferences || [])[Number(map[1])], places = (Array.isArray(ref?.data?.points) ? ref.data.points : []).filter(p => p && typeof p === 'object').map(R.placeOf);
          const shot = item.mapImages?.[map[1]] ? resolve(item.mapImages[map[1]]) : null;mapPlaces.push(places.map(({name, lat, lng, rating, href}) => ({name, lat, lng, rating, href})));maps++;
          const live = input.maps && places.some(p => typeof p.lat === 'number' && typeof p.lng === 'number');if (live) onlineMaps++;
          return `<figure class="map" data-map="${mapPlaces.length - 1}">${shot ? `<img class="map-shot" src="${escapeHtml(shot)}" alt="${escapeHtml(t('dil.mapPlaces', places.length))}">` : `<div class="map-missing">${escapeHtml(t(live ? 'html.mapMissingLive' : 'html.mapMissing'))}</div>`}<figcaption>📍 ${escapeHtml(t('html.places', places.length))}${live ? `<button type="button" class="map-load">${escapeHtml(t('html.mapOnline'))}</button>` : ''}<details class="info"><summary title="${escapeHtml(t('html.mapInfo'))}">ⓘ</summary><div>${escapeHtml(shot ? t(live ? 'html.mapInfoLive' : 'html.mapInfoOffline') : live ? t('html.set.mapOnTip', t('html.mapOnline')) : t('html.set.mapOffTip'))}</div></details><span class="map-note" role="status"></span></figcaption></figure>`;
        }
        if (app) {
          const b = blockOf.get(app[1].replace(/&amp;/g, '&'));if (!b) return '';
          const shot = preview(b);appFrames++;
          return `<figure class="appblock"><figcaption><span>🧩 ${escapeHtml(t('md.appNamedPlain', b.title))}</span><button type="button" class="ab-open">${escapeHtml(t('html.openWindow'))}</button></figcaption>${R.appBlockFrame(b)}${shot ? `<img class="ab-poster" src="${escapeHtml(shot)}" alt="${escapeHtml(t('md.appPreview', b.title))}">` : ''}</figure>`;
        }
        return '';
      });
      // The places of a map, with what is known of each, are not on ChatGPT's page (there the map itself is
      // asked): they stand folded under the map.
      html = html.replace(/(<figure class="map"[^>]*>(?:(?!<\/figure>)[\s\S])*<\/figure>)\s*(<ul>(?:(?!<\/?ul>)[\s\S])*<\/ul>)/g, (x, map, list) => `${map}<details class="map-list"><summary>${escapeHtml(t('html.places', (list.match(/<li>/g) || []).length))}</summary>${list}</details>`);
      const cut = item.ran?.code ? html.indexOf(`<!--ran:${nonce}-->`) : -1;
      let part = (cut < 0 ? '' : `<details class="worked ran"><summary>${escapeHtml(t('html.analyzed'))}</summary><div class="md">${html.slice(0, cut)}</div></details>`)
      // data-not-kept: why a chart or widget of this answer was not kept as the page drew it (fast-content takeCharts, widgetEls), for whoever looks into it.
        + `<div class="md" data-message-id="${escapeHtml(item.id)}"${item.notKept ? ` data-not-kept="${escapeHtml(Object.entries(item.notKept).map(([i, why]) => `${i}:${why}`).join(' ; '))}"` : ''}>${cut < 0 ? html : html.slice(cut + nonce.length + 11)}</div>`;
      // A picture the still cards already show is not stored a second time for the working cards: the
      // still one is marked with its address (data-u) and the page hands it to them from there.
      if (cardTrees.length) for (const [url, own] of Object.entries(images)) {
        let i = -1;
        do i = part.indexOf(`src="${own}"`, i + 1); while (i >= 0 && part.slice(part.lastIndexOf('<img', i), i).includes('data-u='));
        if (i < 0) continue;
        part = `${part.slice(0, i)}data-u="${escapeHtml(url)}" ${part.slice(i)}`;delete images[url];
      }
      // What was said before the work began is folded under "Worked for 9s", as on ChatGPT; several
      // in a row share one fold.
      if (Number.isFinite(item.worked)) {
        const s = Math.max(0, Math.round(item.worked)), time = s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
        if (turn.fold === turn.parts.length - 1 && turn.parts.length) turn.parts[turn.fold] = turn.parts[turn.fold].replace(/<\/details>$/, part + '</details>');
        else turn.fold = turn.parts.push(`<details class="worked"><summary>${escapeHtml(t('html.worked', time))}</summary>${part}</details>`) - 1;
      }
      else turn.parts.push(part);
      messages.push(cardTrees.length ? {dil:item.dil && {code:item.dil.code, constants:item.dil.constants, appData:item.dil.appData, requiredComponents:item.dil.requiredComponents, clientDefinedWidgets:item.dil.clientDefinedWidgets, savedState:item.dil.savedState, contentReferences:item.contentReferences}, images, blocks:Object.fromEntries(blocks.filter(b => inCardIds.has(b.invocationId)).map(b => [b.invocationId, {id:b.id, title:b.title, language:b.language, content:b.content}]))} : {});
    }
    // Messages without cards still take a slot so data-msg indexes stay simple.
    const title = String(input.title || 'ChatGPT').replace(/\s+/g, ' ').trim() || 'ChatGPT';
    const sections = body.map(turn => `<section class="turn ${turn.role === 'user' ? 'user' : 'assistant'}"><h2 class="sr-only">${escapeHtml(turn.role === 'user' ? input.roles?.user || t('md.roleUser') : input.roles?.assistant || 'ChatGPT')}</h2>${turn.parts.join('\n')}</section>`).join('\n');
    const inPage = usable.filter(a => used.has(a.path)), web = inPage.filter(a => a.kind === 'ui-image'), own = inPage.filter(a => madeIds.has(a.fileId)), left = input.items.some(i => i.leftOut);
    const head = settingsHead({web:web.length || left ? {left, small:web.some(a => a.shrunk)} : null, made:own.length ? {small:own.some(a => a.shrunk), packed:own.some(a => a.packed)} : null,
      prose:input.items.some(i => (i.keptHtml || []).some(tag => worksHere(tag, doc))), map:onlineMaps ? 'on' : maps && !input.maps ? 'off' : null});
    const warnings = input.warnings || [];
    const notes = warnings.length ? `<footer class="notes"><h2>${escapeHtml(t('md.notes'))}</h2><ul>${warnings.map(w => `<li>${escapeHtml(w)}</li>`).join('')}</ul></footer>` : '';
    const when = input.exportedAt || new Date().toISOString();
    // The page's own words, in the language of the export (the page has no extension to ask).
    const text = Object.fromEntries(['copy', 'copied', 'mapConnecting', 'mapRetry', 'mapOnline', 'mapFailed', 'mapTimeout', 'mapBack', 'mapTilesFailed', 'mapTileFailed', 'mapCtrl'].map(k => [k, t(`html.${k}`)]));text.card = t('md.card');
    const data = {boot:CARD_BOOT, messages, rest:input.gallery !== 'shown', maps:!!input.maps, mapPlaces, text, dilText:R.pageText()};
    // Temml's stylesheet (6 KB: the computer's math fonts, and how a few things are drawn) goes
    // into a page that has formulas; its one small font (9 KB, script letters and primes) only
    // when a formula uses it.
    let mathCss = '';
    if (formulas) {const A = root.ChatExportTemmlAssets;mathCss = (A.font && /class="[^"]*\b(?:mathscr|tml-prime)\b/.test(sections) ? `@font-face{font-family:Temml;src:url(data:font/woff2;base64,${A.font}) format("woff2")}` : '') + A.css + '\n';}
    // The runtime is there exactly when the page has a card to run (the same test the page's
    // script makes: an element with the class card-host), gzipped unless the settings say not to.
    const hasCards = /<div class="card-host[ "]/.test(sections), packed = hasCards && input.pack !== false ? await gzipBase64(R.source()) : null;
    // The cards' data is packed only when the runtime is: one switch, and a file is all readable or says at its top what is not.
    const packedData = packed ? await gzipBase64(JSON.stringify(data)) : null;
    const PACK_NOTE = packed ? `<!-- Two blocks at the end of this file are stored gzip-compressed and base64-encoded to keep the
     file small; the page unpacks them when it opens. "dil-runtime" is the exporter's own program
     that draws the interactive cards (the same in every export, not part of the conversation).${packedData ? `
     "export-data" is each card's own code and data.` : ''} Everything you read on the page is
     plain HTML above them. For a file with nothing compressed (to hand it to another program or
     an AI), export again with the "compress" switch turned off in the extension's
     Settings > Advanced (the panel shows that label in your language). -->\n` : '';
    const runtimeScript = !hasCards ? '' : packed ? `<script type="application/gzip" id="dil-runtime">${packed}</script>\n` : `<script type="application/json" id="dil-runtime">${jsonScript(R.source())}</script>\n`;
    // How long the export took, by phase, and whether the tab stayed in front: what the ZIP's
    // manifest.json records, kept here because a single file has no manifest. Never shown; the
    // verifier (verify/) reads it. input.timing is asked now, when the page is done.
    let timing = null;try {timing = typeof input.timing === 'function' ? input.timing() : input.timing || null;} catch {}
    const html = `<!doctype html>
${PACK_NOTE}<html lang="${I18n.tag}">
<head>
<meta charset="utf-8">${input.run ? `<meta name="export-run" content="${escapeHtml(input.run)}">` : ''}
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="generator" content="Chat &amp; Intelligent UI Exporter for ChatGPT ${escapeHtml(input.version || '')}">${timing ? `\n<script type="application/json" id="export-timing">${jsonScript(timing)}</script>` : ''}
<title>${escapeHtml(title)}</title>
<style>${mathCss}${R.CARD_CSS}\n${R.LIVE_CSS}\n${pageCss()}</style>
</head>
<body${input.codeScroll === false ? ' class="code-full"' : ''}>
<div class="page">
<header class="top"><h1>${escapeHtml(title)}</h1><p class="meta">${escapeHtml(t('md.source', '\u0001')).replace('\u0001', `<a href="${escapeHtml(/^https?:/i.test(input.url || '') ? input.url : '#')}" target="_blank" rel="noopener noreferrer">${escapeHtml(input.url || '')}</a>`)}<br>${escapeHtml(t('html.exportedAt', when.replace('T', ' ').replace(/\.\d+Z$/, ' UTC')))} · Chat &amp; Intelligent UI Exporter for ChatGPT ${escapeHtml(input.version || '')}${head.button}</p>${head.box}</header>
<main>
${sections}
</main>
${notes}
</div>
${packedData ? `<script type="application/gzip" id="export-data">${packedData}</script>` : `<script type="application/json" id="export-data">${jsonScript(data)}</script>`}
${runtimeScript}<script>(${pageController})(${gunzip});</script>
</body>
</html>
`;
    const files = single ? [] : usable.filter(a => used.has(a.path)).map(a => ({path:a.path, blob:a.blob}));
    return {html, files, stats:{cards, appBlocks:appFrames, maps, diagrams, formulas, widgets, assets:used.size, bytes:html.length, runtime:!hasCards ? 'none' : packed ? 'gzip' : 'plain'}};
  }

  const api = {build, gunzip, gzipBase64, sanitize, polish, cleanDiagram, highlight, userHtml, markdownRenderer, get PAGE_CSS() {return pageCss();}, CARD_BOOT, pageController};
  root.ChatExportHtml = api;
  if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
