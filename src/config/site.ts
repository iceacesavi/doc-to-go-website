/**
 * Every fact shown on the site lives here.
 *
 * A value of `null` means Dr. Munna has not supplied or approved it yet.
 * The page renders a visible "[To confirm: …]" tag in its place, so nothing
 * unapproved is ever published by accident. Replace `null` with the approved
 * text to publish it.
 */

export type Maybe<T> = T | null;

export const site = {
  /** Display name used in headings and WhatsApp messages. */
  doctorName: 'Dr. Munna',
  /** Full legal name as registered. */
  fullName: 'Dr. Munna Warsama' as Maybe<string>,
  brand: 'DOC TO GO',

  /**
   * WhatsApp number in international format, digits only, no "+" or spaces.
   * Example shape: 2557XXXXXXXX. While null, links open WhatsApp with the
   * message prefilled and the user picks the contact themselves.
   */
  whatsappNumber: '255786365754' as Maybe<string>,
  email: 'munna@doctogo.co.tz' as Maybe<string>,

  credentials: {
    qualification: 'MBChB' as Maybe<string>,
    registration: 'Medical Council of Tanganyika, MCT20241195' as Maybe<string>,
    yearsInPractice: '3 years' as Maybe<string>,
    languages: 'English and Swahili' as Maybe<string>,
  },

  /** Short first-person or third-person bio approved by Dr. Munna. */
  bio: null as Maybe<string>,

  /** Service hours, e.g. "Mon–Sat, 08:00–20:00". */
  hours: '24 hours a day, 7 days a week' as Maybe<string>,

  /** Approved list of services. While null, a placeholder is shown. */
  services: null as Maybe<string[]>,

  /** How the doctor network works, approved wording. */
  networkDetails: null as Maybe<string>,

  /** Partnership terms or what partners receive, approved wording. */
  partnerTerms: null as Maybe<string>,

  /**
   * Emergency number. Source: UK FCDO travel advice for Tanzania,
   * "Call 112 and ask for an ambulance" (gov.uk/foreign-travel-advice/tanzania/health,
   * checked December 2026). Confirm with Dr. Munna before launch.
   */
  emergencyNumber: '112',

  /** Set to true once Dr. Munna has approved the portrait photos for publication. */
  photosApproved: true,
};

export const coverage = [
  { town: 'Arusha', tier: 'core', note: 'Core area' },
  { town: 'Karatu', tier: 'core', note: 'Core area' },
  { town: 'Moshi', tier: 'availability', note: 'Subject to availability' },
  { town: 'Babati', tier: 'advance', note: 'By advance appointment only' },
] as const;

/* ---------- WhatsApp ---------- */

export const messages = {
  patient: [
    `Hello ${site.doctorName}, I'd like to request a visit.`,
    'Location (home, hotel or lodge): ',
    'Area/town: ',
    'Preferred date and time: ',
    'Number of people to be seen: ',
  ].join('\n'),
  partner: [
    `Hello ${site.doctorName}, I'm contacting you from ___ (hotel / lodge / tour operator / concierge) in ___.`,
    "We'd like to discuss doctor visits for our guests.",
    'Best contact person: ',
  ].join('\n'),
};

export function whatsappLink(text: string): string {
  const base = site.whatsappNumber ? `https://wa.me/${site.whatsappNumber}` : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(text)}`;
}

export const links = {
  patient: whatsappLink(messages.patient),
  partner: whatsappLink(messages.partner),
};
