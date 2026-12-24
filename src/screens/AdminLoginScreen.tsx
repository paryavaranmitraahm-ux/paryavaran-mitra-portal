import { useEffect, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { BRANDING, DEMO_CREDENTIALS } from '../config/branding';
import { isLiveBackendMode, loginAdmin } from '../lib/api';
import type { AuthSession, PortalRoute } from '../types/portal';

interface AdminLoginScreenProps {
  initialPasscode?: string;
  onSuccess: (session: AuthSession) => void;
  onNavigate: (route: PortalRoute) => void;
}

export function AdminLoginScreen({
  initialPasscode = '',
  onSuccess,
  onNavigate,
}: AdminLoginScreenProps) {
  const [passcode, setPasscode] = useState(initialPasscode);
  const [showPasscode, setShowPasscode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialPasscode) setPasscode(initialPasscode);
  }, [initialPasscode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!passcode.trim()) {
      setError('Please enter the admin passcode.');
      return;
    }

    setSubmitting(true);
    const result = await loginAdmin(passcode);
    setSubmitting(false);

    if (!result.ok || !result.data) {
      setError(result.error ?? 'Could not sign in.');
      return;
    }

    onSuccess(result.data.session);
  };

  return (
    <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-4 py-8 sm:px-6 sm:py-12">
      <button
        type="button"
        onClick={() => onNavigate('landing')}
        className="mb-5 inline-flex min-h-[44px] w-fit items-center gap-2 rounded-full border border-[#D6B072]/25 bg-[#0A1D15]/80 px-4 font-mono text-[11px] uppercase tracking-[0.12em] text-[#E4C892] backdrop-blur-md transition hover:border-[#D6B072] hover:bg-[#10291F] focus-visible:outline-2"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to Portal</span>
      </button>

      <div className="pm-enter grid overflow-hidden rounded-3xl border border-[#D6B072]/25 bg-[#FCFBF8] shadow-2xl md:grid-cols-12">
        {/* Left Obsidian Coordinator Panel */}
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#0A1D15] p-9 text-[#FCFBF8] md:col-span-5 md:flex">
          <svg
            viewBox="0 0 320 320"
            className="pointer-events-none absolute -bottom-14 -right-14 h-64 w-64 opacity-20"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="160" cy="160" r="140" stroke="#D6B072" strokeWidth="0.8" />
            <circle cx="160" cy="160" r="102" stroke="#D6B072" strokeWidth="0.8" strokeDasharray="3 5" />
            <circle cx="160" cy="160" r="64" stroke="#7EB892" strokeWidth="0.8" />
          </svg>

          <div className="relative">
            <BrandLogo size="lg" tone="light" />
            <p className="pm-mono-label mt-6 text-[#D6B072]">03 / Coordinator Desk</p>
            <h2 className="mt-3 font-display text-3xl font-normal leading-tight text-[#FCFBF8]">
              Verified service hours &amp; orientation governance.
            </h2>
            <p className="mt-4 text-xs leading-relaxed text-[#B4C1B8]">
              Approve Orientation-Day registrations, verify field-action logs, manage volunteer
              groups, and publish portal notices from one ledger.
            </p>
          </div>

          <div className="relative border-t border-[#D6B072]/20 pt-5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#D6B072]">
            {BRANDING.name} · Ahmedabad
          </div>
        </aside>

        {/* Right Form Panel */}
        <div className="p-6 sm:p-10 md:col-span-7">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#B88B4A]/35 bg-[#0A1D15] text-[#D6B072]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>

          <h1 className="mt-5 font-display text-3xl font-medium tracking-tight text-[#0F291E]">
            Admin Portal (Ma&apos;am)
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#4A5D54]">
            Sign in with your coordinator passcode to manage Orientation-Day approvals, drives, and
            student submissions.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
            <div className="space-y-2">
              <label htmlFor="admin-passcode" className="pm-mono-label block text-[#2A4035]">
                Admin Passcode
              </label>
              <div className="relative">
                <input
                  id="admin-passcode"
                  type={showPasscode ? 'text' : 'password'}
                  inputMode="numeric"
                  autoComplete="current-password"
                  placeholder="Enter passcode"
                  value={passcode}
                  onChange={(e) => {
                    setPasscode(e.target.value);
                    if (error) setError(null);
                  }}
                  className={`h-12 w-full rounded-xl border bg-white pl-4 pr-12 font-mono text-base tracking-[0.22em] text-[#0F291E] transition focus:border-[#B88B4A] focus:outline-none focus:ring-2 focus:ring-[#B88B4A]/25 ${
                    error ? 'border-[#9A3412]' : 'border-[#0F291E]/18'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode((prev) => !prev)}
                  aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                  className="absolute right-0.5 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-[#4A5D54] transition hover:bg-[#EFECE3] hover:text-[#0F291E]"
                >
                  {showPasscode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-[#9A3412]/25 bg-[#FDF6EC] px-4 py-3 text-xs font-medium text-[#9A3412]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#0A1D15] px-6 py-3 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#FCFBF8] transition hover:bg-[#17382A] focus-visible:outline-2 disabled:opacity-65"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin text-[#D6B072]" aria-hidden="true" />}
              <span>{submitting ? 'Verifying…' : 'Open Admin Portal'}</span>
            </button>
          </form>

          {!isLiveBackendMode() && (
            <div className="mt-7 border-t border-[#0F291E]/10 pt-4 text-xs text-[#4A5D54]">
              Demo passcode:{' '}
              <button
                type="button"
                onClick={() => {
                  setPasscode(DEMO_CREDENTIALS.adminPasscode);
                  setError(null);
                }}
                className="font-mono font-semibold text-[#0F291E] underline decoration-[#B88B4A] underline-offset-4 hover:text-[#997035]"
              >
                Fill {DEMO_CREDENTIALS.adminPasscode}
              </button>
            </div>
          )}


        </div>
      </div>
    </div>
  );
}
