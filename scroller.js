// Top bars that are wider than the screen scroll sideways, with arrow buttons
addEventListener('load', () => {
  const style = document.createElement('style');
  style.textContent = `.hscroll{display:flex!important;flex-wrap:nowrap!important;overflow-x:auto!important;scrollbar-width:none;min-width:0;max-width:100vw}
.hscroll>*{flex-shrink:0}.hscroll::-webkit-scrollbar{display:none}
.harrow{position:sticky;z-index:5;align-self:stretch;min-width:34px;background:#222d!important;color:#fff!important;border:0!important;font-size:18px;touch-action:manipulation}
.harrow[hidden]{display:none!important}
.section{max-width:calc(100vw - 16px);box-sizing:border-box}`;
  document.head.append(style);
  const bars = new Set([document.getElementById('undo')?.parentElement, ...document.querySelectorAll('header')].filter(Boolean));
  for (const bar of bars) {
    bar.classList.add('hscroll');
    const [left, right] = [['◀', -1, 'left'], ['▶', 1, 'right']].map(([text, dir, side]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = text; b.className = 'harrow'; b.style[side] = '0';
      b.setAttribute('aria-label', 'Scroll ' + side);
      b.onclick = e => { e.stopPropagation(); bar.scrollBy({ left: dir * bar.clientWidth * 0.6, behavior: 'smooth' }); };
      return b;
    });
    bar.prepend(left); bar.append(right);
    const update = () => {
      // measure without the arrows, so they only show when the buttons really do not fit
      const arrows = (left.hidden ? 0 : left.offsetWidth) + (right.hidden ? 0 : right.offsetWidth);
      const over = bar.scrollWidth - arrows > bar.clientWidth + 2;
      left.hidden = right.hidden = !over;
      left.disabled = bar.scrollLeft <= 1;
      right.disabled = bar.scrollLeft >= bar.scrollWidth - bar.clientWidth - 1;
      left.style.opacity = left.disabled ? '.35' : '1';
      right.style.opacity = right.disabled ? '.35' : '1';
    };
    bar.addEventListener('scroll', update);
    new ResizeObserver(update).observe(bar);
    setInterval(update, 1000); // buttons get added after the page loads
    update();
  }
});
