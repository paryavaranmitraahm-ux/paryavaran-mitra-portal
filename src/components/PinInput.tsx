import { useRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface PinInputProps {
  idPrefix: string;
  label: string;
  value: string;
  onChange: (next: string) => void;
  error?: string;
  helperText?: string;
  autoComplete?: string;
}

export function PinInput({
  idPrefix,
  label,
  value,
  onChange,
  error,
  helperText,
  autoComplete = 'off',
}: PinInputProps) {
  const [visible, setVisible] = useState(false);
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const digits = [0, 1, 2, 3].map((idx) => value[idx] ?? '');

  const focusIndex = (idx: number) => {
    const target = inputsRef.current[Math.max(0, Math.min(3, idx))];
    target?.focus();
    target?.select();
  };

  const handleDigitChange = (idx: number, raw: string) => {
    const numeric = raw.replace(/\D/g, '');
    if (!numeric) {
      const nextArr = [...digits];
      nextArr[idx] = '';
      onChange(nextArr.join(''));
      return;
    }

    if (numeric.length > 1) {
      const combined = (value.slice(0, idx) + numeric).slice(0, 4);
      onChange(combined);
      focusIndex(Math.min(3, combined.length));
      return;
    }

    const nextArr = [...digits];
    nextArr[idx] = numeric;
    const joined = nextArr.join('').slice(0, 4);
    onChange(joined);
    if (idx < 3) {
      focusIndex(idx + 1);
    }
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (!digits[idx] && idx > 0) {
        e.preventDefault();
        const nextArr = [...digits];
        nextArr[idx - 1] = '';
        onChange(nextArr.join(''));
        focusIndex(idx - 1);
      }
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      e.preventDefault();
      focusIndex(idx - 1);
    } else if (e.key === 'ArrowRight' && idx < 3) {
      e.preventDefault();
      focusIndex(idx + 1);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 4);
    if (!pasted) return;
    e.preventDefault();
    onChange(pasted);
    focusIndex(Math.min(3, pasted.length - 1));
  };

  return (
    <fieldset className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <legend className="pm-mono-label text-[#2A4035]">{label}</legend>
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
          className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full px-2.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[#4A5D54] transition hover:bg-[#EFECE3] hover:text-[#0F291E] focus-visible:outline-2"
        >
          {visible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          <span>{visible ? 'Hide' : 'Show'}</span>
        </button>
      </div>

      <div className="grid max-w-[280px] grid-cols-4 gap-3.5">
        {[0, 1, 2, 3].map((idx) => (
          <input
            key={idx}
            ref={(el) => {
              inputsRef.current[idx] = el;
            }}
            id={`${idPrefix}-${idx}`}
            type={visible ? 'text' : 'password'}
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={4}
            autoComplete={idx === 0 ? autoComplete : 'off'}
            aria-label={`${label} digit ${idx + 1}`}
            aria-invalid={Boolean(error)}
            value={digits[idx]}
            onChange={(e) => handleDigitChange(idx, e.target.value)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            onPaste={handlePaste}
            className={`h-14 w-full rounded-xl border bg-[#FCFBF8] text-center font-mono text-xl font-medium tabular-nums text-[#0F291E] transition focus:border-[#B88B4A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B88B4A]/25 ${
              error ? 'border-[#9A3412]' : 'border-[#0F291E]/18'
            }`}
          />
        ))}
      </div>

      {error ? (
        <p role="alert" className="text-xs font-medium text-[#9A3412]">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-xs text-[#4A5D54]">{helperText}</p>
      ) : null}
    </fieldset>
  );
}
