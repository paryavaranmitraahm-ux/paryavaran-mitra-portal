import { DEMO_CREDENTIALS, STORAGE_KEYS } from '../config/branding';
import {
  SAMPLE_THUMBNAIL_NURSERY,
  SAMPLE_THUMBNAIL_RIVERFRONT,
  SAMPLE_THUMBNAIL_TREE_LABEL,
} from './sampleThumbnails';
import type {
  DriveStorageStats,
  PinnedNotice,
  Proposal,
  Volunteer,
  VolunteerGroup,
  WorkAnnouncement,
  WorkSubmission,
} from '../types/portal';

export interface MockDatabase {
  volunteers: Volunteer[];
  pinByEmail: Record<string, string>;
  adminPasscode: string;
  groups: VolunteerGroup[];
  announcements: WorkAnnouncement[];
  submissions: WorkSubmission[];
  proposals: Proposal[];
  pinnedNotice: PinnedNotice;
  storageStats: DriveStorageStats;
}

export function createSeedDatabase(): MockDatabase {
  const groups: VolunteerGroup[] = [
    {
      id: 'grp-green-catalyst',
      name: 'Green Catalyst Field Core',
      defaultTargetHours: 60,
      description: 'Extended semester field-action commitment across Ahmedabad campuses and lakes.',
    },
    {
      id: 'grp-eco-orientation',
      name: 'Community Eco-Volunteers',
      defaultTargetHours: 30,
      description: 'Standard civic-ecology volunteering track for undergraduate students.',
    },
  ];

  const volunteers: Volunteer[] = [
    {
      volunteerId: 'PM-0001',
      email: DEMO_CREDENTIALS.approvedStudentEmail,
      fullName: 'Aarav Patel',
      gender: 'Male',
      phone: '9825041120',
      emergencyContact: { name: 'Kiranbhai Patel', phone: '9825041121' },
      cityArea: 'Navrangpura, Ahmedabad',
      college: 'Gujarat University',
      collegeRollNumber: 'GU-ES-204',
      courseYear: 'M.Sc. Environmental Science, 1st Year',
      skillsInterests: [
        'Water Conservation & Lake Audits',
        'Tree Plantation & Nursery Care',
        'Field Research & Surveys',
      ],
      initialProposal: {
        title: 'Thaltej Lake Shoreline Plastic Audit',
        description: 'Monthly transect survey documenting single-use plastic inflows with 6 volunteers.',
      },
      accountStatus: 'Approved',
      groupId: 'grp-green-catalyst',
      targetHours: 60,
      customTarget: null,
      approvedHours: 24,
      pendingHours: 0,
      lastSeenAt: '2026-12-19T10:00:00.000Z',
      createdAt: '2026-09-12T05:10:00.000Z',
    },
    {
      volunteerId: 'PM-0002',
      email: 'diya.trivedi@ldce.ac.in',
      fullName: 'Diya Trivedi',
      gender: 'Female',
      phone: '9898123405',
      emergencyContact: { name: 'Neha Trivedi', phone: '9898123406' },
      cityArea: 'Satellite, Ahmedabad',
      college: 'L.D. College of Engineering',
      collegeRollNumber: 'LDCE-EV-118',
      courseYear: 'B.E. Environmental Engineering, 3rd Year',
      skillsInterests: [
        'Waste Segregation & Composting',
        'Solar & Clean Energy Awareness',
        'School Eco-Club Workshops',
      ],
      initialProposal: null,
      accountStatus: 'Approved',
      groupId: 'grp-eco-orientation',
      targetHours: 30,
      customTarget: null,
      approvedHours: 16,
      pendingHours: 0,
      lastSeenAt: '2026-12-21T09:45:00.000Z',
      createdAt: '2026-09-18T06:30:00.000Z',
    },
    {
      volunteerId: 'PM-0003',
      email: 'rohan.desai@stxaviers.edu.in',
      fullName: 'Rohan Desai',
      gender: 'Male',
      phone: '9724098871',
      emergencyContact: { name: 'Sandeep Desai', phone: '9724098872' },
      cityArea: 'Vastrapur, Ahmedabad',
      college: "St. Xavier's College, Ahmedabad",
      collegeRollNumber: 'SXC-BOT-073',
      courseYear: 'B.Sc. Botany, 2nd Year',
      skillsInterests: [
        'Tree Plantation & Nursery Care',
        'Documentary Photography',
        'Community Outreach & Events',
      ],
      initialProposal: null,
      accountStatus: 'Approved',
      groupId: 'grp-eco-orientation',
      targetHours: 30,
      customTarget: 40,
      approvedHours: 12,
      pendingHours: 3,
      lastSeenAt: '2026-12-20T16:15:00.000Z',
      createdAt: '2026-09-25T07:05:00.000Z',
    },
    {
      volunteerId: 'PM-0004',
      email: DEMO_CREDENTIALS.pendingStudentEmail,
      fullName: 'Meera Joshi',
      gender: 'Female',
      phone: '9909154328',
      emergencyContact: { name: 'Bhavna Joshi', phone: '9909154329' },
      cityArea: 'Bopal, Ahmedabad',
      college: 'Nirma University',
      collegeRollNumber: 'NU-24BCE089',
      courseYear: 'B.Tech Civil Engineering, 2nd Year',
      skillsInterests: [
        'Plastic-Free Campus Drives',
        'School Eco-Club Workshops',
        'GIS & Environmental Mapping',
      ],
      initialProposal: {
        title: 'Campus Canteen Steel-Cutlery Swap Drive',
        description: 'Coordinate a one-week zero-disposable trial across two student canteens.',
      },
      accountStatus: 'Pending',
      groupId: null,
      targetHours: 30,
      customTarget: null,
      approvedHours: 0,
      pendingHours: 0,
      lastSeenAt: '2026-12-23T08:10:00.000Z',
      createdAt: '2026-12-23T08:10:00.000Z',
    },
    {
      volunteerId: 'PM-0005',
      email: 'vraj.solanki@glsuni.ac.in',
      fullName: 'Vraj Solanki',
      gender: 'Male',
      phone: '9426177820',
      emergencyContact: { name: 'Mahesh Solanki', phone: '9426177821' },
      cityArea: 'Maninagar, Ahmedabad',
      college: 'GLS University',
      collegeRollNumber: 'GLS-BA-312',
      courseYear: 'B.A. Economics, 3rd Year',
      skillsInterests: [
        'Community Outreach & Events',
        'Field Research & Surveys',
      ],
      initialProposal: null,
      accountStatus: 'Pending',
      groupId: null,
      targetHours: 30,
      customTarget: null,
      approvedHours: 0,
      pendingHours: 0,
      lastSeenAt: '2026-12-23T09:00:00.000Z',
      createdAt: '2026-12-23T09:00:00.000Z',
    },
    {
      volunteerId: 'PM-0006',
      email: DEMO_CREDENTIALS.rejectedStudentEmail,
      fullName: 'Kabir Shah',
      gender: 'Male',
      phone: '9824500112',
      emergencyContact: { name: 'Parag Shah', phone: '9824500113' },
      cityArea: 'Bodakdev, Ahmedabad',
      college: 'CEPT University',
      collegeRollNumber: 'CEPT-UG-019',
      courseYear: 'B.Des., 1st Year',
      skillsInterests: ['Documentary Photography'],
      initialProposal: null,
      accountStatus: 'Rejected',
      groupId: null,
      targetHours: 30,
      customTarget: null,
      approvedHours: 0,
      pendingHours: 0,
      lastSeenAt: '2026-12-19T12:00:00.000Z',
      createdAt: '2026-12-18T11:30:00.000Z',
    },
  ];

  const pinByEmail: Record<string, string> = {
    [DEMO_CREDENTIALS.approvedStudentEmail]: DEMO_CREDENTIALS.approvedStudentPin,
    'diya.trivedi@ldce.ac.in': '2468',
    'rohan.desai@stxaviers.edu.in': '1357',
    [DEMO_CREDENTIALS.pendingStudentEmail]: DEMO_CREDENTIALS.pendingStudentPin,
    'vraj.solanki@glsuni.ac.in': '3579',
    [DEMO_CREDENTIALS.rejectedStudentEmail]: DEMO_CREDENTIALS.rejectedStudentPin,
  };

  const announcements: WorkAnnouncement[] = [
    {
      id: 'ann-001',
      title: 'Thaltej Lake Morning Clean-Up & Plastic Audit',
      date: '2026-12-28',
      time: '07:00 AM – 10:00 AM',
      location: 'Thaltej Lake Promenade, Gate 2, Ahmedabad',
      description:
        'Segregated collection and brand-audit tally along the northern bund. Reusable gloves and tally sheets will be provided at the gate.',
      expectedHours: 3,
      maxVolunteers: 15,
      joinedEmails: [DEMO_CREDENTIALS.approvedStudentEmail, 'diya.trivedi@ldce.ac.in'],
      photoRequired: true,
      status: 'Open',
      createdAt: '2026-12-18T05:00:00.000Z',
    },
    {
      id: 'ann-002',
      title: 'Solar Rooftop Awareness Door-to-Door Brief',
      date: '2027-01-04',
      time: '09:30 AM – 12:30 PM',
      location: 'Bhaikakanagar Cooperative Society, Thaltej',
      description:
        'Distribute Gujarati/English pamphlets on rooftop net-metering and document household questions for follow-up guidance.',
      expectedHours: 3,
      maxVolunteers: 8,
      joinedEmails: ['rohan.desai@stxaviers.edu.in'],
      photoRequired: false,
      status: 'Open',
      createdAt: '2026-12-20T09:15:00.000Z',
    },
    {
      id: 'ann-003',
      title: 'Native Sapling Nursery Potting Drive',
      date: '2027-01-11',
      time: '07:30 AM – 11:30 AM',
      location: 'Paryavaran Mitra Partner Nursery, SG Highway',
      description:
        'Prepare soil-compost beds and pot 250 neem, banyan, and gulmohar saplings for the summer canopy planting drive.',
      expectedHours: 4,
      maxVolunteers: null,
      joinedEmails: [DEMO_CREDENTIALS.approvedStudentEmail],
      photoRequired: true,
      status: 'Open',
      createdAt: '2026-12-21T07:00:00.000Z',
    },
    {
      id: 'ann-004',
      title: 'Sabarmati Biodiversity Walk (Small Batch)',
      date: '2027-01-18',
      time: '06:30 AM – 09:00 AM',
      location: 'Vasna Barrage Nature Trail, Ahmedabad',
      description:
        'Guided morning bird and wetland flora count with faculty observers. Strictly limited to 2 volunteers for quiet trail monitoring.',
      expectedHours: 2.5,
      maxVolunteers: 2,
      joinedEmails: ['diya.trivedi@ldce.ac.in', 'rohan.desai@stxaviers.edu.in'],
      photoRequired: true,
      status: 'Open',
      createdAt: '2026-12-22T08:00:00.000Z',
    },
    {
      id: 'ann-005',
      title: 'December Winter Composting Workshop',
      date: '2026-12-10',
      time: '04:00 PM – 06:00 PM',
      location: 'Thaltej Community Hall, Ahmedabad',
      description:
        'Introductory session covering home aerobic composting and dry-leaf mulching techniques.',
      expectedHours: 2,
      maxVolunteers: 20,
      joinedEmails: [DEMO_CREDENTIALS.approvedStudentEmail, 'diya.trivedi@ldce.ac.in'],
      photoRequired: false,
      status: 'Closed',
      createdAt: '2026-12-01T09:00:00.000Z',
    },
  ];

  const submissions: WorkSubmission[] = [
    {
      id: 'sub-001',
      volunteerEmail: DEMO_CREDENTIALS.approvedStudentEmail,
      volunteerName: 'Aarav Patel',
      announcementId: 'ann-001',
      proposalId: null,
      workTitle: 'Sabarmati Riverfront West Bank Awareness Walk',
      whatDidYouDo:
        'Interacted with morning walkers regarding single-use plastic bottle alternatives and logged litter hotspots.',
      howDidYouDoIt:
        'Worked in pairs using the Paryavaran Mitra field tally sheet and collected 14 kg of dry recyclable plastic.',
      whereLocation: 'Sabarmati Riverfront Promenade (Near Gandhi Bridge)',
      workDate: '2026-12-14',
      workTime: '06:45 AM – 10:45 AM',
      claimedHours: 4,
      approvedHours: 4,
      coVolunteers: ['Diya Trivedi'],
      peopleReached: 62,
      photos: [
        {
          fileId: 'mock-file-01',
          thumbnailUrl: SAMPLE_THUMBNAIL_RIVERFRONT,
          driveUrl: 'https://drive.google.com/drive/my-drive',
          starred: true,
          fileName: 'sabarmati-walk.svg',
        },
        {
          fileId: 'mock-file-01b',
          thumbnailUrl: SAMPLE_THUMBNAIL_NURSERY,
          driveUrl: 'https://drive.google.com/drive/my-drive',
          starred: false,
          fileName: 'sapling-prep.svg',
        },
      ],
      status: 'Approved',
      adminNote: 'Well-documented field tally sheet and clear outreach count.',
      submittedAt: '2026-12-14T11:30:00.000Z',
    },
    {
      id: 'sub-002',
      volunteerEmail: 'rohan.desai@stxaviers.edu.in',
      volunteerName: 'Rohan Desai',
      announcementId: null,
      proposalId: 'prop-002',
      workTitle: 'Native Tree Labelling on Campus',
      whatDidYouDo:
        'Catalogued 32 mature trees with botanical names, Gujarati names, and canopy benefits.',
      howDidYouDoIt:
        'Mapped coordinates in pairs with botany faculty guidance and prepared weather-safe bamboo tags.',
      whereLocation: "St. Xavier's College Courtyard, Navrangpura",
      workDate: '2026-12-19',
      workTime: '03:00 PM – 06:00 PM',
      claimedHours: 3,
      approvedHours: 0,
      coVolunteers: [],
      peopleReached: 45,
      photos: [
        {
          fileId: 'mock-file-02',
          thumbnailUrl: SAMPLE_THUMBNAIL_TREE_LABEL,
          driveUrl: 'https://drive.google.com/drive/my-drive',
          starred: false,
          fileName: 'campus-tree-tag.svg',
        },
      ],
      status: 'Pending',
      adminNote: '',
      submittedAt: '2026-12-19T14:20:00.000Z',
    },
    {
      id: 'sub-003',
      volunteerEmail: 'diya.trivedi@ldce.ac.in',
      volunteerName: 'Diya Trivedi',
      announcementId: 'ann-002',
      proposalId: null,
      workTitle: 'Hostel Wet-Waste Composting Check',
      whatDidYouDo:
        'Inspected two composting pits and briefed mess helpers on dry-leaf layering ratios.',
      howDidYouDoIt:
        'Measured moisture levels and prepared a short visual checklist for the hostel notice board.',
      whereLocation: 'LDCE Girls Hostel Block B, Navrangpura',
      workDate: '2026-12-16',
      workTime: '05:00 PM – 07:00 PM',
      claimedHours: 2,
      approvedHours: 0,
      coVolunteers: [],
      peopleReached: 18,
      photos: [],
      status: 'Needs Revision',
      adminNote: 'Please attach one clear photo of the compost pit or the posted checklist before approval.',
      submittedAt: '2026-12-16T15:00:00.000Z',
    },
    {
      id: 'sub-004',
      volunteerEmail: DEMO_CREDENTIALS.approvedStudentEmail,
      volunteerName: 'Aarav Patel',
      announcementId: 'ann-005',
      proposalId: null,
      workTitle: 'December Winter Composting Workshop',
      whatDidYouDo:
        'Assisted residents with aerobic compost bin layering and distributed dry-leaf ratio cards.',
      howDidYouDoIt:
        'Set up two demonstration bins and answered household questions alongside coordinator staff.',
      whereLocation: 'Thaltej Community Hall, Ahmedabad',
      workDate: '2026-12-10',
      workTime: '04:00 PM – 06:00 PM',
      claimedHours: 3,
      approvedHours: 2,
      coVolunteers: ['Diya Trivedi'],
      peopleReached: 34,
      photos: [
        {
          fileId: 'mock-file-04',
          thumbnailUrl: SAMPLE_THUMBNAIL_TREE_LABEL,
          driveUrl: 'https://drive.google.com/drive/my-drive',
          starred: false,
          fileName: 'workshop-demo.svg',
        },
      ],
      status: 'Approved',
      adminNote: 'Adjusted from 3 hrs to 2 hrs to match the scheduled workshop session duration.',
      submittedAt: '2026-12-10T18:10:00.000Z',
    },
  ];

  const proposals: Proposal[] = [
    {
      id: 'prop-001',
      volunteerEmail: DEMO_CREDENTIALS.approvedStudentEmail,
      volunteerName: 'Aarav Patel',
      title: 'Thaltej Lake Shoreline Plastic Audit',
      domain: 'Water & Waste',
      description:
        'Monthly transect survey documenting single-use plastic inflows with a team of 6 student volunteers.',
      status: 'Approved',
      adminComment: 'Approved for January cycle. Coordinate timing with Thaltej office.',
      createdAt: '2026-11-28T10:00:00.000Z',
    },
    {
      id: 'prop-002',
      volunteerEmail: 'rohan.desai@stxaviers.edu.in',
      volunteerName: 'Rohan Desai',
      title: 'Campus Biodiversity Walk Series',
      domain: 'Biodiversity & Flora',
      description:
        'Guided Saturday morning walks identifying native Ahmedabad birds and shade trees for first-year students.',
      status: 'Pending',
      adminComment: '',
      createdAt: '2026-12-17T08:40:00.000Z',
    },
  ];

  const pinnedNotice: PinnedNotice = {
    message:
      'Welcome to the Winter Orientation cycle. Please carry a reusable steel water bottle and sun cap for all morning lake and nursery drives.',
    updatedAt: '2026-12-20T06:00:00.000Z',
  };

  const usedBytes = 4_200_000_000;
  const limitBytes = 15_000_000_000;
  const storageStats: DriveStorageStats = {
    usedBytes,
    limitBytes,
    remainingBytes: limitBytes - usedBytes,
    lowStorageAlert: false,
    sheetUrl: 'https://docs.google.com/spreadsheets/',
    submissionsFolderUrl: 'https://drive.google.com/drive/folders/',
    highlightsFolderUrl: 'https://drive.google.com/drive/folders/',
  };

  return {
    volunteers,
    pinByEmail,
    adminPasscode: DEMO_CREDENTIALS.adminPasscode,
    groups,
    announcements,
    submissions,
    proposals,
    pinnedNotice,
    storageStats,
  };
}

export function loadMockDb(): MockDatabase {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.db);
    if (!raw) {
      const seed = createSeedDatabase();
      saveMockDb(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<MockDatabase>;
    if (
      !Array.isArray(parsed.volunteers) ||
      !parsed.pinByEmail ||
      !Array.isArray(parsed.groups) ||
      !Array.isArray(parsed.submissions) ||
      !parsed.storageStats ||
      parsed.submissions.some((s) => s.photos?.some((p) => !p.thumbnailUrl))
    ) {
      const seed = createSeedDatabase();
      saveMockDb(seed);
      return seed;
    }
    return parsed as MockDatabase;
  } catch {
    return createSeedDatabase();
  }
}

export function saveMockDb(db: MockDatabase): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.db, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors in restricted browsers
  }
}

export function resetMockDb(): MockDatabase {
  const seed = createSeedDatabase();
  saveMockDb(seed);
  return seed;
}
