(() => {
  const intro = document.getElementById('introScreen');
  const skip = document.getElementById('skipIntro');
  const closeIntro = () => { if (intro) intro.classList.add('intro-hidden'); };
  if (skip) skip.addEventListener('click', closeIntro);
  // The opening awareness sequence is an animated 35-second intro. Users can skip it.
  if (intro && !sessionStorage.getItem('cybersaathiIntroSeen')) {
    window.setTimeout(() => { closeIntro(); sessionStorage.setItem('cybersaathiIntroSeen', '1'); }, 35000);
  } else if (intro) closeIntro();

  const dialog = document.getElementById('tutorialDialog');
  const steps = [
    {icon:'🔗',title:'Check a suspicious link',text:'Copy the link you received. Do not open it first. Paste it into the URL checker and review the risk indicators.'},
    {icon:'₹',title:'Verify UPI and QR requests',text:'Paste a UPI ID or payment link, or upload a QR image. Always verify the receiver name and amount in your payment app.'},
    {icon:'💬',title:'Check suspicious messages',text:'Paste an SMS, WhatsApp or email message. Look for pressure, urgent demands, strange links and requests for OTPs or fees.'},
    {icon:'🆘',title:'Learn and get help',text:'Read the scam guides, try the quiz and follow the safety checklist. If you face cyber financial fraud in India, contact your bank and call 1930 promptly.'}
  ];
  let current = 0;
  const count = document.getElementById('tutorialCount');
  const icon = document.getElementById('tutorialIcon');
  const title = document.getElementById('tutorialTitle');
  const text = document.getElementById('tutorialText');
  const back = document.getElementById('tutorialBack');
  const next = document.getElementById('tutorialNext');
  function render() {
    const s = steps[current];
    count.textContent = `STEP ${current + 1} OF ${steps.length}`;
    icon.textContent = s.icon; title.textContent = s.title; text.textContent = s.text;
    back.disabled = current === 0;
    next.textContent = current === steps.length - 1 ? 'Finish ✓' : 'Next step →';
  }
  document.getElementById('openTutorial')?.addEventListener('click', () => { current = 0; render(); dialog?.showModal(); });
  document.getElementById('closeTutorial')?.addEventListener('click', () => dialog?.close());
  back?.addEventListener('click', () => { if (current > 0) current--; render(); });
  next?.addEventListener('click', () => { if (current < steps.length - 1) { current++; render(); } else dialog?.close(); });
})();
