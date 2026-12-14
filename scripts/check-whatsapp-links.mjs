// Checks every WhatsApp link in the built site against the approved messages.
// Run after `npm run build`:  npm run check:links
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
const src = readFileSync(new URL('../src/config/site.ts', import.meta.url), 'utf8');
// Accepts single or double quotes, an optional leading +, and spaces or dashes inside the number.
const numberMatch = src.match(/whatsappNumber:\s*(['"])([^'"]*)\1/);
if (!numberMatch && !/whatsappNumber:\s*null\b/.test(src)) {
  console.log('FAIL  whatsappNumber in src/config/site.ts must be a plain quoted string (or null), so this check can read it.');
  process.exit(1);
}
const rawNumber = numberMatch ? numberMatch[2] : null;
const number = rawNumber ? rawNumber.replace(/[^\d]/g, '') || null : null;

// Decode HTML entities an attribute may carry (&amp;, &#39;, &#x27;, &quot;).
const decodeEntities = (s) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replaceAll('&quot;', '"')
    .replaceAll('&apos;', "'")
    .replaceAll('&amp;', '&');

const expected = {
  visit: [
    "Hello Dr. To Go, I'd like to request a private doctor visit.",
    'Area or town: ',
    'Location type (home, hotel or lodge): ',
    'Preferred date or time: ',
  ].join('\n'),
  partner: [
    "Hello Dr. To Go, I'm writing from a hotel, lodge or tour operator.",
    'Company or property name: ',
    'Area or town: ',
    "We'd like to arrange private doctor visits for our guests. Best contact person: ",
  ].join('\n'),
};

const hrefs = [...html.matchAll(/href=(["'])(https:\/\/wa\.me\/.*?)\1/g)].map((m) => decodeEntities(m[2]));
let failed = 0;
const seen = { visit: 0, partner: 0 };
for (const href of hrefs) {
  const url = new URL(href);
  const text = url.searchParams.get('text');
  // A link with no text is the plain "message us" contact link; only its number is checked.
  const kind = text === null ? 'contact' : Object.entries(expected).find(([, t]) => t === text)?.[0];
  const path = url.pathname.replace(/\//g, '');
  const pathOk = number ? path === number : path === '';
  const ok = kind && pathOk && url.hostname === 'wa.me' && !/[^\d]/.test(path);
  if (kind && kind in seen) seen[kind]++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${kind ?? 'unknown'}  ${href.slice(0, 70)}…`);
  if (!ok) failed++;
}
if (!seen.visit || !seen.partner) { console.log('FAIL  a visit or partner link is missing'); failed++; }

// Unapproved or placeholder text must never reach the page.
for (const banned of ['To confirm', '24/7', '24 hours', 'DOC TO GO']) {
  if (html.includes(banned)) { console.log(`FAIL  page contains "${banned}"`); failed++; }
}
if (!number) console.log('NOTE  whatsappNumber is not set yet: links open WhatsApp without a recipient.');
console.log(`\n${hrefs.length} WhatsApp links checked (visit ${seen.visit}, partner ${seen.partner}), ${failed} failed.`);
process.exit(failed ? 1 : 0);
