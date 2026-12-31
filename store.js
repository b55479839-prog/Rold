const cfg = window.ROLD_CONFIG || {};
export const online = !!(cfg.url && cfg.key);
let sb = null;
async function client() {
  if (!sb) {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    sb = createClient(cfg.url, cfg.key);
  }
  return sb;
}
async function userId() {
  const c = await client();
  let { data: { session } } = await c.auth.getSession();
  if (!session) {
    const r = await c.auth.signInAnonymously();
    if (r.error) throw r.error;
    session = r.data.session;
  }
  return session.user.id;
}
const local = () => { try { return JSON.parse(localStorage.getItem('rold-games')) || []; } catch { return []; } };
// guests get a fixed number; only signed-up accounts have a chosen name
export function username() {
  if (online && !localStorage.getItem('rold-account')) {
    let g = localStorage.getItem('rold-guest');
    if (!g) { g = 'Guest' + Math.floor(1000000 + Math.random() * 9000000); localStorage.setItem('rold-guest', g); }
    return g;
  }
  let n = localStorage.getItem('rold-name');
  if (!n) { n = 'Player' + Math.floor(1000 + Math.random() * 9000); localStorage.setItem('rold-name', n); }
  return n;
}
export async function listGames() {
  if (!online) return local();
  const { data, error } = await (await client()).from('games').select('id,title,author').order('created_at', { ascending: false }).limit(60);
  if (error) throw error;
  return data;
}
export async function getGame(id) {
  if (!online) return local().find(g => g.id === id);
  const { data, error } = await (await client()).from('games').select('*').eq('id', id).single();
  if (error) throw error;
  return data;
}
export async function publish(id, title, parts, lighting) {
  const row = { title, author: username(), data: { parts, lighting } };
  if (!online) {
    const all = local(); let g = all.find(x => x.id === id);
    if (g) Object.assign(g, row); else all.unshift(g = { id: crypto.randomUUID(), ...row });
    localStorage.setItem('rold-games', JSON.stringify(all));
    return g.id;
  }
  await userId();
  const t = (await client()).from('games');
  if (id) {
    const { data, error } = await t.update(row).eq('id', id).select('id');
    if (error) throw error;
    if (data.length) return id; // otherwise it's someone else's game: publish a copy
  }
  const { data, error } = await (await client()).from('games').insert(row).select('id').single();
  if (error) throw error;
  return data.id;
}
// Multiplayer room: send(state) goes to everyone else in the same game.
export async function joinRoom(game, onState, onLeave, onStatus = () => {}) {
  if (!online) { // tabs in the same browser only
    const ch = new BroadcastChannel('rold-' + game);
    ch.onmessage = e => e.data.bye ? onLeave(e.data.id) : onState(e.data);
    return { send: s => ch.postMessage(s), leave: id => ch.postMessage({ id, bye: true }) };
  }
  const c = await client();
  const ch = c.channel('game:' + game);
  let ready = false;
  ch.on('broadcast', { event: 's' }, m => onState(m.payload))
    .on('broadcast', { event: 'bye' }, m => onLeave(m.payload.id))
    .subscribe((status, error) => { ready = status === 'SUBSCRIBED'; onStatus(status, error); });
  return {
    send: s => ready && ch.send({ type: 'broadcast', event: 's', payload: s }),
    leave: id => ready && ch.send({ type: 'broadcast', event: 'bye', payload: { id } })
  };
}

const ok = r => { if (r.error) throw r.error; return r.data; };
export const myId = () => online ? userId() : Promise.resolve(null);
export async function builders() {
  if (!online) return [];
  return ok(await (await client()).from('builders').select('uid')).map(r => r.uid);
}
export async function beat(game) {
  if (!online) return null;
  await userId();
  return ok(await (await client()).rpc('beat', { p_name: username(), p_game: game }));
}
export async function admin(key, action, target = null, days = null) {
  return ok(await (await client()).rpc('admin', { p_key: key, p_action: action, p_target: target, p_days: days }));
}
export async function profile(game) {
  const c = await client();
  const votes = ok(await c.from('votes').select('uid,liked,quality,tier').eq('game', game));
  const comments = ok(await c.from('comments').select('id,uid,author,body').eq('game', game).order('created_at', { ascending: false }).limit(100));
  return { votes, comments };
}
export async function vote(game, change) {
  const uid = await userId();
  ok(await (await client()).from('votes').upsert({ game, uid, ...change }, { onConflict: 'game,uid' }));
}
export async function comment(game, body) {
  await userId();
  ok(await (await client()).from('comments').insert({ game, body, author: username() }));
}
export async function people(q = null) {
  if (!online) return [];
  await userId();
  return ok(await (await client()).rpc('people', { p_q: q }));
}
export async function friend(target, action) {
  await userId();
  ok(await (await client()).rpc('friend', { p_target: target, p_action: action }));
}
export async function ratings(ids) {
  if (!online || !ids.length) return [];
  return ok(await (await client()).from('votes').select('game,liked,tier').in('game', ids));
}
export async function messages() {
  if (!online) return [];
  await userId();
  return ok(await (await client()).from('messages').select('*').order('created_at', { ascending: false }).limit(200));
}
export async function sendMessage(recipient, body) {
  await userId();
  ok(await (await client()).from('messages').insert({ recipient, body, sender_name: username() }));
}
export async function gamesBy(owner) {
  if (!online) return [];
  return ok(await (await client()).from('games').select('id,title').eq('owner', owner));
}
export async function saveAvatar(colors) {
  if (!online) return;
  const uid = await userId();
  ok(await (await client()).from('avatars').upsert({ uid, colors }));
}
export async function avatars(ids) {
  if (!online || !ids.length) return {};
  const rows = ok(await (await client()).from('avatars').select('uid,colors').in('uid', ids));
  return Object.fromEntries(rows.map(r => [r.uid, r.colors]));
}
const call = async (fn, args) => { await userId(); return ok(await (await client()).rpc(fn, args)); };
export const claimDaily = () => call('claim_daily');
export const buy = item => call('buy', { p_item: item });
export const wear = item => call('wear', { p_item: item });
export const giveRolds = (key, target, amount) => call('give_rolds', { p_key: key, p_target: target, p_amount: amount });
export async function wallet() {
  const uid = await userId(), c = await client();
  const w = ok(await c.from('wallets').select('rolds,streak,last').eq('uid', uid).maybeSingle());
  const items = ok(await c.from('owned').select('item').eq('uid', uid)).map(r => r.item);
  return { rolds: w?.rolds || 0, streak: w?.streak || 0, last: w?.last, items };
}
export async function hats(ids) {
  if (!online || !ids.length) return {};
  const rows = ok(await (await client()).from('avatars').select('uid,hat,hat_pos').in('uid', ids));
  return Object.fromEntries(rows.map(r => [r.uid, { id: r.hat, pos: r.hat_pos }]));
}
export async function saveHatPos(pos) {
  const uid = await userId();
  ok(await (await client()).from('avatars').update({ hat_pos: pos }).eq('uid', uid));
}
export async function report(row) {
  await userId();
  ok(await (await client()).from('reports').insert(row));
}
export const reports = (key, done = null) => call('admin_reports', { p_key: key, p_done: done });
export const deleteGame = (id, key = null) => call('delete_game', { p_id: String(id), p_key: key });

// ---- accounts: your name + a password. The "email" is made from the name and never receives mail ----
async function loginId(name) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(name.trim().toLowerCase()));
  return 'u' + [...new Uint8Array(hash)].slice(0, 20).map(b => b.toString(16).padStart(2, '0')).join('') + '@users.rold-three.vercel.app';
}
const taken = e => /already|registered|exists/i.test(e.message) ? new Error('That name already has an account') : e;
export async function account() {
  const { data: { session } } = await (await client()).auth.getSession();
  const user = session && !session.user.is_anonymous ? session.user : null;
  if (user) { localStorage.setItem('rold-account', '1'); if (user.user_metadata?.name) localStorage.setItem('rold-name', user.user_metadata.name); }
  else localStorage.removeItem('rold-account');
  return user;
}
export async function signUp(password, name) {
  name = name.trim().slice(0, 20);
  if (!name || /^guest/i.test(name)) throw new Error('Pick a name that does not start with Guest');
  await userId(); // upgrades the current guest, so Rolds, items and games stay
  const c = await client(), first = await c.auth.updateUser({ email: await loginId(name), data: { name } });
  if (first.error) throw taken(first.error);
  const second = await c.auth.updateUser({ password });
  if (second.error) throw new Error('Password was not saved: ' + second.error.message);
  await c.auth.refreshSession();
  localStorage.setItem('rold-name', name); localStorage.setItem('rold-account', '1');
}
const reserved = name => name.trim().toLowerCase() === 'owner';
export async function signIn(name, password) {
  if (reserved(name)) throw new Error('This account cannot be logged into');
  const r = await (await client()).auth.signInWithPassword({ email: await loginId(name), password });
  if (r.error) throw new Error(/invalid login/i.test(r.error.message) ? 'Wrong name or password' : 'Log in failed: ' + r.error.message);
  localStorage.setItem('rold-name', r.data.user.user_metadata?.name || name.trim());
  localStorage.setItem('rold-account', '1');
}
export async function renameAccount(name) {
  if (!(await account())) throw new Error('Sign up to choose a name');
  if (/^guest/i.test(name)) throw new Error('That name is reserved');
  if (reserved(name)) throw new Error('That name is reserved');
  if (!(await account())) return;
  const r = await (await client()).auth.updateUser({ email: await loginId(name), data: { name } });
  if (r.error) throw taken(r.error);
}
export async function signOut() {
  await (await client()).auth.signOut();
  for (const k of ['rold-account', 'rold-name', 'rold-hat', 'rold-hat-pos']) localStorage.removeItem(k);
}
export const resetPassword = (key, name, password) => call('admin_reset_password', { p_key: key, p_name: name, p_password: password });
export async function bio(uid) {
  return ok(await (await client()).from('avatars').select('bio').eq('uid', uid).maybeSingle())?.bio || '';
}
export async function saveBio(text) {
  const uid = await userId();
  ok(await (await client()).from('avatars').update({ bio: text }).eq('uid', uid));
}
export const flagSpam = () => call('flag_spam');

// ---- search, dashboard, invites, forum ----
const db = async () => client();
export async function allGames() {
  if (!online) return [];
  return ok(await (await db()).from('games').select('id,title,author,owner,created_at,info:data->lighting').order('created_at', { ascending: false }).limit(200));
}
export async function invite(recipient, game, title) {
  const uid = await userId(), c = await db();
  await c.from('invites').delete().eq('sender', uid).eq('recipient', recipient);
  ok(await c.from('invites').insert({ recipient, game: String(game), game_title: String(title).slice(0, 60), sender_name: username() }));
}
export async function invites() {
  const uid = await userId();
  return ok(await (await db()).from('invites').select('*').eq('recipient', uid).gte('created_at', new Date(Date.now() - 6e5).toISOString()));
}
export async function dropInvite(id) { ok(await (await db()).from('invites').delete().eq('id', id)); }
export async function posts() { await userId(); return ok(await (await db()).from('posts').select('*').order('created_at', { ascending: false }).limit(200)); }
export async function addPost(row) { await userId(); ok(await (await db()).from('posts').insert({ ...row, name: username() })); }
export const reviewPosts = (key, id = null, approve = null) => call('review_posts', { p_key: key, p_id: id, p_approve: approve });
