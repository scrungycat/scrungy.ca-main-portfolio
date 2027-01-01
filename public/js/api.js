// Talks to the Worker, and shows the visitor number
export let visits = null;

async function call(path, options) {
  const res = await fetch('/api/' + path, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'The server did not answer. Please try again.');
  return data;
}
export const loadState = () => call('state');
export const post = (path, body) => call(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

// Each browser counts once a day
export async function countVisit() {
  const today = new Date().toLocaleDateString('en-CA');
  let seen = null;
  try { seen = localStorage.getItem('counted'); } catch { /* storage blocked */ }
  if (seen === today) return;
  showCounter((await post('visit', {})).visits);
  try { localStorage.setItem('counted', today); } catch { /* storage blocked */ }
}

export function showCounter(n) {
  visits = n;
  const box = document.querySelector('.counter span'), digits = n === null ? '------' : String(n).padStart(6, '0');
  box.ariaLabel = n === null ? 'not available' : String(n);
  box.replaceChildren(...[...digits].map(d => Object.assign(document.createElement('i'), { textContent: d, ariaHidden: 'true' })));
}
