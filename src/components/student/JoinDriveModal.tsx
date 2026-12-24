import { formatHours } from '../../lib/formatHours';
import { useEffect } from 'react';
import { Calendar, Camera, Clock, Loader2, MapPin, Users, X } from 'lucide-react';
import { formatShortDate } from '../../lib/notifications';
import type { WorkAnnouncement } from '../../types/portal';

interface JoinDriveModalProps {
  announcement: WorkAnnouncement | null;
  submitting: boolean;
  error: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export function JoinDriveModal({
  announcement,
  submitting,
  error,
  onConfirm,
  onCancel,
}: JoinDriveModalProps) {
  useEffect(() => {
    if (!announcement) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [announcement, submitting, onCancel]);

  if (!announcement) return null;

  const filled = announcement.joinedEmails.length;
  const spotsText =
    announcement.maxVolunteers !== null
      ? `${filled} / ${announcement.maxVolunteers} spots filled`
      : 'Open to all approved volunteers';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="join-drive-title"
      onClick={() => !submitting && onCancel()}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#07150F]/72 p-0 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="pm-enter w-full max-w-lg overflow-hidden rounded-t-3xl border border-[#D6B072]/35 bg-[#FCFBF8] shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-4 bg-[#0A1D15] px-6 py-5 text-[#FCFBF8]">
          <div>
            <p className="pm-mono-label text-[#D6B072]">Confirm Participation</p>
            <h2 id="join-drive-title" className="mt-1.5 font-display text-2xl font-medium text-[#FCFBF8]">
              {announcement.title}
            </h2>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            aria-label="Close confirmation dialog"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#10291F] text-[#D6B072] transition hover:bg-[#17382A]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6">
          <p className="text-sm leading-relaxed text-[#2A4035]">
            Please confirm your availability for this field drive before reserving a spot.
          </p>

          <dl className="mt-5 space-y-2.5 rounded-2xl border border-[#0F291E]/10 bg-[#F6F3EC] p-4 text-sm">
            <div className="flex items-start gap-2.5">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#997035]" aria-hidden="true" />
              <div>
                <dt className="sr-only">Date</dt>
                <dd className="font-medium text-[#0F291E]">{formatShortDate(announcement.date)}</dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#997035]" aria-hidden="true" />
              <div>
                <dt className="sr-only">Time</dt>
                <dd className="text-[#2A4035]">{announcement.time}</dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#997035]" aria-hidden="true" />
              <div>
                <dt className="sr-only">Location</dt>
                <dd className="text-[#2A4035]">{announcement.location}</dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Camera className="mt-0.5 h-4 w-4 shrink-0 text-[#997035]" aria-hidden="true" />
              <div>
                <dt className="sr-only">Photo Policy</dt>
                <dd className="text-[#2A4035]">
                  {announcement.photoRequired ? '1–2 photos required after completion' : 'Photos optional'}
                  {' · '}
                  {announcement.expectedHours > 0
                    ? `Expected: ${formatHours(announcement.expectedHours)}`
                    : 'Flexible hours — Ma’am verifies'}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Users className="mt-0.5 h-4 w-4 shrink-0 text-[#997035]" aria-hidden="true" />
              <div>
                <dt className="sr-only">Spots</dt>
                <dd className="font-mono text-xs tabular-nums text-[#2A4035]">{spotsText}</dd>
              </div>
            </div>
          </dl>

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-xl border border-[#9A3412]/25 bg-[#FDF6EC] px-4 py-2.5 text-xs font-medium text-[#9A3412]"
            >
              {error}
            </p>
          )}

          <p className="mt-4 text-xs text-[#4A5D54]">
            If you cannot come after joining, please tell Ma&apos;am.
          </p>
          <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={submitting}
              onClick={onCancel}
              className="min-h-[44px] rounded-full border border-[#0F291E]/18 bg-[#FCFBF8] px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.1em] text-[#0F291E] transition hover:bg-[#F6F3EC]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={onConfirm}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#0A1D15] px-6 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#FCFBF8] transition hover:bg-[#17382A] disabled:opacity-65"
            >
              {submitting && (
                <Loader2 className="h-4 w-4 animate-spin text-[#D6B072]" aria-hidden="true" />
              )}
              <span>{submitting ? 'Reserving Spot…' : 'Agree & Join'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
