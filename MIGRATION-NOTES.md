# 2 EZ Printing Website Migration Notes

Read-only rescue copy captured from `https://www.2ezdtf.com/`.

## Safety Rules

- Do not delete, unpublish, or modify the current Replit app while this is being verified.
- Do not change DNS until Hermes confirms the Vercel preview works.
- Do not deploy from this package until the external dependencies below are confirmed.
- Keep the order/contact email links as `mailto:2ezdtf@gmail.com`.

## Pages Captured

- `index.html`
- `dtf-transfers.html`
- `gang-sheets.html`
- `custom-heat-transfers.html`
- `wholesale-dtf-transfers.html`
- `gang-sheet-builder.html`
- `upload-print-ready-files.html`
- `how-to-apply-dtf-transfers.html`
- `dtf-vs-screen-printing.html`
- `how-to-build-a-dtf-gang-sheet.html`
- `pay-gang-sheet/index.html`

## Local Assets Captured

- `assets/2ez-design.css`
- `assets/2ez-logo-new.webp`
- `assets/2ez-printing-logo-footer.png`
- `assets/dtf-gallery-custom-creations-thumb.webp`
- `assets/dtf-gallery-custom-creations.webp`
- `assets/dtf-gallery-field-thumb.webp`
- `assets/dtf-gallery-field.webp`
- `assets/dtf-gallery-studio-thumb.webp`
- `assets/dtf-gallery-studio.webp`
- `assets/finished-black-hoodie-dtf-thumb.webp`
- `assets/finished-black-hoodie-dtf.webp`
- `assets/finished-black-jacket-dtf-thumb.webp`
- `assets/finished-black-jacket-dtf.webp`
- `assets/job-hi-vis-hats-thumb.webp`
- `assets/job-hi-vis-hats.webp`
- `assets/job-motorcycle-shirts-thumb.webp`
- `assets/job-motorcycle-shirts.webp`
- `assets/job-no-joke-shirts-thumb.webp`
- `assets/job-no-joke-shirts.webp`
- `assets/job-orange-team-shirts-thumb.webp`
- `assets/job-orange-team-shirts.webp`
- `assets/job-printer-circles-thumb.webp`
- `assets/job-printer-circles.webp`
- `assets/job-printer-decals.webp`
- `assets/job-str8clean-shirts-thumb.webp`
- `assets/job-str8clean-shirts.webp`

## External Dependencies To Keep Alive

- Chat backend: `https://leanskee-marketing.replit.app/api/chat-2ez/message`
- Gang sheet designer: `https://designer.antigro.com/en/init/magikinktransfers-dtftransfer-custom`
- Payment/order form: `https://form.jotform.com/232633564794162`
- Upload form: `https://pci.jotform.com/jsform/232328050999160`
- Upload form fallback: `https://form.jotform.com/232328050999160`
- Google Fonts: `fonts.googleapis.com`, `fonts.gstatic.com`
- Social links: Instagram, Facebook, TikTok
- Maps/review links: Google Search and Google Maps
- YouTube video: `https://www.youtube.com/watch?v=ZWuR9ujsCWk`

## Notes

- Same-site image/CSS references were changed from absolute `https://www.2ezdtf.com/assets/...` URLs to `/assets/...` so Vercel previews can use the bundled local assets.
- Canonical URLs, Open Graph URLs, structured data, external service links, `mailto:` links, and chat endpoint URLs were left as-is.
- The only failed crawl item was `https://www.2ezdtf.com/%23n`, which appears to be a malformed anchor URL and returned 404.
