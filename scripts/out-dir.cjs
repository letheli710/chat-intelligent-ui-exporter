// The folder a check writes into, emptied first. Emptied only when the checks made it (it holds the
// mark below), when it is new or empty, or when it is the check's own default under tmp/; any other
// folder is refused, so a wrong argument deletes nothing (a release folder given by mistake
// would otherwise have been deleted).
const fs = require('node:fs'), path = require('node:path');
const MARK = '.made-by-exporter-checks';
module.exports = function freshOut(dir, {fallback = false} = {}) {
  if (fs.existsSync(dir)) {
    if (!fs.statSync(dir).isDirectory()) throw Error(`${dir} is a file, not a folder`);
    if (!fallback && fs.readdirSync(dir).length && !fs.existsSync(path.join(dir, MARK))) throw Error(`${dir} holds files the checks did not make: give a new or empty folder`);
    fs.rmSync(dir, {recursive:true, force:true});
  }
  fs.mkdirSync(dir, {recursive:true});fs.writeFileSync(path.join(dir, MARK), '');return dir;
};
