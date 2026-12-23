/* ==========================================================================
   Esteem Shipping Services — Shipment Tracking UI
   No API keys exposed in client-side code.
   Configure window.ESS_TRACKING_API_URL to connect your secure backend proxy.
   ========================================================================== */

(function () {
  'use strict';

  const form = document.getElementById('trackingForm');
  if (!form) return;

  const motion = window.ESSMotion;
  const tabsContainer = document.querySelector('.track-tabs');
  const tabs = Array.from(document.querySelectorAll('.track-tab'));
  const input = document.getElementById('trackingInput');
  const inputLabel = document.getElementById('trackingInputLabel');
  const sampleContainer = document.getElementById('sampleChips');
  const skeletonEl = document.getElementById('trackingSkeleton');
  const resultEl = document.getElementById('trackingResult');
  const messageEl = document.getElementById('trackingMessage');

  const tabMeta = {
    booking: {
      label: 'Booking Number',
      placeholder: 'e.g. ESS-2026-0418',
      samples: ['ESS-2026-0418']
    },
    container: {
      label: 'Container Number',
      placeholder: 'e.g. MSCU4829104',
      samples: ['MSCU4829104']
    },
    vessel: {
      label: 'Vessel Name or IMO',
      placeholder: 'e.g. EVER-GIVEN-DEMO',
      samples: ['EVER-GIVEN-DEMO']
    }
  };

  let mode = 'booking';
  let lookupToken = 0;

  function renderSamples(shouldAnimate = true) {
    if (!sampleContainer) return;
    sampleContainer.replaceChildren();
    const label = document.createElement('span');
    label.textContent = 'Try sample preview:';
    sampleContainer.appendChild(label);

    tabMeta[mode].samples.forEach((sample) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sample-chip';
      btn.textContent = sample;
      btn.addEventListener('click', () => {
        if (input) input.value = sample;
        runLookup(sample);
      });
      sampleContainer.appendChild(btn);
    });

    if (shouldAnimate && motion) {
      motion.animateStaggerChildren(sampleContainer, '.sample-chip', {
        stagger: 45,
        y: 6,
        duration: 280
      });
    }
  }

  function setMode(nextMode, animateMode = true) {
    lookupToken += 1;
    mode = nextMode;
    let activeIdx = 0;
    tabs.forEach((tab, idx) => {
      const isActive = tab.getAttribute('data-mode') === mode;
      if (isActive) activeIdx = idx;
      tab.classList.toggle('is-active', isActive);
      tab.setAttribute('aria-selected', String(isActive));
    });
    if (tabsContainer) {
      tabsContainer.style.setProperty('--track-tab-index', String(activeIdx));
    }
    if (inputLabel) {
      if (animateMode && motion) {
        motion.swapText(inputLabel, tabMeta[mode].label, { duration: 220, yOffset: 5 });
      } else {
        inputLabel.textContent = tabMeta[mode].label;
      }
    }
    if (input) {
      input.placeholder = tabMeta[mode].placeholder;
      input.value = '';
    }
    if (skeletonEl) skeletonEl.hidden = true;
    if (resultEl) resultEl.hidden = true;
    if (messageEl) messageEl.hidden = true;
    renderSamples(animateMode);
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => setMode(tab.getAttribute('data-mode') || 'booking', true));
  });

  function badgeClass(status) {
    const s = String(status || '').toUpperCase();
    if (s.includes('DELIVER')) return 'status-badge status-badge--delivered';
    if (s.includes('TRANSIT')) return 'status-badge status-badge--transit';
    return 'status-badge status-badge--pending';
  }

  function createTable(headers, rows) {
    const wrap = document.createElement('div');
    wrap.className = 'data-table-wrap';
    const table = document.createElement('table');
    table.className = 'data-table';
    const thead = document.createElement('thead');
    const trHead = document.createElement('tr');
    headers.forEach((h) => {
      const th = document.createElement('th');
      th.textContent = h;
      trHead.appendChild(th);
    });
    thead.appendChild(trHead);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    rows.forEach((cells) => {
      const tr = document.createElement('tr');
      cells.forEach((val) => {
        const td = document.createElement('td');
        td.textContent = val || 'N/A';
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    return wrap;
  }

  function renderResult(record) {
    if (!resultEl) return;
    resultEl.replaceChildren();

    if (record.isDemo) {
      const demoNotice = document.createElement('div');
      demoNotice.className = 'notice notice--warn';
      demoNotice.style.marginBottom = '1.25rem';
      demoNotice.textContent =
        'Demo preview data shown below. Connect a server-side tracking proxy (see README.md) to fetch live carrier milestones safely without exposing API keys in the browser.';
      resultEl.appendChild(demoNotice);
    }

    // Header row
    const head = document.createElement('div');
    head.style.display = 'flex';
    head.style.flexWrap = 'wrap';
    head.style.justifyContent = 'space-between';
    head.style.alignItems = 'center';
    head.style.gap = '0.75rem';

    const titleWrap = document.createElement('div');
    const title = document.createElement('h3');
    title.textContent = record.metadata?.shipmentNumber || 'Shipment';
    title.className = 'mono';
    const sub = document.createElement('p');
    sub.textContent = `${record.metadata?.shipmentType || 'Shipment'} · ${record.metadata?.sealineName || 'Carrier'}`;
    sub.style.color = '#55687a';
    sub.style.fontSize = '0.9rem';
    sub.style.marginTop = '0.25rem';
    titleWrap.appendChild(title);
    titleWrap.appendChild(sub);

    const badge = document.createElement('span');
    badge.className = badgeClass(record.metadata?.shippingStatus);
    badge.textContent = (record.metadata?.shippingStatus || 'UNKNOWN').replace(/_/g, ' ');

    head.appendChild(titleWrap);
    head.appendChild(badge);
    resultEl.appendChild(head);

    // Timeline
    if (Array.isArray(record.route) && record.route.length > 0) {
      const tl = document.createElement('div');
      tl.className = 'route-timeline';
      record.route.forEach((step) => {
        const card = document.createElement('div');
        card.className = 'timeline-step';
        if (step.state === 'done') card.classList.add('is-done');
        if (step.state === 'current') card.classList.add('is-current');

        const stage = document.createElement('div');
        stage.className = 'timeline-step__stage';
        stage.textContent = step.stage;

        const port = document.createElement('div');
        port.className = 'timeline-step__port';
        port.textContent = step.port;

        const date = document.createElement('div');
        date.className = 'timeline-step__date';
        date.textContent = step.date;

        card.appendChild(stage);
        card.appendChild(port);
        card.appendChild(date);
        tl.appendChild(card);
      });
      resultEl.appendChild(tl);
    }

    // Vessels table
    if (Array.isArray(record.vessels) && record.vessels.length > 0) {
      const vHeading = document.createElement('h4');
      vHeading.textContent = 'Vessel Details';
      vHeading.style.marginTop = '1rem';
      resultEl.appendChild(vHeading);
      resultEl.appendChild(
        createTable(
          ['Vessel Name', 'IMO', 'Call Sign', 'Flag'],
          record.vessels.map((v) => [v.name, v.imo, v.callSign, v.flag])
        )
      );
    }

    // Containers table
    if (Array.isArray(record.containers) && record.containers.length > 0) {
      const cHeading = document.createElement('h4');
      cHeading.textContent = 'Containers';
      cHeading.style.marginTop = '1.5rem';
      resultEl.appendChild(cHeading);
      resultEl.appendChild(
        createTable(
          ['Container No.', 'ISO Type', 'Status'],
          record.containers.map((c) => [c.number, c.isoCode, c.status])
        )
      );
    }

    resultEl.hidden = false;

    if (motion) {
      motion.playWAAPI(
        head,
        [
          { opacity: 0, transform: 'translate3d(0, 10px, 0)' },
          { opacity: 1, transform: 'translate3d(0, 0, 0)' }
        ],
        { duration: 360, easing: motion.EASINGS.outExpo, fill: 'both' }
      );
      motion.animateStaggerChildren(resultEl, '.timeline-step', {
        stagger: 70,
        maxDelay: 280,
        y: 12,
        duration: 420
      });
      motion.animateStaggerChildren(resultEl, '.data-table tbody tr', {
        stagger: 40,
        maxDelay: 240,
        y: 8,
        duration: 340
      });
      motion.refreshGeometry();
    }
  }

  function showNotice(text, variant, shake = false) {
    if (!messageEl) return;
    messageEl.className = `notice notice--${variant || 'info'}`;
    messageEl.textContent = text;
    messageEl.hidden = false;
    messageEl.style.marginTop = '1.25rem';
    if (motion) {
      if (shake) {
        motion.animateErrorNudge(messageEl);
      } else {
        motion.playWAAPI(
          messageEl,
          [
            { opacity: 0, transform: 'translate3d(0, 8px, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' }
          ],
          { duration: 320, easing: motion.EASINGS.outExpo, fill: 'both' }
        );
      }
      motion.refreshGeometry();
    }
  }

  async function runLookup(rawQuery) {
    const query = rawQuery.trim().toUpperCase();
    if (!query) {
      showNotice('Please enter a tracking number to search.', 'warn', true);
      return;
    }

    const myToken = ++lookupToken;
    if (messageEl) messageEl.hidden = true;
    if (resultEl) resultEl.hidden = true;

    const apiProxy = window.ESS_TRACKING_API_URL || '';
    if (apiProxy) {
      if (skeletonEl) skeletonEl.hidden = false;
      try {
        const res = await fetch(
          `${apiProxy}?mode=${encodeURIComponent(mode)}&number=${encodeURIComponent(query)}`
        );
        if (myToken !== lookupToken) return;
        if (!res.ok) throw new Error('Lookup failed');
        const payload = await res.json();
        if (myToken !== lookupToken) return;
        if (skeletonEl) skeletonEl.hidden = true;
        renderResult(payload);
        return;
      } catch (_) {
        if (myToken !== lookupToken) return;
        if (skeletonEl) skeletonEl.hidden = true;
        showNotice(
          'Live tracking proxy could not be reached. Please call our operations desk at +91 98211 14440 or try a sample preview ID below.',
          'warn',
          true
        );
        return;
      }
    }

    if (skeletonEl && motion && !motion.isReduced()) {
      skeletonEl.hidden = false;
      motion.playWAAPI(
        skeletonEl,
        [
          { opacity: 0, transform: 'translate3d(0, 6px, 0)' },
          { opacity: 1, transform: 'translate3d(0, 0, 0)' }
        ],
        { duration: 220, easing: motion.EASINGS.outExpo }
      );
      motion.refreshGeometry();
      await new Promise((resolve) => setTimeout(resolve, 340));
      if (myToken !== lookupToken) return;
      skeletonEl.hidden = true;
    } else if (skeletonEl) {
      skeletonEl.hidden = true;
    }

    const demos = window.ESS_DATA?.demoShipments?.[mode] || {};
    if (demos[query]) {
      renderResult(demos[query]);
    } else {
      showNotice(
        `No sample record found for "${query}". Live carrier lookups require a server-side tracking API connection. For real-time status on your shipment, please call +91 98211 14440 or email udayesteem@gmail.com.`,
        'info',
        false
      );
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    runLookup(input ? input.value : '');
  });

  setMode('booking', false);
})();
