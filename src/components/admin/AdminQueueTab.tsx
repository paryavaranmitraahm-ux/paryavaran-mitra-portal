import { formatHours } from '../../lib/formatHours';
import { useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Lightbulb,
  Loader2,
  MapPin,
  Star,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import {
  approvalPayload,
  bulkDraft,
  draftForGroup,
  initialApprovalDraft,
  targetHoursProblem,
  type BulkResult,
} from '../../lib/adminTools';
import { formatShortDate } from '../../lib/notifications';
import type {
  Proposal,
  ReviewProposalPayload,
  ReviewSubmissionPayload,
  SubmissionPhoto,
  Volunteer,
  VolunteerGroup,
  VolunteerStatusUpdatePayload,
  WorkAnnouncement,
  WorkSubmission,
} from '../../types/portal';

type QueueSubTab = 'reviews' | 'registrations' | 'proposals';

interface AdminQueueTabProps {
  volunteers: Volunteer[];
  groups: VolunteerGroup[];
  announcements: WorkAnnouncement[];
  submissions: WorkSubmission[];
  proposals: Proposal[];
  onReviewSubmission: (id: string, payload: ReviewSubmissionPayload) => Promise<boolean>;
  onToggleStarPhoto: (submissionId: string, photoIndex: number) => Promise<void>;
  onUpdateVolunteerStatus: (email: string, payload: VolunteerStatusUpdatePayload) => Promise<void>;
  onBulkApprove: (
    volunteers: Volunteer[],
    payloadFor: (volunteer: Volunteer) => VolunteerStatusUpdatePayload,
    onProgress: (current: number, total: number) => void,
  ) => Promise<BulkResult>;
  onReviewProposal: (id: string, payload: ReviewProposalPayload) => Promise<void>;
  onOpenLightbox: (photo: SubmissionPhoto, title: string, submissionId: string, photoIndex: number) => void;
  busyKey: string | null;
}

function getAnnouncementTitle(announcements: WorkAnnouncement[], id: string | null): string | null {
  if (!id) return null;
  return announcements.find((a) => a.id === id)?.title ?? null;
}

function getAnnouncementExpectedHours(announcements: WorkAnnouncement[], id: string | null): number | null {
  if (!id) return null;
  const ann = announcements.find((a) => a.id === id);
  return ann && ann.expectedHours > 0 ? ann.expectedHours : null;
}

function getProposalTitle(proposals: Proposal[], id: string | null): string | null {
  if (!id) return null;
  return proposals.find((p) => p.id === id)?.title ?? null;
}

export function AdminQueueTab({
  volunteers,
  groups,
  announcements,
  submissions,
  proposals,
  onReviewSubmission,
  onToggleStarPhoto,
  onUpdateVolunteerStatus,
  onBulkApprove,
  onReviewProposal,
  onOpenLightbox,
  busyKey,
}: AdminQueueTabProps) {
  const locked = busyKey !== null;
  const [subTab, setSubTab] = useState<QueueSubTab>('reviews');
  const [showProposalHistory, setShowProposalHistory] = useState(false);

  const [reviewDrafts, setReviewDrafts] = useState<
    Record<string, { approvedHours: string; adminNote: string; error?: string; busy?: boolean }>
  >({});

  const [approvalDrafts, setApprovalDrafts] = useState<
    Record<string, { groupId: string; targetHours: string; customEdited: boolean; busy?: boolean }>
  >({});

  const [confirmReject, setConfirmReject] = useState<string | null>(null);

  const [proposalDrafts, setProposalDrafts] = useState<
    Record<string, { comment: string; busy?: boolean }>
  >({});

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkGroupId, setBulkGroupId] = useState('');
  const [bulkHours, setBulkHours] = useState('');
  const [bulkConfirm, setBulkConfirm] = useState(false);
  const [bulkProgress, setBulkProgress] = useState<{ current: number; total: number } | null>(null);
  const [bulkSummary, setBulkSummary] = useState<BulkResult | null>(null);

  const pendingSubmissions = submissions.filter((s) => s.status === 'Pending');
  const pendingRegistrations = volunteers.filter((v) => v.accountStatus === 'Pending');
  const pendingProposals = proposals.filter((p) => p.status === 'Pending');
  const historyProposals = proposals.filter((p) => p.status !== 'Pending');
  const activeOpenDrives = announcements.filter((a) => a.status === 'Open').length;
  const totalVerifiedHours = Math.round(
    volunteers.reduce((sum, v) => sum + v.approvedHours, 0) * 100,
  ) / 100;

  const volunteerByEmail = new Map(volunteers.map((v) => [v.email, v]));

  const getReviewDraft = (sub: WorkSubmission) => {
    return (
      reviewDrafts[sub.id] ?? {
        approvedHours: String(sub.claimedHours),
        adminNote: sub.adminNote || '',
      }
    );
  };

  const setReviewDraft = (
    id: string,
    patch: Partial<{ approvedHours: string; adminNote: string; error?: string; busy?: boolean }>,
    sub: WorkSubmission,
  ) => {
    setReviewDrafts((prev) => ({
      ...prev,
      [id]: {
        ...(prev[id] ?? { approvedHours: String(sub.claimedHours), adminNote: sub.adminNote || '' }),
        ...patch,
      },
    }));
  };

  const handleSubmissionDecision = async (
    sub: WorkSubmission,
    decision: 'Approved' | 'Needs Revision',
  ) => {
    const draft = getReviewDraft(sub);
    if (decision === 'Needs Revision' && !draft.adminNote.trim()) {
      setReviewDraft(
        sub.id,
        { error: 'Please add a note explaining what the student should revise.' },
        sub,
      );
      return;
    }
    const parsedHours = Number.parseFloat(draft.approvedHours);
    if (decision === 'Approved' && (!Number.isFinite(parsedHours) || parsedHours < 0)) {
      setReviewDraft(
        sub.id,
        { error: 'Approved hours must be a valid number (0 or greater).' },
        sub,
      );
      return;
    }

    setReviewDraft(sub.id, { busy: true, error: undefined }, sub);
    const saved = await onReviewSubmission(sub.id, {
      decision,
      approvedHours: decision === 'Approved' ? parsedHours : undefined,
      adminNote: draft.adminNote.trim(),
    });
    if (!saved) return setReviewDraft(sub.id, { busy: false }, sub);
    // Forget the draft, so a resubmitted log starts from its new hours.
    setReviewDrafts(({ [sub.id]: _done, ...rest }) => rest);
  };

  const getApprovalDraft = (vol: Volunteer) => {
    return approvalDrafts[vol.email] ?? initialApprovalDraft(vol);
  };

  const selectedRegistrations = pendingRegistrations.filter((v) => selected.has(v.email));
  const bulkHoursError = targetHoursProblem(bulkHours);
  const bulkBusy = bulkProgress !== null;

  const toggleSelected = (email: string) => {
    setBulkConfirm(false);
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(email)) next.add(email);
      return next;
    });
  };

  const handleBulkApprove = async () => {
    if (bulkHoursError || selectedRegistrations.length === 0) return;
    setBulkConfirm(false);
    setBulkSummary(null);
    setBulkProgress({ current: 1, total: selectedRegistrations.length });
    const result = await onBulkApprove(
      selectedRegistrations,
      (vol) => approvalPayload(bulkDraft(vol, groups, bulkGroupId, bulkHours), 'Approved'),
      (current, total) => setBulkProgress({ current, total }),
    );
    setBulkProgress(null);
    setBulkSummary(result);
    setSelected(new Set(result.failed.map((f) => f.email)));
  };

  const handleApproveVolunteer = async (vol: Volunteer, status: 'Approved' | 'Rejected') => {
    const draft = getApprovalDraft(vol);
    setApprovalDrafts((prev) => ({
      ...prev,
      [vol.email]: { ...draft, busy: true },
    }));

    await onUpdateVolunteerStatus(vol.email, approvalPayload(draft, status));
    setApprovalDrafts((prev) => ({
      ...prev,
      [vol.email]: { ...draft, busy: false },
    }));
  };

  const handleProposalAction = async (
    prop: Proposal,
    decision: 'Approved' | 'Rejected',
  ) => {
    const comment = proposalDrafts[prop.id]?.comment ?? '';
    setProposalDrafts((prev) => ({
      ...prev,
      [prop.id]: { comment, busy: true },
    }));
    await onReviewProposal(prop.id, { decision, adminComment: comment.trim() });
    setProposalDrafts((prev) => ({
      ...prev,
      [prop.id]: { comment: '', busy: false },
    }));
  };

  const subTabs: Array<{
    id: QueueSubTab;
    index: string;
    label: string;
    count: number;
    icon: typeof ClipboardCheck;
  }> = [
    { id: 'reviews', index: '01', label: 'Work Reviews', count: pendingSubmissions.length, icon: ClipboardCheck },
    { id: 'registrations', index: '02', label: 'New Registrations', count: pendingRegistrations.length, icon: UserPlus },
    { id: 'proposals', index: '03', label: 'Proposals', count: pendingProposals.length, icon: Lightbulb },
  ];

  return (
    <div className="pm-enter space-y-7">
      <div className="border-b border-[#0F291E]/10 pb-5">
        <p className="pm-mono-label text-[#997035]">01 / Coordinator Daily Action Hub</p>
        <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#0F291E] sm:text-4xl">
          Review Queue
        </h1>
        <p className="mt-1.5 text-sm text-[#4A5D54]">
          Approve field work hours, verify Orientation-Day student registrations, and respond to
          volunteer proposals.
        </p>
      </div>

      {/* Hairline-Divided 4-Column Architectural KPI Band */}
      <div className="grid grid-cols-2 divide-y divide-[#0F291E]/10 overflow-hidden rounded-3xl border border-[#0F291E]/10 bg-[#FCFBF8] xl:grid-cols-4 xl:divide-x xl:divide-y-0">
        <div className="flex flex-col justify-between p-5 sm:p-6">
          <p className="pm-mono-label text-[#4A5D54]">Pending Reviews</p>
          <p className="mt-3 font-display text-4xl font-normal leading-none text-[#9A3412] sm:text-5xl">
            {pendingSubmissions.length}
          </p>
        </div>
        <div className="flex flex-col justify-between border-l border-[#0F291E]/10 p-5 sm:p-6 xl:border-l-0">
          <p className="pm-mono-label text-[#4A5D54]">Pending Orientation</p>
          <p className="mt-3 font-display text-4xl font-normal leading-none text-[#997035] sm:text-5xl">
            {pendingRegistrations.length}
          </p>
        </div>
        <div className="flex flex-col justify-between p-5 sm:p-6">
          <p className="pm-mono-label text-[#4A5D54]">Active Open Drives</p>
          <p className="mt-3 font-display text-4xl font-normal leading-none text-[#0F291E] sm:text-5xl">
            {activeOpenDrives}
          </p>
        </div>
        <div className="flex flex-col justify-between border-l border-[#0F291E]/10 p-5 sm:p-6 xl:border-l-0">
          <p className="pm-mono-label text-[#4A5D54]">Verified Total Hours</p>
          <p className="mt-3 font-display text-4xl font-normal leading-none text-[#14532D] sm:text-5xl">
            {totalVerifiedHours}
          </p>
        </div>
      </div>

      {/* Underline-Accented Segmented Queue Sub-Tabs */}
      <div
        role="tablist"
        aria-label="Queue sections"
        className="flex gap-1 overflow-x-auto overflow-y-hidden whitespace-nowrap border-b border-[#0F291E]/12 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {subTabs.map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(t.id)}
              className={`relative inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 whitespace-nowrap px-3 py-2.5 text-xs font-medium transition sm:flex-none sm:px-5 ${
                active ? 'text-[#0F291E]' : 'text-[#4A5D54] hover:text-[#0F291E]'
              }`}
            >
              <span className="hidden font-mono text-[10px] text-[#997035] sm:inline">{t.index}</span>
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.label}</span>
              <span
                className={`inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                  t.count > 0 ? 'bg-[#0A1D15] text-[#E4C892]' : 'bg-[#EFECE3] text-[#4A5D54]'
                }`}
              >
                {t.count}
              </span>
              {active && (
                <span
                  className="absolute bottom-0 left-2 right-2 h-[2px] rounded-full bg-[#B88B4A]"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* 1. Work Reviews Sub-Tab — Two-Zone Decision Layout */}
      {subTab === 'reviews' && (
        <div className="space-y-5">
          {pendingSubmissions.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#0F291E]/18 bg-[#FCFBF8] px-6 py-14 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-[#14532D]" aria-hidden="true" />
              <p className="mt-3 font-display text-2xl font-medium text-[#0F291E]">All caught up!</p>
              <p className="mt-1 text-xs text-[#4A5D54]">
                No pending work logs are awaiting verification right now.
              </p>
            </div>
          ) : (
            pendingSubmissions.map((sub) => {
              const volunteer = volunteerByEmail.get(sub.volunteerEmail);
              const draft = getReviewDraft(sub);
              const linkedDriveTitle = getAnnouncementTitle(announcements, sub.announcementId);
              const expectedHrs = getAnnouncementExpectedHours(announcements, sub.announcementId);
              const linkedPropTitle = getProposalTitle(proposals, sub.proposalId);
              const otherLogs = sub.announcementId
                ? submissions.filter(
                    (o) =>
                      o.id !== sub.id &&
                      o.volunteerEmail === sub.volunteerEmail &&
                      o.announcementId === sub.announcementId,
                  )
                : [];
              const parsedDraftHrs = Number.parseFloat(draft.approvedHours);
              const isAdjusted =
                Number.isFinite(parsedDraftHrs) && parsedDraftHrs !== sub.claimedHours;

              return (
                <article
                  key={sub.id}
                  className="overflow-hidden rounded-3xl border border-[#0F291E]/12 bg-[#FCFBF8]"
                >
                  <div className="grid lg:grid-cols-12">
                    {/* Left Zone: Narrative & Evidence */}
                    <div className="space-y-4 p-5 sm:p-6 lg:col-span-8">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A5D54]">
                            <span className="font-semibold text-[#0F291E]">{sub.volunteerName}</span>
                            {volunteer && (
                              <span className="rounded-full bg-[#0A1D15] px-2 py-0.5 font-mono text-[10px] text-[#E4C892]">
                                {volunteer.volunteerId}
                              </span>
                            )}
                            {volunteer && <span>· {volunteer.college}</span>}
                          </div>
                          <h2 className="font-display text-2xl font-medium text-[#0F291E]">
                            {sub.workTitle}
                          </h2>
                          {(linkedDriveTitle || linkedPropTitle) && (
                            <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#997035]">
                              {linkedDriveTitle
                                ? `Linked Drive: ${linkedDriveTitle}`
                                : `Linked Proposal: ${linkedPropTitle}`}
                            </p>
                          )}
                        </div>

                        <div className="shrink-0 rounded-xl border border-[#0F291E]/10 bg-[#F6F3EC] px-4 py-2 text-right">
                          <p className="pm-mono-label text-[#4A5D54]">Claimed</p>
                          <p className="mt-0.5 font-display text-2xl font-medium tabular-nums text-[#0F291E]">
                            {formatHours(sub.claimedHours)}
                          </p>
                          {expectedHrs !== null && (
                            <p className="font-mono text-[10px] text-[#4A5D54]">
                              Expected: {formatHours(expectedHrs)}
                            </p>
                          )}
                        </div>
                      </div>

                      {otherLogs.length > 0 && (
                        <p
                          role="alert"
                          className="rounded-xl border border-[#B45309]/35 bg-[#FDF6EC] px-3.5 py-2.5 text-xs font-medium text-[#7C2D12]"
                        >
                          Check before approving: this student has {otherLogs.length} other log
                          {otherLogs.length > 1 ? 's' : ''} for this drive (
                          {otherLogs.map((o) => `${formatHours(o.claimedHours)}, ${o.status}`).join('; ')}).
                        </p>
                      )}

                      <dl className="flex flex-wrap gap-x-5 gap-y-2 border-y border-[#0F291E]/8 py-3 text-xs text-[#4A5D54]">
                        <div className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#997035]" aria-hidden="true" />
                          <dt className="sr-only">Date</dt>
                          <dd>{formatShortDate(sub.workDate)}</dd>
                        </div>
                        <div className="inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-[#997035]" aria-hidden="true" />
                          <dt className="sr-only">Time</dt>
                          <dd>{sub.workTime}</dd>
                        </div>
                        <div className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[#997035]" aria-hidden="true" />
                          <dt className="sr-only">Location</dt>
                          <dd>{sub.whereLocation}</dd>
                        </div>
                        <div className="inline-flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 text-[#997035]" aria-hidden="true" />
                          <dt className="sr-only">People Reached</dt>
                          <dd>{sub.peopleReached} people reached</dd>
                        </div>
                      </dl>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <p className="pm-mono-label text-[#4A5D54]">What they did</p>
                          <p className="mt-1.5 text-sm leading-relaxed text-[#2A4035]">
                            {sub.whatDidYouDo}
                          </p>
                        </div>
                        <div>
                          <p className="pm-mono-label text-[#4A5D54]">How they did it</p>
                          <p className="mt-1.5 text-sm leading-relaxed text-[#2A4035]">
                            {sub.howDidYouDoIt}
                          </p>
                        </div>
                        {sub.coVolunteers.length > 0 && (
                          <div className="sm:col-span-2">
                            <p className="pm-mono-label text-[#4A5D54]">Co-Volunteers</p>
                            <p className="mt-1 text-xs text-[#2A4035]">
                              {sub.coVolunteers.join(', ')}
                            </p>
                          </div>
                        )}
                      </div>

                      {sub.photos.length > 0 && (
                        <div>
                          <p className="pm-mono-label mb-2.5 text-[#4A5D54]">
                            Submitted Photos ({sub.photos.length})
                          </p>
                          <div className="flex flex-wrap gap-3">
                            {sub.photos.map((photo, idx) => (
                              <div
                                key={photo.fileId}
                                className="flex flex-col gap-1.5 rounded-2xl border border-[#0F291E]/10 bg-[#F6F3EC] p-2"
                              >
                                <button
                                  type="button"
                                  onClick={() => onOpenLightbox(photo, sub.workTitle, sub.id, idx)}
                                  className="group relative h-24 w-36 overflow-hidden rounded-xl border border-[#0F291E]/12 bg-white"
                                >
                                  <img
                                    src={photo.thumbnailUrl}
                                    alt={`${sub.workTitle} photo ${idx + 1}`}
                                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                  />
                                  {photo.starred && (
                                    <span className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#D6B072] text-[#0A1D15] shadow-xs">
                                      <Star className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true" />
                                    </span>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  disabled={locked}
                                  aria-busy={busyKey === `star:${sub.id}:${idx}`}
                                  onClick={() => onToggleStarPhoto(sub.id, idx)}
                                  className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-[0.08em] transition ${
                                    photo.starred
                                      ? 'bg-[#0A1D15] text-[#E4C892]'
                                      : 'border border-[#0F291E]/15 bg-white text-[#4A5D54] hover:border-[#B88B4A] hover:text-[#0F291E]'
                                  }`}
                                >
                                  {busyKey === `star:${sub.id}:${idx}` ? (
                                    <Loader2 className="h-3 w-3 shrink-0 animate-spin" aria-hidden="true" />
                                  ) : (
                                  <Star
                                    className="h-3 w-3 shrink-0"
                                    fill={photo.starred ? 'currentColor' : 'none'}
                                    aria-hidden="true"
                                  />
                                  )}
                                  <span>
                                    {busyKey === `star:${sub.id}:${idx}`
                                      ? 'Saving…'
                                      : photo.starred
                                        ? 'Starred · Keep'
                                        : 'Star / Keep Best'}
                                  </span>
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Right Zone: Warm-Stone Decision Panel */}
                    <div className="flex flex-col gap-5 border-t border-[#0F291E]/10 bg-[#EFECE3]/65 p-5 sm:p-6 lg:col-span-4 lg:border-l lg:border-t-0">
                      <div className="space-y-4">
                        <p className="pm-mono-label text-[#997035]">Decision Panel</p>

                        <div>
                          <label
                            htmlFor={`approved-hours-${sub.id}`}
                            className="pm-mono-label block text-[#2A4035]"
                          >
                            Approved Hours
                          </label>
                          <input
                            id={`approved-hours-${sub.id}`}
                            type="number"
                            min="0"
                            max="500"
                            step="0.5"
                            value={draft.approvedHours}
                            onChange={(e) =>
                              setReviewDraft(sub.id, { approvedHours: e.target.value, error: undefined }, sub)
                            }
                            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#0F291E]/18 bg-white px-3.5 py-2 font-mono text-base font-semibold tabular-nums text-[#0F291E] focus:border-[#B88B4A] focus:outline-none focus:ring-2 focus:ring-[#B88B4A]/25"
                          />
                          {isAdjusted && (
                            <p className="mt-1 text-[11px] font-medium text-[#9A3412]">
                              Adjusted from {formatHours(sub.claimedHours)}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor={`admin-note-${sub.id}`}
                            className="pm-mono-label block text-[#2A4035]"
                          >
                            Admin Note
                          </label>
                          <textarea
                            id={`admin-note-${sub.id}`}
                            rows={3}
                            value={draft.adminNote}
                            onChange={(e) =>
                              setReviewDraft(sub.id, { adminNote: e.target.value, error: undefined }, sub)
                            }
                            placeholder="Optional praise, adjustment reason, or revision instructions…"
                            className="mt-1.5 w-full rounded-xl border border-[#0F291E]/18 bg-white px-3.5 py-2.5 text-sm text-[#0F291E] focus:border-[#B88B4A] focus:outline-none focus:ring-2 focus:ring-[#B88B4A]/25"
                          />
                        </div>

                        {draft.error && (
                          <p
                            role="alert"
                            className="inline-flex items-start gap-1.5 text-xs font-medium text-[#9A3412]"
                          >
                            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{draft.error}</span>
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col gap-2.5">
                        <button
                          type="button"
                          disabled={draft.busy || locked}
                          onClick={() => handleSubmissionDecision(sub, 'Approved')}
                          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#0A1D15] px-5 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#FCFBF8] transition hover:bg-[#17382A] disabled:opacity-60"
                        >
                          <CheckCircle2 className="h-4 w-4 text-[#D6B072]" aria-hidden="true" />
                          <span>{busyKey === `review:${sub.id}:Approved` ? 'Saving…' : 'Approve Hours'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={draft.busy || locked}
                          onClick={() => handleSubmissionDecision(sub, 'Needs Revision')}
                          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#B45309]/40 bg-[#FDF6EC] px-4 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#9A3412] transition hover:bg-white disabled:opacity-60"
                        >
                          <AlertCircle className="h-4 w-4" aria-hidden="true" />
                          <span>{busyKey === `review:${sub.id}:Needs Revision` ? 'Saving…' : 'Request Revision'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* 2. New Registrations (Orientation-Day) Sub-Tab */}
      {subTab === 'registrations' && (
        <div className="space-y-4">
          {bulkSummary && (
            <div
              role="status"
              className="rounded-2xl border border-[#0F291E]/12 bg-[#FCFBF8] px-4 py-3 text-xs text-[#2A4035]"
            >
              <p className="font-semibold text-[#0F291E]">
                {bulkSummary.approved} approved
                {bulkSummary.failed.length > 0 && `, ${bulkSummary.failed.length} not approved`}
                {bulkSummary.notAttempted > 0 && `, ${bulkSummary.notAttempted} not tried`}.
              </p>
              {bulkSummary.failed.map((f) => (
                <p key={f.email} className="mt-1 text-[#9A3412]">
                  {f.name}: {f.error}
                </p>
              ))}
            </div>
          )}

          {pendingRegistrations.length > 0 && (
            <div className="space-y-3 rounded-2xl border border-[#B88B4A]/35 bg-[#FDF6EC] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-3 text-sm font-medium text-[#0F291E]">
                  <input
                    type="checkbox"
                    disabled={bulkBusy}
                    checked={selectedRegistrations.length === pendingRegistrations.length}
                    onChange={(e) => {
                      setBulkConfirm(false);
                      setSelected(
                        new Set(e.target.checked ? pendingRegistrations.map((v) => v.email) : []),
                      );
                    }}
                    className="h-5 w-5 accent-[#0A1D15]"
                  />
                  <span>Select All Pending ({pendingRegistrations.length})</span>
                </label>
                {bulkProgress ? (
                  <p role="status" className="font-mono text-xs font-semibold text-[#0F291E]">
                    Approving {bulkProgress.current} of {bulkProgress.total}… keep this page open
                  </p>
                ) : (
                  selectedRegistrations.length === 0 && (
                    <p className="text-xs text-[#4A5D54]">Tick students to approve them together.</p>
                  )
                )}
              </div>

              {selectedRegistrations.length > 0 && !bulkBusy && (
                <>
                  <div className="grid gap-3 sm:grid-cols-[1fr_190px]">
                    <div>
                      <label htmlFor="bulk-group" className="pm-mono-label block text-[#2A4035]">
                        Group for everyone selected
                      </label>
                      <select
                        id="bulk-group"
                        value={bulkGroupId}
                        onChange={(e) => {
                          setBulkGroupId(e.target.value);
                          setBulkConfirm(false);
                        }}
                        className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#0F291E]/18 bg-white px-3 py-2 text-sm text-[#0F291E] focus:border-[#B88B4A] focus:outline-none"
                      >
                        <option value="">No Group Assigned (keeps any existing group)</option>
                        {groups.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name} ({formatHours(g.defaultTargetHours)} default)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="bulk-hours" className="pm-mono-label block text-[#2A4035]">
                        Target Hours (Optional)
                      </label>
                      <input
                        id="bulk-hours"
                        type="number"
                        min="0"
                        max="500"
                        value={bulkHours}
                        onChange={(e) => {
                          setBulkHours(e.target.value);
                          setBulkConfirm(false);
                        }}
                        placeholder={String(
                          groups.find((g) => g.id === bulkGroupId)?.defaultTargetHours ?? 'Default',
                        )}
                        className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#0F291E]/18 bg-white px-3 py-2 font-mono text-sm text-[#0F291E] focus:border-[#B88B4A] focus:outline-none"
                      />
                    </div>
                  </div>
                  {bulkHoursError && (
                    <p role="alert" className="text-xs font-medium text-[#9A3412]">
                      {bulkHoursError}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={Boolean(bulkHoursError) || locked}
                      onClick={bulkConfirm ? handleBulkApprove : () => setBulkConfirm(true)}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0A1D15] px-6 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#FCFBF8] transition hover:bg-[#17382A] disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-4 w-4 text-[#D6B072]" aria-hidden="true" />
                      <span>
                        {bulkConfirm ? 'Yes, Approve' : 'Approve Selected'} (
                        {selectedRegistrations.length})
                      </span>
                    </button>
                    {bulkConfirm && (
                      <>
                        <button
                          type="button"
                          onClick={() => setBulkConfirm(false)}
                          className="min-h-[44px] rounded-full border border-[#0F291E]/18 bg-white px-5 text-xs font-medium text-[#0F291E]"
                        >
                          Cancel
                        </button>
                        <p className="text-xs font-medium text-[#7C2D12]">
                          Group: {groups.find((g) => g.id === bulkGroupId)?.name ?? 'no change'}
                        </p>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {pendingRegistrations.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#0F291E]/18 bg-[#FCFBF8] px-6 py-14 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-[#14532D]" aria-hidden="true" />
              <p className="mt-3 font-display text-2xl font-medium text-[#0F291E]">
                No pending registrations
              </p>
              <p className="mt-1 text-xs text-[#4A5D54]">
                New Orientation-Day student enrolments will appear here for approval.
              </p>
            </div>
          ) : (
            pendingRegistrations.map((vol) => {
              const draft = getApprovalDraft(vol);
              return (
                <article
                  key={vol.email}
                  className="overflow-hidden rounded-3xl border border-[#0F291E]/12 bg-[#FCFBF8]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#0F291E]/10 px-5 py-5 sm:px-6">
                    <label className="-my-2 inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center">
                      <input
                        type="checkbox"
                        aria-label={`Select ${vol.fullName}`}
                        disabled={bulkBusy}
                        checked={selected.has(vol.email)}
                        onChange={() => toggleSelected(vol.email)}
                        className="h-5 w-5 accent-[#0A1D15]"
                      />
                    </label>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="font-display text-2xl font-medium text-[#0F291E]">
                          {vol.fullName}
                        </h2>
                        <span className="rounded-full bg-[#0A1D15] px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-[#E4C892]">
                          {vol.volunteerId}
                        </span>
                      </div>
                      <p className="mt-1 break-all text-xs text-[#4A5D54]">
                        {vol.email} · {vol.gender} · Registered {formatShortDate(vol.createdAt)}
                      </p>
                    </div>
                    <span className="hidden rounded-full border border-[#B88B4A]/35 bg-[#FDF6EC] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[#997035] sm:inline">
                      Pending Orientation
                    </span>
                  </div>

                  <div className="space-y-4 p-5 sm:p-6">
                    <dl className="grid gap-4 rounded-2xl border border-[#0F291E]/8 bg-[#F6F3EC] p-4 text-xs sm:grid-cols-2 lg:grid-cols-3">
                      <div>
                        <dt className="pm-mono-label text-[#4A5D54]">College &amp; Roll No.</dt>
                        <dd className="mt-1 text-[#0F291E]">
                          {vol.college} ({vol.collegeRollNumber})
                        </dd>
                      </div>
                      <div>
                        <dt className="pm-mono-label text-[#4A5D54]">Course &amp; Year</dt>
                        <dd className="mt-1 text-[#0F291E]">{vol.courseYear}</dd>
                      </div>
                      <div>
                        <dt className="pm-mono-label text-[#4A5D54]">Phone</dt>
                        <dd className="mt-1 font-mono text-[#0F291E]">+91 {vol.phone}</dd>
                      </div>
                      <div>
                        <dt className="pm-mono-label text-[#4A5D54]">Emergency Contact</dt>
                        <dd className="mt-1 text-[#0F291E]">
                          {vol.emergencyContact.name} (+91 {vol.emergencyContact.phone})
                        </dd>
                      </div>
                      <div>
                        <dt className="pm-mono-label text-[#4A5D54]">City / Area</dt>
                        <dd className="mt-1 text-[#0F291E]">{vol.cityArea}</dd>
                      </div>
                    </dl>

                    {vol.skillsInterests.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {vol.skillsInterests.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-full border border-[#0F291E]/12 bg-white px-3 py-1 text-[11px] font-medium text-[#2A4035]"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}

                    {vol.initialProposal && (
                      <div className="rounded-2xl border border-[#B88B4A]/25 bg-[#F6F3EC] p-4">
                        <p className="pm-mono-label text-[#997035]">
                          Initial Proposal Pitched at Registration
                        </p>
                        <p className="mt-1 font-display text-lg font-medium text-[#0F291E]">
                          {vol.initialProposal.title}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#4A5D54]">
                          {vol.initialProposal.description}
                        </p>
                      </div>
                    )}

                    <div className="rounded-2xl border border-[#0F291E]/10 bg-[#EFECE3]/60 p-4">
                      <div className="grid gap-3 sm:grid-cols-[1fr_190px]">
                        <div>
                          <label
                            htmlFor={`group-select-${vol.volunteerId}`}
                            className="pm-mono-label block text-[#2A4035]"
                          >
                            Assign Group
                          </label>
                          <select
                            id={`group-select-${vol.volunteerId}`}
                            value={draft.groupId}
                            onChange={(e) => {
                              const next = draftForGroup(vol, groups, e.target.value);
                              setApprovalDrafts((prev) => ({ ...prev, [vol.email]: next }));
                            }}
                            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#0F291E]/18 bg-white px-3 py-2 text-sm text-[#0F291E] focus:border-[#B88B4A] focus:outline-none"
                          >
                            <option value="">No Group Assigned</option>
                            {groups.map((g) => (
                              <option key={g.id} value={g.id}>
                                {g.name} ({formatHours(g.defaultTargetHours)} default)
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor={`target-hours-${vol.volunteerId}`}
                            className="pm-mono-label block text-[#2A4035]"
                          >
                            Target Hours (0 = None)
                          </label>
                          <input
                            id={`target-hours-${vol.volunteerId}`}
                            type="number"
                            min="0"
                            max="500"
                            step="1"
                            value={draft.targetHours}
                            onChange={(e) =>
                              setApprovalDrafts((prev) => ({
                                ...prev,
                                [vol.email]: {
                                  ...draft,
                                  targetHours: e.target.value,
                                  customEdited: true,
                                },
                              }))
                            }
                            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#0F291E]/18 bg-white px-3 py-2 font-mono text-sm font-semibold tabular-nums text-[#0F291E] focus:border-[#B88B4A] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2.5">
                        <button
                          type="button"
                          disabled={draft.busy || bulkBusy || locked}
                          onClick={() => handleApproveVolunteer(vol, 'Approved')}
                          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#0A1D15] px-6 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#FCFBF8] transition hover:bg-[#17382A] disabled:opacity-60"
                        >
                          <CheckCircle2 className="h-4 w-4 text-[#D6B072]" aria-hidden="true" />
                          <span>
                            {busyKey === `volunteer:${vol.email}:Approved` ? 'Saving…' : 'Approve Volunteer'}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={draft.busy || bulkBusy || locked}
                          onClick={() => {
                            if (confirmReject !== vol.email) return setConfirmReject(vol.email);
                            setConfirmReject(null);
                            void handleApproveVolunteer(vol, 'Rejected');
                          }}
                          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#9A3412]/30 bg-white px-5 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#9A3412] transition hover:bg-[#FDF6EC] disabled:opacity-60"
                        >
                          <XCircle className="h-4 w-4" aria-hidden="true" />
                          <span>{confirmReject === vol.email ? 'Yes, Reject' : 'Reject'}</span>
                        </button>
                        {confirmReject === vol.email && (
                          <button
                            type="button"
                            onClick={() => setConfirmReject(null)}
                            className="min-h-[44px] rounded-full border border-[#0F291E]/18 bg-white px-5 text-xs font-medium text-[#0F291E]"
                          >
                            Keep Pending
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* 3. Proposals Sub-Tab */}
      {subTab === 'proposals' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="pm-mono-label text-[#4A5D54]">
              Showing {showProposalHistory ? 'Approved / Rejected history' : 'Pending proposals'}
            </p>
            <button
              type="button"
              onClick={() => setShowProposalHistory((v) => !v)}
              className="min-h-[44px] rounded-full border border-[#0F291E]/18 bg-[#FCFBF8] px-4 py-1.5 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#0F291E] transition hover:border-[#B88B4A]"
            >
              {showProposalHistory
                ? `View Pending (${pendingProposals.length})`
                : `View History (${historyProposals.length})`}
            </button>
          </div>

          {(showProposalHistory ? historyProposals : pendingProposals).length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#0F291E]/18 bg-[#FCFBF8] px-6 py-12 text-center">
              <p className="text-sm font-medium text-[#0F291E]">No proposals in this view.</p>
            </div>
          ) : (
            (showProposalHistory ? historyProposals : pendingProposals).map((prop) => {
              const volunteer = volunteerByEmail.get(prop.volunteerEmail);
              const draft = proposalDrafts[prop.id] ?? { comment: '' };

              return (
                <article
                  key={prop.id}
                  className="rounded-3xl border border-[#0F291E]/12 bg-[#FCFBF8] p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A5D54]">
                        <span className="font-semibold text-[#0F291E]">{prop.volunteerName}</span>
                        {volunteer && (
                          <span className="rounded-full bg-[#0A1D15] px-2 py-0.5 font-mono text-[10px] text-[#E4C892]">
                            {volunteer.volunteerId}
                          </span>
                        )}
                        <span>· {prop.domain}</span>
                      </div>
                      <h2 className="mt-1.5 font-display text-2xl font-medium text-[#0F291E]">
                        {prop.title}
                      </h2>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 font-mono text-[10px] uppercase tracking-[0.1em] ${
                        prop.status === 'Approved'
                          ? 'bg-[#ECFDF5] text-[#14532D]'
                          : prop.status === 'Rejected'
                            ? 'bg-[#FDF6EC] text-[#9A3412]'
                            : 'border border-[#B88B4A]/35 bg-[#FDF6EC] text-[#997035]'
                      }`}
                    >
                      {prop.status}
                    </span>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-[#2A4035]">{prop.description}</p>

                  {prop.status !== 'Pending' ? (
                    prop.adminComment && (
                      <div className="mt-4 rounded-xl border border-[#0F291E]/8 bg-[#F6F3EC] px-4 py-3 text-xs text-[#2A4035]">
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#0F291E]">
                          Ma&apos;am&apos;s comment:{' '}
                        </span>
                        {prop.adminComment}
                      </div>
                    )
                  ) : (
                    <div className="mt-4 space-y-3 rounded-2xl border border-[#0F291E]/10 bg-[#EFECE3]/60 p-4">
                      <div>
                        <label
                          htmlFor={`proposal-comment-${prop.id}`}
                          className="pm-mono-label block text-[#2A4035]"
                        >
                          Comment for Student (Optional)
                        </label>
                        <input
                          id={`proposal-comment-${prop.id}`}
                          type="text"
                          value={draft.comment}
                          onChange={(e) =>
                            setProposalDrafts((prev) => ({
                              ...prev,
                              [prop.id]: { ...draft, comment: e.target.value },
                            }))
                          }
                          placeholder="e.g., Approved for January cycle. Coordinate timing with Thaltej office."
                          className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#0F291E]/18 bg-white px-3.5 py-2 text-sm text-[#0F291E] focus:border-[#B88B4A] focus:outline-none"
                        />
                      </div>
                      <div className="flex flex-wrap gap-2.5">
                        <button
                          type="button"
                          disabled={draft.busy || locked}
                          onClick={() => handleProposalAction(prop, 'Approved')}
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0A1D15] px-6 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#FCFBF8] transition hover:bg-[#17382A] disabled:opacity-60"
                        >
                          <CheckCircle2 className="h-4 w-4 text-[#D6B072]" aria-hidden="true" />
                          <span>{busyKey === `proposal:${prop.id}:Approved` ? 'Saving…' : 'Approve Proposal'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={draft.busy || locked}
                          onClick={() => handleProposalAction(prop, 'Rejected')}
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#9A3412]/30 bg-white px-5 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#9A3412] transition hover:bg-[#FDF6EC] disabled:opacity-60"
                        >
                          <XCircle className="h-4 w-4" aria-hidden="true" />
                          <span>Reject</span>
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
