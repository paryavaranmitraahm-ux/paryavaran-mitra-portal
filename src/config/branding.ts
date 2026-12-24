export const BRANDING = {
  name: 'Paryavaran Mitra',
  tagline: 'Friend of the Environment',
  portalTitle: 'Student Volunteering Portal',
  foundedYear: 1997,
  originStory:
    'Founded in 1997 in Ahmedabad, Gujarat, growing out of the Ranjitnagar, Panchmahal community movement.',
  registration: {
    act: 'Societies Registration Act, 1860',
    number: 'E/20934/Ahmedabad',
    taxStatus: 'Section 80G Tax Exempt',
  },
  globalRecognition: [
    'Special Consultative Status with UN ECOSOC (since 2018)',
    'Observer to UNEP & UNFCCC',
  ],
  address: '502, Raj Avenue, Bhaikakanagar, Thaltej, Ahmedabad – 380059, Gujarat, India',
  phones: ['+91 97148 39280', '+91 94271 73787', '+91 79 4895 0365'],
  email: 'paryavaranmitra@yahoo.com',
  websites: {
    main: 'https://paryavaranmitra.org.in/',
    mainLabel: 'paryavaranmitra.org.in',
    youth: 'https://greencatalyst.org.in',
    youthLabel: 'greencatalyst.org.in',
    youthName: 'Green Catalyst',
  },
  vision: 'To create a sustainable and climate-resilient society.',
  mission:
    'Striving for sustained and inclusive economic growth, social development, and environmental protection.',
  logoPath: '/logo.png',
  impactHighlights: [
    { label: 'Founded', value: '1997', detail: 'Ahmedabad, Gujarat' },
    { label: 'Global Status', value: 'UN ECOSOC', detail: 'Consultative since 2018' },
    { label: 'Youth Reach', value: '50,000+', detail: 'Students engaged' },
  ],
  theme: {
    forestPrimary: '#14532D',
    forestSecondary: '#166534',
    leafAccent: '#22C55E',
    earthSurface: '#FAF8F5',
    earthSand: '#F3EFE6',
    ochreAccent: '#D97706',
    inkPrimary: '#17251D',
    inkMuted: '#55675D',
  },
} as const;

export const SKILL_INTEREST_OPTIONS = [
  'Tree Plantation & Nursery Care',
  'Waste Segregation & Composting',
  'Water Conservation & Lake Audits',
  'Solar & Clean Energy Awareness',
  'School Eco-Club Workshops',
  'Plastic-Free Campus Drives',
  'Field Research & Surveys',
  'Documentary Photography',
  'Community Outreach & Events',
  'GIS & Environmental Mapping',
] as const;

export const GENDER_OPTIONS = [
  'Male',
  'Female',
  'Non-binary',
  'Prefer not to say',
] as const;

export const THRUST_AREA_OPTIONS = [
  'Environmental Public Hearings',
  'Awareness & Environmental Education',
  'Advocacy & Enviro-Legal Interventions',
  'Training & Capacity Building',
  'Networking & Information Sharing',
  'International Participation',
  'Other',
] as const;

export const STORAGE_KEYS = {
  db: 'pm_portal_mock_db_v1',
  session: 'pm_portal_session_v1',
  renderMode: 'pm_portal_render_mode_v1',
} as const;

export const DEMO_CREDENTIALS = {
  approvedStudentEmail: 'aarav.patel@gujaratuni.edu.in',
  approvedStudentPin: '1234',
  pendingStudentEmail: 'meera.joshi@nirmauni.ac.in',
  pendingStudentPin: '5678',
  rejectedStudentEmail: 'kabir.shah@cept.ac.in',
  rejectedStudentPin: '9012',
  adminPasscode: '2026',
} as const;
