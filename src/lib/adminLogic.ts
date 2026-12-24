import type {
  AnnouncementPayload,
  AnnouncementStatus,
  ApiResult,
  DriveStorageStats,
  GroupPayload,
  PinnedNotice,
  Proposal,
  ReviewProposalPayload,
  ReviewSubmissionPayload,
  Volunteer,
  VolunteerGroup,
  VolunteerStatusUpdatePayload,
  VolunteerTargetHoursPayload,
  WorkAnnouncement,
  WorkSubmission,
} from '../types/portal';
import type { MockDatabase } from './mockDb';
import { recalculateVolunteerPendingHours } from './studentLogic';
import { normalizeEmail } from './validation';

const GIB = 1024 ** 3;
export const DRIVE_LIMIT_BYTES = 15 * GIB;
export const LOW_STORAGE_THRESHOLD_BYTES = 5_000_000_000;
export const MOCK_HEALTHY_USED_BYTES = 4_200_000_000;
export const MOCK_LOW_STORAGE_USED_BYTES = 11_400_000_000;

export function formatBytesToGb(bytes: number): string {
  const gb = Math.max(0, bytes) / GIB;
  return `${gb.toFixed(1)} GB`;
}

export function computeDriveStorageStats(
  usedBytes: number,
  limitBytes = DRIVE_LIMIT_BYTES,
  existing?: Partial<DriveStorageStats>,
): DriveStorageStats {
  const safeUsed = Math.max(0, usedBytes);
  const safeLimit = Math.max(1, limitBytes);
  const remainingBytes = Math.max(0, safeLimit - safeUsed);
  return {
    usedBytes: safeUsed,
    limitBytes: safeLimit,
    remainingBytes,
    lowStorageAlert: remainingBytes < LOW_STORAGE_THRESHOLD_BYTES,
    sheetUrl: existing?.sheetUrl ?? 'https://docs.google.com/spreadsheets/',
    submissionsFolderUrl:
      existing?.submissionsFolderUrl ?? 'https://drive.google.com/drive/folders/',
    highlightsFolderUrl:
      existing?.highlightsFolderUrl ?? 'https://drive.google.com/drive/folders/',
  };
}

export function generateRandomPin(): string {
  const num = Math.floor(Math.random() * 10000);
  return String(num).padStart(4, '0');
}

function roundHours(value: number): number {
  return Math.round(value * 100) / 100;
}

function validateNonNegativeHours(value: number, label: string): string | null {
  if (!Number.isFinite(value) || value < 0 || value > 500) {
    return `${label} must be a valid number between 0 and 500.`;
  }
  return null;
}

export function applyUpdateVolunteerStatus(
  db: MockDatabase,
  rawEmail: string,
  payload: VolunteerStatusUpdatePayload,
): ApiResult<Volunteer> {
  const email = normalizeEmail(rawEmail);
  const volunteer = db.volunteers.find((v) => v.email === email);
  if (!volunteer) {
    return { ok: false, error: 'Volunteer account not found.' };
  }

  volunteer.accountStatus = payload.status;

  if (payload.groupId !== undefined) {
    if (payload.groupId === null || payload.groupId === '') {
      volunteer.groupId = null;
    } else {
      const group = db.groups.find((g) => g.id === payload.groupId);
      if (!group) {
        return { ok: false, error: 'Selected volunteer group was not found.' };
      }
      volunteer.groupId = group.id;
    }
  }

  if (payload.status === 'Approved') {
    const selectedGroup = db.groups.find((g) => g.id === volunteer.groupId) ?? null;

    if (payload.customTarget) {
      const hours = payload.targetHours ?? volunteer.targetHours;
      const err = validateNonNegativeHours(hours, 'Target hours');
      if (err) return { ok: false, error: err };
      volunteer.customTarget = roundHours(hours);
      volunteer.targetHours = roundHours(hours);
    } else if (selectedGroup) {
      volunteer.customTarget = null;
      volunteer.targetHours = selectedGroup.defaultTargetHours;
    } else if (payload.targetHours !== undefined) {
      const err = validateNonNegativeHours(payload.targetHours, 'Target hours');
      if (err) return { ok: false, error: err };
      volunteer.customTarget = null;
      volunteer.targetHours = roundHours(payload.targetHours);
    }
  }

  return { ok: true, data: volunteer };
}

export function applyReviewSubmission(
  db: MockDatabase,
  submissionId: string,
  payload: ReviewSubmissionPayload,
): ApiResult<WorkSubmission> {
  const submission = db.submissions.find((s) => s.id === submissionId);
  if (!submission) {
    return { ok: false, error: 'Work submission not found.' };
  }

  const volunteer = db.volunteers.find((v) => v.email === submission.volunteerEmail);
  const note = (payload.adminNote ?? '').trim();

  if (payload.decision === 'Needs Revision' && !note) {
    return {
      ok: false,
      error: 'Please enter a short note explaining what the student should revise.',
    };
  }

  const prevApprovedContribution =
    submission.status === 'Approved' ? submission.approvedHours : 0;

  if (payload.decision === 'Approved') {
    const nextHours =
      payload.approvedHours !== undefined ? payload.approvedHours : submission.claimedHours;
    const err = validateNonNegativeHours(nextHours, 'Approved hours');
    if (err) return { ok: false, error: err };

    const rounded = roundHours(nextHours);
    submission.status = 'Approved';
    submission.approvedHours = rounded;
    submission.adminNote = note;

    if (volunteer) {
      volunteer.approvedHours = Math.max(
        0,
        roundHours(volunteer.approvedHours + (rounded - prevApprovedContribution)),
      );
      recalculateVolunteerPendingHours(db, volunteer.email);
    }
  } else {
    submission.status = 'Needs Revision';
    submission.approvedHours = 0;
    submission.adminNote = note;

    if (volunteer) {
      volunteer.approvedHours = Math.max(
        0,
        roundHours(volunteer.approvedHours - prevApprovedContribution),
      );
      recalculateVolunteerPendingHours(db, volunteer.email);
    }
  }

  return { ok: true, data: submission };
}

export function applyToggleStarPhoto(
  db: MockDatabase,
  submissionId: string,
  photoIndex: number,
): ApiResult<WorkSubmission> {
  const submission = db.submissions.find((s) => s.id === submissionId);
  if (!submission) {
    return { ok: false, error: 'Work submission not found.' };
  }
  const photo = submission.photos[photoIndex];
  if (!photo) {
    return { ok: false, error: 'Photo not found on this submission.' };
  }
  photo.starred = !photo.starred;
  return { ok: true, data: submission };
}

export function applyReviewProposal(
  db: MockDatabase,
  proposalId: string,
  payload: ReviewProposalPayload,
): ApiResult<Proposal> {
  const proposal = db.proposals.find((p) => p.id === proposalId);
  if (!proposal) {
    return { ok: false, error: 'Proposal not found.' };
  }
  proposal.status = payload.decision;
  proposal.adminComment = (payload.adminComment ?? '').trim();
  return { ok: true, data: proposal };
}

function validateAnnouncementPayload(payload: AnnouncementPayload): string | null {
  if (payload.title.trim().length < 3) {
    return 'Please enter a drive title (at least 3 characters).';
  }
  if (!payload.date.trim()) {
    return 'Please select a date for this work drive.';
  }
  if (!payload.time.trim()) {
    return 'Please enter the drive timing.';
  }
  if (!payload.location.trim()) {
    return 'Please enter the drive location.';
  }
  if (payload.description.trim().length < 8) {
    return 'Please add brief instructions or description for students.';
  }
  if (payload.expectedHours !== null) {
    const err = validateNonNegativeHours(payload.expectedHours, 'Expected hours');
    if (err) return err;
  }
  if (payload.maxVolunteers !== null) {
    if (!Number.isInteger(payload.maxVolunteers) || payload.maxVolunteers < 1) {
      return 'Volunteer cap must be a whole number of at least 1 (or leave blank for unlimited).';
    }
  }
  return null;
}

export function applyCreateAnnouncement(
  db: MockDatabase,
  payload: AnnouncementPayload,
  nowIso: string,
): ApiResult<WorkAnnouncement> {
  const err = validateAnnouncementPayload(payload);
  if (err) return { ok: false, error: err };

  const maxNum = db.announcements.reduce((acc, a) => {
    const m = /^ann-(\d+)$/.exec(a.id);
    return m ? Math.max(acc, Number.parseInt(m[1], 10)) : acc;
  }, 0);

  const newAnn: WorkAnnouncement = {
    id: `ann-${String(maxNum + 1).padStart(3, '0')}`,
    title: payload.title.trim(),
    date: payload.date.trim(),
    time: payload.time.trim(),
    location: payload.location.trim(),
    description: payload.description.trim(),
    expectedHours: payload.expectedHours !== null ? roundHours(payload.expectedHours) : 0,
    maxVolunteers: payload.maxVolunteers,
    joinedEmails: [],
    photoRequired: payload.photoRequired,
    status: 'Open',
    createdAt: nowIso,
  };

  db.announcements.unshift(newAnn);
  return { ok: true, data: newAnn };
}

export function applyUpdateAnnouncement(
  db: MockDatabase,
  id: string,
  payload: AnnouncementPayload,
): ApiResult<WorkAnnouncement> {
  const announcement = db.announcements.find((a) => a.id === id);
  if (!announcement) {
    return { ok: false, error: 'Work announcement not found.' };
  }
  const err = validateAnnouncementPayload(payload);
  if (err) return { ok: false, error: err };

  announcement.title = payload.title.trim();
  announcement.date = payload.date.trim();
  announcement.time = payload.time.trim();
  announcement.location = payload.location.trim();
  announcement.description = payload.description.trim();
  announcement.expectedHours =
    payload.expectedHours !== null ? roundHours(payload.expectedHours) : 0;
  announcement.maxVolunteers = payload.maxVolunteers;
  announcement.photoRequired = payload.photoRequired;

  return { ok: true, data: announcement };
}

export function applyToggleAnnouncementStatus(
  db: MockDatabase,
  id: string,
  status: AnnouncementStatus,
): ApiResult<WorkAnnouncement> {
  const announcement = db.announcements.find((a) => a.id === id);
  if (!announcement) {
    return { ok: false, error: 'Work announcement not found.' };
  }
  announcement.status = status;
  return { ok: true, data: announcement };
}

function makeGroupId(db: MockDatabase, name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 28);
  const base = `grp-${slug || 'group'}`;
  if (!db.groups.some((g) => g.id === base)) return base;
  let counter = 2;
  while (db.groups.some((g) => g.id === `${base}-${counter}`)) counter += 1;
  return `${base}-${counter}`;
}

export function applyCreateGroup(
  db: MockDatabase,
  payload: GroupPayload,
): ApiResult<VolunteerGroup> {
  const name = payload.name.trim();
  if (name.length < 2) {
    return { ok: false, error: 'Please enter a group name (at least 2 characters).' };
  }
  if (db.groups.some((g) => g.name.toLowerCase() === name.toLowerCase())) {
    return { ok: false, error: 'A group with this name already exists.' };
  }
  const err = validateNonNegativeHours(payload.defaultTargetHours, 'Default target hours');
  if (err) return { ok: false, error: err };

  const newGroup: VolunteerGroup = {
    id: makeGroupId(db, name),
    name,
    defaultTargetHours: roundHours(payload.defaultTargetHours),
    description: payload.description.trim(),
  };

  db.groups.push(newGroup);
  return { ok: true, data: newGroup };
}

export function applyUpdateGroup(
  db: MockDatabase,
  groupId: string,
  payload: GroupPayload,
  options?: { applyToNonCustomMembers?: boolean },
): ApiResult<VolunteerGroup> {
  const group = db.groups.find((g) => g.id === groupId);
  if (!group) {
    return { ok: false, error: 'Volunteer group not found.' };
  }
  const name = payload.name.trim();
  if (name.length < 2) {
    return { ok: false, error: 'Please enter a group name (at least 2 characters).' };
  }
  if (
    db.groups.some((g) => g.id !== groupId && g.name.toLowerCase() === name.toLowerCase())
  ) {
    return { ok: false, error: 'Another group already uses this name.' };
  }
  const err = validateNonNegativeHours(payload.defaultTargetHours, 'Default target hours');
  if (err) return { ok: false, error: err };

  const rounded = roundHours(payload.defaultTargetHours);
  group.name = name;
  group.defaultTargetHours = rounded;
  group.description = payload.description.trim();

  if (options?.applyToNonCustomMembers) {
    for (const volunteer of db.volunteers) {
      if (volunteer.groupId === groupId && volunteer.customTarget === null) {
        volunteer.targetHours = rounded;
      }
    }
  }

  return { ok: true, data: group };
}

export function applyDeleteGroup(db: MockDatabase, groupId: string): ApiResult<null> {
  const idx = db.groups.findIndex((g) => g.id === groupId);
  if (idx === -1) {
    return { ok: false, error: 'Volunteer group not found.' };
  }
  db.groups.splice(idx, 1);
  for (const volunteer of db.volunteers) {
    if (volunteer.groupId === groupId) {
      volunteer.groupId = null;
    }
  }
  return { ok: true, data: null };
}

export function applyAssignVolunteersToGroup(
  db: MockDatabase,
  groupId: string,
  emails: string[],
): ApiResult<VolunteerGroup> {
  const group = db.groups.find((g) => g.id === groupId);
  if (!group) {
    return { ok: false, error: 'Volunteer group not found.' };
  }

  const desired = new Set(emails.map(normalizeEmail));
  for (const volunteer of db.volunteers) {
    const isSelected = desired.has(volunteer.email);
    if (isSelected) {
      volunteer.groupId = groupId;
      if (volunteer.customTarget === null) {
        volunteer.targetHours = group.defaultTargetHours;
      }
    } else if (volunteer.groupId === groupId) {
      volunteer.groupId = null;
    }
  }

  return { ok: true, data: group };
}

export function applyUpdateVolunteerTargetHours(
  db: MockDatabase,
  rawEmail: string,
  payload: VolunteerTargetHoursPayload,
): ApiResult<Volunteer> {
  const email = normalizeEmail(rawEmail);
  const volunteer = db.volunteers.find((v) => v.email === email);
  if (!volunteer) {
    return { ok: false, error: 'Volunteer account not found.' };
  }

  if (payload.groupId !== undefined) {
    if (payload.groupId === null || payload.groupId === '') {
      volunteer.groupId = null;
    } else {
      const group = db.groups.find((g) => g.id === payload.groupId);
      if (!group) return { ok: false, error: 'Selected group not found.' };
      volunteer.groupId = group.id;
    }
  }

  if (payload.customTarget) {
    const err = validateNonNegativeHours(payload.targetHours, 'Target hours');
    if (err) return { ok: false, error: err };
    const rounded = roundHours(payload.targetHours);
    volunteer.customTarget = rounded;
    volunteer.targetHours = rounded;
  } else {
    const group = db.groups.find((g) => g.id === volunteer.groupId) ?? null;
    volunteer.customTarget = null;
    if (group) {
      volunteer.targetHours = group.defaultTargetHours;
    } else {
      const err = validateNonNegativeHours(payload.targetHours, 'Target hours');
      if (err) return { ok: false, error: err };
      volunteer.targetHours = roundHours(payload.targetHours);
    }
  }

  return { ok: true, data: volunteer };
}

export function applyResetVolunteerPin(
  db: MockDatabase,
  rawEmail: string,
  forcedPin?: string,
): ApiResult<{ email: string; temporaryPin: string }> {
  const email = normalizeEmail(rawEmail);
  const volunteer = db.volunteers.find((v) => v.email === email);
  if (!volunteer) {
    return { ok: false, error: 'Volunteer account not found.' };
  }
  const pin = forcedPin ?? generateRandomPin();
  if (!/^\d{4}$/.test(pin)) {
    return { ok: false, error: 'Temporary PIN must be exactly 4 numeric digits.' };
  }
  db.pinByEmail[email] = pin;
  return { ok: true, data: { email, temporaryPin: pin } };
}

export function applyUpdatePinnedNotice(
  db: MockDatabase,
  message: string,
  nowIso: string,
): ApiResult<PinnedNotice> {
  const trimmed = message.trim();
  if (trimmed.length < 5) {
    return { ok: false, error: 'Please write a short notice (at least 5 characters).' };
  }
  db.pinnedNotice = {
    message: trimmed,
    updatedAt: nowIso,
  };
  return { ok: true, data: db.pinnedNotice };
}

export function applySetMockDriveLowStorage(
  db: MockDatabase,
  isLow: boolean,
): ApiResult<DriveStorageStats> {
  db.storageStats = computeDriveStorageStats(
    isLow ? MOCK_LOW_STORAGE_USED_BYTES : MOCK_HEALTHY_USED_BYTES,
    db.storageStats?.limitBytes ?? DRIVE_LIMIT_BYTES,
    db.storageStats,
  );
  return { ok: true, data: db.storageStats };
}
