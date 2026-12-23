/* ==========================================================================
   Esteem Shipping Services — Global UI & Interactive Modules
   Safe DOM construction (no innerHTML with user-supplied data)
   ========================================================================== */

(function () {
  'use strict';

  /* ---------- Sticky Header Elevation ---------- */
  const header = document.querySelector('.site-header');
  if (header) {
    const onScroll = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 12);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Desktop Dropdown Navigation ---------- */
  const dropdownItems = document.querySelectorAll('.nav__item--dropdown');
  const closeAllDropdowns = (except) => {
    dropdownItems.forEach((other) => {
      if (other !== except) {
        other.classList.remove('is-open');
        other.dataset.pinned = 'false';
        const t = other.querySelector('.nav__trigger');
        if (t) t.setAttribute('aria-expanded', 'false');
      }
    });
  };

  dropdownItems.forEach((item) => {
    const trigger = item.querySelector('.nav__trigger');
    if (!trigger) return;

    item.dataset.pinned = 'false';

    const setOpen = (open, pinned) => {
      item.classList.toggle('is-open', open);
      if (typeof pinned === 'boolean') item.dataset.pinned = String(pinned);
      trigger.setAttribute('aria-expanded', String(open));
    };

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isPinned = item.dataset.pinned === 'true';
      closeAllDropdowns(item);
      if (isPinned) {
        setOpen(false, false);
      } else {
        setOpen(true, true);
      }
    });

    item.addEventListener('mouseenter', () => {
      if (window.matchMedia('(hover: hover)').matches && item.dataset.pinned !== 'true') {
        setOpen(true, false);
      }
    });
    item.addEventListener('mouseleave', () => {
      if (window.matchMedia('(hover: hover)').matches && item.dataset.pinned !== 'true') {
        setOpen(false, false);
      }
    });
  });

  document.addEventListener('click', () => closeAllDropdowns());

  /* ---------- Mobile Menu Drawer ---------- */
  const menuToggle = document.getElementById('menuToggle');
  const mobileNav = document.getElementById('mobileNav');
  if (menuToggle && mobileNav) {
    menuToggle.addEventListener('click', () => {
      const isOpen = mobileNav.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
      mobileNav.hidden = !isOpen;
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    closeAllDropdowns();
    if (mobileNav && mobileNav.classList.contains('is-open')) {
      mobileNav.classList.remove('is-open');
      mobileNav.hidden = true;
      if (menuToggle) menuToggle.setAttribute('aria-expanded', 'false');
    }
    const modal = document.getElementById('reviewModal');
    if (modal && !modal.hidden) closeReviewModal();
  });

  /* ---------- Scroll Reveal ---------- */
  const revealEls = Array.from(document.querySelectorAll('.reveal'));
  const revealVisibleAboveFold = () => {
    const cutoff = window.innerHeight + 120;
    revealEls.forEach((el) => {
      if (!el.classList.contains('is-visible') && el.getBoundingClientRect().top < cutoff) {
        el.classList.add('is-visible');
      }
    });
  };

  if (revealEls.length > 0 && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: '0px 0px 100px 0px' }
    );
    revealEls.forEach((el) => observer.observe(el));
    revealVisibleAboveFold();
    window.addEventListener('scroll', revealVisibleAboveFold, { passive: true });
    window.addEventListener('hashchange', revealVisibleAboveFold);
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* ---------- Dynamic Copyright Year ---------- */
  const yearEls = document.querySelectorAll('[data-current-year]');
  const currentYear = String(new Date().getFullYear());
  yearEls.forEach((el) => {
    el.textContent = currentYear;
  });

  /* ---------- Copy-to-Clipboard Buttons ---------- */
  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const value = btn.getAttribute('data-copy');
      if (!value) return;
      try {
        await navigator.clipboard.writeText(value);
        const orig = btn.textContent;
        btn.textContent = 'Copied';
        setTimeout(() => {
          btn.textContent = orig;
        }, 1600);
      } catch (_) {
        btn.textContent = 'Select manually';
      }
    });
  });

  /* ---------- Client Marquee & Filterable Directory ---------- */
  const data = window.ESS_DATA;
  const marqueeRowA = document.getElementById('clientMarqueeA');
  const marqueeRowB = document.getElementById('clientMarqueeB');

  function createClientChip(client) {
    const chip = document.createElement('div');
    chip.className = 'client-chip';
    const name = document.createElement('span');
    name.className = 'client-chip__name';
    name.textContent = client.name;
    const city = document.createElement('span');
    city.className = 'client-chip__city';
    city.textContent = client.city;
    chip.appendChild(name);
    chip.appendChild(city);
    return chip;
  }

  if (data && data.clients && marqueeRowA && marqueeRowB) {
    const half = Math.ceil(data.clients.length / 2);
    const firstHalf = data.clients.slice(0, half);
    const secondHalf = data.clients.slice(half);

    // Duplicate each row once for seamless CSS infinite marquee
    [...firstHalf, ...firstHalf].forEach((c) => marqueeRowA.appendChild(createClientChip(c)));
    [...secondHalf, ...secondHalf].forEach((c) => marqueeRowB.appendChild(createClientChip(c)));
  }

  const toggleDirBtn = document.getElementById('toggleDirectory');
  const directoryPanel = document.getElementById('clientDirectory');
  const directoryGrid = document.getElementById('directoryGrid');
  const directorySearch = document.getElementById('directorySearch');
  const filterTabs = document.querySelectorAll('.filter-tab[data-region]');
  let activeRegion = 'All';

  function renderDirectory() {
    if (!data || !directoryGrid) return;
    const query = (directorySearch?.value || '').trim().toLowerCase();
    const filtered = data.clients.filter((client) => {
      const regionMatch = activeRegion === 'All' || client.region === activeRegion;
      const textMatch =
        !query ||
        client.name.toLowerCase().includes(query) ||
        client.city.toLowerCase().includes(query);
      return regionMatch && textMatch;
    });

    directoryGrid.replaceChildren();
    if (filtered.length === 0) {
      const empty = document.createElement('p');
      empty.textContent = 'No clients match your filter.';
      empty.style.color = '#55687a';
      directoryGrid.appendChild(empty);
      return;
    }

    filtered.forEach((client) => {
      const item = document.createElement('div');
      item.className = 'directory-item';
      const name = document.createElement('div');
      name.className = 'directory-item__name';
      name.textContent = client.name;
      const city = document.createElement('div');
      city.className = 'directory-item__city';
      city.textContent = client.city;
      item.appendChild(name);
      item.appendChild(city);
      directoryGrid.appendChild(item);
    });
  }

  if (directoryGrid) {
    renderDirectory();
  }

  if (toggleDirBtn && directoryPanel) {
    toggleDirBtn.addEventListener('click', () => {
      const willShow = directoryPanel.hidden;
      directoryPanel.hidden = !willShow;
      toggleDirBtn.setAttribute('aria-expanded', String(willShow));
      toggleDirBtn.textContent = willShow
        ? 'Hide Full Client Directory'
        : `View Full Client Directory (${data ? data.clients.length : 59} Companies)`;
    });
  }

  filterTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      filterTabs.forEach((t) => t.classList.remove('is-active'));
      tab.classList.add('is-active');
      activeRegion = tab.getAttribute('data-region') || 'All';
      renderDirectory();
    });
  });

  if (directorySearch) {
    directorySearch.addEventListener('input', renderDirectory);
  }

  /* ---------- Customer Reviews (Safe DOM + localStorage) ---------- */
  const STORAGE_KEY = 'ess_customer_reviews_v1';
  const reviewsGrid = document.getElementById('reviewsGrid');
  const openReviewBtn = document.getElementById('openReviewModal');
  const reviewModal = document.getElementById('reviewModal');
  const closeReviewBtn = document.getElementById('closeReviewModal');
  const reviewForm = document.getElementById('reviewForm');
  const ratingInput = document.getElementById('reviewRating');
  const starButtons = document.querySelectorAll('.star-picker button');
  const reviewError = document.getElementById('reviewFormError');

  function loadStoredReviews() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function createReviewCard(review) {
    const card = document.createElement('article');
    card.className = 'review-card';

    const stars = document.createElement('div');
    stars.className = 'review-card__stars';
    const ratingNum = Math.max(1, Math.min(5, Number(review.rating) || 5));
    stars.setAttribute('aria-label', `${ratingNum} out of 5 stars`);
    stars.textContent = '★'.repeat(ratingNum) + '☆'.repeat(5 - ratingNum);

    const quote = document.createElement('p');
    quote.className = 'review-card__quote';
    quote.textContent = `"${review.text}"`;

    const author = document.createElement('div');
    author.className = 'review-card__author';

    const name = document.createElement('div');
    name.className = 'review-card__name';
    name.textContent = review.company;

    const role = document.createElement('div');
    role.className = 'review-card__role';
    role.textContent = review.location || 'Submitted Review';

    author.appendChild(name);
    author.appendChild(role);

    card.appendChild(stars);
    card.appendChild(quote);
    card.appendChild(author);
    return card;
  }

  function renderReviews() {
    if (!reviewsGrid || !data) return;
    const stored = loadStoredReviews();
    const combined = [...stored, ...data.defaultReviews];
    reviewsGrid.replaceChildren();
    combined.forEach((r) => reviewsGrid.appendChild(createReviewCard(r)));
  }

  function openReviewModal() {
    if (!reviewModal) return;
    reviewModal.hidden = false;
    document.body.style.overflow = 'hidden';
    const firstInput = reviewModal.querySelector('input, textarea');
    if (firstInput) firstInput.focus();
  }

  function closeReviewModal() {
    if (!reviewModal) return;
    reviewModal.hidden = true;
    document.body.style.overflow = '';
    if (reviewError) {
      reviewError.textContent = '';
      reviewError.hidden = true;
    }
  }

  if (reviewsGrid) renderReviews();
  if (openReviewBtn) openReviewBtn.addEventListener('click', openReviewModal);
  if (closeReviewBtn) closeReviewBtn.addEventListener('click', closeReviewModal);
  if (reviewModal) {
    reviewModal.addEventListener('click', (e) => {
      if (e.target === reviewModal) closeReviewModal();
    });
  }

  starButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const value = Number(btn.getAttribute('data-value')) || 0;
      if (ratingInput) ratingInput.value = String(value);
      starButtons.forEach((s) => {
        const sVal = Number(s.getAttribute('data-value')) || 0;
        s.classList.toggle('is-selected', sVal <= value);
        s.setAttribute('aria-pressed', String(sVal <= value));
      });
    });
  });

  if (reviewForm) {
    reviewForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const company = (document.getElementById('reviewCompany')?.value || '').trim();
      const location = (document.getElementById('reviewLocation')?.value || '').trim();
      const text = (document.getElementById('reviewText')?.value || '').trim();
      const rating = Number(ratingInput?.value || 0);

      if (!company || !text || rating < 1) {
        if (reviewError) {
          reviewError.textContent = 'Please enter your company name, review message, and select a star rating.';
          reviewError.hidden = false;
        }
        return;
      }

      const stored = loadStoredReviews();
      stored.unshift({
        company,
        location: location || 'Submitted Locally',
        rating,
        text
      });
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(stored.slice(0, 20)));
      } catch (_) {
        // Ignore storage quota errors
      }

      reviewForm.reset();
      if (ratingInput) ratingInput.value = '';
      starButtons.forEach((s) => {
        s.classList.remove('is-selected');
        s.setAttribute('aria-pressed', 'false');
      });
      closeReviewModal();
      renderReviews();
    });
  }
})();
