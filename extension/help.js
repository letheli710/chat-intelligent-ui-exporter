// The explanation page (help.html) that the ⓘ of 折叠块等特殊标签 and 图文卡片用 HTML open on click:
// the panel's look, its version, the light or dark theme and the language picked in the settings.
// Its words are the help.* texts of the language files, named in help.html.
(async () => {
  const S=globalThis.ChatExportSettings,UI=globalThis.ChatExportUI,I18n=globalThis.ChatExportI18n,body=document.body;
  const store=S.open();await store.ready.catch(()=>{});
  I18n.setLocale(store.values?.language||'auto');I18n.fill(document);document.title=`${I18n.t('help.title')} · Chat & Intelligent UI Exporter for ChatGPT`;
  document.head.insertAdjacentHTML('afterbegin',`<style>${UI.css}</style>`);
  body.classList.add('cx');
  const scheme=matchMedia('(prefers-color-scheme: dark)'),theme=()=>body.classList.toggle('dark',scheme.matches);theme();scheme.addEventListener('change',theme);
  // The cards drawn in the loops say what the exporter's own say, with the numbers of the example.
  for(const n of document.querySelectorAll('[data-fill]'))n.textContent=I18n.t(n.dataset.fill,...n.dataset.args.split(',').map(Number));
  // Each group of loops can be paused.
  for(const pause of document.querySelectorAll('.shotpause')){const box=pause.closest('.loops');
    const say=()=>{pause.textContent=I18n.t(box.classList.contains('still')?'help.shot.play':'help.shot.pause');};say();
    pause.addEventListener('click',()=>{box.classList.toggle('still');say();});}
  document.getElementById('logo').innerHTML=UI.icon('logo');
  const ver=document.getElementById('ver');ver.innerHTML=`<i></i>v${S.version}`;ver.style.background='var(--surface)';
  // Chrome went to the section in the address before the words and the styles came in and moved it.
  document.getElementById(location.hash.slice(1))?.scrollIntoView();
})();
