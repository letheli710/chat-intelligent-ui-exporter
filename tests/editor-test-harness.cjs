const EditorCore = require('../extension/editor-workbench.js');

function installEditorHarness(w) {
  w.structuredClone ||= globalThis.structuredClone;
  w.ChatExportEditor = {
    createDraft: EditorCore.createDraft,
    composeHtmlItems: EditorCore.composeHtmlItems,
    mount(draft, options) {
      w.__mountedEditor = {draft, options};
      return {close() {}};
    }
  };
  w.ChatExportHtml ||= {
    build: async () => ({html:'<!doctype html><html><body></body></html>',files:[],stats:{cards:0,appBlocks:0,maps:0,assets:0}})
  };
}

async function exportViaEditor(w, shadow, kind) {
  w.__mountedEditor = null;
  shadow.getElementById('export').click();
  for (let i=0; i<160 && !w.__mountedEditor; i++) await new Promise(resolve=>setTimeout(resolve,5));
  const editor=w.__mountedEditor;
  if (!editor) throw new Error('The export entry point did not open the editor workbench');
  const chosen=kind || shadow.getElementById('kind')?.value || 'zip';
  const task=editor.options.onExport(chosen,editor.draft);
  if(chosen==='obsidian'){Promise.resolve(task).catch(()=>{});return;}
  return task;
}

module.exports = {installEditorHarness,exportViaEditor};
