import { STORAGE_KEYS } from '../config/branding';
import type {
  AdminBootstrapData,
  AnnouncementPayload,
  AnnouncementStatus,
  ApiResult,
  AuthSession,
  DriveStorageStats,
  GroupPayload,
  PinnedNotice,
  Proposal,
  ProposalSubmitPayload,
  ReviewProposalPayload,
  ReviewSubmissionPayload,
  StudentBootstrapData,
  StudentRegistrationPayload,
  Volunteer,
  VolunteerGroup,
  VolunteerStatusUpdatePayload,
  VolunteerTargetHoursPayload,
  WorkAnnouncement,
  WorkLogSubmitPayload,
  WorkSubmission,
} from '../types/portal';
import {
  applyAssignVolunteersToGroup,
  applyCreateAnnouncement,
  applyCreateGroup,
  applyDeleteGroup,
  applyResetVolunteerPin,
  applyReviewProposal,
  applyReviewSubmission,
  applySetMockDriveLowStorage,
  applyToggleAnnouncementStatus,
  applyToggleStarPhoto,
  applyUpdateAnnouncement,
  applyUpdateGroup,
  applyUpdatePinnedNotice,
  applyUpdateVolunteerStatus,
  applyUpdateVolunteerTargetHours,
} from './adminLogic';
import { loadMockDb, resetMockDb, saveMockDb } from './mockDb';
import {
  applyJoinAnnouncement,
  applyMarkNotificationsSeen,
  applyResubmitWorkLog,
  applySubmitProposal,
  applySubmitWorkLog,
  recalculateVolunteerPendingHours,
} from './studentLogic';
import {
  generateNextVolunteerId,
  isValidPin,
  normalizeEmail,
  normalizeIndianPhone,
  validateRegistrationPayload,
} from './validation';

/**
 * Live mode is on when VITE_APPS_SCRIPT_URL is set and VITE_USE_MOCK_API is not 'true'.
 * All UI modules communicate strictly through this async API module.
 */
type ApiEnv = { VITE_APPS_SCRIPT_URL?: string; VITE_USE_MOCK_API?: string };

let envOverride: ApiEnv | null = null;

export function setApiEnvForTesting(env: ApiEnv | null): void {
  envOverride = env;
}

function apiEnv(): ApiEnv {
  return (
    envOverride ?? {
      VITE_APPS_SCRIPT_URL: import.meta.env?.VITE_APPS_SCRIPT_URL,
      VITE_USE_MOCK_API: import.meta.env?.VITE_USE_MOCK_API,
    }
  );
}

export function isLiveBackendMode(): boolean {
  const env = apiEnv();
  return Boolean(env.VITE_APPS_SCRIPT_URL?.trim()) && env.VITE_USE_MOCK_API !== 'true';
}

let sessionExpiredHandler: (() => void) | null = null;

/** Called when the live backend rejects the current session. Returns an unsubscribe function. */
export function onSessionExpired(handler: () => void): () => void {
  sessionExpiredHandler = handler;
  return () => {
    if (sessionExpiredHandler === handler) sessionExpiredHandler = null;
  };
}

const REQUEST_TIMEOUT_MS = 90_000;
const MAX_BUSY_RETRIES = 2;
const BUSY_RETRY_DELAY_MS = 1200;

async function callApi<T>(action: string, payload: object): Promise<ApiResult<T>> {
  const url = apiEnv().VITE_APPS_SCRIPT_URL!.trim();
  const isRead = action.startsWith('get');
  const isSignIn = action === 'loginStudent' || action === 'loginAdmin' || action === 'registerStudent';
  const token = isSignIn ? '' : (loadSession()?.token ?? '');

  for (let attempt = 0; ; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    let result: ApiResult<T>;
    try {
      // text/plain keeps this a "simple" request: Apps Script cannot answer a CORS preflight.
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        redirect: 'follow',
        body: JSON.stringify({ action, token, payload }),
        signal: controller.signal,
      });
      const parsed = JSON.parse(await response.text()) as ApiResult<T>;
      if (typeof parsed?.ok !== 'boolean') throw new Error('Unexpected response shape');
      result = parsed;
    } catch {
      // Only reads are safe to repeat: a write may have reached the server before the failure.
      if (isRead && attempt === 0) continue;
      return {
        ok: false,
        // A login saves nothing, so the user can simply try again.
        error: isRead || action.startsWith('login')
          ? 'Could not reach the server. Please check your connection and try again.'
          : 'Could not confirm the server received this. Please refresh and check before trying again.',
      };
    } finally {
      clearTimeout(timer);
    }

    // BUSY means the server lock was never acquired, so nothing was written.
    if (result.code === 'BUSY' && attempt < MAX_BUSY_RETRIES) {
      await delay(BUSY_RETRY_DELAY_MS);
      continue;
    }
    // A late reply for an earlier session must not sign out a newer one.
    if (result.code === 'AUTH' && !isSignIn && (loadSession()?.token ?? '') === token) {
      saveSession(null);
      sessionExpiredHandler?.();
    }
    return result;
  }
}

async function signIn<T extends { session: AuthSession }>(
  action: string,
  payload: object,
): Promise<ApiResult<T>> {
  const result = await callApi<T>(action, payload);
  if (result.ok && result.data) saveSession(result.data.session);
  return result;
}

const MOCK_LATENCY_MS = 180;

function delay(ms = MOCK_LATENCY_MS): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function makeMockToken(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function saveSession(session: AuthSession | null): void {
  try {
    if (!session) {
      window.localStorage.removeItem(STORAGE_KEYS.session);
    } else {
      window.localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadSession(): AuthSession | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.session);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed?.role || !parsed?.email || !parsed?.token) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function loginStudent(
  rawEmail: string,
  pin: string,
): Promise<ApiResult<{ session: AuthSession; volunteer: Volunteer }>> {
  if (isLiveBackendMode()) return signIn('loginStudent', { email: normalizeEmail(rawEmail), pin });
  await delay();

  const email = normalizeEmail(rawEmail);
  const db = loadMockDb();
  const volunteer = db.volunteers.find((v) => v.email === email);

  if (!volunteer) {
    return {
      ok: false,
      error: 'No volunteer account found for this email ID. Please register first.',
    };
  }

  const expectedPin = db.pinByEmail[email];
  if (!isValidPin(pin) || expectedPin !== pin) {
    return {
      ok: false,
      error: "Incorrect 4-digit PIN. Forgot PIN? Contact Ma'am to reset it.",
    };
  }

  const session: AuthSession = {
    role: 'student',
    email: volunteer.email,
    displayName: volunteer.fullName,
    volunteerId: volunteer.volunteerId,
    accountStatus: volunteer.accountStatus,
    token: makeMockToken('stu'),
    signedInAt: new Date().toISOString(),
  };
  saveSession(session);
  return { ok: true, data: { session, volunteer } };
}

export async function registerStudent(
  payload: StudentRegistrationPayload,
): Promise<ApiResult<{ session: AuthSession; volunteer: Volunteer }>> {
  if (isLiveBackendMode()) return signIn('registerStudent', payload);
  await delay(240);

  const errors = validateRegistrationPayload(payload);
  const firstError = Object.values(errors)[0];
  if (firstError) {
    return { ok: false, error: firstError };
  }

  const email = normalizeEmail(payload.email);
  const db = loadMockDb();

  if (db.volunteers.some((v) => v.email === email)) {
    return {
      ok: false,
      error: 'This email ID is already registered. Please sign in using Student Login.',
    };
  }

  const now = new Date().toISOString();
  const volunteerId = generateNextVolunteerId(db.volunteers);
  const hasProposal =
    Boolean(payload.proposalTitle?.trim()) && Boolean(payload.proposalDescription?.trim());

  const newVolunteer: Volunteer = {
    volunteerId,
    email,
    fullName: payload.fullName.trim(),
    gender: payload.gender as Volunteer['gender'],
    phone: normalizeIndianPhone(payload.phone),
    emergencyContact: {
      name: payload.emergencyContactName.trim(),
      phone: normalizeIndianPhone(payload.emergencyContactPhone),
    },
    cityArea: payload.cityArea.trim(),
    college: payload.college.trim(),
    collegeRollNumber: payload.collegeRollNumber.trim().toUpperCase(),
    courseYear: payload.courseYear.trim(),
    skillsInterests: payload.skillsInterests,
    initialProposal: hasProposal
      ? {
          title: payload.proposalTitle!.trim(),
          description: payload.proposalDescription!.trim(),
        }
      : null,
    accountStatus: 'Pending',
    groupId: null,
    targetHours: 30,
    customTarget: null,
    approvedHours: 0,
    pendingHours: 0,
    lastSeenAt: now,
    createdAt: now,
  };

  db.volunteers.push(newVolunteer);
  db.pinByEmail[email] = payload.pin;

  if (hasProposal) {
    const newProposal: Proposal = {
      id: `prop-${String(db.proposals.length + 1).padStart(3, '0')}`,
      volunteerEmail: email,
      volunteerName: newVolunteer.fullName,
      title: payload.proposalTitle!.trim(),
      domain: 'General Volunteering',
      description: payload.proposalDescription!.trim(),
      status: 'Pending',
      adminComment: '',
      createdAt: now,
    };
    db.proposals.push(newProposal);
  }

  saveMockDb(db);

  const session: AuthSession = {
    role: 'student',
    email: newVolunteer.email,
    displayName: newVolunteer.fullName,
    volunteerId: newVolunteer.volunteerId,
    accountStatus: 'Pending',
    token: makeMockToken('stu'),
    signedInAt: now,
  };
  saveSession(session);
  return { ok: true, data: { session, volunteer: newVolunteer } };
}

export async function loginAdmin(
  passcode: string,
): Promise<ApiResult<{ session: AuthSession }>> {
  if (isLiveBackendMode()) return signIn('loginAdmin', { passcode });
  await delay();

  const db = loadMockDb();
  if (passcode.trim() !== db.adminPasscode) {
    return {
      ok: false,
      error: 'Incorrect admin passcode. Try again or use Demo Quick-Fill.',
    };
  }

  const session: AuthSession = {
    role: 'admin',
    email: 'paryavaranmitra@yahoo.com',
    displayName: "Admin (Ma'am)",
    token: makeMockToken('adm'),
    signedInAt: new Date().toISOString(),
  };
  saveSession(session);
  return { ok: true, data: { session } };
}

export async function logout(): Promise<ApiResult<null>> {
  saveSession(null);
  return { ok: true, data: null };
}

export async function getStudentProfileByEmail(
  email: string,
): Promise<ApiResult<Volunteer>> {
  if (isLiveBackendMode()) return callApi('getStudentProfileByEmail', { email });
  await delay(100);
  const db = loadMockDb();
  const volunteer = db.volunteers.find((v) => v.email === normalizeEmail(email));
  if (!volunteer) {
    return { ok: false, error: 'Volunteer record not found.', code: 'AUTH' };
  }
  return { ok: true, data: volunteer };
}

export async function getStudentBootstrap(
  email: string,
): Promise<ApiResult<StudentBootstrapData>> {
  if (isLiveBackendMode()) return callApi('getStudentBootstrap', { email });
  await delay(120);
  const db = loadMockDb();
  const normalized = normalizeEmail(email);
  const volunteer = db.volunteers.find((v) => v.email === normalized);
  if (!volunteer) {
    return { ok: false, error: 'Volunteer account not found.' };
  }
  if (volunteer.accountStatus !== 'Approved') {
    return { ok: false, error: 'Account is awaiting Orientation-Day approval.' };
  }
  recalculateVolunteerPendingHours(db, normalized);
  saveMockDb(db);
  const group = db.groups.find((g) => g.id === volunteer.groupId) ?? null;
  return {
    ok: true,
    data: {
      volunteer,
      group,
      pinnedNotice: db.pinnedNotice,
      announcements: [...db.announcements].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      submissions: db.submissions
        .filter((s) => s.volunteerEmail === normalized)
        .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)),
      proposals: db.proposals
        .filter((p) => p.volunteerEmail === normalized)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    },
  };
}

export async function getAdminBootstrap(): Promise<ApiResult<AdminBootstrapData>> {
  if (isLiveBackendMode()) return callApi('getAdminBootstrap', {});
  await delay(120);
  const db = loadMockDb();
  for (const volunteer of db.volunteers) {
    recalculateVolunteerPendingHours(db, volunteer.email);
  }
  saveMockDb(db);
  return {
    ok: true,
    data: {
      volunteers: [...db.volunteers].sort((a, b) => a.volunteerId.localeCompare(b.volunteerId)),
      groups: [...db.groups],
      announcements: [...db.announcements].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      submissions: [...db.submissions].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)),
      proposals: [...db.proposals].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      pinnedNotice: db.pinnedNotice,
      storageStats: db.storageStats,
    },
  };
}

export function resetDemoDatabase(): void {
  if (isLiveBackendMode()) return;
  resetMockDb();
  saveSession(null);
}

/* --------------------------------------------------------------------------
 * Phase 1.1 Student Dashboard Live Mock API Methods
 * -------------------------------------------------------------------------- */

export async function markNotificationsSeen(
  email: string,
): Promise<ApiResult<Volunteer>> {
  if (isLiveBackendMode()) return callApi('markNotificationsSeen', { email });
  await delay(90);
  const db = loadMockDb();
  const res = applyMarkNotificationsSeen(db, email, new Date().toISOString());
  if (res.ok) saveMockDb(db);
  return res;
}

export async function joinAnnouncement(
  announcementId: string,
  volunteerEmail: string,
): Promise<ApiResult<WorkAnnouncement>> {
  if (isLiveBackendMode()) return callApi('joinAnnouncement', { announcementId, volunteerEmail });
  await delay(140);
  const db = loadMockDb();
  const res = applyJoinAnnouncement(db, announcementId, volunteerEmail);
  if (res.ok) saveMockDb(db);
  return res;
}

export async function submitWorkLog(
  payload: WorkLogSubmitPayload,
): Promise<ApiResult<WorkSubmission>> {
  if (isLiveBackendMode()) return callApi('submitWorkLog', payload);
  await delay(180);
  const db = loadMockDb();
  const res = applySubmitWorkLog(db, payload, new Date().toISOString());
  if (res.ok) saveMockDb(db);
  return res;
}

export async function resubmitWorkLog(
  submissionId: string,
  payload: WorkLogSubmitPayload,
): Promise<ApiResult<WorkSubmission>> {
  if (isLiveBackendMode()) return callApi('resubmitWorkLog', { submissionId, payload });
  await delay(180);
  const db = loadMockDb();
  const res = applyResubmitWorkLog(db, submissionId, payload, new Date().toISOString());
  if (res.ok) saveMockDb(db);
  return res;
}

export async function submitProposal(
  payload: ProposalSubmitPayload,
): Promise<ApiResult<Proposal>> {
  if (isLiveBackendMode()) return callApi('submitProposal', payload);
  await delay(150);
  const db = loadMockDb();
  const res = applySubmitProposal(db, payload, new Date().toISOString());
  if (res.ok) saveMockDb(db);
  return res;
}

/* --------------------------------------------------------------------------
 * Phase 1.2 Ma'am Admin Dashboard Live Mock API Methods
 * -------------------------------------------------------------------------- */

export async function updateVolunteerStatus(
  email: string,
  payload: VolunteerStatusUpdatePayload,
): Promise<ApiResult<Volunteer>> {
  if (isLiveBackendMode()) return callApi('updateVolunteerStatus', { email, payload });
  await delay(150);
  const db = loadMockDb();
  const res = applyUpdateVolunteerStatus(db, email, payload);
  if (res.ok) saveMockDb(db);
  return res;
}

export async function reviewSubmission(
  submissionId: string,
  payload: ReviewSubmissionPayload,
): Promise<ApiResult<WorkSubmission>> {
  if (isLiveBackendMode()) return callApi('reviewSubmission', { submissionId, payload });
  await delay(160);
  const db = loadMockDb();
  const res = applyReviewSubmission(db, submissionId, payload);
  if (res.ok) saveMockDb(db);
  return res;
}

export async function toggleStarPhoto(
  submissionId: string,
  photoIndex: number,
): Promise<ApiResult<WorkSubmission>> {
  if (isLiveBackendMode()) return callApi('toggleStarPhoto', { submissionId, photoIndex });
  await delay(110);
  const db = loadMockDb();
  const res = applyToggleStarPhoto(db, submissionId, photoIndex);
  if (res.ok) saveMockDb(db);
  return res;
}

export async function reviewProposal(
  proposalId: string,
  payload: ReviewProposalPayload,
): Promise<ApiResult<Proposal>> {
  if (isLiveBackendMode()) return callApi('reviewProposal', { proposalId, payload });
  await delay(140);
  const db = loadMockDb();
  const res = applyReviewProposal(db, proposalId, payload);
  if (res.ok) saveMockDb(db);
  return res;
}

export async function createAnnouncement(
  payload: AnnouncementPayload,
): Promise<ApiResult<WorkAnnouncement>> {
  if (isLiveBackendMode()) return callApi('createAnnouncement', payload);
  await delay(160);
  const db = loadMockDb();
  const res = applyCreateAnnouncement(db, payload, new Date().toISOString());
  if (res.ok) saveMockDb(db);
  return res;
}

export async function updateAnnouncement(
  id: string,
  payload: AnnouncementPayload,
): Promise<ApiResult<WorkAnnouncement>> {
  if (isLiveBackendMode()) return callApi('updateAnnouncement', { id, payload });
  await delay(150);
  const db = loadMockDb();
  const res = applyUpdateAnnouncement(db, id, payload);
  if (res.ok) saveMockDb(db);
  return res;
}

export async function toggleAnnouncementStatus(
  id: string,
  status: AnnouncementStatus,
): Promise<ApiResult<WorkAnnouncement>> {
  if (isLiveBackendMode()) return callApi('toggleAnnouncementStatus', { id, status });
  await delay(120);
  const db = loadMockDb();
  const res = applyToggleAnnouncementStatus(db, id, status);
  if (res.ok) saveMockDb(db);
  return res;
}

export async function createGroup(
  payload: GroupPayload,
): Promise<ApiResult<VolunteerGroup>> {
  if (isLiveBackendMode()) return callApi('createGroup', payload);
  await delay(140);
  const db = loadMockDb();
  const res = applyCreateGroup(db, payload);
  if (res.ok) saveMockDb(db);
  return res;
}

export async function updateGroup(
  groupId: string,
  payload: GroupPayload,
  options?: { applyToNonCustomMembers?: boolean },
): Promise<ApiResult<VolunteerGroup>> {
  if (isLiveBackendMode()) return callApi('updateGroup', { groupId, payload, options });
  await delay(150);
  const db = loadMockDb();
  const res = applyUpdateGroup(db, groupId, payload, options);
  if (res.ok) saveMockDb(db);
  return res;
}

export async function deleteGroup(groupId: string): Promise<ApiResult<null>> {
  if (isLiveBackendMode()) return callApi('deleteGroup', { groupId });
  await delay(140);
  const db = loadMockDb();
  const res = applyDeleteGroup(db, groupId);
  if (res.ok) saveMockDb(db);
  return res;
}

export async function assignVolunteersToGroup(
  groupId: string,
  emails: string[],
): Promise<ApiResult<VolunteerGroup>> {
  if (isLiveBackendMode()) return callApi('assignVolunteersToGroup', { groupId, emails });
  await delay(150);
  const db = loadMockDb();
  const res = applyAssignVolunteersToGroup(db, groupId, emails);
  if (res.ok) saveMockDb(db);
  return res;
}

export async function updateVolunteerTargetHours(
  email: string,
  payload: VolunteerTargetHoursPayload,
): Promise<ApiResult<Volunteer>> {
  if (isLiveBackendMode()) return callApi('updateVolunteerTargetHours', { email, payload });
  await delay(140);
  const db = loadMockDb();
  const res = applyUpdateVolunteerTargetHours(db, email, payload);
  if (res.ok) saveMockDb(db);
  return res;
}

export async function resetVolunteerPin(
  email: string,
): Promise<ApiResult<{ email: string; temporaryPin: string }>> {
  if (isLiveBackendMode()) return callApi('resetVolunteerPin', { email });
  await delay(150);
  const db = loadMockDb();
  const res = applyResetVolunteerPin(db, email);
  if (res.ok) saveMockDb(db);
  return res;
}

export async function updatePinnedNotice(
  message: string,
): Promise<ApiResult<PinnedNotice>> {
  if (isLiveBackendMode()) return callApi('updatePinnedNotice', { message });
  await delay(140);
  const db = loadMockDb();
  const res = applyUpdatePinnedNotice(db, message, new Date().toISOString());
  if (res.ok) saveMockDb(db);
  return res;
}

export async function setMockDriveLowStorage(
  isLow: boolean,
): Promise<ApiResult<DriveStorageStats>> {
  if (isLiveBackendMode()) return { ok: false, error: 'Storage simulation is only available in Mock Mode.' };
  await delay(90);
  const db = loadMockDb();
  const res = applySetMockDriveLowStorage(db, isLow);
  if (res.ok) saveMockDb(db);
  return res;
}
