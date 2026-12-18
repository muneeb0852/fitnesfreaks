/* Fitness Freak Gym Melody — website demo (v3) interactions */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const wide = matchMedia('(min-width: 861px)');

  /* ---------- Smooth scrolling (Lenis, if it loaded) ---------- */
  let lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new window.Lenis({ duration: 1.15, smoothWheel: true });
    lenis.stop();
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }

  /* ---------- Section links: a full-screen wipe, then a jump ---------- */
  const wipe = $('.wipe');
  const wipeLabel = $('.wipe-label');
  let wiping = false;
  function jumpTo(target, isTop) {
    if (lenis) lenis.scrollTo(isTop ? 0 : target, { immediate: true, force: true });
    else scrollTo(0, isTop ? 0 : target.getBoundingClientRect().top + scrollY);
  }
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    const isTop = id === '#top';
    const target = isTop ? document.documentElement : $(id);
    if (!target) return;
    e.preventDefault();
    setMenu(false);
    const label = a.dataset.label;
    if (reduce || !label || wiping) {
      if (lenis) lenis.scrollTo(isTop ? 0 : target, { duration: 1.6 });
      else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
      return;
    }
    wiping = true;
    wipeLabel.textContent = label;
    wipe.classList.remove('out');
    void wipe.offsetWidth;
    wipe.classList.add('in');
    setTimeout(() => {
      jumpTo(target, isTop);
      lastY = -1;
      wipe.classList.remove('in');
      wipe.classList.add('out');
      setTimeout(() => { wipe.classList.remove('out'); wiping = false; }, 800);
    }, 820);
  }));

  /* ---------- Text scramble (eyebrows and the hero kicker) ---------- */
  const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=/<>';
  function scramble(el) {
    if (reduce || el.dataset.done) return;
    el.dataset.done = '1';
    const final = el.textContent;
    let step = 0;
    const total = final.length + 12;
    const timer = setInterval(() => {
      step += 1;
      let out = '';
      for (let i = 0; i < final.length; i++) {
        const c = final[i];
        if (c === ' ' || i < step - 10) out += c;
        else if (i < step) out += glyphs[(Math.random() * glyphs.length) | 0];
        else out += ' ';
      }
      el.textContent = out;
      if (step >= total) { clearInterval(timer); el.textContent = final; }
    }, 28);
  }

  /* ---------- Hero title: line one rises letter by letter ---------- */
  // Letters are grouped per word so a word never breaks across lines.
  $$('[data-chars]').forEach((el) => {
    let i = 0;
    el.innerHTML = el.textContent.split(' ').map((word) => {
      const letters = [...word].map((c) => `<span class="ch" style="--ci:${i++}">${c}</span>`).join('');
      i++;
      return `<span class="word">${letters}</span>`;
    }).join('<span class="ch sp"> </span>');
  });

  /* ---------- Loader: waits for the hero photo and fonts ---------- */
  const loader = $('.loader');
  const num = $('.loader-num');
  const heroImg = $('.hero-media img');
  let assetsReady = false;
  Promise.all([
    heroImg.complete ? Promise.resolve() : new Promise((r) => { heroImg.onload = r; heroImg.onerror = r; }),
    document.fonts ? document.fonts.ready : Promise.resolve(),
  ]).then(() => { assetsReady = true; });
  const t0 = performance.now();
  const minTime = reduce ? 200 : 1700;
  let finished = false;
  function finishLoading() {
    if (finished) return;
    finished = true;
    loader.style.setProperty('--p', 1);
    num.textContent = '100%';
    body.classList.remove('is-loading');
    body.classList.add('is-ready');
    if (lenis) lenis.start();
    setTimeout(() => loader.remove(), 1400);
    setTimeout(() => scramble($('.hero-kicker')), 300);
    // After the cards have flown in, make them respond quickly to hover.
    setTimeout(() => $('.hero-stack').classList.add('stack-live'), 2900);
  }
  window.ffFinishLoading = finishLoading;
  // Time-based, so a slow or throttled frame rate can't stall it.
  (function load() {
    if (finished) return;
    const k = ease(clamp((performance.now() - t0) / minTime));
    const shown = assetsReady ? k : Math.min(0.9, k);
    loader.style.setProperty('--p', shown.toFixed(3));
    num.textContent = `${Math.round(shown * 100)}%`;
    if (assetsReady && k >= 1) return finishLoading();
    setTimeout(load, 30);
  })();

  /* ---------- Cursor, magnetic buttons, hero mouse effects ---------- */
  const cursor = $('.cursor');
  const cursorLabel = $('.cursor-label');
  let mx = -100, my = -100;
  if (fine && !reduce) {
    let cx = mx, cy = my;
    addEventListener('mousemove', (e) => { mx = e.clientX; my = e.clientY; body.classList.add('has-cursor'); }, { passive: true });
    document.addEventListener('mouseleave', () => body.classList.remove('has-cursor'));
    document.addEventListener('mouseover', (e) => {
      const lab = e.target.closest('[data-cursor]');
      const link = e.target.closest('a, button, input, .prog');
      cursor.classList.toggle('label', !!lab);
      cursor.classList.toggle('link', !lab && !!link);
      if (lab) cursorLabel.textContent = lab.dataset.cursor;
    });
    (function follow() {
      cx += (mx - cx) * 0.2; cy += (my - cy) * 0.2;
      cursor.style.transform = `translate(${cx}px, ${cy}px)`;
      requestAnimationFrame(follow);
    })();

    $$('.magnetic').forEach((el) => {
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });

    // Spotlight and 3D photo stack follow the mouse.
    const hero = $('.hero');
    const tilt = $('.stack-tilt');
    hero.addEventListener('mousemove', (e) => {
      const r = hero.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      hero.style.setProperty('--sx', `${x}px`);
      hero.style.setProperty('--sy', `${y}px`);
      tilt.style.setProperty('--ry', `${((x / r.width - 0.5) * 22).toFixed(2)}deg`);
      tilt.style.setProperty('--rx', `${((y / r.height - 0.5) * -14).toFixed(2)}deg`);
    });
    hero.addEventListener('mouseleave', () => { tilt.style.setProperty('--ry', '0deg'); tilt.style.setProperty('--rx', '0deg'); });

    // Bento: one spotlight that glides across every tile.
    const bento = $('.bento');
    const tiles = $$('.tile', bento);
    bento.addEventListener('mousemove', (e) => {
      tiles.forEach((t) => {
        const r = t.getBoundingClientRect();
        t.style.setProperty('--gx', `${e.clientX - r.left}px`);
        t.style.setProperty('--gy', `${e.clientY - r.top}px`);
      });
    });
    bento.addEventListener('mouseleave', () => tiles.forEach((t) => { t.style.setProperty('--gx', '-999px'); t.style.setProperty('--gy', '-999px'); }));
  }

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add('in');
      if (en.target.hasAttribute('data-scramble')) scramble(en.target);
      io.unobserve(en.target);
    });
  }, { threshold: 0.2, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal, .reveal-lines').forEach((el) => io.observe(el));
  // Clipped elements never count as visible to IntersectionObserver: check their position instead.
  let clipPending = $$('.reveal-clip');

  /* Count-up numbers */
  const cio = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      cio.unobserve(en.target);
      const el = en.target;
      const to = parseFloat(el.dataset.to);
      const dec = Number(el.dataset.dec || 0);
      const start = performance.now();
      (function count() {
        const k = clamp((performance.now() - start) / (reduce ? 1 : 1600));
        el.textContent = (to * ease(k)).toFixed(dec);
        if (k < 1) setTimeout(count, 16);
      })();
    });
  }, { threshold: 0.6 });
  $$('.count').forEach((el) => cio.observe(el));

  /* Footer word rises when the footer shows */
  const footer = $('.footer');
  new IntersectionObserver(([en]) => { if (en.isIntersecting) footer.classList.add('in'); }, { threshold: 0.25 }).observe(footer);

  /* ---------- Manifesto: split into words that light up while scrolling ---------- */
  const mani = $('[data-words]');
  const maniItems = [];
  [...mani.childNodes].forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
        const w = document.createElement('span');
        w.className = 'w';
        w.textContent = part;
        frag.appendChild(w);
        maniItems.push({ el: w, pill: false });
      });
      node.replaceWith(frag);
    } else if (node.classList && node.classList.contains('mani-pill')) {
      maniItems.push({ el: node, pill: true });
    }
  });

  /* ---------- Pinned and scroll-linked sections ---------- */
  const hero = $('.hero');
  const code = $('.code');
  const codeMask = $('.code-mask');
  const codeHole = $('.code-hole');
  // Zoom into the middle of the "i" in PAIN, so the photo fills the screen
  // through the letter instead of through the dark gaps.
  const aimCode = () => {
    if (!codeMask || !codeHole) return;
    const x = codeHole.offsetLeft + codeHole.offsetWidth / 2;
    const y = codeHole.offsetTop + codeHole.offsetHeight * 0.55;
    codeMask.style.transformOrigin = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
  };
  aimCode();
  addEventListener('resize', aimCode);
  if (document.fonts) document.fonts.ready.then(aimCode);
  const reel = $('.reel');
  const tapes = $('.tapes');
  const tapeMoves = $$('.tape-move');
  const cards = $$('.scard');
  const cloud = $('.cloud');
  const cloudCenter = $('.cloud-center');
  const inside = $('.inside');
  const insideTrack = $('.inside-track');
  const insideCur = $('.inside-count .cur');
  const insideBar = $('.inside-bar');
  const shots = $$('.shot');
  let insideDist = 0;

  function sizeInside() {
    if (!wide.matches) {
      inside.style.height = '';
      insideTrack.style.transform = '';
      insideDist = 0;
      return;
    }
    insideDist = Math.max(0, insideTrack.scrollWidth - innerWidth);
    inside.style.height = `${insideDist + innerHeight}px`;
  }
  const pinProgress = (el) => {
    const r = el.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - innerHeight));
  };
  const onScreen = (r, pad = 0) => r.bottom > -pad && r.top < innerHeight + pad;

  /* ---------- One loop for every scroll effect ---------- */
  const nav = $('.nav');
  const bar = $('.progress');
  const plx = $$('.plx');
  let lastY = -1;
  let prevY = scrollY;

  function frame() {
    const y = scrollY;
    if (y !== lastY) {
      const delta = y - prevY;
      prevY = y;
      const vh = innerHeight;
      const max = document.documentElement.scrollHeight - vh;
      bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
      nav.classList.toggle('solid', y > 60);
      body.classList.toggle('past-hero', y > vh * 0.6);
      if (Math.abs(delta) > 4 && !body.classList.contains('menu-open')) nav.classList.toggle('away', delta > 0 && y > vh * 0.8);

      if (!reduce) {
        // Hero shrinks into a rounded card as it leaves.
        if (y < vh * 1.3) {
          hero.style.setProperty('--hp', clamp(y / vh).toFixed(4));
          heroImg.style.setProperty('--hy', `${y * 0.3}px`);
        }

        const tr = tapes.getBoundingClientRect();
        if (onScreen(tr, 100)) {
          const off = (tr.top + tr.height / 2 - vh / 2) * 0.35;
          tapeMoves[0].style.setProperty('--tx', `${off.toFixed(1)}px`);
          tapeMoves[1].style.setProperty('--tx', `${(-off).toFixed(1)}px`);
        }

        // Freak code: hold the letters briefly, then zoom into them.
        const cp = pinProgress(code);
        const ct = clamp((cp - 0.12) / 0.72);
        code.style.setProperty('--p', cp.toFixed(4));
        code.style.setProperty('--t', ct.toFixed(4));
        code.style.setProperty('--zs', (1 + Math.pow(ct, 3) * 38).toFixed(3));
        reel.style.setProperty('--r', pinProgress(reel).toFixed(4));

        // Stacking cards: each card shrinks and darkens as later ones slide over it.
        const rects = cards.map((c) => c.getBoundingClientRect());
        cards.forEach((c, i) => {
          let cover = 0;
          for (let j = i + 1; j < cards.length; j++) cover += clamp(1 - (rects[j].top - rects[i].top) / rects[i].height);
          c.style.setProperty('--ss', (1 - cover * 0.05).toFixed(4));
          c.style.setProperty('--sd', Math.min(0.55, cover * 0.28).toFixed(3));
        });

        // Photo cloud gathers around the rating.
        const c = ease(clamp(pinProgress(cloud) / 0.7));
        cloud.style.setProperty('--c', c.toFixed(4));
        cloudCenter.classList.toggle('in', c > 0.75);

        // Footer content slides up from under the page.
        const fr = footer.getBoundingClientRect();
        if (fr.top < vh) footer.style.setProperty('--fy', `${(-(1 - clamp((vh - fr.top) / vh)) * 0.35 * vh).toFixed(1)}px`);

        plx.forEach((el) => {
          const r = el.parentElement.getBoundingClientRect();
          if (!onScreen(r, 200)) return;
          el.style.setProperty('--py', `${((r.top + r.height / 2 - vh / 2) * -0.1).toFixed(1)}px`);
        });
      }

      // Manifesto words light up one by one.
      const mr = mani.getBoundingClientRect();
      if (onScreen(mr, 200)) {
        const p = reduce ? 1 : clamp((vh * 0.82 - mr.top) / (mr.height + vh * 0.3));
        const n = maniItems.length;
        maniItems.forEach((it, i) => {
          const v = clamp(p * (n + 2) - i);
          if (it.pill) it.el.style.setProperty('--o2', v > 0.4 ? 1 : 0);
          else it.el.style.setProperty('--o', (0.13 + v * 0.87).toFixed(3));
        });
      }

      if (insideDist > 0) {
        const p = pinProgress(inside);
        insideTrack.style.transform = `translate3d(${(-p * insideDist).toFixed(1)}px,0,0)`;
        insideBar.style.setProperty('--g', p.toFixed(4));
        insideCur.textContent = String(Math.round(p * (shots.length - 1)) + 1).padStart(2, '0');
        shots.forEach((s) => {
          const r = s.getBoundingClientRect();
          const off = (r.left + r.width / 2 - innerWidth / 2) / innerWidth;
          s.querySelector('img').style.setProperty('--sx', `${(off * -40).toFixed(1)}px`);
        });
      }

      if (clipPending.length) {
        clipPending = clipPending.filter((el) => {
          if (el.getBoundingClientRect().top < vh * 0.9) { el.classList.add('in'); return false; }
          return true;
        });
      }
      lastY = y;
    }
    requestAnimationFrame(frame);
  }

  /* ---------- Video reel: plays only while on screen ---------- */
  const video = $('.reel-video');
  const soundBtn = $('.sound');
  new IntersectionObserver(([en]) => {
    if (en.isIntersecting) video.play().catch(() => {});
    else video.pause();
  }, { threshold: 0.25 }).observe(video);
  const toggleSound = () => {
    video.muted = !video.muted;
    soundBtn.setAttribute('aria-pressed', String(!video.muted));
    soundBtn.setAttribute('aria-label', video.muted ? 'Turn sound on' : 'Turn sound off');
    if (!video.muted) video.play().catch(() => {});
  };
  $('.reel-card').addEventListener('click', toggleSound);

  /* ---------- Program hover preview ---------- */
  const preview = $('.prog-preview');
  const previewImg = $('img', preview);
  if (fine) {
    let px = 0, py = 0, tx = 0, ty = 0, on = false, lastX = 0;
    $$('.prog').forEach((row) => {
      row.addEventListener('mouseenter', () => {
        previewImg.src = row.dataset.img;
        on = true;
        preview.style.setProperty('--s', '1');
      });
      row.addEventListener('mouseleave', () => { on = false; preview.style.setProperty('--s', '0'); });
    });
    addEventListener('mousemove', (e) => { tx = e.clientX; ty = e.clientY; }, { passive: true });
    (function move() {
      px += (tx - px) * 0.12; py += (ty - py) * 0.12;
      const tilt = clamp((px - lastX) * 0.4, -12, 12);
      lastX = px;
      if (on) {
        preview.style.setProperty('--x', `${px.toFixed(1)}px`);
        preview.style.setProperty('--y', `${py.toFixed(1)}px`);
        preview.style.setProperty('--rot', `${tilt.toFixed(1)}deg`);
      }
      requestAnimationFrame(move);
    })();
  }

  /* ---------- Membership period switch ---------- */
  const knob = $('.switch-knob');
  const swButtons = $$('.switch button');
  const placeKnob = (b) => {
    knob.style.width = `${b.offsetWidth}px`;
    knob.style.transform = `translateX(${b.offsetLeft}px)`;
  };
  swButtons.forEach((b) => b.addEventListener('click', () => {
    if (b.classList.contains('on')) return;
    swButtons.forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
    placeKnob(b);
    const period = b.dataset.period;
    $$('.amt').forEach((a, i) => {
      setTimeout(() => {
        a.classList.add('swap');
        setTimeout(() => { a.textContent = a.dataset[period]; a.classList.remove('swap'); }, 260);
      }, i * 70);
    });
    $$('.per').forEach((p) => { p.textContent = period === 'm' ? '/ month' : '/ 3 months'; });
  }));

  /* ---------- FAQ accordion (one open at a time) ---------- */
  const qs = $$('.q');
  qs.forEach((q) => q.addEventListener('click', () => {
    const open = q.getAttribute('aria-expanded') === 'true';
    qs.forEach((x) => x.setAttribute('aria-expanded', 'false'));
    q.setAttribute('aria-expanded', String(!open));
  }));

  /* ---------- Mobile menu ---------- */
  const burger = $('.burger');
  const menu = $('.menu');
  function setMenu(open) {
    body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.setAttribute('aria-hidden', String(!open));
    if (open) { nav.classList.remove('away'); if (lenis) lenis.stop(); } else if (lenis && body.classList.contains('is-ready')) lenis.start();
  }
  burger.addEventListener('click', () => setMenu(!body.classList.contains('menu-open')));

  /* ---------- Live Islamabad clocks ---------- */
  const clocks = $$('.js-clock');
  const tick = () => {
    const t = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Karachi', hour: '2-digit', minute: '2-digit' });
    clocks.forEach((c) => { c.textContent = t; });
  };
  tick();
  setInterval(tick, 10000);

  /* ---------- Layout ---------- */
  function layout() {
    sizeInside();
    placeKnob($('.switch button.on'));
    lastY = -1;
  }
  layout();
  if (document.fonts) document.fonts.ready.then(layout);
  addEventListener('load', layout);
  addEventListener('resize', layout);
  wide.addEventListener('change', layout);
  requestAnimationFrame(frame);
})();
