(() => {
  'use strict';

  const home = document.getElementById('home');
  const splash = document.getElementById('opening-splash');
  const enter = document.getElementById('home-enter');
  if (!home || !splash) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phoneApp = matchMedia('(max-width: 700px) and (orientation: portrait)').matches;
  const pinnedConsole = new URLSearchParams(location.search).has('p');
  const embedded = new URLSearchParams(location.search).has('embed');
  const fallback = document.getElementById('fallback');
  home.inert = true;

  function dismissSplash() {
    document.body.classList.remove('splash-active');
    home.inert = false;
    splash.remove();
  }

  if (phoneApp || pinnedConsole || embedded || (fallback && !fallback.hidden)) {
    home.hidden = true;
    document.body.classList.add('home-passed');
    dismissSplash();
    return;
  }

  if (reduced) dismissSplash();
  else {
    const timer = setTimeout(dismissSplash, 2650);
    splash.addEventListener('pointerdown', () => { clearTimeout(timer); dismissSplash(); }, { once: true });
  }

  const homeHeight = () => Math.max(innerHeight, document.documentElement.clientHeight);
  const smoothstep = (value) => {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  };
  let frame = 0;
  function updateHome() {
    frame = 0;
    const progress = Math.max(0, Math.min(1, scrollY / homeHeight()));
    const fade = smoothstep((progress - 0.12) / 0.8);
    home.style.opacity = (1 - fade).toFixed(3);
    home.style.transform = `translate3d(0, ${(-progress * 11).toFixed(2)}vh, 0) scale(${(1 - progress * 0.035).toFixed(4)})`;
    home.style.visibility = progress > 0.995 ? 'hidden' : 'visible';
    home.style.pointerEvents = progress > 0.55 ? 'none' : 'auto';
    home.setAttribute('aria-hidden', progress > 0.68 ? 'true' : 'false');
    enter.tabIndex = progress > 0.55 ? -1 : 0;
    document.body.classList.toggle('home-passed', progress > 0.9);
  }
  function scheduleUpdate() { if (!frame) frame = requestAnimationFrame(updateHome); }
  addEventListener('scroll', scheduleUpdate, { passive: true });
  addEventListener('resize', scheduleUpdate);
  updateHome();

  enter.addEventListener('click', () => {
    scrollTo({ top: homeHeight() * 1.34, behavior: reduced ? 'auto' : 'smooth' });
  });
})();
