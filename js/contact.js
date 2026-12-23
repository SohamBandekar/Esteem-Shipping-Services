/* ==========================================================================
   Esteem Shipping Services — 5-Step Guided Quote & Enquiry Wizard
   Supports optional Formspree/Web3Forms/backend endpoint via data-endpoint
   with safe mailto fallback for static hosting.
   ========================================================================== */

(function () {
  'use strict';

  const wizard = document.getElementById('quoteWizard');
  if (!wizard) return;

  const panels = Array.from(wizard.querySelectorAll('.wizard-panel'));
  const stepBtns = Array.from(wizard.querySelectorAll('.wizard-step-btn'));
  const prevBtn = document.getElementById('wizardPrev');
  const nextBtn = document.getElementById('wizardNext');
  const submitBtn = document.getElementById('wizardSubmit');
  const errorBanner = document.getElementById('wizardError');
  const resultBox = document.getElementById('wizardSuccess');
  const mailtoBtn = document.getElementById('wizardMailtoBtn');
  const resetBtn = document.getElementById('wizardReset');
  const summaryDl = document.getElementById('wizardSummary');
  const formContent = document.getElementById('wizardBody');

  let currentStep = 0;

  function collectData() {
    const getVal = (id) => (document.getElementById(id)?.value || '').trim();
    const modes = Array.from(wizard.querySelectorAll('input[name="shipping_mode"]:checked')).map(
      (el) => el.value
    );
    const services = Array.from(wizard.querySelectorAll('input[name="services"]:checked')).map(
      (el) => el.value
    );
    const tracking =
      wizard.querySelector('input[name="shipment_tracking"]:checked')?.value || 'Yes';

    return {
      firstName: getVal('firstName'),
      lastName: getVal('lastName'),
      email: getVal('contactEmail'),
      phone: getVal('contactPhone'),
      country: getVal('contactCountry'),
      companyName: getVal('companyName'),
      industry: getVal('industry'),
      jobRole: getVal('jobRole'),
      employees: getVal('employees'),
      cargoType: getVal('cargoType'),
      tradeType: getVal('tradeType'),
      shippingModes: modes,
      services,
      pricingModel: getVal('pricingModel'),
      trackingRequired: tracking,
      notes: getVal('logisticsChallenges')
    };
  }

  function clearError() {
    if (!errorBanner) return;
    errorBanner.textContent = '';
    errorBanner.hidden = true;
  }

  function showError(msg) {
    if (!errorBanner) return;
    errorBanner.textContent = msg;
    errorBanner.hidden = false;
  }

  function validateStep(stepIndex) {
    clearError();
    const panel = panels[stepIndex];
    if (!panel) return true;

    const requiredFields = Array.from(panel.querySelectorAll('[required]'));
    for (const field of requiredFields) {
      if (!field.checkValidity()) {
        field.focus();
        showError('Please complete all required fields in this step before continuing.');
        return false;
      }
    }
    return true;
  }

  function renderSummary() {
    if (!summaryDl) return;
    const d = collectData();
    const pairs = [
      ['Name', `${d.firstName} ${d.lastName}`.trim() || '—'],
      ['Email / Phone', [d.email, d.phone].filter(Boolean).join(' · ') || '—'],
      ['Company', d.companyName || '—'],
      ['Country', d.country || '—'],
      ['Industry / Role', [d.industry, d.jobRole].filter(Boolean).join(' · ') || '—'],
      ['Cargo / Trade', [d.cargoType, d.tradeType].filter(Boolean).join(' · ') || '—'],
      ['Shipping Modes', d.shippingModes.length ? d.shippingModes.join(', ') : 'Not specified'],
      ['Services', d.services.length ? d.services.join(', ') : 'Not specified'],
      ['Pricing / Tracking', `${d.pricingModel || 'Flexible'} · Tracking: ${d.trackingRequired}`]
    ];

    summaryDl.replaceChildren();
    pairs.forEach(([label, val]) => {
      const wrap = document.createElement('div');
      const dt = document.createElement('dt');
      dt.textContent = label;
      const dd = document.createElement('dd');
      dd.textContent = val;
      wrap.appendChild(dt);
      wrap.appendChild(dd);
      summaryDl.appendChild(wrap);
    });
  }

  function showStep(index) {
    currentStep = Math.max(0, Math.min(panels.length - 1, index));
    panels.forEach((panel, i) => {
      panel.hidden = i !== currentStep;
    });
    stepBtns.forEach((btn, i) => {
      btn.classList.toggle('is-active', i === currentStep);
      btn.classList.toggle('is-complete', i < currentStep);
      btn.setAttribute('aria-current', i === currentStep ? 'step' : 'false');
    });

    if (prevBtn) prevBtn.hidden = currentStep === 0;
    if (nextBtn) nextBtn.hidden = currentStep === panels.length - 1;
    if (submitBtn) submitBtn.hidden = currentStep !== panels.length - 1;
    if (currentStep === panels.length - 1) renderSummary();
    clearError();
  }

  stepBtns.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      if (idx > currentStep && !validateStep(currentStep)) return;
      showStep(idx);
    });
  });

  if (prevBtn) {
    prevBtn.addEventListener('click', () => showStep(currentStep - 1));
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      if (!validateStep(currentStep)) return;
      showStep(currentStep + 1);
    });
  }

  function buildMailtoHref(d) {
    const recipient = (window.ESS_DATA && window.ESS_DATA.company.primaryEmail) || 'udayesteem@gmail.com';
    const subject = `Shipping Enquiry — ${d.companyName || `${d.firstName} ${d.lastName}`.trim()}`;
    const bodyLines = [
      'Hello Esteem Shipping Services Team,',
      '',
      'I would like to request a quote with the following details:',
      '',
      `Name: ${d.firstName} ${d.lastName}`,
      `Email: ${d.email}`,
      `Phone: ${d.phone}`,
      `Country: ${d.country}`,
      `Company: ${d.companyName}`,
      `Industry: ${d.industry}`,
      `Role: ${d.jobRole}`,
      `Employees: ${d.employees || 'Not specified'}`,
      `Cargo Type: ${d.cargoType}`,
      `Import / Export: ${d.tradeType}`,
      `Preferred Modes: ${d.shippingModes.join(', ') || 'Not specified'}`,
      `Services Required: ${d.services.join(', ') || 'Not specified'}`,
      `Pricing Preference: ${d.pricingModel || 'Not specified'}`,
      `Real-Time Tracking: ${d.trackingRequired}`,
      '',
      `Notes / Challenges: ${d.notes || 'None'}`,
      '',
      'Regards,',
      `${d.firstName} ${d.lastName}`
    ];
    return `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines.join('\n'))}`;
  }

  wizard.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateStep(currentStep)) return;

    const d = collectData();
    const endpoint = (wizard.getAttribute('data-endpoint') || '').trim();
    const mailtoHref = buildMailtoHref(d);
    if (mailtoBtn) mailtoBtn.setAttribute('href', mailtoHref);

    if (endpoint) {
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending...';
      }
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(d)
        });
        if (!res.ok) throw new Error('Endpoint returned an error');
        const statusMsg = document.getElementById('wizardStatusText');
        if (statusMsg) {
          statusMsg.textContent =
            'Your enquiry has been sent to Esteem Shipping Services. Our operations team will reply shortly.';
        }
      } catch (_) {
        const statusMsg = document.getElementById('wizardStatusText');
        if (statusMsg) {
          statusMsg.textContent =
            'Could not reach the automated email endpoint. Click below to open your enquiry directly in your email client, or call +91 98211 14440.';
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Submit Enquiry';
        }
      }
    }

    if (formContent) formContent.hidden = true;
    if (resultBox) resultBox.hidden = false;
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      wizard.reset();
      if (formContent) formContent.hidden = false;
      if (resultBox) resultBox.hidden = true;
      showStep(0);
    });
  }

  showStep(0);
})();
