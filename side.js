// Sidebar icons (drawn here) and the Home / Avatar / Friends tabs
const icon = d => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const nav = document.querySelector('nav');
const items = [
  ['Home', '#home', 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10'],
  ['Profile', '#mine', 'M12 12a4 4 0 100-8 4 4 0 000 8zM5 21c0-4 3-6 7-6s7 2 7 6'],
  ['Messages', 'profile.html', 'M4 4h16v12H9l-5 4zM8 8h8M8 12h5'],
  ['Friends', '#friends', 'M9 11a3.500 3.500 0 100-7 3.500 3.500 0 000 7zM2 20c0-4 3-6 7-6s7 2 7 6M16 4a3.500 3.500 0 010 7M18 14c3 .600 4 3 4 6'],
  ['Avatar', '#avatar', 'M9 3h6v5H9zM6 10h12v7H6zM3 10v7M21 10v7M9 17v4M15 17v4'],
  ['Catalog', 'catalog.html', 'M5 8h14l-1 13H6zM9 8a3 3 0 016 0'],
  ['Search', 'search.html', 'M10 17a7 7 0 100-14 7 7 0 000 14zM15 15l6 6'],
  ['Dashboard', 'dashboard.html', 'M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z'],
  ['Javaaa Forums', 'forum.html', 'M3 5h13v9H9l-4 4v-4H3zM16 9h5v8h-2v3l-3-3h-5'],
  ['Create', 'editor.html', 'M4 20l4-1L20 7l-3-3L5 16zM14 7l3 3'],
  ['What’s new', '#news', 'M3 10v4h4l9 5V5l-9 5zM19 9v6'],
  ['Admin', 'admin.html', 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z']
];
const links = items.map(([text, href, d]) => {
  // keep existing links so their click handlers still work
  let a = href === '#mine' ? document.getElementById('mine')
    : href === '#news' ? [...nav.querySelectorAll('a')].find(x => x.textContent.startsWith('What'))
    : nav.querySelector(`a[href="${href === '#home' ? './' : href}"]`);
  if (!a) { a = document.createElement('a'); a.href = href; }
  if (href === '#home') a.href = '#home';
  a.innerHTML = icon(d) + '<span>' + text + '</span>';
  return a;
});
const get = document.createElement('a');
get.href = 'catalog.html'; get.className = 'get'; get.textContent = 'Get Rolds';
const me = document.getElementById('me');
me.after(...links);
nav.append(get); // account buttons sit above this
const tab = () => {
  const t = ['#avatar', '#friends'].includes(location.hash) ? location.hash.slice(1) : 'home';
  document.body.dataset.tab = t;
};
addEventListener('hashchange', tab); tab();
