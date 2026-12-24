import type { Volunteer } from '../types/portal';
import { getStudentProfileByEmail, markNotificationsSeen } from './api';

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
