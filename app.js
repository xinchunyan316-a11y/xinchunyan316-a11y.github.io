const directoryFrame = document.querySelector('.directory-frame');
const siteOrigin = location.protocol === 'file:' ? '*' : location.origin;
const isSiteMessage = event => event.origin === location.origin;
if (directoryFrame) {
  const directoryUrl = new URL(directoryFrame.dataset.src, location.href);
  const directorySection = directoryFrame.parentElement;
  let baseHeight, topSpace;
  const layoutDirectory = () => {
    const compact = innerWidth <= 1000;
    baseHeight = compact ? Math.round(innerWidth * 0.78) : innerHeight;
    let closedHeight, directoryHeight, closedOffset;
    if (compact) {
      // The same side-by-side scene as desktop, with room for a full disc orbit.
      topSpace = Math.round(innerWidth * 0.33);
      closedOffset = Math.round(innerWidth * 0.12);
      closedHeight = topSpace - closedOffset + baseHeight + 76;
      directoryHeight = Math.ceil(innerWidth * 1.45);
    } else {
      const discWidth = Math.min(500, innerWidth * 0.35);
      const orbitRadius = Math.min(innerWidth * 0.5, Math.max(baseHeight * 0.72, (discWidth + 40) / (2 * Math.sin(Math.PI / 8))));
      const breathingSpace = Math.round(Math.min(180, baseHeight * 0.16));
      const orbitClearance = Math.round(Math.min(96, baseHeight * 0.09));
      topSpace = Math.max(0, Math.ceil(orbitRadius * Math.SQRT1_2 + discWidth * 0.5 - baseHeight * 0.5 + 24)) + breathingSpace + orbitClearance;
      const discBottom = baseHeight * 0.5 + orbitRadius + discWidth * 0.5;
      closedHeight = baseHeight + 190;
      directoryHeight = Math.max(topSpace + Math.max(baseHeight, Math.ceil(discBottom + 32)), closedHeight + 80);
      closedOffset = Math.min(Math.max(0, topSpace - 120), directoryHeight - closedHeight);
    }
    directorySection.style.setProperty('--directory-height', `${directoryHeight}px`);
    directorySection.style.setProperty('--directory-open-height', `${directoryHeight}px`);
    directorySection.style.setProperty('--directory-closed-height', `${closedHeight}px`);
    directorySection.style.setProperty('--directory-closed-shift', `${-closedOffset}px`);
    directoryUrl.searchParams.set('vh', Math.round(baseHeight));
    directoryUrl.searchParams.set('vw', Math.round(window.innerWidth));
    directoryUrl.searchParams.set('pad', topSpace);
    directoryUrl.searchParams.set('3d', '1');
    directoryUrl.searchParams.set('layout', 'poster');
    return { vh: Math.round(baseHeight), vw: Math.round(window.innerWidth), pad: topSpace };
  };
  layoutDirectory();
  let waitingForNextUpWheel = false;
  let lastReturnWheelAt = -Infinity;
  const setDirectoryOpen = (open) => {
    directorySection.classList.toggle('is-open', open);
    if (!open) waitingForNextUpWheel = false;
  };
  const scrollParentBy = (distance) => {
    const previous = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = 'auto';
    window.scrollBy(0, distance);
    document.documentElement.style.scrollBehavior = previous;
  };
  const portfolioTransition = createPortfolioTransition(directoryFrame);
  let directoryDeadline, lite;
  const showLiteDirectory = () => {
    if (!lite) lite = createLiteDirectory(directorySection, setDirectoryOpen, portfolioTransition);
    if (directorySection.classList.contains('has-fallback')) return;
    directorySection.classList.add('has-fallback');
    directoryFrame.tabIndex = -1;
    directoryFrame.setAttribute('aria-hidden','true');
    lite.show();
  };
  window.addEventListener('message', (event) => {
    if (!isSiteMessage(event)) return;
    if (portfolioTransition.previewReady(event)) return;
    if (event.source !== directoryFrame.contentWindow) return;
    if (event.data?.type === 'directory-unavailable') {
      clearTimeout(directoryDeadline);
      showLiteDirectory();
      return;
    }
    if (event.data?.type === 'directory-painted') {
      clearTimeout(directoryDeadline);
      if (lite?.inUse) {
        event.source.postMessage({ type:'directory-render-state', active:false },siteOrigin);
        return;
      }
      lite?.hide();
      directorySection.classList.remove('has-fallback');
      directoryFrame.removeAttribute('tabindex');
      directoryFrame.removeAttribute('aria-hidden');
      return;
    }
    if (event.data?.type === 'directory-render-ready') {
      directoryLoaded = true;
      lastRenderState = null;
      updateDirectoryRenderState();
      return;
    }
    if (lite?.inUse) return;
    if (event.data?.type === 'directory-state') {
      setDirectoryOpen(event.data.open === true);
      return;
    }
    if (event.data?.type === 'portfolio-warmup') {
      portfolioTransition.prepare(event.data.entryKey);
      return;
    }
    if (event.data?.type === 'portfolio-screen-ready') {
      portfolioTransition.screenReady(event.data);
      return;
    }
    if (event.data?.type === 'portfolio-navigate') {
      const page = { gallery: 'portfolio.html', 'gallery-2': 'portfolio-2.html', 'gallery-3': 'portfolio-3.html' }[event.data.entryKey];
      if (!page) return;
      const destination = new URL(`nintendo-3ds-website/${page}`, location.href);
      destination.searchParams.set('from', 'site');
      location.assign(destination.href);
      return;
    }
    if (event.data?.type === 'directory-up-wheel') {
      const delta = Number(event.data.delta);
      if (!Number.isFinite(delta) || delta >= 0) return;
      const checkpoint = window.innerHeight * 0.52;
      const consoleCenter = directoryFrame.getBoundingClientRect().top + topSpace + baseHeight * 0.5;
      if (consoleCenter < checkpoint - 5) {
        scrollParentBy(Math.max(delta, consoleCenter - checkpoint));
        waitingForNextUpWheel = true;
        lastReturnWheelAt = performance.now();
      } else {
        if (waitingForNextUpWheel && performance.now() - lastReturnWheelAt < 400) {
          lastReturnWheelAt = performance.now();
          return;
        }
        const returningFromContact = waitingForNextUpWheel;
        waitingForNextUpWheel = false;
        event.source.postMessage({
          type: 'directory-up-action',
          mode: returningFromContact || event.data.side === 'console' ? 'close' : 'orbit',
          delta,
        }, siteOrigin);
      }
      return;
    }
    if (event.data?.type !== 'directory-wheel') return;
    const delta = Number(event.data.delta);
    if (!Number.isFinite(delta) || !delta) return;
    const viewportHeight = window.innerHeight;
    const consoleCenter = directoryFrame.getBoundingClientRect().top + topSpace + baseHeight * 0.5;
    if (delta > 0 && consoleCenter <= viewportHeight * 0.62 && consoleCenter >= viewportHeight * 0.22) {
      setDirectoryOpen(true);
      event.source.postMessage({ type: 'directory-open' }, siteOrigin);
      return;
    }
    const travel = delta > 0 && consoleCenter > viewportHeight * 0.5
      ? Math.min(delta, consoleCenter - viewportHeight * 0.5)
      : delta;
    scrollParentBy(travel);
  });
  let directoryStarted = false;
  let directoryLoaded = false;
  let lastRenderState = null;
  const updateDirectoryRenderState = () => {
    if (!directoryLoaded || document.visibilityState === 'hidden') {
      if (directoryLoaded && lastRenderState !== false) {
        lastRenderState = false;
        directoryFrame.contentWindow.postMessage({ type: 'directory-render-state', active: false }, siteOrigin);
      }
      return;
    }
    const center = directoryFrame.getBoundingClientRect().top + topSpace + baseHeight * 0.5;
    const active = !lite?.inUse && center < innerHeight * 1.45 && center > -innerHeight * 0.45;
    if (active === lastRenderState) return;
    lastRenderState = active;
    directoryFrame.contentWindow.postMessage({ type: 'directory-render-state', active }, siteOrigin);
  };
  let visibilityFrame = 0;
  const queueDirectoryRenderState = () => {
    if (visibilityFrame) return;
    visibilityFrame = requestAnimationFrame(() => {
      visibilityFrame = 0;
      updateDirectoryRenderState();
    });
  };
  directoryFrame.addEventListener('load', () => {
    if (!directoryStarted) return;
    directoryLoaded = true;
    lastRenderState = null;
    updateDirectoryRenderState();
  });
  addEventListener('scroll', queueDirectoryRenderState, { passive: true });
  addEventListener('resize', queueDirectoryRenderState, { passive: true });
  let previousLayoutWidth = innerWidth, previousLayoutHeight = innerHeight;
  let layoutFrame = 0;
  addEventListener('resize', () => {
    if (layoutFrame) return;
    layoutFrame = requestAnimationFrame(() => {
      layoutFrame = 0;
      // Mobile browser bars change the reported height while scrolling.
      if (innerWidth === previousLayoutWidth && Math.abs(innerHeight - previousLayoutHeight) < 80) return;
      previousLayoutWidth = innerWidth;
      previousLayoutHeight = innerHeight;
      const dimensions = layoutDirectory();
      if (directoryStarted && directoryFrame.contentWindow) directoryFrame.contentWindow.postMessage({ type: 'directory-layout', ...dimensions }, siteOrigin);
      queueDirectoryRenderState();
    });
  }, { passive: true });
  document.addEventListener('visibilitychange', queueDirectoryRenderState);
  const startDirectory = () => {
    if (directoryStarted) return;
    directoryStarted = true;
    directoryDeadline = setTimeout(showLiteDirectory, 2200);
    directoryFrame.src = directoryUrl.href;
  };
  if (window.__siteLoaderFinished) startDirectory();
  else addEventListener('site-loader-finished', startDirectory, { once: true });
}

function createLiteDirectory(section, setOpen, transition) {
  const layer = document.createElement('div');
  layer.className = 'directory-lite';
  layer.hidden = true;
  layer.innerHTML = `
    <div class="lite-stage">
      <img class="lite-console lite-closed" src="assets/console-closed.webp" alt="">
      <img class="lite-console lite-open" src="assets/console-open.webp" alt="">
      <button type="button" class="lite-toggle"><span>轻触打开电脑</span></button>
      <div class="lite-screen" aria-hidden="true"></div>
    </div>`;
  const stage = layer.querySelector('.lite-stage');
  const toggle = layer.querySelector('.lite-toggle');
  section.append(layer);
  let held = null;
  let reading = false;
  let used = false;
  const open = () => section.classList.contains('is-open');
  const change = value => {
    setOpen(value);
    toggle.setAttribute('aria-expanded', String(value));
    toggle.setAttribute('aria-label', value ? '合上电脑' : '打开电脑');
  };
  toggle.addEventListener('click', () => {
    if (reading) return;
    used = true;
    change(!open());
  });
  layer.addEventListener('wheel', event => {
    if (reading || held || event.ctrlKey || !event.deltaY) return;
    const rect = stage.getBoundingClientRect();
    const center = rect.top + rect.height / 2;
    if (center < innerHeight * .25 || center > innerHeight * .67) return;
    if ((event.deltaY > 0) === open()) return;
    event.preventDefault();
    used = true;
    change(!open());
  }, {passive:false});

  // Screen corners and the tray center use the original 1200 x 936 render.
  const drive = () => {
    const r = stage.getBoundingClientRect();
    return {x:r.left + r.width * 338/1200, y:r.top + r.height * 559/936, radius:Math.max(30, r.width * .09)};
  };
  const screen = () => {
    const r = stage.getBoundingClientRect(), frame = layer.getBoundingClientRect();
    return [[179,283],[486,283],[492,447],[199,447]].map(([x,y]) => ({
      x:r.left - frame.left + x*r.width/1200, y:r.top - frame.top + y*r.height/936
    }));
  };
  const offset = (disc, dx, dy) => {
    disc.style.setProperty('--dx', dx + 'px');
    disc.style.setProperty('--dy', dy + 'px');
  };
  const select = disc => {
    if (!open() || reading) return;
    reading = true;
    used = true;
    const target = drive();
    offset(disc, target.x - stage.getBoundingClientRect().left - disc.offsetLeft - disc.offsetWidth / 2,
      target.y - stage.getBoundingClientRect().top - disc.offsetTop - disc.offsetHeight / 2);
    disc.classList.add('is-inserted');
    layer.classList.add('is-reading');
    transition.screenReady({entryKey:disc.dataset.entry, quad:screen()}, layer, screen);
  };
  const cancel = () => {
    if (!held) return;
    held.disc.classList.remove('is-held');
    held = null;
  };
  section.querySelectorAll('.project-links a').forEach((link, index) => {
    const disc = link.cloneNode(false);
    disc.className = 'lite-disc';
    disc.draggable = false;
    disc.dataset.entry = ['gallery', 'gallery-2', 'gallery-3'][index];
    const image = new Image();
    image.alt = link.textContent;
    image.src = 'nintendo-3ds-website/assets/disc-art-0' + (index + 1) + '.webp';
    disc.append(image);
    stage.append(disc);
    disc.addEventListener('pointerdown', e => {
      if (reading || held || !e.isPrimary || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
      held = {disc,id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
      disc.setPointerCapture(e.pointerId);
    });
    disc.addEventListener('pointermove', e => {
      if (!held || held.id !== e.pointerId) return;
      const dx = e.clientX - held.x, dy = e.clientY - held.y;
      if (!held.moved && Math.hypot(dx,dy) < 6) return;
      held.moved = true;
      offset(disc,dx,dy);
      disc.classList.add('is-held');
    });
    disc.addEventListener('pointerup', e => {
      if (!held || held.id !== e.pointerId) return;
      const d = drive();
      const insert = !held.moved || Math.hypot(e.clientX - d.x,e.clientY - d.y) <= d.radius;
      cancel();
      if (insert) select(disc);
    });
    for (const type of ['lostpointercapture','pointercancel']) {
      disc.addEventListener(type, e => { if (held && held.id === e.pointerId) cancel(); });
    }
    disc.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      if (!e.detail) select(disc);
    });
  });
  addEventListener('blur', cancel);
  addEventListener('pagehide', cancel);
  addEventListener('pageshow', e => {
    if (!e.persisted || !reading) return;
    layer.classList.remove('is-reading');
    layer.querySelector('.is-inserted')?.classList.remove('is-inserted');
    reading = false;
    change(false);
  });
  return {
    show() { layer.hidden = false; change(open()); },
    get inUse() { return used || !!held || layer.contains(document.activeElement); },
    hide() { layer.hidden = true; }
  };
}

function createPortfolioTransition(directoryFrame) {
  const routes = {
    gallery: 'portfolio.html',
    'gallery-2': 'portfolio-2.html',
    'gallery-3': 'portfolio-3.html',
  };
  const state = {
    entryKey: '', page: null, root: null, ready: false, phase: 'idle',
    screenAt: 0, zoomAt: 0, alignedAt: 0, sourceQuad: null, frameRect: null,
  };
  const duration = 1050;
  const hold = 220;

  const routeFor = (entryKey) => Object.prototype.hasOwnProperty.call(routes, entryKey)
    ? new URL(`nintendo-3ds-website/${routes[entryKey]}`, location.href)
    : null;
  const navigate = () => {
    if (state.phase === 'navigating') return;
    state.phase = 'navigating';
    const destination = routeFor(state.entryKey);
    if (!destination) return;
    destination.searchParams.set('from', 'site');
    location.assign(destination.href);
  };
  const preventScroll = (event) => event.preventDefault();
  const preventScrollKeys = (event) => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) event.preventDefault();
  };
  const lockScroll = () => {
    addEventListener('wheel', preventScroll, { passive: false, capture: true });
    addEventListener('touchmove', preventScroll, { passive: false, capture: true });
    addEventListener('keydown', preventScrollKeys, { capture: true });
  };
  // A cached page can return with the zoom overlay and input locks still active.
  addEventListener('pageshow', (event) => {
    if (!event.persisted || state.phase === 'idle') return;
    removeEventListener('wheel', preventScroll, true);
    removeEventListener('touchmove', preventScroll, true);
    removeEventListener('keydown', preventScrollKeys, true);
    directoryFrame.parentElement.classList.remove('is-transitioning', 'is-open');
    state.surface.classList.remove('is-transitioning');
    state.surface.style.removeProperty('transform');
    state.surface.style.removeProperty('visibility');
    state.root?.remove();
    Object.assign(state, { entryKey: '', root: null, page: null, ready: false, phase: 'idle' });
  });
  const prepare = (entryKey) => {
    const route = routeFor(entryKey);
    if (!route || state.phase !== 'idle') return;
    if (state.entryKey === entryKey && state.page) return;
    state.root?.remove();
    const root = document.createElement('div');
    root.className = 'site-portfolio-transition';
    root.setAttribute('aria-hidden', 'true');
    const page = document.createElement('iframe');
    page.title = '作品集页面转场';
    page.tabIndex = -1;
    page.style.width = `${window.innerWidth}px`;
    page.style.height = `${window.innerHeight}px`;
    root.append(page);
    document.body.append(root);
    state.entryKey = entryKey;
    state.root = root;
    state.page = page;
    state.ready = false;
    page.src = route.href;
  };
  const previewReady = (event) => {
    if (!state.page || event.source !== state.page.contentWindow) return false;
    if (event.data?.type !== 'portfolio-preview-ready') return true;
    if (event.data.href === state.page.src) {
      state.ready = true;
      directoryFrame.contentWindow?.postMessage({ type: 'portfolio-preview-ready', entryKey: state.entryKey }, siteOrigin);
    }
    return true;
  };
  const screenReady = (data, surface = directoryFrame, measure = null) => {
    if (!routeFor(data.entryKey) || state.phase !== 'idle') return;
    const quad = data.quad;
    if (!Array.isArray(quad) || quad.length !== 4 || !quad.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y))) return;
    prepare(data.entryKey);
    state.surface = surface;
    state.measure = measure;
    state.sourceQuad = quad.map(({ x, y }) => ({ x, y }));
    state.screenAt = performance.now();
    state.phase = 'screen';
    lockScroll();
    requestAnimationFrame(tick);
  };
  const tick = (now) => {
    if (state.phase === 'idle') return;
    if (state.phase === 'screen') {
      if (now - state.screenAt > 7000) return navigate();
      if (state.ready && now - state.screenAt >= (state.measure ? 650 : hold)) {
        if (state.measure) state.sourceQuad = state.measure();
        const rect = state.surface.getBoundingClientRect();
        state.frameRect = { left: rect.left, top: rect.top };
        state.zoomAt = now;
        state.phase = 'zoom';
        directoryFrame.parentElement.classList.add('is-transitioning');
        state.surface.classList.add('is-transitioning');
        state.root.classList.add('is-active');
      }
    }
    if (state.phase === 'zoom') {
      const width = window.innerWidth, height = window.innerHeight;
      const progress = Math.min(1, (now - state.zoomAt) / duration);
      const eased = progress * progress * (3 - 2 * progress);
      const start = state.sourceQuad.map((point) => ({
        x: point.x + state.frameRect.left,
        y: point.y + state.frameRect.top,
      }));
      const viewport = [{ x: 0, y: 0 }, { x: width, y: 0 }, { x: width, y: height }, { x: 0, y: height }];
      const target = start.map((point, i) => ({
        x: point.x + (viewport[i].x - point.x) * eased,
        y: point.y + (viewport[i].y - point.y) * eased,
      }));
      const pageMatrix = perspectiveMatrix(width, height, target);
      const frameTarget = target.map((point) => ({ x: point.x - state.frameRect.left, y: point.y - state.frameRect.top }));
      const frameMatrix = perspectiveMatrix(width, height, frameTarget, state.sourceQuad);
      if (!pageMatrix || !frameMatrix) return navigate();
      state.root.style.transform = progress < 1 ? pageMatrix : 'none';
      state.surface.style.transform = progress === 0 ? 'none' : frameMatrix;
      if (progress >= 1) {
        state.surface.style.visibility = 'hidden';
        state.phase = 'aligned';
        state.alignedAt = now;
      }
    } else if (state.phase === 'aligned' && now - state.alignedAt >= 160) {
      return navigate();
    }
    if (state.phase !== 'navigating') requestAnimationFrame(tick);
  };
  return { prepare, previewReady, screenReady };
}

function perspectiveMatrix(width, height, quad, sourceQuad = null) {
  const source = sourceQuad
    ? sourceQuad.map(({ x, y }) => [x, y])
    : [[0, 0], [width, 0], [width, height], [0, height]];
  const rows = [];
  for (let i = 0; i < 4; i++) {
    const [u, v] = source[i], { x, y } = quad[i];
    rows.push([u, v, 1, 0, 0, 0, -x * u, -x * v, x]);
    rows.push([0, 0, 0, u, v, 1, -y * u, -y * v, y]);
  }
  for (let col = 0; col < 8; col++) {
    let pivot = col;
    for (let row = col + 1; row < 8; row++) if (Math.abs(rows[row][col]) > Math.abs(rows[pivot][col])) pivot = row;
    if (Math.abs(rows[pivot][col]) < 1e-8) return '';
    [rows[col], rows[pivot]] = [rows[pivot], rows[col]];
    const divisor = rows[col][col];
    for (let k = col; k < 9; k++) rows[col][k] /= divisor;
    for (let row = 0; row < 8; row++) if (row !== col) {
      const factor = rows[row][col];
      for (let k = col; k < 9; k++) rows[row][k] -= factor * rows[col][k];
    }
  }
  const [a, b, c, d, e, f, g, h] = rows.map((row) => row[8]);
  return `matrix3d(${a},${d},0,${g},${b},${e},0,${h},0,0,1,0,${c},${f},0,1)`;
}
const heroSection = document.getElementById('home');
const directorySection = document.getElementById('directory');
const contactSection = document.getElementById('contact');
const reduceSectionMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const startPosterReveal = () => document.documentElement.classList.add('poster-ready');
if (window.__siteLoaderFinished) startPosterReveal();
else addEventListener('site-loader-finished', startPosterReveal, { once: true });
if (!reduceSectionMotion && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('section-motion-ready');
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.closest('section')?.classList.add('is-entered');
    });
  }, { rootMargin: '0px 0px -32% 0px', threshold: 0.01 });
  [directorySection?.querySelector('.directory-intro'), contactSection?.querySelector('h2')]
    .filter(Boolean).forEach((target) => sectionObserver.observe(target));

  const sectionResetObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const directoryHasPassed = entry.target === directorySection && entry.boundingClientRect.bottom < innerHeight * 0.3;
      if (!entry.isIntersecting || directoryHasPassed) entry.target.classList.remove('is-entered');
    });
  }, { threshold: [0, 0.3] });
  [directorySection, contactSection].filter(Boolean)
    .forEach((section) => sectionResetObserver.observe(section));
  const directoryIntro = directorySection?.querySelector('.directory-intro');
  if (directoryIntro) {
    const introResetObserver = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) directorySection.classList.remove('is-entered');
    });
    introResetObserver.observe(directoryIntro);
  }

  if (heroSection) {
    const heroEntranceObserver = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.01) document.documentElement.classList.remove('poster-ready');
      else if (entry.intersectionRatio >= 0.6 && window.__siteLoaderFinished) startPosterReveal();
    }, { threshold: [0, 0.01, 0.6] });
    heroEntranceObserver.observe(heroSection);
  }

  if (heroSection) {
    const handoff = directorySection?.querySelector('.directory-handoff');
    const handoffIntro = directorySection?.querySelector('.directory-intro');
    const handoffSvg = handoff?.querySelector('svg');
    const handoffLine = handoff?.querySelector('.directory-handoff-line');
    const handoffArrow = handoff?.querySelector('.directory-handoff-arrow');
    let handoffLength = 0;
    const placeHandoffArrow = (progress) => {
      if (!handoffLine || !handoffArrow || !handoffLength) return;
      const drawnLength = handoffLength * Math.max(0.001, progress);
      const tip = handoffLine.getPointAtLength(drawnLength);
      const nearby = handoffLine.getPointAtLength(drawnLength >= 12 ? drawnLength - 12 : Math.min(handoffLength, drawnLength + 12));
      const tangentX = drawnLength >= 12 ? tip.x - nearby.x : nearby.x - tip.x;
      const tangentY = drawnLength >= 12 ? tip.y - nearby.y : nearby.y - tip.y;
      const tangentLength = Math.hypot(tangentX, tangentY) || 1;
      const unitX = tangentX / tangentLength;
      const unitY = tangentY / tangentLength;
      const ratio = Math.min(1, handoff.clientWidth / 960);
      const baseX = tip.x - unitX * 24 * ratio;
      const baseY = tip.y - unitY * 24 * ratio;
      const sideX = -unitY * 10 * ratio;
      const sideY = unitX * 10 * ratio;
      handoffArrow.setAttribute('d', `M ${baseX + sideX} ${baseY + sideY} L ${tip.x} ${tip.y} L ${baseX - sideX} ${baseY - sideY}`);
    };
    const layoutHandoff = () => {
      if (!handoff || !handoffIntro || !handoffSvg || !handoffLine || !handoffArrow) return;
      const width = handoff.clientWidth;
      const startX = width / 2;
      const endX = Math.min(width - 20, handoffIntro.offsetLeft + handoffIntro.offsetWidth + Math.min(width * .035, 34));
      const endY = Math.min(handoff.clientHeight - 18, handoffIntro.offsetTop + handoffIntro.offsetHeight * 0.55);
      const controlX = endX + Math.min(110, Math.max(36, (startX - endX) * 0.42));
      const controlY = Math.min(36, width * .04);
      handoffSvg.setAttribute('viewBox', `0 0 ${width} ${handoff.clientHeight}`);
      handoffLine.setAttribute('d', `M ${startX} -8 C ${startX + 20} 46 ${controlX} ${controlY} ${endX} ${endY}`);
      handoffLength = handoffLine.getTotalLength();
      placeHandoffArrow(0);
    };
    layoutHandoff();
    let scrollFrame = 0;
    const updateHero = () => {
      scrollFrame = 0;
      const progress = Math.min(1, Math.max(0, -heroSection.getBoundingClientRect().top / (heroSection.offsetHeight * 0.72)));
      heroSection.style.setProperty('--hero-shift', `${Math.round(progress * -48)}px`);
      heroSection.style.setProperty('--hero-scale', (1 - progress * 0.055).toFixed(3));
      heroSection.style.setProperty('--hero-opacity', (1 - progress * 0.88).toFixed(3));
      if (directorySection) {
        const directoryTop = directorySection.getBoundingClientRect().top;
        const handoff = Math.min(1, Math.max(0, (innerHeight - directoryTop) / (innerHeight * 0.72)));
        directorySection.style.setProperty('--handoff-offset', (1 - handoff).toFixed(3));
        directorySection.style.setProperty('--handoff-arrow-opacity', Math.min(1, Math.max(0, (handoff - 0.12) / 0.14)).toFixed(3));
        placeHandoffArrow(handoff);
      }
    };
    const queueHeroUpdate = () => {
      if (!scrollFrame) scrollFrame = requestAnimationFrame(updateHero);
    };
    addEventListener('scroll', queueHeroUpdate, { passive: true });
    addEventListener('resize', () => { layoutHandoff(); queueHeroUpdate(); }, { passive: true });
    queueHeroUpdate();
  }
}

async function copyContact(value) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch { /* Local file pages may not grant clipboard access. */ }
  const field = document.createElement('textarea');
  field.value = value;
  field.readOnly = true;
  field.style.cssText = 'position:fixed;left:-9999px;top:0';
  document.body.append(field);
  field.select();
  let copied = false;
  try { copied = document.execCommand('copy'); } catch { /* Fall back to selecting visible text. */ }
  field.remove();
  return copied;
}

document.querySelectorAll('.copy-contact').forEach(button => {
  let resetTimer;
  button.addEventListener('click', async () => {
    const copied = await copyContact(button.dataset.copy);
    if (!copied) {
      const text = button.parentElement.querySelector('.contact-value');
      const range = document.createRange();
      range.selectNodeContents(text);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      button.title = '按 Ctrl+C 复制';
    }
    button.textContent = copied ? '已复制' : '已选中';
    button.setAttribute('aria-label', copied ? '已复制' : '已选中，请按 Ctrl+C 复制');
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      button.textContent = '复制';
      button.setAttribute('aria-label', button.dataset.copy.includes('@') ? '复制邮箱地址' : '复制电话号码');
      button.removeAttribute('title');
    }, 2200);
  });
});
