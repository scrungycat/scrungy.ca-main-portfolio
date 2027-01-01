// The dial-up intro: 4.5 seconds, once per visitor. The modem sounds are generated here and only start from the Sound button
const root = document.documentElement, el = document.getElementById('dial');
const step = el.querySelector('.step'), meter = el.querySelector('.meter'), soundBtn = el.querySelector('.sound'), skipBtn = el.querySelector('.skip');
const STEPS = [[0, 'Dialing 555-0199...'], [1350, 'Handshaking. Please do not pick up the phone.'], [3050, 'Checking guest password...'], [3750, 'Connected at 28,800 bps. Welcome!']];
const END = 4500;
let start = 0, timer = 0, audio = null, back = null, finish;
export const introDone = new Promise(r => { finish = r; });

meter.append(...Array.from({ length: 20 }, () => document.createElement('i')));

function playSound(elapsed) {
  const K = .71; // squeezes the original six-second recording plan into the intro
  audio = new AudioContext();
  const t0 = audio.currentTime - elapsed / 1000, out = audio.createGain();
  out.gain.value = .05;
  out.connect(audio.destination);
  const tone = (freq, from, to, type = 'sine') => {
    from = t0 + from * K; to = t0 + to * K;
    if (to <= audio.currentTime) return;
    const o = audio.createOscillator();
    o.type = type; o.frequency.value = freq;
    o.connect(out);
    o.start(Math.max(from, audio.currentTime));
    o.stop(to);
  };
  // Dial tone, then the keypad tones for 555-0199
  tone(350, 0, .5); tone(440, 0, .5);
  const rows = [697, 770, 852, 941], cols = [1209, 1336, 1477];
  [[1, 1], [1, 1], [1, 1], [3, 1], [0, 0], [2, 2], [2, 2]].forEach(([r, c], i) => {
    const at = .6 + i * .16;
    tone(rows[r], at, at + .1); tone(cols[c], at, at + .1);
  });
  // Answer tone and handshake chirps
  tone(2100, 1.9, 2.5); tone(1200, 2.5, 2.8, 'square'); tone(2250, 2.7, 3.1); tone(980, 3, 3.4, 'square'); tone(1650, 3.2, 3.6, 'square');
  // Static
  const seconds = 1.1, buffer = audio.createBuffer(1, audio.sampleRate * seconds, audio.sampleRate), data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const noise = audio.createBufferSource(), band = audio.createBiquadFilter();
  noise.buffer = buffer;
  band.type = 'bandpass'; band.frequency.value = 1800; band.Q.value = .8;
  noise.connect(band).connect(out);
  const at = t0 + 3.5 * K, late = Math.max(0, audio.currentTime - at);
  if (late < seconds) noise.start(Math.max(at, audio.currentTime), late);
}
function stopSound() { audio?.close(); audio = null; soundBtn.textContent = 'Sound: off'; }

function stop() {
  clearInterval(timer);
  stopSound();
  root.classList.remove('dialing');
  back?.focus?.();
  back = null;
  finish();
}

export function playIntro() {
  clearInterval(timer);
  stopSound();
  try { localStorage.setItem('dialed', '1'); } catch { /* storage blocked */ }
  back = document.activeElement;
  root.classList.add('dialing');
  skipBtn.focus({ focusVisible: false });
  start = performance.now();
  const tick = () => {
    const t = performance.now() - start;
    if (t > END) return stop();
    const line = STEPS.filter(s => s[0] <= t).pop()[1];
    if (step.textContent !== line) step.textContent = line;
    [...meter.children].forEach((c, i) => { c.className = i < t / 3750 * 20 ? 'on' : ''; });
  };
  tick();
  timer = setInterval(tick, 80);
}
export const introOn = () => root.classList.contains('dialing');

soundBtn.onclick = () => { if (audio) return stopSound(); playSound(performance.now() - start); soundBtn.textContent = 'Sound: on'; };
skipBtn.onclick = stop;
el.addEventListener('keydown', e => {
  if (e.key === 'Escape') stop();
  if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === skipBtn ? soundBtn : skipBtn).focus(); }
});

if (introOn()) playIntro(); else finish();
