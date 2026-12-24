import { hoursUnit } from '../../lib/formatHours';
import { useState } from 'react';
import { Edit3, Plus, Search, Trash2, Users, X } from 'lucide-react';
import type { GroupPayload, Volunteer, VolunteerGroup } from '../../types/portal';

interface AdminGroupsTabProps {
  groups: VolunteerGroup[];
  volunteers: Volunteer[];
  onCreateGroup: (payload: GroupPayload) => Promise<string | null>;
  onUpdateGroup: (
    groupId: string,
    payload: GroupPayload,
    options: { applyToNonCustomMembers: boolean },
  ) => Promise<string | null>;
  onDeleteGroup: (groupId: string) => Promise<void>;
  onAssignVolunteers: (groupId: string, emails: string[]) => Promise<void>;
}

export function AdminGroupsTab({
  groups,
  volunteers,
  onCreateGroup,
  onUpdateGroup,
  onDeleteGroup,
  onAssignVolunteers,
}: AdminGroupsTabProps) {
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<VolunteerGroup | null>(null);
  const [name, setName] = useState('');
  const [defaultHours, setDefaultHours] = useState('30');
  const [description, setDescription] = useState('');
  const [applyToNonCustom, setApplyToNonCustom] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [savingGroup, setSavingGroup] = useState(false);

  const [membersGroup, setMembersGroup] = useState<VolunteerGroup | null>(null);
  const [selectedEmails, setSelectedEmails] = useState<Set<string>>(new Set());
  const [memberSearch, setMemberSearch] = useState('');
  const [savingMembers, setSavingMembers] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const groupNameById = new Map(groups.map((g) => [g.id, g.name]));

  const openCreateModal = () => {
    setEditingGroup(null);
    setName('');
    setDefaultHours('30');
    setDescription('');
    setApplyToNonCustom(true);
    setFormError(null);
    setGroupModalOpen(true);
  };

  const openEditModal = (group: VolunteerGroup) => {
    setEditingGroup(group);
    setName(group.name);
    setDefaultHours(String(group.defaultTargetHours));
    setDescription(group.description);
    setApplyToNonCustom(true);
    setFormError(null);
    setGroupModalOpen(true);
  };

  const handleSaveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const parsedHours = Number.parseFloat(defaultHours);
    if (!Number.isFinite(parsedHours) || parsedHours < 0 || parsedHours > 500) {
      setFormError('Default target hours must be between 0 and 500.');
      return;
    }

    const payload: GroupPayload = {
      name,
      defaultTargetHours: parsedHours,
      description,
    };

    setSavingGroup(true);
    const err = editingGroup
      ? await onUpdateGroup(editingGroup.id, payload, {
          applyToNonCustomMembers: applyToNonCustom,
        })
      : await onCreateGroup(payload);
    setSavingGroup(false);

    if (err) {
      setFormError(err);
      return;
    }
    setGroupModalOpen(false);
  };

  const openManageMembers = (group: VolunteerGroup) => {
    setMembersGroup(group);
    setMemberSearch('');
    setSelectedEmails(
      new Set(volunteers.filter((v) => v.groupId === group.id).map((v) => v.email)),
    );
  };

  const toggleMember = (email: string) => {
    setSelectedEmails((prev) => {
      const next = new Set(prev);
      if (next.has(email)) next.delete(email);
      else next.add(email);
      return next;
    });
  };

  const handleSaveMembers = async () => {
    if (!membersGroup) return;
    setSavingMembers(true);
    await onAssignVolunteers(membersGroup.id, Array.from(selectedEmails));
    setSavingMembers(false);
    setMembersGroup(null);
  };

  const filteredVolunteers = volunteers.filter((v) => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      v.fullName.toLowerCase().includes(q) ||
      v.college.toLowerCase().includes(q) ||
      v.volunteerId.toLowerCase().includes(q) ||
      v.email.toLowerCase().includes(q)
    );
  });

  return (
    <div className="pm-enter space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#0F291E]/10 pb-5">
        <div>
          <p className="pm-mono-label text-[#997035]">04 / Cohorts &amp; Targets</p>
          <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#0F291E] sm:text-4xl">
            Groups &amp; Target Hours
          </h1>
          <p className="mt-1.5 text-sm text-[#4A5D54]">
            Organize volunteers by college or team, configure default hour targets, and assign
            registered students in one click.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#0A1D15] px-6 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#FCFBF8] transition hover:bg-[#17382A]"
        >
          <Plus className="h-4 w-4 text-[#D6B072]" aria-hidden="true" />
          <span>Create Group</span>
        </button>
      </div>

      {/* Architectural Groups Grid */}
      {groups.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#0F291E]/18 bg-[#FCFBF8] px-6 py-14 text-center">
          <p className="font-display text-xl text-[#0F291E]">No volunteer groups yet.</p>
          <p className="mt-1 text-xs text-[#4A5D54]">
            Create a group to assign default target hours to cohorts of students.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {groups.map((group) => {
            const members = volunteers.filter((v) => v.groupId === group.id);
            const customCount = members.filter((v) => v.customTarget !== null).length;

            return (
              <article
                key={group.id}
                className="flex flex-col rounded-3xl border border-[#0F291E]/10 bg-[#FCFBF8] p-5 sm:p-6"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="font-display text-2xl font-medium text-[#0F291E]">
                      {group.name}
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#4A5D54]">
                      {group.description || 'No description added.'}
                    </p>
                  </div>
                  <div className="shrink-0 rounded-2xl border border-[#D6B072]/35 bg-[#0A1D15] px-3.5 py-2.5 text-center text-[#FCFBF8]">
                    <p className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#D6B072]">
                      Default
                    </p>
                    <p className="mt-0.5 font-display text-2xl font-medium tabular-nums">
                      {group.defaultTargetHours}
                      <span className="ml-0.5 font-mono text-[10px] text-[#B4C1B8]">{hoursUnit(group.defaultTargetHours)}</span>
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-[#2A4035]">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0F291E]/12 bg-[#F6F3EC] px-3 py-1 font-mono text-[10.5px] font-medium tabular-nums">
                    <Users className="h-3.5 w-3.5 text-[#997035]" aria-hidden="true" />
                    {members.length} {members.length === 1 ? 'member' : 'members'}
                  </span>
                  {customCount > 0 && (
                    <span className="font-mono text-[10.5px] text-[#997035]">
                      {customCount} custom override{customCount === 1 ? '' : 's'}
                    </span>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[#0F291E]/10 pt-4">
                  <button
                    type="button"
                    onClick={() => openManageMembers(group)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#0A1D15] px-4 py-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#FCFBF8] transition hover:bg-[#17382A]"
                  >
                    <Users className="h-3.5 w-3.5 text-[#D6B072]" aria-hidden="true" />
                    <span>Manage Members</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(group)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#0F291E]/18 bg-white px-4 py-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#0F291E] transition hover:border-[#B88B4A]"
                  >
                    <Edit3 className="h-3.5 w-3.5 text-[#997035]" aria-hidden="true" />
                    <span>Edit Group &amp; Hours</span>
                  </button>
                  {confirmDeleteId === group.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteGroup(group.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[44px] rounded-full bg-[#9A3412] px-3.5 font-mono text-[10px] uppercase tracking-[0.08em] text-white hover:bg-[#7C2D12]"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[44px] rounded-full border border-[#0F291E]/18 bg-white px-3 text-xs text-[#4A5D54]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(group.id)}
                      aria-label={`Delete ${group.name}`}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#9A3412]/25 bg-white px-3.5 py-2 font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#9A3412] transition hover:bg-[#FDF6EC]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Group Modal */}
      {groupModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="group-modal-title"
          onClick={() => !savingGroup && setGroupModalOpen(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#07150F]/72 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="pm-enter flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-[#D6B072]/35 bg-[#FCFBF8] shadow-2xl sm:rounded-3xl"
          >
            <div className="flex shrink-0 items-center justify-between gap-4 bg-[#0A1D15] px-5 py-4 text-[#FCFBF8] sm:px-6">
              <h2 id="group-modal-title" className="font-display text-2xl font-medium">
                {editingGroup ? 'Edit Group & Target Hours' : 'Create Volunteer Group'}
              </h2>
              <button
                type="button"
                onClick={() => setGroupModalOpen(false)}
                aria-label="Close group modal"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#10291F] text-[#D6B072] hover:bg-[#17382A]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={handleSaveGroup}
              className="flex min-h-0 flex-1 flex-col overflow-hidden"
              noValidate
            >
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
                <div>
                  <label htmlFor="grp-name" className="pm-mono-label block text-[#2A4035]">
                    Group Name *
                  </label>
                  <input
                    id="grp-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Nirma University Chapter"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#0F291E]/18 bg-white px-3.5 py-2 text-sm focus:border-[#B88B4A] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="grp-hours" className="pm-mono-label block text-[#2A4035]">
                    Default Target Hours * (0 = No Fixed Target)
                  </label>
                  <input
                    id="grp-hours"
                    type="number"
                    min="0"
                    max="500"
                    step="1"
                    required
                    value={defaultHours}
                    onChange={(e) => setDefaultHours(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#0F291E]/18 bg-white px-3.5 py-2 font-mono text-sm font-semibold tabular-nums text-[#0F291E] focus:border-[#B88B4A] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="grp-desc" className="pm-mono-label block text-[#2A4035]">
                    Short Description
                  </label>
                  <textarea
                    id="grp-desc"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Who belongs to this group or typical focus areas."
                    className="mt-1.5 w-full rounded-xl border border-[#0F291E]/18 bg-white px-3.5 py-2.5 text-sm focus:border-[#B88B4A] focus:outline-none"
                  />
                </div>

                {editingGroup && (
                  <label className="flex items-start gap-2.5 rounded-2xl border border-[#0F291E]/10 bg-[#F6F3EC] p-3.5 text-xs text-[#2A4035]">
                    <input
                      type="checkbox"
                      checked={applyToNonCustom}
                      onChange={(e) => setApplyToNonCustom(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-[#0F291E]/25 accent-[#0A1D15]"
                    />
                    <span>
                      Update Target Hours for all group members who don&apos;t have a custom
                      override
                    </span>
                  </label>
                )}

                {formError && (
                  <p role="alert" className="rounded-xl bg-[#FDF6EC] px-3.5 py-2.5 text-xs font-medium text-[#9A3412]">
                    {formError}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 flex-col-reverse gap-2.5 border-t border-[#0F291E]/10 bg-[#F6F3EC] px-5 py-3.5 sm:flex-row sm:justify-end sm:px-6">
                <button
                  type="button"
                  onClick={() => setGroupModalOpen(false)}
                  className="min-h-[44px] rounded-full border border-[#0F291E]/18 bg-[#FCFBF8] px-5 font-mono text-[11px] uppercase tracking-[0.1em] text-[#0F291E]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingGroup}
                  className="min-h-[44px] rounded-full bg-[#0A1D15] px-6 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#FCFBF8] hover:bg-[#17382A] disabled:opacity-60"
                >
                  {savingGroup ? 'Saving…' : editingGroup ? 'Save Group' : 'Create Group'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage Members Multi-Select Checklist Modal */}
      {membersGroup && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="members-modal-title"
          onClick={() => !savingMembers && setMembersGroup(null)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#07150F]/72 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="pm-enter flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-[#D6B072]/35 bg-[#FCFBF8] shadow-2xl sm:rounded-3xl"
          >
            <div className="flex shrink-0 items-start justify-between gap-4 bg-[#0A1D15] px-5 py-4 text-[#FCFBF8] sm:px-6">
              <div>
                <p className="pm-mono-label text-[#D6B072]">Assign Registered Volunteers</p>
                <h2
                  id="members-modal-title"
                  className="mt-1 font-display text-2xl font-medium"
                >
                  {membersGroup.name} ({selectedEmails.size} selected)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setMembersGroup(null)}
                aria-label="Close members modal"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#10291F] text-[#D6B072] hover:bg-[#17382A]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="shrink-0 border-b border-[#0F291E]/10 bg-[#F6F3EC] px-5 py-3 sm:px-6">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4A5D54]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="Search volunteers by name, college, or ID…"
                  className="min-h-[44px] w-full rounded-xl border border-[#0F291E]/15 bg-white pl-9 pr-3 text-xs focus:border-[#B88B4A] focus:outline-none"
                />
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3 sm:px-6">
              <ul className="space-y-2">
                {filteredVolunteers.map((v) => {
                  const checked = selectedEmails.has(v.email);
                  const currentGroupName = v.groupId ? groupNameById.get(v.groupId) : null;
                  return (
                    <li key={v.email}>
                      <label
                        className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3 transition ${
                          checked
                            ? 'border-[#B88B4A]/50 bg-[#F6F3EC]'
                            : 'border-[#0F291E]/10 bg-white hover:bg-[#F6F3EC]/60'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleMember(v.email)}
                          className="h-4 w-4 shrink-0 rounded border-[#0F291E]/25 accent-[#0A1D15]"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-[#0F291E]">
                            {v.fullName}{' '}
                            <span className="font-mono text-[11px] font-normal text-[#997035]">
                              {v.volunteerId}
                            </span>
                          </p>
                          <p className="truncate text-xs text-[#4A5D54]">
                            {v.college} · Current: {currentGroupName ?? 'Unassigned'}
                          </p>
                        </div>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="flex shrink-0 flex-col-reverse gap-2.5 border-t border-[#0F291E]/10 bg-[#F6F3EC] px-5 py-3.5 sm:flex-row sm:justify-end sm:px-6">
              <button
                type="button"
                onClick={() => setMembersGroup(null)}
                className="min-h-[44px] rounded-full border border-[#0F291E]/18 bg-[#FCFBF8] px-5 font-mono text-[11px] uppercase tracking-[0.1em] text-[#0F291E]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingMembers}
                onClick={handleSaveMembers}
                className="min-h-[44px] rounded-full bg-[#0A1D15] px-6 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#FCFBF8] hover:bg-[#17382A] disabled:opacity-60"
              >
                {savingMembers ? 'Saving…' : 'Save Members'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
