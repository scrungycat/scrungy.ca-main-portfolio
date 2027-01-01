// Wraps each letter of [data-bubble] text so it can rise on hover. Screen readers still get the whole word
for (const el of document.querySelectorAll('[data-bubble]')) {
  const text = el.textContent, shown = document.createElement('span');
  shown.ariaHidden = 'true';
  text.split(' ').forEach((word, n) => {
    if (n) shown.append(' ');
    const w = document.createElement('span');
    w.className = 'word';
    for (const c of word) {
      const outer = document.createElement('span'), inner = document.createElement('i');
      outer.className = 'ch';
      inner.textContent = c;
      outer.append(inner);
      w.append(outer);
    }
    shown.append(w);
  });
  el.ariaLabel = text;
  if (!/^H\d$/.test(el.tagName)) el.setAttribute('role', 'img');
  el.replaceChildren(shown);
}
