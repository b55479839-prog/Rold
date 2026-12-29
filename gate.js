// first visit: confirm, then paste the Discord invite. A speed bump, not real bot protection.
(() => {
  try { if (localStorage.getItem('rold-gate')) return; } catch { return; }
  const LINK = 'https://discord.gg/dV9F4CwExf';
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0;z-index:100000;background:#000;color:#fff;display:flex;align-items:center;justify-content:center;font:18px "Source Sans 3",sans-serif;text-align:center';
  document.documentElement.append(box);
  function step(title, extra, placeholder, ok, next) {
    box.innerHTML = '<form style="width:min(320px,85vw);background:#168a43;padding:20px"><h2></h2><div></div><input autocomplete="off" autocapitalize="off" style="width:100%;box-sizing:border-box;padding:10px;font:inherit"><p></p><button style="padding:8px 20px;font:inherit">Continue</button></form>';
    box.querySelector('h2').textContent = title;
    box.querySelector('div').innerHTML = extra;
    const input = box.querySelector('input'); input.placeholder = placeholder; input.onkeydown = e => e.stopPropagation();
    box.querySelector('form').onsubmit = e => { e.preventDefault(); if (ok(input.value.trim())) next(); else box.querySelector('p').textContent = 'That is not right, try again.'; };
  }
  step('Type: Confirm to Confirm your Real', '', 'Confirm', v => v.toLowerCase() === 'confirm', () =>
    step('Paste the discord link to play:', `<p>its <a href="${LINK}" target="_blank" rel="noopener" style="color:#fff">${LINK}</a></p>`, 'Paste it here', v => v.replace(/\/$/, '') === LINK,
      () => { localStorage.setItem('rold-gate', '1'); box.remove(); }));
})();
