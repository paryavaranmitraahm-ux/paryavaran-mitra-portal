import { formatHours } from '../../lib/formatHours';
import { useState } from 'react';
import { Calendar, Camera, CheckCircle2, ClipboardPlus, Clock, MapPin, Users } from 'lucide-react';
import { formatShortDate } from '../../lib/notifications';
import type { WorkAnnouncement, WorkSubmission } from '../../types/portal';

type OpenWorkFilter = 'available' | 'joined' | 'closed';

interface StudentOpenWorkTabProps {
  volunteerEmail: string;
  announcements: WorkAnnouncement[];
  submissions: WorkSubmission[];
  unreadAnnouncementIds: string[];
  onRequestJoin: (announcement: WorkAnnouncement) => void;
  onSubmitWorkForAnnouncement: (announcement: WorkAnnouncement) => void;
}

export function StudentOpenWorkTab({
  volunteerEmail,
  announcements,
  submissions,
  unreadAnnouncementIds,
  onRequestJoin,
  onSubmitWorkForAnnouncement,
}: StudentOpenWorkTabProps) {
  const [filter, setFilter] = useState<OpenWorkFilter>('available');

  const availableList = announcements.filter((a) => a.status === 'Open');
  const joinedList = announcements.filter((a) => a.joinedEmails.includes(volunteerEmail));
  const closedList = announcements.filter((a) => a.status === 'Closed');

  const activeList =
    filter === 'available' ? availableList : filter === 'joined' ? joinedList : closedList;

  const tabs: Array<{ id: OpenWorkFilter; label: string; count: number }> = [
    { id: 'available', label: 'Available Open Work', count: availableList.length },
    { id: 'joined', label: 'My Joined Drives', count: joinedList.length },
    { id: 'closed', label: 'Closed', count: closedList.length },
  ];

  return (
    <div className="pm-enter space-y-6">
      <div className="border-b border-[#0F291E]/10 pb-5">
        <p className="pm-mono-label text-[#997035]">02 / Field Dispatch</p>
        <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#0F291E] sm:text-4xl">
          Open Work &amp; Field Drives
        </h1>
        <p className="mt-1.5 text-sm text-[#4A5D54]">
          Review upcoming announcements from Ma&apos;am, confirm availability to join, and submit
          completed work logs.
        </p>
      </div>

      {/* Underline-Accented Segmented Filter Bar */}
      <div
        role="tablist"
        aria-label="Filter announcements"
        className="flex flex-wrap gap-1 border-b border-[#0F291E]/12"
      >
        {tabs.map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab.id)}
              className={`relative min-h-[44px] whitespace-nowrap px-4 py-2.5 text-xs font-medium transition ${
                active
                  ? 'text-[#0F291E]'
                  : 'text-[#4A5D54] hover:text-[#0F291E]'
              }`}
            >
              <span>{tab.label}</span>
              <span className="ml-1.5 font-mono text-[10.5px] tabular-nums text-[#997035]">
                ({tab.count})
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

      {/* Announcements List */}
      {activeList.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#0F291E]/18 bg-[#FCFBF8] px-6 py-14 text-center">
          <p className="font-display text-xl text-[#0F291E]">No announcements in this view.</p>
          <p className="mt-1.5 text-xs text-[#4A5D54]">
            {filter === 'joined'
              ? 'Open the Available tab to join an upcoming field drive.'
              : 'Check back soon for new drives posted by Ma’am.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {activeList.map((ann) => {
            const isJoined = ann.joinedEmails.includes(volunteerEmail);
            const isNew = unreadAnnouncementIds.includes(ann.id);
            const filled = ann.joinedEmails.length;
            const isFull = ann.maxVolunteers !== null && filled >= ann.maxVolunteers;
            const isClosed = ann.status === 'Closed';
            const fillPct =
              ann.maxVolunteers !== null && ann.maxVolunteers > 0
                ? Math.min(100, Math.round((filled / ann.maxVolunteers) * 100))
                : 0;

            return (
              <article
                key={ann.id}
                className="rounded-3xl border border-[#0F291E]/10 bg-[#FCFBF8] p-5 transition hover:border-[#B88B4A]/45 sm:p-7"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      {isNew && (
                        <span className="rounded-full bg-[#0A1D15] px-2.5 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#E4C892]">
                          NEW
                        </span>
                      )}
                      {isClosed && (
                        <span className="rounded-full bg-[#EFECE3] px-2.5 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#4A5D54]">
                          Closed
                        </span>
                      )}
                      <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#4A5D54]">
                        {ann.expectedHours > 0
                          ? `Expected: ${formatHours(ann.expectedHours)}`
                          : 'Flexible Hours — Ma’am verifies'}
                        {' · '}
                        {ann.photoRequired ? '1–2 Photos Required' : 'Photos Optional'}
                      </span>
                    </div>

                    <h2 className="font-display text-2xl font-medium text-[#0F291E]">
                      {ann.title}
                    </h2>
                  </div>

                  {/* Volunteer Cap Indicator with Fill Bar */}
                  <div className="w-full shrink-0 rounded-xl sm:w-auto sm:min-w-[148px] border border-[#0F291E]/10 bg-[#F6F3EC] px-3.5 py-2.5">
                    <div
                      className={`inline-flex items-center gap-1.5 font-mono text-[10.5px] font-medium tabular-nums ${
                        isFull && !isJoined ? 'text-[#9A3412]' : 'text-[#0F291E]'
                      }`}
                    >
                      <Users className="h-3.5 w-3.5 text-[#997035]" aria-hidden="true" />
                      <span>
                        {ann.maxVolunteers !== null
                          ? isFull
                            ? `Full (${filled}/${ann.maxVolunteers})`
                            : `${filled} / ${ann.maxVolunteers} Spots Filled`
                          : 'Open to All'}
                      </span>
                    </div>
                    {ann.maxVolunteers !== null && (
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E2DDD0]">
                        <div
                          className={`h-full rounded-full ${isFull ? 'bg-[#9A3412]' : 'bg-[#0A1D15]'}`}
                          style={{ width: `${fillPct}%` }}
                        />
                      </div>
                    )}
                  </div>
                </div>

                <p className="mt-3.5 text-sm leading-relaxed text-[#2A4035]">{ann.description}</p>

                <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#4A5D54]">
                  <div className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-[#997035]" aria-hidden="true" />
                    <dt className="sr-only">Date</dt>
                    <dd>{formatShortDate(ann.date)}</dd>
                  </div>
                  <div className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-[#997035]" aria-hidden="true" />
                    <dt className="sr-only">Time</dt>
                    <dd>{ann.time}</dd>
                  </div>
                  <div className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#997035]" aria-hidden="true" />
                    <dt className="sr-only">Location</dt>
                    <dd>{ann.location}</dd>
                  </div>
                  <div className="inline-flex items-center gap-1.5">
                    <Camera className="h-3.5 w-3.5 shrink-0 text-[#997035]" aria-hidden="true" />
                    <dt className="sr-only">Photo requirement</dt>
                    <dd>{ann.photoRequired ? 'Photos required' : 'Photos optional'}</dd>
                  </div>
                </dl>

                {/* Action Row */}
                <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-[#0F291E]/10 pt-4">
                  {isJoined ? (
                    <>
                      <span className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#14532D]/20 bg-[#ECFDF5] px-4 py-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#14532D]">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Joined</span>
                      </span>
                {submissions.some((s) => s.announcementId === ann.id) ? (
                        <span className="text-xs font-medium text-[#4A5D54]">
                          Work submitted (
                          {submissions.find((s) => s.announcementId === ann.id)?.status}). See My
                          Work.
                        </span>
                      ) : (
                        <button
                        type="button"
                        onClick={() => onSubmitWorkForAnnouncement(ann)}
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#0A1D15] px-5 py-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#FCFBF8] transition hover:bg-[#17382A]"
                      >
                        <ClipboardPlus className="h-3.5 w-3.5 text-[#D6B072]" aria-hidden="true" />
                        <span>Submit Work Done</span>
                      </button>
                      )}
                    </>
                  ) : isClosed ? (
                    <span className="text-xs font-medium text-[#4A5D54]">
                      This drive has closed for sign-ups.
                    </span>
                  ) : isFull ? (
                    <button
                      type="button"
                      disabled
                      className="min-h-[44px] cursor-not-allowed rounded-full border border-[#0F291E]/12 bg-[#EFECE3] px-5 py-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#4A5D54]"
                    >
                      Volunteer Cap Reached
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onRequestJoin(ann)}
                      className="min-h-[44px] rounded-full bg-[#0A1D15] px-6 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#FCFBF8] transition hover:bg-[#17382A]"
                    >
                      Agree & Join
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
