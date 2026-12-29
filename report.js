import * as store from './store.js';
const REASONS = ['Child safety', 'Threat or violence', 'Self-harm or suicide', 'Sexual content', 'Gore build', 'Fetish build', 'Hate or harassment', 'Personal information', 'Scam or cheating', 'Other'];
export function openReport({ game = null, uid = null, name = null, chat = '' }) {
  const d = document.createElement('dialog');
  d.style.cssText = 'border:0;border-radius:8px;width:min(320px,90vw)';
  d.innerHTML = '<h3></h3><select style="width:100%"></select><textarea maxlength="500" rows="4" style="width:100%" placeholder="What happened?"></textarea><p>If someone is in immediate danger, contact local emergency services.</p><button>Send report</button> <button>Cancel</button>';
  d.querySelector('h3').textContent = 'Report ' + (name || 'this game');
  const [select, text] = [d.querySelector('select'), d.querySelector('textarea')], [send, cancel] = d.querySelectorAll('button');
  for (const r of REASONS) select.add(new Option(r, r));
  text.onkeydown = e => e.stopPropagation();
  cancel.onclick = () => d.remove();
  send.onclick = async () => {
    send.disabled = true;
    const details = (text.value + (chat ? '\n--- recent chat ---\n' + chat : '')).slice(0, 3000);
    try { await store.report({ game, target: uid, target_name: name, reason: select.value, details }); d.innerHTML = '<p>Report sent. Thank you.</p>'; setTimeout(() => d.remove(), 1500); }
    catch (e) { send.disabled = false; alert(e.message); }
  };
  document.body.append(d); d.showModal();
}
