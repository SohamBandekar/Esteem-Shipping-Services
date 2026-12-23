/* ==========================================================================
   Esteem Shipping Services — Unified Motion Choreography Engine
   GPU-composited animations, masked typography, damped scroll parallax,
   View Transitions coordination, and tactile UI helpers.
   ========================================================================== */

(function () {
  'use strict';

  const docEl = document.documentElement;
  docEl.classList.add('motion-ready');

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isReduced = () => reducedMotionQuery.matches;

  const EASINGS = {
    outExpo: 'cubic-bezier(0.16, 1, 0.3, 1)',
    smooth: 'cubic-bezier(0.22, 1, 0.36, 1)',
    inOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
    tactile: 'cubic-bezier(0.2, 0.85, 0.3, 1)'
  };

  /* ---------- Safe Web Animations API Wrapper ---------- */
  function playWAAPI(el, keyframes, options) {
    if (!el || isReduced() || typeof el.animate !== 'function') return null;
    try {
      return el.animate(keyframes, options);
    } catch (_) {
      return null;
    }
  }

  /* ---------- Typographic Splitters (No Mid-Word Break, A11y Safe) ---------- */
  function buildWordMaskFragment(text, mode) {
    const frag = document.createDocumentFragment();
    const parts = text.split(/(\s+)/);

    parts.forEach((part) => {
      if (!part) return;
      if (/^\s+$/.test(part)) {
        frag.appendChild(document.createTextNode(' '));
        return;
      }

      if (mode === 'chars') {
        const wordWrap = document.createElement('span');
        wordWrap.className = 'text-word-wrap';
        wordWrap.setAttribute('aria-hidden', 'true');

        Array.from(part).forEach((ch) => {
          const line = document.createElement('span');
          line.className = 'text-line';
          const charSpan = document.createElement('span');
          charSpan.className = 'text-char';
          charSpan.textContent = ch;
          line.appendChild(charSpan);
          wordWrap.appendChild(line);
        });
        frag.appendChild(wordWrap);
      } else {
        const line = document.createElement('span');
        line.className = 'text-line';
        line.setAttribute('aria-hidden', 'true');
        const wordSpan = document.createElement('span');
        wordSpan.className = 'text-word';
        wordSpan.textContent = part;
        line.appendChild(wordSpan);
        frag.appendChild(line);
      }
    });

    return frag;
  }

  function splitElementText(el, mode) {
    if (!el || el.dataset.splitDone === 'true') return [];
    const plainText = el.textContent.replace(/\s+/g, ' ').trim();
    if (!plainText) return [];

    if (!el.getAttribute('aria-label')) {
      el.setAttribute('aria-label', plainText);
    }

    // Preserve explicit <br> breaks while wrapping text nodes cleanly
    const segments = [];
    Array.from(el.childNodes).forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const txt = node.textContent.replace(/\s+/g, ' ');
        if (txt.trim()) {
          segments.push({ type: 'text', value: txt.trim() });
        }
      } else if (node.nodeName === 'BR') {
        segments.push({ type: 'br' });
      } else if (node.textContent && node.textContent.trim()) {
        segments.push({ type: 'text', value: node.textContent.replace(/\s+/g, ' ').trim() });
      }
    });

    el.replaceChildren();
    segments.forEach((seg, idx) => {
      if (seg.type === 'br') {
        el.appendChild(document.createElement('br'));
      } else {
        if (idx > 0 && segments[idx - 1].type === 'text') {
          el.appendChild(document.createTextNode(' '));
        }
        el.appendChild(buildWordMaskFragment(seg.value, mode));
      }
    });

    el.dataset.splitDone = 'true';
    el.classList.add('is-animated');
    return Array.from(el.querySelectorAll(mode === 'chars' ? '.text-char' : '.text-word'));
  }

  function animateMaskedHeadline(el, options) {
    if (!el) return;
    el.classList.add('is-animated');
    if (isReduced()) return;

    const opts = Object.assign(
      {
        mode: 'words',
        delay: 0,
        stagger: 38,
        duration: 720,
        yFrom: '112%'
      },
      options
    );

    const units = splitElementText(el, opts.mode);
    units.forEach((unit, idx) => {
      playWAAPI(
        unit,
        [
          { opacity: 0, transform: `translate3d(0, ${opts.yFrom}, 0)` },
          { opacity: 1, transform: 'translate3d(0, 0, 0)' }
        ],
        {
          duration: opts.duration,
          delay: opts.delay + idx * opts.stagger,
          easing: EASINGS.outExpo,
          fill: 'both'
        }
      );
    });
  }

  function animateEyebrow(el, delay) {
    if (!el) return;
    el.classList.add('is-animated');
    if (isReduced()) return;
    const computedTrack = getComputedStyle(el).letterSpacing || '0.14em';
    playWAAPI(
      el,
      [
        { opacity: 0, letterSpacing: '0.24em', transform: 'translate3d(0, 8px, 0)' },
        { opacity: 1, letterSpacing: computedTrack, transform: 'translate3d(0, 0, 0)' }
      ],
      {
        duration: 620,
        delay: delay || 0,
        easing: EASINGS.outExpo,
        fill: 'both'
      }
    );
  }

  /* ---------- Interactive Text Erase & Replacement ---------- */
  const activeTextSwaps = new WeakMap();

  function swapText(el, nextText, options) {
    if (!el) return;
    const opts = Object.assign({ duration: 240, yOffset: 6 }, options);
    const nextStr = String(nextText);
    const currentText = el.textContent.trim();
    if (currentText === nextStr.trim()) return;

    let target = el;
    if (el.matches && el.matches('button, .btn, .copy-btn')) {
      target = el.querySelector(':scope > [data-swap-label]');
      if (!target) {
        target = document.createElement('span');
        target.setAttribute('data-swap-label', '');
        target.style.display = 'inline-block';
        target.textContent = currentText;
        el.replaceChildren(target);
      }
    }

    const prevAnim = activeTextSwaps.get(target);
    if (prevAnim) {
      try {
        prevAnim.cancel();
      } catch (_) {}
    }

    if (isReduced() || typeof target.animate !== 'function') {
      target.textContent = nextStr;
      return;
    }

    const outAnim = target.animate(
      [
        { opacity: 1, transform: 'translate3d(0, 0, 0)' },
        { opacity: 0, transform: `translate3d(0, -${opts.yOffset}px, 0)` }
      ],
      {
        duration: Math.round(opts.duration * 0.55),
        easing: EASINGS.inOut,
        fill: 'forwards'
      }
    );
    activeTextSwaps.set(target, outAnim);

    outAnim.onfinish = () => {
      try {
        outAnim.cancel();
      } catch (_) {}
      target.textContent = nextStr;
      const inAnim = target.animate(
        [
          { opacity: 0, transform: `translate3d(0, ${opts.yOffset}px, 0)` },
          { opacity: 1, transform: 'translate3d(0, 0, 0)' }
        ],
        {
          duration: opts.duration,
          easing: EASINGS.outExpo
        }
      );
      activeTextSwaps.set(target, inAnim);
    };
  }

  /* ---------- Kinetic Hero Eyebrow Rotator (Index Page) ---------- */
  function initKineticHeroEyebrow(el) {
    if (!el || isReduced()) return;

    const phrases = [
      'Customs Clearing · Freight Forwarding · Logistics',
      'Nhava Sheva (INNSA) · Mumbai Port (INBOM) · BOM',
      'Import & Export Brokerage · FCL & LCL · Air Cargo',
      'DGFT IEC Registration · Multimodal Transit · Est. 1998'
    ];

    let index = 0;
    let timerId = null;
    let heroVisible = true;

    function renderChars(text, animateIn) {
      el.setAttribute('aria-label', text);
      el.replaceChildren();
      const wrap = document.createElement('span');
      wrap.setAttribute('aria-hidden', 'true');
      wrap.style.display = 'inline-block';

      const chars = Array.from(text).map((ch) => {
        const s = document.createElement('span');
        s.className = 'text-char';
        s.textContent = ch === ' ' ? '\u00A0' : ch;
        wrap.appendChild(s);
        return s;
      });
      el.appendChild(wrap);

      if (animateIn) {
        chars.forEach((c, i) => {
          playWAAPI(
            c,
            [
              { opacity: 0, transform: 'translate3d(0, 75%, 0)' },
              { opacity: 1, transform: 'translate3d(0, 0, 0)' }
            ],
            {
              duration: 420,
              delay: i * 10,
              easing: EASINGS.outExpo,
              fill: 'both'
            }
          );
        });
      }
      return chars;
    }

    function cycleNext() {
      if (!heroVisible || document.hidden || isReduced()) return;
      const currentChars = Array.from(el.querySelectorAll('.text-char'));
      if (currentChars.length === 0) {
        renderChars(phrases[0], false);
      }

      const activeChars = Array.from(el.querySelectorAll('.text-char'));
      const total = activeChars.length;
      let lastAnim = null;

      activeChars.forEach((c, i) => {
        const revIndex = total - 1 - i;
        const anim = playWAAPI(
          c,
          [
            { opacity: 1, transform: 'translate3d(0, 0, 0)' },
            { opacity: 0, transform: 'translate3d(0, -65%, 0)' }
          ],
          {
            duration: 240,
            delay: revIndex * 6,
            easing: EASINGS.inOut,
            fill: 'forwards'
          }
        );
        if (revIndex === total - 1) lastAnim = anim;
      });

      const switchToNext = () => {
        index = (index + 1) % phrases.length;
        renderChars(phrases[index], true);
      };

      if (lastAnim) {
        lastAnim.onfinish = switchToNext;
      } else {
        setTimeout(switchToNext, 340);
      }
    }

    // Track hero visibility so background tabs / lower scrolls pause CPU work
    const heroSection = el.closest('.hero');
    if (heroSection && 'IntersectionObserver' in window) {
      const heroObs = new IntersectionObserver(
        (entries) => {
          heroVisible = entries[0]?.isIntersecting ?? true;
        },
        { threshold: 0.05 }
      );
      heroObs.observe(heroSection);
    }

    setTimeout(() => {
      if (!isReduced()) {
        renderChars(phrases[0], false);
        timerId = window.setInterval(cycleNext, 4400);
      }
    }, 2200);

    reducedMotionQuery.addEventListener('change', (ev) => {
      if (ev.matches && timerId) {
        clearInterval(timerId);
        el.textContent = phrases[0];
      }
    });
  }

  /* ---------- Exponential Metric Count-Up ---------- */
  function animateCounter(el, delay) {
    if (!el || isReduced()) return;
    const original = el.textContent.trim();
    const match = original.match(/^([^\d]*)(\d+)(.*)$/);
    if (!match) return;

    const prefix = match[1];
    const target = Number(match[2]);
    const suffix = match[3];
    const startVal = target > 1000 ? target - 28 : 0;
    const duration = 1150;

    setTimeout(() => {
      const startTime = performance.now();
      function step(now) {
        const elapsed = Math.min(1, (now - startTime) / duration);
        // Exponential ease-out: 1 - 2^(-10t)
        const eased = elapsed === 1 ? 1 : 1 - Math.pow(2, -10 * elapsed);
        const val = Math.round(startVal + (target - startVal) * eased);
        el.textContent = `${prefix}${val}${suffix}`;
        if (elapsed < 1) {
          requestAnimationFrame(step);
        } else {
          el.textContent = original;
        }
      }
      requestAnimationFrame(step);
    }, delay || 0);
  }

  /* ---------- Hero & Page-Hero Choreography ---------- */
  function initHeroSequence() {
    const hero = document.querySelector('.hero');
    if (hero) {
      const mediaImg = hero.querySelector('.hero__media img');
      const eyebrow = hero.querySelector('.hero__eyebrow');
      const title = hero.querySelector('.hero__title');
      const subtitle = hero.querySelector('.hero__subtitle');
      const actions = hero.querySelector('.hero__actions');
      const metrics = Array.from(hero.querySelectorAll('.metric'));

      if (mediaImg && !isReduced()) {
        playWAAPI(
          mediaImg,
          [
            { transform: 'scale(1.11) translate3d(0, 0, 0)' },
            { transform: 'scale(1.05) translate3d(0, 0, 0)' }
          ],
          { duration: 1450, easing: EASINGS.outExpo, fill: 'forwards' }
        );
      }

      animateEyebrow(eyebrow, 40);
      if (title) {
        animateMaskedHeadline(title, {
          mode: 'chars',
          delay: 110,
          stagger: 16,
          duration: 780
        });
      }

      if (subtitle) {
        subtitle.classList.add('is-animated');
        playWAAPI(
          subtitle,
          [
            { opacity: 0, transform: 'translate3d(0, 18px, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' }
          ],
          { duration: 760, delay: 340, easing: EASINGS.outExpo, fill: 'both' }
        );
      }

      if (actions) {
        actions.classList.add('is-animated');
        Array.from(actions.children).forEach((btn, idx) => {
          playWAAPI(
            btn,
            [
              { opacity: 0, transform: 'translate3d(0, 16px, 0) scale(0.97)' },
              { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' }
            ],
            { duration: 640, delay: 460 + idx * 80, easing: EASINGS.outExpo, fill: 'both' }
          );
        });
      }

      metrics.forEach((metric, idx) => {
        playWAAPI(
          metric,
          [
            { opacity: 0, transform: 'translate3d(0, 14px, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' }
          ],
          { duration: 650, delay: 500 + idx * 70, easing: EASINGS.outExpo, fill: 'both' }
        );
        const valEl = metric.querySelector('.metric__value');
        animateCounter(valEl, 520 + idx * 70);
      });

      initKineticHeroEyebrow(eyebrow);
      return;
    }

    const pageHero = document.querySelector('.page-hero');
    if (pageHero) {
      const mediaImg = pageHero.querySelector('.page-hero__media img');
      const crumb = pageHero.querySelector('.breadcrumb');
      const title = pageHero.querySelector('.page-hero__title');
      const lead = pageHero.querySelector('.page-hero__lead');

      if (mediaImg && !isReduced()) {
        playWAAPI(
          mediaImg,
          [
            { opacity: 0.16, transform: 'scale(1.1) translate3d(0, 0, 0)' },
            { opacity: 0.28, transform: 'scale(1.05) translate3d(0, 0, 0)' }
          ],
          { duration: 1200, easing: EASINGS.outExpo, fill: 'forwards' }
        );
      }

      if (crumb) {
        playWAAPI(
          crumb,
          [
            { opacity: 0, transform: 'translate3d(0, 10px, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' }
          ],
          { duration: 540, delay: 40, easing: EASINGS.outExpo, fill: 'both' }
        );
      }

      if (title) {
        const len = title.textContent.trim().length;
        animateMaskedHeadline(title, {
          mode: len <= 28 ? 'chars' : 'words',
          delay: 90,
          stagger: len <= 28 ? 16 : 42,
          duration: 740
        });
      }

      if (lead) {
        lead.classList.add('is-animated');
        playWAAPI(
          lead,
          [
            { opacity: 0, transform: 'translate3d(0, 16px, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' }
          ],
          { duration: 720, delay: 250, easing: EASINGS.outExpo, fill: 'both' }
        );
      }
    }
  }

  /* ---------- Progressive Scroll-Linked Word Luminance ---------- */
  const scrollTextTargets = [];

  function initScrollText() {
    if (isReduced()) return;
    const candidates = document.querySelectorAll('.split-layout__sticky .section-subtitle, .mv-card p');
    candidates.forEach((el) => {
      if (el.dataset.scrollWordsReady === 'true') return;
      const text = el.textContent.replace(/\s+/g, ' ').trim();
      if (!text) return;
      if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', text);

      const words = [];
      el.replaceChildren();
      text.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          el.appendChild(document.createTextNode(' '));
        } else {
          const span = document.createElement('span');
          span.className = 'scroll-word';
          span.setAttribute('aria-hidden', 'true');
          span.textContent = part;
          span.style.opacity = '0.28';
          el.appendChild(span);
          words.push(span);
        }
      });

      el.dataset.scrollWordsReady = 'true';
      scrollTextTargets.push({ el, words, top: 0, height: 0, completed: false });
    });
  }

  /* ---------- Scroll Choreography & Damped Parallax Engine ---------- */
  let parallaxTargets = [];
  let heroParallax = null;
  let pageHeroParallax = null;
  let docHeight = 1;
  let winH = window.innerHeight;
  let rafId = null;
  let currentScroll = window.scrollY;

  function cacheGeometry() {
    winH = window.innerHeight || 800;
    docHeight = Math.max(1, document.documentElement.scrollHeight - winH);

    const scrollY = window.scrollY;
    const heroEl = document.querySelector('.hero');
    if (heroEl) {
      const img = heroEl.querySelector('.hero__media img');
      const content = heroEl.querySelector('.hero__content');
      if (img) {
        const rect = heroEl.getBoundingClientRect();
        heroParallax = {
          img,
          content,
          top: rect.top + scrollY,
          height: rect.height || 640
        };
      }
    }

    const pHeroEl = document.querySelector('.page-hero');
    if (pHeroEl) {
      const img = pHeroEl.querySelector('.page-hero__media img');
      if (img) {
        const rect = pHeroEl.getBoundingClientRect();
        pageHeroParallax = { img, top: rect.top + scrollY, height: rect.height || 320 };
      }
    }

    parallaxTargets = Array.from(document.querySelectorAll('.editorial-row__media')).map((frame) => {
      const rect = frame.getBoundingClientRect();
      return {
        img: frame.querySelector('img'),
        top: rect.top + scrollY,
        height: rect.height || 300
      };
    }).filter((item) => item.img);

    scrollTextTargets.forEach((entry) => {
      const rect = entry.el.getBoundingClientRect();
      entry.top = rect.top + scrollY;
      entry.height = rect.height || 100;
    });
  }

  function applyScrollFrame() {
    const targetScroll = window.scrollY;
    // Damped lerp for buttery parallax without fighting native scrolling
    const delta = targetScroll - currentScroll;
    if (Math.abs(delta) < 0.25) {
      currentScroll = targetScroll;
    } else {
      currentScroll += delta * 0.18;
    }

    // 1. Header Scroll Progress Hairline (instant response to native scroll)
    const progress = Math.max(0, Math.min(1, targetScroll / docHeight));
    docEl.style.setProperty('--scroll-progress', progress.toFixed(4));

    if (!isReduced()) {
      // 2. Hero Parallax Depth
      if (heroParallax && currentScroll <= heroParallax.height + 120) {
        const ratio = Math.max(0, Math.min(1, currentScroll / heroParallax.height));
        const imgY = ratio * 64;
        heroParallax.img.style.transform = `scale(1.05) translate3d(0, ${imgY.toFixed(2)}px, 0)`;
        if (heroParallax.content) {
          const contentY = ratio * -24;
          const contentOp = Math.max(0, 1 - ratio * 1.15);
          heroParallax.content.style.transform = `translate3d(0, ${contentY.toFixed(2)}px, 0)`;
          heroParallax.content.style.opacity = contentOp.toFixed(3);
        }
      }

      // 3. Inner Page Hero Parallax
      if (pageHeroParallax && currentScroll <= pageHeroParallax.height + 80) {
        const ratio = Math.max(0, Math.min(1, currentScroll / pageHeroParallax.height));
        const imgY = ratio * 38;
        pageHeroParallax.img.style.transform = `scale(1.05) translate3d(0, ${imgY.toFixed(2)}px, 0)`;
      }

      // 4. Editorial Photo Parallax Windows
      parallaxTargets.forEach((item) => {
        const start = item.top - winH;
        const end = item.top + item.height;
        if (currentScroll >= start && currentScroll <= end) {
          const t = (currentScroll - start) / (end - start);
          const offset = (t - 0.5) * 28;
          item.img.style.transform = `scale(1.06) translate3d(0, ${offset.toFixed(2)}px, 0)`;
        }
      });

      // 5. Scroll-Progressive Word Luminance
      scrollTextTargets.forEach((entry) => {
        const start = entry.top - winH * 0.92;
        const end = entry.top - winH * 0.34;
        const span = Math.max(120, end - start);
        const p = Math.max(0, Math.min(1, (targetScroll - start) / span));

        if (p >= 1 && entry.completed) return;
        const total = entry.words.length;
        const leadWindow = 2.5;
        entry.words.forEach((word, idx) => {
          const threshold = idx / Math.max(1, total - 1);
          const wordProgress = Math.max(0, Math.min(1, (p * (1 + leadWindow / total) - threshold) * (total / leadWindow)));
          const opacity = 0.28 + 0.72 * wordProgress;
          word.style.opacity = opacity.toFixed(3);
        });
        entry.completed = p >= 1;
      });
    }

    if (Math.abs(targetScroll - currentScroll) >= 0.25) {
      rafId = requestAnimationFrame(applyScrollFrame);
    } else {
      rafId = null;
    }
  }

  function requestScrollTick() {
    if (!rafId) {
      rafId = requestAnimationFrame(applyScrollFrame);
    }
  }

  /* ---------- Scroll-Triggered Section Choreography ---------- */
  function revealHeaderBlock(headerEl) {
    if (!headerEl || headerEl.dataset.headerAnimated === 'true') return;
    headerEl.dataset.headerAnimated = 'true';
    const eyebrow = headerEl.querySelector('.eyebrow');
    const title = headerEl.querySelector('.section-title, h2');
    const subtitle = headerEl.querySelector('.section-subtitle');
    const link = headerEl.querySelector('.text-link');

    animateEyebrow(eyebrow, 0);
    if (title) {
      animateMaskedHeadline(title, {
        mode: 'words',
        delay: eyebrow ? 70 : 0,
        stagger: 42,
        duration: 720
      });
    }
    if (subtitle && !subtitle.closest('.split-layout__sticky')) {
      playWAAPI(
        subtitle,
        [
          { opacity: 0, transform: 'translate3d(0, 14px, 0)' },
          { opacity: 1, transform: 'translate3d(0, 0, 0)' }
        ],
        { duration: 680, delay: 200, easing: EASINGS.outExpo, fill: 'both' }
      );
    }
    if (link) {
      playWAAPI(
        link,
        [
          { opacity: 0, transform: 'translate3d(-8px, 0, 0)' },
          { opacity: 1, transform: 'translate3d(0, 0, 0)' }
        ],
        { duration: 600, delay: 260, easing: EASINGS.outExpo, fill: 'both' }
      );
    }
  }

  function initScrollReveals() {
    const headers = Array.from(document.querySelectorAll('.section-header, .cta-band__inner'));
    const revealItems = Array.from(
      document.querySelectorAll(
        '.reveal, .hub-card, .detail-card, .expertise-tile, .mv-card, .capabilities-strip'
      )
    );

    if (isReduced() || !('IntersectionObserver' in window)) {
      revealItems.forEach((el) => el.classList.add('is-visible'));
      headers.forEach((h) => {
        h.dataset.headerAnimated = 'true';
      });
      return;
    }

    // Ensure elements marked dynamically with .reveal get staggered cleanly per visible batch
    const revealSet = new Set(revealItems);
    revealItems.forEach((el) => {
      if (!el.classList.contains('reveal')) el.classList.add('reveal');
    });

    const revealVisibleBatch = (entries, obs) => {
      const intersecting = entries.filter((e) => e.isIntersecting);
      intersecting.forEach((entry, idx) => {
        const el = entry.target;
        el.style.transitionDelay = `${Math.min(idx * 65, 320)}ms`;
        el.classList.add('is-visible');
        obs.unobserve(el);

        // Cascade inner service list items subtly
        const listItems = el.querySelectorAll('.service-card__list li, .check-list li');
        listItems.forEach((li, liIdx) => {
          playWAAPI(
            li,
            [
              { opacity: 0, transform: 'translate3d(-8px, 0, 0)' },
              { opacity: 1, transform: 'translate3d(0, 0, 0)' }
            ],
            { duration: 520, delay: 160 + liIdx * 55, easing: EASINGS.outExpo, fill: 'both' }
          );
        });
      });
    };

    const itemObserver = new IntersectionObserver(revealVisibleBatch, {
      threshold: 0.04,
      rootMargin: '0px 0px 90px 0px'
    });

    revealSet.forEach((el) => itemObserver.observe(el));

    const headerObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            revealHeaderBlock(entry.target);
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px 80px 0px' }
    );
    headers.forEach((h) => headerObserver.observe(h));

    // Jump-scroll / initial above-fold sweep so nothing above or near viewport stays hidden
    const sweepVisible = () => {
      const cutoff = window.innerHeight + 110;
      revealItems.forEach((el) => {
        if (!el.classList.contains('is-visible') && el.getBoundingClientRect().top < cutoff) {
          el.style.transitionDelay = '0ms';
          el.classList.add('is-visible');
          itemObserver.unobserve(el);
        }
      });
      headers.forEach((h) => {
        if (h.dataset.headerAnimated !== 'true' && h.getBoundingClientRect().top < cutoff) {
          revealHeaderBlock(h);
          headerObserver.unobserve(h);
        }
      });
    };

    sweepVisible();
    window.addEventListener('scroll', sweepVisible, { passive: true });
    window.addEventListener('hashchange', sweepVisible);
    // Final failsafe for fast programmatic jumps
    setTimeout(sweepVisible, 900);
  }

  /* ---------- Cursor Specular Sheen on Interactive Cards ---------- */
  function initPointerSheen() {
    if (isReduced() || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const selector = '.service-card, .industry-card, .detail-card, .review-card, .expertise-tile, .hub-card';

    document.addEventListener(
      'pointermove',
      (e) => {
        const card = e.target.closest?.(selector);
        if (!card) return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
        card.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
      },
      { passive: true }
    );
  }

  /* ---------- Component Animation Helpers (Shared by main/contact/track) ---------- */
  function animateAccordion(panel, open, onDone) {
    if (!panel) return;
    if (isReduced() || typeof panel.animate !== 'function') {
      panel.hidden = !open;
      if (onDone) onDone();
      return;
    }

    if (open) {
      panel.hidden = false;
      const targetHeight = panel.scrollHeight;
      const anim = panel.animate(
        [
          { opacity: 0, height: '0px', transform: 'translate3d(0, -6px, 0)' },
          { opacity: 1, height: `${targetHeight}px`, transform: 'translate3d(0, 0, 0)' }
        ],
        { duration: 360, easing: EASINGS.outExpo }
      );
      anim.onfinish = () => {
        panel.style.height = '';
        cacheGeometry();
        if (onDone) onDone();
      };
    } else {
      const startHeight = panel.scrollHeight;
      const anim = panel.animate(
        [
          { opacity: 1, height: `${startHeight}px`, transform: 'translate3d(0, 0, 0)' },
          { opacity: 0, height: '0px', transform: 'translate3d(0, -4px, 0)' }
        ],
        { duration: 260, easing: EASINGS.inOut }
      );
      anim.onfinish = () => {
        panel.hidden = true;
        panel.style.height = '';
        cacheGeometry();
        if (onDone) onDone();
      };
    }
  }

  function animateModalOpen(modal) {
    if (!modal) return;
    modal.hidden = false;
    modal.classList.remove('is-open');
    // Force one animation frame so transition runs from initial state
    requestAnimationFrame(() => {
      modal.classList.add('is-open');
    });
  }

  function animateModalClose(modal, onClosed) {
    if (!modal) return;
    if (isReduced()) {
      modal.classList.remove('is-open');
      modal.hidden = true;
      if (onClosed) onClosed();
      return;
    }
    modal.classList.remove('is-open');
    setTimeout(() => {
      modal.hidden = true;
      if (onClosed) onClosed();
    }, 260);
  }

  function animateStaggerChildren(container, selector, options) {
    if (!container || isReduced()) return;
    const opts = Object.assign({ stagger: 35, maxDelay: 240, y: 12, duration: 420 }, options);
    const items = Array.from(selector ? container.querySelectorAll(selector) : container.children);
    items.forEach((item, idx) => {
      playWAAPI(
        item,
        [
          { opacity: 0, transform: `translate3d(0, ${opts.y}px, 0)` },
          { opacity: 1, transform: 'translate3d(0, 0, 0)' }
        ],
        {
          duration: opts.duration,
          delay: Math.min(idx * opts.stagger, opts.maxDelay),
          easing: EASINGS.outExpo,
          fill: 'both'
        }
      );
    });
  }

  function animateStepPanel(panel, direction) {
    if (!panel || isReduced()) return;
    const xFrom = direction >= 0 ? 22 : -22;
    playWAAPI(
      panel,
      [
        { opacity: 0, transform: `translate3d(${xFrom}px, 0, 0)` },
        { opacity: 1, transform: 'translate3d(0, 0, 0)' }
      ],
      { duration: 360, easing: EASINGS.outExpo, fill: 'both' }
    );
    const title = panel.querySelector('.wizard-panel__title');
    if (title) {
      title.dataset.splitDone = '';
      animateMaskedHeadline(title, { mode: 'words', delay: 30, stagger: 34, duration: 520 });
    }
  }

  function animateErrorNudge(el) {
    if (!el || isReduced()) return;
    playWAAPI(
      el,
      [
        { opacity: 0, transform: 'translate3d(-6px, 0, 0)' },
        { opacity: 1, transform: 'translate3d(5px, 0, 0)' },
        { opacity: 1, transform: 'translate3d(-3px, 0, 0)' },
        { opacity: 1, transform: 'translate3d(0, 0, 0)' }
      ],
      { duration: 320, easing: EASINGS.smooth, fill: 'both' }
    );
  }

  /* ---------- Smooth Cross-Page Navigation Fallback & BFCache Restore ---------- */
  function initPageTransitions() {
    window.addEventListener('pageshow', () => {
      docEl.classList.remove('is-leaving');
      cacheGeometry();
      requestScrollTick();
    });

    // If native cross-document View Transitions are active, let the browser morph natively
    if ('onpageswap' in window || isReduced()) return;

    document.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const link = e.target.closest?.('a[href]');
      if (!link) return;
      if (link.target && link.target !== '_self') return;
      if (link.hasAttribute('download')) return;

      const rawHref = link.getAttribute('href') || '';
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) {
        return;
      }

      let targetUrl;
      try {
        targetUrl = new URL(link.href, window.location.href);
      } catch (_) {
        return;
      }

      if (targetUrl.origin !== window.location.origin) return;
      if (targetUrl.pathname === window.location.pathname && targetUrl.hash) return;

      e.preventDefault();
      docEl.classList.add('is-leaving');
      setTimeout(() => {
        window.location.href = targetUrl.href;
      }, 190);
    });
  }

  /* ---------- Initialization ---------- */
  function init() {
    initScrollText();
    initHeroSequence();
    initScrollReveals();
    initPointerSheen();
    initPageTransitions();

    cacheGeometry();
    applyScrollFrame();

    window.addEventListener('scroll', requestScrollTick, { passive: true });
    let resizeTimer = null;
    window.addEventListener(
      'resize',
      () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          cacheGeometry();
          requestScrollTick();
        }, 120);
      },
      { passive: true }
    );

    if ('ResizeObserver' in window) {
      const bodyObserver = new ResizeObserver(() => {
        cacheGeometry();
        requestScrollTick();
      });
      bodyObserver.observe(document.body);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.ESSMotion = {
    EASINGS,
    isReduced,
    playWAAPI,
    animateMaskedHeadline,
    animateEyebrow,
    swapText,
    animateAccordion,
    animateModalOpen,
    animateModalClose,
    animateStaggerChildren,
    animateStepPanel,
    animateErrorNudge,
    refreshGeometry: () => {
      cacheGeometry();
      requestScrollTick();
    }
  };
})();
