import { formatHours } from '../../lib/formatHours';
import { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Edit3,
  MapPin,
  Users,
} from 'lucide-react';
import { formatShortDate } from '../../lib/notifications';
import type { SubmissionPhoto, SubmissionStatus, WorkSubmission } from '../../types/portal';

type MyWorkFilter = 'All' | SubmissionStatus;

interface StudentMyWorkTabProps {
  submissions: WorkSubmission[];
  onOpenLightbox: (photo: SubmissionPhoto, title: string) => void;
  onEditResubmit: (submission: WorkSubmission) => void;
}

const STATUS_STYLES: Record<
  SubmissionStatus,
  { label: string; className: string; borderAccent: string }
> = {
  Approved: {
    label: 'Approved',
    className: 'bg-[#ECFDF5] text-[#14532D] ring-1 ring-[#14532D]/15',
    borderAccent: 'border-l-[#14532D]',
  },
  Pending: {
    label: 'Pending Review',
    className: 'bg-[#EFECE3] text-[#2A4035]',
    borderAccent: 'border-l-[#B88B4A]',
  },
  'Needs Revision': {
    label: 'Needs Revision',
    className: 'bg-[#FDF6EC] text-[#9A3412] ring-1 ring-[#B45309]/30',
    borderAccent: 'border-l-[#9A3412]',
  },
};

export function StudentMyWorkTab({
  submissions,
  onOpenLightbox,
  onEditResubmit,
}: StudentMyWorkTabProps) {
  const [filter, setFilter] = useState<MyWorkFilter>('All');
  const [expandedIds, setExpandedIds] = useState<string[]>([]);

  const filters: Array<{ id: MyWorkFilter; label: string; count: number }> = [
    { id: 'All', label: 'All', count: submissions.length },
    {
      id: 'Approved',
      label: 'Approved',
      count: submissions.filter((s) => s.status === 'Approved').length,
    },
    {
      id: 'Pending',
      label: 'Pending',
      count: submissions.filter((s) => s.status === 'Pending').length,
    },
    {
      id: 'Needs Revision',
      label: 'Needs Revision',
      count: submissions.filter((s) => s.status === 'Needs Revision').length,
    },
  ];

  const visible =
    filter === 'All' ? submissions : submissions.filter((s) => s.status === filter);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <div className="pm-enter space-y-6">
      <div className="border-b border-[#0F291E]/10 pb-5">
        <p className="pm-mono-label text-[#997035]">03 / Service Ledger</p>
        <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#0F291E] sm:text-4xl">
          My Work History
        </h1>
        <p className="mt-1.5 text-sm text-[#4A5D54]">
          Track submitted field reports, verified hours, photos, and any revision requests from
          Ma&apos;am.
        </p>
      </div>

      {/* Underline-Accented Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter work submissions"
        className="flex flex-wrap gap-1 border-b border-[#0F291E]/12"
      >
        {filters.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(f.id)}
              className={`relative min-h-[44px] whitespace-nowrap px-4 py-2.5 text-xs font-medium transition ${
                active ? 'text-[#0F291E]' : 'text-[#4A5D54] hover:text-[#0F291E]'
              }`}
            >
              <span>{f.label}</span>
              <span className="ml-1.5 font-mono text-[10.5px] tabular-nums text-[#997035]">
                ({f.count})
              </span>
              {active && (
                <span
                  className="absolute bottom-[-1px] left-2 right-2 h-[2px] rounded-full bg-[#B88B4A]"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#0F291E]/18 bg-[#FCFBF8] px-6 py-14 text-center">
          <p className="font-display text-xl text-[#0F291E]">No work submissions here yet.</p>
          <p className="mt-1.5 text-xs text-[#4A5D54]">
            Completed drives and approved proposal logs you submit will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((sub) => {
            const statusMeta = STATUS_STYLES[sub.status];
            const isExpanded = expandedIds.includes(sub.id);
            const hoursAdjusted =
              sub.status === 'Approved' && sub.approvedHours !== sub.claimedHours;

            return (
              <article
                key={sub.id}
                className={`rounded-2xl border border-[#0F291E]/10 border-l-[3px] ${statusMeta.borderAccent} bg-[#FCFBF8] p-5 sm:p-6`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] ${statusMeta.className}`}
                    >
                      {sub.status === 'Approved' ? (
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      ) : sub.status === 'Needs Revision' ? (
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <Clock className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span>{statusMeta.label}</span>
                    </span>

                    <h2 className="font-display text-2xl font-medium text-[#0F291E]">
                      {sub.workTitle}
                    </h2>
                  </div>

                  {/* Hours Comparison Readout */}
                  <div className="rounded-xl border border-[#0F291E]/10 bg-[#F6F3EC] px-4 py-2.5 text-left sm:text-right">
                    {sub.status === 'Approved' ? (
                      <>
                        <p className="pm-mono-label text-[#4A5D54]">Approved Hours</p>
                        <p className="mt-1 font-mono text-base font-semibold tabular-nums text-[#14532D]">
                          {formatHours(sub.approvedHours)}
                          {hoursAdjusted && (
                            <span className="ml-1.5 text-xs font-normal text-[#4A5D54]">
                              (Claimed: {formatHours(sub.claimedHours)})
                            </span>
                          )}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="pm-mono-label text-[#4A5D54]">Claimed Hours</p>
                        <p className="mt-1 font-mono text-base font-semibold tabular-nums text-[#0F291E]">
                          {formatHours(sub.claimedHours)}
                        </p>
                      </>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-[#4A5D54]">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#997035]" aria-hidden="true" />
                    {formatShortDate(sub.workDate)} · {sub.workTime}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#997035]" aria-hidden="true" />
                    {sub.whereLocation}
                  </span>
                </div>

                {/* Admin Note */}
                {sub.adminNote && (
                  <div
                    className={`mt-4 rounded-xl px-4 py-3 text-xs leading-relaxed ${
                      sub.status === 'Needs Revision'
                        ? 'border border-[#B45309]/30 bg-[#FDF6EC] text-[#7C2D12]'
                        : 'border border-[#0F291E]/10 bg-[#F6F3EC] text-[#2A4035]'
                    }`}
                  >
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em]">
                      Ma&apos;am&apos;s note:{' '}
                    </span>
                    {sub.adminNote}
                  </div>
                )}

                {/* Photo Thumbnails */}
                {sub.photos.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-3">
                    {sub.photos.map((photo, idx) => (
                      <button
                        key={photo.fileId}
                        type="button"
                        onClick={() => onOpenLightbox(photo, sub.workTitle)}
                        className="group relative h-20 w-28 overflow-hidden rounded-xl border border-[#0F291E]/15 bg-[#EFECE3] transition hover:border-[#B88B4A] focus-visible:outline-2 sm:h-24 sm:w-36"
                        aria-label={`Open photo ${idx + 1} for ${sub.workTitle}`}
                      >
                        <img
                          src={photo.thumbnailUrl}
                          alt={`Field photo ${idx + 1} for ${sub.workTitle}`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </button>
                    ))}
                  </div>
                )}

                {/* Expandable Details */}
                {isExpanded && (
                  <dl className="mt-4 space-y-3 border-t border-[#0F291E]/10 pt-4 text-xs leading-relaxed text-[#2A4035]">
                    <div>
                      <dt className="pm-mono-label text-[#4A5D54]">What I did</dt>
                      <dd className="mt-1">{sub.whatDidYouDo}</dd>
                    </div>
                    <div>
                      <dt className="pm-mono-label text-[#4A5D54]">How I did it</dt>
                      <dd className="mt-1">{sub.howDidYouDoIt}</dd>
                    </div>
                    <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1">
                      <div className="inline-flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-[#997035]" aria-hidden="true" />
                        <dt className="font-semibold text-[#0F291E]">Co-volunteers:</dt>
                        <dd>{sub.coVolunteers.length > 0 ? sub.coVolunteers.join(', ') : 'Solo'}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-[#0F291E]">People reached: </dt>
                        <dd className="inline font-mono tabular-nums">{sub.peopleReached}</dd>
                      </div>
                    </div>
                  </dl>
                )}

                {/* Card Footer Actions */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#0F291E]/10 pt-3.5">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => toggleExpand(sub.id)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#0F291E] transition hover:text-[#997035]"
                  >
                    <span>{isExpanded ? 'Hide Details' : 'View Details'}</span>
                    {isExpanded ? (
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>

                  {sub.status === 'Needs Revision' && (
                    <button
                      type="button"
                      onClick={() => onEditResubmit(sub)}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#9A3412] px-5 py-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#FCFBF8] transition hover:bg-[#7C2D12]"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit & Resubmit</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
