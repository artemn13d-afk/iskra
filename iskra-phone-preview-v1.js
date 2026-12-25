/* Iskra's opt-in mobile layout preview. Exclusively loaded by the isolated labs.
 * No spoofing of DPR, deviceMemory, user agent, input events, GPU or physical hardware.
 */
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  const emulatePhone = params.get('phonePreview') === '1';
  const displayPreview = params.get('displayPreview') === '1';
  if (!emulatePhone && !displayPreview) return;
  const nativeMatchMedia = window.matchMedia.bind(window);
  const realCoarse = nativeMatchMedia('(pointer: coarse)').matches;
  const rewrite = query => String(query)
    .replace(/\(\s*(?:any-)?pointer\s*:\s*(coarse|fine|none)\s*\)/gi,
      (_, value) => value.toLowerCase() === 'coarse' ? '(min-width: 0px)' : '(max-width: 0px)')
    .replace(/\(\s*(?:any-)?hover\s*:\s*(hover|none)\s*\)/gi,
      (_, value) => value.toLowerCase() === 'none' ? '(min-width: 0px)' : '(max-width: 0px)');
  if (emulatePhone) window.matchMedia = query => nativeMatchMedia(rewrite(query));

  // CSS and JS must agree: the native game uses combined pointer/viewport queries.
  // Change only media conditions in this test document; nothing in production.
  let patchedMedia = 0, patchedSafe = 0;
  const safeVars = value => value.replace(/env\(safe-area-inset-(top|right|bottom|left)(?:\s*,\s*[^)]*)?\)/gi, 'var(--display-safe-$1, 0px)');
  function applyRules(rules) {
    for (const rule of rules) {
      if (emulatePhone && rule.media && typeof rule.media.mediaText === 'string') {
        const old = rule.media.mediaText;
        const next = rewrite(old);
        if (next !== old) {
          try { rule.media.mediaText = next; patchedMedia++; } catch (_) {}
        }
      }
      if (displayPreview && rule.style) {
        const names = Array.from({length:rule.style.length},(_,i)=>rule.style.item(i));
        for(const name of names) {
          const old=rule.style.getPropertyValue(name), next=safeVars(old);
          if(next!==old) {
            try { rule.style.setProperty(name,next,rule.style.getPropertyPriority(name));patchedSafe++; } catch (_) {}
          }
        }
      }
      if (rule.cssRules) applyRules(rule.cssRules);
    }
  }
  function applyStyles() {
    for (const sheet of document.styleSheets) {
      try { applyRules(sheet.cssRules); } catch (_) {}
    }
  }
  // Existing rules are available before DOMContentLoaded; watch styles inserted later.
  let scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    queueMicrotask(() => { scheduled = false; applyStyles(); });
  }
  const observer = new MutationObserver(records => {
    for (const record of records) {
      const t = record.target;
      if (t instanceof HTMLStyleElement || t.parentElement instanceof HTMLStyleElement) {
        schedule(); return;
      }
      for (const node of record.addedNodes) {
        if (node instanceof HTMLStyleElement || node instanceof HTMLLinkElement ||
            (node instanceof Element && node.querySelector('style,link[rel=stylesheet]'))) {
          schedule(); return;
        }
      }
    }
  });
  observer.observe(document.documentElement, {subtree:true, childList:true, characterData:true});
  document.addEventListener('DOMContentLoaded', () => {
    applyStyles();
    // Do not observe gameplay DOM mutations while profiling. Runtime CSS, if
    // inserted into the head, still gets the same preview conditions.
    observer.disconnect();
    if (document.head) observer.observe(document.head, {subtree:true, childList:true, characterData:true});
  }, {once:true});
  window.addEventListener('load', applyStyles, {once:true});
  Object.defineProperty(window, 'iskraPhonePreview', {value: Object.freeze({
    enabled: emulatePhone, displayPreview, realCoarse, get patchedMedia() { return patchedMedia; }, get patchedSafe() {return patchedSafe;}
  }), configurable: false});
})();
