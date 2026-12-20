// The embedded preview and the destination use the same document and viewport.
// Report readiness only after the visible artwork has decoded and layout has settled.
(() => {
  if (window.parent === window) return;
  const ready = async () => {
    await document.fonts.ready;
    const visibleImages = Array.from(document.images).filter((image) => {
      const rect = image.getBoundingClientRect();
      return rect.bottom > 0 && rect.top < innerHeight;
    });
    await Promise.all(visibleImages.map(async (image) => {
      image.loading = 'eager';
      try { await image.decode(); } catch (_) { /* A failed asset must not trap navigation. */ }
    }));
    // A hidden iframe may suspend animation frames, so readiness must not depend on them.
    document.documentElement.getBoundingClientRect();
    window.parent.postMessage({ type: 'portfolio-preview-ready', href: location.href }, location.protocol === 'file:' ? '*' : location.origin);
  };
  ready();
})();
