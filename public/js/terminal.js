// The mini terminal. Add a command by adding a line to `commands`
import { fx, setFx } from './effects.js';
import { openWindow } from './windows.js';
import { playIntro } from './intro.js';
import { playSaver } from './screensaver.js';
import { visits } from './api.js';

const out = document.querySelector('#terminal pre'), input = document.getElementById('cmd');

const help = [
  ['about', 'who runs this place'], ['ls', 'list projects'], ['open projects', ''],
  ['fx on', 'effects on, or fx off'], ['guestbook', 'leave me a message'], ['dialup', 'relive the wait'],
  ['screensaver', 'watch the pipes'], ['visits', 'how many came by'], ['clear', 'wipe the screen'],
];
const commands = {
  help: () => help.map(([c, what]) => (c.padEnd(13) + what).trim()).join('\n'),
  about: () => 'Lindsay, CIS student, class of 2027.\nIT and cybersecurity by day, messing up code at night.',
  ls: () => 'unbeetable   https://unbeetable.scrungy.ca\nglucose      https://glucose.scrungy.ca',
  'open projects': () => { openWindow('projects'); return 'Opening projects...'; },
  guestbook: () => { openWindow('guestbook'); return 'Opening guestbook...'; },
  fx: () => `Effects are ${fx ? 'on' : 'off'}. Try fx on or fx off.`,
  'fx on': () => { setFx(true); return 'Effects on. Grid powered up.'; },
  'fx off': () => { setFx(false); return 'Effects off. Enjoy the quiet.'; },
  dialup: () => { playIntro(); return 'Redialing...'; },
  screensaver: () => { playSaver(); return 'Screensaver closed.'; },
  visits: () => visits === null ? 'The counter is not answering.' : `You are visitor no. ${visits}.`,
  sudo: () => 'Nice try. This has been logged nowhere.',
};

// Clicking anywhere in the window goes to the input, unless text is being selected
document.getElementById('terminal').addEventListener('click', e => {
  if (!e.target.closest('button') && getSelection().isCollapsed) input.focus({ preventScroll: true });
});

document.querySelector('#terminal form').onsubmit = e => {
  e.preventDefault();
  const typed = input.value.trim(), name = typed.toLowerCase().replace(/\s+/g, ' ');
  input.value = '';
  if (name === 'clear') { out.textContent = ''; return; }
  const run = Object.hasOwn(commands, name) ? commands[name] : /^sudo\b/.test(name) ? commands.sudo : null;
  const reply = run ? run() : typed ? 'Unknown command. Try help.' : '';
  out.append(`guest> ${typed}\n${reply ? reply + '\n' : ''}`);
  out.scrollTop = out.scrollHeight;
};
