import { useEffect, useRef, useState } from 'react';
import { Clock, Loader2, LogOut, Mail, ShieldAlert } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { BRANDING } from '../config/branding';
import { approvalFeedback, checkSavedStudent, isStillSignedIn } from '../lib/sessionGuard';
import type { Volunteer } from '../types/portal';

interface WaitingScreenProps {
  volunteer: Volunteer;
  onLogout: () => void;
  onStatusChange: (volunteer: Volunteer) => void;
}

export function WaitingScreen({ volunteer, onLogout, onStatusChange }: WaitingScreenProps) {
  const isRejected = volunteer.accountStatus === 'Rejected';
  const [checking, setChecking] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const handleCheck = async () => {
    setChecking(true);
    setFeedback(null);
    const check = await checkSavedStudent(volunteer.email);
    // The student may have signed out while this was in flight.
    if (!mounted.current) return;
    setChecking(false);
    setFeedback(approvalFeedback(check));
    if (check.kind === 'signed-out') onLogout();
    else if (check.kind === 'valid' && isStillSignedIn(volunteer.email)) {
      onStatusChange(check.volunteer);
    }
  };

  return (
    <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-10 sm:px-6">
      <div className="pm-enter overflow-hidden rounded-3xl border border-[#D6B072]/30 bg-[#FCFBF8] shadow-2xl">
        {/* Official Canopy Obsidian Dossier Header */}
        <div className="relative overflow-hidden bg-[#0A1D15] px-6 py-7 text-[#FCFBF8] sm:px-9">
          <svg
            viewBox="0 0 320 320"
            className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 opacity-15"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="160" cy="160" r="140" stroke="#D6B072" strokeWidth="0.9" />
            <circle cx="160" cy="160" r="100" stroke="#D6B072" strokeWidth="0.7" strokeDasharray="3 6" />
            <circle cx="160" cy="160" r="64" stroke="#7EB892" strokeWidth="0.7" />
          </svg>

          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-start gap-4">
              <BrandLogo size="md" tone="light" />
              <div>
                <div className="inline-flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isRejected ? 'bg-[#EF4444]' : 'animate-pulse bg-[#D6B072]'
                    }`}
                    aria-hidden="true"
                  />
                  <p
                    className={`font-mono text-[10.5px] uppercase tracking-[0.14em] ${
                      isRejected ? 'text-[#FCA5A5]' : 'text-[#E4C892]'
                    }`}
                  >
                    Status: {isRejected ? 'Registration Not Approved' : 'Pending Orientation-Day Approval'}
                  </p>
                </div>
                <h1 className="mt-2 font-display text-3xl font-normal leading-tight text-[#FCFBF8]">
                  {isRejected ? 'Unable to Unlock Portal Access' : 'Registration Received'}
                </h1>
              </div>
            </div>

            <div className="w-fit shrink-0 rounded-xl border border-[#D6B072]/40 bg-[#10291F] px-4 py-2.5 text-left sm:text-right">
              <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[#D6B072]">
                Volunteer ID
              </p>
              <p
                data-testid="waiting-volunteer-id"
                className="mt-0.5 font-mono text-lg font-semibold tabular-nums tracking-[0.06em] text-[#FCFBF8]"
              >
                {volunteer.volunteerId}
              </p>
            </div>
          </div>
        </div>

        {/* Limestone Dossier Ledger */}
        <div className="p-6 sm:p-9">
          <div className="flex items-start gap-3 rounded-xl border border-[#B88B4A]/25 bg-[#F6F3EC] p-4">
            <span
              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                isRejected ? 'bg-[#9A3412]/10 text-[#9A3412]' : 'bg-[#0A1D15] text-[#D6B072]'
              }`}
              aria-hidden="true"
            >
              {isRejected ? <ShieldAlert className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
            </span>
            <p className="text-sm leading-relaxed text-[#2A4035]">
              {isRejected
                ? `Your registration for ${volunteer.fullName} was not approved during review. If you believe this was a mistake, please reach out to the ${BRANDING.name} office in Thaltej, Ahmedabad.`
                : 'Registration Received — Waiting for Orientation-Day Approval from Paryavaran Mitra Admin. Once approved, open tasks and work logging will unlock automatically.'}
            </p>
          </div>

          <dl className="mt-6 grid divide-y divide-[#0F291E]/10 border-y border-[#0F291E]/10 text-sm sm:grid-cols-2 sm:divide-y-0">
            <div className="py-3.5 sm:border-b sm:border-[#0F291E]/10 sm:pr-6">
              <dt className="pm-mono-label text-[#4A5D54]">Full Name</dt>
              <dd className="mt-1 font-medium text-[#0F291E]">{volunteer.fullName}</dd>
            </div>
            <div className="py-3.5 sm:border-b sm:border-l sm:border-[#0F291E]/10 sm:pl-6">
              <dt className="pm-mono-label text-[#4A5D54]">Login Email ID</dt>
              <dd className="mt-1 break-all font-medium text-[#0F291E]">{volunteer.email}</dd>
            </div>
            <div className="py-3.5 sm:border-b sm:border-[#0F291E]/10 sm:pr-6">
              <dt className="pm-mono-label text-[#4A5D54]">College / Institution</dt>
              <dd className="mt-1 font-medium text-[#0F291E]">{volunteer.college}</dd>
            </div>
            <div className="py-3.5 sm:border-b sm:border-l sm:border-[#0F291E]/10 sm:pl-6">
              <dt className="pm-mono-label text-[#4A5D54]">Roll Number · Course</dt>
              <dd className="mt-1 font-medium text-[#0F291E]">
                <span className="font-mono text-xs">{volunteer.collegeRollNumber}</span> ·{' '}
                {volunteer.courseYear}
              </dd>
            </div>
            <div className="py-3.5 sm:border-b sm:border-[#0F291E]/10 sm:pr-6">
              <dt className="pm-mono-label text-[#4A5D54]">City / Area</dt>
              <dd className="mt-1 font-medium text-[#0F291E]">{volunteer.cityArea}</dd>
            </div>
            <div className="py-3.5 sm:border-b sm:border-l sm:border-[#0F291E]/10 sm:pl-6">
              <dt className="pm-mono-label text-[#4A5D54]">Emergency Contact</dt>
              <dd className="mt-1 font-medium text-[#0F291E]">
                {volunteer.emergencyContact.name} ·{' '}
                <span className="font-mono text-xs tabular-nums">
                  {volunteer.emergencyContact.phone}
                </span>
              </dd>
            </div>
            <div className="py-3.5 sm:col-span-2">
              <dt className="pm-mono-label text-[#4A5D54]">Selected Skills &amp; Interests</dt>
              <dd className="mt-1.5 text-xs leading-relaxed text-[#2A4035]">
                {volunteer.skillsInterests.join(' · ')}
              </dd>
            </div>
            {volunteer.initialProposal && (
              <div className="border-t border-[#0F291E]/10 py-3.5 sm:col-span-2">
                <dt className="pm-mono-label text-[#4A5D54]">Optional Initial Proposal</dt>
                <dd className="mt-2 rounded-xl border border-[#B88B4A]/25 bg-[#F6F3EC] px-4 py-3 text-xs text-[#2A4035]">
                  <p className="font-semibold text-[#0F291E]">{volunteer.initialProposal.title}</p>
                  <p className="mt-1 leading-relaxed">{volunteer.initialProposal.description}</p>
                </dd>
              </div>
            )}
          </dl>

          {feedback && (
            <p
              role="status"
              className="mt-6 rounded-xl border border-[#B88B4A]/35 bg-[#FDF6EC] px-4 py-3 text-sm text-[#7C2D12]"
            >
              {feedback}
            </p>
          )}

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <a
              href={`mailto:${BRANDING.email}`}
              className="inline-flex min-h-[44px] items-center gap-2 text-xs font-medium text-[#0F291E] underline decoration-[#B88B4A] underline-offset-4 hover:text-[#997035]"
            >
              <Mail className="h-3.5 w-3.5 text-[#997035]" aria-hidden="true" />
              <span>Questions? Email {BRANDING.email}</span>
            </a>

            {!isRejected && (
              <button
                type="button"
                disabled={checking}
                onClick={handleCheck}
                className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#0A1D15] px-6 py-2.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#FCFBF8] hover:bg-[#17382A]"
              >
                {checking && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
                {checking ? 'Checking…' : 'Check Approval Status'}
              </button>
            )}

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#0F291E]/20 bg-[#F6F3EC] px-6 py-2.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#0F291E] transition hover:border-[#B88B4A] hover:bg-white focus-visible:outline-2"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
