/**
 * Service-wide facts shown on the page. Doctors live in `src/data/doctors.ts`.
 *
 * Only put approved information here. Anything not approved yet (hours, fees,
 * response times) is left out of the page entirely rather than shown as a placeholder.
 */

export const site = {
  brand: 'Dr. To Go',

  /** WhatsApp number in international format, digits only, no "+" or spaces. */
  whatsappNumber: '255786365754',
  email: 'munna@doctogo.co.tz',

  /**
   * Emergency number. Sources, checked 14 December 2026:
   * UK FCDO travel advice for Tanzania, "Call 112 and ask for an ambulance"
   * (gov.uk/foreign-travel-advice/tanzania/health), and Australian Smartraveller,
   * "Medical emergencies: Call 112 or go to the hospital" (smartraveller.gov.au).
   */
  emergencyNumber: '112',
};

/** Same four towns and statuses drive the coverage graphic and the text list. */
export const statusText = {
  core: 'Core service area',
  availability: 'Subject to availability',
  advance: 'By advance appointment',
} as const;

export type CoverageStatus = keyof typeof statusText;

export const coverage: { town: string; status: CoverageStatus; lat: number; lon: number }[] = [
  { town: 'Arusha', status: 'core', lat: -3.387, lon: 36.683 },
  { town: 'Karatu', status: 'core', lat: -3.338, lon: 35.674 },
  { town: 'Moshi', status: 'availability', lat: -3.335, lon: 37.34 },
  { town: 'Babati', status: 'advance', lat: -4.212, lon: 35.748 },
];

/* ---------- WhatsApp ---------- */

/** Prefilled messages. They ask for logistics only, never health details. */
export const messages = {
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

export function whatsappLink(text: string): string {
  return `https://wa.me/${site.whatsappNumber}?text=${encodeURIComponent(text)}`;
}

export const links = {
  visit: whatsappLink(messages.visit),
  partner: whatsappLink(messages.partner),
};

/** "+255 786 365 754" */
export const whatsappDisplay = `+${site.whatsappNumber}`.replace(/^\+(\d{3})(\d{3})(\d{3})(\d+)$/, '+$1 $2 $3 $4');
