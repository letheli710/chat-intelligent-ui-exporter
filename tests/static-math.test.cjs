const {test} = require('node:test');
const assert = require('node:assert/strict');
const {JSDOM} = require('jsdom');
const render = require('../extension/dil-render');

const math = (value, block = false, children = []) => ({type:'math', props:{value, block}, children});
const ns = 'http://www.w3.org/1998/Math/MathML';
const window = new JSDOM('').window;
function parse(markup) {
  const doc = new window.DOMParser().parseFromString(
    `<div xmlns="http://www.w3.org/1999/xhtml">${markup}</div>`, 'application/xml');
  assert.equal(doc.getElementsByTagName('parsererror').length, 0);
  return doc;
}

for (const [tex, tag, glyph] of [
  [String.raw`\hat y=f_\theta(x)`, 'mover', 'θ'],
  [String.raw`\ell(x)`, 'mi', 'ℓ'],
  [String.raw`\frac{a}{b}`, 'mfrac', 'a'],
  [String.raw`\sqrt{x^2}`, 'msqrt', 'x'],
  [String.raw`\begin{bmatrix}1&2\\3&4\end{bmatrix}`, 'mtable', '4'],
]) {
  test(`static snapshots retain ${tex}`, () => {
    const node = math(tex, true);
    const doc = parse(render.toHtml(node));
    const [formula] = doc.getElementsByTagNameNS(ns, 'math');
    assert.ok(formula);
    assert.equal(formula.getAttribute('display'), 'block');
    assert.ok(formula.textContent.includes(glyph));
    assert.ok(formula.getElementsByTagNameNS(ns, tag).length);
    assert.equal(formula.getElementsByTagNameNS(ns, 'annotation')[0].textContent, tex);
    assert.equal(render.toMarkdown(node), `$$\n${tex}\n$$`);
    assert.ok(render.toHtml(node, {live:true, math:render.mathml}).includes(render.mathml(tex, true)));
  });
}

test('inline static math has no display attribute', () => {
  const doc = parse(render.toHtml(math(String.raw`\hat y`)));
  const [formula] = doc.getElementsByTagNameNS(ns, 'math');
  assert.ok(formula);
  assert.equal(formula.hasAttribute('display'), false);
  assert.equal(formula.parentElement.localName, 'span');
});

test('malformed static math keeps escaped original TeX in the fallback', () => {
  const tex = String.raw`\frac{a<b & c`;
  const doc = parse(render.toHtml(math(tex, true)));
  assert.equal(doc.getElementsByTagNameNS(ns, 'math').length, 0);
  const [fallback] = doc.getElementsByTagName('code');
  assert.equal(fallback.getAttribute('class'), 'tex');
  assert.equal(fallback.textContent, tex);
});

test('unrecognised commands remain in the TeX annotation', () => {
  const tex = String.raw`\unknown{x}+\ell`;
  const doc = parse(render.toHtml(math(tex)));
  assert.equal(doc.getElementsByTagNameNS(ns, 'annotation')[0].textContent, tex);
});

test.after(() => window.close());

const {execFileSync} = require('node:child_process');
const rendererFile = require.resolve('../extension/dil-render');

function isolatedRoot(degree, {stall = false, closed = true} = {}) {
  const input = '\\sqrt[' + degree + (closed ? ']{x}' : '');
  const script = `
    const [filename, tex, stall] = process.argv.slice(1);
    let renderer;
    if (stall === 'true') {
      // Inject a parser invariant failure with a normal formula, not a crafted document.
      const assert = require('node:assert/strict');
      const fs = require('node:fs');
      const vm = require('node:vm');
      const source = fs.readFileSync(filename, 'utf8');
      const marker = 'const start = i;\\n            const a = atom();';
      assert.equal(source.split(marker).length, 2);
      const instrumented = source.replace(marker, () => marker.replace('atom()', 'null'));
      const context = {module:{exports:{}}};
      vm.runInNewContext(instrumented, context);
      renderer = context.module.exports;
    } else {
      renderer = require(filename);
    }
    const node = {type:'math', props:{value:tex, block:true}, children:[]};
    process.stdout.write(JSON.stringify({
      converted: renderer.mathml(tex, true),
      html: renderer.toHtml(node),
    }));
  `;
  return {input, ...JSON.parse(execFileSync(process.execPath, ['-e',script,rendererFile,input,String(stall)], {
    encoding:'utf8', timeout:5000, killSignal:'SIGKILL', maxBuffer:256*1024,
  }))};
}

test('a numeric root index still renders in an isolated process', () => {
  const {converted, html} = isolatedRoot('3');
  assert.match(converted, /<mroot><mi>x<\/mi><mn>3<\/mn><\/mroot>/);
  assert.equal(parse(html).getElementsByTagNameNS(ns, 'mroot').length, 1);
});

test('the root-index parser stops when an atom makes no progress', () => {
  const {input, converted, html} = isolatedRoot('3', {stall:true});
  assert.equal(converted, null);
  assert.equal(parse(html).getElementsByTagName('code')[0].textContent, input);
});

for (const [kind, degree] of [['superscript', 'n^2'], ['subscript', 'n_1']]) {
  test(`a root index with a ${kind} finishes and keeps the original TeX`, () => {
    const {input, converted, html} = isolatedRoot(degree);
    assert.equal(converted, null);
    const doc = parse(html);
    assert.equal(doc.getElementsByTagNameNS(ns, 'math').length, 0);
    const [fallback] = doc.getElementsByTagName('code');
    assert.equal(fallback.getAttribute('class'), 'tex');
    assert.equal(fallback.textContent, input);
  });
}

test('an incomplete compound root index keeps the original TeX', () => {
  const {input, converted, html} = isolatedRoot(String.raw`\frac{1}{2}+n`, {closed:false});
  assert.equal(converted, null);
  assert.equal(parse(html).getElementsByTagName('code')[0].textContent, input);
});

test('live MathML success and legacy failure paths preserve inline and block output', () => {
  for (const block of [false, true]) {
    const tex = String.raw`\hat y + \ell`;
    const valid = math(tex, block);
    const converted = render.mathml(tex, block);
    assert.ok(converted);
    assert.equal(render.toHtml(valid, {live:true, math:render.mathml}),
      block ? `<div class="math-block">${converted}</div>` : converted);
    for (const source of [tex, String.raw`\frac{a<b & c`]) {
      const node = math(source, block, [' suffix']);
      const legacy = block ? `<div class="math math-block">${render.texHtml(source)}</div>`
        : `<span class="math">${render.texHtml(source)} suffix</span>`;
      assert.equal(render.toHtml(node, {live:true}), legacy);
      if (source !== tex) {
        assert.equal(render.mathml(source, block), null);
        assert.equal(render.toHtml(node, {live:true, math:render.mathml}), legacy);
      }
      assert.equal(render.toMarkdown(node), block ? `$$\n${source}\n$$` : `$${source}$`);
    }
  }
});

test('math annotations and fallback keep angle brackets and event-like attributes as text', () => {
  const sample = '<sample onclick="preview">note</sample>';
  for (const [tex, selector] of [
    [String.raw`\text{` + sample + '}', 'annotation'],
    [String.raw`\frac{` + sample, 'code'],
  ]) {
    const doc = parse(render.toHtml(math(tex, true)));
    assert.equal(doc.querySelector(selector).textContent, tex);
    assert.equal(doc.querySelector('sample, [onclick]'), null);
  }
});

for (const [kind, tex, tag] of [
  ['valid', String.raw`\hat y`, 'math'],
  ['malformed', String.raw`\frac{a<b & c`, 'code'],
]) {
  for (const [source, props, children, hasSuffix] of [
    ['missing value', {}, [tex], false],
    ['null value', {value:null}, [tex], false],
    ['explicit value', {value:tex}, [' note ', {type:'bold', children:['after']}], true],
  ]) {
    test(`inline static ${kind} formula with ${source} emits its content once`, () => {
      const node = {type:'math', props, children};
      const doc = parse(render.toHtml(node));
      const span = doc.documentElement.firstElementChild;
      const formula = span.firstElementChild;
      assert.equal(span.localName, 'span');
      assert.equal(formula.localName, tag);
      if (tag === 'math') {
        assert.equal(formula.namespaceURI, ns);
        assert.equal(formula.getElementsByTagNameNS(ns, 'annotation')[0].textContent, tex);
      } else {
        assert.equal(formula.getAttribute('class'), 'tex');
        assert.equal(formula.textContent, tex);
      }
      const extra = [...span.childNodes].slice(1);
      if (hasSuffix) {
        assert.equal(extra.length, 2);
        assert.equal(extra[0].nodeType, 3);
        assert.equal(extra[0].textContent, ' note ');
        assert.equal(extra[1].localName, 'strong');
        assert.equal(extra[1].textContent, 'after');
      } else {
        assert.equal(extra.length, 0, 'TeX from children must not also appear after the formula');
      }
    });
  }
}
