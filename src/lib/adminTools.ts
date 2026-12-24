import type {
  ApiResult,
  Volunteer,
  VolunteerGroup,
  VolunteerStatusUpdatePayload,
} from '../types/portal';

export interface ApprovalDraft {
  groupId: string; // '' = No Group Assigned
  targetHours: string;
  customEdited: boolean;
}

/**
 * Starts from what the student already has: nobody is put in a group by default,
 * and a group or personal target set while they were Pending is kept.
 */
export function initialApprovalDraft(volunteer: Volunteer): ApprovalDraft {
  const custom = volunteer.customTarget !== null;
  return {
    groupId: volunteer.groupId ?? '',
    targetHours: String(custom ? volunteer.customTarget : (volunteer.targetHours ?? 30)),
    customEdited: custom,
  };
}

export function draftForGroup(
  volunteer: Volunteer,
  groups: VolunteerGroup[],
  groupId: string,
): ApprovalDraft {
  const start = initialApprovalDraft(volunteer);
  const group = groups.find((g) => g.id === groupId);
  if (!group) return { ...start, groupId: '' };
  if (start.customEdited) return { ...start, groupId };
  return { groupId, targetHours: String(group.defaultTargetHours), customEdited: false };
}

export function approvalPayload(
  draft: ApprovalDraft,
  status: 'Approved' | 'Rejected',
): VolunteerStatusUpdatePayload {
  if (status === 'Rejected') return { status, customTarget: false };
  const parsed = Number.parseFloat(draft.targetHours);
  return {
    status,
    groupId: draft.groupId || null,
    targetHours: Number.isFinite(parsed) && parsed >= 0 ? parsed : 0,
    customTarget: draft.customEdited,
  };
}

/** Batch bar choice. A blank group or hours box leaves what each student already has. */
export function bulkDraft(
  volunteer: Volunteer,
  groups: VolunteerGroup[],
  groupId: string,
  hours: string,
): ApprovalDraft {
  const draft = groupId
    ? draftForGroup(volunteer, groups, groupId)
    : initialApprovalDraft(volunteer);
  return hours.trim() === '' ? draft : { ...draft, targetHours: hours.trim(), customEdited: true };
}

export function targetHoursProblem(hours: string): string | null {
  if (hours.trim() === '') return null;
  const value = Number(hours);
  return Number.isFinite(value) && value >= 0 && value <= 500
    ? null
    : 'Target hours must be a number between 0 and 500.';
}

export interface BulkResult {
  approved: number;
  failed: Array<{ email: string; name: string; error: string }>;
  notAttempted: number;
}

/**
 * Approves one student at a time: the backend locks per write. Stops if the
 * session ends, and keeps going past any other single failure.
 */
export async function bulkApprove(
  volunteers: Volunteer[],
  payloadFor: (volunteer: Volunteer) => VolunteerStatusUpdatePayload,
  update: (email: string, payload: VolunteerStatusUpdatePayload) => Promise<ApiResult<Volunteer>>,
  onProgress: (current: number, total: number) => void,
): Promise<BulkResult> {
  const result: BulkResult = { approved: 0, failed: [], notAttempted: 0 };
  for (let i = 0; i < volunteers.length; i += 1) {
    const volunteer = volunteers[i];
    onProgress(i + 1, volunteers.length);
    let res: ApiResult<Volunteer>;
    try {
      res = await update(volunteer.email, payloadFor(volunteer));
    } catch {
      res = { ok: false, error: 'Could not reach the server.' };
    }
    if (res.ok) {
      result.approved += 1;
      continue;
    }
    result.failed.push({
      email: volunteer.email,
      name: volunteer.fullName,
      error: res.error ?? 'Could not approve this student.',
    });
    if (res.code === 'AUTH') {
      result.notAttempted = volunteers.length - i - 1;
      break;
    }
  }
  return result;
}

const CSV_HEADER = [
  'Volunteer ID',
  'Full Name',
  'Email',
  'Phone',
  'College',
  'Roll Number',
  'Course/Year',
  'Group',
  'Verified Approved Hours',
  'Target Hours',
  'Status',
];

/** Quotes every cell; text that a spreadsheet would run as a formula gets a leading apostrophe. */
function csvCell(value: string | number): string {
  let text = String(value);
  if (typeof value === 'string' && /^\s*[=+\-@]|^[\t\r\n]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function volunteersToCsv(volunteers: Volunteer[], groups: VolunteerGroup[]): string {
  const groupName = new Map(groups.map((g) => [g.id, g.name]));
  const rows = volunteers.map((v) => [
    v.volunteerId,
    v.fullName,
    v.email,
    v.phone,
    v.college,
    v.collegeRollNumber,
    v.courseYear,
    v.groupId ? (groupName.get(v.groupId) ?? '') : 'Unassigned',
    v.approvedHours,
    v.targetHours,
    v.accountStatus,
  ]);
  return [CSV_HEADER, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
