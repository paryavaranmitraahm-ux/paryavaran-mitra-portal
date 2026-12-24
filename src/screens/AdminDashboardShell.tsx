import { useActionLock } from '../hooks/useActionLock';
import { formatHours } from '../lib/formatHours';
import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckSquare,
  ExternalLink,
  HardDrive,
  Layers,
  LogOut,
  Megaphone,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { AdminGroupsTab } from '../components/admin/AdminGroupsTab';
import { AdminNoticeDriveTab } from '../components/admin/AdminNoticeDriveTab';
import { AdminQueueTab } from '../components/admin/AdminQueueTab';
import { AdminVolunteersTab } from '../components/admin/AdminVolunteersTab';
import { AdminWorkDrivesTab } from '../components/admin/AdminWorkDrivesTab';
import { BrandLogo } from '../components/BrandLogo';
import { OfficialFooter } from '../components/OfficialFooter';
import { PhotoLightbox } from '../components/student/PhotoLightbox';
import { BRANDING } from '../config/branding';
import { formatBytesToGb } from '../lib/adminLogic';
import { bulkApprove } from '../lib/adminTools';
import {
  assignVolunteersToGroup,
  createAnnouncement,
  createGroup,
  deleteGroup,
  getAdminBootstrap,
  resetVolunteerPin,
  reviewProposal,
  reviewSubmission,
  setMockDriveLowStorage,
  toggleAnnouncementStatus,
  toggleStarPhoto,
  updateAnnouncement,
  updateGroup,
  updatePinnedNotice,
  updateVolunteerStatus,
  updateVolunteerTargetHours,
} from '../lib/api';
import type {
  AdminBootstrapData,
  AnnouncementPayload,
  AnnouncementStatus,
  AuthSession,
  GroupPayload,
  ReviewProposalPayload,
  ReviewSubmissionPayload,
  SubmissionPhoto,
  Volunteer,
  VolunteerStatusUpdatePayload,
  VolunteerTargetHoursPayload,
} from '../types/portal';

type AdminNavTab = 'queue' | 'drives' | 'volunteers' | 'groups' | 'notice';

interface AdminDashboardShellProps {
  session: AuthSession;
  onLogout: () => void;
}

const NAV_ITEMS: Array<{
  id: AdminNavTab;
  index: string;
  label: string;
  shortLabel: string;
  icon: typeof CheckSquare;
}> = [
  { id: 'queue', index: '01', label: 'Queue', shortLabel: 'Queue', icon: CheckSquare },
  { id: 'drives', index: '02', label: 'Work Drives', shortLabel: 'Drives', icon: Megaphone },
  { id: 'volunteers', index: '03', label: 'Volunteers', shortLabel: 'Volunteers', icon: Users },
  { id: 'groups', index: '04', label: 'Groups', shortLabel: 'Groups', icon: Layers },
  { id: 'notice', index: '05', label: 'Notice & Drive', shortLabel: 'Notice', icon: HardDrive },
];

export function AdminDashboardShell({ session, onLogout }: AdminDashboardShellProps) {
  const [activeTab, setActiveTab] = useState<AdminNavTab>('queue');
  const [bootstrap, setBootstrap] = useState<AdminBootstrapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [lightboxState, setLightboxState] = useState<{
    photo: SubmissionPhoto;
    title: string;
    submissionId: string;
    photoIndex: number;
  } | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  const refreshBootstrap = useCallback(async () => {
    const res = await getAdminBootstrap();
    if (res.ok && res.data) {
      setBootstrap(res.data);
      setLoadError(null);
      setLightboxState((prev) => {
        if (!prev) return null;
        const sub = res.data!.submissions.find((s) => s.id === prev.submissionId);
        const updatedPhoto = sub?.photos[prev.photoIndex];
        return updatedPhoto ? { ...prev, photo: updatedPhoto } : prev;
      });
    } else {
      setLoadError(res.error ?? 'Could not load admin dashboard data.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];

  const pendingSubmissionsCount =
    bootstrap?.submissions.filter((s) => s.status === 'Pending').length ?? 0;
  const pendingRegistrationsCount =
    bootstrap?.volunteers.filter((v) => v.accountStatus === 'Pending').length ?? 0;
  const pendingProposalsCount =
    bootstrap?.proposals.filter((p) => p.status === 'Pending').length ?? 0;
  const totalQueueBadge =
    pendingSubmissionsCount + pendingRegistrationsCount + pendingProposalsCount;

  const getBadgeCount = (id: AdminNavTab): number => {
    if (id === 'queue') return totalQueueBadge;
    return 0;
  };

  /* -------------------- Action Handlers -------------------- */

  const lock = useActionLock();

  const handleReviewSubmission = async (
    submissionId: string,
    payload: ReviewSubmissionPayload,
  ) => {
    const done = await lock.run(`review:${submissionId}:${payload.decision}`, async () => {
      const res = await reviewSubmission(submissionId, payload);
      if (!res.ok) {
        showToast(res.error ?? 'Could not update submission.');
        return false;
      }
      await refreshBootstrap();
      showToast(
        payload.decision === 'Approved'
          ? `Approved ${formatHours(res.data?.approvedHours ?? 0)} for ${res.data?.volunteerName ?? 'volunteer'}.`
          : 'Marked Needs Revision — student notified on Home.',
      );
      return true;
    });
    return done ?? false;
  };

  const handleToggleStarPhoto = async (submissionId: string, photoIndex: number) => {
    await lock.run(`star:${submissionId}:${photoIndex}`, async () => {
      const res = await toggleStarPhoto(submissionId, photoIndex);
      if (!res.ok) {
        showToast(res.error ?? 'Could not update photo highlight.');
        return;
      }
      await refreshBootstrap();
      const isStarred = res.data?.photos[photoIndex]?.starred;
      showToast(
        isStarred
          ? 'Starred · Saved to Keep_Forever_Highlights.'
          : 'Removed photo from Starred Highlights.',
      );
    });
  };

  const handleUpdateVolunteerStatus = async (
    email: string,
    payload: VolunteerStatusUpdatePayload,
  ) => {
    await lock.run(`volunteer:${email}:${payload.status}`, async () => {
      const res = await updateVolunteerStatus(email, payload);
      if (!res.ok) {
        showToast(res.error ?? 'Could not update volunteer status.');
        return;
      }
      await refreshBootstrap();
      showToast(
        payload.status === 'Approved'
          ? `${res.data?.fullName ?? 'Volunteer'} approved and unlocked.`
          : `${res.data?.fullName ?? 'Volunteer'} marked as Rejected.`,
      );
    });
  };

  const handleBulkApprove = async (
    volunteers: Volunteer[],
    payloadFor: (volunteer: Volunteer) => VolunteerStatusUpdatePayload,
    onProgress: (current: number, total: number) => void,
  ) => {
    const result = (await lock.run('bulk', () =>
      bulkApprove(volunteers, payloadFor, updateVolunteerStatus, onProgress),
    )) ?? { approved: 0, failed: [], notAttempted: volunteers.length };
    // notAttempted > 0 means the session ended and the app is signing out.
    if (result.notAttempted === 0) await refreshBootstrap();
    showToast(
      result.failed.length === 0
        ? `${result.approved} volunteers approved and unlocked.`
        : `${result.approved} approved, ${result.failed.length + result.notAttempted} still pending.`,
    );
    return result;
  };

  const handleReviewProposal = async (
    proposalId: string,
    payload: ReviewProposalPayload,
  ) => {
    await lock.run(`proposal:${proposalId}:${payload.decision}`, async () => {
      const res = await reviewProposal(proposalId, payload);
      if (!res.ok) {
        showToast(res.error ?? 'Could not review proposal.');
        return;
      }
      await refreshBootstrap();
      showToast(`Proposal ${payload.decision.toLowerCase()}.`);
    });
  };

  const handleCreateAnnouncement = async (
    payload: AnnouncementPayload,
  ): Promise<string | null> => {
    const res = await createAnnouncement(payload);
    if (!res.ok) return res.error ?? 'Could not publish announcement.';
    await refreshBootstrap();
    showToast('New work announcement published for students.');
    return null;
  };

  const handleUpdateAnnouncement = async (
    id: string,
    payload: AnnouncementPayload,
  ): Promise<string | null> => {
    const res = await updateAnnouncement(id, payload);
    if (!res.ok) return res.error ?? 'Could not update announcement.';
    await refreshBootstrap();
    showToast('Work announcement updated.');
    return null;
  };

  const handleToggleAnnouncementStatus = async (
    id: string,
    status: AnnouncementStatus,
  ) => {
    const res = await toggleAnnouncementStatus(id, status);
    if (!res.ok) {
      showToast(res.error ?? 'Could not change drive status.');
      return;
    }
    await refreshBootstrap();
    showToast(status === 'Open' ? 'Drive reopened for sign-ups.' : 'Drive closed.');
  };

  const handleUpdateTargetHours = async (
    email: string,
    payload: VolunteerTargetHoursPayload,
  ) => {
    const res = await updateVolunteerTargetHours(email, payload);
    if (!res.ok) {
      showToast(res.error ?? 'Could not save target hours.');
      return;
    }
    await refreshBootstrap();
    showToast('Volunteer group & target hours updated.');
  };

  const handleResetPin = async (email: string): Promise<string | null> => {
    const res = await resetVolunteerPin(email);
    if (!res.ok || !res.data) {
      showToast(res.error ?? 'Could not reset PIN.');
      return null;
    }
    showToast('Temporary 4-digit PIN generated.');
    return res.data.temporaryPin;
  };

  const handleCreateGroup = async (payload: GroupPayload): Promise<string | null> => {
    const res = await createGroup(payload);
    if (!res.ok) return res.error ?? 'Could not create group.';
    await refreshBootstrap();
    showToast(`Group "${res.data?.name}" created.`);
    return null;
  };

  const handleUpdateGroup = async (
    groupId: string,
    payload: GroupPayload,
    options: { applyToNonCustomMembers: boolean },
  ): Promise<string | null> => {
    const res = await updateGroup(groupId, payload, options);
    if (!res.ok) return res.error ?? 'Could not update group.';
    await refreshBootstrap();
    showToast('Group details & target hours updated.');
    return null;
  };

  const handleDeleteGroup = async (groupId: string) => {
    const res = await deleteGroup(groupId);
    if (!res.ok) {
      showToast(res.error ?? 'Could not delete group.');
      return;
    }
    await refreshBootstrap();
    showToast('Group deleted; members safely unassigned.');
  };

  const handleAssignVolunteers = async (groupId: string, emails: string[]) => {
    const res = await assignVolunteersToGroup(groupId, emails);
    if (!res.ok) {
      showToast(res.error ?? 'Could not save group members.');
      return;
    }
    await refreshBootstrap();
    showToast('Group membership saved.');
  };

  const handlePublishNotice = async (message: string): Promise<string | null> => {
    const res = await updatePinnedNotice(message);
    if (!res.ok) return res.error ?? 'Could not publish notice.';
    await refreshBootstrap();
    showToast('Pinned notice published — students see "New" badge.');
    return null;
  };

  const handleToggleLowStorageDemo = async (isLow: boolean) => {
    const res = await setMockDriveLowStorage(isLow);
    if (!res.ok) {
      showToast(res.error ?? 'Could not update storage preview.');
      return;
    }
    await refreshBootstrap();
    showToast(isLow ? 'Simulating < 5 GB Drive warning.' : 'Drive storage restored to healthy preview.');
  };

  const storageStats = bootstrap?.storageStats;

  return (
    <div className="relative z-10 flex min-h-screen overflow-x-clip bg-[#F6F3EC]">
      {/* Dark Canopy Obsidian Desktop Sidebar */}
      <aside className="pm-scroll-dark sticky top-0 hidden h-screen w-[272px] shrink-0 flex-col border-r border-[#D6B072]/20 bg-[#0A1D15] text-[#FCFBF8] lg:flex">
        <div className="flex items-center gap-3 border-b border-[#D6B072]/18 px-6 py-6">
          <BrandLogo size="md" tone="light" />
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-medium tracking-tight text-[#FCFBF8]">
              {BRANDING.name}
            </p>
            <span className="mt-1 inline-block rounded-full border border-[#D6B072]/45 bg-[#D6B072]/12 px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#E4C892]">
              Coordinator
            </span>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3.5 py-5" aria-label="Admin dashboard navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeTab;
            const badge = getBadgeCount(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  window.scrollTo({ top: 0, behavior: 'auto' });
                }}
                className={`relative flex min-h-[46px] w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#10291F] text-[#FCFBF8] ring-1 ring-[#D6B072]/35'
                    : 'text-[#B4C1B8] hover:bg-[#10291F]/60 hover:text-[#FCFBF8]'
                }`}
              >
                {isActive && (
                  <span
                    className="absolute bottom-2.5 left-0 top-2.5 w-[2.5px] rounded-full bg-[#D6B072]"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#D6B072]' : 'text-[#7F9487]'}`}
                  aria-hidden="true"
                />
                <span className="flex-1 truncate text-left">{item.label}</span>
                {badge > 0 ? (
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#D6B072] px-1.5 font-mono text-[10px] font-bold tabular-nums text-[#0A1D15]">
                    {badge}
                  </span>
                ) : (
                  <span className="font-mono text-[10px] text-[#5B7264]">{item.index}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#D6B072]/18 p-5">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D6B072]/40 bg-[#10291F] text-[#D6B072]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[#FCFBF8]">{session.displayName}</p>
              <p className="truncate text-[11px] text-[#95A59B]">{session.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#D6B072]/28 bg-[#10291F] px-3 py-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[#FCFBF8] transition hover:border-[#D6B072] hover:bg-[#17382A]"
          >
            <LogOut className="h-3.5 w-3.5 text-[#D6B072]" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#0F291E]/10 bg-[#FCFBF8]/95 px-4 backdrop-blur-md sm:px-6 lg:px-10">
          <div className="flex min-w-0 items-center gap-3">
            <BrandLogo size="sm" tone="dark" className="lg:hidden" />
            <div className="min-w-0">
              <p className="hidden font-mono text-[10px] uppercase tracking-[0.14em] text-[#997035] sm:block">
                {currentNav.index} / Coordinator Desk
              </p>
              <p className="truncate font-display text-lg font-medium text-[#0F291E]">
                {currentNav.label}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {storageStats && (
              <div className="hidden items-center gap-2 md:flex">
                {[
                  ['Google Sheet', storageStats.sheetUrl],
                  ['Photo Folder', storageStats.submissionsFolderUrl],
                ].map(([label, href]) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#0F291E]/18 bg-[#FCFBF8] px-3.5 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#0F291E] transition hover:border-[#B88B4A]"
                  >
                    {label}
                    <ExternalLink className="h-3.5 w-3.5 text-[#997035]" aria-hidden="true" />
                  </a>
                ))}
              </div>
            )}
            <span className="hidden items-center gap-2 rounded-full border border-[#0F291E]/10 bg-[#F6F3EC] px-3.5 py-1.5 text-xs text-[#2A4035] sm:inline-flex">
              <span>{session.displayName}</span>
            </span>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#0F291E]/18 bg-[#FCFBF8] px-3.5 py-1.5 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#0F291E] transition hover:border-[#B88B4A] lg:hidden"
            >
              <LogOut className="h-3.5 w-3.5 text-[#997035]" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        {/* Persistent Top < 5 GB Drive Storage Warning Banner (Across All Admin Tabs) */}
        {storageStats?.lowStorageAlert && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 border-b border-[#9A3412]/30 bg-[#7C2D12] px-4 py-3 text-xs text-[#FCFBF8] sm:px-6 lg:px-10"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#FCD34D]" aria-hidden="true" />
              <p className="font-medium">
                <strong className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#FDE68A]">
                  Drive Storage Low:
                </strong>{' '}
                Only{' '}
                <strong className="font-mono tabular-nums text-white">
                  {formatBytesToGb(storageStats.remainingBytes)}
                </strong>{' '}
                remaining of {formatBytesToGb(storageStats.limitBytes)}. Consider clearing older
                annual submission folders.
              </p>
            </div>
            <a
              href={storageStats.submissionsFolderUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full bg-[#FCFBF8] px-4 py-1.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-[#7C2D12] transition hover:bg-[#FDE68A]"
            >
              <span>Open Drive Folder to Clean Up</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
          {loading ? (
            <div className="rounded-3xl border border-[#0F291E]/10 bg-[#FCFBF8] px-6 py-16 text-center font-mono text-[11px] uppercase tracking-[0.14em] text-[#4A5D54]">
              Loading admin workspace…
            </div>
          ) : !bootstrap ? (
            <div className="rounded-3xl border border-[#9A3412]/25 bg-[#FDF6EC] px-6 py-10 text-center text-sm text-[#9A3412]">
              {loadError ?? 'Unable to load admin data.'}
            </div>
          ) : (
            <>
              {loadError && (
                <div
                  role="alert"
                  className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#9A3412]/30 bg-[#FDF6EC] px-4 py-3 text-xs text-[#9A3412]"
                >
                  <span>Could not refresh: {loadError}</span>
                  <button
                    type="button"
                    onClick={() => void refreshBootstrap()}
                    className="min-h-[44px] rounded-full border border-[#9A3412]/30 bg-white px-5 font-medium"
                  >
                    Retry
                  </button>
                </div>
              )}
              {activeTab === 'queue' && (
                <AdminQueueTab
                  volunteers={bootstrap.volunteers}
                  groups={bootstrap.groups}
                  announcements={bootstrap.announcements}
                  submissions={bootstrap.submissions}
                  proposals={bootstrap.proposals}
                  onReviewSubmission={handleReviewSubmission}
                  onToggleStarPhoto={handleToggleStarPhoto}
                  onUpdateVolunteerStatus={handleUpdateVolunteerStatus}
                  onBulkApprove={handleBulkApprove}
                  busyKey={lock.busyKey}
                  onReviewProposal={handleReviewProposal}
                  onOpenLightbox={(photo, title, submissionId, photoIndex) =>
                    setLightboxState({ photo, title, submissionId, photoIndex })
                  }
                />
              )}

              {activeTab === 'drives' && (
                <AdminWorkDrivesTab
                  announcements={bootstrap.announcements}
                  volunteers={bootstrap.volunteers}
                  submissions={bootstrap.submissions}
                  onCreateAnnouncement={handleCreateAnnouncement}
                  onUpdateAnnouncement={handleUpdateAnnouncement}
                  onToggleStatus={handleToggleAnnouncementStatus}
                />
              )}

              {activeTab === 'volunteers' && (
                <AdminVolunteersTab
                  busyKey={lock.busyKey}
                  volunteers={bootstrap.volunteers}
                  groups={bootstrap.groups}
                  submissions={bootstrap.submissions}
                  onUpdateTargetHours={handleUpdateTargetHours}
                  onResetPin={handleResetPin}
                  onUpdateVolunteerStatus={handleUpdateVolunteerStatus}
                  onReviewSubmission={handleReviewSubmission}
                  onToggleStarPhoto={handleToggleStarPhoto}
                  onOpenLightbox={(photo, title, submissionId, photoIndex) =>
                    setLightboxState({ photo, title, submissionId, photoIndex })
                  }
                />
              )}

              {activeTab === 'groups' && (
                <AdminGroupsTab
                  groups={bootstrap.groups}
                  volunteers={bootstrap.volunteers}
                  onCreateGroup={handleCreateGroup}
                  onUpdateGroup={handleUpdateGroup}
                  onDeleteGroup={handleDeleteGroup}
                  onAssignVolunteers={handleAssignVolunteers}
                />
              )}

              {activeTab === 'notice' && (
                <AdminNoticeDriveTab
                  busyKey={lock.busyKey}
                  pinnedNotice={bootstrap.pinnedNotice}
                  storageStats={bootstrap.storageStats}
                  submissions={bootstrap.submissions}
                  onPublishNotice={handlePublishNotice}
                  onToggleLowStorageDemo={handleToggleLowStorageDemo}
                  onToggleStarPhoto={handleToggleStarPhoto}
                  onOpenLightbox={(photo, title, submissionId, photoIndex) =>
                    setLightboxState({ photo, title, submissionId, photoIndex })
                  }
                />
              )}
            </>
          )}
        </main>

        <OfficialFooter compact />
      </div>

      {/* Solid Opaque Obsidian Mobile 5-Tab Bottom Navigation */}
      <nav
        aria-label="Mobile admin navigation"
        className="fixed bottom-0 left-0 right-0 z-30 grid h-16 grid-cols-5 border-t border-[#D6B072]/25 bg-[#0A1D15] lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item.id === activeTab;
          const badge = getBadgeCount(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition ${
                isActive ? 'text-[#E4C892]' : 'text-[#95A59B]'
              }`}
            >
              {isActive && (
                <span
                  className="absolute left-3 right-3 top-0 h-[2px] rounded-full bg-[#D6B072]"
                  aria-hidden="true"
                />
              )}
              <span className="relative">
                <Icon className="h-5 w-5" aria-hidden="true" />
                {badge > 0 && (
                  <span className="absolute -right-2 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#D6B072] px-1 font-mono text-[9px] font-bold tabular-nums text-[#0A1D15]">
                    {badge}
                  </span>
                )}
              </span>
              <span className="max-w-full truncate px-0.5">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Shared Photo Lightbox with Star Toggle */}
      <PhotoLightbox
        photo={lightboxState?.photo ?? null}
        title={lightboxState?.title}
        onClose={() => setLightboxState(null)}
        saving={lock.busyKey !== null}
        onToggleStar={
          lightboxState
            ? () => handleToggleStarPhoto(lightboxState.submissionId, lightboxState.photoIndex)
            : undefined
        }
      />

      {/* Confirmation Toast */}
      {toast && (
        <div
          role="status"
          className="pm-enter fixed bottom-20 left-1/2 z-40 w-[min(92vw,420px)] -translate-x-1/2 rounded-full border border-[#D6B072]/40 bg-[#0A1D15] px-5 py-3 text-center text-xs font-medium text-[#FCFBF8] shadow-xl md:bottom-6"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
