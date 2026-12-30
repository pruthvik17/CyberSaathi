(() => {
  // Bottom button navigation
  const items = [['home','⌂','Home'],['check','⌕','Check'],['scams','⚠','Scams'],['habits','✓','Habits'],['learn','▶','Learn'],['help','☎','Help']];
  const nav = document.createElement('nav');
  nav.className = 'bnav';
  nav.innerHTML = items.map(([p,i,t]) => `<button type="button" data-nav="${p}"><b>${i}</b>${t}</button>`).join('');
  document.body.appendChild(nav);
  const mark = p => nav.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.nav === p));

  // Page history, so Back returns to the previous screen
  const stack = [];
  let current = 'home', story;
  const original = window.showPage;
  const open = p => { original(p); current = p; mark(p); window.scrollTo(0, 0); story && story(p === 'learn'); };
  window.showPage = p => { if (p !== current) stack.push(current); open(p); };
  nav.addEventListener('click', e => { const b = e.target.closest('button'); if (b) window.showPage(b.dataset.nav); });
  mark('home');

  const app = window.Capacitor?.Plugins?.App;
  app?.addListener('backButton', () => {
    const dialog = document.querySelector('dialog[open]');
    if (dialog) dialog.close();
    else if (stack.length) open(stack.pop());
    else if (current !== 'home') open('home');
    else app.exitApp();
  });

})();
