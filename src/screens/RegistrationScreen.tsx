import { useScrollToError } from '../hooks/useScrollToError';
import { useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, Loader2, Plus, X } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { PinInput } from '../components/PinInput';
import { BRANDING, GENDER_OPTIONS, SKILL_INTEREST_OPTIONS } from '../config/branding';
import { registerStudent } from '../lib/api';
import {
  mergeCustomSkill,
  validateRegistrationPayload,
  type RegistrationFieldErrors,
} from '../lib/validation';
import type {
  AuthSession,
  GenderOption,
  PortalRoute,
  StudentRegistrationPayload,
  Volunteer,
} from '../types/portal';

interface RegistrationScreenProps {
  onSuccess: (session: AuthSession, volunteer: Volunteer) => void;
  onNavigate: (route: PortalRoute) => void;
}

const INITIAL_FORM: StudentRegistrationPayload = {
  fullName: '',
  email: '',
  gender: '',
  phone: '',
  emergencyContactName: '',
  emergencyContactPhone: '',
  cityArea: '',
  college: '',
  collegeRollNumber: '',
  courseYear: '',
  skillsInterests: [],
  pin: '',
  confirmPin: '',
  proposalTitle: '',
  proposalDescription: '',
};

export function RegistrationScreen({ onSuccess, onNavigate }: RegistrationScreenProps) {
  const [form, setForm] = useState<StudentRegistrationPayload>(INITIAL_FORM);
  const [customSkill, setCustomSkill] = useState('');
  const [proposalOpen, setProposalOpen] = useState(false);
  const [errors, setErrors] = useState<RegistrationFieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const serverErrorScroll = useScrollToError<HTMLDivElement>(serverError);

  const updateField = <K extends keyof StudentRegistrationPayload>(
    key: K,
    value: StudentRegistrationPayload[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (key in errors) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const toggleSkill = (skill: string) => {
    setForm((prev) => {
      const exists = prev.skillsInterests.includes(skill);
      const nextSkills = exists
        ? prev.skillsInterests.filter((s) => s !== skill)
        : [...prev.skillsInterests, skill];
      return { ...prev, skillsInterests: nextSkills };
    });
    if (errors.skillsInterests) {
      setErrors((prev) => ({ ...prev, skillsInterests: undefined }));
    }
  };

  const handleAddCustomSkill = () => {
    const merged = mergeCustomSkill(form.skillsInterests, customSkill);
    if (merged.length !== form.skillsInterests.length) {
      updateField('skillsInterests', merged);
    }
    setCustomSkill('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    serverErrorScroll.retry();

    const validationErrors = validateRegistrationPayload(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      if (validationErrors.proposalTitle || validationErrors.proposalDescription) {
        setProposalOpen(true);
      }
      const firstKey = Object.keys(validationErrors)[0];
      const el = document.getElementById(`reg-${firstKey}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      // Some fields have no matching id: scroll to the first message once it renders.
      else
        requestAnimationFrame(() =>
          document
            .querySelector('form [role="alert"]')
            ?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
        );
      return;
    }

    setSubmitting(true);
    const result = await registerStudent(form);
    setSubmitting(false);

    if (!result.ok || !result.data) {
      setServerError(result.error ?? 'Could not complete registration. Please check your details.');
      return;
    }

    onSuccess(result.data.session, result.data.volunteer);
  };

  const customSelected = form.skillsInterests.filter(
    (s) => !(SKILL_INTEREST_OPTIONS as readonly string[]).includes(s),
  );

  const inputClass = (hasError: boolean) =>
    `h-12 w-full rounded-xl border bg-white px-4 text-sm text-[#0F291E] placeholder:text-[#63756C]/55 transition focus:border-[#B88B4A] focus:outline-none focus:ring-2 focus:ring-[#B88B4A]/25 ${
      hasError ? 'border-[#9A3412]' : 'border-[#0F291E]/18'
    }`;

  return (
    <div className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <button
        type="button"
        onClick={() => onNavigate('landing')}
        className="mb-5 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#D6B072]/25 bg-[#0A1D15]/80 px-4 font-mono text-[11px] uppercase tracking-[0.12em] text-[#E4C892] backdrop-blur-md transition hover:border-[#D6B072] hover:bg-[#10291F] focus-visible:outline-2"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to Portal</span>
      </button>

      <div className="pm-enter grid overflow-hidden rounded-3xl border border-[#D6B072]/25 bg-[#FCFBF8] shadow-2xl lg:grid-cols-12">
        {/* Left Canopy Obsidian Institutional Rail */}
        <aside className="relative bg-[#0A1D15] p-6 text-[#FCFBF8] sm:p-8 lg:col-span-4 lg:p-9">
          <div className="lg:sticky lg:top-8">
            <BrandLogo size="lg" tone="light" />
            <p className="pm-mono-label mt-6 text-[#D6B072]">02 / Orientation Enrolment</p>
            <h1 className="mt-3 font-display text-3xl font-normal leading-tight text-[#FCFBF8] sm:text-[34px]">
              New Volunteer Registration
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-[#B4C1B8]">
              Submit your dossier below. You will receive an official Volunteer ID (
              <span className="font-mono text-[#E4C892]">PM-XXXX</span>) immediately while
              Ma&apos;am completes Orientation-Day approval.
            </p>

            <ol className="mt-8 hidden space-y-3 border-t border-[#D6B072]/20 pt-6 lg:block">
              {[
                ['01', 'Personal Identity'],
                ['02', 'Academic & Location'],
                ['03', 'Skills & Interests'],
                ['04', 'Security PIN'],
                ['05', 'Optional Proposal'],
              ].map(([num, label]) => (
                <li key={num} className="flex items-center gap-3 text-xs text-[#C9D2CB]">
                  <span className="font-mono text-[10.5px] text-[#D6B072]">{num}</span>
                  <span className="h-px flex-1 bg-[#D6B072]/15" aria-hidden="true" />
                  <span>{label}</span>
                </li>
              ))}
            </ol>

            <div className="mt-8 hidden border-t border-[#D6B072]/20 pt-5 text-[11px] text-[#95A59B] lg:block">
              <p className="font-display text-sm italic text-[#D6B072]/90">
                &ldquo;{BRANDING.vision}&rdquo;
              </p>
              <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.12em]">
                UN ECOSOC · Reg. {BRANDING.registration.number}
              </p>
            </div>
          </div>
        </aside>

        {/* Right Warm Limestone Form Panel */}
        <div className="p-5 sm:p-8 lg:col-span-8 lg:p-10">
          <form onSubmit={handleSubmit} className="space-y-9" noValidate>
            {/* Section 1: Personal Identity */}
            <section className="space-y-5">
              <div className="flex items-baseline justify-between border-b border-[#0F291E]/10 pb-3">
                <h2 className="font-display text-2xl font-medium text-[#0F291E]">
                  Personal Identity
                </h2>
                <span className="pm-mono-label text-[#997035]">01</span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="reg-fullName" className="pm-mono-label block text-[#2A4035]">
                    Full Name <span className="text-[#9A3412]">*</span>
                  </label>
                  <input
                    id="reg-fullName"
                    type="text"
                    autoComplete="name"
                    placeholder="e.g., Priya Nair"
                    value={form.fullName}
                    onChange={(e) => updateField('fullName', e.target.value)}
                    className={inputClass(Boolean(errors.fullName))}
                  />
                  {errors.fullName && (
                    <p role="alert" className="text-xs font-medium text-[#9A3412]">
                      {errors.fullName}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="reg-email" className="pm-mono-label block text-[#2A4035]">
                    Email ID (Permanent Login ID) <span className="text-[#9A3412]">*</span>
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    placeholder="you@college.edu.in"
                    value={form.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    className={inputClass(Boolean(errors.email))}
                  />
                  <p className="text-xs text-[#4A5D54]">
                    You will sign in with this email ID every time. It cannot be changed later.
                  </p>
                  {errors.email && (
                    <p role="alert" className="text-xs font-medium text-[#9A3412]">
                      {errors.email}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="reg-gender" className="pm-mono-label block text-[#2A4035]">
                    Gender <span className="text-[#9A3412]">*</span>
                  </label>
                  <select
                    id="reg-gender"
                    value={form.gender}
                    onChange={(e) => updateField('gender', e.target.value as GenderOption | '')}
                    className={inputClass(Boolean(errors.gender))}
                  >
                    <option value="">Select gender</option>
                    {GENDER_OPTIONS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                  {errors.gender && (
                    <p role="alert" className="text-xs font-medium text-[#9A3412]">
                      {errors.gender}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="reg-phone" className="pm-mono-label block text-[#2A4035]">
                    Mobile Number <span className="text-[#9A3412]">*</span>
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="10-digit Indian mobile"
                    value={form.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    className={inputClass(Boolean(errors.phone))}
                  />
                  {errors.phone && (
                    <p role="alert" className="text-xs font-medium text-[#9A3412]">
                      {errors.phone}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="reg-emergencyContactName"
                    className="pm-mono-label block text-[#2A4035]"
                  >
                    Emergency Contact Name <span className="text-[#9A3412]">*</span>
                  </label>
                  <input
                    id="reg-emergencyContactName"
                    type="text"
                    placeholder="Parent or guardian name"
                    value={form.emergencyContactName}
                    onChange={(e) => updateField('emergencyContactName', e.target.value)}
                    className={inputClass(Boolean(errors.emergencyContactName))}
                  />
                  {errors.emergencyContactName && (
                    <p role="alert" className="text-xs font-medium text-[#9A3412]">
                      {errors.emergencyContactName}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="reg-emergencyContactPhone"
                    className="pm-mono-label block text-[#2A4035]"
                  >
                    Emergency Contact Number <span className="text-[#9A3412]">*</span>
                  </label>
                  <input
                    id="reg-emergencyContactPhone"
                    type="tel"
                    inputMode="tel"
                    placeholder="10-digit mobile number"
                    value={form.emergencyContactPhone}
                    onChange={(e) => updateField('emergencyContactPhone', e.target.value)}
                    className={inputClass(Boolean(errors.emergencyContactPhone))}
                  />
                  {errors.emergencyContactPhone && (
                    <p role="alert" className="text-xs font-medium text-[#9A3412]">
                      {errors.emergencyContactPhone}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Section 2: Academic & Location */}
            <section className="space-y-5">
              <div className="flex items-baseline justify-between border-b border-[#0F291E]/10 pb-3">
                <h2 className="font-display text-2xl font-medium text-[#0F291E]">
                  Academic &amp; Location
                </h2>
                <span className="pm-mono-label text-[#997035]">02</span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="reg-cityArea" className="pm-mono-label block text-[#2A4035]">
                    City / Area (Ahmedabad or elsewhere) <span className="text-[#9A3412]">*</span>
                  </label>
                  <input
                    id="reg-cityArea"
                    type="text"
                    placeholder="e.g., Thaltej, Ahmedabad"
                    value={form.cityArea}
                    onChange={(e) => updateField('cityArea', e.target.value)}
                    className={inputClass(Boolean(errors.cityArea))}
                  />
                  {errors.cityArea && (
                    <p role="alert" className="text-xs font-medium text-[#9A3412]">
                      {errors.cityArea}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="reg-college" className="pm-mono-label block text-[#2A4035]">
                    College / Institution Name <span className="text-[#9A3412]">*</span>
                  </label>
                  <input
                    id="reg-college"
                    type="text"
                    placeholder="e.g., Gujarat University, L.D. College of Engineering"
                    value={form.college}
                    onChange={(e) => updateField('college', e.target.value)}
                    className={inputClass(Boolean(errors.college))}
                  />
                  {errors.college && (
                    <p role="alert" className="text-xs font-medium text-[#9A3412]">
                      {errors.college}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="reg-collegeRollNumber"
                    className="pm-mono-label block text-[#2A4035]"
                  >
                    College Roll Number <span className="text-[#9A3412]">*</span>
                  </label>
                  <input
                    id="reg-collegeRollNumber"
                    type="text"
                    placeholder="e.g., 24ENV018"
                    value={form.collegeRollNumber}
                    onChange={(e) => updateField('collegeRollNumber', e.target.value)}
                    className={inputClass(Boolean(errors.collegeRollNumber))}
                  />
                  {errors.collegeRollNumber && (
                    <p role="alert" className="text-xs font-medium text-[#9A3412]">
                      {errors.collegeRollNumber}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="reg-courseYear" className="pm-mono-label block text-[#2A4035]">
                    Course &amp; Current Year <span className="text-[#9A3412]">*</span>
                  </label>
                  <input
                    id="reg-courseYear"
                    type="text"
                    placeholder="e.g., B.Sc. Botany, 2nd Year"
                    value={form.courseYear}
                    onChange={(e) => updateField('courseYear', e.target.value)}
                    className={inputClass(Boolean(errors.courseYear))}
                  />
                  {errors.courseYear && (
                    <p role="alert" className="text-xs font-medium text-[#9A3412]">
                      {errors.courseYear}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Section 3: Skills & Interests */}
            <section className="space-y-4" id="reg-skillsInterests">
              <div className="flex items-baseline justify-between border-b border-[#0F291E]/10 pb-3">
                <div>
                  <h2 className="font-display text-2xl font-medium text-[#0F291E]">
                    Skills &amp; Interests <span className="text-[#9A3412]">*</span>
                  </h2>
                  <p className="mt-1 text-xs text-[#4A5D54]">
                    Tap all areas you would like to contribute to, or add your own below.
                  </p>
                </div>
                <span className="pm-mono-label text-[#997035]">03</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {SKILL_INTEREST_OPTIONS.map((skill) => {
                  const selected = form.skillsInterests.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleSkill(skill)}
                      className={`min-h-[44px] rounded-full border px-4 py-2 text-xs font-medium transition focus-visible:outline-2 ${
                        selected
                          ? 'border-[#0A1D15] bg-[#0A1D15] text-[#FCFBF8]'
                          : 'border-[#0F291E]/15 bg-[#F6F3EC] text-[#0F291E] hover:border-[#B88B4A] hover:bg-white'
                      }`}
                    >
                      {skill}
                    </button>
                  );
                })}

                {customSelected.map((skill) => (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => toggleSkill(skill)}
                    aria-label={`Remove custom skill ${skill}`}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#B88B4A] bg-[#0A1D15] px-4 py-2 text-xs font-medium text-[#E4C892]"
                  >
                    <span>{skill}</span>
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  aria-label="Add a custom skill or environmental interest"
                  placeholder="Add another skill (e.g., Bird Watching, Street Theatre)"
                  value={customSkill}
                  onChange={(e) => setCustomSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomSkill();
                    }
                  }}
                  className="h-11 flex-1 rounded-xl border border-[#0F291E]/18 bg-white px-4 text-sm text-[#0F291E] placeholder:text-[#63756C]/55 focus:border-[#B88B4A] focus:outline-none focus:ring-2 focus:ring-[#B88B4A]/25"
                />
                <button
                  type="button"
                  onClick={handleAddCustomSkill}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#0F291E]/18 bg-[#EFECE3] px-4 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[#0F291E] transition hover:border-[#B88B4A] hover:bg-white"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add</span>
                </button>
              </div>

              {errors.skillsInterests && (
                <p role="alert" className="text-xs font-medium text-[#9A3412]">
                  {errors.skillsInterests}
                </p>
              )}
            </section>

            {/* Section 4: Security PIN */}
            <section className="space-y-5">
              <div className="flex items-baseline justify-between border-b border-[#0F291E]/10 pb-3">
                <h2 className="font-display text-2xl font-medium text-[#0F291E]">
                  Security PIN
                </h2>
                <span className="pm-mono-label text-[#997035]">04</span>
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <div id="reg-pin">
                  <PinInput
                    idPrefix="reg-pin"
                    label="Choose 4-Digit PIN"
                    value={form.pin}
                    onChange={(next) => updateField('pin', next)}
                    error={errors.pin}
                    autoComplete="new-password"
                  />
                </div>
                <div id="reg-confirmPin">
                  <PinInput
                    idPrefix="reg-confirm-pin"
                    label="Confirm 4-Digit PIN"
                    value={form.confirmPin}
                    onChange={(next) => updateField('confirmPin', next)}
                    error={errors.confirmPin}
                    autoComplete="new-password"
                  />
                </div>
              </div>
            </section>

            {/* Section 5: Optional Activity Proposal */}
            <section className="overflow-hidden rounded-2xl border border-[#0F291E]/12 bg-[#F6F3EC]">
              <button
                type="button"
                aria-expanded={proposalOpen}
                onClick={() => setProposalOpen((prev) => !prev)}
                className="flex min-h-[60px] w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-[#EFECE3]/60"
              >
                <div>
                  <p className="pm-mono-label text-[#997035]">05 / Optional</p>
                  <p className="mt-1 font-display text-lg font-medium text-[#0F291E]">
                    Suggest a Work / Activity Proposal
                  </p>
                  <p className="mt-0.5 text-xs text-[#4A5D54]">
                    Have an idea for your campus or neighborhood? You can also submit proposals later.
                  </p>
                </div>
                {proposalOpen ? (
                  <ChevronUp className="h-4 w-4 shrink-0 text-[#4A5D54]" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0 text-[#4A5D54]" aria-hidden="true" />
                )}
              </button>

              {proposalOpen && (
                <div className="space-y-4 border-t border-[#0F291E]/10 bg-[#FCFBF8] px-5 pb-5 pt-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="reg-proposalTitle"
                      className="pm-mono-label block text-[#2A4035]"
                    >
                      Proposal Title
                    </label>
                    <input
                      id="reg-proposalTitle"
                      type="text"
                      placeholder="e.g., Campus Paper-Reuse Station Drive"
                      value={form.proposalTitle ?? ''}
                      onChange={(e) => updateField('proposalTitle', e.target.value)}
                      className={inputClass(Boolean(errors.proposalTitle))}
                    />
                    {errors.proposalTitle && (
                      <p role="alert" className="text-xs font-medium text-[#9A3412]">
                        {errors.proposalTitle}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="reg-proposalDescription"
                      className="pm-mono-label block text-[#2A4035]"
                    >
                      Short Description
                    </label>
                    <textarea
                      id="reg-proposalDescription"
                      rows={3}
                      placeholder="Briefly describe what you plan to do, where, and how many volunteers may join."
                      value={form.proposalDescription ?? ''}
                      onChange={(e) => updateField('proposalDescription', e.target.value)}
                      className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-[#0F291E] placeholder:text-[#63756C]/55 transition focus:border-[#B88B4A] focus:outline-none focus:ring-2 focus:ring-[#B88B4A]/25 ${
                        errors.proposalDescription ? 'border-[#9A3412]' : 'border-[#0F291E]/18'
                      }`}
                    />
                    {errors.proposalDescription && (
                      <p role="alert" className="text-xs font-medium text-[#9A3412]">
                        {errors.proposalDescription}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </section>

            {serverError && (
              <div
                ref={serverErrorScroll.ref}
                role="alert"
                className="rounded-xl border border-[#9A3412]/25 bg-[#FDF6EC] px-4 py-3 text-xs font-medium text-[#9A3412]"
              >
                {serverError}
              </div>
            )}

            <div className="flex flex-col gap-4 border-t border-[#0F291E]/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-[#4A5D54]">
                Already registered?{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('student-login')}
                  className="inline-flex min-h-[44px] items-center font-semibold text-[#0F291E] underline decoration-[#B88B4A] underline-offset-4 hover:text-[#997035]"
                >
                  Sign in here
                </button>
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#0A1D15] px-8 py-3 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#FCFBF8] transition hover:bg-[#17382A] focus-visible:outline-2 disabled:opacity-65 sm:w-auto"
              >
                {submitting && (
                  <Loader2 className="h-4 w-4 animate-spin text-[#D6B072]" aria-hidden="true" />
                )}
                <span>{submitting ? 'Submitting Registration…' : 'Submit Registration'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
