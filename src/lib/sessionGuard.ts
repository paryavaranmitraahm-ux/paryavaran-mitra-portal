import type { Volunteer } from '../types/portal';
import { getStudentProfileByEmail, loadSession, markNotificationsSeen } from './api';

export type SavedStudentCheck =
  | { kind: 'valid'; volunteer: Volunteer }
  | { kind: 'signed-out' }
  | { kind: 'retry' };

/**
 * Verifies a saved student session at startup. Only an explicit auth failure ends
 * the session; network errors, timeouts, BUSY and server faults can be retried.
 */
export async function checkSavedStudent(email: string): Promise<SavedStudentCheck> {
  const res = await getStudentProfileByEmail(email);
  if (res.ok && res.data) return { kind: 'valid', volunteer: res.data };
  if (res.code === 'AUTH' || res.code === 'FORBIDDEN') return { kind: 'signed-out' };
  return { kind: 'retry' };
}

/** False once this student has signed out, or someone else has signed in. */
export function isStillSignedIn(email: string): boolean {
  const session = loadSession();
  return session?.role === 'student' && session.email === email;
}

/** Marks updates as read, surfacing a failure instead of swallowing it. */
export async function markReadOrReport(
  email: string,
  onSuccess: () => Promise<void>,
  showToast: (message: string) => void,
): Promise<void> {
  const res = await markNotificationsSeen(email);
  if (!res.ok) {
    showToast(res.error ?? 'Could not mark updates as read.');
    return;
  }
  await onSuccess();
  showToast('All updates marked as read.');
}

export const STILL_PENDING_MESSAGE =
  "Still pending — Ma'am hasn't approved your account yet. Please check again after Orientation.";

/** What to tell a waiting student after a check; null when the screen itself will change. */
export function approvalFeedback(check: SavedStudentCheck): string | null {
  if (check.kind === 'retry') return 'Could not check just now. Please check your connection and try again.';
  if (check.kind === 'valid' && check.volunteer.accountStatus === 'Pending') return STILL_PENDING_MESSAGE;
  return null;
}
