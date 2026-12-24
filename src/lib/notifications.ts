import type { PinnedNotice, Volunteer, WorkAnnouncement } from '../types/portal';

export interface NotificationSummary {
  unreadAnnouncementIds: string[];
  hasUnreadNotice: boolean;
  totalUnreadCount: number;
}

function parseTimestamp(iso: string | null | undefined): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

/**
 * Computes unread announcements and pinned notice updates relative to volunteer.lastSeenAt.
 */
export function computeNotifications(
  volunteer: Pick<Volunteer, 'lastSeenAt'>,
  announcements: Pick<WorkAnnouncement, 'id' | 'status' | 'createdAt'>[],
  pinnedNotice: Pick<PinnedNotice, 'message' | 'updatedAt'> | null | undefined,
): NotificationSummary {
  const seenAt = parseTimestamp(volunteer.lastSeenAt);

  const unreadAnnouncementIds = announcements
    .filter((a) => a.status === 'Open' && parseTimestamp(a.createdAt) > seenAt)
    .map((a) => a.id);

  const hasUnreadNotice = Boolean(
    pinnedNotice?.message?.trim() && parseTimestamp(pinnedNotice.updatedAt) > seenAt,
  );

  return {
    unreadAnnouncementIds,
    hasUnreadNotice,
    totalUnreadCount: unreadAnnouncementIds.length + (hasUnreadNotice ? 1 : 0),
  };
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate) return '';
  const d = new Date(isoDate.length === 10 ? `${isoDate}T00:00:00` : isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatShortDateTime(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
