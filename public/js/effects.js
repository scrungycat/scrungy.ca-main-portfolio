// The effects switch. Starts off for people who ask their device for reduced motion
export let fx = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const listeners = [], buttons = document.querySelectorAll('[data-fx]');

export function setFx(on) {
  fx = on;
  document.body.classList.toggle('fx-off', !fx);
  for (const b of buttons) {
    b.ariaPressed = fx;
    if (b.classList.contains('fx')) b.textContent = 'FX ' + (fx ? 'on' : 'off');
  }
  for (const f of listeners) f();
}
export const onFxChange = f => listeners.push(f);

for (const b of buttons) b.onclick = () => setFx(!fx);
setFx(fx);
