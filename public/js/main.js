import './letters.js';
import './grid.js';
import './windows.js';
import './screensaver.js';
import './terminal.js';
import { loadState, countVisit, showCounter } from './api.js';
import { introDone } from './intro.js';
import { setupGuestbook, showToast } from './guestbook.js';

// A second copy of the marquee text makes the loop seamless
const text = document.querySelector('.marquee span'), copy = text.cloneNode(true);
copy.ariaHidden = 'true';
text.after(copy);

const clock = document.getElementById('clock');
const tick = () => { clock.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); };
tick();
setInterval(tick, 10000);

showCounter(null);
try {
  const state = await loadState();
  setupGuestbook(state);
  showCounter(state.visits);
  countVisit().catch(() => {}); // keeps showing the loaded number if counting fails
  await introDone;
  setTimeout(showToast, 1500);
} catch {
  setupGuestbook(null);
}
