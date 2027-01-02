// Opening, closing, stacking and dragging the windows
import { fx } from './effects.js';

const wins = [...document.querySelectorAll('.win')], phone = matchMedia('(max-width:860px)');
let z = 5;

function raise(win) {
  for (const w of wins) w.classList.toggle('top', w === win);
  win.style.zIndex = ++z % 900; // stays under the taskbar
}

export function openWindow(id) {
  const win = document.getElementById(id);
  win.hidden = false;
  win.dataset.opened = ''; // the terminal starts closed on small screens, see portal.css
  raise(win);
  if (phone.matches) win.scrollIntoView({ block: 'start', behavior: fx ? 'smooth' : 'auto' });
  else if (id === 'terminal') document.getElementById('cmd').focus();
  win.dispatchEvent(new Event('opened'));
}

for (const b of document.querySelectorAll('[data-open]')) b.addEventListener('click', () => openWindow(b.dataset.open));

for (const win of wins) {
  const bar = win.querySelector('.bar');
  win.addEventListener('pointerdown', () => raise(win));
  bar.querySelector('button').onclick = () => { win.hidden = true; };
  bar.addEventListener('pointerdown', e => {
    if (phone.matches || e.target.closest('button')) return;
    const r = win.getBoundingClientRect(), desk = win.offsetParent.getBoundingClientRect();
    const dx = e.clientX - r.left, dy = e.clientY - r.top;
    const move = e => {
      win.style.right = 'auto';
      win.style.left = Math.min(Math.max(e.clientX - dx, 60 - r.width), innerWidth - 60) - desk.left + 'px';
      win.style.top = Math.min(Math.max(e.clientY - dy, 0), innerHeight - 100) - desk.top + 'px';
    };
    bar.setPointerCapture(e.pointerId);
    bar.addEventListener('pointermove', move);
    bar.addEventListener('lostpointercapture', () => bar.removeEventListener('pointermove', move), { once: true });
  });
}

// Escape hides an open project card until the pointer or focus moves to another one
const top8 = document.querySelector('.top8');
addEventListener('keydown', e => { if (e.key === 'Escape') top8.classList.add('shut'); });
for (const li of top8.children) for (const on of ['pointerenter', 'focusin']) li.addEventListener(on, () => top8.classList.remove('shut'));