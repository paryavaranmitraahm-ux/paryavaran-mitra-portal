import { formatHours } from '../../lib/formatHours';
import { useState } from 'react';
import {
  Calendar,
  Camera,
  ChevronDown,
  ChevronUp,
  Clock,
  Edit3,
  Mail,
  MapPin,
  Phone,
  Plus,
  Users,
  X,
} from 'lucide-react';
import { formatShortDate } from '../../lib/notifications';
import type {
  AnnouncementPayload,
  AnnouncementStatus,
  Volunteer,
  WorkAnnouncement,
  WorkSubmission,
} from '../../types/portal';

interface AdminWorkDrivesTabProps {
  announcements: WorkAnnouncement[];
  volunteers: Volunteer[];
  submissions: WorkSubmission[];
  onCreateAnnouncement: (payload: AnnouncementPayload) => Promise<string | null>;
  onUpdateAnnouncement: (id: string, payload: AnnouncementPayload) => Promise<string | null>;
  onToggleStatus: (id: string, status: AnnouncementStatus) => Promise<void>;
}

interface DriveFormState {
  title: string;
  date: string;
  time: string;
  location: string;
  description: string;
  expectedHours: string;
  maxVolunteers: string;
  photoRequired: boolean;
}

const EMPTY_FORM: DriveFormState = {
  title: '',
  date: '',
  time: '',
  location: '',
  description: '',
  expectedHours: '',
  maxVolunteers: '',
  photoRequired: true,
};

export function AdminWorkDrivesTab({
  announcements,
  volunteers,
  submissions,
  onCreateAnnouncement,
  onUpdateAnnouncement,
  onToggleStatus,
}: AdminWorkDrivesTabProps) {
  const [filter, setFilter] = useState<'Open' | 'Closed'>('Open');
  const [expandedRosterId, setExpandedRosterId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAnn, setEditingAnn] = useState<WorkAnnouncement | null>(null);
  const [form, setForm] = useState<DriveFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const volunteerByEmail = new Map(volunteers.map((v) => [v.email, v]));
  const openList = announcements.filter((a) => a.status === 'Open');
  const closedList = announcements.filter((a) => a.status === 'Closed');
  const activeList = filter === 'Open' ? openList : closedList;

  const openCreateModal = () => {
    setEditingAnn(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (ann: WorkAnnouncement) => {
    setEditingAnn(ann);
    setForm({
      title: ann.title,
      date: ann.date,
      time: ann.time,
      location: ann.location,
      description: ann.description,
      expectedHours: ann.expectedHours > 0 ? String(ann.expectedHours) : '',
      maxVolunteers: ann.maxVolunteers !== null ? String(ann.maxVolunteers) : '',
      photoRequired: ann.photoRequired,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const expectedTrimmed = form.expectedHours.trim();
    const maxTrimmed = form.maxVolunteers.trim();
    const expectedHours = expectedTrimmed ? Number.parseFloat(expectedTrimmed) : null;
    const maxVolunteers = maxTrimmed ? Number.parseInt(maxTrimmed, 10) : null;

    if (expectedHours !== null && (!Number.isFinite(expectedHours) || expectedHours < 0.5 || expectedHours > 24)) {
      setFormError('Expected hours must be between 0.5 and 24, or left blank.');
      return;
    }
    if (maxVolunteers !== null && (!Number.isInteger(maxVolunteers) || maxVolunteers < 1)) {
      setFormError('Volunteer cap must be a whole number of at least 1 (or leave blank for unlimited).');
      return;
    }

    const payload: AnnouncementPayload = {
      title: form.title,
      date: form.date,
      time: form.time,
      location: form.location,
      description: form.description,
      expectedHours,
      maxVolunteers,
      photoRequired: form.photoRequired,
    };

    setSubmitting(true);
    const err = editingAnn
      ? await onUpdateAnnouncement(editingAnn.id, payload)
      : await onCreateAnnouncement(payload);
    setSubmitting(false);

    if (err) {
      setFormError(err);
      return;
    }
    setModalOpen(false);
  };

  return (
    <div className="pm-enter space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#0F291E]/10 pb-5">
        <div>
          <p className="pm-mono-label text-[#997035]">02 / Field Dispatch</p>
          <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#0F291E] sm:text-4xl">
            Work Drives &amp; Announcements
          </h1>
          <p className="mt-1.5 text-sm text-[#4A5D54]">
            Post upcoming field drives inside the portal, set volunteer caps and photo rules, and
            inspect joined rosters.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#0A1D15] px-6 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#FCFBF8] transition hover:bg-[#17382A]"
        >
          <Plus className="h-4 w-4 text-[#D6B072]" aria-hidden="true" />
          <span>Post New Work Announcement</span>
        </button>
      </div>

      {/* Underline Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter work drives"
        className="flex flex-wrap gap-1 border-b border-[#0F291E]/12"
      >
        {(['Open', 'Closed'] as const).map((tab) => {
          const active = filter === tab;
          const count = tab === 'Open' ? openList.length : closedList.length;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab)}
              className={`relative min-h-[44px] whitespace-nowrap px-5 py-2.5 text-xs font-medium transition ${
                active ? 'text-[#0F291E]' : 'text-[#4A5D54] hover:text-[#0F291E]'
              }`}
            >
              <span>{tab} Drives</span>
              <span className="ml-1.5 font-mono text-[10.5px] tabular-nums text-[#997035]">
                ({count})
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

      {/* Drive Cards */}
      {activeList.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#0F291E]/18 bg-[#FCFBF8] px-6 py-14 text-center">
          <p className="font-display text-xl text-[#0F291E]">No {filter.toLowerCase()} drives.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {activeList.map((ann) => {
            const isExpanded = expandedRosterId === ann.id;
            const driveSubmissions = submissions.filter((s) => s.announcementId === ann.id);
            const submissionByEmail = new Map(driveSubmissions.map((s) => [s.volunteerEmail, s]));
            const submittedVolunteers = ann.joinedEmails
              .filter((e) => submissionByEmail.has(e))
              .map((email) => ({
                email,
                volunteer: volunteerByEmail.get(email),
                submission: submissionByEmail.get(email)!,
              }));
            const notYetSubmitted = ann.joinedEmails
              .filter((e) => !submissionByEmail.has(e))
              .map((email) => ({
                email,
                volunteer: volunteerByEmail.get(email),
              }));
            const fillPct =
              ann.maxVolunteers !== null && ann.maxVolunteers > 0
                ? Math.min(100, Math.round((ann.joinedEmails.length / ann.maxVolunteers) * 100))
                : 0;

            return (
              <article
                key={ann.id}
                className="rounded-3xl border border-[#0F291E]/10 bg-[#FCFBF8] p-5 sm:p-7"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] ${
                          ann.status === 'Open'
                            ? 'bg-[#ECFDF5] text-[#14532D]'
                            : 'bg-[#EFECE3] text-[#4A5D54]'
                        }`}
                      >
                        {ann.status}
                      </span>
                      <span className="rounded-full border border-[#0F291E]/12 bg-[#F6F3EC] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[#2A4035]">
                        {ann.photoRequired ? 'Photo Required' : 'Photo Optional'}
                      </span>
                      <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#4A5D54]">
                        {ann.expectedHours > 0
                          ? `Expected: ${formatHours(ann.expectedHours)}`
                          : 'Flexible Hours'}
                      </span>
                    </div>
                    <h2 className="font-display text-2xl font-medium text-[#0F291E]">
                      {ann.title}
                    </h2>
                  </div>

                  {/* Fill-Ratio Bar Widget */}
                  <div className="min-w-[160px] shrink-0 rounded-xl border border-[#0F291E]/10 bg-[#F6F3EC] px-3.5 py-2.5">
                    <div className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-medium tabular-nums text-[#0F291E]">
                      <Users className="h-3.5 w-3.5 text-[#997035]" aria-hidden="true" />
                      <span>
                        {ann.maxVolunteers !== null
                          ? `${ann.joinedEmails.length} / ${ann.maxVolunteers} Joined`
                          : `${ann.joinedEmails.length} Joined · Unlimited`}
                      </span>
                    </div>
                    {ann.maxVolunteers !== null && (
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#E2DDD0]">
                        <div
                          className="h-full rounded-full bg-[#0A1D15]"
                          style={{ width: `${fillPct}%` }}
                        />
                      </div>
                    )}
                  </div>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-[#2A4035]">{ann.description}</p>

                <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#4A5D54]">
                  <div className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#997035]" aria-hidden="true" />
                    <dt className="sr-only">Date</dt>
                    <dd>{formatShortDate(ann.date)}</dd>
                  </div>
                  <div className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-[#997035]" aria-hidden="true" />
                    <dt className="sr-only">Time</dt>
                    <dd>{ann.time}</dd>
                  </div>
                  <div className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#997035]" aria-hidden="true" />
                    <dt className="sr-only">Location</dt>
                    <dd>{ann.location}</dd>
                  </div>
                  <div className="inline-flex items-center gap-1.5">
                    <Camera className="h-3.5 w-3.5 text-[#997035]" aria-hidden="true" />
                    <dt className="sr-only">Photo policy</dt>
                    <dd>{ann.photoRequired ? '1–2 photos required' : 'Photos optional'}</dd>
                  </div>
                </dl>

                <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-[#0F291E]/10 pt-4">
                  <button
                    type="button"
                    onClick={() => setExpandedRosterId(isExpanded ? null : ann.id)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#0F291E]/18 bg-[#F6F3EC] px-4 py-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#0F291E] transition hover:border-[#B88B4A] hover:bg-white"
                  >
                    <Users className="h-3.5 w-3.5 text-[#997035]" aria-hidden="true" />
                    <span>View Volunteers ({ann.joinedEmails.length})</span>
                    {isExpanded ? (
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal(ann)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#0F291E]/18 bg-white px-4 py-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#0F291E] transition hover:border-[#B88B4A]"
                  >
                    <Edit3 className="h-3.5 w-3.5 text-[#997035]" aria-hidden="true" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleStatus(ann.id, ann.status === 'Open' ? 'Closed' : 'Open')}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#0F291E]/15 bg-white px-4 py-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#4A5D54] transition hover:border-[#0F291E] hover:text-[#0F291E]"
                  >
                    <span>{ann.status === 'Open' ? 'Close Drive' : 'Reopen Drive'}</span>
                  </button>
                </div>

                {/* Hairline-Divided Split Roster */}
                {isExpanded && (
                  <div className="mt-4 grid divide-y divide-[#0F291E]/10 overflow-hidden rounded-2xl border border-[#0F291E]/10 bg-[#F6F3EC] md:grid-cols-2 md:divide-x md:divide-y-0">
                    <div className="p-4">
                      <p className="pm-mono-label text-[#14532D]">
                        Submitted Work ({submittedVolunteers.length})
                      </p>
                      {submittedVolunteers.length === 0 ? (
                        <p className="mt-2 text-xs text-[#4A5D54]">No work logs submitted yet.</p>
                      ) : (
                        <ul className="mt-3 space-y-2">
                          {submittedVolunteers.map(({ email, volunteer, submission }) => (
                            <li
                              key={email}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#0F291E]/10 bg-[#FCFBF8] px-3.5 py-2.5 text-xs"
                            >
                              <div className="min-w-0">
                                <p className="font-semibold text-[#0F291E]">
                                  {volunteer?.fullName ?? submission.volunteerName}
                                </p>
                                <p className="font-mono text-[10.5px] text-[#4A5D54]">
                                  {volunteer?.volunteerId ?? email}
                                </p>
                              </div>
                              <span
                                className={`rounded-full px-2.5 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.08em] ${
                                  submission.status === 'Approved'
                                    ? 'bg-[#ECFDF5] text-[#14532D]'
                                    : submission.status === 'Needs Revision'
                                      ? 'bg-[#FDF6EC] text-[#9A3412]'
                                      : 'bg-[#EFECE3] text-[#2A4035]'
                                }`}
                              >
                                {submission.status}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="p-4">
                      <p className="pm-mono-label text-[#997035]">
                        Joined — Not Yet Submitted ({notYetSubmitted.length})
                      </p>
                      {notYetSubmitted.length === 0 ? (
                        <p className="mt-2 text-xs text-[#4A5D54]">
                          Every joined volunteer has submitted work!
                        </p>
                      ) : (
                        <ul className="mt-3 space-y-2">
                          {notYetSubmitted.map(({ email, volunteer }) => (
                            <li
                              key={email}
                              className="rounded-xl border border-[#0F291E]/10 bg-[#FCFBF8] px-3.5 py-2.5 text-xs"
                            >
                              <p className="font-semibold text-[#0F291E]">
                                {volunteer?.fullName ?? email}
                              </p>
                              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#4A5D54]">
                                {volunteer?.phone && (
                                  <span className="inline-flex items-center gap-1 font-mono">
                                    <Phone className="h-3 w-3 text-[#997035]" aria-hidden="true" />
                                    +91 {volunteer.phone}
                                  </span>
                                )}
                                <span className="inline-flex items-center gap-1 break-all">
                                  <Mail className="h-3 w-3 text-[#997035]" aria-hidden="true" />
                                  {email}
                                </span>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Dark-Header Create / Edit Announcement Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="drive-modal-title"
          onClick={() => !submitting && setModalOpen(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#07150F]/72 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="pm-enter flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-[#D6B072]/35 bg-[#FCFBF8] shadow-2xl sm:rounded-3xl"
          >
            <div className="flex shrink-0 items-start justify-between gap-4 bg-[#0A1D15] px-5 py-4 text-[#FCFBF8] sm:px-7">
              <div>
                <p className="pm-mono-label text-[#D6B072]">
                  {editingAnn ? 'Update Announcement' : 'New In-App Announcement'}
                </p>
                <h2
                  id="drive-modal-title"
                  className="mt-1 font-display text-2xl font-medium text-[#FCFBF8]"
                >
                  {editingAnn ? 'Edit Work Drive' : 'Post Work Announcement'}
                </h2>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setModalOpen(false)}
                aria-label="Close drive modal"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#10291F] text-[#D6B072] transition hover:bg-[#17382A]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={handleSave}
              className="flex min-h-0 flex-1 flex-col overflow-hidden"
              noValidate
            >
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-7">
                <div>
                  <label htmlFor="drive-title" className="pm-mono-label block text-[#2A4035]">
                    Drive Title *
                  </label>
                  <input
                    id="drive-title"
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder="e.g., Vastrapur Lake Awareness Morning Drive"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#0F291E]/18 bg-white px-3.5 py-2 text-sm text-[#0F291E] focus:border-[#B88B4A] focus:outline-none"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="drive-date" className="pm-mono-label block text-[#2A4035]">
                      Date *
                    </label>
                    <input
                      id="drive-date"
                      type="date"
                      required
                      value={form.date}
                      onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#0F291E]/18 bg-white px-3.5 py-2 text-sm text-[#0F291E] focus:border-[#B88B4A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="drive-time" className="pm-mono-label block text-[#2A4035]">
                      Time *
                    </label>
                    <input
                      id="drive-time"
                      type="text"
                      required
                      value={form.time}
                      onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))}
                      placeholder="e.g., 07:00 AM – 10:00 AM"
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#0F291E]/18 bg-white px-3.5 py-2 text-sm text-[#0F291E] focus:border-[#B88B4A] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="drive-location" className="pm-mono-label block text-[#2A4035]">
                    Location *
                  </label>
                  <input
                    id="drive-location"
                    type="text"
                    required
                    value={form.location}
                    onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                    placeholder="e.g., Gate 1, Vastrapur Lake, Ahmedabad"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#0F291E]/18 bg-white px-3.5 py-2 text-sm text-[#0F291E] focus:border-[#B88B4A] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="drive-desc" className="pm-mono-label block text-[#2A4035]">
                    Description &amp; Instructions *
                  </label>
                  <textarea
                    id="drive-desc"
                    rows={3}
                    required
                    value={form.description}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    placeholder="Share what students should bring, meeting point, and tasks."
                    className="mt-1.5 w-full rounded-xl border border-[#0F291E]/18 bg-white px-3.5 py-2.5 text-sm text-[#0F291E] focus:border-[#B88B4A] focus:outline-none"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="drive-expected-hours"
                      className="pm-mono-label block text-[#2A4035]"
                    >
                      Expected Hours (Optional)
                    </label>
                    <input
                      id="drive-expected-hours"
                      type="number"
                      min="0"
                      max="24"
                      step="0.5"
                      value={form.expectedHours}
                      onChange={(e) => setForm((f) => ({ ...f, expectedHours: e.target.value }))}
                      placeholder="Leave blank if flexible"
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#0F291E]/18 bg-white px-3.5 py-2 font-mono text-sm text-[#0F291E] focus:border-[#B88B4A] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="drive-max-volunteers"
                      className="pm-mono-label block text-[#2A4035]"
                    >
                      Max Volunteer Cap (Optional)
                    </label>
                    <input
                      id="drive-max-volunteers"
                      type="number"
                      min="1"
                      step="1"
                      value={form.maxVolunteers}
                      onChange={(e) => setForm((f) => ({ ...f, maxVolunteers: e.target.value }))}
                      placeholder="Unlimited if blank"
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#0F291E]/18 bg-white px-3.5 py-2 font-mono text-sm text-[#0F291E] focus:border-[#B88B4A] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-start justify-between gap-4 rounded-2xl border border-[#0F291E]/10 bg-[#F6F3EC] p-4">
                  <div>
                    <p className="text-xs font-semibold text-[#0F291E]">Photo Required</p>
                    <p className="mt-0.5 text-xs text-[#4A5D54]">
                      Require students to upload 1–2 photos when submitting completed work.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.photoRequired}
                    aria-label="Toggle photo required"
                    onClick={() => setForm((f) => ({ ...f, photoRequired: !f.photoRequired }))}
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition ${
                      form.photoRequired ? 'bg-[#0A1D15]' : 'bg-[#CFC7B4]'
                    }`}
                  >
                    <span
                      className={`inline-block h-5 w-5 transform rounded-full bg-[#FCFBF8] shadow-xs transition ${
                        form.photoRequired ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {formError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-[#9A3412]/25 bg-[#FDF6EC] px-4 py-2.5 text-xs font-medium text-[#9A3412]"
                  >
                    {formError}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 flex-col-reverse gap-2.5 border-t border-[#0F291E]/10 bg-[#F6F3EC] px-5 py-3.5 sm:flex-row sm:justify-end sm:px-7">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setModalOpen(false)}
                  className="min-h-[44px] rounded-full border border-[#0F291E]/18 bg-[#FCFBF8] px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.1em] text-[#0F291E] transition hover:bg-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[44px] rounded-full bg-[#0A1D15] px-7 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#FCFBF8] transition hover:bg-[#17382A] disabled:opacity-60"
                >
                  {submitting
                    ? 'Saving…'
                    : editingAnn
                      ? 'Save Changes'
                      : 'Publish Announcement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
