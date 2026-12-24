import { useEffect } from 'react';
import { ExternalLink, Loader2, Star, X } from 'lucide-react';
import type { SubmissionPhoto } from '../../types/portal';

interface PhotoLightboxProps {
  photo: SubmissionPhoto | null;
  title?: string;
  onClose: () => void;
  onToggleStar?: () => void;
  saving?: boolean;
}

export function PhotoLightbox({ photo, title, onClose, onToggleStar, saving = false }: PhotoLightboxProps) {
  useEffect(() => {
    if (!photo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [photo, onClose]);

  if (!photo) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title ? `Photo preview: ${title}` : 'Photo preview'}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#07150F]/90 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="pm-enter relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[#D6B072]/35 bg-[#0A1D15] text-[#FCFBF8] shadow-2xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-[#D6B072]/20 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="truncate font-display text-xl font-medium text-[#FCFBF8]">
              {title || photo.fileName || 'Field Work Photo'}
            </p>
            {photo.compressedKb ? (
              <p className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#D6B072]">
                {photo.fileName ?? 'photo.jpg'} · {photo.compressedKb} KB
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo preview"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#10291F] text-[#D6B072] transition hover:bg-[#17382A]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-[#07150F] p-4 sm:p-6">
          <img
            src={photo.thumbnailUrl}
            alt={title || photo.fileName || 'Submitted volunteer field photo'}
            referrerPolicy="no-referrer"
            className="max-h-[60vh] w-auto max-w-full rounded-xl border border-[#D6B072]/20 object-contain"
          />
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#D6B072]/20 px-5 py-3.5 sm:px-6">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#B4C1B8]">
            {photo.starred
              ? 'Starred · Saved to Keep_Forever_Highlights'
              : 'Archived field submission photo'}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {onToggleStar && (
              <button
                type="button"
                onClick={onToggleStar}
                disabled={saving}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 font-mono text-[10.5px] uppercase tracking-[0.1em] transition ${
                  photo.starred
                    ? 'bg-[#D6B072] text-[#0A1D15] hover:bg-[#E4C892]'
                    : 'border border-[#D6B072]/35 bg-[#10291F] text-[#FCFBF8] hover:border-[#D6B072]'
                }`}
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Star
                    className="h-3.5 w-3.5"
                    fill={photo.starred ? 'currentColor' : 'none'}
                    aria-hidden="true"
                  />
                )}
                <span>{saving ? 'Saving…' : photo.starred ? 'Starred' : 'Star / Keep Best'}</span>
              </button>
            )}
            <a
              href={photo.driveUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#FCFBF8] px-4 py-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-[#0A1D15] transition hover:bg-[#E4C892]"
            >
              <span>Open Photo in Drive</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
