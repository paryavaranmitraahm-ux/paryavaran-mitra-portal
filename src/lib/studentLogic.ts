import type {
  ApiResult,
  Proposal,
  ProposalSubmitPayload,
  Volunteer,
  WorkAnnouncement,
  WorkLogSubmitPayload,
  WorkSubmission,
} from '../types/portal';
import type { MockDatabase } from './mockDb';
import { MAX_WORK_PHOTOS } from './imageCompression';
import { normalizeEmail } from './validation';

/**
 * Pure domain mutations kept free of browser/localStorage dependencies so they
 * can be unit-tested deterministically and mirrored cleanly in Apps Script.
 */

export function recalculateVolunteerPendingHours(db: MockDatabase, volunteerEmail: string): void {
  const email = normalizeEmail(volunteerEmail);
  const volunteer = db.volunteers.find((v) => v.email === email);
  if (!volunteer) return;

  const pendingTotal = db.submissions
    .filter((s) => s.volunteerEmail === email && s.status === 'Pending')
    .reduce((sum, s) => sum + (Number.isFinite(s.claimedHours) ? s.claimedHours : 0), 0);

  volunteer.pendingHours = Math.round(pendingTotal * 100) / 100;
}

export function applyMarkNotificationsSeen(
  db: MockDatabase,
  volunteerEmail: string,
  nowIso: string,
): ApiResult<Volunteer> {
  const email = normalizeEmail(volunteerEmail);
  const volunteer = db.volunteers.find((v) => v.email === email);
  if (!volunteer) {
    return { ok: false, error: 'Volunteer account not found.' };
  }
  volunteer.lastSeenAt = nowIso;
  return { ok: true, data: volunteer };
}

export function applyJoinAnnouncement(
  db: MockDatabase,
  announcementId: string,
  volunteerEmail: string,
): ApiResult<WorkAnnouncement> {
  const email = normalizeEmail(volunteerEmail);
  const volunteer = db.volunteers.find((v) => v.email === email);
  if (!volunteer) {
    return { ok: false, error: 'Volunteer account not found.' };
  }
  if (volunteer.accountStatus !== 'Approved') {
    return { ok: false, error: 'Your account must be approved before joining drives.' };
  }

  const announcement = db.announcements.find((a) => a.id === announcementId);
  if (!announcement) {
    return { ok: false, error: 'Work announcement not found.' };
  }
  if (announcement.status !== 'Open') {
    return { ok: false, error: 'This drive is closed for new sign-ups.' };
  }
  if (announcement.joinedEmails.includes(email)) {
    return { ok: false, error: 'You have already joined this drive.' };
  }
  if (
    announcement.maxVolunteers !== null &&
    announcement.joinedEmails.length >= announcement.maxVolunteers
  ) {
    return { ok: false, error: 'This drive is already full.' };
  }

  announcement.joinedEmails.push(email);
  return { ok: true, data: announcement };
}

function validateWorkSubmissionCore(
  db: MockDatabase,
  payload: WorkLogSubmitPayload,
): string | null {
  if (!payload.workTitle.trim()) return 'Work title is required.';
  if (payload.whatDidYouDo.trim().length < 5) return 'Please describe what you did.';
  if (payload.howDidYouDoIt.trim().length < 5) return 'Please describe how you did it.';
  if (!payload.whereLocation.trim()) return 'Please specify the location of your work.';
  if (!payload.workDate.trim()) return 'Please select the date of work.';
  if (!payload.workTime.trim()) return 'Please enter the time of work.';
  if (!Number.isFinite(payload.claimedHours) || payload.claimedHours < 0.5 || payload.claimedHours > 24) {
    return 'Hours spent must be between 0.5 and 24.';
  }
  if (!Number.isFinite(payload.peopleReached) || payload.peopleReached < 0) {
    return 'People reached must be 0 or greater.';
  }
  if (payload.photos.length > MAX_WORK_PHOTOS) {
    return `You can attach at most ${MAX_WORK_PHOTOS} photos per submission.`;
  }

  if (payload.announcementId) {
    const ann = db.announcements.find((a) => a.id === payload.announcementId);
    if (ann?.photoRequired && payload.photos.length === 0) {
      return 'At least 1 photo is required for this drive.';
    }
  }

  return null;
}

export function applySubmitWorkLog(
  db: MockDatabase,
  payload: WorkLogSubmitPayload,
  nowIso: string,
): ApiResult<WorkSubmission> {
  const email = normalizeEmail(payload.volunteerEmail);
  const volunteer = db.volunteers.find((v) => v.email === email);
  if (!volunteer || volunteer.accountStatus !== 'Approved') {
    return { ok: false, error: 'Only approved volunteers can submit work logs.' };
  }

  const err = validateWorkSubmissionCore(db, payload);
  if (err) {
    return { ok: false, error: err };
  }

  const maxNum = db.submissions.reduce((acc, s) => {
    const m = /^sub-(\d+)$/.exec(s.id);
    return m ? Math.max(acc, Number.parseInt(m[1], 10)) : acc;
  }, 0);

  const newSub: WorkSubmission = {
    id: `sub-${String(maxNum + 1).padStart(3, '0')}`,
    volunteerEmail: email,
    volunteerName: volunteer.fullName,
    announcementId: payload.announcementId,
    proposalId: payload.proposalId,
    workTitle: payload.workTitle.trim(),
    whatDidYouDo: payload.whatDidYouDo.trim(),
    howDidYouDoIt: payload.howDidYouDoIt.trim(),
    whereLocation: payload.whereLocation.trim(),
    workDate: payload.workDate.trim(),
    workTime: payload.workTime.trim(),
    claimedHours: Math.round(payload.claimedHours * 10) / 10,
    approvedHours: 0,
    coVolunteers: payload.coVolunteers.map((c) => c.trim()).filter(Boolean),
    peopleReached: Math.floor(payload.peopleReached),
    photos: payload.photos.slice(0, MAX_WORK_PHOTOS),
    status: 'Pending',
    adminNote: '',
    submittedAt: nowIso,
  };

  db.submissions.unshift(newSub);
  recalculateVolunteerPendingHours(db, email);
  return { ok: true, data: newSub };
}

export function applyResubmitWorkLog(
  db: MockDatabase,
  submissionId: string,
  payload: WorkLogSubmitPayload,
  nowIso: string,
): ApiResult<WorkSubmission> {
  const email = normalizeEmail(payload.volunteerEmail);
  const existing = db.submissions.find((s) => s.id === submissionId);
  if (!existing) {
    return { ok: false, error: 'Submission not found.' };
  }
  if (existing.volunteerEmail !== email) {
    return { ok: false, error: 'You can only resubmit your own work log.' };
  }
  if (existing.status !== 'Needs Revision') {
    return { ok: false, error: 'Only submissions marked Needs Revision can be edited and resubmitted.' };
  }

  const err = validateWorkSubmissionCore(db, payload);
  if (err) {
    return { ok: false, error: err };
  }

  existing.whatDidYouDo = payload.whatDidYouDo.trim();
  existing.howDidYouDoIt = payload.howDidYouDoIt.trim();
  existing.whereLocation = payload.whereLocation.trim();
  existing.workDate = payload.workDate.trim();
  existing.workTime = payload.workTime.trim();
  existing.claimedHours = Math.round(payload.claimedHours * 10) / 10;
  existing.coVolunteers = payload.coVolunteers.map((c) => c.trim()).filter(Boolean);
  existing.peopleReached = Math.floor(payload.peopleReached);
  existing.photos = payload.photos.slice(0, MAX_WORK_PHOTOS);
  existing.status = 'Pending';
  existing.adminNote = '';
  existing.submittedAt = nowIso;

  recalculateVolunteerPendingHours(db, email);
  return { ok: true, data: existing };
}

export function applySubmitProposal(
  db: MockDatabase,
  payload: ProposalSubmitPayload,
  nowIso: string,
): ApiResult<Proposal> {
  const email = normalizeEmail(payload.volunteerEmail);
  const volunteer = db.volunteers.find((v) => v.email === email);
  if (!volunteer || volunteer.accountStatus !== 'Approved') {
    return { ok: false, error: 'Only approved volunteers can submit proposals.' };
  }

  if (payload.title.trim().length < 3) {
    return { ok: false, error: 'Please enter a short proposal title (at least 3 characters).' };
  }
  if (!payload.domain.trim()) {
    return { ok: false, error: 'Please select a thrust area / domain.' };
  }
  if (payload.description.trim().length < 10) {
    return { ok: false, error: 'Please describe your proposal in at least 10 characters.' };
  }

  const maxNum = db.proposals.reduce((acc, p) => {
    const m = /^prop-(\d+)$/.exec(p.id);
    return m ? Math.max(acc, Number.parseInt(m[1], 10)) : acc;
  }, 0);

  const newProp: Proposal = {
    id: `prop-${String(maxNum + 1).padStart(3, '0')}`,
    volunteerEmail: email,
    volunteerName: volunteer.fullName,
    title: payload.title.trim(),
    domain: payload.domain.trim(),
    description: payload.description.trim(),
    status: 'Pending',
    adminComment: '',
    createdAt: nowIso,
  };

  db.proposals.unshift(newProp);
  return { ok: true, data: newProp };
}
