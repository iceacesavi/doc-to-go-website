# Dr. To Go: private doctor visits

Static, single-page Astro site for Dr. To Go, a private doctor visit service for residents and travellers in northern Tanzania. There is no backend, no booking system and no payments. Visit requests and partner enquiries go through WhatsApp.

## Run it

Needs Node 22.23 or newer.

```sh
npm install
npm run dev          # local preview at http://localhost:4321
npm run build        # static files in dist/
npm run check:links  # checks every WhatsApp link in dist/ and blocks placeholder or unapproved text
```

Upload the contents of `dist/` to any static host.

## Add or edit a doctor

Everything about doctors lives in **`src/data/doctors.ts`**. Photos go in **`src/assets/doctors/`**.

1. Open `src/data/doctors.ts` and copy the commented example block at the bottom of the list.
2. Fill in `name`, `role` and `order`. `bio` and `credentials` are optional.
3. Keep `published: false` until the details are approved. Drafts never appear on the page.
4. For a photo, save the image in `src/assets/doctors/` (for example `jane-doe.jpg`), import it at the top of the file next to `munnaPhoto`, and set `photo` and `photoAlt`. Without a photo the page shows a tile with the doctor's initials.
5. Set `published: true`, then run `npm run build` and `npm run check:links`.

One published doctor shows as a wide profile; two or more show as a grid.

## Other facts

Contact details, the emergency number, the coverage list and the WhatsApp messages live in `src/config/site.ts`. The coverage graphic, the coverage list, the FAQ and the footer all read the same `coverage` list, so a town's status changes everywhere at once.

If you change a WhatsApp message, update the expected text in `scripts/check-whatsapp-links.mjs` too.

Only publish approved information. Hours, prices and response times are deliberately not on the page.

## Services

The five service lines live in `src/data/services.ts`. The card shows the title, summary and who it's for; clicking it opens a pop-up with the intro, the full list, "what to expect" and two pictures. Edit the wording there.

**Pictures:** the scenes in `src/assets/scenes/` are AI-generated illustrations (made with Figma's image generator), labelled as illustrations on the page. Replace any of them with real photos of Dr. To Go visits by saving a file with the same name.

## Hero (3D heart)

The hero is in `src/components/Hero.astro`; the 3D scene is in `src/scripts/hero/`.

- `heart.ts` builds a placeholder glass heart from code (no model file needed).
- `scene.ts` draws the forest backdrop, the glass heart, the particles and the dust.
- `main.ts` runs the intro counter, the text and callout entrances, Lenis smooth scrolling and the custom cursor.

**To use a real heart model:** put a licensed `.glb` in `public/models/` (for example `public/models/heart.glb`) and add `data-heart-model="/models/heart.glb"` to the `<section class="hero">` tag. The scene resizes it to fit, uses it for the glass shell and samples the particles from its surface. Check the model's licence: CC-BY models need a credit on the page.

**Background photo:** `public/hero/forest-2400.jpg` and `forest-1280.jpg` are a placeholder from Unsplash (photo `1418065460487-3e41a6c84dc5`, Unsplash licence). The dusk colours are added in the shader, so a replacement photo can be an ordinary daytime forest shot.

With reduced motion turned on, the intro and all movement are skipped and the finished hero is shown straight away. Without WebGL, a static photo poster is shown.

## Before launch

- Remove `<meta name="robots" content="noindex">` in `src/layouts/Base.astro` and set `site` in `astro.config.mjs` to the real domain.
- Replace the placeholder heart and forest photo in the hero (see above).
- Replace the text wordmark (`src/components/Wordmark.astro`) if a Dr. To Go logo is approved. The logo files in `src/assets/` still read "DOC TO GO".
