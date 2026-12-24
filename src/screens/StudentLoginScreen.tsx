import { useEffect, useState } from 'react';
import { ArrowLeft, Info, Loader2 } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { PinInput } from '../components/PinInput';
import { BRANDING, DEMO_CREDENTIALS } from '../config/branding';
import { isLiveBackendMode, loginStudent } from '../lib/api';
import { normalizeEmail, validateStudentLogin } from '../lib/validation';
import type { AuthSession, PortalRoute, Volunteer } from '../types/portal';

interface StudentLoginScreenProps {
  initialEmail?: string;
  initialPin?: string;
  onSuccess: (session: AuthSession, volunteer: Volunteer) => void;
  onNavigate: (route: PortalRoute) => void;
}

export function StudentLoginScreen({
  initialEmail = '',
  initialPin = '',
  onSuccess,
  onNavigate,
}: StudentLoginScreenProps) {
  const [email, setEmail] = useState(initialEmail);
  const [pin, setPin] = useState(initialPin);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; pin?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialEmail) setEmail(initialEmail);
    if (initialPin) setPin(initialPin);
  }, [initialEmail, initialPin]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const errors = validateStudentLogin(email, pin);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    const result = await loginStudent(normalizeEmail(email), pin);
    setSubmitting(false);

    if (!result.ok || !result.data) {
      setServerError(result.error ?? 'Could not sign in. Please check your details.');
      return;
    }

    onSuccess(result.data.session, result.data.volunteer);
  };

  return (
    <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 py-8 sm:px-6 sm:py-12">
      <button
        type="button"
        onClick={() => onNavigate('landing')}
        className="mb-5 inline-flex min-h-[44px] w-fit items-center gap-2 rounded-full border border-[#D6B072]/25 bg-[#0A1D15]/80 px-4 font-mono text-[11px] uppercase tracking-[0.12em] text-[#E4C892] backdrop-blur-md transition hover:border-[#D6B072] hover:bg-[#10291F] focus-visible:outline-2"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to Portal</span>
      </button>

      <div className="pm-enter grid overflow-hidden rounded-3xl border border-[#D6B072]/25 bg-[#FCFBF8] shadow-2xl lg:grid-cols-12">
        {/* Left Canopy Obsidian Editorial Panel */}
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#0A1D15] p-9 text-[#FCFBF8] lg:col-span-5 lg:flex">
          <svg
            viewBox="0 0 360 360"
            className="pointer-events-none absolute -bottom-16 -right-16 h-72 w-72 opacity-20"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="180" cy="180" r="160" stroke="#D6B072" strokeWidth="0.8" />
            <circle cx="180" cy="180" r="120" stroke="#D6B072" strokeWidth="0.8" strokeDasharray="3 6" />
            <circle cx="180" cy="180" r="80" stroke="#7EB892" strokeWidth="0.8" />
            <ellipse cx="180" cy="180" rx="160" ry="52" transform="rotate(-24 180 180)" stroke="#D6B072" strokeWidth="0.7" />
          </svg>

          <div className="relative">
            <BrandLogo size="lg" tone="light" />
            <p className="pm-mono-label mt-6 text-[#D6B072]">01 / Volunteer Access</p>
            <h2 className="mt-3 font-display text-3xl font-normal leading-tight text-[#FCFBF8]">
              Stewardship begins with showing up.
            </h2>
            <blockquote className="mt-5 border-l border-[#D6B072]/60 pl-4 font-display text-base italic leading-relaxed text-[#C9D2CB]">
              &ldquo;{BRANDING.vision}&rdquo;
            </blockquote>
          </div>

          <div className="relative space-y-1.5 border-t border-[#D6B072]/20 pt-5 text-[11px] text-[#95A59B]">
            <p className="font-mono uppercase tracking-[0.12em] text-[#D6B072]">
              UN ECOSOC Consultative Status
            </p>
            <p>
              {BRANDING.registration.act} · Reg. No. {BRANDING.registration.number}
            </p>
          </div>
        </aside>

        {/* Right Warm Limestone Form Panel */}
        <div className="p-6 sm:p-10 lg:col-span-7">
          <p className="pm-mono-label text-[#997035]">Student Volunteering Portal</p>
          <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#0F291E] sm:text-4xl">
            Volunteer Login
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#4A5D54]">
            Enter your registered email ID and your 4-digit PIN to continue.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-6" noValidate>
            <div className="space-y-2">
              <label
                htmlFor="student-login-email"
                className="pm-mono-label block text-[#2A4035]"
              >
                Email ID
              </label>
              <input
                id="student-login-email"
                type="email"
                autoComplete="email"
                inputMode="email"
                placeholder="name@college.edu.in"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }}
                aria-invalid={Boolean(fieldErrors.email)}
                className={`h-12 w-full rounded-xl border bg-white px-4 text-sm text-[#0F291E] placeholder:text-[#63756C]/60 transition focus:border-[#B88B4A] focus:outline-none focus:ring-2 focus:ring-[#B88B4A]/25 ${
                  fieldErrors.email ? 'border-[#9A3412]' : 'border-[#0F291E]/18'
                }`}
              />
              {fieldErrors.email && (
                <p role="alert" className="text-xs font-medium text-[#9A3412]">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <PinInput
              idPrefix="login-pin"
              label="4-Digit PIN"
              value={pin}
              onChange={(next) => {
                setPin(next);
                if (fieldErrors.pin) setFieldErrors((prev) => ({ ...prev, pin: undefined }));
              }}
              error={fieldErrors.pin}
              autoComplete="current-password"
            />

            <div className="flex items-start gap-2.5 rounded-xl border border-[#B88B4A]/25 bg-[#F6F3EC] p-3.5 text-xs leading-relaxed text-[#4A5D54]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#997035]" aria-hidden="true" />
              <span>Forgot PIN? Contact Ma&apos;am to reset it.</span>
            </div>

            {serverError && (
              <div
                role="alert"
                className="rounded-xl border border-[#9A3412]/25 bg-[#FDF6EC] px-4 py-3 text-xs font-medium text-[#9A3412]"
              >
                {serverError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#0A1D15] px-6 py-3 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#FCFBF8] transition hover:bg-[#17382A] focus-visible:outline-2 disabled:opacity-65"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin text-[#D6B072]" aria-hidden="true" />}
              <span>{submitting ? 'Signing in…' : 'Sign In'}</span>
            </button>
          </form>

          {/* Quiet Demo Fill Links */}
          {!isLiveBackendMode() && (
            <div className="mt-7 border-t border-[#0F291E]/10 pt-5">
              <p className="pm-mono-label text-[#4A5D54]">Demo Quick-Fill</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEmail(DEMO_CREDENTIALS.approvedStudentEmail);
                    setPin(DEMO_CREDENTIALS.approvedStudentPin);
                    setFieldErrors({});
                    setServerError(null);
                  }}
                  className="min-h-[44px] rounded-full border border-[#0F291E]/15 bg-[#F6F3EC] px-3.5 py-1 text-xs font-medium text-[#0F291E] transition hover:border-[#B88B4A] hover:bg-white"
                >
                  Fill Approved Student
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail(DEMO_CREDENTIALS.pendingStudentEmail);
                    setPin(DEMO_CREDENTIALS.pendingStudentPin);
                    setFieldErrors({});
                    setServerError(null);
                  }}
                  className="min-h-[44px] rounded-full border border-[#B88B4A]/35 bg-[#FDF6EC] px-3.5 py-1 text-xs font-medium text-[#997035] transition hover:bg-white"
                >
                  Fill Pending Student
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail(DEMO_CREDENTIALS.rejectedStudentEmail);
                    setPin(DEMO_CREDENTIALS.rejectedStudentPin);
                    setFieldErrors({});
                    setServerError(null);
                  }}
                  className="min-h-[44px] rounded-full border border-[#0F291E]/15 bg-[#F6F3EC] px-3.5 py-1 text-xs font-medium text-[#4A5D54] transition hover:bg-white"
                >
                  Fill Rejected Student
                </button>
              </div>
            </div>
          )}

          <p className="mt-6 text-center text-xs text-[#4A5D54]">
            New to {BRANDING.name}?{' '}
            <button
              type="button"
              onClick={() => onNavigate('register')}
              className="inline-flex min-h-[44px] items-center font-semibold text-[#0F291E] underline decoration-[#B88B4A] underline-offset-4 hover:text-[#997035]"
            >
              Register as a volunteer
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
