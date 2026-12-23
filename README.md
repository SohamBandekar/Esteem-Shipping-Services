# Esteem Shipping Services

Modern, deployment-ready website for **Esteem Shipping Services** (CBD Belapur, Navi Mumbai) — customs clearing, freight forwarding, transportation, and IEC documentation services operating since 1998 across Mumbai Port (`INBOM`), Nhava Sheva / JNPT (`INNSA`), and Mumbai Airport (`BOM`).

## What Was Cleaned Up & Upgraded

- **Clean static architecture** — Moved pages out of `.idea/` into a standard root layout (`index.html` lowercase for case-sensitive hosts like GitHub Pages) with zero build step required.
- **Unified visual design system** — Single modular stylesheet (`css/styles.css`) built with maritime navy, ocean teal (matched to the ESS mark), warm brass accents, responsive grid layouts, and crisp typography (`Plus Jakarta Sans`, `Inter`, `JetBrains Mono`).
- **Curated, fast-loading assets** — Replaced legacy screen-recording videos (~71 MB including a broken Git LFS pointer), unrelated test wallpapers, and AI-generated client logos that had spelling errors with 10 optimized maritime photographs (~1.5 MB total) and a crisp typographic client directory.
- **Complete company content** — Extracted key facts directly from the original infographics (`Since 1998`, Mission, Vision, Mumbai Port / Nhava Sheva / Mumbai Airport, all 59 client companies, all 4 service lines, and office contact details).
- **Security & hygiene fixes** — Removed committed `node_modules/` (696 files), `.idea/` IDE artifacts (201 files), hardcoded Gmail app password (`Mail.js`), hardcoded Sinay tracking API key (`Track_Shipments.html`), insecure plaintext Firebase login (`Login.html`), duplicate/unused drafts, and XSS-prone `innerHTML` rendering.

## Project Structure

```text
├── CNAME                          # Custom domain configuration (preserved)
├── index.html                     # Home page
├── about.html                     # Company story, Mission & Vision, expertise
├── contact.html                   # 5-step guided quote wizard, contact info & map
├── track.html                     # Shipment tracking UI (Booking / Container / Vessel)
├── services/
│   ├── customs-clearance.html
│   ├── freight-forwarding.html
│   ├── transportation.html
│   └── documentation-iec.html
├── css/styles.css                 # Design system & responsive styles
├── js/
│   ├── data.js                    # Structured company data, 59 clients & reviews
│   ├── main.js                    # Navigation, reveal animations, directory & reviews
│   ├── contact.js                 # 5-step enquiry wizard & mailto/endpoint support
│   └── track.js                   # Tracking tabs, timeline & safe DOM rendering
├── assets/
│   ├── brand/                     # Trimmed logo mark & SVG favicon
│   └── images/                    # Optimized maritime photography
└── server/                        # Optional env-driven Node API (no secrets committed)
```

## Deploying as a Static Site

This website requires **no build step**. Deploy the repository root directly on:

- **GitHub Pages** — Push to `main`, enable **Settings → Pages → Deploy from branch (`main` / root)**. Your existing `CNAME` (`reshmaprbandekar.in`) is preserved.
- **Netlify / Vercel / Cloudflare Pages** — Point the project to the repository root with no build command and output directory `.`.

### Connecting Live Contact Form Submissions

The 5-step quote wizard in `contact.html` works out of the box with a formatted `mailto:` draft to `udayesteem@gmail.com`. To send emails automatically without opening the visitor's email app:

1. Create a form endpoint using [Formspree](https://formspree.io/), [Web3Forms](https://web3forms.com/), or host the optional `server/server.js` API (see `server/.env.example`).
2. Add that URL to the `data-endpoint=""` attribute on `<form id="quoteWizard">` in `contact.html`.

### Connecting Live Shipment Tracking

`track.html` includes interactive demo preview IDs (`ESS-2026-0418`, `MSCU4829104`, `EVER-GIVEN-DEMO`) without exposing any API key in browser JavaScript. To enable live carrier tracking, deploy `server/server.js` with `SINAY_API_KEY` set in its environment and set `window.ESS_TRACKING_API_URL = 'https://your-api-host/api/track';` before loading `js/track.js`.

## Important Pre-Launch Checklist

1. **Rotate previously exposed credentials immediately** — Old commits in git history contained a Gmail app password (`Mail.js`), a Sinay tracking API key (`Track_Shipments.html`), and Firebase configuration with plaintext DB auth (`Login.html`). Revoke and regenerate those keys right away (and consider rewriting git history if the repository is public).
2. **Review client directory & testimonials** — Confirm all 59 client names in `js/data.js` (including `Demo Shipping Service` and cities marked `India`) and verify the testimonial quotes in `js/data.js` before publishing live.
3. **Confirm contact emails** — Both `udayesteem@gmail.com` and `bandekarsoham@gmail.com` are preserved from the original site; update to a custom domain address later if desired.
4. **Confirm domain in `CNAME`** — Currently set to `reshmaprbandekar.in` while the old footer also mentioned `www.esteemshippingservices.com`. Update `CNAME` if you switch domains.
