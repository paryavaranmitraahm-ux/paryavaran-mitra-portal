import { formatHours, hoursUnit } from '../../lib/formatHours';
import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  KeyRound,
  Loader2,
  Search,
  Star,
  X,
} from 'lucide-react';
import { volunteersToCsv } from '../../lib/adminTools';
import { formatShortDate } from '../../lib/notifications';
import type {
  SubmissionPhoto,
  Volunteer,
  ReviewSubmissionPayload,
  VolunteerGroup,
  VolunteerStatusUpdatePayload,
  VolunteerTargetHoursPayload,
  WorkSubmission,
} from '../../types/portal';

interface AdminVolunteersTabProps {
  volunteers: Volunteer[];
  groups: VolunteerGroup[];
  submissions: WorkSubmission[];
  onUpdateTargetHours: (email: string, payload: VolunteerTargetHoursPayload) => Promise<void>;
  onResetPin: (email: string) => Promise<string | null>;
  onUpdateVolunteerStatus: (email: string, payload: VolunteerStatusUpdatePayload) => Promise<void>;
  onReviewSubmission: (id: string, payload: ReviewSubmissionPayload) => Promise<boolean>;
  onToggleStarPhoto: (submissionId: string, photoIndex: number) => Promise<void>;
  onOpenLightbox: (photo: SubmissionPhoto, title: string, submissionId: string, photoIndex: number) => void;
  busyKey: string | null;
}

export function AdminVolunteersTab({
  volunteers,
  groups,
  submissions,
  onUpdateTargetHours,
  onResetPin,
  onUpdateVolunteerStatus,
  onReviewSubmission,
  onToggleStarPhoto,
  onOpenLightbox,
  busyKey,
}: AdminVolunteersTabProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Approved' | 'Pending' | 'Rejected'>('All');
  const [groupFilter, setGroupFilter] = useState<string>('All');
  const [hoursEdit, setHoursEdit] = useState<{ id: string; hours: string } | null>(null);
  const [savingHours, setSavingHours] = useState(false);
  const [approving, setApproving] = useState(false);
  const [selectedEmail, setSelectedEmail] = useState<string | null>(null);

  const [editGroupId, setEditGroupId] = useState<string>('');
  const [editTargetHours, setEditTargetHours] = useState<string>('30');
  const [editCustomTarget, setEditCustomTarget] = useState(false);
  const [savingTarget, setSavingTarget] = useState(false);

  const [confirmPinReset, setConfirmPinReset] = useState(false);
  const [resettingPin, setResettingPin] = useState(false);
  const [revealedPin, setRevealedPin] = useState<string | null>(null);
  const [copiedPin, setCopiedPin] = useState(false);

  const groupNameById = new Map(groups.map((g) => [g.id, g.name]));

  const filtered = volunteers.filter((v) => {
    if (statusFilter !== 'All' && v.accountStatus !== statusFilter) return false;
    if (groupFilter !== 'All') {
      if (groupFilter === 'Unassigned' && v.groupId !== null) return false;
      if (groupFilter !== 'Unassigned' && v.groupId !== groupFilter) return false;
    }
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      v.fullName.toLowerCase().includes(q) ||
      v.email.toLowerCase().includes(q) ||
      v.volunteerId.toLowerCase().includes(q) ||
      v.college.toLowerCase().includes(q) ||
      v.cityArea.toLowerCase().includes(q)
    );
  });

  const handleExportCsv = () => {
    // The BOM makes Excel read names in any script correctly.
    const blob = new Blob(['\uFEFF', volunteersToCsv(filtered, groups)], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `paryavaran-mitra-volunteers-${new Date().toLocaleDateString('en-CA')}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  const selectedVolunteer = selectedEmail
    ? volunteers.find((v) => v.email === selectedEmail) ?? null
    : null;
  const selectedSubmissions = selectedVolunteer
    ? submissions.filter((s) => s.volunteerEmail === selectedVolunteer.email)
    : [];

  const handleApproveRejected = async (vol: Volunteer) => {
    setApproving(true);
    await onUpdateVolunteerStatus(vol.email, {
      status: 'Approved',
      groupId: vol.groupId,
      targetHours: vol.targetHours,
      customTarget: vol.customTarget !== null,
    });
    setApproving(false);
  };

  const handleSaveHours = async (sub: WorkSubmission) => {
    const hours = Number(hoursEdit?.hours);
    if (!hoursEdit?.hours.trim() || !Number.isFinite(hours) || hours < 0 || hours > 500) return;
    setSavingHours(true);
    const saved = await onReviewSubmission(sub.id, {
      decision: 'Approved',
      approvedHours: hours,
      adminNote: sub.adminNote ?? '',
    });
    setSavingHours(false);
    if (saved) setHoursEdit(null);
  };

  const openDetail = (vol: Volunteer) => {
    setHoursEdit(null);
    setSelectedEmail(vol.email);
    setEditGroupId(vol.groupId ?? '');
    setEditTargetHours(String(vol.targetHours));
    setEditCustomTarget(vol.customTarget !== null);
    setConfirmPinReset(false);
    setRevealedPin(null);
    setCopiedPin(false);
  };

  const handleSaveTarget = async () => {
    if (!selectedVolunteer) return;
    const parsed = Number.parseFloat(editTargetHours);
    const safeHours = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    setSavingTarget(true);
    await onUpdateTargetHours(selectedVolunteer.email, {
      groupId: editGroupId || null,
      targetHours: safeHours,
      customTarget: editCustomTarget,
    });
    setSavingTarget(false);
  };

  const handleConfirmPinReset = async () => {
    if (!selectedVolunteer) return;
    setResettingPin(true);
    const tempPin = await onResetPin(selectedVolunteer.email);
    setResettingPin(false);
    setConfirmPinReset(false);
    if (tempPin) {
      setRevealedPin(tempPin);
      setCopiedPin(false);
    }
  };

  const handleCopyPin = () => {
    if (!revealedPin) return;
    navigator.clipboard?.writeText(revealedPin).catch(() => {});
    setCopiedPin(true);
    window.setTimeout(() => setCopiedPin(false), 1800);
  };

  return (
    <div className="pm-enter space-y-6">
      <div className="border-b border-[#0F291E]/10 pb-5">
        <p className="pm-mono-label text-[#997035]">03 / Roster &amp; Ledger</p>
        <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#0F291E] sm:text-4xl">
          Volunteers Directory
        </h1>
        <p className="mt-1.5 text-sm text-[#4A5D54]">
          Search registered students, review verified approved hours for offline certificates, and
          manage target hours or PIN resets.
        </p>
        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filtered.length === 0}
          className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#0F291E]/18 bg-[#FCFBF8] px-5 py-2 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[#0F291E] transition hover:border-[#B88B4A] disabled:opacity-60"
        >
          <Download className="h-4 w-4 text-[#997035]" aria-hidden="true" />
          <span>Export Filtered CSV ({filtered.length})</span>
        </button>
      </div>

      {/* Search & Filters */}
      <div className="grid gap-3 rounded-2xl border border-[#0F291E]/10 bg-[#FCFBF8] p-4 md:grid-cols-[1fr_165px_195px]">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4A5D54]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, PM-XXXX, email, college, or area…"
            className="min-h-[44px] w-full rounded-xl border border-[#0F291E]/15 bg-[#F6F3EC] pl-10 pr-3 text-sm text-[#0F291E] focus:border-[#B88B4A] focus:bg-white focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="min-h-[44px] rounded-xl border border-[#0F291E]/15 bg-[#F6F3EC] px-3 text-xs font-medium text-[#0F291E] focus:border-[#B88B4A] focus:outline-none"
        >
          <option value="All">All Statuses</option>
          <option value="Approved">Approved</option>
          <option value="Pending">Pending</option>
          <option value="Rejected">Rejected</option>
        </select>

        <select
          aria-label="Filter by group"
          value={groupFilter}
          onChange={(e) => setGroupFilter(e.target.value)}
          className="min-h-[44px] rounded-xl border border-[#0F291E]/15 bg-[#F6F3EC] px-3 text-xs font-medium text-[#0F291E] focus:border-[#B88B4A] focus:outline-none"
        >
          <option value="All">All Groups</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
          <option value="Unassigned">Unassigned</option>
        </select>
      </div>

      {/* Desktop Editorial Data Table */}
      <div className="hidden overflow-hidden rounded-3xl border border-[#0F291E]/10 bg-[#FCFBF8] md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#0F291E]/12 bg-[#EFECE3]/65">
                <th className="pm-mono-label px-5 py-4 font-medium text-[#4A5D54]">Volunteer</th>
                <th className="pm-mono-label px-4 py-4 font-medium text-[#4A5D54]">College &amp; Course</th>
                <th className="pm-mono-label px-4 py-4 font-medium text-[#4A5D54]">Group</th>
                <th className="pm-mono-label px-4 py-4 text-right font-medium text-[#4A5D54]">
                  Verified Approved Hours
                </th>
                <th className="pm-mono-label px-5 py-4 text-right font-medium text-[#4A5D54]">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0F291E]/8">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-sm text-[#4A5D54]">
                    No volunteers match your search filters.
                  </td>
                </tr>
              ) : (
                filtered.map((vol) => (
                  <tr
                    key={vol.email}
                    onClick={() => openDetail(vol)}
                    className="cursor-pointer transition hover:bg-[#F6F3EC]"
                  >
                    <td className="px-5 py-4">
                      <p className="font-display text-lg font-medium text-[#0F291E]">
                        {vol.fullName}
                      </p>
                      <p className="font-mono text-[11px] text-[#997035]">{vol.volunteerId}</p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-xs font-medium text-[#0F291E]">{vol.college}</p>
                      <p className="text-[11px] text-[#4A5D54]">{vol.courseYear}</p>
                    </td>
                    <td className="px-4 py-4 text-xs text-[#2A4035]">
                      {vol.groupId ? groupNameById.get(vol.groupId) ?? '—' : 'Unassigned'}
                    </td>
                    <td className="px-4 py-4 text-right tabular-nums">
                      <p className="font-display text-xl font-medium text-[#14532D]">
                        {vol.approvedHours}{' '}
                        <span className="font-mono text-xs text-[#4A5D54]">{hoursUnit(vol.approvedHours)}</span>
                        {vol.targetHours > 0 && (
                          <span className="ml-1 font-mono text-xs font-normal text-[#63756C]">
                            / {vol.targetHours}
                          </span>
                        )}
                      </p>
                      {vol.pendingHours > 0 && (
                        <p className="font-mono text-[10.5px] text-[#997035]">
                          +{vol.pendingHours} pending
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <span
                        className={`inline-flex rounded-full px-3 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] ${
                          vol.accountStatus === 'Approved'
                            ? 'bg-[#ECFDF5] text-[#14532D]'
                            : vol.accountStatus === 'Pending'
                              ? 'border border-[#B88B4A]/35 bg-[#FDF6EC] text-[#997035]'
                              : 'bg-[#FDF6EC] text-[#9A3412]'
                        }`}
                      >
                        {vol.accountStatus}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 md:hidden">
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#0F291E]/18 bg-[#FCFBF8] px-6 py-10 text-center text-xs text-[#4A5D54]">
            No volunteers match your search filters.
          </div>
        ) : (
          filtered.map((vol) => (
            <button
              key={vol.email}
              type="button"
              onClick={() => openDetail(vol)}
              className="w-full rounded-2xl border border-[#0F291E]/12 bg-[#FCFBF8] p-4 text-left transition active:bg-[#F6F3EC]"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-display text-xl font-medium text-[#0F291E]">{vol.fullName}</p>
                  <p className="font-mono text-[11px] text-[#997035]">{vol.volunteerId}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.1em] ${
                    vol.accountStatus === 'Approved'
                      ? 'bg-[#ECFDF5] text-[#14532D]'
                      : vol.accountStatus === 'Pending'
                        ? 'bg-[#FDF6EC] text-[#997035]'
                        : 'bg-[#FDF6EC] text-[#9A3412]'
                  }`}
                >
                  {vol.accountStatus}
                </span>
              </div>
              <p className="mt-2 text-xs text-[#2A4035]">
                {vol.college} · {vol.courseYear}
              </p>
              <div className="mt-3 flex items-center justify-between border-t border-[#0F291E]/10 pt-2.5 text-xs">
                <span className="text-[#4A5D54]">
                  {vol.groupId ? groupNameById.get(vol.groupId) ?? '—' : 'Unassigned'}
                </span>
                <span className="font-mono font-semibold tabular-nums text-[#14532D]">
                  {formatHours(vol.approvedHours)}
                  {vol.targetHours > 0 ? ` / ${vol.targetHours}` : ''}
                </span>
              </div>
            </button>
          ))
        )}
      </div>

      {/* Full-Viewport Slide-Over Volunteer Dossier */}
      {selectedVolunteer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="vol-detail-title"
          onClick={() => setSelectedEmail(null)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#07150F]/72 backdrop-blur-xs sm:items-center sm:justify-end sm:p-0"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="pm-enter flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border-l border-[#D6B072]/35 bg-[#FCFBF8] shadow-2xl sm:h-full sm:max-h-screen sm:rounded-none"
          >
            {/* Dark Canopy Obsidian Dossier Header */}
            <div className="flex shrink-0 items-start justify-between gap-4 bg-[#0A1D15] px-5 py-5 text-[#FCFBF8] sm:px-7">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-[#D6B072]/45 bg-[#10291F] px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-[#E4C892]">
                    {selectedVolunteer.volunteerId}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#B4C1B8]">
                    {selectedVolunteer.accountStatus}
                  </span>
                </div>
                <h2
                  id="vol-detail-title"
                  className="mt-2 truncate font-display text-3xl font-medium text-[#FCFBF8]"
                >
                  {selectedVolunteer.fullName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEmail(null)}
                aria-label="Close volunteer detail"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#10291F] text-[#D6B072] transition hover:bg-[#17382A]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7">
              {/* Verified Hours Readout */}
              <div className="grid grid-cols-2 divide-x divide-[#0F291E]/10 overflow-hidden rounded-2xl border border-[#0F291E]/10 bg-[#F6F3EC]">
                <div className="p-4">
                  <p className="pm-mono-label text-[#4A5D54]">Verified Approved</p>
                  <p className="mt-1.5 font-display text-3xl font-medium tabular-nums text-[#14532D]">
                    {formatHours(selectedVolunteer.approvedHours)}
                  </p>
                </div>
                <div className="p-4">
                  <p className="pm-mono-label text-[#4A5D54]">Pending Hours</p>
                  <p className="mt-1.5 font-display text-3xl font-medium tabular-nums text-[#997035]">
                    {formatHours(selectedVolunteer.pendingHours)}
                  </p>
                </div>
              </div>

              {selectedVolunteer.accountStatus === 'Rejected' && (
                <div className="rounded-2xl border border-[#B45309]/35 bg-[#FDF6EC] p-4">
                  <p className="text-xs text-[#7C2D12]">
                    This registration was rejected. Approve it if that was a mistake.
                  </p>
                  <button
                    type="button"
                    disabled={approving}
                    onClick={() => handleApproveRejected(selectedVolunteer)}
                    className="mt-2.5 min-h-[44px] rounded-full bg-[#0A1D15] px-5 py-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#FCFBF8] hover:bg-[#17382A] disabled:opacity-60"
                  >
                    {approving ? 'Approving…' : 'Approve This Volunteer'}
                  </button>
                </div>
              )}

              {/* Profile Details */}
              <dl className="grid gap-3.5 rounded-2xl border border-[#0F291E]/10 bg-white p-4 text-xs sm:grid-cols-2">
                <div>
                  <dt className="pm-mono-label text-[#4A5D54]">Email ID</dt>
                  <dd className="mt-1 break-all text-[#0F291E]">{selectedVolunteer.email}</dd>
                </div>
                <div>
                  <dt className="pm-mono-label text-[#4A5D54]">Phone</dt>
                  <dd className="mt-1 font-mono text-[#0F291E]">+91 {selectedVolunteer.phone}</dd>
                </div>
                <div>
                  <dt className="pm-mono-label text-[#4A5D54]">Emergency Contact</dt>
                  <dd className="mt-1 text-[#0F291E]">
                    {selectedVolunteer.emergencyContact.name} (+91{' '}
                    {selectedVolunteer.emergencyContact.phone})
                  </dd>
                </div>
                <div>
                  <dt className="pm-mono-label text-[#4A5D54]">Gender &amp; City/Area</dt>
                  <dd className="mt-1 text-[#0F291E]">
                    {selectedVolunteer.gender} · {selectedVolunteer.cityArea}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="pm-mono-label text-[#4A5D54]">College, Roll No. &amp; Course</dt>
                  <dd className="mt-1 text-[#0F291E]">
                    {selectedVolunteer.college} ({selectedVolunteer.collegeRollNumber}) ·{' '}
                    {selectedVolunteer.courseYear}
                  </dd>
                </div>
                {selectedVolunteer.skillsInterests.length > 0 && (
                  <div className="sm:col-span-2">
                    <dt className="pm-mono-label text-[#4A5D54]">Skills &amp; Interests</dt>
                    <dd className="mt-1.5 flex flex-wrap gap-1.5">
                      {selectedVolunteer.skillsInterests.map((s) => (
                        <span
                          key={s}
                          className="rounded-full border border-[#0F291E]/12 bg-[#F6F3EC] px-2.5 py-0.5 text-[11px] text-[#2A4035]"
                        >
                          {s}
                        </span>
                      ))}
                    </dd>
                  </div>
                )}
              </dl>

              {/* Group & Target Hours Controls */}
              <div className="space-y-3 rounded-2xl border border-[#0F291E]/10 bg-[#F6F3EC] p-4">
                <p className="pm-mono-label text-[#997035]">Group &amp; Target Hours</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="detail-group"
                      className="pm-mono-label block text-[#4A5D54]"
                    >
                      Assigned Group
                    </label>
                    <select
                      id="detail-group"
                      value={editGroupId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setEditGroupId(nextId);
                        if (!editCustomTarget) {
                          const g = groups.find((x) => x.id === nextId);
                          if (g) setEditTargetHours(String(g.defaultTargetHours));
                        }
                      }}
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#0F291E]/18 bg-white px-3 text-xs text-[#0F291E]"
                    >
                      <option value="">Unassigned</option>
                      {groups.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name} ({formatHours(g.defaultTargetHours)})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="detail-target-hours"
                      className="pm-mono-label block text-[#4A5D54]"
                    >
                      Target Hours (0 = None)
                    </label>
                    <input
                      id="detail-target-hours"
                      type="number"
                      min="0"
                      max="500"
                      step="1"
                      value={editTargetHours}
                      onChange={(e) => {
                        setEditTargetHours(e.target.value);
                        setEditCustomTarget(true);
                      }}
                      className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#0F291E]/18 bg-white px-3 font-mono text-sm font-semibold tabular-nums text-[#0F291E]"
                    />
                  </div>
                </div>

                <label className="flex min-h-[44px] items-center gap-2 text-xs text-[#2A4035]">
                  <input
                    type="checkbox"
                    checked={editCustomTarget}
                    onChange={(e) => {
                      const nextCustom = e.target.checked;
                      setEditCustomTarget(nextCustom);
                      if (!nextCustom) {
                        const g = groups.find((x) => x.id === editGroupId);
                        if (g) setEditTargetHours(String(g.defaultTargetHours));
                      }
                    }}
                    className="h-4 w-4 rounded border-[#0F291E]/25 accent-[#0A1D15]"
                  />
                  <span>Custom individual override (do not overwrite on group updates)</span>
                </label>

                <button
                  type="button"
                  disabled={savingTarget}
                  onClick={handleSaveTarget}
                  className="min-h-[44px] rounded-full bg-[#0A1D15] px-5 py-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#FCFBF8] transition hover:bg-[#17382A] disabled:opacity-60"
                >
                  {savingTarget ? 'Saving…' : 'Save Group & Target Hours'}
                </button>
              </div>

              {/* 1-Click Reset 4-Digit PIN */}
              <div className="space-y-3 rounded-2xl border border-[#0F291E]/10 bg-[#F6F3EC] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="pm-mono-label text-[#997035]">Login PIN Recovery</p>
                    <p className="mt-1 text-[11px] text-[#4A5D54]">
                      Generates a fresh temporary 4-digit PIN to share directly with the student.
                    </p>
                  </div>
                  {!confirmPinReset && (
                    <button
                      type="button"
                      onClick={() => setConfirmPinReset(true)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#0F291E]/18 bg-white px-4 py-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#0F291E] transition hover:border-[#B88B4A]"
                    >
                      <KeyRound className="h-3.5 w-3.5 text-[#997035]" aria-hidden="true" />
                      <span>Reset 4-Digit PIN</span>
                    </button>
                  )}
                </div>

                {confirmPinReset && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#B45309]/35 bg-[#FDF6EC] px-3.5 py-3">
                    <p className="text-xs font-medium text-[#7C2D12]">
                      Issue a new 4-digit PIN for {selectedVolunteer.fullName}?
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmPinReset(false)}
                        className="min-h-[44px] rounded-full border border-[#0F291E]/18 bg-white px-3.5 text-xs font-medium text-[#0F291E]"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={resettingPin}
                        onClick={handleConfirmPinReset}
                        className="min-h-[44px] rounded-full bg-[#9A3412] px-4 font-mono text-[10.5px] uppercase tracking-[0.1em] text-white hover:bg-[#7C2D12] disabled:opacity-60"
                      >
                        {resettingPin ? 'Generating…' : 'Confirm Reset'}
                      </button>
                    </div>
                  </div>
                )}

                {revealedPin && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D6B072]/45 bg-[#0A1D15] px-4 py-3 text-[#FCFBF8]">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#D6B072]">
                        Temporary 4-Digit PIN (Save or share now)
                      </p>
                      <p className="mt-0.5 font-mono text-2xl font-bold tracking-[0.28em] text-[#FCFBF8]">
                        {revealedPin}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleCopyPin}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#D6B072] px-3.5 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#0A1D15]"
                      >
                        {copiedPin ? (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{copiedPin ? 'Copied' : 'Copy'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setRevealedPin(null)}
                        aria-label="Dismiss PIN box"
                        className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#10291F] text-[#D6B072]"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Chronological Work Ledger */}
              <div>
                <p className="pm-mono-label mb-3 text-[#4A5D54]">
                  Work History ({selectedSubmissions.length})
                </p>
                {selectedSubmissions.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-[#0F291E]/18 px-4 py-6 text-center text-xs text-[#4A5D54]">
                    No work logs submitted yet by this volunteer.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {selectedSubmissions.map((sub) => (
                      <div
                        key={sub.id}
                        className="rounded-2xl border border-[#0F291E]/10 bg-white p-4 text-xs"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="font-display text-lg font-medium text-[#0F291E]">
                              {sub.workTitle}
                            </p>
                            <p className="text-[11px] text-[#4A5D54]">
                              {formatShortDate(sub.workDate)} · {sub.whereLocation}
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.08em] ${
                              sub.status === 'Approved'
                                ? 'bg-[#ECFDF5] text-[#14532D]'
                                : sub.status === 'Needs Revision'
                                  ? 'bg-[#FDF6EC] text-[#9A3412]'
                                  : 'bg-[#EFECE3] text-[#2A4035]'
                            }`}
                          >
                            {sub.status}
                          </span>
                        </div>
                        <p className="mt-1.5 font-mono text-[11px] tabular-nums text-[#2A4035]">
                          {sub.status === 'Approved'
                            ? `Approved: ${formatHours(sub.approvedHours)} (Claimed: ${formatHours(sub.claimedHours)})`
                            : `Claimed: ${formatHours(sub.claimedHours)}`}
                        </p>
                        {sub.status === 'Approved' &&
                          (hoursEdit?.id === sub.id ? (
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <input
                                type="number"
                                min="0"
                                max="500"
                                step="0.5"
                                aria-label={`Approved hours for ${sub.workTitle}`}
                                value={hoursEdit.hours}
                                onChange={(e) => setHoursEdit({ id: sub.id, hours: e.target.value })}
                                className="min-h-[44px] w-24 rounded-xl border border-[#0F291E]/18 bg-white px-3 font-mono text-sm"
                              />
                              <button
                                type="button"
                                disabled={savingHours}
                                onClick={() => handleSaveHours(sub)}
                                className="min-h-[44px] rounded-full bg-[#0A1D15] px-4 text-xs font-medium text-[#FCFBF8] disabled:opacity-60"
                              >
                                {savingHours ? 'Saving…' : 'Save Hours'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setHoursEdit(null)}
                                className="min-h-[44px] rounded-full border border-[#0F291E]/18 bg-white px-4 text-xs font-medium"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setHoursEdit({ id: sub.id, hours: String(sub.approvedHours) })
                              }
                              className="inline-flex min-h-[44px] items-center font-medium text-[#0F291E] underline decoration-[#B88B4A] underline-offset-4"
                            >
                              Correct Hours
                            </button>
                          ))}
                        {sub.adminNote && (
                          <p className="mt-1 text-[11px] text-[#4A5D54]">Note: {sub.adminNote}</p>
                        )}
                        {sub.photos.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap gap-2">
                            {sub.photos.map((photo, idx) => (
                              <div key={photo.fileId} className="relative">
                                <button
                                  type="button"
                                  onClick={() => onOpenLightbox(photo, sub.workTitle, sub.id, idx)}
                                  className="h-14 w-20 overflow-hidden rounded-lg border border-[#0F291E]/15"
                                >
                                  <img
                                    src={photo.thumbnailUrl}
                                    alt={sub.workTitle}
                                    className="h-full w-full object-cover"
                                  />
                                </button>
                                <button
                                  type="button"
                                  disabled={busyKey !== null}
                                  aria-busy={busyKey === `star:${sub.id}:${idx}`}
                                  onClick={() => onToggleStarPhoto(sub.id, idx)}
                                  aria-label={photo.starred ? 'Unstar photo' : 'Star photo'}
                                  className={`absolute -right-1 -top-1 inline-flex h-6 w-6 items-center justify-center rounded-full shadow-xs after:absolute after:-inset-2.5 ${
                                    photo.starred
                                      ? 'bg-[#D6B072] text-[#0A1D15]'
                                      : 'bg-white text-[#4A5D54] ring-1 ring-[#0F291E]/15'
                                  }`}
                                >
                                  {busyKey === `star:${sub.id}:${idx}` ? (
                                    <Loader2 className="h-3 w-3 animate-spin" aria-label="Saving…" />
                                  ) : (
                                    <Star
                                    className="h-3 w-3"
                                    fill={photo.starred ? 'currentColor' : 'none'}
                                    aria-hidden="true"
                                  />
                                  )}
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
