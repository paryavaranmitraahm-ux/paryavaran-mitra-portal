import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  FolderOpen,
  HardDrive,
  Pin,
  Sheet,
  Loader2,
  Star,
} from 'lucide-react';
import { formatBytesToGb } from '../../lib/adminLogic';
import { formatShortDateTime } from '../../lib/notifications';
import type {
  DriveStorageStats,
  PinnedNotice,
  SubmissionPhoto,
  WorkSubmission,
} from '../../types/portal';
import { isLiveBackendMode } from '../../lib/api';

interface AdminNoticeDriveTabProps {
  pinnedNotice: PinnedNotice;
  storageStats: DriveStorageStats;
  submissions: WorkSubmission[];
  onPublishNotice: (message: string) => Promise<string | null>;
  onToggleLowStorageDemo: (isLow: boolean) => Promise<void>;
  onToggleStarPhoto: (submissionId: string, photoIndex: number) => Promise<void>;
  busyKey: string | null;
  onOpenLightbox: (photo: SubmissionPhoto, title: string, submissionId: string, photoIndex: number) => void;
}

export function AdminNoticeDriveTab({
  pinnedNotice,
  storageStats,
  submissions,
  onPublishNotice,
  onToggleLowStorageDemo,
  onToggleStarPhoto,
  busyKey,
  onOpenLightbox,
}: AdminNoticeDriveTabProps) {
  const [noticeText, setNoticeText] = useState(pinnedNotice.message);
  const [noticeError, setNoticeError] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    setNoticeText(pinnedNotice.message);
  }, [pinnedNotice.message]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setNoticeError(null);
    setPublishing(true);
    const err = await onPublishNotice(noticeText);
    setPublishing(false);
    if (err) setNoticeError(err);
  };

  const usedPct = Math.min(
    100,
    Math.round((storageStats.usedBytes / Math.max(1, storageStats.limitBytes)) * 100),
  );
  const isLow = storageStats.lowStorageAlert;

  const starredPhotos: Array<{
    submissionId: string;
    photoIndex: number;
    photo: SubmissionPhoto;
    title: string;
    volunteerName: string;
  }> = [];
  for (const sub of submissions) {
    sub.photos.forEach((photo, idx) => {
      if (photo.starred) {
        starredPhotos.push({
          submissionId: sub.id,
          photoIndex: idx,
          photo,
          title: sub.workTitle,
          volunteerName: sub.volunteerName,
        });
      }
    });
  }

  return (
    <div className="pm-enter space-y-6">
      <div className="border-b border-[#0F291E]/10 pb-5">
        <p className="pm-mono-label text-[#997035]">05 / Broadcast &amp; Storage</p>
        <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#0F291E] sm:text-4xl">
          Notice Board &amp; Drive Governance
        </h1>
        <p className="mt-1.5 text-sm text-[#4A5D54]">
          Broadcast updates to every approved student&apos;s Home screen, monitor your 15 GB Google
          Drive storage, and review starred field highlights.
        </p>
      </div>

      {/* 1. Editorial Pinned Notice Board Editor */}
      <section className="rounded-3xl border border-[#0F291E]/10 border-l-[3px] border-l-[#B88B4A] bg-[#FCFBF8] p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Pin className="h-4 w-4 text-[#B88B4A]" aria-hidden="true" />
            <h2 className="font-display text-2xl font-medium text-[#0F291E]">
              Pinned Notice Board
            </h2>
          </div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#4A5D54]">
            Last published: {formatShortDateTime(pinnedNotice.updatedAt)}
          </p>
        </div>
        <p className="mt-1.5 text-xs text-[#4A5D54]">
          Displayed at the top of every approved student&apos;s Home tab. Publishing marks it as
          &ldquo;New&rdquo; for all students until they click Mark as Read.
        </p>

        <form onSubmit={handlePublish} className="mt-4 space-y-3">
          <textarea
            rows={4}
            aria-label="Pinned notice message"
            value={noticeText}
            onChange={(e) => setNoticeText(e.target.value)}
            placeholder="Share orientation instructions, reminders, or seasonal notes…"
            className="w-full rounded-2xl border border-[#0F291E]/15 bg-[#F6F3EC] px-4 py-3 text-sm leading-relaxed text-[#0F291E] focus:border-[#B88B4A] focus:bg-white focus:outline-none"
          />
          {noticeError && (
            <p role="alert" className="text-xs font-medium text-[#9A3412]">
              {noticeError}
            </p>
          )}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={publishing}
              className="min-h-[44px] rounded-full bg-[#0A1D15] px-7 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#FCFBF8] transition hover:bg-[#17382A] disabled:opacity-60"
            >
              {publishing ? 'Publishing…' : 'Publish Notice'}
            </button>
          </div>
        </form>
      </section>

      {/* 2. Precision 15 GB Drive Capacity Gauge */}
      <section className="rounded-3xl border border-[#0F291E]/10 bg-[#FCFBF8] p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <span
              className={`inline-flex h-11 w-11 items-center justify-center rounded-full ${
                isLow ? 'bg-[#7C2D12] text-[#FDE68A]' : 'bg-[#0A1D15] text-[#D6B072]'
              }`}
            >
              <HardDrive className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-2xl font-medium text-[#0F291E]">
                Google Drive Storage (15 GB Free Tier)
              </h2>
              <p className="mt-0.5 text-xs text-[#4A5D54]">
                <span className="font-mono font-medium text-[#0F291E]">
                  {formatBytesToGb(storageStats.usedBytes)}
                </span>{' '}
                used of {formatBytesToGb(storageStats.limitBytes)} ·{' '}
                <strong className={isLow ? 'text-[#9A3412]' : 'text-[#14532D]'}>
                  {formatBytesToGb(storageStats.remainingBytes)} remaining
                </strong>
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] ${
              isLow ? 'bg-[#7C2D12] text-[#FDE68A]' : 'bg-[#ECFDF5] text-[#14532D]'
            }`}
          >
            {isLow && <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />}
            <span>{isLow ? '< 5 GB Warning' : 'Healthy Storage'}</span>
          </span>
        </div>

        {/* Precision Gauge Bar */}
        <div className="relative mt-5 h-3 w-full overflow-hidden rounded-full bg-[#EFECE3]">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isLow
                ? 'bg-gradient-to-r from-[#B45309] to-[#9A3412]'
                : 'bg-gradient-to-r from-[#0A1D15] via-[#2D6A4F] to-[#D6B072]'
            }`}
            style={{ width: `${usedPct}%` }}
          />
          <div
            className="pointer-events-none absolute inset-y-0 left-[66.6%] w-px bg-[#9A3412]/40"
            title="5 GB remaining warning threshold"
            aria-hidden="true"
          />
        </div>
        <div className="mt-1.5 flex justify-between font-mono text-[10px] uppercase tracking-[0.08em] text-[#63756C]">
          <span>0 GB</span>
          <span>10 GB (Warning Threshold)</span>
          <span>15 GB</span>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#0F291E]/10 bg-[#F6F3EC] p-4">
          <p className="max-w-[60ch] text-xs leading-relaxed text-[#4A5D54]">
            Yearly cleanup tip: Review old Drive submission folders after finalizing verified hours
            for offline certificates. Starred highlight photos stay safe inside{' '}
            <code className="font-mono text-[11px] text-[#0F291E]">Keep_Forever_Highlights</code>.
          </p>
          <a
            href={storageStats.submissionsFolderUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#0F291E]/18 bg-white px-4 py-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#0F291E] transition hover:border-[#B88B4A]"
          >
            <span>Open Drive Submissions Folder</span>
            <ExternalLink className="h-3.5 w-3.5 text-[#997035]" aria-hidden="true" />
          </a>
        </div>

        {/* Subtle Demo Low-Storage Toggle */}
        {!isLiveBackendMode() && (
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#0F291E]/10 pt-4">
            <div>
              <p className="text-xs font-semibold text-[#0F291E]">
                Demo: Simulate &lt; 5 GB Storage Alert
              </p>
              <p className="text-[11px] text-[#4A5D54]">
                Mock Mode preview — shows the persistent top warning banner across all Admin tabs.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isLow}
              aria-label="Demo simulate low storage alert"
              onClick={() => onToggleLowStorageDemo(!isLow)}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition ${
                isLow ? 'bg-[#9A3412]' : 'bg-[#CFC7B4]'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition ${
                  isLow ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        )}


      </section>

      {/* 3. Executive Quick Shortcuts Cards */}
      <section className="grid gap-4 sm:grid-cols-3">
        <a
          href={storageStats.sheetUrl}
          target="_blank"
          rel="noreferrer"
          className="group flex flex-col justify-between rounded-2xl border border-[#0F291E]/12 bg-[#FCFBF8] p-5 transition hover:border-[#B88B4A]"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#0A1D15] text-[#D6B072]">
              <Sheet className="h-4 w-4" aria-hidden="true" />
            </span>
            <ExternalLink className="h-4 w-4 text-[#4A5D54] group-hover:text-[#997035]" aria-hidden="true" />
          </div>
          <div className="mt-4">
            <p className="font-display text-xl font-medium text-[#0F291E]">Open Raw Google Sheet</p>
            <p className="mt-0.5 text-[11px] text-[#4A5D54]">
              Database &amp; offline certificate hour totals
            </p>
          </div>
        </a>

        <a
          href={storageStats.submissionsFolderUrl}
          target="_blank"
          rel="noreferrer"
          className="group flex flex-col justify-between rounded-2xl border border-[#0F291E]/12 bg-[#FCFBF8] p-5 transition hover:border-[#B88B4A]"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#0A1D15] text-[#D6B072]">
              <FolderOpen className="h-4 w-4" aria-hidden="true" />
            </span>
            <ExternalLink className="h-4 w-4 text-[#4A5D54] group-hover:text-[#997035]" aria-hidden="true" />
          </div>
          <div className="mt-4">
            <p className="font-display text-xl font-medium text-[#0F291E]">
              Open Drive Submissions Folder
            </p>
            <p className="mt-0.5 text-[11px] text-[#4A5D54]">
              Yearly cleanup &amp; full-resolution photo check
            </p>
          </div>
        </a>

        <a
          href={storageStats.highlightsFolderUrl}
          target="_blank"
          rel="noreferrer"
          className="group flex flex-col justify-between rounded-2xl border border-[#D6B072]/40 bg-[#0A1D15] p-5 text-[#FCFBF8] transition hover:border-[#D6B072]"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#D6B072]/45 bg-[#10291F] text-[#D6B072]">
              <Star className="h-4 w-4" fill="currentColor" aria-hidden="true" />
            </span>
            <ExternalLink className="h-4 w-4 text-[#D6B072]" aria-hidden="true" />
          </div>
          <div className="mt-4">
            <p className="font-display text-xl font-medium text-[#FCFBF8]">
              Open Keep_Forever_Highlights
            </p>
            <p className="mt-0.5 text-[11px] text-[#B4C1B8]">
              Starred best field-work photos archive
            </p>
          </div>
        </a>
      </section>

      {/* 4. Curated Starred Highlights Gallery */}
      <section className="rounded-3xl border border-[#0F291E]/10 bg-[#FCFBF8] p-5 sm:p-7">
        <div className="flex items-center justify-between gap-2 border-b border-[#0F291E]/10 pb-3">
          <div className="flex items-center gap-2.5">
            <Star className="h-4 w-4 text-[#B88B4A]" fill="currentColor" aria-hidden="true" />
            <h2 className="font-display text-2xl font-medium text-[#0F291E]">
              Starred Highlights ({starredPhotos.length})
            </h2>
          </div>
          <span className="pm-mono-label text-[#997035]">Curated Archive</span>
        </div>

        {starredPhotos.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-[#0F291E]/18 bg-[#F6F3EC] px-4 py-10 text-center text-xs text-[#4A5D54]">
            No photos starred yet. Click &ldquo;Star / Keep Best&rdquo; on any field submission
            photo inside the Queue or Volunteer Detail view.
          </p>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {starredPhotos.map((item) => (
              <div
                key={`${item.submissionId}-${item.photo.fileId}`}
                className="overflow-hidden rounded-2xl border border-[#0F291E]/10 bg-[#F6F3EC]"
              >
                <button
                  type="button"
                  onClick={() =>
                    onOpenLightbox(item.photo, item.title, item.submissionId, item.photoIndex)
                  }
                  className="block aspect-[4/3] w-full overflow-hidden bg-white"
                >
                  <img
                    src={item.photo.thumbnailUrl}
                    alt={item.title}
                    className="h-full w-full object-cover transition duration-300 hover:scale-105"
                  />
                </button>
                <div className="flex items-start justify-between gap-2 p-3">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#0F291E]">
                      {item.title}
                    </p>
                    <p className="truncate text-[10.5px] text-[#4A5D54]">{item.volunteerName}</p>
                  </div>
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() => onToggleStarPhoto(item.submissionId, item.photoIndex)}
                    aria-label="Remove star from photo"
                    className="relative inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full after:absolute after:-inset-2 bg-[#0A1D15] text-[#D6B072] hover:bg-[#17382A]"
                  >
                    {busyKey === `star:${item.submissionId}:${item.photoIndex}` ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-label="Saving…" />
                    ) : (
                      <Star className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
