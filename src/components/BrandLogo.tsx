import { useState } from 'react';
import { BRANDING } from '../config/branding';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'dark' | 'light';
  className?: string;
}

const SIZE_CLASSES = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
} as const;

export function BrandLogo({ size = 'md', tone = 'dark', className = '' }: BrandLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const dim = SIZE_CLASSES[size];

  if (!imgFailed) {
    return (
      <img
        src={BRANDING.logoPath}
        alt={`${BRANDING.name} logo`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${dim} shrink-0 rounded-full object-contain ${className}`}
      />
    );
  }

  const ringClass =
    tone === 'light'
      ? 'bg-[#0A1D15] ring-1 ring-[#D6B072]/45 text-[#FCFBF8]'
      : 'bg-[#0A1D15] ring-1 ring-[#B88B4A]/35 text-[#FCFBF8]';

  return (
    <span
      className={`${dim} inline-flex shrink-0 items-center justify-center rounded-full ${ringClass} ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 40 40" className="h-[74%] w-[74%]" fill="none">
        <circle cx="20" cy="20" r="16.5" stroke="#D6B072" strokeWidth="1" strokeOpacity="0.6" />
        <circle cx="20" cy="20" r="13.5" stroke="#D6B072" strokeWidth="0.5" strokeOpacity="0.28" strokeDasharray="2 2" />
        <path
          d="M20 30.5 C12 26, 10.5 18, 15.6 12 C19.5 13.5, 21.4 18, 20 30.5 Z"
          fill="#2D6A4F"
          fillOpacity="0.95"
        />
        <path
          d="M20 30.5 C27.8 25.8, 29.4 17.6, 24.4 11.6 C20.8 13.4, 19 18.2, 20 30.5 Z"
          fill="#F6F3EC"
          fillOpacity="0.92"
        />
        <path d="M20 30.5 V15.5" stroke="#0A1D15" strokeWidth="1.2" strokeLinecap="round" />
        <circle cx="20" cy="9.2" r="1.6" fill="#D6B072" />
      </svg>
    </span>
  );
}
