// Small, framework-free interactions inspired by React Bits.
(() => {
  const nav = document.querySelector('.top nav');
  const pill = nav?.querySelector('.nav-pill');
  if (nav && pill) {
    const links = [...nav.querySelectorAll('a')];
    let hideTimer = 0;
    const showPill = (link) => {
      clearTimeout(hideTimer);
      nav.style.setProperty('--nav-pill-x', `${link.offsetLeft}px`);
      nav.style.setProperty('--nav-pill-width', `${link.offsetWidth}px`);
      nav.style.setProperty('--nav-pill-scale', '1');
      nav.classList.add('is-pill-visible');
    };
    const hidePill = () => {
      nav.classList.remove('is-pill-visible');
      nav.style.setProperty('--nav-pill-scale', '1');
    };
    links.forEach((link) => {
      link.addEventListener('pointerenter', (event) => {
        if (event.pointerType !== 'touch') showPill(link);
      });
      link.addEventListener('focus', () => showPill(link));
      link.addEventListener('pointerdown', (event) => {
        showPill(link);
        nav.style.setProperty('--nav-pill-scale', '.86');
        if (event.pointerType === 'touch') hideTimer = setTimeout(hidePill, 520);
      });
      link.addEventListener('pointerup', () => nav.style.setProperty('--nav-pill-scale', '1'));
      link.addEventListener('pointercancel', hidePill);
    });
    nav.addEventListener('pointerleave', (event) => {
      if (event.pointerType !== 'touch') hidePill();
    });
    nav.addEventListener('focusout', (event) => {
      if (!nav.contains(event.relatedTarget)) hidePill();
    });
    addEventListener('scroll', hidePill, { passive: true });
  }

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  document.querySelectorAll('[data-hero-sticker]').forEach((sticker) => {
    let tapTimer = 0;
    sticker.addEventListener('pointerenter', (event) => {
      if (event.pointerType !== 'touch') sticker.classList.add('is-peeked');
    });
    sticker.addEventListener('pointerleave', (event) => {
      if (event.pointerType !== 'touch') sticker.classList.remove('is-peeked');
    });
    sticker.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'touch') return;
      clearTimeout(tapTimer);
      sticker.classList.add('is-peeked');
      tapTimer = setTimeout(() => sticker.classList.remove('is-peeked'), 560);
    });
  });

  const directoryTitle = document.querySelector('.directory-intro strong');
  if (directoryTitle) {
    const letters = [...directoryTitle.querySelectorAll('b')];
    let frame = 0;
    let touchTimer = 0;
    let pointerX = -1000;
    let pointerY = -1000;
    const updateLetters = () => {
      frame = 0;
      letters.forEach((letter, index) => {
        const box = letter.getBoundingClientRect();
        const distance = Math.hypot(pointerX - box.left - box.width / 2, pointerY - box.top - box.height / 2);
        const strength = Math.max(0, 1 - distance / 110);
        letter.style.translate = strength > .01 ? `0 ${(-9 * strength).toFixed(1)}px` : '';
        letter.style.rotate = strength > .01 ? `${((index % 2 ? 1 : -1) * 3 * strength).toFixed(1)}deg` : '';
        letter.classList.toggle('is-near', strength > .45);
      });
    };
    const queueUpdate = () => { if (!frame) frame = requestAnimationFrame(updateLetters); };
    const resetLetters = () => { pointerX = -1000; pointerY = -1000; queueUpdate(); };
    directoryTitle.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      queueUpdate();
    }, { passive: true });
    directoryTitle.addEventListener('pointerleave', resetLetters);
    directoryTitle.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'touch') return;
      clearTimeout(touchTimer);
      pointerX = event.clientX;
      pointerY = event.clientY;
      queueUpdate();
      touchTimer = setTimeout(resetLetters, 550);
    }, { passive: true });
    addEventListener('scroll', resetLetters, { passive: true });
  }

  const contactTitle = document.querySelector('.contact h2');
  if (contactTitle) {
    contactTitle.setAttribute('aria-label', contactTitle.textContent.trim());
    const makeCharacters = (value) => [...value].map((letter) => {
      const span = document.createElement('span');
      span.className = 'contact-title-char';
      span.setAttribute('aria-hidden', 'true');
      span.textContent = letter;
      return span;
    });
    const leadingText = [...contactTitle.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
    if (leadingText) leadingText.replaceWith(...makeCharacters(leadingText.textContent));
    const accent = contactTitle.querySelector('em');
    if (accent) {
      accent.setAttribute('aria-hidden', 'true');
      accent.replaceChildren(...makeCharacters(accent.textContent));
    }
    const letters = [...contactTitle.querySelectorAll('.contact-title-char')];
    let frame = 0;
    let touchTimer = 0;
    let pointerX = -1000;
    let pointerY = -1000;
    const updateLetters = () => {
      frame = 0;
      letters.forEach((letter, index) => {
        const box = letter.getBoundingClientRect();
        const distance = Math.hypot(pointerX - box.left - box.width / 2, pointerY - box.top - box.height / 2);
        const strength = Math.max(0, 1 - distance / 105);
        letter.style.transform = strength > .01
          ? `translateY(${(-11 * strength).toFixed(1)}px) rotate(${((index % 2 ? 1 : -1) * 3 * strength).toFixed(1)}deg)`
          : '';
        letter.classList.toggle('is-near', strength > .42);
      });
    };
    const queueUpdate = () => { if (!frame) frame = requestAnimationFrame(updateLetters); };
    const resetLetters = () => {
      pointerX = -1000;
      pointerY = -1000;
      queueUpdate();
    };
    contactTitle.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      queueUpdate();
    }, { passive: true });
    contactTitle.addEventListener('pointerleave', resetLetters);
    contactTitle.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'touch') return;
      clearTimeout(touchTimer);
      pointerX = event.clientX;
      pointerY = event.clientY;
      queueUpdate();
      touchTimer = setTimeout(resetLetters, 550);
    }, { passive: true });
  }

  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.contact-method').forEach((row) => {
      let frame = 0;
      let x = 0;
      let y = 0;
      row.addEventListener('pointermove', (event) => {
        x = event.clientX;
        y = event.clientY;
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          const box = row.getBoundingClientRect();
          row.style.setProperty('--spot-x', `${Math.round(x - box.left)}px`);
          row.style.setProperty('--spot-y', `${Math.round(y - box.top)}px`);
        });
      }, { passive: true });
    });
    const hero = document.querySelector('.poster-hero');
    const headline = hero?.querySelector('.hero-headline');
    if (headline) {
      const label = headline.textContent.replace(/\s+/g, '');
      headline.setAttribute('aria-label', label);
      headline.querySelectorAll(':scope > span').forEach((part) => {
        const letters = [...part.textContent].map((letter) => {
          const span = document.createElement('span');
          span.className = 'rb-title-char';
          span.textContent = letter;
          return span;
        });
        part.setAttribute('aria-hidden', 'true');
        part.replaceChildren(...letters);
      });
      const letters = [...headline.querySelectorAll('.rb-title-char')];
      let titleFrame = 0;
      let pointerX = -1000;
      let pointerY = -1000;
      const updateLetters = () => {
        titleFrame = 0;
        letters.forEach((letter, index) => {
          const box = letter.getBoundingClientRect();
          const distance = Math.hypot(pointerX - box.left - box.width / 2, pointerY - box.top - box.height / 2);
          const strength = Math.max(0, 1 - distance / 115);
          letter.style.transform = strength > .01
            ? `translateY(${(-8 * strength).toFixed(1)}px) rotate(${((index % 2 ? 1 : -1) * 2.5 * strength).toFixed(1)}deg)`
            : '';
          letter.classList.toggle('is-near', strength > .48);
        });
      };
      hero.addEventListener('pointermove', (event) => {
        pointerX = event.clientX;
        pointerY = event.clientY;
        if (!titleFrame) titleFrame = requestAnimationFrame(updateLetters);
      }, { passive: true });
      hero.addEventListener('pointerleave', () => {
        pointerX = -1000;
        pointerY = -1000;
        if (!titleFrame) titleFrame = requestAnimationFrame(updateLetters);
      });
      addEventListener('scroll', () => {
        pointerX = -1000;
        pointerY = -1000;
        if (!titleFrame) titleFrame = requestAnimationFrame(updateLetters);
      }, { passive: true });
    }

    const magnets = [...document.querySelectorAll('.hero-explore, .copy-contact')];
    magnets.forEach((element) => element.classList.add('rb-magnet'));
    let magnetFrame = 0;
    let pointerX = -1000;
    let pointerY = -1000;
    const updateMagnets = () => {
      magnetFrame = 0;
      magnets.forEach((element) => {
        const box = element.getBoundingClientRect();
        const previousX = Number(element.dataset.magnetX || 0);
        const previousY = Number(element.dataset.magnetY || 0);
        const dx = pointerX - (box.left + box.width / 2 - previousX);
        const dy = pointerY - (box.top + box.height / 2 - previousY);
        const range = element.classList.contains('hero-explore') ? 145 : 75;
        const strength = Math.max(0, 1 - Math.hypot(dx, dy) / range);
        const maxShift = element.classList.contains('hero-explore') ? 12 : 6;
        const x = Number((dx / range * strength * maxShift).toFixed(1));
        const y = Number((dy / range * strength * maxShift).toFixed(1));
        element.dataset.magnetX = x;
        element.dataset.magnetY = y;
        element.style.setProperty('--rb-magnet-x', `${x}px`);
        element.style.setProperty('--rb-magnet-y', `${y}px`);
      });
    };
    document.addEventListener('pointermove', (event) => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (!magnetFrame) magnetFrame = requestAnimationFrame(updateMagnets);
    }, { passive: true });
    document.addEventListener('pointerleave', () => {
      pointerX = -1000;
      pointerY = -1000;
      if (!magnetFrame) magnetFrame = requestAnimationFrame(updateMagnets);
    });
    addEventListener('scroll', () => {
      pointerX = -1000;
      pointerY = -1000;
      if (!magnetFrame) magnetFrame = requestAnimationFrame(updateMagnets);
    }, { passive: true });
  }

  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element
      ? event.target.closest('.top a, .hero-explore, .hero-scroll, .copy-contact, .contact-value, .contact-bottom a')
      : null;
    if (!target) return;
    const box = target.getBoundingClientRect();
    const x = event.detail === 0 ? box.left + box.width / 2 : event.clientX;
    const y = event.detail === 0 ? box.top + box.height / 2 : event.clientY;
    const burst = document.createElement('span');
    burst.className = 'rb-click-spark';
    burst.setAttribute('aria-hidden', 'true');
    burst.style.left = `${x}px`;
    burst.style.top = `${y}px`;
    const colors = ['#d73f89', '#1595d2', '#edb633'];
    for (let index = 0; index < 8; index++) {
      const ray = document.createElement('i');
      ray.style.setProperty('--rb-angle', `${index * 45}deg`);
      ray.style.setProperty('--rb-distance', `${28 + (index % 2) * 10}px`);
      ray.style.backgroundColor = colors[index % colors.length];
      burst.append(ray);
    }
    document.body.append(burst);
    setTimeout(() => burst.remove(), 700);
  }, { capture: true });
})();
