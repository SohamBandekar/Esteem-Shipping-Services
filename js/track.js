/* ==========================================================================
   Esteem Shipping Services — Shipment Tracking UI
   No API keys exposed in client-side code.
   Configure window.ESS_TRACKING_API_URL to connect your secure backend proxy.
   ========================================================================== */

(function () {
  'use strict';

  const form = document.getElementById('trackingForm');
  if (!form) return;

  const tabs = Array.from(document.querySelectorAll('.track-tab'));
  const input = document.getElementById('trackingInput');
  const inputLabel = document.getElementById('trackingInputLabel');
  const sampleContainer = document.getElementById('sampleChips');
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

  function renderSamples() {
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
  }

  function setMode(nextMode) {
    mode = nextMode;
    tabs.forEach((tab) => {
      const isActive = tab.getAttribute('data-mode') === mode;
      tab.classList.toggle('is-active', isActive);
      tab.setAttribute('aria-selected', String(isActive));
    });
    if (inputLabel) inputLabel.textContent = tabMeta[mode].label;
    if (input) {
      input.placeholder = tabMeta[mode].placeholder;
      input.value = '';
    }
    if (resultEl) resultEl.hidden = true;
    if (messageEl) messageEl.hidden = true;
    renderSamples();
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => setMode(tab.getAttribute('data-mode') || 'booking'));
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
  }

  function showNotice(text, variant) {
    if (!messageEl) return;
    messageEl.className = `notice notice--${variant || 'info'}`;
    messageEl.textContent = text;
    messageEl.hidden = false;
    messageEl.style.marginTop = '1.25rem';
  }

  async function runLookup(rawQuery) {
    const query = rawQuery.trim().toUpperCase();
    if (!query) {
      showNotice('Please enter a tracking number to search.', 'warn');
      return;
    }

    if (messageEl) messageEl.hidden = true;
    if (resultEl) resultEl.hidden = true;

    const apiProxy = window.ESS_TRACKING_API_URL || '';
    if (apiProxy) {
      showNotice('Fetching live shipment status...', 'info');
      try {
        const res = await fetch(
          `${apiProxy}?mode=${encodeURIComponent(mode)}&number=${encodeURIComponent(query)}`
        );
        if (!res.ok) throw new Error('Lookup failed');
        const payload = await res.json();
        if (messageEl) messageEl.hidden = true;
        renderResult(payload);
        return;
      } catch (_) {
        showNotice(
          'Live tracking proxy could not be reached. Please call our operations desk at +91 98211 14440 or try a sample preview ID below.',
          'warn'
        );
        return;
      }
    }

    const demos = window.ESS_DATA?.demoShipments?.[mode] || {};
    if (demos[query]) {
      renderResult(demos[query]);
    } else {
      showNotice(
        `No sample record found for "${query}". Live carrier lookups require a server-side tracking API connection. For real-time status on your shipment, please call +91 98211 14440 or email udayesteem@gmail.com.`,
        'info'
      );
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    runLookup(input ? input.value : '');
  });

  setMode('booking');
})();
