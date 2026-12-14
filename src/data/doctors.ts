/**
 * OUR DOCTORS: the one place to add, edit, hide or reorder doctors.
 *
 * To add a doctor:
 *   1. Copy the example block at the bottom of the list and fill it in.
 *   2. Leave `published: false` until their details are approved. Drafts stay
 *      in this file and never appear on the page.
 *   3. Photo (optional): put the image in `src/assets/doctors/`, import it at
 *      the top of this file (see `munnaPhoto` below) and set `photo` and `photoAlt`.
 *      With no photo, the page shows a tile with the doctor's initials.
 *   4. Run `npm run build` and `npm run check:links` to confirm.
 */
import type { ImageMetadata } from 'astro';
import munnaPhoto from '../assets/doctors/munna-warsama.png';

/** A photo always comes with its description for screen readers. */
type Photo =
  | { photo: ImageMetadata; photoAlt: string }
  | { photo?: undefined; photoAlt?: undefined };

export type Doctor = Photo & {
  /** Display name, including the title. */
  name: string;
  /** e.g. "General practitioner". */
  role: string;
  /** Short approved biography, one or two sentences. */
  bio?: string;
  /** Approved qualifications, registration and languages, one per line. */
  credentials?: string[];
  /** Lower numbers show first. */
  order: number;
  /** Only `true` appears on the page. */
  published: boolean;
};

export const doctors: Doctor[] = [
  {
    name: 'Dr. Munna Warsama',
    role: 'General practitioner',
    photo: munnaPhoto,
    photoAlt: 'Dr. Munna Warsama in a white coat with a stethoscope, seated in a consulting room',
    // bio: add once Dr. Munna has approved one.
    credentials: [
      'MBChB',
      'Medical Council of Tanganyika registration MCT20241195',
      'Speaks English and Swahili',
    ],
    order: 1,
    published: true,
  },

  // Example draft. Copy, fill in and set `published: true` when approved.
  // {
  //   name: 'Dr. First Last',
  //   role: 'General practitioner',
  //   bio: 'One or two approved sentences.',
  //   credentials: ['Qualification', 'Registration number'],
  //   order: 2,
  //   published: false,
  // },
];

export const publishedDoctors = doctors
  .filter((d) => d.published)
  .sort((a, b) => a.order - b.order);

/** "Dr. Munna Warsama" -> "MW" */
export function initials(name: string): string {
  const words = name.replace(/^(Doctor|Dr|Professor|Prof|Mr|Mrs|Ms)(\.\s*|\s+)/i, '').split(/\s+/).filter(Boolean);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked.map((w) => w[0].toUpperCase()).join('');
}
