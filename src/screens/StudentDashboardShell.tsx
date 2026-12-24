import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck2,
  ClipboardList,
  Home,
  Lightbulb,
  Loader2,
  LogOut,
  User,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { OfficialFooter } from '../components/OfficialFooter';
import { JoinDriveModal } from '../components/student/JoinDriveModal';
import { PhotoLightbox } from '../components/student/PhotoLightbox';
import { StudentHomeTab } from '../components/student/StudentHomeTab';
import { StudentMyWorkTab } from '../components/student/StudentMyWorkTab';
import { StudentOpenWorkTab } from '../components/student/StudentOpenWorkTab';
import { StudentProfileTab } from '../components/student/StudentProfileTab';
import { StudentProposalsTab } from '../components/student/StudentProposalsTab';
import {
  WorkCompletionModal,
  type WorkFormContext,
} from '../components/student/WorkCompletionModal';
import { BRANDING } from '../config/branding';
import {
  getStudentBootstrap,
  joinAnnouncement,
  resubmitWorkLog,
  submitProposal,
  submitWorkLog,
} from '../lib/api';
import { markReadOrReport } from '../lib/sessionGuard';
import { computeNotifications } from '../lib/notifications';
import type {
  Proposal,
  ProposalSubmitPayload,
  StudentBootstrapData,
  SubmissionPhoto,
  Volunteer,
  WorkAnnouncement,
  WorkLogSubmitPayload,
  WorkSubmission,
} from '../types/portal';

type StudentNavTab = 'home' | 'open-work' | 'my-work' | 'proposals' | 'profile';

interface StudentDashboardShellProps {
  volunteer: Volunteer;
  onLogout: () => void;
}

const NAV_ITEMS: Array<{
  id: StudentNavTab;
  index: string;
  label: string;
  shortLabel: string;
  icon: typeof Home;
}> = [
  { id: 'home', index: '01', label: 'Home', shortLabel: 'Home', icon: Home },
  { id: 'open-work', index: '02', label: 'Open Work', shortLabel: 'Open Work', icon: CalendarCheck2 },
  { id: 'my-work', index: '03', label: 'My Work', shortLabel: 'My Work', icon: ClipboardList },
  { id: 'proposals', index: '04', label: 'Proposals', shortLabel: 'Proposals', icon: Lightbulb },
  { id: 'profile', index: '05', label: 'Profile', shortLabel: 'Profile', icon: User },
];

export function StudentDashboardShell({ volunteer, onLogout }: StudentDashboardShellProps) {
  const [activeTab, setActiveTab] = useState<StudentNavTab>('home');
  const [bootstrap, setBootstrap] = useState<StudentBootstrapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [markingRead, setMarkingRead] = useState(false);
  const [joinTarget, setJoinTarget] = useState<WorkAnnouncement | null>(null);
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const [workModalContext, setWorkModalContext] = useState<WorkFormContext | null>(null);
  const [lightboxState, setLightboxState] = useState<{
    photo: SubmissionPhoto;
    title: string;
  } | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 3600);
  }, []);

  const refreshBootstrap = useCallback(async () => {
    const res = await getStudentBootstrap(volunteer.email);
    if (res.ok && res.data) {
      setBootstrap(res.data);
      setLoadError(null);
    } else {
      setLoadError(res.error ?? 'Could not load dashboard data.');
    }
    setLoading(false);
  }, [volunteer.email]);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  const currentVolunteer = bootstrap?.volunteer ?? volunteer;

  const notifications = useMemo(() => {
    if (!bootstrap) {
      return { unreadAnnouncementIds: [], hasUnreadNotice: false, totalUnreadCount: 0 };
    }
    return computeNotifications(
      bootstrap.volunteer,
      bootstrap.announcements,
      bootstrap.pinnedNotice,
    );
  }, [bootstrap]);

  const joinedOpenAnnouncements = useMemo(
    () =>
      bootstrap?.announcements.filter(
        (a) =>
          a.joinedEmails.includes(currentVolunteer.email) &&
          !bootstrap.submissions.some((s) => s.announcementId === a.id),
      ) ?? [],
    [bootstrap, currentVolunteer.email],
  );

  const revisionSubmissions = useMemo(
    () => bootstrap?.submissions.filter((s) => s.status === 'Needs Revision') ?? [],
    [bootstrap],
  );

  const handleMarkRead = async () => {
    setMarkingRead(true);
    await markReadOrReport(currentVolunteer.email, refreshBootstrap, showToast);
    setMarkingRead(false);
  };

  const handleConfirmJoin = async () => {
    if (!joinTarget) return;
    setJoinError(null);
    setJoining(true);
    const res = await joinAnnouncement(joinTarget.id, currentVolunteer.email);
    setJoining(false);
    if (!res.ok) {
      setJoinError(res.error ?? 'Could not join this drive.');
      return;
    }
    const joinedTitle = joinTarget.title;
    setJoinTarget(null);
    await refreshBootstrap();
    showToast(`Spot confirmed for "${joinedTitle}".`);
  };

  const handleSubmitNewWork = async (payload: WorkLogSubmitPayload) => {
    const res = await submitWorkLog(payload);
    if (!res.ok) return { ok: false, error: res.error };
    await refreshBootstrap();
    setActiveTab('my-work');
    showToast('Work log submitted for Ma’am’s verification.');
    return { ok: true };
  };

  const handleResubmitWork = async (submissionId: string, payload: WorkLogSubmitPayload) => {
    const res = await resubmitWorkLog(submissionId, payload);
    if (!res.ok) return { ok: false, error: res.error };
    await refreshBootstrap();
    setActiveTab('my-work');
    showToast('Updated work log resubmitted for review.');
    return { ok: true };
  };

  const handleSubmitProposal = async (payload: ProposalSubmitPayload) => {
    const res = await submitProposal(payload);
    if (!res.ok) return { ok: false, error: res.error };
    await refreshBootstrap();
    showToast('Proposal submitted for review.');
    return { ok: true };
  };

  const handleOpenWorkForAnnouncement = (ann: WorkAnnouncement) => {
    setWorkModalContext({ mode: 'new', announcement: ann });
  };

  const handleOpenWorkForProposal = (prop: Proposal) => {
    setWorkModalContext({ mode: 'new', proposal: prop });
  };

  const handleOpenResubmit = (sub: WorkSubmission) => {
    const linkedAnn = sub.announcementId
      ? bootstrap?.announcements.find((a) => a.id === sub.announcementId) ?? null
      : null;
    const linkedProp = sub.proposalId
      ? bootstrap?.proposals.find((p) => p.id === sub.proposalId) ?? null
      : null;
    setWorkModalContext({
      mode: 'resubmit',
      submission: sub,
      announcement: linkedAnn,
      proposal: linkedProp,
    });
  };

  const getBadgeCount = (tabId: StudentNavTab): number => {
    if (tabId === 'open-work') return notifications.unreadAnnouncementIds.length;
    if (tabId === 'my-work') return revisionSubmissions.length;
    return 0;
  };

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];

  const switchTab = (tab: StudentNavTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <div className="relative z-10 flex min-h-screen overflow-x-hidden bg-[#F6F3EC]">
      {/* Dark Canopy Obsidian Desktop Sidebar */}
      <aside className="pm-scroll-dark sticky top-0 hidden h-screen w-[272px] shrink-0 flex-col border-r border-[#D6B072]/20 bg-[#0A1D15] text-[#FCFBF8] lg:flex">
        <div className="flex items-center gap-3 border-b border-[#D6B072]/18 px-6 py-6">
          <BrandLogo size="md" tone="light" />
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-medium tracking-tight text-[#FCFBF8]">
              {BRANDING.name}
            </p>
            <p className="pm-mono-label mt-0.5 text-[#D6B072]">Student Portal</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3.5 py-5" aria-label="Student dashboard navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeTab;
            const badgeCount = getBadgeCount(item.id);
            const isAmber = item.id === 'my-work';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id)}
                className={`relative flex min-h-[46px] w-full items-center justify-between gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-[#10291F] text-[#FCFBF8] ring-1 ring-[#D6B072]/35'
                    : 'text-[#B4C1B8] hover:bg-[#10291F]/60 hover:text-[#FCFBF8]'
                }`}
              >
                {isActive && (
                  <span
                    className="absolute left-0 top-2.5 bottom-2.5 w-[2.5px] rounded-full bg-[#D6B072]"
                    aria-hidden="true"
                  />
                )}
                <span className="flex min-w-0 items-center gap-3">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#D6B072]' : 'text-[#7F9487]'}`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="flex items-center gap-2">
                  {badgeCount > 0 ? (
                    <span
                      className={`inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                        isAmber
                          ? 'bg-[#D6B072] text-[#0A1D15]'
                          : 'bg-[#2D6A4F] text-[#FCFBF8] ring-1 ring-[#7EB892]/40'
                      }`}
                    >
                      {badgeCount}
                    </span>
                  ) : (
                    <span className="font-mono text-[10px] text-[#5B7264]">{item.index}</span>
                  )}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#D6B072]/18 p-5">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#D6B072]/35 bg-[#10291F] text-[#D6B072]">
              <User className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[#FCFBF8]">
                {currentVolunteer.fullName}
              </p>
              <p className="font-mono text-[11px] text-[#D6B072]">
                {currentVolunteer.volunteerId}
              </p>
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

      {/* Main Editorial Workspace */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
        {/* Refined Limestone Sticky Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#0F291E]/10 bg-[#FCFBF8]/95 px-4 backdrop-blur-md sm:px-6 lg:px-10">
          <div className="flex min-w-0 items-center gap-3">
            <BrandLogo size="sm" tone="dark" className="lg:hidden" />
            <div className="min-w-0">
              <p className="hidden font-mono text-[10px] uppercase tracking-[0.14em] text-[#997035] sm:block">
                {currentNav.index} / Volunteer Workspace
              </p>
              <p className="truncate font-display text-lg font-medium text-[#0F291E]">
                {currentNav.label}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-2 rounded-full border border-[#0F291E]/10 bg-[#F6F3EC] px-3.5 py-1.5 text-xs text-[#2A4035] sm:inline-flex">
              <span>{currentVolunteer.fullName}</span>
              <span className="text-[#B88B4A]">·</span>
              <span className="font-mono font-medium text-[#0F291E]">
                {currentVolunteer.volunteerId}
              </span>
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

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
          {loading ? (
            <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 text-sm text-[#4A5D54]">
              <Loader2 className="h-5 w-5 animate-spin text-[#B88B4A]" aria-hidden="true" />
              <span className="pm-mono-label text-[#4A5D54]">Loading volunteer workspace…</span>
            </div>
          ) : !bootstrap ? (
            <div
              role="alert"
              className="rounded-2xl border border-[#9A3412]/30 bg-[#FDF6EC] p-5 text-sm text-[#9A3412]"
            >
              {loadError ?? 'Unable to load dashboard data.'}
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
              {activeTab === 'home' && (
                <StudentHomeTab
                  volunteer={bootstrap.volunteer}
                  group={bootstrap.group}
                  pinnedNotice={bootstrap.pinnedNotice}
                  notifications={notifications}
                  joinedOpenAnnouncements={joinedOpenAnnouncements}
                  revisionSubmissions={revisionSubmissions}
                  markingRead={markingRead}
                  onMarkRead={handleMarkRead}
                  onGoToOpenWork={() => switchTab('open-work')}
                  onOpenWorkFormForAnnouncement={handleOpenWorkForAnnouncement}
                  onOpenResubmit={handleOpenResubmit}
                />
              )}

              {activeTab === 'open-work' && (
                <StudentOpenWorkTab
                  volunteerEmail={bootstrap.volunteer.email}
                  announcements={bootstrap.announcements}
                  submissions={bootstrap.submissions}
                  unreadAnnouncementIds={notifications.unreadAnnouncementIds}
                  onRequestJoin={(ann) => {
                    setJoinError(null);
                    setJoinTarget(ann);
                  }}
                  onSubmitWorkForAnnouncement={handleOpenWorkForAnnouncement}
                />
              )}

              {activeTab === 'my-work' && (
                <StudentMyWorkTab
                  submissions={bootstrap.submissions}
                  onOpenLightbox={(photo, title) => setLightboxState({ photo, title })}
                  onEditResubmit={handleOpenResubmit}
                />
              )}

              {activeTab === 'proposals' && (
                <StudentProposalsTab
                  volunteerEmail={bootstrap.volunteer.email}
                  proposals={bootstrap.proposals}
                  onSubmitProposal={handleSubmitProposal}
                  onLogWorkForProposal={handleOpenWorkForProposal}
                />
              )}

              {activeTab === 'profile' && (
                <StudentProfileTab volunteer={bootstrap.volunteer} group={bootstrap.group} />
              )}
            </>
          )}
        </main>

        <OfficialFooter compact />
      </div>

      {/* Solid Opaque Obsidian Mobile 5-Tab Bottom Navigation */}
      <nav
        aria-label="Mobile student navigation"
        className="fixed bottom-0 left-0 right-0 z-30 grid h-16 grid-cols-5 border-t border-[#D6B072]/25 bg-[#0A1D15] lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item.id === activeTab;
          const badgeCount = getBadgeCount(item.id);
          const isAmber = item.id === 'my-work';
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => switchTab(item.id)}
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
                {badgeCount > 0 && (
                  <span
                    className={`absolute -right-2 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 font-mono text-[9px] font-bold tabular-nums ${
                      isAmber ? 'bg-[#D6B072] text-[#0A1D15]' : 'bg-[#2D6A4F] text-white'
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </span>
              <span className="max-w-full truncate px-0.5">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      <JoinDriveModal
        announcement={joinTarget}
        submitting={joining}
        error={joinError}
        onConfirm={handleConfirmJoin}
        onCancel={() => {
          if (!joining) setJoinTarget(null);
        }}
      />

      <WorkCompletionModal
        context={workModalContext}
        volunteerEmail={currentVolunteer.email}
        onClose={() => setWorkModalContext(null)}
        onSubmitNew={handleSubmitNewWork}
        onResubmit={handleResubmitWork}
      />

      <PhotoLightbox
        photo={lightboxState?.photo ?? null}
        title={lightboxState?.title}
        onClose={() => setLightboxState(null)}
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
