// The pipes screensaver. Starts after ten idle minutes, unless effects are off. Any click or key closes it
import { fx } from './effects.js';
import { introOn } from './intro.js';

const IDLE = 10 * 60 * 1000; // ten minutes, in milliseconds
const COLORS = ['#ea72c8', '#7fdcb4', '#8299ee', '#a77be0'], DIRECTIONS = [[.87, .5], [-.87, .5], [0, -1]];
const el = document.getElementById('saver'), canvas = el.querySelector('canvas'), x = canvas.getContext('2d');
const rand = n => Math.random() * n;
let w, h, unit, pipes, drawn, frameId = 0, idle = 0, started = 0;

export const saverOn = () => !el.hidden;

function joint(p) {
  const r = unit * .42, shine = x.createRadialGradient(p.x - r * .35, p.y - r * .35, r * .1, p.x, p.y, r);
  shine.addColorStop(0, '#fff'); shine.addColorStop(.35, p.color); shine.addColorStop(1, '#1d1b30');
  x.fillStyle = shine;
  x.beginPath(); x.arc(p.x, p.y, r, 0, 7); x.fill();
}
function newPipe(i) {
  const p = { x: rand(w), y: rand(h), color: COLORS[i % 4], dir: rand(3) | 0, sign: rand(1) < .5 ? 1 : -1 };
  joint(p);
  return p;
}
function reset() {
  x.fillStyle = '#05040b';
  x.fillRect(0, 0, w, h);
  drawn = 0;
  pipes = [0, 1, 2, 3].map(newPipe);
}
function grow() {
  pipes.forEach((p, i) => {
    if (rand(1) < .28) { joint(p); p.dir = (p.dir + 1 + (rand(2) | 0)) % 3; p.sign = rand(1) < .5 ? 1 : -1; }
    const nx = p.x + DIRECTIONS[p.dir][0] * unit * p.sign, ny = p.y + DIRECTIONS[p.dir][1] * unit * p.sign;
    // Dark edge, colour, then a highlight
    for (const [width, color, shift] of [[.5, '#1d1b30', 0], [.42, p.color, 0], [.1, 'rgba(255,255,255,.65)', -.09 * unit]]) {
      x.strokeStyle = color; x.lineWidth = unit * width;
      x.beginPath(); x.moveTo(p.x + shift, p.y + shift); x.lineTo(nx + shift, ny + shift); x.stroke();
    }
    p.x = nx; p.y = ny;
    if (nx < -unit || ny < -unit || nx > w + unit || ny > h + unit) pipes[i] = newPipe(i + (rand(4) | 0));
  });
  if (++drawn > 420) reset();
}

export function playSaver() {
  if (saverOn()) return;
  el.hidden = false;
  started = performance.now();
  w = innerWidth; h = innerHeight;
  const d = Math.min(devicePixelRatio || 1, 2);
  canvas.width = w * d; canvas.height = h * d;
  x.setTransform(d, 0, 0, d, 0, 0);
  unit = Math.max(Math.min(w, h) / 20, 24);
  reset();
  let last = 0;
  const loop = now => { if (now - last > 50) { last = now; grow(); } frameId = requestAnimationFrame(loop); };
  frameId = requestAnimationFrame(loop);
}
function stop() { cancelAnimationFrame(frameId); el.hidden = true; }

function wake() {
  clearTimeout(idle);
  idle = setTimeout(() => { if (fx && !introOn() && !document.hidden) playSaver(); wake(); }, IDLE);
}
for (const type of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(type, wake, { passive: true });
document.addEventListener('visibilitychange', wake); // time spent in another tab doesn't count
wake();
el.onclick = stop;
addEventListener('resize', stop);
addEventListener('keydown', e => {
  if (saverOn() && performance.now() - started > 300) { e.preventDefault(); stop(); }
}, true);
