import { ExternalLink, Mail, MapPin, Phone } from 'lucide-react';
import { BRANDING } from '../config/branding';
import { BrandLogo } from './BrandLogo';

interface OfficialFooterProps {
  compact?: boolean;
}

export function OfficialFooter({ compact = false }: OfficialFooterProps) {
  return (
    <footer className="relative z-10 border-t border-[#D6B072]/22 bg-[#0A1D15] text-[#D8D3C6]">
      <div
        className={`mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 ${
          compact ? 'py-7' : 'py-14'
        }`}
      >
        <div
          className={`grid gap-10 ${
            compact ? 'md:grid-cols-2' : 'md:grid-cols-12'
          }`}
        >
          <div className={compact ? '' : 'md:col-span-5'}>
            <div className="flex items-center gap-3.5">
              <BrandLogo size="md" tone="light" />
              <div>
                <p className="font-display text-xl font-medium tracking-tight text-[#FCFBF8]">
                  {BRANDING.name}
                </p>
                <p className="pm-mono-label mt-0.5 text-[#D6B072]">{BRANDING.tagline}</p>
              </div>
            </div>
            <p className="mt-4 max-w-md text-xs leading-relaxed text-[#B7C2BA]">
              {BRANDING.registration.act} · Reg. No.{' '}
              <span className="font-mono text-[#FCFBF8]">{BRANDING.registration.number}</span> ·{' '}
              {BRANDING.registration.taxStatus}.
            </p>
            {!compact && (
              <p className="mt-2.5 max-w-md text-xs leading-relaxed text-[#95A59B]">
                {BRANDING.globalRecognition.join(' · ')}.
              </p>
            )}
          </div>

          <div className={compact ? 'md:text-right' : 'md:col-span-4'}>
            <p className="pm-mono-label text-[#D6B072]">Ahmedabad Office</p>
            <p
              className={`mt-3 flex items-start gap-2.5 text-xs leading-relaxed text-[#C9D2CB] ${
                compact ? 'md:justify-end' : 'md:justify-start'
              }`}
            >
              <MapPin
                className={`mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D6B072] ${compact ? 'md:hidden' : ''}`}
                aria-hidden="true"
              />
              <span>{BRANDING.address}</span>
            </p>
            <div
              className={`mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-[#C9D2CB] ${
                compact ? 'md:justify-end' : ''
              }`}
            >
              <a
                href={`mailto:${BRANDING.email}`}
                className="inline-flex min-h-[44px] items-center gap-1.5 text-[#FCFBF8] underline-offset-4 transition hover:text-[#E4C892] hover:underline"
              >
                <Mail className="h-3.5 w-3.5 shrink-0 text-[#D6B072]" aria-hidden="true" />
                <span>{BRANDING.email}</span>
              </a>
              {!compact && (
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-[#D6B072]" aria-hidden="true" />
                  <span className="font-mono tabular-nums">{BRANDING.phones[0]}</span>
                </span>
              )}
            </div>
            {!compact && (
              <p className="mt-1.5 font-mono text-[11px] tabular-nums text-[#95A59B]">
                {BRANDING.phones.slice(1).join(' · ')}
              </p>
            )}
          </div>

          {!compact && (
            <div className="md:col-span-3">
              <p className="pm-mono-label text-[#D6B072]">Official Websites</p>
              <ul className="mt-1 text-xs">
                <li>
                  <a
                    href={BRANDING.websites.main}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-[#FCFBF8] underline-offset-4 transition hover:text-[#E4C892] hover:underline"
                  >
                    <span>{BRANDING.websites.mainLabel}</span>
                    <ExternalLink className="h-3 w-3 shrink-0 text-[#D6B072]" aria-hidden="true" />
                  </a>
                </li>
                <li>
                  <a
                    href={BRANDING.websites.youth}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 text-[#FCFBF8] underline-offset-4 transition hover:text-[#E4C892] hover:underline"
                  >
                    <span>
                      {BRANDING.websites.youthName} ({BRANDING.websites.youthLabel})
                    </span>
                    <ExternalLink className="h-3 w-3 shrink-0 text-[#D6B072]" aria-hidden="true" />
                  </a>
                </li>
              </ul>
            </div>
          )}
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-[#D6B072]/18 pt-6 text-xs text-[#95A59B] sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em]">
            © {new Date().getFullYear()} {BRANDING.name}, Ahmedabad · Est. {BRANDING.foundedYear}
          </p>
          <p className="font-display text-sm italic text-[#D6B072]/90">
            &ldquo;{BRANDING.vision}&rdquo;
          </p>
          {!compact && <p className="max-w-xl text-xs">Mission: {BRANDING.mission}</p>}
        </div>
      </div>
    </footer>
  );
}
