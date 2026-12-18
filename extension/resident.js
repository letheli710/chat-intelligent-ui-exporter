// Loaded just before fast-content.js by the manifest's content_scripts: the panel stays on the page
// (buttons beside the input box, the sidebar closed) instead of opening as it does when injected by hand.
globalThis.ChatExportResident = true;

// The accent color ChatGPT shows (设置 → 个性化 → 强调色) is --color-accent on the page's root. It is
// kept, one for the light page and one for the dark, so the toolbar panel can use it on any tab
// (跟 ChatGPT 强调色, settings.js). Read now and whenever the root's class or style changes (a new
// accent, the theme switched); written only when it differs. None shown: that theme's is removed.
(() => {
  const area = (() => { try { return chrome.storage?.local || null; } catch { return null; } })();
  const key = globalThis.ChatExportSettings?.accentKey;
  if (!area || !key) return;
  const root = document.documentElement;
  let last = null;
  const read = async () => {
    const color = getComputedStyle(root).getPropertyValue('--color-accent').trim();
    const theme = root.classList.contains('dark') ? 'dark' : 'light';
    if (`${theme}:${color}` === last) return;
    last = `${theme}:${color}`;
    try {
      const kept = (await area.get(key))?.[key] || {};
      if ((kept[theme] || '') === color) return;
      const next = { ...kept };
      if (/^#[0-9a-f]{3,8}$|^rgba?\(/i.test(color)) next[theme] = color; else delete next[theme];
      await area.set({ [key]: next });
    } catch {}
  };
  read();
  new MutationObserver(read).observe(root, { attributes: true, attributeFilter: ['class', 'style', 'data-accent-source'] });
})();
