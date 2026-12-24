export type AccountStatus = 'Pending' | 'Approved' | 'Rejected';
export type AnnouncementStatus = 'Open' | 'Closed';
export type SubmissionStatus = 'Pending' | 'Approved' | 'Needs Revision';
export type ProposalStatus = 'Pending' | 'Approved' | 'Rejected';

export type GenderOption = 'Male' | 'Female' | 'Non-binary' | 'Prefer not to say';

export interface InitialProposal {
  title: string;
  description: string;
}

export interface EmergencyContact {
  name: string;
  phone: string;
}

export interface Volunteer {
  volunteerId: string; // e.g. PM-0001
  email: string; // permanent login ID (lowercased, trimmed)
  fullName: string;
  gender: GenderOption;
  phone: string; // 10-digit Indian mobile number
  emergencyContact: EmergencyContact;
  cityArea: string;
  college: string;
  collegeRollNumber: string;
  courseYear: string;
  skillsInterests: string[];
  initialProposal: InitialProposal | null;
  accountStatus: AccountStatus;
  groupId: string | null;
  targetHours: number;
  customTarget: number | null;
  approvedHours: number;
  pendingHours: number;
  lastSeenAt: string;
  createdAt: string;
}

export interface VolunteerGroup {
  id: string;
  name: string;
  defaultTargetHours: number;
  description: string;
}

export interface WorkAnnouncement {
  id: string;
  title: string;
  date: string; // ISO YYYY-MM-DD
  time: string; // e.g. "07:00 AM – 10:00 AM"
  location: string;
  description: string;
  expectedHours: number;
  maxVolunteers: number | null; // null = unlimited
  joinedEmails: string[];
  photoRequired: boolean;
  status: AnnouncementStatus;
  createdAt: string;
}

export interface SubmissionPhoto {
  fileId: string;
  thumbnailUrl: string;
  driveUrl: string;
  starred: boolean;
  fileName?: string;
  compressedKb?: number;
}

export interface WorkSubmission {
  id: string;
  volunteerEmail: string;
  volunteerName: string;
  announcementId: string | null;
  proposalId: string | null;
  workTitle: string;
  whatDidYouDo: string;
  howDidYouDoIt: string;
  whereLocation: string;
  workDate: string; // ISO YYYY-MM-DD
  workTime: string;
  claimedHours: number;
  approvedHours: number;
  coVolunteers: string[];
  peopleReached: number;
  photos: SubmissionPhoto[]; // Max 2 photos; no video uploads
  status: SubmissionStatus;
  adminNote: string;
  submittedAt: string;
}

export interface WorkLogSubmitPayload {
  volunteerEmail: string;
  announcementId: string | null;
  proposalId: string | null;
  workTitle: string;
  whatDidYouDo: string;
  howDidYouDoIt: string;
  whereLocation: string;
  workDate: string;
  workTime: string;
  claimedHours: number;
  coVolunteers: string[];
  peopleReached: number;
  photos: SubmissionPhoto[];
}

export interface ProposalSubmitPayload {
  volunteerEmail: string;
  title: string;
  domain: string;
  description: string;
}

export interface Proposal {
  id: string;
  volunteerEmail: string;
  volunteerName: string;
  title: string;
  domain: string;
  description: string;
  status: ProposalStatus;
  adminComment: string;
  createdAt: string;
}

export interface PinnedNotice {
  message: string;
  updatedAt: string;
}

export interface DriveStorageStats {
  usedBytes: number;
  limitBytes: number;
  remainingBytes: number;
  lowStorageAlert: boolean;
  sheetUrl: string;
  submissionsFolderUrl: string;
  highlightsFolderUrl: string;
}

export interface StudentRegistrationPayload {
  fullName: string;
  email: string;
  gender: GenderOption | '';
  phone: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  cityArea: string;
  college: string;
  collegeRollNumber: string;
  courseYear: string;
  skillsInterests: string[];
  pin: string;
  confirmPin: string;
  proposalTitle?: string;
  proposalDescription?: string;
}

export interface AuthSession {
  role: 'student' | 'admin';
  email: string;
  displayName: string;
  volunteerId?: string;
  accountStatus?: AccountStatus;
  token: string;
  signedInAt: string;
}

export interface StudentBootstrapData {
  volunteer: Volunteer;
  group: VolunteerGroup | null;
  pinnedNotice: PinnedNotice;
  announcements: WorkAnnouncement[];
  submissions: WorkSubmission[];
  proposals: Proposal[];
}

export interface AdminBootstrapData {
  volunteers: Volunteer[];
  groups: VolunteerGroup[];
  announcements: WorkAnnouncement[];
  submissions: WorkSubmission[];
  proposals: Proposal[];
  pinnedNotice: PinnedNotice;
  storageStats: DriveStorageStats;
}

export interface ApiResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
  code?: string; // live backend error code, e.g. 'AUTH' or 'BUSY'
}

export interface VolunteerStatusUpdatePayload {
  status: 'Approved' | 'Rejected';
  groupId?: string | null;
  targetHours?: number;
  customTarget?: boolean;
}

export interface ReviewSubmissionPayload {
  decision: 'Approved' | 'Needs Revision';
  approvedHours?: number;
  adminNote?: string;
}

export interface ReviewProposalPayload {
  decision: 'Approved' | 'Rejected';
  adminComment?: string;
}

export interface AnnouncementPayload {
  title: string;
  date: string;
  time: string;
  location: string;
  description: string;
  expectedHours: number | null;
  maxVolunteers: number | null;
  photoRequired: boolean;
}

export interface GroupPayload {
  name: string;
  defaultTargetHours: number;
  description: string;
}

export interface VolunteerTargetHoursPayload {
  groupId?: string | null;
  targetHours: number;
  customTarget: boolean;
}

export type PortalRoute =
  | 'landing'
  | 'student-login'
  | 'register'
  | 'admin-login'
  | 'waiting'
  | 'student-dashboard'
  | 'admin-dashboard';
