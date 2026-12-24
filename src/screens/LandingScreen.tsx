import { useState } from 'react';
import {
  ArrowRight,
  KeyRound,
  RotateCcw,
  ShieldCheck,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { BRANDING, DEMO_CREDENTIALS } from '../config/branding';
import type { PortalRoute } from '../types/portal';
import { isLiveBackendMode } from '../lib/api';

interface LandingScreenProps {
  onNavigate: (route: PortalRoute) => void;
  onQuickFillLogin: (preset: 'approved' | 'pending' | 'admin') => void;
  onResetDemoData: () => void;
  demoNotice?: string | null;
}

export function LandingScreen({
  onNavigate,
  onQuickFillLogin,
  onResetDemoData,
  demoNotice,
}: LandingScreenProps) {
  const [demoOpen, setDemoOpen] = useState(false);

  return (
    <div className="relative z-10 flex w-full flex-1 flex-col">
      {/* FULL-BLEED DARK-CANOPY EDITORIAL HERO */}
      <section className="mx-auto flex min-h-[calc(100vh-72px)] w-full max-w-6xl flex-col justify-between px-4 pb-16 pt-12 sm:px-6 sm:pt-14 lg:px-8 lg:pb-14 lg:pt-16">
        <div className="pm-enter grid items-center gap-10 lg:grid-cols-12">
          <div className="max-w-2xl lg:col-span-8">
            <div className="inline-flex items-center gap-3">
              <span className="h-px w-8 bg-[#D6B072]" aria-hidden="true" />
              <p className="pm-mono-label text-[#D6B072]">
                {BRANDING.name} · Student Volunteering Portal
              </p>
            </div>

            <h1
              className="mt-6 font-display text-[clamp(2.85rem,6vw,5.1rem)] font-normal leading-[1.03] tracking-[-0.025em] text-[#FCFBF8]"
              style={{ textWrap: 'balance' }}
            >
              Change grows where{' '}
              <em className="italic font-normal text-[#D6B072]">understanding</em> takes root.
            </h1>

            <p className="mt-6 max-w-[56ch] text-base leading-relaxed text-[#C9D2CB] sm:text-[17px]">
              Join field-action drives across Ahmedabad, log verified environmental service hours,
              and coordinate community stewardship with {BRANDING.name} through the{' '}
              {BRANDING.websites.youthName} youth movement.
            </p>

            {/* 3 Numbered Glass-Obsidian Role Entry Cards (Above the Fold) */}
            <div className="mt-9 grid gap-3.5 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => onNavigate('student-login')}
                className="group relative flex min-h-[148px] flex-col justify-between overflow-hidden rounded-2xl border border-[#D6B072]/35 bg-[#10291F]/80 p-5 text-left backdrop-blur-md transition duration-300 hover:border-[#D6B072] hover:bg-[#143528]/90 focus-visible:outline-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] tracking-[0.14em] text-[#D6B072]">
                    01
                  </span>
                  <UserCheck
                    className="h-4 w-4 text-[#D6B072]/90 transition-transform duration-300 group-hover:scale-110"
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-4">
                  <p className="font-display text-xl font-medium leading-snug text-[#FCFBF8]">
                    Volunteer Login
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#B4C1B8]">
                    Email ID & 4-digit PIN access
                  </p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#E4C892]">
                  Enter Portal
                  <ArrowRight
                    className="h-3 w-3 transition-transform duration-300 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="group relative flex min-h-[148px] flex-col justify-between overflow-hidden rounded-2xl border border-[#D6B072]/55 bg-[#D6B072] p-5 text-left transition duration-300 hover:bg-[#E4C892] focus-visible:outline-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-medium tracking-[0.14em] text-[#0A1D15]/75">
                    02
                  </span>
                  <UserPlus
                    className="h-4 w-4 text-[#0A1D15] transition-transform duration-300 group-hover:scale-110"
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-4">
                  <p className="font-display text-xl font-medium leading-snug text-[#0A1D15]">
                    New Volunteer Registration
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#0A1D15]/80">
                    Orientation-Day student enrolment
                  </p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#0A1D15]">
                  Begin Enrolment
                  <ArrowRight
                    className="h-3 w-3 transition-transform duration-300 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('admin-login')}
                className="group relative flex min-h-[148px] flex-col justify-between overflow-hidden rounded-2xl border border-[#D6B072]/25 bg-[#0A1D15]/78 p-5 text-left backdrop-blur-md transition duration-300 hover:border-[#D6B072]/70 hover:bg-[#10291F]/88 focus-visible:outline-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] tracking-[0.14em] text-[#D6B072]">
                    03
                  </span>
                  <ShieldCheck
                    className="h-4 w-4 text-[#D6B072]/90 transition-transform duration-300 group-hover:scale-110"
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-4">
                  <p className="font-display text-xl font-medium leading-snug text-[#FCFBF8]">
                    Admin Portal (Ma&apos;am)
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#B4C1B8]">
                    Approvals, drives & review ledger
                  </p>
                </div>
                <span className="mt-3 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#D6B072]">
                  Coordinator Gate
                  <ArrowRight
                    className="h-3 w-3 transition-transform duration-300 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
              </button>
            </div>
          </div>

          {/* Open right stage reserved for the 3D topographic sculpture */}
          <div className="hidden lg:col-span-4 lg:block" aria-hidden="true" />
        </div>

        {/* Subtle Institutional Credential Line at Hero Base */}
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-[#D6B072]/18 pt-5 text-[#A9B7AE] sm:px-28 lg:px-0 lg:pb-6">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.14em]">
            Reg. No. <span className="text-[#FCFBF8]">{BRANDING.registration.number}</span> ·{' '}
            {BRANDING.registration.taxStatus}
          </p>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#D6B072]/90">
            Special Consultative Status · UN ECOSOC
          </p>
        </div>
      </section>

      {/* BELOW-THE-FOLD: WARM LIMESTONE ARCHITECTURAL METRICS & HERITAGE BAND */}
      <section
        id="impact"
        aria-label="Organization legacy and recognition"
        className="relative z-10 border-t border-[#0F291E]/10 bg-[#F6F3EC] text-[#0F291E]"
      >
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="pm-mono-label text-[#997035]">01 / Institutional Legacy</p>
              <h2 className="mt-2.5 font-display text-3xl font-medium tracking-tight text-[#0F291E] sm:text-4xl">
                Decades of civic-ecological stewardship.
              </h2>
            </div>
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#4A5D54]">
              Ahmedabad, Gujarat · India
            </p>
          </div>

          <div className="mt-10 grid divide-y divide-[#0F291E]/10 border-y border-[#0F291E]/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {BRANDING.impactHighlights.map((stat, idx) => (
              <div
                key={stat.label}
                className={`py-8 sm:py-10 ${idx === 0 ? 'sm:pr-8' : idx === 1 ? 'sm:px-8' : 'sm:pl-8'}`}
              >
                <p className="pm-mono-label text-[#4A5D54]">
                  0{idx + 1} · {stat.label}
                </p>
                <p className="mt-3 whitespace-nowrap font-display text-[clamp(2.15rem,3.3vw,3.35rem)] font-normal leading-[1.08] tracking-tight text-[#0F291E]">
                  {stat.value}
                </p>
                <p className="mt-2.5 max-w-xs text-sm leading-relaxed text-[#4A5D54]">
                  {stat.detail}
                </p>
              </div>
            ))}
          </div>

          {/* Editorial Origin & Vision Quote Band */}
          <div className="mt-14 grid items-start gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="pm-mono-label text-[#997035]">02 / Our Vision</p>
              <blockquote className="mt-3 border-l-2 border-[#B88B4A] pl-5 font-display text-2xl font-normal italic leading-snug text-[#0F291E] sm:text-[26px]">
                &ldquo;{BRANDING.vision}&rdquo;
              </blockquote>
            </div>
            <div className="space-y-4 lg:col-span-7 lg:pl-6">
              <p className="text-sm leading-relaxed text-[#2A4035] sm:text-[15px]">
                {BRANDING.originStory}
              </p>
              <p className="text-xs leading-relaxed text-[#4A5D54]">
                {BRANDING.globalRecognition.join(' · ')}.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0A1D15] px-6 py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#FCFBF8] transition hover:bg-[#17382A]"
                >
                  <span>Join as a Volunteer</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#D6B072]" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('student-login')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#0F291E]/20 bg-[#FCFBF8] px-6 py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#0F291E] transition hover:border-[#B88B4A] hover:bg-white"
                >
                  <span>Volunteer Login</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SLEEK COLLAPSIBLE BOTTOM-LEFT "DEMO ACCESS" FLOATING POPOVER */}
      {!isLiveBackendMode() && (
        <div className="fixed bottom-4 left-4 z-40">
          {demoOpen && (
            <div
              role="dialog"
              aria-label="Demo quick-fill testing controls"
              className="mb-3 w-[calc(100vw-2rem)] max-w-[300px] rounded-2xl border border-[#D6B072]/35 bg-[#0A1D15]/95 p-4 text-[#FCFBF8] shadow-2xl backdrop-blur-md"
            >
              <div className="flex items-start justify-between gap-2 border-b border-[#D6B072]/18 pb-2.5">
                <div>
                  <p className="pm-mono-label text-[#D6B072]">Local Preview</p>
                  <p className="mt-1 text-xs text-[#B4C1B8]">
                    Admin passcode:{' '}
                    <span className="font-mono font-medium text-[#FCFBF8]">
                      {DEMO_CREDENTIALS.adminPasscode}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDemoOpen(false)}
                  aria-label="Close demo access panel"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#95A59B] transition hover:bg-[#17382A] hover:text-[#FCFBF8]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
  
              <div className="mt-3 grid gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDemoOpen(false);
                    onQuickFillLogin('approved');
                  }}
                  className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-[#D6B072]/25 bg-[#10291F] px-3.5 py-2 text-xs font-medium text-[#FCFBF8] transition hover:border-[#D6B072] hover:bg-[#17382A]"
                >
                  <span>Approved Student</span>
                  <span className="font-mono text-[10px] text-[#D6B072]">PM-0001</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDemoOpen(false);
                    onQuickFillLogin('pending');
                  }}
                  className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-[#D6B072]/25 bg-[#10291F] px-3.5 py-2 text-xs font-medium text-[#E4C892] transition hover:border-[#D6B072] hover:bg-[#17382A]"
                >
                  <span>Pending Student</span>
                  <span className="font-mono text-[10px] text-[#B4C1B8]">PM-0004</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDemoOpen(false);
                    onQuickFillLogin('admin');
                  }}
                  className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-[#D6B072]/45 bg-[#D6B072]/15 px-3.5 py-2 text-xs font-medium text-[#FCFBF8] transition hover:bg-[#D6B072]/25"
                >
                  <span>Admin Ma&apos;am</span>
                  <span className="font-mono text-[10px] text-[#E4C892]">
                    {DEMO_CREDENTIALS.adminPasscode}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onResetDemoData}
                  className="mt-1 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-[#FCFBF8]/12 px-3 py-1.5 text-xs font-medium text-[#A9B7AE] transition hover:border-[#D6B072]/40 hover:text-[#FCFBF8]"
                  title="Reset localStorage seed data back to initial state"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset Demo Data</span>
                </button>
              </div>
  
              {demoNotice && (
                <p role="status" className="mt-2.5 text-xs font-medium text-[#A7D7B8]">
                  {demoNotice}
                </p>
              )}
            </div>
          )}
  
          <button
            type="button"
            onClick={() => setDemoOpen((prev) => !prev)}
            aria-expanded={demoOpen}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#D6B072]/40 bg-[#0A1D15]/95 px-3 py-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#E4C892] shadow-lg backdrop-blur-md transition hover:border-[#D6B072] hover:bg-[#10291F] sm:px-3.5 sm:text-[11px]"
          >
            <KeyRound className="h-3.5 w-3.5 text-[#D6B072]" aria-hidden="true" />
            <span className="hidden sm:inline">Demo Access</span>
            <span className="sm:hidden">Demo</span>
          </button>
        </div>
      )}


    </div>
  );
}
