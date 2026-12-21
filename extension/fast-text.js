(function(root) {
  'use strict';
  const I18n = root.ChatExportI18n || (typeof module !== 'undefined' ? require('./i18n.js') : null), t = I18n.t;
  const error = message => { throw Error(message); };
  // Uploaded and generated images point at the files service, e.g.
  // file-service://file-abc or sediment://file_abc.
  const fileIdOf = pointer => typeof pointer === 'string' ? pointer.match(/^(?:file-service|sediment):\/\/([\w-]+)$/)?.[1] || null : null;
  const fence = text => '`'.repeat(Math.max(3, ...Array.from(text.matchAll(/`+/g), m => m[0].length + 1)));
  function textOf(message, warnings) {
    const content = message.content || {};
    const fallback = message.metadata?.model_dil_v2?.fallbackMarkdown;
    if (content.content_type !== 'code' && typeof fallback === 'string' && fallback.trim()) {
      // Restore original code whitespace only when every nonblank code line is
      // identical. A different program in fallback is never guessed/replaced.
      const raw=(content.parts || []).filter(p=>typeof p==='string').join('\n');
      const blocks=[...raw.matchAll(/(^[ \t]*(`{3,}|~{3,})[^\n]*\n[\s\S]*?^[ \t]*\2[ \t]*(?=\n|$))/gm)].map(m=>m[0]);
      const sameLines=value=>value.split('\n').filter(line=>line.trim()).join('\n');
      return fallback.replace(/(^[ \t]*(`{3,}|~{3,})[^\n]*\n[\s\S]*?^[ \t]*\2[ \t]*(?=\n|$))/gm,block=>blocks.find(original=>sameLines(original)===sameLines(block)) || block);
    }
    if (['user_editable_context','model_editable_context'].includes(content.content_type)) return '';
    const parts = content.parts || (typeof content.text === 'string' ? [content.text] : []);
    const text = parts.map(part => {
      if (typeof part === 'string') return part;
      if (typeof part?.text === 'string') return part.text;
      const fileId = fileIdOf(part?.asset_pointer);
      if (fileId) return `![${t('md.image')}](asset:${fileId})`;
      warnings.push(`${message.id}: ${t('warn.nonText', part?.content_type || 'unknown')}`);
      return '';
    }).filter(Boolean).join('\n');
    if (!text && content.content_type && !['text','multimodal_text','code'].includes(content.content_type)) warnings.push(`${message.id}: ${t('warn.noText', content.content_type)}`);
    if (content.content_type === 'code' && text) return `${fence(text)}${/^[\w+-]+$/.test(content.language || '') ? content.language : ''}\n${text}\n${fence(text)}`;
    return text;
  }
  const cell = value => String(value ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\|/g,'&#124;').replace(/\r?\n/g,'<br>');
  // A raw HTML tag in ordinary prose ("<svg …>", "</details>", "<!-- … -->") shows as text on
  // the ChatGPT page; with escapeHtml its "<" becomes "&lt;" so a viewer shows it as text too.
  // Autolinks (<https://…>, <a@b.c>) are not tags and stay links.
  const rawHtml = /<(?=\/?[A-Za-z][\w-]*(?::[\w-]+)?(?:[\s/>]|$)|!)/g;
  const markedLib = () => root.marked || (typeof require === 'function' ? require('./marked.umd.js') : null);
  const dilRender = () => root.ChatExportDilRender || (typeof module !== 'undefined' ? require('./dil-render.js') : null);
  // In "$5, `$x=…`" the second dollar belongs to code. Ask marked about that
  // position, since a real formula can itself contain a pair of backticks.
  function endsInCode(raw, src, at = 0) {
    if (!raw.startsWith('$') || raw.startsWith('$$') || !raw.includes('`')) return false;
    // Keep the opening backtick even if it precedes the first dollar. The
    // code span may itself be inside a link or emphasis.
    const start = src.lastIndexOf('\n', at) + 1, line = src.slice(start).split('\n', 1)[0];
    function inCode(tokens, offset) {
      for (const token of tokens) {
        if (offset >= token.raw.length) {offset -= token.raw.length;continue;}
        if (token.type === 'codespan') return true;
        const inner = token.tokens ? token.raw.indexOf(token.text) : -1;
        return inner >= 0 && offset >= inner && inCode(token.tokens, offset - inner);
      }
      return false;
    }
    return inCode(markedLib()?.Lexer.lexInline(line) || [], at - start + raw.length - 1);
  }
  // Use the same marked rules to find apps and to render prose. When checking
  // positions alone, also exclude \[...\] in a sentence, even if left as text.
  function mathExtensions(render, checkApps = !render) {
    // When locating apps, protect a display formula up to its closing delimiter
    // even with Markdown indentation or prose after it. Keep rendering unchanged.
    const start = render ? /^(?:\$\$|\\\[)/m : /^ {0,3}(?:\$\$|\\\[)/m;
    const block = render ? /^(?:\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\])[ \t]*(?:\n+|$)/
                         : /^ {0,3}(?:\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\])/;
    return [
      {name:'blockMath', level:'block', start:src => start.exec(src)?.index,
        tokenizer(src) {const m = block.exec(src);if (m) return {type:'blockMath', raw:m[0], text:m[1] ?? m[2]};},
        renderer:render && (t => render(t.text, true))},
      // Inline $…$ follows pandoc: no space inside either dollar, and none followed by a digit ("$5 and $10" stays text).
      {name:'inlineMath', level:'inline', start:src => (render ? /\$|\\\(/ : /\$|\\[(\[]/).exec(src)?.index,
        tokenizer(src) {
          let m = /^\$\$((?:\\.|[^\\$])+?)\$\$/.exec(src);if (m) return {type:'inlineMath', raw:m[0], text:m[1], display:true};
          m = /^\\\(((?:\\.|[^\\])+?)\\\)/.exec(src);if (m) return {type:'inlineMath', raw:m[0], text:m[1]};
          if (!render) {m = /^\\\[((?:\\.|[^\\])+?)\\\]/.exec(src);if (m) return {type:'inlineMath', raw:m[0], text:m[1]};}
          m = /^\$(?!\s)((?:\\.|[^\\$\n])+?)(?<!\s)\$(?!\d)/.exec(src);
          if (m && checkApps && endsInCode(m[0], src)) return;
          if (m) return {type:'inlineMath', raw:m[0], text:m[1]};
        },
        renderer:render && (t => render(t.text, !!t.display))}
    ];
  }
  function normalizeText(text, options = {}) {
    const uiReasons = new Set(), proseTags = new Set(); let needsTableUI = false;
    // Never rewrite literals, code examples, or equations while repairing prose.
    const protectedPattern = /(^[ \t]*(`{3,}|~{3,})[^\n]*\n[\s\S]*?^[ \t]*\2[ \t]*(?=\n|$))|(\\\[[\s\S]*?\\\])|(\$\$[\s\S]*?\$\$)|(\\\([\s\S]*?\\\))|(\$(?!\$)[^\n$]+\$)/gm;
    const prose = (part,more) => {
      const literals=[];
      part=part.replace(/(`+)([^`\n]*)\1/g,match=>`\u0000INLINE${literals.push(match)-1}\u0000`);
      if(options.escapeHtml)part=part.replace(rawHtml,(x,at)=>{const tag=/^<([A-Za-z][\w:-]*)/.exec(part.slice(at,at+60));if(tag)proseTags.add(tag[1]);return '&lt;';});
      part = part.replace(/\uE200genui\uE202([\s\S]*?)\uE201/g, (_, json) => {
        uiReasons.add('structured-ui');
        try {
          const payload=JSON.parse(json), chart=payload.charts_widget_v2?.content;
          if (chart && Array.isArray(chart.data) && Array.isArray(chart.series)) {
            const columns=[{dataKey:chart.xKey,label:chart.xKey},...chart.series];
            return `\n\n${chart.meta?.title || t('md.chart')}\n\n${chart.meta?.description || ''}\n\n| ${columns.map(c=>cell(c.label||c.dataKey)).join(' | ')} |\n| ${columns.map(()=>'---').join(' | ')} |\n${chart.data.map(row=>`| ${columns.map(c=>cell(row[c.dataKey]) + cell(c.valueSuffix||'')).join(' | ')} |`).join('\n')}\n\n> ${t('md.chartData')}\n`;
          }
          const lines=[];
          const walk=(value,path)=>{
            if (typeof value==='string' || typeof value==='number' || typeof value==='boolean') lines.push(t('md.field', cell(path), cell(value)));
            else if(value && typeof value==='object') for(const [key,item] of Object.entries(value)) walk(item,path ? `${path}.${key}` : key);
          };
          walk(payload,'');
          return `\n\n${lines.join('\n\n')}\n\n> ${t('md.structuredText')}\n`;
        } catch {
          return `\n\n> ${t('md.unparsed')}\n`;
        }
      });
      part = part.replace(/Current (?:selection|value) unavailable\./g, () => {
        uiReasons.add('live-state');return t('md.liveState');
      });
      part=part.replace(/\uE200([^\uE201]*?)\uE201/g, (_, marker) => {
        uiReasons.add('internal-marker');
        return t('md.internalMarker', cell(marker.split('\uE202')[0]));
      });
      part=part.replace(/\u0000INLINE(\d+)\u0000/g,(_,index)=>literals[Number(index)]);
      // Only repair actual table rows, leaving inline code elsewhere untouched.
      // A row can go on after a formula, which is kept apart (protectedPattern): the part before it ends in
      // the middle of the row (more), and the note waits for the table's real end. It stood inside the
      // row, and the rest of the table was lost (2026-12-06).
      const lines=part.split('\n'),row=i=>i<lines.length&&(/^\s*\|/.test(lines[i])||(i===0&&midRow));let repaired=owed;owed=false;
      for(let i=0;i<lines.length;i++) {
        if(!row(i)){if(repaired){lines[i]=`\n> ${t('md.tableRepaired')}\n${lines[i]}`;repaired=false;}continue;}
        lines[i]=lines[i].replace(/(`+)([^`\n]*\|[^`\n]*)\1/g,(_,ticks,literal)=>{
          repaired=true;needsTableUI=true;uiReasons.add('table-literal');
          // In a table "\|" is how Markdown writes a pipe: the cell shows the pipe alone. Any other backslash
          // goes as &#92; ("\&#124;" was read as an escaped "&", and viewers showed "&#124;").
          return `<code>${cell(literal.replace(/\\\|/g,'|')).replace(/\\/g,'&#92;')}</code>`;
        });
        if(repaired && i===lines.length-1 && more) {owed=true;repaired=false;}
        else if(repaired && !row(i+1)) {
          lines[i]+=`\n\n> ${t('md.tableRepaired')}`;repaired=false;
        }
      }
      midRow=!!more&&row(lines.length-1);
      part=lines.join('\n');
      return part;
    };
    let md='',last=0,owed=false,midRow=false;
    for(const match of text.matchAll(protectedPattern)) {
      if (options.checkApps && endsInCode(match[0], text, match.index)) continue;
      md+=prose(text.slice(last,match.index),true)+match[0];last=match.index+match[0].length;
    }
    md+=prose(text.slice(last));
    return {md,needsUI:uiReasons.size>0,needsTableUI,uiReasons:[...uiReasons],...(proseTags.size?{proseTags:[...proseTags]}:{})};
  }
  // What the reader changed on ChatGPT, which its page shows (2026-12-11): a code block they edited
  // (metadata.code_blocks, numbered as the reply's blocks are: in a card, by its content reference;
  // in a plain reply, by its place among the fenced blocks), and where they left a card
  // (view_state.root: each state by its key, dil-render evaluate).
  const editedBlocks = message => Object.entries(message.metadata?.code_blocks || {}).filter(([n, b]) => /^\d+$/.test(n) && b?.edited === true && typeof b.content === 'string');
  // A fence can stand in a list item ("- ```js") or a quote ("> ```"), where its end has the same marks before it. A
  // block is only replaced once its end is found, when the language ChatGPT keeps with the edit is not another one than
  // the fence's, and when marked finds the same blocks in the answer: otherwise it stays as written (1.3.93, 1.3.95;
  // text after such a block was lost).
  const LANGUAGES = {js:'javascript', mjs:'javascript', node:'javascript', ts:'typescript', py:'python', python3:'python', sh:'bash', shell:'bash', zsh:'bash', console:'bash', ps1:'powershell', pwsh:'powershell', md:'markdown', yml:'yaml', rb:'ruby', rs:'rust', kt:'kotlin', golang:'go', cs:'csharp', 'c#':'csharp', 'c++':'cpp', cc:'cpp', htm:'html', txt:'', text:'', plain:'', plaintext:''};
  const languageOf = name => {const n = String(name || '').trim().split(/\s/)[0].toLowerCase();return Object.hasOwn(LANGUAGES, n) ? LANGUAGES[n] : n;};
  const FENCE = /^((?:[ \t]*(?:>|(?:[-*+]|\d{1,9}[.)])(?=[ \t])))*[ \t]*)(`{3,}(?=[^`]*$)|~{3,})(.*)$/;
  // The fenced blocks of a text, in order: {from, to} are the lines of its two fences (to is -1 when it never ends),
  // prefix what stands before its lines, info what follows the opening fence.
  function fencesOf(lines) {
    const found = [];
    for (let i = 0; i < lines.length; i++) {
      const open = FENCE.exec(lines[i]);if (!open) continue;
      const [, lead, mark, info] = open, quotes = lead.split('>').length - 1, own = lead.slice(lead.lastIndexOf('>') + 1), listed = /[^ \t]/.test(own);
      const prefix = lead.replace(/[^ \t>]/g, ' '), block = {from:i, to:-1, mark, info, lead, prefix}, marks = new RegExp(`^(?:[ \\t]*>){${quotes}}`);
      let j = i + 1;
      for (; j < lines.length; j++) {
        // What the line says after the quote's marks, and how far in. The quote or the list item ends, and the block with it.
        const quote = marks.exec(lines[j]);if (!quote) break;
        const rest = lines[j].slice(quote[0].length), [space] = /^[ \t]*/.exec(rest), said = rest.slice(space.length);
        if (listed && said && space.length < own.length) break;
        // An end stands at most three spaces further in than its block: one further in is a line of the code.
        const end = space.length <= own.length + 3 && /^(`{3,}|~{3,})[ \t]*$/.exec(said);
        if (end && end[1][0] === mark[0] && end[1].length >= mark.length) {block.to = j;break;}
      }
      found.push(block);i = block.to < 0 ? j - 1 : j;
    }
    return found;
  }
  // The same blocks as marked reads them: as many, each with the same lines (without what stands before them).
  function sameBlocks(text, lines, blocks) {
    const lib = root.marked || (typeof require === 'function' ? require('./marked.umd.js') : null);if (!lib) return false;
    const found = [], bare = l => l.replace(/^[ \t>]+/, '').trimEnd();
    try {lib.walkTokens(lib.lexer(text), k => {if (k.type === 'code' && k.codeBlockStyle !== 'indented') found.push(k.text);});} catch {return false;}
    return found.length === blocks.length && blocks.every((b, n) => b.to < 0 || lines.slice(b.from + 1, b.to).map(bare).join('\n').trim() === found[n].split('\n').map(bare).join('\n').trim());
  }
  function editedFences(text, message, edits = new Map(editedBlocks(message).map(([n, b]) => [Number(n), b]))) {
    if (!edits.size || typeof text !== 'string') return text;
    const lines = text.split('\n'), blocks = fencesOf(lines);
    if (!sameBlocks(text, lines, blocks)) return text;
    for (let n = blocks.length - 1; n >= 0; n--) {
      const {from, to, mark, info, lead, prefix} = blocks[n], edit = edits.get(n);
      if (!edit || to < 0) continue;
      const was = languageOf(info), is = languageOf(edit.language);
      if (was && is && was !== is) continue;
      // A fence longer than any run of its mark in the new code, so that code cannot close it.
      const body = edit.content.replace(/\n$/, ''), ch = mark[0], runs = body.match(ch === '`' ? /`+/g : /~+/g) || [];
      const fence = ch.repeat(Math.max(mark.length, ...runs.map(r => r.length + 1)));
      lines.splice(from, to - from + 1, lead + fence + info, ...body.split('\n').map(l => l || prefix.includes('>') ? prefix + l : l), prefix + fence);
    }
    return lines.join('\n');
  }
  function editedReferences(refs, message) {
    const edits = editedBlocks(message);
    if (!edits.length || !Array.isArray(refs)) return refs;
    const out = refs.slice();
    for (const [n, b] of edits) {
      const data = out[n]?.data;
      if (typeof data?.content !== 'string' || !['code_block', 'writing_block'].includes(data.widget_type)) continue;
      if (typeof b.language === 'string' && typeof data.language === 'string' && b.language !== data.language) continue;
      // matched_text is the block as it was written: what the reader took out would stay in the HTML's data (1.3.100).
      out[n] = {...out[n], matched_text:'', data:{...data, content:b.content}};
    }
    return out;
  }
  // ChatGPT's fallback text stands in for a card that cannot be drawn. It numbers no blocks: an edited one is found
  // by its old text, and only when that stands there as often as the reply has such blocks (the second of two alike
  // is the second there). Otherwise the text stays as written.
  function editedFallback(text, message) {
    const refs = message.metadata?.content_references, now = editedReferences(refs, message);
    if (now === refs) return text;
    const bare = s => s.split('\n').map(l => l.replace(/^[ \t>]+/, '').trimEnd()).join('\n').trim();
    const placeOf = (n, places) => {
      const {widget_type, content} = refs[n].data, alike = refs.flatMap((r, i) => r?.data?.widget_type === widget_type && typeof r.data.content === 'string' && bare(r.data.content) === bare(content) ? [i] : []);
      return bare(content) && alike.length === places.length ? places[alike.indexOf(n)] : undefined;
    };
    const changed = refs.map((r, n) => n).filter(n => now[n] !== refs[n]), lines = text.split('\n'), edits = new Map();
    const codes = fencesOf(lines).map(b => b.to < 0 ? null : bare(lines.slice(b.from + 1, b.to).join('\n')));
    for (const n of changed) if (refs[n].data.widget_type === 'code_block') {
      const at = placeOf(n, codes.flatMap((c, i) => c === bare(refs[n].data.content) ? [i] : []));
      if (at !== undefined) edits.set(at, {content:now[n].data.content});
    }
    text = editedFences(text, message, edits);
    // A writing block stands there as ":::writing{…}", its text and ":::". All places are found first, and filled
    // from the last one, so that they stay right.
    const writes = [];
    for (const n of changed) if (refs[n].data.widget_type === 'writing_block' && refs[n].data.content) {
      const old = refs[n].data.content, places = [];
      for (let i = -1; (i = text.indexOf(`\n${old}\n:::`, i + 1)) >= 0;) places.push(i + 1);
      const at = placeOf(n, places);
      if (at !== undefined) writes.push([at, old.length, now[n].data.content]);
    }
    for (const [at, length, content] of writes.sort((a, b) => b[0] - a[0])) text = text.slice(0, at) + content + text.slice(at + length);
    return text;
  }
  const savedState = message => {const kept = message.metadata?.view_state?.root;return kept && typeof kept === 'object' && !Array.isArray(kept) && Object.keys(kept).length ? kept : null;};
  // Mark the actual occurrences before fence edits or other references change their offsets. Numbering the
  // markers in a copy lets marked distinguish prose from code and links with the very same text.
  function markInlineApps(text, refs, apps) {
    const R = dilRender();
    if (!R?.inlineAppBlock) return {text, refs};
    const marker = /\uE200visualize\uE202[^\uE200\uE201\r\n]+\uE201/g, byText = new Map();
    const other = refs.map((r, i) => {
      const app = r?.category === 'app_block' && R.inlineAppBlock(r, i);
      if (!app) return r;
      const key = r.matched_text, at = r.start_idx;
      if (!byText.has(key)) byText.set(key, []);
      byText.get(key).push({app, at:Number.isInteger(at) && at >= 0 && text.startsWith(key, at) ? at : null});
      return null; // Keep indices for maps and learning blocks. Leave examples in code alone.
    });
    if (!byText.size) return {text, refs};
    const lib = markedLib();
    const numbered = text.replace(marker, (_, at) => '\uE200visualize\uE202' + at + '\uE201');
    // A marker must be prose both in Markdown and with formulas enabled. Stripping
    // math first can eat the opening backtick in a price followed by a code sample.
    const positions = blocks => {
      const found = new Set();
      for (const block of blocks) if (block.type === 'paragraph') {
        for (const token of block.tokens) if (token.type === 'text' && !token.escaped) {
          for (const [, at] of token.raw.matchAll(/\uE200visualize\uE202(\d+)\uE201/g)) found.add(Number(at));
        }
      }
      return found;
    };
    let prose;
    try {
      prose = positions(lib.lexer(numbered));
      if (prose.size && /\$|\\[(\[]/.test(numbered)) {
        const reader = new lib.Marked({extensions:mathExtensions()});
        const outsideMath = positions(reader.lexer(numbered));
        for (const at of prose) if (!outsideMath.has(at)) prose.delete(at);
      }
    } catch {return {text, refs};}
    text = text.replace(marker, (match, at) => {
      const choices = byText.get(match);if (!choices || !prose.has(at)) return match;
      let i = choices.findIndex(c => c.at === at);
      if (i < 0) i = choices.findIndex(c => c.at === null);
      if (i < 0) return match;
      apps.push(choices.splice(i, 1)[0].app);
      return '\u0001\u0003\u0001';
    });
    return {text, refs:other};
  }
  // Plain-text replies mark citations, entities and images inline with private-use
  // markers (matched_text); content_references says what each one stands for.
  function applyReferences(text, refs, animated = false) {
    if (!Array.isArray(refs) || !refs.length || typeof text !== 'string') return text;
    const url = u => String(u).replace(/[()\s<>]/g, c => `%${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`);
    const link = (label, u) => `[${String(label).replace(/([[\]])/g, '\\$1')}](${url(u)})`;
    const render = r => {
      // Pictures ChatGPT put in the answer as one group: the reference has each picture and how they stand (layout);
      // its alt has them one under the other, all called "Image". Read by what it holds, not by the name of its type
      // (image_group), so a renamed one is drawn too. The data has no sizes for a layout, so the width is the one the
      // page gives: one alone 480, in a row 250; "bento" (one large, two small) is the cards' gallery, 200. A layout
      // not known here is a row. When only some have an address, the alt, so that none is lost.
      const pictures = Array.isArray(r.images) ? r.images.map(i => i?.image_result).filter(i => typeof i?.content_url === 'string') : [];
      if (pictures.length && (pictures.length === r.images.length || !r.alt)) {
        const width = pictures.length === 1 ? 480 : r.layout === 'bento' && pictures.length > 2 ? 200 : 250;
        return pictures.map(i => `![${String(i.title || t('dil.image')).replace(/[[\]|`\\\r\n]/g, ' ').trim()}|${width}](${url(i.content_url)})`).join(' ');
      }
      const items = Array.isArray(r.items) ? r.items.filter(i => typeof i?.url === 'string') : [];
      if (items.length) return t('md.cite', items.map(i => link(i.attribution || i.title || i.url, i.url)).join(t('list.sep')));
      if (typeof r.alt === 'string' && r.alt.trim()) return r.alt;
      if (typeof r.name === 'string' && r.name.trim()) return r.name;
      // A chart and the like: its alt is empty, what it shows is in data (a chart was missing from a real export, 1.3.102).
      if (r.type === 'client_defined_widget' && R?.widgetMarkdown) return R.widgetMarkdown(refs, refs.indexOf(r));
      return '';
    };
    // A ready-made ChatGPT animation: its description is the matched text; it becomes the same
    // picture marker, description and link as in a card (dil-render), not an empty string.
    const R = dilRender();
    const viz = r => R?.isLearningViz?.(r) ? R.learningVizMarkdown(r, refs.indexOf(r)) : null;
    // Longest markers first, so a marker that contains another is replaced whole.
    // An animation is put between two \u0001 marks, so that only the line breaks around it are tidied:
    // one blank line before and after, none at the ends of the reply. Blank lines elsewhere (in a
    // code block, say) stay as they are.
    // Each marker first becomes a \u0002n\u0002 token, so what is put in (an animation's description is
    // its matched text) is never matched again; the tokens are filled in at the end. An animation
    // takes the first place of its text still left: two animations with the same text take one each,
    // in order.
    const put = [];
    for (const r of refs.filter(r => typeof r?.matched_text === 'string' && r.matched_text.trim()).sort((a, b) => b.matched_text.length - a.matched_text.length)) {
      const at = text.indexOf(r.matched_text);if (at < 0) continue;
      const md = viz(r), token = `\u0002${put.push(md === null ? render(r) : `\u0001${md}\u0001`) - 1}\u0002`;
      if (md === null) text = text.split(r.matched_text).join(token);
      else {animated = true;text = text.slice(0, at) + token + text.slice(at + r.matched_text.length);}
    }
    text = text.replace(/\u0002(\d+)\u0002/g, (_, n) => put[n]);
    return animated ? text.replace(/\n*(?:\u0001\n*)+/g, '\n\n').replace(/^\n+|\n+$/g, '') : text;
  }
  function toolImages(message) {
    const title = message.metadata?.image_gen_title, plots = message.metadata?.ada_visualizations;
    // A picture the image tool made says so (metadata.generation; dalle before it): the HTML export draws those
    // as ChatGPT does, by their shape, and two or more from one message as one large and a column of small ones.
    const parts = (message.content?.parts || []).filter(p => fileIdOf(p?.asset_pointer)).map(p => ({fileId:fileIdOf(p.asset_pointer), width:p.width, height:p.height, alt:title ? t('md.generatedNamed', title) : t('md.generated'), ...(p.metadata?.generation || p.metadata?.dalle ? {made:true} : {})}));
    const outputs = (message.metadata?.aggregate_result?.messages || []).filter(m => m?.message_type === 'image' && fileIdOf(m.image_url)).map((m, i) => ({fileId:fileIdOf(m.image_url), width:m.width, height:m.height, alt:plots?.[i]?.title ? t('md.plotNamed', plots[i].title) : t('md.plot')}));
    return [...parts, ...outputs].map(i => ({...i, alt:i.alt.replace(/[[\]\r\n]/g, ' ')}));
  }
  function records(messages) {
    const warnings = [], result = [], seen = new Set(), preambles = [];
    for (const message of messages) {
      if (!message) continue;
      const role = message.author?.role;
      // What the model says before it starts working ("I'll run the benchmark first…") sits folded
      // under "Worked for 9s" on ChatGPT: the recap that follows gives the time, and marks those
      // messages (worked) so an export can fold them too.
      if (role === 'user') preambles.length = 0;
      if (message.content?.content_type === 'reasoning_recap' && Number.isFinite(message.metadata?.finished_duration_sec)) for (const r of preambles.splice(0)) r.worked = message.metadata.finished_duration_sec;
      // Tool output is plumbing, except the images it shows in the conversation:
      // generated images and code-interpreter plots.
      if (role === 'tool') {
        if (message.metadata?.is_visually_hidden_from_conversation || !message.id || seen.has(message.id)) continue;
        const images = toolImages(message);
        // A DataFrame shown as a scrollable table is a CSV in the files service.
        const tables = (message.metadata?.ada_visualizations || []).filter(v => v?.type === 'table' && typeof v.file_id === 'string').map(v => ({fileId:v.file_id, title:String(v.title || t('md.tableDefault')).replace(/[[\]\r\n]/g, ' ').trim()}));
        if (!images.length && !tables.length) continue;
        seen.add(message.id);
        const md = [...tables.map(table => `[${t('md.dataTable', table.title)}](datatable:${table.fileId})`), ...images.map(i => `![${i.alt}](asset:${i.fileId})`)].join('\n\n');
        // The code that was run: ChatGPT shows "Analyzed" above the result, which opens it.
        const code = message.author?.name === 'python' && typeof message.metadata?.aggregate_result?.code === 'string' ? message.metadata.aggregate_result.code.trim() : '';
        result.push({id:message.id, role:'assistant', md, ...(code ? {ran:{code, language:'python'}} : {}), needsUI:false, needsTableUI:false, uiReasons:[], needsAssets:false, images, tables, summary:[...tables.map(table => table.title), ...images.map(i => i.alt)].join(t('list.sep')).slice(0,100)});
        continue;
      }
      if (!['user','assistant'].includes(role) || message.metadata?.is_visually_hidden_from_conversation) continue;
      // Analysis/tool plumbing is not the displayed answer.
      if (message.channel && !['final','commentary'].includes(message.channel)) continue;
      if (message.recipient && message.recipient !== 'all') continue;
      if (!message.id || seen.has(message.id)) error(t('err.messageId'));
      seen.add(message.id);
      let text = textOf(message, warnings), refs = message.metadata?.content_references;
      const checkApps = role === 'assistant' && !message.metadata?.model_dil_v2 && text.includes('\uE200visualize\uE202');
      const inlineApps = [];
      if (checkApps && Array.isArray(refs) && !text.includes('\u0003') && !editedBlocks(message).some(([, b]) => b.content.includes('\u0003'))) {
        ({text, refs} = markInlineApps(text, refs, inlineApps));
      }
      const source = message.metadata?.model_dil_v2 ? editedFallback(text, message) : applyReferences(editedFences(text, message), refs, !!inlineApps.length);
      const normalized = normalizeText(source, {checkApps});
      // The same text with prose HTML escaped, for the generic Markdown profile (the panel picks one).
      const escaped = source.includes('<') ? normalizeText(source, {checkApps, escapeHtml:true}) : normalized;
      normalized.mdEscaped = escaped.md;
      if (inlineApps.length) {
        // Only our positions become AppBlock tokens, never literal tokens supplied by Markdown or another reference.
        const place = md => {
          const parts = md.replace(/\0/g, '\uFFFD').split('\u0003');
          if (parts.length !== inlineApps.length + 1) return null;
          return parts.map((s, i) => i ? '\u0000APPBLOCK:' + inlineApps[i-1].id + '\u0000' + s : s).join('');
        };
        const plain = place(normalized.md), safe = place(normalized.mdEscaped);
        if (plain !== null && safe !== null) {
          normalized.inlineApps = inlineApps;normalized.md = plain;normalized.mdEscaped = safe;
        } else {
          normalized.md = normalized.md.replace(/\u0003/g, '\uFFFD');normalized.mdEscaped = normalized.mdEscaped.replace(/\u0003/g, '\uFFFD');
        }
      }
      // The tags the answer itself writes, outside code and formulas (the HTML export says when they work there).
      if (escaped.proseTags) normalized.proseTags = escaped.proseTags;
      if (message.metadata?.model_dil_v2) {
        normalized.needsUI = true;
        if(!normalized.uiReasons.includes('model-dil'))normalized.uiReasons.push('model-dil');
      }
      // Files-service images are downloaded by id; only other images need the page.
      const images = (message.content?.parts || []).filter(p=>fileIdOf(p?.asset_pointer)).map(p=>({fileId:fileIdOf(p.asset_pointer),width:p.width,height:p.height}));
      const needsAssets = (message.content?.parts || []).some(p=>p && typeof p==='object' && (p.content_type==='image_asset_pointer' || p.asset_pointer) && !fileIdOf(p.asset_pointer)) || /!\[[^\]]*\]\((?!asset:)/.test(normalized.md);
      normalized.needsAssets = needsAssets;normalized.images = images;
      // Files the user attached (a PDF, a CSV…) show as chips above the prompt and are not in
      // the parts; they download by id like images and are linked first.
      normalized.attachments = role === 'user' ? (message.metadata?.attachments || []).filter(a => typeof a?.id === 'string' && !images.some(i => i.fileId === a.id)).map(a => ({fileId:a.id, name:String(a.name || a.id).split('/').pop(), mime:a.mime_type, size:a.size})) : [];
      if (normalized.attachments.length) {
        const chips = normalized.attachments.map(a => t('md.attachment', `[${a.name.replace(/([\\[\]])/g, '\\$1')}](attachment:${a.fileId})`)).join('\n\n');
        normalized.md = `${chips}\n\n${normalized.md}`;normalized.mdEscaped = `${chips}\n\n${normalized.mdEscaped}`;
      }
      // A plain reply with a ChatGPT animation or a map keeps its references: the picture is matched by its type, the
      // map's places are in them.
      if (!message.metadata?.model_dil_v2 && /\]\((?:learning|map):\d+\)/.test(normalized.md)) normalized.contentReferences = message.metadata?.content_references;
      if (message.metadata?.model_dil_v2) {
        // Keep everything needed to re-render the UI: the model-authored DIL
        // source, the compiled program, and embedded widgets (AppBlocks).
        normalized.dil = savedState(message) ? {...message.metadata.model_dil_v2, savedState:savedState(message)} : message.metadata.model_dil_v2;
        normalized.dilSource = (message.content?.parts || []).filter(p=>typeof p==='string').join('\n');
        normalized.contentReferences = editedReferences(message.metadata.content_references || [], message);
      }
      const md = normalized.md || (needsAssets ? `> ${t('md.needsImages')}` : '');
      // The time and model are shown in the sidebar and, when asked, written into the Markdown.
      if (md.trim()) {
        const record = {id:message.id, role, ...normalized, createTime:Number.isFinite(message.create_time) ? message.create_time : undefined, model:role === 'assistant' ? message.metadata?.model_slug : undefined, summary:md.replace(/\s+/g,' ').slice(0,100)};
        result.push(record);
        if (role === 'assistant' && (message.metadata?.is_thinking_preamble_message || message.channel === 'commentary')) preambles.push(record);
      }
    }
    if (!result.length) error(t('err.nothingToExport'));
    return {messages:result,warnings};
  }
  function parseTree(data, leafId) {
    const map = data.mapping;
    if (!map || typeof map !== 'object') error(t('err.treeFormat'));
    // A DOM message id may differ from the mapping node id.
    const candidate = leafId && (map[leafId] ? leafId : Object.keys(map).find(key => map[key].message?.id === leafId));
    let selectedLeaf = candidate || data.current_node;
    // DOM may expose an older ancestor because later messages are virtualized.
    if (candidate && data.current_node) {
      let at = data.current_node;const visited = new Set();
      while (at && map[at] && !visited.has(at)) {
        if (at === candidate) {selectedLeaf=data.current_node;break;}
        visited.add(at);at=map[at].parent;
      }
    }
    // For an alternate visible branch, finish its unambiguous descendant chain.
    const descendants=new Set();
    while (map[selectedLeaf]?.children?.length) {
      if(descendants.has(selectedLeaf))error(t('err.branchLoop'));
      descendants.add(selectedLeaf);
      const children=map[selectedLeaf].children;
      if(children.length!==1)error(t('err.manyBranches'));
      selectedLeaf=children[0];
    }
    let cursor = selectedLeaf;
    if (!cursor || !map[cursor]) error(t('err.noBranch'));
    const reversed = [], seen = new Set();
    while (cursor != null) {
      if (seen.has(cursor) || !map[cursor]) error(t('err.treeBroken'));
      seen.add(cursor); const node = map[cursor];
      if (node.message) reversed.push(node.message);
      cursor = node.parent;
    }
    return {...records(reversed.reverse()), title:data.title || 'ChatGPT', branch:selectedLeaf};
  }
  async function loadConversation({id,share=false,leafId,fetch:request,signal,onProgress}) {
    if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) error(t('err.openChat'));
    async function get(path, headers = {}) {
      signal?.throwIfAborted();
      const response = await request(path,{credentials:'same-origin',headers,signal});
      return response;
    }
    const sessionResponse = await get('/api/auth/session');
    if (!sessionResponse.ok && !share) error(t('err.sessionRetry', sessionResponse.status));
    const session = sessionResponse.ok ? await sessionResponse.json() : {};
    if (!session.accessToken && !share) error(t('err.login'));
    const headers = session.accessToken ? {Authorization:`Bearer ${session.accessToken}`} : {};
    // A shared link is a snapshot with its own id; files belong to the conversation behind it.
    if (share) {
      const response = await get(`/backend-api/share/${encodeURIComponent(id)}`, headers);
      if (!response.ok) error(response.status === 401 && !session.accessToken ? t('err.shareLogin') : t('err.shareFailed', response.status));
      const shared = await response.json();
      if (!shared.mapping) error(t('err.shareFormat'));
      return {...parseTree(shared,leafId),pages:1,source:'share',conversationId:shared.backing_conversation_id || null,raw:shared};
    }
    // Keep credentials only in this request closure; never return/store/log them.
    const legacy = await get(`/backend-api/conversation/${encodeURIComponent(id)}`, headers);
    let data, pages = 1;
    if (legacy.ok) {
      data = await legacy.json();
      if (data.conversation_id && data.conversation_id !== id) error(t('err.otherChat'));
      if (data.mapping) return {...parseTree(data,leafId),pages,source:'conversation-tree',raw:data};
      error(t('err.chatFormat'));
    }
    if (legacy.status !== 404) error(t('err.chatFailed', legacy.status));
    let cursor = null, collected = [], title = '', seenCursors = new Set(), rawPages = [];
    do {
      const suffix = cursor ? `&before=${encodeURIComponent(cursor)}` : '';
      const response = await get(`/backend-api/conversations/${encodeURIComponent(id)}?include_has_versions=true&num_turns=100${suffix}`,headers);
      if (!response.ok) error(t('err.historyFailed', response.status));
      data = await response.json();
      if (data.conversation_id && data.conversation_id !== id) error(t('err.otherChat'));
      if (data.mapping && !cursor) return {...parseTree(data,leafId),pages,source:'conversation-tree',raw:data};
      rawPages.unshift(data);
      if (!Array.isArray(data.messages) || !data.page_info) error(t('err.pageFormat'));
      title ||= data.title || 'ChatGPT';
      collected = [...data.messages.map(item => item.message || item),...collected];
      onProgress?.({pages,messages:collected.length});
      if (!data.page_info.has_previous_page) break;
      cursor = data.page_info.start_cursor;
      if (!cursor || seenCursors.has(cursor) || pages >= 1000) error(t('err.pageCursor'));
      seenCursors.add(cursor); pages++;
    } while (true);
    // API pages are chronological, with older pages prepended. Deduplicate overlaps.
    const unique = [], byId = new Map();
    for (const message of collected) {
      if (!message.id) error(t('err.pageMessageId'));
      if (byId.has(message.id)) {
        if (JSON.stringify(byId.get(message.id)) !== JSON.stringify(message)) error(t('err.pageChanged'));
      } else {byId.set(message.id,message);unique.push(message);}
    }
    if(unique.every(m=>Number.isFinite(m.create_time))) unique.sort((a,b)=>a.create_time-b.create_time);
    return {...records(unique),title,pages,source:'paginated-conversation',raw:{pages:rawPages}};
  }
  const extensionOf = type => ({'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/gif':'gif','image/svg+xml':'svg'})[String(type || '').split(';')[0].trim()] || 'bin';
  // Some file URLs answer without a content type (e.g. code-interpreter plots).
  async function sniffImage(blob) {
    try {
      const b = new Uint8Array(await blob.slice(0, 12).arrayBuffer()), ascii = (from, to) => String.fromCharCode(...b.slice(from, to));
      if (b[0] === 0x89 && ascii(1, 4) === 'PNG') return 'png';
      if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
      if (ascii(0, 4) === 'GIF8') return 'gif';
      if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'webp';
    } catch {}
    return 'bin';
  }
  async function pool(items, limit, worker) {
    const results = new Array(items.length);let next = 0;
    await Promise.all(Array.from({length:Math.min(limit,items.length)}, async () => {
      while (next < items.length) {const index = next++;results[index] = await worker(items[index], index);}
    }));
    return results;
  }
  // Downloads original images through the files API, in parallel and without
  // touching the page. Failures are returned per item so the caller can fall back.
  async function downloadFiles({ids, conversationId, fetch:request, signal, concurrency = 6, onProgress}) {
    const unique = [...new Set(ids)];
    if (!unique.length) return [];
    const sessionResponse = await request('/api/auth/session',{credentials:'same-origin',signal});
    if (!sessionResponse.ok) error(t('err.session', sessionResponse.status));
    const token = (await sessionResponse.json()).accessToken;
    if (!token) error(t('err.login'));
    const headers = {Authorization:`Bearer ${token}`};
    let done = 0;
    return pool(unique, concurrency, async fileId => {
      try {
        signal?.throwIfAborted();
        const query = conversationId ? `?conversation_id=${encodeURIComponent(conversationId)}&inline=false` : '';
        let meta = await request(`/backend-api/files/download/${encodeURIComponent(fileId)}${query}`,{credentials:'same-origin',headers,signal});
        if (meta.status === 404) meta = await request(`/backend-api/files/${encodeURIComponent(fileId)}/download`,{credentials:'same-origin',headers,signal});
        if (!meta.ok) throw Error(`HTTP ${meta.status}`);
        const url = (await meta.json()).download_url;
        if (typeof url !== 'string' || !url) throw Error(t('err.noDownloadUrl'));
        const sameOrigin = url.startsWith('/') || url.startsWith(root.location?.origin + '/');
        const file = await request(url,{credentials:sameOrigin ? 'include' : 'omit',signal});
        if (!file.ok) throw Error(t('err.downloadHttp', file.status));
        const blob = await file.blob();
        let ext = extensionOf(blob.type || file.headers?.get?.('content-type'));
        if (ext === 'bin') ext = await sniffImage(blob);
        return {fileId, blob, path:`assets/${fileId}.${ext}`};
      } catch (e) {
        if (e?.name === 'AbortError') throw e;
        return {fileId, error:e.message};
      } finally {onProgress?.({done:++done,total:unique.length});}
    });
  }
  // Image URLs the server resolved into Intelligent UI data (AsyncImage etc.).
  // A key that names a web page (productUrl, page_url, link.url…) holds no picture, whatever else "url" may hold.
  const PICTURE_KEY = /image|img|src|thumb|photo|logo|icon/i, PAGE_KEY = /product|page|link|href|offer|merchant|checkout|site|web|source|canonical|share|redirect/i, PAGE_PARENT = /product|page|link|href|offer|merchant|checkout/i;
  // The pictures of a gallery (AsyncImageGroup, layout "bento") past its third: the page shows three and folds the
  // rest, in a card as in the text. An export that keeps only the shown ones does not want them, unless another
  // picture component shows one of them too.
  function dilFoldedUrls(dil) {
    const results = Object.values(dil?.appData?.opGenui?.componentResults || {}).filter(r => /^AsyncImage/.test(r?.componentName || ''));
    const urls = r => (r.state?.images || []).map(i => i?.content_url).filter(u => typeof u === 'string'), bento = r => r.componentName === 'AsyncImageGroup' && r.state?.layout === 'bento' && urls(r).length > 3;
    const shown = new Set(results.flatMap(r => bento(r) ? urls(r).slice(0, 3) : urls(r)));
    return [...new Set(results.filter(bento).flatMap(r => urls(r).slice(3)))].filter(u => !shown.has(u));
  }
  function dilImageUrls(dil) {
    const urls = new Set();
    const walk = (value, key, parent) => {
      if (typeof value === 'string') {if (/^https:\/\//.test(value) && (PICTURE_KEY.test(key || '') || /url/i.test(key || '') && !PAGE_KEY.test(key) && !PAGE_PARENT.test(parent || '')))urls.add(value);}
      else if (Array.isArray(value)) value.forEach(item => walk(item, key, parent));
      else if (value && typeof value === 'object') for (const [k, item] of Object.entries(value)) walk(item, k, key);
    };
    // Server-resolved components: only search images are images (content_url);
    // links, citations and entities point at web pages.
    const results = dil?.appData?.opGenui?.componentResults || {};
    for (const r of Object.values(results)) if (/^AsyncImage/.test(r?.componentName || '')) for (const i of r.state?.images || []) if (typeof i?.content_url === 'string' && /^https:\/\//.test(i.content_url)) urls.add(i.content_url);
    const appData = dil?.appData?.opGenui ? {...dil.appData, opGenui:{...dil.appData.opGenui, modelDataBindings:undefined, modelDataBindingSafeUrls:undefined, componentResults:undefined, linkMetadataByUrl:undefined}} : dil?.appData;
    walk(appData, '');walk(dil?.constants, '');
    return [...urls];
  }
  // The first rows of a CSV as a Markdown table (a DataFrame preview); rows counts all data rows.
  function csvTable(text, limit = 10) {
    const rows = [];let row = [], value = '', quoted = false;
    const s = String(text).replace(/^﻿/, '');
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (quoted) {if (c === '"' && s[i + 1] === '"') {value += '"';i++;} else if (c === '"') quoted = false; else value += c;}
      else if (c === '"' && value === '') quoted = true;
      else if (c === ',') {row.push(value);value = '';}
      else if (c === '\n' || c === '\r') {if (c === '\r' && s[i + 1] === '\n') i++;row.push(value);rows.push(row);row = [];value = '';}
      else value += c;
    }
    if (value !== '' || row.length) {row.push(value);rows.push(row);}
    const [head, ...body] = rows.filter(r => r.some(v => v !== ''));
    if (!head) return {md:'', rows:0, cols:0};
    const esc = v => cell(v).replace(/[\\*`$[\]_~]/g, '\\$&') || ' ';
    const line = r => `| ${head.map((_, k) => esc(r[k])).join(' | ')} |`;
    return {md:[line(head), `| ${head.map(() => '---').join(' | ')} |`, ...body.slice(0, limit).map(line)].join('\n'), rows:body.length, cols:head.length};
  }
  // Files the code interpreter wrote (sandbox:/mnt/data/...), linked from a message.
  async function downloadSandboxFiles({items, conversationId, fetch:request, signal, concurrency = 4, cached = new Map()}) {
    if (!items.length) return [];
    const sessionResponse = await request('/api/auth/session',{credentials:'same-origin',signal});
    if (!sessionResponse.ok) error(t('err.session', sessionResponse.status));
    const token = (await sessionResponse.json()).accessToken;
    if (!token) error(t('err.login'));
    const headers = {Authorization:`Bearer ${token}`}, names = new Set();
    // An item can carry the file's readable name (a card's path is still URL-encoded).
    // `written` is the path as the link spells it ("data%20%231.csv"). Since 2026-11-22 the
    // interpreter finds "data #1.csv" or "summary (final).xlsx" only under that spelling (the
    // decoded one is a 404), while before it took the decoded one; plain names work either way.
    // So the spelling in the link is asked first and the other forms only after a 404.
    const decoded = p => {try {return decodeURIComponent(p);} catch {return p;}};
    return pool(items, concurrency, async ({messageId, path, written, name: given}) => {
      try {
        signal?.throwIfAborted();
        // Charts a card shows were already downloaded to draw the card.
        const blob = cached.get(`${messageId}\n${path}`) || await (async () => {
          let meta;
          for (const candidate of new Set([written || path, path, decoded(path)])) {
            meta = await request(`/backend-api/conversation/${encodeURIComponent(conversationId)}/interpreter/download?message_id=${encodeURIComponent(messageId)}&sandbox_path=${encodeURIComponent(candidate)}`,{credentials:'same-origin',headers,signal});
            if (meta.status !== 404) break;
          }
          if (!meta.ok) throw Error(`HTTP ${meta.status}`);
          const url = (await meta.json()).download_url;
          if (typeof url !== 'string' || !url) throw Error(t('err.noDownloadUrl'));
          const sameOrigin = url.startsWith('/') || url.startsWith(root.location?.origin + '/');
          const file = await request(url,{credentials:sameOrigin ? 'include' : 'omit',signal});
          if (!file.ok) throw Error(t('err.downloadHttp', file.status));
          return file.blob();
        })();
        let name = (given || path.split('/').pop() || 'file').replace(/[^\p{L}\p{N}_.\-]/gu, '_'), n = 1;
        while (names.has(name)) name = name.replace(/(\.[^.]*)?$/, m => `-${++n}${m}`);
        names.add(name);
        return {messageId, path, blob, localPath:`files/${name}`};
      } catch (e) {
        if (e?.name === 'AbortError') throw e;
        return {messageId, path, error:e.message};
      }
    });
  }
  // fetchImage (optional) downloads hosts the page cannot reach cross-origin.
  async function downloadUrls({urls, fetch:request, fetchImage, signal, concurrency = 6, prefix = 'assets/ui-'}) {
    return pool(urls, concurrency, async (url, index) => {
      try {
        signal?.throwIfAborted();
        let blob, type;
        if (fetchImage && /^https:\/\/images\.openai\.com\//.test(url)) {blob = await fetchImage(url);type = blob.type;}
        else {
          const file = await request(url,{credentials:'omit',signal});
          if (!file.ok) throw Error(`HTTP ${file.status}`);
          blob = await file.blob();type = blob.type || file.headers?.get?.('content-type');
        }
        // An address that answers with a web page is not a picture: keeping it would put the whole page in the export.
        if (/^(text\/html|application\/(json|xhtml))/i.test(String(type || ''))) throw Error('not an image');
        let ext = extensionOf(type);
        if (ext === 'bin') ext = await sniffImage(blob);
        return {url, blob, path:`${prefix}${index + 1}.${ext}`};
      } catch (e) {
        if (e?.name === 'AbortError') throw e;
        return {url, error:e.message};
      }
    });
  }
  // Runs fn on each line outside fenced code and $$ math blocks, including those
  // inside a quote (a card's folded text).
  function proseLines(md, fn) {
    let fence = null, math = false;
    return md.split('\n').map(line => {
      const inner = line.replace(/^(?:[ \t]*>[ \t]?)+/, ''), open = inner.match(/^\s*(`{3,}|~{3,})/);
      if (fence) {if (open && open[1][0] === fence[0] && open[1].length >= fence.length && !inner.trim().slice(open[1].length).trim()) fence = null;return line;}
      if (open) {fence = open[1];return line;}
      if (/^\s*\$\$\s*$/.test(inner)) {math = !math;return line;}
      return math ? line : fn(line);
    }).join('\n');
  }
  // The document uses # for its title and ## per message, so headings inside a
  // message start at ### (capped at ######) and the outline stays in order.
  const demoteHeadings = md => proseLines(md, line => line.replace(/^(#{1,6})(?=\s)/, h => '#'.repeat(Math.min(6, h.length + 2))));
  // ChatGPT tags every link it cites with ?utm_source=chatgpt.com; the archive keeps the plain address.
  const stripTracking = md => proseLines(md, line => line.replace(/\?utm_source=chatgpt\.com&/g, '?').replace(/[?&]utm_source=chatgpt\.com(?![\w%.~-])/g, ''));
  const pad = n => String(n).padStart(2, '0');
  const stamp = seconds => {const d = new Date(seconds * 1000);return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;};
  // Obsidian properties at the top of the file instead of the source line (the panel's Markdown settings).
  function properties(conversation, selected, url, {model = true, created}) {
    const models = conversation.messages.filter(m => selected.has(m.id) && m.model).map(m => m.model);
    const used = models.sort((a, b) => models.filter(x => x === b).length - models.filter(x => x === a).length)[0];
    const lines = ['---', `title: ${JSON.stringify(conversation.title.replace(/\s+/g,' ').trim())}`, `source: ${JSON.stringify(url)}`];
    if (Number.isFinite(created)) lines.push(`created: ${new Date(created * 1000).toISOString()}`);
    if (model && used) lines.push(`model: ${JSON.stringify(used)}`);
    lines.push('tags:', '  - chatgpt', '---');
    return lines.join('\n');
  }
  // options: yaml (properties instead of the source line), model, timestamps, roles {user, assistant}, created (seconds).
  // The fixed words (the source line, the role names left empty, the notes heading) are in the language picked.
  function markdown(conversation, ids, url, options = {}) {
    const {yaml = false, timestamps = false, roles = {}} = options;
    const name = role => role === 'user' ? roles.user || t('md.roleUser') : roles.assistant || 'ChatGPT';
    const selected = new Set(ids);
    // One answer can arrive as several messages (a note before a tool call, the tool's
    // image, the final text); consecutive messages of one role form one section.
    let body = '', last = null;
    for (const m of conversation.messages.filter(m => selected.has(m.id))) {
      let md = stripTracking(demoteHeadings(m.md));
      if (m.inlineApps) md = md.replace(/\u0000APPBLOCK:([^\u0000]*)\u0000/g, (_, id) => t('md.appInZip', m.inlineApps.find(b => b.invocationId === id)?.title || id));
      // What the model said before it started working (folded under "Worked for 9s" on ChatGPT) is
      // set apart as a note with that title, so it does not read as part of the answer.
      if (Number.isFinite(m.worked)) {const s = Math.max(0, Math.round(m.worked));md = `> [!note] ${t('html.worked', s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`)}\n${md.split('\n').map(line => line ? `> ${line}` : '>').join('\n')}`;}
      const time = timestamps && Number.isFinite(m.createTime) ? ` · ${stamp(m.createTime)}` : '';
      body += m.role === last ? `\n\n${md}` : `${last ? '\n\n---\n\n' : ''}## ${name(m.role)}${time}\n\n${md}`;
      last = m.role;
    }
    if (!body) error(t('err.selectOne'));
    const warnings=(conversation.warnings||[]).filter(w=>[...selected].some(id=>w.startsWith(`${id}:`)));
    const note=warnings.length ? `\n\n## ${t('md.notes')}\n\n${warnings.map(w=>`- ${w}`).join('\n')}\n` : '';
    const title = `# ${conversation.title.replace(/\s+/g,' ').trim()}`;
    return `${yaml ? `${properties(conversation, selected, url, options)}\n\n${title}` : `${title}\n\n${t('md.source', url)}`}\n\n${body}\n${note}`;
  }
  // A ChatGPT animation's own public link (chatgpt.com/s/w_…), made as its Share → Copy link makes it
  // (2026-11): the page holds only the animation, which plays there and can be asked about, none of
  // the chat. The same animation (conversation, message, place in content_references) always gets
  // the same link back, so exporting again adds nothing to the user's shared links.
  // items: [{messageId, refIndex}]. Returns a Map "messageId:refIndex" → the link, or the Error.
  async function shareLearning({conversationId,items,fetch:request,signal,gap = 300,onProgress}) {
    const out = new Map(), key = i => `${i.messageId}:${i.refIndex}`;
    if (!conversationId || !items?.length) return out;
    let headers = null, failed = null;
    try {
      const session = await request('/api/auth/session',{credentials:'same-origin',signal});
      const token = session.ok ? (await session.json())?.accessToken : null;
      if (token) headers = {Authorization:`Bearer ${token}`,'Content-Type':'application/json'};
      else failed = Error(t('err.login'));
    } catch (e) { if (signal?.aborted) throw e; failed = e; }
    for (const [n, item] of items.entries()) {
      signal?.throwIfAborted();
      if (failed) { out.set(key(item), failed); continue; }
      if (n) await new Promise(r => setTimeout(r, gap));
      onProgress?.(n + 1, items.length);
      // (onProgress may stop it: then this one is not asked for.)
      signal?.throwIfAborted();
      try {
        const response = await request('/backend-api/share/post',{method:'POST',credentials:'same-origin',headers,signal,
          body:JSON.stringify({attachments_to_create:[{kind:'widget',conversation_id:conversationId,message_id:item.messageId,content_reference_index:item.refIndex}]})});
        const link = response.ok ? (await response.json())?.post?.permalink : null;
        out.set(key(item), /^https:\/\/chatgpt\.com\/s\/[\w-]+$/.test(link || '') ? link : Error(response.ok ? 'no link' : `HTTP ${response.status}`));
      } catch (e) { if (signal?.aborted) throw e; out.set(key(item), e); }
    }
    return out;
  }
  const api = {fileIdOf,textOf,mathExtensions,normalizeText,applyReferences,toolImages,records,parseTree,loadConversation,shareLearning,downloadFiles,downloadSandboxFiles,dilImageUrls,dilFoldedUrls,downloadUrls,csvTable,markdown};
  root.FastTextExporter = api;
  if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
