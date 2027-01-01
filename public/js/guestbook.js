// The messenger window. Visitor text is only ever added as text, never as HTML
import { fx } from './effects.js';
import { openWindow } from './windows.js';
import { post } from './api.js';

const win = document.getElementById('guestbook'), chat = document.getElementById('chat'), book = document.getElementById('book');
const form = document.getElementById('say'), msg = document.getElementById('msg'), nameBox = document.getElementById('name');
const sendBtn = form.querySelector('.send'), check = document.getElementById('check'), toast = document.getElementById('toast');
let status = null, siteKey = '', replied = false;

function make(tag, text, cls) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}
function say(who, text, cls) {
  const p = make('p', '', cls);
  if (who) p.append(make('b', who + ' says:'));
  p.append(text);
  chat.append(p);
  chat.scrollTop = chat.scrollHeight;
}
const note = text => say('', text, 'note');

export function setupGuestbook(state) {
  if (!state) { // the Worker did not answer
    sendBtn.disabled = true;
    note('The guestbook is offline right now. Please try again later.');
    book.append(make('p', 'The guestbook is offline right now.', 'note'));
    return;
  }
  status = state.status;
  siteKey = state.siteKey;
  win.dataset.mode = status.mode;
  document.getElementById('status').textContent = status.mode + (status.text ? ': ' + status.text : '');
  toast.querySelector('span').textContent = `is ${status.mode.toLowerCase()}${status.text ? ` (${status.text})` : ''}`;
  if (!state.messages.length) book.append(make('p', 'No messages yet. Yours could be the first.', 'note'));
  for (const m of state.messages) {
    const entry = make('article'), when = make('time', new Date(m.created).toLocaleDateString([], { dateStyle: 'medium' }));
    when.dateTime = m.created;
    entry.append(when, make('b', m.name), m.body);
    book.append(entry);
  }
  if (!win.hidden) startCheck();
}

/* ---- Spam check (Cloudflare Turnstile), loaded when the window first opens ---- */
let widget = null, token = '', waiting = null, loading = false;
function startCheck() {
  if (loading || !siteKey || siteKey.startsWith('PASTE')) return;
  loading = true;
  const s = document.createElement('script');
  s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  s.onerror = () => { loading = false; s.remove(); };
  s.onload = () => turnstile.ready(() => {
    widget = turnstile.render(check, {
      sitekey: siteKey, action: 'guestbook', theme: 'dark', size: 'flexible', appearance: 'interaction-only',
      callback: t => { token = t; waiting?.(t); },
      'expired-callback': () => { token = ''; },
      'error-callback': () => { token = ''; },
    });
  });
  document.head.append(s);
}
function getToken() {
  if (token) return Promise.resolve(token);
  startCheck();
  return new Promise((done, failed) => {
    const timer = setTimeout(() => { waiting = null; failed(new Error('The spam check is taking too long. Please try again.')); }, 20000);
    waiting = t => { clearTimeout(timer); waiting = null; done(t); };
  });
}
win.addEventListener('opened', () => { hideToast(); startCheck(); });

/* ---- Sending ---- */
form.onsubmit = async e => {
  e.preventDefault();
  if (sendBtn.disabled) return;
  const name = nameBox.value.trim(), text = msg.value.trim();
  if (!text) { note('Type a message first.'); msg.focus(); return; }
  if (!name) { note('Add your name first.'); nameBox.focus(); return; }
  sendBtn.disabled = true;
  sendBtn.textContent = 'Sending';
  try {
    await post('messages', { name, text, token: await getToken() });
    say(name, text, 'me');
    if (msg.value.trim() === text) msg.value = '';
    const reply = replied ? 'Got that one too.' : `${status.text ? status.text + '. ' : ''}Thanks for the message! It goes in the guestbook once I've read it.`;
    replied = true;
    setTimeout(() => say('Scrungy (auto-reply)', reply), 900);
  } catch (err) {
    note(err instanceof TypeError ? 'That did not send. Check your connection and try again.' : err.message);
  }
  token = ''; // each token works once
  if (widget !== null) turnstile.reset(widget);
  sendBtn.disabled = false;
  sendBtn.textContent = 'Send';
};
msg.onkeydown = e => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); }
};
form.querySelector('.nudge').onclick = () => {
  note('You sent a nudge.');
  if (fx) win.animate([0, -9, 8, -7, 7, -4, 3, 0].map(n => ({ transform: `translate(${n}px,${-n / 2}px)` })), { duration: 550 });
};

/* ---- Tabs ---- */
const tabs = [...win.querySelectorAll('[role=tab]')];
function pick(tab) {
  for (const t of tabs) {
    t.ariaSelected = t === tab;
    t.tabIndex = t === tab ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = t !== tab;
  }
  form.hidden = tab !== tabs[0];
}
tabs.forEach((t, i) => {
  t.onclick = () => pick(t);
  t.onkeydown = e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { pick(tabs[1 - i]); tabs[1 - i].focus(); } };
});

/* ---- Sign-in popup ---- */
const hideToast = () => toast.classList.add('off');
export function showToast() {
  if (!win.hidden) return;
  toast.classList.remove('off');
  setTimeout(hideToast, 9000);
}
toast.querySelector('.shut').onclick = hideToast;
toast.querySelector('.go').onclick = () => openWindow('guestbook');
