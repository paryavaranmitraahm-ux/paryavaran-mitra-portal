import { useCallback, useEffect, useState } from 'react';
import { BrandLogo } from './components/BrandLogo';
import { EcoScene3D } from './components/EcoScene3D';
import { OfficialFooter } from './components/OfficialFooter';
import { RenderModeToggle } from './components/RenderModeToggle';
import { BRANDING, DEMO_CREDENTIALS } from './config/branding';
import { useAdaptive3D } from './hooks/useAdaptive3D';
import {
  loadSession,
  logout,
  onSessionExpired,
  resetDemoDatabase,
} from './lib/api';
import { checkSavedStudent } from './lib/sessionGuard';
import { AdminDashboardShell } from './screens/AdminDashboardShell';
import { AdminLoginScreen } from './screens/AdminLoginScreen';
import { LandingScreen } from './screens/LandingScreen';
import { RegistrationScreen } from './screens/RegistrationScreen';
import { StudentDashboardShell } from './screens/StudentDashboardShell';
import { StudentLoginScreen } from './screens/StudentLoginScreen';
import { WaitingScreen } from './screens/WaitingScreen';
import type { AuthSession, PortalRoute, Volunteer } from './types/portal';

function getInitialSkipIntro(): boolean {
  if (typeof window === 'undefined') return true;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const adaptive3D = useAdaptive3D();
  const [skipIntro] = useState<boolean>(getInitialSkipIntro);

  const [route, setRoute] = useState<PortalRoute>('landing');
  const [session, setSession] = useState<AuthSession | null>(null);
  const [activeVolunteer, setActiveVolunteer] = useState<Volunteer | null>(null);
  const [booting, setBooting] = useState(true);
  const [restoreFailed, setRestoreFailed] = useState(false);
  const [restoreAttempt, setRestoreAttempt] = useState(0);

  const [prefillStudent, setPrefillStudent] = useState<{ email: string; pin: string }>({
    email: '',
    pin: '',
  });
  const [prefillAdminPasscode, setPrefillAdminPasscode] = useState('');
  const [demoNotice, setDemoNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const saved = loadSession();
    if (!saved) {
      setBooting(false);
      return;
    }

    if (saved.role === 'admin') {
      setSession(saved);
      setRoute('admin-dashboard');
      setBooting(false);
      return;
    }

    setRestoreFailed(false);
    checkSavedStudent(saved.email).then((check) => {
      if (!active) return;
      if (check.kind === 'retry') {
        setRestoreFailed(true);
        return;
      }
      if (check.kind === 'valid') {
        setSession(saved);
        setActiveVolunteer(check.volunteer);
        setRoute(check.volunteer.accountStatus === 'Approved' ? 'student-dashboard' : 'waiting');
      } else {
        logout();
      }
      setBooting(false);
    });

    return () => {
      active = false;
    };
  }, [restoreAttempt]);

  const navigate = useCallback((next: PortalRoute) => {
    setDemoNotice(null);
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleStudentAuthenticated = useCallback(
    (nextSession: AuthSession, volunteer: Volunteer) => {
      setSession(nextSession);
      setActiveVolunteer(volunteer);
      setPrefillStudent({ email: '', pin: '' });
      setRoute(volunteer.accountStatus === 'Approved' ? 'student-dashboard' : 'waiting');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [],
  );

  const handleAdminAuthenticated = useCallback((nextSession: AuthSession) => {
    setSession(nextSession);
    setActiveVolunteer(null);
    setPrefillAdminPasscode('');
    setRoute('admin-dashboard');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleLogout = useCallback(async () => {
    await logout();
    setSession(null);
    setActiveVolunteer(null);
    setPrefillStudent({ email: '', pin: '' });
    setPrefillAdminPasscode('');
    setRoute('landing');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  // Only while signed in: a late reply after a manual sign-out must not move the visitor.
  useEffect(
    () => (session ? onSessionExpired(() => void handleLogout()) : undefined),
    [session, handleLogout],
  );

  const handleQuickFillLogin = useCallback((preset: 'approved' | 'pending' | 'admin') => {
    setDemoNotice(null);
    if (preset === 'approved') {
      setPrefillStudent({
        email: DEMO_CREDENTIALS.approvedStudentEmail,
        pin: DEMO_CREDENTIALS.approvedStudentPin,
      });
      setRoute('student-login');
    } else if (preset === 'pending') {
      setPrefillStudent({
        email: DEMO_CREDENTIALS.pendingStudentEmail,
        pin: DEMO_CREDENTIALS.pendingStudentPin,
      });
      setRoute('student-login');
    } else {
      setPrefillAdminPasscode(DEMO_CREDENTIALS.adminPasscode);
      setRoute('admin-login');
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleResetDemoData = useCallback(() => {
    resetDemoDatabase();
    setSession(null);
    setActiveVolunteer(null);
    setDemoNotice('Demo data reset to initial Ahmedabad volunteer seed state.');
  }, []);

  const isAuthenticatedShell = route === 'student-dashboard' || route === 'admin-dashboard';
  const isLanding = route === 'landing';

  if (booting) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#0A1D15] text-[#F6F3EC]">
        <BrandLogo size="lg" tone="light" />
        {restoreFailed ? (
          <>
            <p role="alert" className="max-w-sm px-4 text-center text-sm text-[#CBD5CE]">
              Could not reach the server. You are still signed in.
            </p>
            <button
              type="button"
              onClick={() => setRestoreAttempt((n) => n + 1)}
              className="whitespace-nowrap rounded-full border border-[#D6B072]/55 bg-[#D6B072] px-4 py-2 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#0A1D15] transition hover:bg-[#E4C892]"
            >
              Retry
            </button>
          </>
        ) : (
          <p className="pm-mono-label text-[#D6B072]">Loading {BRANDING.name}…</p>
        )}
      </div>
    );
  }

  return (
    <div
      data-portal-route={route}
      className={`relative flex min-h-screen flex-col overflow-x-clip ${
        isAuthenticatedShell ? 'bg-[#F6F3EC]' : isLanding ? 'bg-[#0A1D15]' : 'bg-[#0A1D15]'
      }`}
    >
      {/* Adaptive 3D / Lite Mode background (mounted on public & waiting routes only) */}
      {!isAuthenticatedShell && (
        <EcoScene3D
          mode={adaptive3D.effectiveMode}
          isSoftwareGl={adaptive3D.isSoftwareGl}
          skipIntro={skipIntro || route !== 'landing'}
          variant={route === 'landing' ? 'hero' : 'ambient'}
          onFrameTime={adaptive3D.reportFrameTime}
          onWebGlError={adaptive3D.reportWebGlError}
        />
      )}

      {/* Authenticated Dashboard Shells */}
      {route === 'student-dashboard' && activeVolunteer && (
        <StudentDashboardShell volunteer={activeVolunteer} onLogout={handleLogout} />
      )}

      {route === 'admin-dashboard' && session?.role === 'admin' && (
        <AdminDashboardShell session={session} onLogout={handleLogout} />
      )}

      {/* Public & Approval-Gated Layout */}
      {!isAuthenticatedShell && (
        <>
          {/* Luxury Editorial Translucent Obsidian Top Bar */}
          <header
            className={`z-30 border-b border-[#D6B072]/18 bg-[#0A1D15]/82 backdrop-blur-md ${
              isLanding ? 'sticky top-0' : 'relative'
            }`}
          >
            <div className="mx-auto flex h-[72px] max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
              <button
                type="button"
                onClick={() => navigate(activeVolunteer ? 'waiting' : 'landing')}
                className="flex min-h-[44px] shrink-0 items-center gap-3 text-left focus-visible:outline-2"
              >
                <BrandLogo size="sm" tone="light" />
                <div className="min-w-0">
                  <span className="block whitespace-nowrap font-display text-lg font-medium tracking-tight text-[#FCFBF8] sm:text-xl">
                    {BRANDING.name}
                  </span>
                  <span className="hidden whitespace-nowrap font-mono text-[9.5px] uppercase tracking-[0.16em] text-[#D6B072]/90 sm:block">
                    Est. {BRANDING.foundedYear} · Ahmedabad · UN ECOSOC
                  </span>
                </div>
              </button>

              {route !== 'waiting' && (
                <nav
                  aria-label="Primary navigation"
                  className="hidden items-center gap-8 md:flex"
                >
                  <button
                    type="button"
                    onClick={() => navigate('landing')}
                    className={`whitespace-nowrap shrink-0 font-mono text-[11px] uppercase tracking-[0.14em] transition hover:text-[#E4C892] ${
                      route === 'landing' ? 'text-[#E4C892]' : 'text-[#CBD5CE]'
                    }`}
                  >
                    Overview
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('student-login')}
                    className={`whitespace-nowrap shrink-0 font-mono text-[11px] uppercase tracking-[0.14em] transition hover:text-[#E4C892] ${
                      route === 'student-login' ? 'text-[#E4C892]' : 'text-[#CBD5CE]'
                    }`}
                  >
                    Volunteer Login
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('admin-login')}
                    className={`whitespace-nowrap shrink-0 font-mono text-[11px] uppercase tracking-[0.14em] transition hover:text-[#E4C892] ${
                      route === 'admin-login' ? 'text-[#E4C892]' : 'text-[#CBD5CE]'
                    }`}
                  >
                    Admin Portal
                  </button>
                </nav>
              )}

              <div className="shrink-0">
                {route === 'waiting' && activeVolunteer ? (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-full border border-[#D6B072]/35 bg-[#10291F] px-4 py-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[#FCFBF8] transition hover:border-[#D6B072] hover:bg-[#17382A]"
                  >
                    Sign Out
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate('register')}
                    className="inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-full border border-[#D6B072]/55 bg-[#D6B072] px-4 py-2 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#0A1D15] transition hover:bg-[#E4C892]"
                  >
                    Register
                  </button>
                )}
              </div>
            </div>
          </header>

          {/* 3D / Lite toggle: its own row on phones, a corner pill on wider screens */}
          <div className="relative z-10 flex justify-end bg-[#0A1D15] px-4 py-2 min-[641px]:contents">
            <RenderModeToggle
              mode={adaptive3D.effectiveMode}
              supportsWebGl={adaptive3D.supportsWebGl}
              downgradeReason={adaptive3D.downgradeReason}
              onToggle={adaptive3D.toggleMode}
            />
          </div>

          <main className="relative z-10 flex flex-1 flex-col">
            {route === 'landing' && (
              <LandingScreen
                onNavigate={navigate}
                onQuickFillLogin={handleQuickFillLogin}
                onResetDemoData={handleResetDemoData}
                demoNotice={demoNotice}
              />
            )}

            {route === 'student-login' && (
              <StudentLoginScreen
                initialEmail={prefillStudent.email}
                initialPin={prefillStudent.pin}
                onSuccess={handleStudentAuthenticated}
                onNavigate={navigate}
              />
            )}

            {route === 'register' && (
              <RegistrationScreen
                onSuccess={handleStudentAuthenticated}
                onNavigate={navigate}
              />
            )}

            {route === 'admin-login' && (
              <AdminLoginScreen
                initialPasscode={prefillAdminPasscode}
                onSuccess={handleAdminAuthenticated}
                onNavigate={navigate}
              />
            )}

            {route === 'waiting' && activeVolunteer && (
              <WaitingScreen
                volunteer={activeVolunteer}
                onLogout={handleLogout}
                onStatusChange={(volunteer) => {
                  setActiveVolunteer(volunteer);
                  if (volunteer.accountStatus === 'Approved') navigate('student-dashboard');
                }}
              />
            )}
          </main>

          <OfficialFooter />

        </>
      )}
    </div>
  );
}
