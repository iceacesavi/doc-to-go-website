// @ts-check
import { defineConfig } from 'astro/config';

// Set `site` to the real domain once it is confirmed, for canonical URLs.
export default defineConfig({
  // site: 'https://example.com',
  build: { inlineStylesheets: 'auto' },
});
