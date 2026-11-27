(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = !!window.gsap;
  if (hasGsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  const anim = hasGsap && !reduce;

  // iPhone: the first tap during a scroll flick gets swallowed, so key controls also fire on a clean touchend
  const tap = (el, fn) => {
    let sx = 0, sy = 0, t0 = 0;
    el.addEventListener('touchstart', e => { const p = e.touches[0]; sx = p.clientX; sy = p.clientY; t0 = Date.now(); }, { passive: true });
    el.addEventListener('touchend', e => {
      const p = e.changedTouches[0];
      if (Math.hypot(p.clientX - sx, p.clientY - sy) < 10 && Date.now() - t0 < 600) { e.preventDefault(); fn(e); }
    }, { passive: false });
    el.addEventListener('click', fn);
  };

  /* ---------- smooth scroll: laptops only, loaded on demand (phones never download it) ---------- */
  let lenis = null;
  const startLenis = () => {
    lenis = new Lenis({ lerp: 0.1 });
    window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    if (document.body.classList.contains('is-loading')) lenis.stop();
  };
  if (fine && anim) {
    const s = document.createElement('script');
    s.src = 'assets/vendor/lenis.min.js'; s.onload = startLenis; document.body.appendChild(s);
  }
  const goTo = target => {
    const el = typeof target === 'string' ? $(target) : target;
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { duration: 1.4 }); else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  };
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); if (id.length < 2) return;
    e.preventDefault(); closeMenu(); goTo(id);
  }));

  /* ---------- loader: hello in many languages ---------- */
  const loader = $('#loader');
  const words = ['Hello', 'হ্যালো', 'Bonjour', 'Hola', 'Ciao', 'السلام عليكم', 'Hallo', 'こんにちは', 'Hello'];
  let seen = false;
  try { seen = sessionStorage.getItem('mt-hello') === '1'; } catch (e) {}
  const startPage = () => { document.body.classList.remove('is-loading'); if (lenis) lenis.start(); heroIn(); };
  if (!anim || seen) {
    loader.remove(); startPage();
  } else {
    document.body.classList.add('is-loading');
    const wEl = $('#loaderWord');
    let i = 0;
    const next = () => {
      i++;
      if (i < words.length) { wEl.textContent = words[i]; setTimeout(next, i === 1 ? 420 : 170); }
      else {
        try { sessionStorage.setItem('mt-hello', '1'); } catch (e) {}
        const curve = $('.loader__curve path');
        gsap.timeline({ onComplete: () => loader.remove() })
          .to(loader, { yPercent: -100, duration: 0.9, ease: 'power3.inOut' })
          .fromTo(curve, { attr: { d: 'M0 0 Q500 100 1000 0 L1000 0 L0 0Z' } }, { attr: { d: 'M0 0 Q500 0 1000 0 L1000 0 L0 0Z' }, duration: 0.9, ease: 'power3.inOut' }, 0);
        setTimeout(startPage, 380);
      }
    };
    gsap.from('.loader__word', { opacity: 0, y: 14, duration: 0.5, ease: 'expo.out' });
    setTimeout(next, 900);
  }

  /* ---------- hero ---------- */
  function heroIn() {
    if (!anim) return;
    gsap.from('.hero__photo', { y: 80, opacity: 0, duration: 1.4, ease: 'expo.out' });
    gsap.from('.hero__marquee', { y: 60, opacity: 0, duration: 1.4, ease: 'expo.out', delay: 0.1 });
    gsap.from('.hero__place', { xPercent: -100, duration: 1.2, ease: 'expo.out', delay: 0.25 });
    gsap.from('.hero__role > *', { y: 24, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.08, delay: 0.3 });
    gsap.from('.top > *', { y: -20, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.06, delay: 0.35 });
  }

  // endless marquees that flip direction with the scroll
  let scrollDir = -1, lastY = scrollY;
  addEventListener('scroll', () => { const y = scrollY; if (y !== lastY) scrollDir = y > lastY ? -1 : 1; lastY = y; }, { passive: true });
  const marquee = (track, speed) => {
    if (!track || !anim) return;
    let x = 0;
    gsap.ticker.add((t, dt) => {
      const half = track.scrollWidth / 2;
      x += scrollDir * speed * dt;
      if (x <= -half) x += half; if (x > 0) x -= half;
      gsap.set(track, { x });
    });
  };
  marquee($('#marquee'), fine ? 0.045 : 0.035);
  marquee($('#deckTrack'), fine ? 0.06 : 0.045);
  if (anim) {
    gsap.to('.hero__photo', { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero__marquee', { yPercent: -40, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  }

  /* ---------- floating menu ---------- */
  const fab = $('#fab');
  const onScroll = () => fab.classList.toggle('is-on', scrollY > innerHeight * 0.35 || document.documentElement.classList.contains('menu-open'));
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  function openMenu() { document.documentElement.classList.add('menu-open'); $('#menu').setAttribute('aria-hidden', 'false'); fab.setAttribute('aria-label', 'Close menu'); onScroll(); }
  function closeMenu() { document.documentElement.classList.remove('menu-open'); $('#menu').setAttribute('aria-hidden', 'true'); fab.setAttribute('aria-label', 'Open menu'); onScroll(); }
  $$('[data-open-menu]').forEach(b => tap(b, e => { e.preventDefault(); document.documentElement.classList.contains('menu-open') ? closeMenu() : openMenu(); }));
  $$('[data-close]').forEach(el => el.addEventListener('click', closeMenu));
  addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

  /* ---------- intro words rise ---------- */
  const big = $('[data-words]');
  if (big && anim) {
    big.innerHTML = big.textContent.trim().split(/\s+/).map(w => `<span class="w"><span>${w}</span></span>`).join(' ');
    gsap.from($$('.w > span', big), { yPercent: 110, duration: 1, ease: 'expo.out', stagger: 0.018,
      scrollTrigger: { trigger: big, start: 'top 82%', toggleActions: 'play none none reverse' } });
  }

  /* ---------- work: list / grid + hover peek ---------- */
  const list = $('#workList');
  $$('.work__toggle button').forEach(b => b.addEventListener('click', () => {
    const grid = b.dataset.view === 'grid';
    list.classList.toggle('is-grid', grid);
    $$('.work__toggle button').forEach(x => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', x === b); });
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }));
  if (fine && hasGsap) {
    const peek = $('#peek'), strip = $('#peekStrip'), view = $('#cursorView');
    gsap.set([peek, view], { xPercent: -50, yPercent: -50, scale: 0 });
    const items = $$('.proj', list);
    strip.innerHTML = items.map(p => `<div style="background:${p.dataset.bg}"><img src="${p.dataset.img}" alt=""></div>`).join('');
    const px = gsap.quickTo(peek, 'x', { duration: 0.8, ease: 'power3' }), py = gsap.quickTo(peek, 'y', { duration: 0.8, ease: 'power3' });
    const vx = gsap.quickTo(view, 'x', { duration: 0.45, ease: 'power3' }), vy = gsap.quickTo(view, 'y', { duration: 0.45, ease: 'power3' });
    addEventListener('mousemove', e => { px(e.clientX); py(e.clientY); vx(e.clientX); vy(e.clientY); });
    const show = on => gsap.to([peek, view], { scale: on ? 1 : 0, duration: 0.45, ease: on ? 'expo.out' : 'power2.in' });
    items.forEach((p, i) => p.addEventListener('mouseenter', () => {
      if (list.classList.contains('is-grid')) return;
      items.forEach(x => x.classList.toggle('is-active', x === p));
      list.classList.add('is-hovering');
      strip.style.translate = `0 ${-i * 300}px`;
      view.textContent = p.classList.contains('proj--private') ? 'Private' : 'View';
      show(true);
    }));
    list.addEventListener('mouseleave', () => { list.classList.remove('is-hovering'); items.forEach(x => x.classList.remove('is-active')); show(false); });
  }
  if (anim) $$('.proj', list).forEach(p => gsap.from(p, { y: 40, opacity: 0, duration: 1, ease: 'expo.out',
    scrollTrigger: { trigger: p, start: 'top 90%', toggleActions: 'play none none reverse' } }));

  /* ---------- magnetic buttons (laptops) ---------- */
  const magnetize = el => {
    const mx = gsap.quickTo(el, 'x', { duration: 0.8, ease: 'elastic.out(1,.4)' }), my = gsap.quickTo(el, 'y', { duration: 0.8, ease: 'elastic.out(1,.4)' });
    const k = el.classList.contains('round') ? 0.35 : 0.25;
    el.addEventListener('mousemove', e => { const r = el.getBoundingClientRect(); mx((e.clientX - r.left - r.width / 2) * k); my((e.clientY - r.top - r.height / 2) * k); });
    el.addEventListener('mouseleave', () => { mx(0); my(0); });
  };
  if (fine && anim) $$('.magnetic').forEach(magnetize);

  /* ---------- services ---------- */
  if (anim) $$('.svc__row').forEach(r => gsap.from(r.children, { y: 30, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.07,
    scrollTrigger: { trigger: r, start: 'top 85%', toggleActions: 'play none none reverse' } }));

  /* ---------- phone deck: tilted 3D cards that glide on one shared position ---------- */
  const stage = $('#deckStage'), cards = $$('.card', $('#deckCards'));
  if (stage && cards.length) {
    const N = cards.length;
    const state = { pos: 0 }, tilt = { x: 0, y: 0 };
    let target = 0, active = -1, sx = null, moved = 0, startPos = 0, gliding = false, hoverTimer = null, visible = false;
    const dots = $('#deckDots'); dots.innerHTML = cards.map(() => '<i></i>').join('');
    const name = $('#deckName'), what = $('#deckWhat'), open = $('#deckOpen');
    const gap = () => innerWidth < 600 ? innerWidth * 0.3 : Math.min(innerWidth * 0.2, 300);
    const wrap = d => { d = ((d % N) + N) % N; return d > N / 2 ? d - N : d; };
    // every frame, each phone is placed from the one shared position, so they all travel together along the arc
    const render = () => {
      const g = gap();
      cards.forEach((c, i) => {
        const d = wrap(i - state.pos), a = Math.abs(d);
        const fade = a > 1.8 ? Math.max(0, (2.3 - a) / 0.5) : 1;
        gsap.set(c, {
          xPercent: -50, yPercent: -50,
          x: d * g, z: -a * 160, rotationY: -d * 24 + tilt.y, rotationX: tilt.x + 4, rotationZ: d * 2,
          scale: 1 - Math.min(a, 2) * 0.06, opacity: (1 - Math.min(a, 2) * 0.12) * fade, zIndex: 100 - Math.round(a * 10)
        });
      });
    };
    const setActive = i => {
      if (i === active) return; active = i;
      const c = cards[i];
      $$('i', dots).forEach((d, k) => d.classList.toggle('on', k === i));
      const swap = () => {
        name.textContent = c.dataset.name; what.textContent = c.dataset.what;
        if (c.dataset.url) { open.href = c.dataset.url; open.textContent = 'Open site'; open.classList.remove('is-off'); open.removeAttribute('aria-disabled'); }
        else { open.removeAttribute('href'); open.textContent = 'Private app'; open.classList.add('is-off'); open.setAttribute('aria-disabled', 'true'); }
      };
      if (!anim) return swap();
      gsap.to([name, what], { y: -8, opacity: 0, duration: 0.25, ease: 'power2.in', overwrite: true, onComplete: () => {
        swap(); gsap.fromTo([name, what], { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'expo.out', stagger: 0.05 });
      } });
    };
    const glideTo = (t, dur) => {
      target = t; setActive(((Math.round(t) % N) + N) % N);
      if (!anim) { state.pos = t; render(); return; }
      gliding = true;
      const dist = Math.abs(t - state.pos);
      gsap.to(state, { pos: t, duration: dur || Math.min(0.9 + dist * 0.18, 1.4), ease: 'power3.inOut', overwrite: true,
        onComplete: () => { gliding = false; } });
    };
    const go = step => glideTo(target + step);
    const bringToMiddle = i => { const d = wrap(i - target); if (Math.round(d) !== 0) glideTo(target + Math.round(d)); };

    tap($('#deckPrev'), e => { e.preventDefault(); go(-1); });
    tap($('#deckNext'), e => { e.preventDefault(); go(1); });
    stage.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } });

    // laptop: resting the mouse on a phone brings it to the middle (short intent pause, never while a glide is running)
    cards.forEach((c, i) => {
      c.addEventListener('mousemove', () => {
        if (sx !== null || gliding || hoverTimer || Math.round(wrap(i - target)) === 0) return;
        hoverTimer = setTimeout(() => { hoverTimer = null; if (!gliding) bringToMiddle(i); }, 200);
      });
      c.addEventListener('mouseleave', () => { clearTimeout(hoverTimer); hoverTimer = null; });
      // phone: a light touch on a side phone brings it in
      tap(c, e => { if (Math.abs(moved) < 10 && Math.round(wrap(i - target)) !== 0) { e.preventDefault(); bringToMiddle(i); } });
    });

    // drag (laptop) / swipe (phone): the phones follow the finger, then glide to the nearest one
    stage.addEventListener('pointerdown', e => { sx = e.clientX; moved = 0; startPos = state.pos; gsap.killTweensOf(state); gliding = false; });
    addEventListener('pointermove', e => {
      if (sx === null) return; moved = e.clientX - sx;
      if (Math.abs(moved) > 4) { state.pos = startPos - moved / gap(); if (!anim) render(); }
    });
    const end = () => {
      if (sx === null) return; sx = null;
      let t = Math.round(state.pos);
      if (t === Math.round(startPos) && Math.abs(moved) > 50) t += moved < 0 ? 1 : -1;
      if (Math.abs(moved) > 4) glideTo(t, 0.8);
    };
    addEventListener('pointerup', end); addEventListener('pointercancel', end);

    // laptop: the phones lean gently toward the mouse (smoothed)
    if (fine && anim) {
      const tx = gsap.quickTo(tilt, 'x', { duration: 0.9, ease: 'power3' }), ty = gsap.quickTo(tilt, 'y', { duration: 0.9, ease: 'power3' });
      stage.addEventListener('mousemove', e => {
        const r = stage.getBoundingClientRect();
        ty(((e.clientX - r.left) / r.width - 0.5) * 14); tx(-((e.clientY - r.top) / r.height - 0.5) * 8);
      });
      stage.addEventListener('mouseleave', () => { tx(0); ty(0); });
    }

    setActive(0); render();
    if (anim) {
      // draw every frame only while the deck is on screen
      ScrollTrigger.create({ trigger: '.deck', start: 'top bottom', end: 'bottom top', onToggle: s => { visible = s.isActive; } });
      gsap.ticker.add(() => { if (visible) render(); });
      gsap.fromTo('#deckCards', { rotationY: 14 }, { rotationY: -14, ease: 'none', scrollTrigger: { trigger: '.deck', start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.fromTo('#deckCards', { y: 160, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, ease: 'expo.out',
        scrollTrigger: { trigger: stage, start: 'top 85%', toggleActions: 'play none none reverse' } });
    }
    addEventListener('resize', render);
  }

  /* ---------- how I work: expanding cards ---------- */
  const hcs = $$('.hc');
  if (hcs.length) {
    let user = false;
    const setOn = i => hcs.forEach((c, k) => c.classList.toggle('is-on', k === i));
    hcs.forEach((c, i) => {
      if (fine) c.addEventListener('mouseenter', () => { user = true; setOn(i); });
      tap(c, () => { user = true; setOn(i); if (window.ScrollTrigger) setTimeout(() => ScrollTrigger.refresh(), 750); });
      c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOn(i); } });
    });
    if (anim) {
      gsap.from(hcs, { y: 60, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.08,
        scrollTrigger: { trigger: '#howCards', start: 'top 85%', toggleActions: 'play none none reverse' } });
      // laptops: cards step forward on their own while you scroll through (until you pick one)
      if (fine) ScrollTrigger.create({ trigger: '#howCards', start: 'top 70%', end: 'bottom 30%',
        onUpdate: s => { if (!user) setOn(Math.min(hcs.length - 1, Math.floor(s.progress * hcs.length))); } });
    }
  }

  /* ---------- about: sentences light up word by word, photo reveal, decoding facts ---------- */
  if (anim) $$('[data-light]').forEach(p => {
    const walk = n => [...n.childNodes].map(ch => {
      if (ch.nodeType === 3) return ch.textContent.split(/(\s+)/).map(w => w.trim() ? `<span class="w">${w}</span>` : w).join('');
      return `<${ch.nodeName.toLowerCase()}>${walk(ch)}</${ch.nodeName.toLowerCase()}>`;
    }).join('');
    p.innerHTML = `<span class="story__in">${walk(p)}</span>`;
    gsap.fromTo($$('.w', p), { opacity: 0.14 }, { opacity: 1, ease: 'none', stagger: 0.1,
      scrollTrigger: { trigger: p, start: 'top 75%', end: 'center 45%', scrub: true } });
  });
  if (anim) {
    gsap.fromTo('.story__photo', { clipPath: 'inset(18% 22% 18% 22% round 200px)' }, { clipPath: 'inset(0% 0% 0% 0% round 28px)', ease: 'none',
      scrollTrigger: { trigger: '.story__photo', start: 'top 95%', end: 'top 35%', scrub: true } });
    gsap.from('.story__intro', { y: 40, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.story__text', start: 'top 80%', toggleActions: 'play none none reverse' } });
    gsap.from('.story .round', { scale: 0.6, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.story .facts', start: 'top 70%', toggleActions: 'play none none reverse' } });
  }
  const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+<>/';
  const decode = el => {
    const final = el.dataset.final;
    let f = 0; const total = 22;
    clearInterval(el._t);
    el._t = setInterval(() => {
      f++;
      el.textContent = [...final].map((ch, i) => ch === ' ' || i < (f / total) * final.length ? ch : glyphs[Math.floor(Math.random() * glyphs.length)]).join('');
      if (f >= total) { clearInterval(el._t); el.textContent = final; }
    }, 34);
  };
  if (anim) $$('[data-decode]').forEach((el, i) => {
    el.dataset.final = el.textContent;
    ScrollTrigger.create({ trigger: el, start: 'top 88%', onEnter: () => setTimeout(() => decode(el), i * 140), onEnterBack: () => decode(el) });
    if (fine) el.parentElement.addEventListener('mouseenter', () => decode(el));
  });

  /* ---------- contact: rising title, spinning sticker, copy email, TAWHID wordmark ---------- */
  const rise = $('[data-rise]');
  if (rise && anim) {
    const wrapWords = n => [...n.childNodes].map(ch => {
      if (ch.nodeType === 3) return ch.textContent.split(/(\s+)/).map(w => w.trim() ? `<span class="w"><span>${w}</span></span>` : w).join('');
      return `<${ch.nodeName.toLowerCase()}>${wrapWords(ch)}</${ch.nodeName.toLowerCase()}>`;
    }).join('');
    rise.innerHTML = wrapWords(rise);
    gsap.from($$('.w > span', rise), { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.05,
      scrollTrigger: { trigger: rise, start: 'top 85%', toggleActions: 'play none none reverse' } });
  }
  const ring = $('#stickerRing'), sticker = $('#sticker');
  if (ring && anim) {
    const spin = gsap.to(ring, { rotation: 360, duration: 18, ease: 'none', repeat: -1, transformOrigin: '50% 50%' });
    const fast = on => gsap.to(spin, { timeScale: on ? 5 : 1, duration: 0.6, ease: 'power2.out' });
    sticker.addEventListener('mouseenter', () => fast(true));
    sticker.addEventListener('mouseleave', () => fast(false));
    sticker.addEventListener('touchstart', () => { fast(true); setTimeout(() => fast(false), 1200); }, { passive: true });
    // spins a little faster while the page scrolls
    ScrollTrigger.create({ trigger: '.contact', start: 'top bottom', end: 'bottom top', onUpdate: s => { if (!sticker.matches(':hover')) spin.timeScale(1 + Math.min(Math.abs(s.getVelocity()) / 400, 4)); } });
    gsap.from(sticker, { scale: 0.5, rotation: -40, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.contact__row', start: 'top 85%', toggleActions: 'play none none reverse' } });
    gsap.from('.contact__links .pill', { x: 60, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: '.contact__row', start: 'top 85%', toggleActions: 'play none none reverse' } });
  }
  $$('[data-copy]').forEach(b => {
    const hint = $('.pill__hint', b);
    const done = ok => { hint.textContent = ok ? 'Copied ✓' : 'Opening mail…'; b.classList.toggle('is-copied', ok); setTimeout(() => { hint.textContent = 'Tap to copy'; b.classList.remove('is-copied'); }, 2200); };
    tap(b, e => {
      e.preventDefault();
      const text = b.dataset.copy;
      const fallback = () => { try { const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); if (ok) return done(true); } catch (err) {} done(false); location.href = 'mailto:' + text; };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(() => done(true), fallback); else fallback();
    });
  });
  const bigname = $('#bigname');
  if (bigname && anim) {
    gsap.fromTo($$('span', bigname), { yPercent: 105 }, { yPercent: 0, ease: 'none', stagger: 0.12,
      scrollTrigger: { trigger: bigname, start: 'top bottom', end: 'bottom bottom', scrub: true } });
  }

  /* ---------- Dhaka clock ---------- */
  const clock = $('#clock');
  const tick = () => { try { clock.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dhaka' }).format(new Date()) + ' GMT+6'; } catch (e) {} };
  tick(); setInterval(tick, 30000);

  addEventListener('load', () => { if (window.ScrollTrigger) ScrollTrigger.refresh(); });
})();
