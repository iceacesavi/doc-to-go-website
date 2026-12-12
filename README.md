# DOC TO GO: Dr. Muna, home, hotel and lodge visits

Static, single-page Astro site for Dr. Muna, a general practitioner offering private visits in northern Tanzania. There is no backend, no booking system and no payments. Visits and partnership enquiries go through WhatsApp.

## Run it

Needs Node 22.23 or newer.

```sh
npm install
npm run dev          # local preview at http://localhost:4321
npm run build        # static files in dist/
npm run check:links  # checks every WhatsApp link in dist/ against the approved messages
```

Upload the contents of `dist/` to any static host (Netlify, Cloudflare Pages, GitHub Pages, cPanel, etc.).

## Editing facts

Every fact lives in `src/config/site.ts`. A value of `null` shows a visible "[To confirm: …]" tag on the page. Replace it with the approved text to publish it. Only publish details Dr. Muna has approved.

Before launch:

- Set `whatsappNumber` (digits only, international format, e.g. `2557…`). Until then, the WhatsApp links open WhatsApp with the message prefilled but no recipient.
- Confirm the name spelling (`Muna` or `Munna`) and fill in credentials, bio, hours, services, network and partnership details.
- Set `photosApproved: true` once Dr. Muna approves the portraits.
- Remove `<meta name="robots" content="noindex">` in `src/layouts/Base.astro` and set `site` in `astro.config.mjs` to the real domain.

If you change the WhatsApp messages in `site.ts`, update the expected text in `scripts/check-whatsapp-links.mjs` too.

## 3D mark

The bronze cross-in-a-ring in the hero is rendered with Three.js (`src/scripts/mark3d.ts`). It loads only after the page has finished loading, and only on screens 768px or wider with WebGL available, no reduced-motion preference and no data saver. Everyone else sees the static `src/assets/mark.svg`.
