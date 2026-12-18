// The README in every language opens with a "New in x.y.z" note that links to that release's notes. Both
// the version it names and every link to a release must be the version in package.json, or the link leads
// to a release that does not exist (the 1.4.2 review found v1.4.1 left behind in all ten). Only the note
// and the release links are read: versions of other software elsewhere in the README (Mermaid 11.6.1) are not.
const {test} = require('node:test');const assert = require('node:assert/strict');const fs = require('node:fs');const path = require('node:path');
const root = path.join(__dirname, '..');
const version = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
const readmes = ['README.md', ...fs.readdirSync(path.join(root, 'docs/readme')).filter(f => /^README\..+\.md$/.test(f)).map(f => `docs/readme/${f}`)];

// What is wrong with one README, or null. The note is the quoted line whose bold start names a version.
const problem = text => {
  const notes = text.split(/\r?\n/).map(l => l.match(/^> \*\*([^*]*?)\bv?(\d+\.\d+\.\d+)[^*]*\*\*/)).filter(Boolean);
  if (notes.length !== 1) return `${notes.length} "New in" notes`;
  if (notes[0][2] !== version) return `the note names ${notes[0][2]}`;
  const links = [...text.matchAll(/releases\/tag\/v?(\d+\.\d+\.\d+)/g)].map(m => m[1]);
  if (!notes[0].input.includes(`releases/tag/v${version}`)) return 'the note has no link to this release';
  const wrong = links.find(v => v !== version);
  return wrong ? `a link to release ${wrong}` : null;
};

test('every README names the version in package.json in its "New in" note and its release links', () => {
  assert.equal(readmes.length, 10);
  for (const file of readmes) assert.equal(problem(fs.readFileSync(path.join(root, file), 'utf8')), null, file);
});

test('the check catches a wrong or missing version, and lets other software name its own', () => {
  // Another version: the one before, or for x.y.0 (1.5.0) the one after.
  const text = fs.readFileSync(path.join(root, 'README.md'), 'utf8'), [a, b, c] = version.split('.'), old = `${a}.${b}.${+c ? c - 1 : 1}`;
  const note = text.match(/^> \*\*.*$/m)[0], tag = `releases/tag/v${version}`;
  assert.notEqual(old, version);
  const cases = {
    'link to an old release': note.replace(tag, `releases/tag/v${old}`),
    'old version in the note': note.replace(new RegExp(`(\\*\\*[^*]*?)${version.replace(/\./g, '\\.')}`), `$1${old}`),
    'old version with a v in the note': note.replace(new RegExp(`(\\*\\*[^*]*?)${version.replace(/\./g, '\\.')}`), `$1v${old}`),
    'no version in the note': note.replace(new RegExp(`(\\*\\*[^*]*?)\\s?${version.replace(/\./g, '\\.')}`), '$1'),
    'no link in the note': note.replace(tag, 'releases/latest'),
  };
  for (const [name, changed] of Object.entries(cases)) {
    assert.notEqual(changed, note, `${name}: the change was made`);
    assert.ok(problem(text.replace(note, changed)), `${name} is caught`);
  }
  assert.equal(problem(`${text}\n\nCharts are drawn with Mermaid 11.6.1 (see v11.6.1).\n`), null, 'another program\'s version is not read');
});
