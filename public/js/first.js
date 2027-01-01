// Runs before the page is drawn, so the dial-up intro covers it on a first visit
try {
  if (!localStorage.getItem('dialed') && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.documentElement.classList.add('dialing');
} catch { /* storage is blocked: skip the intro */ }
