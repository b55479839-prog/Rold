// Top right pop ups: friend requests and game invites, with Accept and Decline
import * as store from './store.js';
const box = document.createElement('div');
box.style.cssText = 'position:fixed;top:56px;right:8px;z-index:800;display:flex;flex-direction:column;gap:8px;width:min(260px,80vw)';
document.body.append(box);
const shown = new Set();
function card(key, text, accept, decline) {
  if (shown.has(key)) return;
  shown.add(key);
  const d = document.createElement('div'), p = document.createElement('div');
  d.style.cssText = 'background:#fff;color:#191919;border-left:5px solid #168a43;border-radius:4px;box-shadow:0 3px 12px #0006;padding:10px';
  p.textContent = text; d.append(p);
  for (const [label, color, fn] of [['Accept', '#02b757', accept], ['Decline', '#777', decline]]) {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = `background:${color};color:#fff;border:0;border-radius:3px;padding:6px 14px;margin:8px 8px 0 0`;
    b.onclick = async () => { try { await fn(); d.remove(); } catch (e) { alert(e.message); } };
    d.append(b);
  }
  box.append(d);
}
async function check() {
  if (!store.online || document.visibilityState !== 'visible') return;
  for (const f of (await store.people(null)).filter(p => p.rel === 'incoming'))
    card('f' + f.uid, f.name + ' added you as a friend', () => store.friend(f.uid, 'accept'), () => store.friend(f.uid, 'remove'));
  for (const i of await store.invites().catch(() => []))
    card('i' + i.id, i.sender_name + ' invited you to ' + i.game_title,
      async () => { await store.dropInvite(i.id); location.href = 'editor.html?play=' + encodeURIComponent(i.game); }, () => store.dropInvite(i.id));
}
const run = () => check().catch(e => console.warn(e));
run(); setInterval(run, 8000);

// pick which friend to invite to a game
export async function inviteFriends(game, title) {
  const friends = (await store.people(null)).filter(p => p.rel === 'friend');
  const d = document.createElement('dialog');
  d.style.cssText = 'border:0;border-radius:6px;width:min(300px,90vw)';
  const h = document.createElement('h3');
  h.textContent = friends.length ? 'Invite friends' : 'Add some friends first';
  d.append(h);
  for (const f of friends) {
    const b = document.createElement('button');
    b.textContent = 'Invite ' + f.name;
    b.style.cssText = 'display:block;width:100%;margin:4px 0;padding:8px';
    b.onclick = async () => { try { await store.invite(f.uid, game, title); b.textContent = 'Invited ' + f.name; b.disabled = true; } catch (e) { alert(e.message); } };
    d.append(b);
  }
  const close = document.createElement('button');
  close.textContent = 'Close'; close.onclick = () => d.remove(); d.append(close);
  document.body.append(d); d.showModal();
}
