// Browser behaviour for every page.

// Site Header: mobile menu toggle + solid/compact style once the page is scrolled
document.querySelectorAll('.site-header').forEach((h) => {
  if (h.dataset.navReady) return; h.dataset.navReady = '1';
  const btn = h.querySelector('.site-header__toggle');
  const set = (open) => { h.classList.toggle('is-open', open); if (btn) btn.setAttribute('aria-expanded', String(open)); };
  if (btn) btn.addEventListener('click', () => set(!h.classList.contains('is-open')));
  h.querySelectorAll('.site-nav__link').forEach((l) => l.addEventListener('click', () => set(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  const onScroll = () => h.classList.toggle('is-scrolled', window.scrollY > 24);
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
});

// Page Hero: background video plays muted, with a pause/play button; respects "reduce motion" settings
document.querySelectorAll('.hero').forEach((hero) => {
  const v = hero.querySelector('.hero__video');
  if (!v || hero.dataset.videoReady) return; hero.dataset.videoReady = '1';
  const btn = hero.querySelector('.hero__pause');
  const sync = () => {
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(v.paused));
    btn.setAttribute('aria-label', v.paused ? 'Play background video' : 'Pause background video');
  };
  v.muted = true;
  v.addEventListener('play', sync);
  v.addEventListener('pause', sync);
  if (btn) btn.addEventListener('click', () => (v.paused ? v.play().catch(() => {}) : v.pause()));
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) v.pause(); else v.play().catch(sync);
});

// Forms: sending, the thank-you message and upload checks come from site-platform's <Form> (its own script).
