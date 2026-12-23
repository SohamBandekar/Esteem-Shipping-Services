'use strict';

const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');

const app = express();
const PORT = process.env.PORT || 3000;
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*';

app.use(cors({ origin: ALLOWED_ORIGIN }));
app.use(express.json({ limit: '100kb' }));

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getTransporter() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    return null;
  }
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 465),
    secure: Number(SMTP_PORT || 465) === 465,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS
    }
  });
}

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.post('/api/enquiry', async (req, res) => {
  const transporter = getTransporter();
  if (!transporter) {
    return res.status(503).json({
      error: 'Email service is not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASS environment variables.'
    });
  }

  const data = req.body || {};
  if (!data.email || !data.firstName) {
    return res.status(400).json({ error: 'Name and email are required.' });
  }

  const recipient = process.env.ENQUIRY_TO || process.env.SMTP_USER;
  const rows = [
    ['Name', `${data.firstName || ''} ${data.lastName || ''}`.trim()],
    ['Email', data.email],
    ['Phone', data.phone],
    ['Country', data.country],
    ['Company', data.companyName],
    ['Industry', data.industry],
    ['Role', data.jobRole],
    ['Employees', data.employees],
    ['Cargo Type', data.cargoType],
    ['Import / Export', data.tradeType],
    ['Shipping Modes', Array.isArray(data.shippingModes) ? data.shippingModes.join(', ') : ''],
    ['Services', Array.isArray(data.services) ? data.services.join(', ') : ''],
    ['Pricing Model', data.pricingModel],
    ['Tracking Required', data.trackingRequired],
    ['Notes', data.notes]
  ];

  const html = `
    <div style="font-family: Arial, sans-serif; color: #0b1b2b; max-width: 640px;">
      <h2 style="color: #0e8fa3;">New Quote Enquiry — Esteem Shipping Services</h2>
      <table style="width: 100%; border-collapse: collapse;">
        ${rows
          .map(
            ([label, value]) => `
              <tr>
                <td style="padding: 8px; border: 1px solid #dce4ea; font-weight: bold; width: 35%;">${escapeHtml(label)}</td>
                <td style="padding: 8px; border: 1px solid #dce4ea;">${escapeHtml(value || 'Not provided')}</td>
              </tr>`
          )
          .join('')}
      </table>
    </div>
  `;

  try {
    await transporter.sendMail({
      from: `"Esteem Shipping Website" <${process.env.SMTP_USER}>`,
      to: recipient,
      replyTo: String(data.email),
      subject: `Website Enquiry: ${String(data.companyName || data.firstName).slice(0, 80)}`,
      html
    });
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Failed to send enquiry email:', err.message);
    return res.status(500).json({ error: 'Unable to send email at this time.' });
  }
});

app.get('/api/track', async (req, res) => {
  const apiKey = process.env.SINAY_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'Live tracking API is not configured. Set SINAY_API_KEY on the server.'
    });
  }

  const mode = String(req.query.mode || 'booking');
  const number = String(req.query.number || '').trim();
  if (!number) {
    return res.status(400).json({ error: 'Tracking number is required.' });
  }

  const url =
    mode === 'vessel'
      ? `https://api.sinay.ai/ports-vessels/api/v1/vessels?vesselNameOrCode=${encodeURIComponent(number)}`
      : `https://api.sinay.ai/container-tracking/api/v2/shipment?shipmentNumber=${encodeURIComponent(number)}`;

  try {
    const response = await fetch(url, {
      headers: { accept: 'application/json', API_KEY: apiKey }
    });
    if (!response.ok) {
      return res.status(response.status).json({ error: 'Carrier tracking provider returned an error.' });
    }
    const payload = await response.json();
    return res.json(payload);
  } catch (err) {
    console.error('Tracking lookup failed:', err.message);
    return res.status(502).json({ error: 'Unable to reach tracking provider.' });
  }
});

app.listen(PORT, () => {
  console.log(`Esteem Shipping optional API listening on port ${PORT}`);
});
