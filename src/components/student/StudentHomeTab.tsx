import { formatHours, hoursUnit } from '../../lib/formatHours';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Calendar,
  CheckCheck,
  ClipboardPlus,
  Loader2,
  MapPin,
  Pin,
} from 'lucide-react';
import { formatShortDate, formatShortDateTime, type NotificationSummary } from '../../lib/notifications';
import type {
  PinnedNotice,
  Volunteer,
  VolunteerGroup,
  WorkAnnouncement,
  WorkSubmission,
} from '../../types/portal';

interface StudentHomeTabProps {
  volunteer: Volunteer;
  group: VolunteerGroup | null;
  pinnedNotice: PinnedNotice;
  notifications: NotificationSummary;
  joinedOpenAnnouncements: WorkAnnouncement[];
  revisionSubmissions: WorkSubmission[];
  markingRead: boolean;
  onMarkRead: () => void;
  onGoToOpenWork: () => void;
  onOpenWorkFormForAnnouncement: (announcement: WorkAnnouncement) => void;
  onOpenResubmit: (submission: WorkSubmission) => void;
}

export function StudentHomeTab({
  volunteer,
  group,
  pinnedNotice,
  notifications,
  joinedOpenAnnouncements,
  revisionSubmissions,
  markingRead,
  onMarkRead,
  onGoToOpenWork,
  onOpenWorkFormForAnnouncement,
  onOpenResubmit,
}: StudentHomeTabProps) {
  const effectiveTarget = volunteer.customTarget ?? volunteer.targetHours;
  const hasTarget = effectiveTarget > 0;
  const progressPercent = hasTarget
    ? Math.min(100, Math.round((volunteer.approvedHours / effectiveTarget) * 100))
    : 0;
  const remainingHours = hasTarget
    ? Math.max(0, Math.round((effectiveTarget - volunteer.approvedHours) * 10) / 10)
    : 0;
  const targetSourceLabel =
    volunteer.customTarget !== null
      ? 'Custom Target'
      : group
        ? `Group Target · ${group.name}`
        : 'Volunteer Target';

  const newAnnouncementCount = notifications.unreadAnnouncementIds.length;

  return (
    <div className="pm-enter space-y-6">
      {/* Editorial Greeting */}
      <div className="border-b border-[#0F291E]/10 pb-5">
        <p className="pm-mono-label text-[#997035]">
          01 / Overview · {volunteer.volunteerId}
          {group ? ` · ${group.name}` : ''}
        </p>
        <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#0F291E] sm:text-4xl">
          Welcome, {volunteer.fullName}
        </h1>
        <p className="mt-1.5 text-sm text-[#4A5D54]">
          {volunteer.college} · {volunteer.courseYear}
        </p>
      </div>

      {/* Obsidian & Brass "New from Ma'am" Alert Strip */}
      {notifications.totalUnreadCount > 0 && (
        <section
          aria-label="New updates from Ma'am"
          className="rounded-2xl border border-[#D6B072]/40 bg-[#0A1D15] p-4 text-[#FCFBF8] shadow-md sm:p-5"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D6B072]/45 bg-[#10291F] text-[#D6B072]">
                <Bell className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="pm-mono-label text-[#D6B072]">New from Ma&apos;am</p>
                <p className="mt-1 text-sm leading-relaxed text-[#E4E7E4]">
                  {newAnnouncementCount > 0
                    ? `${newAnnouncementCount} new work announcement${newAnnouncementCount === 1 ? '' : 's'} posted`
                    : 'Updated pinned notice available'}
                  {newAnnouncementCount > 0 && notifications.hasUnreadNotice
                    ? ' and an updated pinned notice.'
                    : '.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onGoToOpenWork}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#D6B072] px-4 py-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#0A1D15] transition hover:bg-[#E4C892]"
              >
                <span>View Open Work</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={markingRead}
                onClick={onMarkRead}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#D6B072]/35 bg-[#10291F] px-4 py-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#FCFBF8] transition hover:border-[#D6B072] disabled:opacity-60"
              >
                {markingRead ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D6B072]" aria-hidden="true" />
                ) : (
                  <CheckCheck className="h-3.5 w-3.5 text-[#D6B072]" aria-hidden="true" />
                )}
                <span>Mark as Read</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Refined Terracotta Needs Revision Banner (Conditional) */}
      {revisionSubmissions.length > 0 && (
        <section
          aria-label="Work logs needing revision"
          className="space-y-3 rounded-2xl border border-[#B45309]/35 bg-[#FDF6EC] p-5"
        >
          <div className="flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#9A3412]">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {revisionSubmissions.length} Work Log{revisionSubmissions.length === 1 ? '' : 's'}{' '}
              Needs Revision
            </span>
          </div>

          <div className="space-y-2.5">
            {revisionSubmissions.map((sub) => (
              <div
                key={sub.id}
                className="flex flex-col gap-3 rounded-xl border border-[#B45309]/25 bg-[#FCFBF8] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-display text-lg font-medium text-[#0F291E]">{sub.workTitle}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#7C2D12]">
                    {sub.adminNote || 'Please review and resubmit with requested details.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenResubmit(sub)}
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-full bg-[#9A3412] px-5 py-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#FCFBF8] transition hover:bg-[#7C2D12]"
                >
                  Fix & Resubmit
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Signature Canopy Obsidian Service Hours Hero Card */}
      <section className="relative overflow-hidden rounded-3xl border border-[#D6B072]/30 bg-[#0A1D15] p-6 text-[#FCFBF8] shadow-xl sm:p-8">
        <svg
          viewBox="0 0 420 260"
          className="pointer-events-none absolute -right-12 -top-10 h-64 w-96 opacity-15"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="310" cy="110" r="140" stroke="#D6B072" strokeWidth="0.8" />
          <circle cx="310" cy="110" r="98" stroke="#D6B072" strokeWidth="0.7" strokeDasharray="3 6" />
          <circle cx="310" cy="110" r="56" stroke="#7EB892" strokeWidth="0.7" />
        </svg>

        <div className="relative flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="pm-mono-label text-[#D6B072]">
              {hasTarget ? targetSourceLabel : 'Verified Service Ledger'}
            </p>
            <div className="mt-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p className="font-display text-6xl font-normal tabular-nums leading-none text-[#FCFBF8] sm:text-7xl">
                {volunteer.approvedHours}
              </p>
              {hasTarget ? (
                <span className="font-display text-3xl font-normal tabular-nums text-[#95A59B]">
                  / {effectiveTarget}
                </span>
              ) : null}
              <span className="pm-mono-label ml-1 text-[#C9D2CB]">{hasTarget ? 'hrs' : hoursUnit(volunteer.approvedHours)} approved</span>
            </div>
          </div>

          <div className="rounded-2xl border border-[#D6B072]/28 bg-[#10291F]/90 px-5 py-3.5 text-left sm:text-right">
            <p className="pm-mono-label text-[#D6B072]">Pending Review</p>
            <p className="mt-1.5 font-mono text-2xl font-medium tabular-nums text-[#FCFBF8]">
              {formatHours(volunteer.pendingHours)}
            </p>
          </div>
        </div>

        {hasTarget && (
          <div className="relative mt-7 space-y-2.5">
            <div
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Approved volunteer hours progress"
              className="relative h-2.5 w-full overflow-hidden rounded-full bg-[#17382A]"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#2D6A4F] via-[#5BA37A] to-[#D6B072] transition-all duration-700 motion-reduce:transition-none"
                style={{ width: `${progressPercent}%` }}
              />
              {/* Precision scale ticks */}
              <div
                className="pointer-events-none absolute inset-0 flex justify-between px-[25%]"
                aria-hidden="true"
              >
                <span className="h-full w-px bg-[#0A1D15]/45" />
                <span className="h-full w-px bg-[#0A1D15]/45" />
                <span className="h-full w-px bg-[#0A1D15]/45" />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.1em]">
              <span className="tabular-nums text-[#E4C892]">{progressPercent}% completed</span>
              <span className="tabular-nums text-[#B4C1B8]">
                {remainingHours > 0
                  ? `${formatHours(remainingHours)} remaining to reach target`
                  : 'Target completed'}
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Editorial Pinned Notice Quote Card */}
      <section className="rounded-2xl border border-[#0F291E]/10 border-l-[3px] border-l-[#B88B4A] bg-[#FCFBF8] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Pin className="h-4 w-4 text-[#B88B4A]" aria-hidden="true" />
            <h2 className="font-display text-xl font-medium text-[#0F291E]">
              Pinned Notice from Ma&apos;am
            </h2>
            {notifications.hasUnreadNotice && (
              <span className="rounded-full bg-[#0A1D15] px-2.5 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#E4C892]">
                New
              </span>
            )}
          </div>
          <span className="font-mono text-[10.5px] tabular-nums text-[#4A5D54]">
            Updated {formatShortDateTime(pinnedNotice.updatedAt)}
          </span>
        </div>
        <p className="mt-3 font-display text-lg italic leading-relaxed text-[#2A4035]">
          &ldquo;{pinnedNotice.message}&rdquo;
        </p>
      </section>

      {/* Upcoming Joined Drives Snapshot */}
      <section className="rounded-3xl border border-[#0F291E]/10 bg-[#FCFBF8] p-5 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#0F291E]/10 pb-4">
          <div>
            <p className="pm-mono-label text-[#997035]">Field Schedule</p>
            <h2 className="mt-1 font-display text-2xl font-medium text-[#0F291E]">
              Upcoming Joined Drives
            </h2>
          </div>
          <button
            type="button"
            onClick={onGoToOpenWork}
            className="inline-flex min-h-[44px] items-center font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#0F291E] underline decoration-[#B88B4A] underline-offset-4 hover:text-[#997035]"
          >
            Browse all drives
          </button>
        </div>

        {joinedOpenAnnouncements.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-[#0F291E]/18 bg-[#F6F3EC] px-4 py-8 text-center">
            <p className="text-sm text-[#4A5D54]">You haven&apos;t joined any upcoming drives yet.</p>
            <button
              type="button"
              onClick={onGoToOpenWork}
              className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#0A1D15] px-5 py-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#FCFBF8] transition hover:bg-[#17382A]"
            >
              Explore Open Work
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#0F291E]/10">
            {joinedOpenAnnouncements.map((ann) => (
              <div
                key={ann.id}
                className="flex flex-col gap-3 py-4 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <p className="font-display text-xl font-medium text-[#0F291E]">{ann.title}</p>
                  <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#4A5D54]">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-[#997035]" aria-hidden="true" />
                      {formatShortDate(ann.date)} · {ann.time}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#997035]" aria-hidden="true" />
                      {ann.location}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenWorkFormForAnnouncement(ann)}
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full border border-[#0F291E]/18 bg-[#F6F3EC] px-4 py-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#0F291E] transition hover:border-[#B88B4A] hover:bg-white"
                >
                  <ClipboardPlus className="h-3.5 w-3.5 text-[#997035]" aria-hidden="true" />
                  <span>Log Completed Work</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
