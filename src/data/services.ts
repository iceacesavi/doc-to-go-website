/**
 * Service lines shown in the Services section. Edit the wording here.
 * `for` is the one-line "who it's for"; keep it short and plain.
 */
export interface Service {
  id: string;
  title: string;
  summary: string;
  for: string;
  items: string[];
}

export const services: Service[] = [
  {
    id: 'home-care',
    title: 'Home-based care and chronic conditions',
    summary: 'A private doctor on call, for medical attention without the trip to hospital.',
    for: 'Patients with long-term conditions, older people and families caring for them.',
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
