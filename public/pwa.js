// Saves the latest scorecard on the phone and shows it when offline.
const ids = ['name', 'score', 'sub', 'over', 'feed'];
const el = (id) => document.getElementById(id);

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');

if (!navigator.onLine) {
  // Only the scorecard is saved, so say why the other lists are empty.
  for (const id of ['board', 'chat']) el(id).innerHTML = '<li class="note">Offline. Connect to the internet to see this.</li>';
  try {
    const saved = JSON.parse(localStorage.getItem('scorecard'));
    if (saved) {
      ids.forEach((id) => (el(id).innerHTML = saved[id]));
      el('sub').textContent = 'Offline. Last saved: ' + saved.sub;
    }
  } catch {}
}

new MutationObserver(() => {
   if (!navigator.onLine || !el('sub').textContent.startsWith('Innings')) return;
  try {
    const card = Object.fromEntries(ids.map((id) => [id, el(id).innerHTML]));
    localStorage.setItem('scorecard', JSON.stringify(card));
  } catch {}
}).observe(document.body, { childList: true, subtree: true });

addEventListener('online', () => location.reload());
