// The moving grid: a floor and a fainter ceiling that meet at the horizon
import { fx, onFxChange } from './effects.js';
import { saverOn } from './screensaver.js';

const canvas = document.getElementById('grid'), g = canvas.getContext('2d');
const HORIZON = .56; // share of the screen height
let W, H, lean = 0, target = 0, t = 0, last = 0, queued = false;

function plane(dir) {
  const hy = H * HORIZON, depth = dir > 0 ? H - hy : hy, vx = W / 2 + lean * 50, gap = Math.max(W / 9, 90);
  const X = (n, z) => vx + n * gap / z, Y = z => hy + dir * depth / z;
  const fade = g.createLinearGradient(0, hy, 0, hy + dir * depth);
  fade.addColorStop(0, 'rgba(234,114,200,0)');
  fade.addColorStop(.07, 'rgba(167,123,224,0)');
  fade.addColorStop(.25, 'rgba(167,123,224,.5)');
  fade.addColorStop(1, 'rgba(130,153,238,.8)');
  g.strokeStyle = fade;
  g.globalAlpha = dir > 0 ? 1 : .35;
  g.lineWidth = 1.3;
  g.beginPath();
  for (let n = -60; n <= 60; n++) { g.moveTo(X(n, 40), Y(40)); g.lineTo(X(n, 1), Y(1)); }
  for (let k = 1; k < 26; k++) {
    const z = 1 + (k - t % 1) * .55;
    g.moveTo(0, Y(z)); g.lineTo(W, Y(z));
  }
  g.stroke();
  g.globalAlpha = 1;
}

function draw() {
  const hy = H * HORIZON, sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#131125');
  sky.addColorStop(HORIZON, '#3b2a5c');
  sky.addColorStop(HORIZON + .01, '#1d1b38');
  sky.addColorStop(1, '#131125');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(W / 2, hy, 0, W / 2, hy, W * .55);
  glow.addColorStop(0, 'rgba(234,114,200,.34)');
  glow.addColorStop(1, 'rgba(234,114,200,0)');
  g.save();
  g.translate(0, hy); g.scale(1, .35); g.translate(0, -hy);
  g.fillStyle = glow;
  g.fillRect(0, hy - W, W, W * 2);
  g.restore();
  plane(1);
  plane(-1);
  const line = g.createLinearGradient(0, 0, W, 0);
  ['transparent', '#7fdcb4', '#eeecf9', '#7fdcb4', 'transparent'].forEach((c, i) => line.addColorStop(i / 4, c));
  g.fillStyle = line;
  g.fillRect(0, hy - 1, W, 2);
}

function size() {
  const d = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  canvas.width = W * d; canvas.height = H * d;
  g.setTransform(d, 0, 0, d, 0, 0);
  draw();
}
function queue() { if (fx && !queued) { queued = true; requestAnimationFrame(frame); } }
function frame(now) {
  queued = false;
  t += Math.min(Math.max(now - last, 0), 50) / 1000 * .9;
  last = now;
  lean += (target - lean) * .05;
  if (!saverOn()) draw();
  queue();
}

addEventListener('pointermove', e => { target = e.clientX / W - .5; });
addEventListener('resize', size);
onFxChange(queue);
size();
queue();
