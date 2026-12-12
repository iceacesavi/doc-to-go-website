// Checks every WhatsApp link in the built site against the approved messages.
// Run after `npm run build`:  npm run check:links
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
const src = readFileSync(new URL('../src/config/site.ts', import.meta.url), 'utf8');
const number = (src.match(/whatsappNumber:\s*(?:'(\d+)'|null)/) || [])[1] ?? null;

const expected = {
  patient: [
    "Hello Dr. Munna, I'd like to request a visit.",
    'Location (home, hotel or lodge): ',
    'Area/town: ',
    'Preferred date and time: ',
    'Number of people to be seen: ',
  ].join('\n'),
  partner: [
    "Hello Dr. Munna, I'm contacting you from ___ (hotel / lodge / tour operator / concierge) in ___.",
    "We'd like to discuss doctor visits for our guests.",
    'Best contact person: ',
  ].join('\n'),
};

const hrefs = [...html.matchAll(/href="(https:\/\/wa\.me\/[^"]*)"/g)].map((m) => m[1].replaceAll('&amp;', '&'));
let failed = 0;
const seen = { patient: 0, partner: 0 };
for (const href of hrefs) {
  const url = new URL(href);
  const text = url.searchParams.get('text');
  const kind = Object.entries(expected).find(([, t]) => t === text)?.[0];
  const path = url.pathname.replace(/\//g, '');
  const pathOk = number ? path === number : path === '';
  const ok = kind && pathOk && url.hostname === 'wa.me' && !/[^\d]/.test(path);
  if (kind) seen[kind]++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${kind ?? 'unknown'}  ${href.slice(0, 70)}…`);
  if (!ok) failed++;
}
if (!seen.patient || !seen.partner) { console.log('FAIL  a patient or partner link is missing'); failed++; }
if (!number) console.log('NOTE  whatsappNumber is not set yet: links open WhatsApp without a recipient.');
console.log(`\n${hrefs.length} WhatsApp links checked (patient ${seen.patient}, partner ${seen.partner}), ${failed} failed.`);
process.exit(failed ? 1 : 0);
