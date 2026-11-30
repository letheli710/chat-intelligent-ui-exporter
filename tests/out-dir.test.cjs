// The checks' output folder: a folder with other files is refused and left as it
// was; one the checks made is emptied; a new one is made.
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const freshOut = require('../scripts/out-dir.cjs');

test('a check never empties a folder it did not make', () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'out-dir-'));
  try {
    const theirs = path.join(base, 'release');fs.mkdirSync(theirs);fs.writeFileSync(path.join(theirs, 'keep.zip'), 'x');
    assert.throws(() => freshOut(theirs), /did not make/);
    assert.ok(fs.existsSync(path.join(theirs, 'keep.zip')), 'the file is still there');
    const ours = freshOut(path.join(base, 'new'));fs.writeFileSync(path.join(ours, 'a.png'), 'x');
    freshOut(ours);assert.deepEqual(fs.readdirSync(ours), ['.made-by-exporter-checks']);
    // The check's own default folder under tmp/, made before the mark existed, is still emptied.
    const old = path.join(base, 'tmp-default');fs.mkdirSync(old);fs.writeFileSync(path.join(old, 'b.png'), 'x');
    freshOut(old, {fallback:true});assert.deepEqual(fs.readdirSync(old), ['.made-by-exporter-checks']);
    assert.throws(() => freshOut(path.join(theirs, 'keep.zip')), /not a folder/);
  } finally {fs.rmSync(base, {recursive:true, force:true});}
});
