# Esteem Shipping Services

Modern, deployment-ready website for **Esteem Shipping Services** (CBD Belapur, Navi Mumbai) — customs clearing, freight forwarding, transportation, and IEC documentation services operating since 1998 across Mumbai Port (`INBOM`), Nhava Sheva / JNPT (`INNSA`), and Mumbai Airport (`BOM`).

## Key Features

- **Clean static architecture** — Standard root layout (`index.html`, `about.html`, `contact.html`, `track.html`, `services/*.html`) with zero build step required, ready for GitHub Pages.
- **Unified visual & motion design system** — Modular stylesheet (`css/styles.css`) paired with a cohesive, GPU-accelerated motion engine (`js/motion.js`) supporting masked typography reveals, scroll-linked depth, View Transitions API navigation, and tactile micro-interactions with full `prefers-reduced-motion` support.
- **Curated, fast-loading assets** — Optimized maritime photography (`assets/images/`) and a searchable, filterable 59-company client directory (`js/data.js`).
- **Security hygiene** — Zero committed secrets, safe DOM rendering without XSS-prone `innerHTML` user writes, and an optional env-driven backend (`server/server.js`).

## Project Structure

```text
├── index.html                     # Home page
├── about.html                     # Company story, Mission & Vision, expertise
├── contact.html                   # 5-step guided quote wizard, contact info & map
├── track.html                     # Shipment tracking UI (Booking / Container / Vessel)
├── services/
│   ├── customs-clearance.html
│   ├── freight-forwarding.html
│   ├── transportation.html
│   └── documentation-iec.html
├── css/styles.css                 # Design system, layout & motion CSS
├── js/
│   ├── data.js                    # Structured company data, 59 clients & reviews
│   ├── motion.js                  # Choreographed text, scroll, parallax & transitions
│   ├── main.js                    # Navigation, directory, modals & reviews
│   ├── contact.js                 # 5-step enquiry wizard & mailto/endpoint support
│   └── track.js                   # Tracking tabs, timeline & safe DOM rendering
├── assets/
│   ├── brand/                     # Trimmed logo mark & SVG favicon
│   └── images/                    # Optimized maritime photography
└── server/                        # Optional env-driven Node API (no secrets committed)
```

## Hosting on GitHub Pages

This site is configured for GitHub Pages from `main` (`/`) at:

`https://sohambandekar.github.io/Esteem-Shipping-Services/`

All links and assets use relative paths so every page and service route resolves cleanly under the repository subpath.

### Connecting Live Contact Form Submissions

The 5-step quote wizard in `contact.html` works out of the box with a formatted `mailto:` draft to `udayesteem@gmail.com`. To send emails automatically without opening the visitor's email app:

1. Create a form endpoint using [Formspree](https://formspree.io/), [Web3Forms](https://web3forms.com/), or host the optional `server/server.js` API (see `server/.env.example`).
2. Add that URL to the `data-endpoint=""` attribute on `<form id="quoteWizard">` in `contact.html`.

### Connecting Live Shipment Tracking

`track.html` includes interactive demo preview IDs (`ESS-2026-0418`, `MSCU4829104`, `EVER-GIVEN-DEMO`) without exposing any API key in browser JavaScript. To enable live carrier tracking, deploy `server/server.js` with `SINAY_API_KEY` set in its environment and set `window.ESS_TRACKING_API_URL = 'https://your-api-host/api/track';` before loading `js/track.js`.

## Pre-Launch Checklist

1. **Rotate previously exposed credentials** — Older commits in git history contained a Gmail app password (`Mail.js`), a Sinay tracking API key (`Track_Shipments.html`), and Firebase configuration (`Login.html`). Revoke and regenerate those keys if still active.
2. **Review client directory & testimonials** — Confirm all 59 client names in `js/data.js` and verify the testimonial quotes before sharing broadly.
3. **Confirm contact emails** — Both `udayesteem@gmail.com` and `bandekarsoham@gmail.com` are preserved from the original site.
