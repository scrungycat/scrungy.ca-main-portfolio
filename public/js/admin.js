// Private page for approving messages and changing the status. The Worker checks the login on every request
const $ = id => document.getElementById(id);
const note = (text, bad) => { $('note').textContent = text; $('note').className = bad ? 'bad' : ''; };

async function call(path, body) {
  const res = await fetch('/api/admin/' + path, body
    ? { method: 'POST', redirect: 'manual', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
    : { redirect: 'manual' });
  if (res.type === 'opaqueredirect' || res.status === 401) throw new Error('You are not signed in, or your login expired. Reload this page to sign in.');
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'The server did not answer.');
  return data;
}

function button(label, cls, action) {
  const b = document.createElement('button');
  b.className = cls;
  b.textContent = label;
  b.onclick = async () => {
    b.disabled = true;
    try { await action(); } catch (e) { note(e.message, true); }
    b.disabled = false;
  };
  return b;
}
function entry(m, approved) {
  const el = document.createElement('article'), name = document.createElement('strong'), when = document.createElement('time'), text = document.createElement('p');
  name.textContent = m.name;
  when.dateTime = m.created;
  when.textContent = new Date(m.created).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
  text.textContent = m.body;
  const act = (path, done) => async () => { await call(path, { id: m.id }); await load(); note(done); };
  el.append(name, when, text,
    approved ? button('Hide', 'btn alt', act('hide', 'Hidden. It is back in the waiting list.')) : button('Approve', 'btn', act('approve', 'Approved. It is now in the guestbook.')),
    button('Delete', 'btn alt', async () => { if (confirm(`Delete the message from ${m.name}? This can't be undone.`)) await act('delete', 'Deleted.')(); }));
  return el;
}
function list(id, messages, approved, empty) {
  $(id).replaceChildren(...messages.length ? messages.map(m => entry(m, approved)) : [empty]);
}
async function load() {
  const d = await call('messages');
  list('pending', d.pending, false, 'Nothing is waiting.');
  list('approved', d.approved, true, 'No approved messages yet.');
  $('visits').textContent = d.visits.toLocaleString();
  return d;
}

$('status').onsubmit = async e => {
  e.preventDefault();
  try { await call('status', { mode: $('mode').value, text: $('text').value }); note('Status saved. Visitors see it when they next load the page.'); }
  catch (err) { note(err.message, true); }
};

try {
  const d = await load();
  $('mode').value = d.status.mode;
  $('text').value = d.status.text;
  document.querySelector('main').hidden = false;
  note('');
} catch (e) { note(e.message, true); }
