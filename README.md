# DOC TO GO: Dr. Munna, home, hotel and lodge visits

Static, single-page Astro site for Dr. Munna, a general practitioner offering private visits in northern Tanzania. There is no backend, no booking system and no payments. Visits and partnership enquiries go through WhatsApp.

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

Every fact lives in `src/config/site.ts`. A value of `null` shows a visible "[To confirm: …]" tag on the page. Replace it with the approved text to publish it. Only publish details Dr. Munna has approved.

Before launch:

- Fill in the remaining placeholders: bio, list of services, travel-insurance receipts, network details and partnership terms.
- Remove `<meta name="robots" content="noindex">` in `src/layouts/Base.astro` and set `site` in `astro.config.mjs` to the real domain.

If you change the WhatsApp messages in `site.ts`, update the expected text in `scripts/check-whatsapp-links.mjs` too.

## Motion

The bronze cross-in-a-ring in the hero is rendered with Three.js (`src/scripts/mark3d.ts`). It loads only after the page has finished loading, and only on screens 768px or wider with WebGL available, no reduced-motion preference and no data saver. Everyone else sees the static `src/assets/mark.svg`, which also comes back if the WebGL context is lost. Scroll turns the mark a quarter turn as the hero leaves (exact scroll progress, smoothed with frame-rate independent damping), and a small value-noise shader breaks up the bronze so it doesn't look like plastic.

The coverage map draws its routes out from Arusha as it scrolls into view (GSAP ScrollTrigger, scrubbed, so it reverses on scroll up). With reduced motion, GSAP is never loaded and the finished map shows.

Buttons use a liquid-glass treatment (gradient body, specular rim, sheen). Hover effects apply only to mouse and trackpad, and press feedback is a 160ms scale to 0.97.
