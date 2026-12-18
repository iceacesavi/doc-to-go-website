/**
 * Service lines shown in the Services section. Edit the wording here.
 * The card shows `title`, `summary` and `for`; the pop-up adds `intro`,
 * the full `items` list, `expect` and the two pictures.
 * Pictures are illustrations in src/assets/scenes/.
 */
import type { ImageMetadata } from 'astro';
import homeCare from '../assets/scenes/home-care.jpg';
import homeBedside from '../assets/scenes/home-bedside.jpg';
import womensHealth from '../assets/scenes/womens-health.jpg';
import clinicRoom from '../assets/scenes/clinic-room.jpg';
import corporate from '../assets/scenes/corporate.jpg';
import lodge from '../assets/scenes/lodge.jpg';
import travel from '../assets/scenes/travel.jpg';
import woundCare from '../assets/scenes/wound-care.jpg';

export interface Picture { src: ImageMetadata; alt: string }

export interface Service {
  id: string;
  title: string;
  summary: string;
  for: string;
  intro: string;
  items: string[];
  /** Short "what to expect" points shown in the pop-up. */
  expect: string[];
  /** Organisations book through the partner message instead of the visit message. */
  partner?: boolean;
  image: Picture;
  extra: Picture;
}

export const services: Service[] = [
  {
    id: 'home-care',
    title: 'Home-based care and chronic conditions',
    summary: 'A private doctor on call, for medical attention without the trip to hospital.',
    for: 'Patients with long-term conditions, older people and families caring for them.',
    intro: 'For people who find it hard to get to a clinic, or would simply rather be seen at home. The doctor comes to you, takes time to review your health and medicines, and keeps an eye on long-term conditions between visits.',
    expect: ['A visit at home at a time agreed with you', 'Your current medicines and recent results reviewed', 'A clear plan, and referral if you need hospital care'],
    image: { src: homeCare, alt: 'Illustration: a doctor checks the blood pressure of an older man on his sofa at home.' },
    extra: { src: homeBedside, alt: 'Illustration: a woman doctor sits beside an older woman resting in bed and checks her blood pressure.' },
    items: [
      'Home consultations and medical reviews',
      'Blood pressure and diabetes monitoring',
      'Medication reviews and adherence checks',
      'Follow-up after hospital discharge',
      'Assessments for older patients',
      'Wound and diabetic-foot follow-up, with nursing support',
    ],
  },
  {
    id: 'womens-health',
    title: "Women's health and wellness",
    summary: 'Discreet, unhurried care led by a woman doctor, with follow-up from someone who knows your history.',
    for: 'Women and couples, including working women who need flexible times.',
    intro: 'A private space to talk about periods, fertility, pregnancy plans, menopause and sexual health, with a woman doctor who listens and follows up with you over time.',
    expect: ['A private conversation, at home or wherever you feel comfortable', 'Assessment and, where needed, tests through partner services', 'Follow-up visits when you need them'],
    image: { src: womensHealth, alt: 'Illustration: a woman doctor with a tablet talks with a smiling young woman on a sofa.' },
    extra: { src: clinicRoom, alt: 'Illustration: a doctor in a headscarf talks with a patient across a desk in a calm consultation room.' },
    items: [
      'PCOS assessment and follow-up',
      'Irregular or difficult periods',
      'Preconception counselling',
      'Anaemia and nutrition assessments',
      'Cervical cancer screening through partner services',
      'Menopause consultations',
      'Sexual and reproductive health counselling',
    ],
  },
  {
    id: 'corporate',
    title: 'Corporate and occupational health',
    summary: 'Health checks and wellness days for your team, arranged under one agreement with your organisation.',
    for: 'Hotels, safari companies, tour operators, NGOs, schools and offices.',
    intro: 'Health checks and wellness days for your staff, arranged with your organisation, at your premises. One agreement covers the visits your team needs through the year.',
    expect: ['A plan agreed with you for your team and site', 'Screening and examinations on site', 'Reports and referrals handled with care for staff privacy'],
    partner: true,
    image: { src: corporate, alt: 'Illustration: a nurse checks the blood pressure of a safari guide at a workplace wellness day.' },
    extra: { src: lodge, alt: 'Illustration: a doctor with a medical bag talks with a lodge manager at a safari lodge reception at dusk.' },
    items: [
      'Pre-employment medical examinations',
      'Annual employee health assessments',
      'Blood pressure, BMI, glucose and cholesterol screening',
      'Workplace wellness days',
      'First-aid training with qualified trainers',
      'Occupational health referrals and medical reports',
    ],
  },
  {
    id: 'travel',
    title: 'Travel and safari medicine',
    summary: 'Care before, during and after a safari, at your hotel or lodge.',
    for: 'Travellers, expatriates, hotels, lodges, tour operators and travel agencies.',
    intro: 'Advice before you travel, a doctor at your hotel or lodge if you fall ill on the way, and a check-up when you get back from safari.',
    expect: ['A visit at your hotel, lodge or camp in our service area', 'Tests and referrals arranged when needed', 'Clear notes you can share with your own doctor or insurer'],
    image: { src: travel, alt: 'Illustration: a doctor checks a traveller’s temperature on the veranda of a safari tent at sunset.' },
    extra: { src: lodge, alt: 'Illustration: a doctor with a medical bag talks with a lodge manager at a safari lodge reception at dusk.' },
    items: [
      'Pre-travel consultations and travel health advice',
      'Assessment of travellers who fall ill',
      'Post-safari consultations',
      'Arranging tests and referrals when needed',
      'Travel vaccinations through approved suppliers and arrangements',
    ],
  },
  {
    id: 'wound-care',
    title: 'Diabetic foot and wound care',
    summary: 'Regular, focused care for diabetic feet and slow-healing wounds, with nursing support where needed.',
    for: 'People with diabetes, older patients and anyone recently discharged from hospital.',
    intro: 'Regular, careful attention for diabetic feet and wounds that are slow to heal, at home, so problems are caught early and healing stays on track.',
    expect: ['A foot and wound assessment at home', 'Dressings and progress reviews on a set schedule', 'Advice on footwear, foot care and blood sugar'],
    image: { src: woundCare, alt: 'Illustration: a nurse in gloves dresses the foot of an older man resting it on a cushion at home.' },
    extra: { src: homeCare, alt: 'Illustration: a doctor checks the blood pressure of an older man on his sofa at home.' },
    items: [
      'Diabetic foot risk assessments',
      'Wound assessment and dressing',
      'Infection screening and referral',
      'Diabetes monitoring',
      'Patient education and footwear advice',
      'Scheduled wound-progress reviews',
    ],
  },
];
