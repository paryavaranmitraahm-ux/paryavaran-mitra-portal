import { formatHours } from '../../lib/formatHours';
import { Info, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import { BRANDING } from '../../config/branding';
import type { Volunteer, VolunteerGroup } from '../../types/portal';

interface StudentProfileTabProps {
  volunteer: Volunteer;
  group: VolunteerGroup | null;
}

export function StudentProfileTab({ volunteer, group }: StudentProfileTabProps) {
  const effectiveTarget = volunteer.customTarget ?? volunteer.targetHours;

  return (
    <div className="pm-enter space-y-6">
      <div className="border-b border-[#0F291E]/10 pb-5">
        <p className="pm-mono-label text-[#997035]">05 / Credentials</p>
        <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#0F291E] sm:text-4xl">
          Volunteer Profile
        </h1>
        <p className="mt-1.5 text-sm text-[#4A5D54]">
          Your official student volunteer pass and registered institutional dossier.
        </p>
      </div>

      {/* Collectible Dark-Obsidian & Brushed-Brass Heritage Volunteer Pass */}
      <section
        aria-label="Heritage Volunteer Pass"
        className="relative overflow-hidden rounded-3xl border border-[#D6B072]/45 bg-[#0A1D15] text-[#FCFBF8] shadow-2xl"
      >
        {/* Subtle topographic contour linework */}
        <svg
          viewBox="0 0 600 280"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.16]"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <circle cx="510" cy="140" r="190" stroke="#D6B072" strokeWidth="0.9" />
          <circle cx="510" cy="140" r="140" stroke="#D6B072" strokeWidth="0.7" strokeDasharray="3 6" />
          <circle cx="510" cy="140" r="90" stroke="#7EB892" strokeWidth="0.7" />
          <path d="M-20 210 C140 160, 260 250, 420 185 C500 152, 560 170, 620 155" stroke="#D6B072" strokeWidth="0.6" />
          <path d="M-20 235 C140 185, 260 275, 420 210 C500 177, 560 195, 620 180" stroke="#7EB892" strokeWidth="0.5" />
        </svg>

        <div className="relative flex flex-wrap items-center justify-between gap-4 border-b border-[#D6B072]/25 px-6 py-5 sm:px-8">
          <div className="flex items-center gap-3.5">
            <BrandLogo size="md" tone="light" />
            <div>
              <p className="font-display text-lg font-medium tracking-tight text-[#FCFBF8]">
                {BRANDING.name}
              </p>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#D6B072]">
                Reg. No. {BRANDING.registration.number} · {BRANDING.websites.youthName}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D6B072]/50 bg-[#D6B072]/15 px-3.5 py-1 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#E4C892]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#D6B072]" aria-hidden="true" />
            <span>Approved</span>
          </span>
        </div>

        <div className="relative grid gap-6 px-6 py-7 sm:grid-cols-3 sm:px-8 sm:py-8">
          <div className="sm:col-span-2">
            <p className="pm-mono-label text-[#D6B072]">Heritage Volunteer Pass</p>
            <p className="mt-2 font-display text-3xl font-medium tracking-tight text-[#FCFBF8] sm:text-4xl">
              {volunteer.fullName}
            </p>
            <p className="mt-1.5 text-sm text-[#D6DDD8]">{volunteer.college}</p>
            <p className="mt-0.5 text-xs text-[#9FB0A5]">{volunteer.courseYear}</p>
          </div>

          <div className="flex flex-col justify-between gap-4 sm:items-end sm:text-right">
            <div className="rounded-xl border border-[#D6B072]/40 bg-[#10291F]/85 px-4 py-2.5">
              <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[#D6B072]">
                Volunteer ID
              </p>
              <p className="mt-0.5 font-mono text-2xl font-semibold tabular-nums tracking-[0.06em] text-[#FCFBF8]">
                {volunteer.volunteerId}
              </p>
            </div>
            <div>
              <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#9FB0A5]">
                Track · Target
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#E4C892]">
                {group?.name ?? 'General Track'}
                {effectiveTarget > 0 ? ` · ${formatHours(effectiveTarget)}` : ''}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Clean Hairline Dossier Table */}
      <section className="rounded-3xl border border-[#0F291E]/10 bg-[#FCFBF8] p-5 sm:p-8">
        <div className="border-b border-[#0F291E]/10 pb-3">
          <p className="pm-mono-label text-[#997035]">Official Record</p>
          <h2 className="mt-1 font-display text-2xl font-medium text-[#0F291E]">
            Registered Information
          </h2>
        </div>

        <dl className="mt-2 grid divide-y divide-[#0F291E]/10 text-sm sm:grid-cols-2 sm:divide-y-0">
          <div className="py-4 sm:border-b sm:border-[#0F291E]/10 sm:pr-6">
            <dt className="pm-mono-label text-[#4A5D54]">Login Email ID</dt>
            <dd className="mt-1 break-all font-medium text-[#0F291E]">{volunteer.email}</dd>
          </div>
          <div className="py-4 sm:border-b sm:border-l sm:border-[#0F291E]/10 sm:pl-6">
            <dt className="pm-mono-label text-[#4A5D54]">Gender</dt>
            <dd className="mt-1 font-medium text-[#0F291E]">{volunteer.gender}</dd>
          </div>
          <div className="py-4 sm:border-b sm:border-[#0F291E]/10 sm:pr-6">
            <dt className="pm-mono-label text-[#4A5D54]">Mobile Number</dt>
            <dd className="mt-1 font-mono text-sm tabular-nums text-[#0F291E]">
              {volunteer.phone}
            </dd>
          </div>
          <div className="py-4 sm:border-b sm:border-l sm:border-[#0F291E]/10 sm:pl-6">
            <dt className="pm-mono-label text-[#4A5D54]">Emergency Contact</dt>
            <dd className="mt-1 font-medium text-[#0F291E]">
              {volunteer.emergencyContact.name} ·{' '}
              <span className="font-mono text-xs tabular-nums">
                {volunteer.emergencyContact.phone}
              </span>
            </dd>
          </div>
          <div className="py-4 sm:border-b sm:border-[#0F291E]/10 sm:pr-6">
            <dt className="pm-mono-label text-[#4A5D54]">City / Area</dt>
            <dd className="mt-1 font-medium text-[#0F291E]">{volunteer.cityArea}</dd>
          </div>
          <div className="py-4 sm:border-b sm:border-l sm:border-[#0F291E]/10 sm:pl-6">
            <dt className="pm-mono-label text-[#4A5D54]">College Roll Number</dt>
            <dd className="mt-1 font-mono text-sm text-[#0F291E]">
              {volunteer.collegeRollNumber}
            </dd>
          </div>
          <div className="py-4 sm:col-span-2">
            <dt className="pm-mono-label text-[#4A5D54]">Skills &amp; Environmental Interests</dt>
            <dd className="mt-1.5 text-sm leading-relaxed text-[#2A4035]">
              {volunteer.skillsInterests.join(' · ')}
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-[#B88B4A]/25 bg-[#F6F3EC] p-4 text-xs leading-relaxed text-[#4A5D54]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#997035]" aria-hidden="true" />
          <span>
            Need to update your profile details or reset your 4-digit PIN? Contact Ma&apos;am
            (Paryavaran Mitra Admin).
          </span>
        </div>
      </section>
    </div>
  );
}
