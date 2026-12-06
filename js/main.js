/* Metro Man Force – scroll animation, scene switching and small interactions. No libraries. */
(function () {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Draw each background scene into its layer.
  const sceneEls = {};
  function drawScenes() {
    document.querySelectorAll('.scene').forEach((el) => {
      const name = el.dataset.name;
      if (window.MMFScenes && window.MMFScenes[name]) el.innerHTML = window.MMFScenes[name]();
      sceneEls[name] = el;
    });
  }
  drawScenes();

  // Theme switch (dark is the default; the choice is remembered on this device).
  const themeBtn = document.querySelector('.theme-toggle');
  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    themeBtn.setAttribute('aria-label', theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
    themeBtn.querySelector('.theme-toggle__text').textContent = theme === 'light' ? 'Dark' : 'Light';
    document.querySelector('meta[name="theme-color"]').setAttribute('content', theme === 'light' ? '#ffffff' : '#0E1D4A');
  }
  applyTheme(document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
  themeBtn.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    applyTheme(next);
    try { localStorage.setItem('mmf-theme', next); } catch (e) { /* storage blocked */ }
    drawScenes();
    current = null;
    onScroll();
  });

  // 2. Intro loader.
  // Full intro only on the first visit of a session; quick after that.
  let seen = false;
  try { seen = sessionStorage.getItem('mmf-intro') === '1'; sessionStorage.setItem('mmf-intro', '1'); } catch (e) { /* storage blocked */ }
  window.addEventListener('load', () => setTimeout(() => document.body.classList.add('loaded'), reduceMotion || seen ? 0 : 1100));
  setTimeout(() => document.body.classList.add('loaded'), 3500); // safety net

  // 3. Split headings into words for the rise-up reveal.
  document.querySelectorAll('.split').forEach((el) => {
    let i = 0;
    const wrapWords = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const w = document.createElement('span'); w.className = 'word';
            const inner = document.createElement('span'); inner.textContent = part;
            inner.style.transitionDelay = (i++ * 0.07) + 's';
            w.appendChild(inner); frag.appendChild(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1 && child.tagName !== 'BR') {
          wrapWords(child);
        }
      });
    };
    wrapWords(el);
  });

  // 4. Reveal elements as they enter the screen (with a small stagger for groups).
  const revealObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const siblings = [...el.parentElement.children].filter((c) => c.classList.contains('reveal-card'));
      const idx = siblings.indexOf(el);
      if (idx > 0) el.style.transitionDelay = (idx * 0.09) + 's';
      el.classList.add('in');
      revealObs.unobserve(el);
    });
  }, { threshold: 0.18 });
  document.querySelectorAll('.reveal, .reveal-card, .split, .leader__photo').forEach((el) => revealObs.observe(el));

  // 5. Count-up numbers in the hero.
  const countObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target, end = +el.dataset.count, start = performance.now();
      const step = (t) => {
        const p = Math.min((t - start) / 1400, 1);
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      countObs.unobserve(el);
    });
  }, { threshold: 0.6 });
  document.querySelectorAll('[data-count]').forEach((el) => countObs.observe(el));

  // 6. Switch background scene to match the section nearest the middle of the screen,
  //    and move scene layers at different speeds (parallax).
  const panels = [...document.querySelectorAll('[data-scene]')];
  const navLinks = [...document.querySelectorAll('.nav__links a')];
  const nav = document.querySelector('.nav');
  const bar = document.querySelector('.progress span');
  let current = null;

  function setScene(name) {
    if (name === current) return;
    Object.entries(sceneEls).forEach(([n, el]) => el.classList.toggle('is-active', n === name));
    current = name;
  }

  function onScroll() {
    const y = window.scrollY, vh = window.innerHeight, mid = vh * 0.5;
    const max = document.documentElement.scrollHeight - vh;
    bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    nav.classList.toggle('is-scrolled', y > 40);
    const c = document.getElementById('contact').getBoundingClientRect();
    document.body.classList.toggle('near-contact', c.top < vh * 0.8);

    let active = panels[0];
    for (const p of panels) {
      const r = p.getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid) { active = p; break; }
    }
    setScene(active.dataset.scene);

    if (!reduceMotion && sceneEls[current]) {
      const local = active.getBoundingClientRect().top; // how far into the section
      const layers = sceneEls[current].querySelectorAll('.layer');
      const speed = { 'layer-far': 0.04, 'layer-mid': 0.09, 'layer-near': 0.16 };
      layers.forEach((l) => {
        const k = speed[[...l.classList].find((c) => speed[c])] || 0;
        l.style.transform = `translateY(${(-local * k).toFixed(1)}px)`;
      });
    }

    const id = active.id || (active.closest('[id]') && active.closest('[id]').id);
    navLinks.forEach((a) => {
      const target = document.querySelector(a.getAttribute('href'));
      const r = target.getBoundingClientRect();
      const on = r.top <= mid && r.bottom > mid;
      a.classList.toggle('is-current', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    void id;
  }

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(() => { onScroll(); ticking = false; }); ticking = true; }
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  // 7. Cursor glow, magnetic buttons and 3D tilt on advice cards (desktop pointers only).
  if (window.matchMedia('(pointer: fine)').matches && !reduceMotion) {
    const glow = document.querySelector('.cursor-glow');
    window.addEventListener('mousemove', (e) => { glow.style.left = e.clientX + 'px'; glow.style.top = e.clientY + 'px'; });

    document.querySelectorAll('.magnetic').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const r = btn.getBoundingClientRect();
        btn.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
      });
      btn.addEventListener('mouseleave', () => { btn.style.transform = ''; });
    });

    document.querySelectorAll('.tip').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 14}deg) translateZ(10px)`;
      });
      card.addEventListener('mouseleave', () => { card.style.transform = ''; });
    });
  }

  // 8. Mobile menu.
  const toggle = document.querySelector('.nav__toggle');
  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', open);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { nav.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); toggle.focus(); }
  });
  navLinks.forEach((a) => a.addEventListener('click', () => { nav.classList.remove('is-open'); toggle.setAttribute('aria-expanded', 'false'); }));

  document.getElementById('year').textContent = new Date().getFullYear();
})();
