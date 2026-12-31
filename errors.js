// Shows what broke in a red bar, so it can be screenshotted on a phone
(() => {
  const show = text => {
    let bar = document.getElementById('errbar');
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'errbar';
      bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:200000;background:#c0392b;color:#fff;font:13px sans-serif;padding:8px;max-height:30vh;overflow:auto';
      bar.onclick = () => bar.remove();
      document.documentElement.append(bar);
    }
    const line = document.createElement('div'); line.textContent = text; bar.append(line);
  };
  addEventListener('error', e => {
    const t = e.target;
    if (t && t !== window) { if (t.tagName === 'SCRIPT') show('Could not load ' + t.src); return; }
    show('Error: ' + e.message + ' (' + String(e.filename).split('/').pop() + ':' + e.lineno + ')');
  }, true);
  addEventListener('unhandledrejection', e => show('Error: ' + (e.reason?.message || e.reason)));
})();
