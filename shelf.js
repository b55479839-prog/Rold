// Favorites and recently played, saved on this device
import * as store from './store.js';
const read = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const id = new URLSearchParams(location.search).get('id'), play = document.getElementById('play');
if (play && id) { // game page
  play.addEventListener('click', () => write('rold-recent', [id, ...read('rold-recent').filter(x => x !== id)].slice(0, 8)));
  const fav = document.createElement('button');
  const label = () => fav.textContent = read('rold-fav').includes(id) ? 'Remove favorite' : 'Add to favorites';
  fav.onclick = () => { const list = read('rold-fav'); write('rold-fav', list.includes(id) ? list.filter(x => x !== id) : [id, ...list]); label(); };
  label(); play.after(fav);
}
const games = document.getElementById('games');
if (games) { // home page
  const show = async () => {
    const all = await store.listGames(), heading = games.previousElementSibling;
    for (const old of document.querySelectorAll('.shelf')) old.remove();
    for (const [title, key] of [['Favorites', 'rold-fav'], ['Recently played', 'rold-recent']]) {
      const list = read(key).map(x => all.find(g => String(g.id) === x)).filter(Boolean);
      if (!list.length) continue;
      const h = document.createElement('h2'), row = document.createElement('div');
      h.textContent = title; h.className = row.className = 'shelf t-home';
      row.style.cssText = 'display:flex;gap:10px;overflow-x:auto;padding-bottom:6px';
      for (const g of list) {
        const a = document.createElement('a'), pic = document.createElement('div'), name = document.createElement('div');
        a.href = 'game.html?id=' + encodeURIComponent(g.id);
        a.style.cssText = 'flex:0 0 140px;background:#fff;border-radius:3px;box-shadow:0 1px 4px #0003;text-decoration:none;color:#191919;overflow:hidden';
        pic.style.cssText = 'aspect-ratio:16/9;background:#afd3e0 center/cover';
        name.textContent = g.title; name.style.cssText = 'padding:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
        a.append(pic, name); row.append(a);
        store.getGame(g.id).then(full => { const t = full?.data?.lighting?.thumb; if (/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(t)) pic.style.backgroundImage = `url(${t})`; }).catch(() => {});
      }
      heading.before(h, row);
    }
  };
  show().catch(e => console.warn(e));
  addEventListener('pageshow', e => { if (e.persisted) show().catch(e => console.warn(e)); });
}
