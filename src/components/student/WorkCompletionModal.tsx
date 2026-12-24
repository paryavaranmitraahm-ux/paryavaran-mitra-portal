import { useScrollToError } from '../../hooks/useScrollToError';
import { formatHours } from '../../lib/formatHours';
import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Camera, Loader2, Trash2, Upload, X } from 'lucide-react';
import {
  compressImageFile,
  formatKbLabel,
  MAX_WORK_PHOTOS,
  validateWorkPhotoFile,
} from '../../lib/imageCompression';
import type {
  Proposal,
  SubmissionPhoto,
  WorkAnnouncement,
  WorkLogSubmitPayload,
  WorkSubmission,
} from '../../types/portal';

export interface WorkFormContext {
  mode: 'new' | 'resubmit';
  announcement?: WorkAnnouncement | null;
  proposal?: Proposal | null;
  submission?: WorkSubmission | null;
}

interface AttachedPhoto extends SubmissionPhoto {
  originalKb?: number;
}

interface WorkCompletionModalProps {
  context: WorkFormContext | null;
  volunteerEmail: string;
  onClose: () => void;
  onSubmitNew: (payload: WorkLogSubmitPayload) => Promise<{ ok: boolean; error?: string }>;
  onResubmit: (
    submissionId: string,
    payload: WorkLogSubmitPayload,
  ) => Promise<{ ok: boolean; error?: string }>;
}

export function WorkCompletionModal({
  context,
  volunteerEmail,
  onClose,
  onSubmitNew,
  onResubmit,
}: WorkCompletionModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [whatDidYouDo, setWhatDidYouDo] = useState('');
  const [howDidYouDoIt, setHowDidYouDoIt] = useState('');
  const [whereLocation, setWhereLocation] = useState('');
  const [workDate, setWorkDate] = useState('');
  const [workTime, setWorkTime] = useState('');
  const [claimedHours, setClaimedHours] = useState('');
  const [coVolunteersText, setCoVolunteersText] = useState('');
  const [peopleReached, setPeopleReached] = useState('');
  const [photos, setPhotos] = useState<AttachedPhoto[]>([]);
  const [compressing, setCompressing] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const formErrorScroll = useScrollToError<HTMLParagraphElement>(formError);
  const photoErrorScroll = useScrollToError<HTMLParagraphElement>(photoError);

  useEffect(() => {
    if (!context) return;
    setPhotoError(null);
    setFormError(null);

    if (context.mode === 'resubmit' && context.submission) {
      const s = context.submission;
      setWhatDidYouDo(s.whatDidYouDo);
      setHowDidYouDoIt(s.howDidYouDoIt);
      setWhereLocation(s.whereLocation);
      setWorkDate(s.workDate);
      setWorkTime(s.workTime);
      setClaimedHours(String(s.claimedHours));
      setCoVolunteersText(s.coVolunteers.join(', '));
      setPeopleReached(s.peopleReached ? String(s.peopleReached) : '');
      setPhotos(s.photos.map((p) => ({ ...p })));
      return;
    }

    const ann = context.announcement;
    const today = new Date().toLocaleDateString('en-CA'); // local date, not UTC

    setWhatDidYouDo('');
    setHowDidYouDoIt('');
    setWhereLocation(ann?.location ?? '');
    setWorkDate(ann?.date ?? today);
    setWorkTime(ann?.time ?? '');
    setClaimedHours(
      ann && ann.expectedHours > 0 ? String(ann.expectedHours) : '',
    );
    setCoVolunteersText('');
    setPeopleReached('');
    setPhotos([]);
  }, [context]);

  useEffect(() => {
    if (!context) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [context, submitting, onClose]);

  if (!context) return null;

  const isResubmit = context.mode === 'resubmit' && Boolean(context.submission);
  const linkedAnnouncement = context.announcement ?? null;
  const linkedProposal = context.proposal ?? null;
  const photoRequired = Boolean(linkedAnnouncement?.photoRequired);
  const workTitle =
    context.submission?.workTitle ||
    linkedAnnouncement?.title ||
    linkedProposal?.title ||
    'Volunteer Field Work';

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setPhotoError(null);
    setFormError(null);

    const files = Array.from(fileList);
    if (photos.length + files.length > MAX_WORK_PHOTOS) {
      setPhotoError(`Maximum ${MAX_WORK_PHOTOS} photos allowed per submission.`);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    for (const file of files) {
      const err = validateWorkPhotoFile(file);
      if (err) {
        setPhotoError(err);
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
    }

    setCompressing(true);
    try {
      const nextPhotos: AttachedPhoto[] = [];
      for (const file of files) {
        const result = await compressImageFile(file);
        nextPhotos.push({
          fileId: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          thumbnailUrl: result.base64DataUrl,
          driveUrl: 'https://drive.google.com/drive/my-drive',
          starred: false,
          fileName: result.fileName,
          compressedKb: result.compressedKb,
          originalKb: result.originalKb,
        });
      }
      setPhotos((prev) => [...prev, ...nextPhotos].slice(0, MAX_WORK_PHOTOS));
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Could not process the selected photo.');
    } finally {
      setCompressing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    formErrorScroll.retry();

    const parsedHours = Number.parseFloat(claimedHours);
    const parsedReached = peopleReached.trim() === '' ? 0 : Number.parseInt(peopleReached, 10);

    if (whatDidYouDo.trim().length < 5) {
      setFormError('Please describe what you did (at least 5 characters).');
      return;
    }
    if (howDidYouDoIt.trim().length < 5) {
      setFormError('Please describe how you did it (at least 5 characters).');
      return;
    }
    if (!whereLocation.trim()) {
      setFormError('Please enter where the work took place.');
      return;
    }
    if (!workDate.trim() || !workTime.trim()) {
      setFormError('Please fill in both date and time of work.');
      return;
    }
    if (!Number.isFinite(parsedHours) || parsedHours < 0.5 || parsedHours > 24) {
      setFormError('Hours spent must be between 0.5 and 24.');
      return;
    }
    if (!Number.isFinite(parsedReached) || parsedReached < 0) {
      setFormError('People reached must be 0 or a positive number.');
      return;
    }
    if (photoRequired && photos.length === 0) {
      setFormError('At least 1 photo is required for this drive. Please upload 1–2 photos.');
      return;
    }

    const payload: WorkLogSubmitPayload = {
      volunteerEmail,
      announcementId: linkedAnnouncement?.id ?? context.submission?.announcementId ?? null,
      proposalId: linkedProposal?.id ?? context.submission?.proposalId ?? null,
      workTitle,
      whatDidYouDo,
      howDidYouDoIt,
      whereLocation,
      workDate,
      workTime,
      claimedHours: parsedHours,
      coVolunteers: coVolunteersText
        .split(',')
        .map((n) => n.trim())
        .filter(Boolean),
      peopleReached: parsedReached,
      photos: photos.map(({ originalKb: _omit, ...rest }) => rest),
    };

    setSubmitting(true);
    const result =
      isResubmit && context.submission
        ? await onResubmit(context.submission.id, payload)
        : await onSubmitNew(payload);
    setSubmitting(false);

    if (!result.ok) {
      setFormError(result.error ?? 'Could not submit your work log. Please try again.');
      return;
    }

    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="work-modal-title"
      onClick={() => !submitting && onClose()}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#07150F]/72 backdrop-blur-xs sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="pm-enter flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-[#D6B072]/35 bg-[#FCFBF8] shadow-2xl sm:rounded-3xl"
      >
        {/* Dark Canopy Obsidian Header (shrink-0 preserved) */}
        <div className="flex shrink-0 items-start justify-between gap-4 bg-[#0A1D15] px-5 py-4 text-[#FCFBF8] sm:px-7">
          <div className="min-w-0">
            <p className="pm-mono-label text-[#D6B072]">
              {isResubmit
                ? 'Edit & Resubmit Work Log'
                : linkedProposal
                  ? 'Work Under Approved Proposal'
                  : 'Submit Completed Work'}
            </p>
            <h2
              id="work-modal-title"
              className="mt-1 truncate font-display text-xl font-medium text-[#FCFBF8] sm:text-2xl"
            >
              {workTitle}
            </h2>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close work submission form"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#10291F] text-[#D6B072] transition hover:bg-[#17382A]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Form (min-h-0 flex-1 preserved) */}
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col overflow-hidden" noValidate>
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-7">
            {isResubmit && context.submission?.adminNote && (
              <div className="rounded-2xl border border-[#B45309]/35 bg-[#FDF6EC] p-4">
                <p className="flex items-center gap-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#9A3412]">
                  <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Revision Note from Ma&apos;am</span>
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#7C2D12]">
                  {context.submission.adminNote}
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="wf-what" className="pm-mono-label block text-[#2A4035]">
                What did you do? <span className="text-[#9A3412]">*</span>
              </label>
              <textarea
                id="wf-what"
                rows={3}
                placeholder="Summarize the field tasks, awareness interactions, or eco-activity completed."
                value={whatDidYouDo}
                onChange={(e) => setWhatDidYouDo(e.target.value)}
                className="w-full rounded-xl border border-[#0F291E]/18 bg-white px-4 py-3 text-sm text-[#0F291E] placeholder:text-[#63756C]/55 focus:border-[#B88B4A] focus:outline-none focus:ring-2 focus:ring-[#B88B4A]/25"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="wf-how" className="pm-mono-label block text-[#2A4035]">
                How did you do it? <span className="text-[#9A3412]">*</span>
              </label>
              <textarea
                id="wf-how"
                rows={2}
                placeholder="Tools, method, materials used, or coordination with local residents / school staff."
                value={howDidYouDoIt}
                onChange={(e) => setHowDidYouDoIt(e.target.value)}
                className="w-full rounded-xl border border-[#0F291E]/18 bg-white px-4 py-3 text-sm text-[#0F291E] placeholder:text-[#63756C]/55 focus:border-[#B88B4A] focus:outline-none focus:ring-2 focus:ring-[#B88B4A]/25"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="wf-where" className="pm-mono-label block text-[#2A4035]">
                Where / Location <span className="text-[#9A3412]">*</span>
              </label>
              <input
                id="wf-where"
                type="text"
                placeholder="e.g., Thaltej Lake Promenade, Ahmedabad"
                value={whereLocation}
                onChange={(e) => setWhereLocation(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#0F291E]/18 bg-white px-4 text-sm text-[#0F291E] focus:border-[#B88B4A] focus:outline-none focus:ring-2 focus:ring-[#B88B4A]/25"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="wf-date" className="pm-mono-label block text-[#2A4035]">
                  Date of Work <span className="text-[#9A3412]">*</span>
                </label>
                <input
                  id="wf-date"
                  type="date"
                  value={workDate}
                  onChange={(e) => setWorkDate(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#0F291E]/18 bg-white px-4 text-sm text-[#0F291E] focus:border-[#B88B4A] focus:outline-none focus:ring-2 focus:ring-[#B88B4A]/25"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="wf-time" className="pm-mono-label block text-[#2A4035]">
                  Time of Work <span className="text-[#9A3412]">*</span>
                </label>
                <input
                  id="wf-time"
                  type="text"
                  placeholder="e.g., 07:00 AM – 10:00 AM"
                  value={workTime}
                  onChange={(e) => setWorkTime(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#0F291E]/18 bg-white px-4 text-sm text-[#0F291E] focus:border-[#B88B4A] focus:outline-none focus:ring-2 focus:ring-[#B88B4A]/25"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 sm:items-start">
              <div className="space-y-1.5">
                <label
                  htmlFor="wf-hours"
                  className="pm-mono-label flex items-end text-[#2A4035] sm:min-h-[28px]"
                >
                  <span>
                    Hours Spent <span className="text-[#9A3412]">*</span>
                  </span>
                </label>
                <input
                  id="wf-hours"
                  type="number"
                  min={0.5}
                  max={24}
                  step={0.5}
                  placeholder="e.g., 3"
                  value={claimedHours}
                  onChange={(e) => setClaimedHours(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#0F291E]/18 bg-white px-4 font-mono text-sm tabular-nums text-[#0F291E] focus:border-[#B88B4A] focus:outline-none focus:ring-2 focus:ring-[#B88B4A]/25"
                />
                {linkedAnnouncement && linkedAnnouncement.expectedHours > 0 && (
                  <p className="text-xs text-[#4A5D54]">
                    Pre-announced expected hours: {formatHours(linkedAnnouncement.expectedHours)} — Ma&apos;am
                    will verify final hours
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="wf-reached"
                  className="pm-mono-label flex items-end text-[#2A4035] sm:min-h-[28px]"
                >
                  <span>People / Students Reached (Optional)</span>
                </label>
                <input
                  id="wf-reached"
                  type="number"
                  min={0}
                  step={1}
                  placeholder="e.g., 40"
                  value={peopleReached}
                  onChange={(e) => setPeopleReached(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#0F291E]/18 bg-white px-4 font-mono text-sm tabular-nums text-[#0F291E] focus:border-[#B88B4A] focus:outline-none focus:ring-2 focus:ring-[#B88B4A]/25"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="wf-co" className="pm-mono-label block text-[#2A4035]">
                Co-Volunteers / Teammates (Optional)
              </label>
              <input
                id="wf-co"
                type="text"
                placeholder="e.g., Aarav Patel, Diya Trivedi (comma separated)"
                value={coVolunteersText}
                onChange={(e) => setCoVolunteersText(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#0F291E]/18 bg-white px-4 text-sm text-[#0F291E] focus:border-[#B88B4A] focus:outline-none focus:ring-2 focus:ring-[#B88B4A]/25"
              />
            </div>

            {/* Photos Upload Section (Max 2, strictly no videos) */}
            <div className="space-y-3 rounded-2xl border border-[#0F291E]/12 bg-[#F6F3EC] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Camera className="h-4 w-4 text-[#997035]" aria-hidden="true" />
                  <p className="text-sm font-semibold text-[#0F291E]">
                    {photoRequired
                      ? 'Upload 1–2 Photos (Required)'
                      : 'Upload 1–2 Photos (Optional)'}
                  </p>
                </div>
                <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#4A5D54]">
                  {photos.length} / {MAX_WORK_PHOTOS} attached
                </span>
              </div>

              <p className="text-xs leading-relaxed text-[#4A5D54]">
                JPEG, PNG, or WebP photos only — videos are not supported. Photos are compressed
                automatically on your device (max 1280px).
              </p>

              {photos.length > 0 && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {photos.map((photo, idx) => (
                    <div
                      key={photo.fileId}
                      className="overflow-hidden rounded-xl border border-[#0F291E]/15 bg-[#FCFBF8]"
                    >
                      <div className="relative h-32 w-full bg-[#EFECE3]">
                        <img
                          src={photo.thumbnailUrl}
                          alt={`Selected field photo ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setPhotos((prev) => prev.filter((p) => p.fileId !== photo.fileId))
                          }
                          aria-label={`Remove photo ${idx + 1}`}
                          className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#0A1D15]/85 text-[#FCFBF8] transition hover:bg-[#9A3412]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-2 px-3 py-2 text-[11px]">
                        <span className="truncate font-medium text-[#0F291E]">
                          {photo.fileName ?? `photo-${idx + 1}.jpg`}
                        </span>
                        {photo.compressedKb ? (
                          <span className="shrink-0 rounded-full bg-[#0A1D15] px-2 py-0.5 font-mono text-[10px] tabular-nums text-[#E4C892]">
                            {photo.originalKb && photo.originalKb !== photo.compressedKb
                              ? `${formatKbLabel(photo.originalKb)} → ${formatKbLabel(photo.compressedKb)}`
                              : formatKbLabel(photo.compressedKb)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {photos.length < MAX_WORK_PHOTOS && (
                <div>
                  <input
                    ref={fileInputRef}
                    id="wf-photos"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={(e) => handleFilesSelected(e.target.files)}
                    className="sr-only"
                  />
                  <label
                    htmlFor="wf-photos"
                    className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#B88B4A]/55 bg-[#FCFBF8] px-4 py-3 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-[#0F291E] transition hover:border-[#B88B4A] hover:bg-white"
                  >
                    {compressing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin text-[#B88B4A]" aria-hidden="true" />
                        <span>Compressing photo…</span>
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4 text-[#997035]" aria-hidden="true" />
                        <span>Choose Photo{MAX_WORK_PHOTOS - photos.length === 2 ? 's' : ''}</span>
                      </>
                    )}
                  </label>
                </div>
              )}

              {photoError && (
                <p
                  ref={photoErrorScroll.ref}
                  role="alert"
                  className="text-xs font-medium text-[#9A3412]"
                >
                  {photoError}
                </p>
              )}
            </div>

            {formError && (
              <p
                ref={formErrorScroll.ref}
                role="alert"
                className="rounded-xl border border-[#9A3412]/25 bg-[#FDF6EC] px-4 py-3 text-xs font-medium text-[#9A3412]"
              >
                {formError}
              </p>
            )}
          </div>

          {(compressing || submitting) && (
            <p
              role="status"
              className="flex shrink-0 items-center gap-2 border-t border-[#B88B4A]/35 bg-[#FDF6EC] px-5 py-3 text-xs font-medium text-[#7C2D12] sm:px-7"
            >
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
              {compressing
                ? 'Compressing photos…'
                : photos.some((p) => p.fileId.startsWith('local-'))
                  ? 'Uploading to Drive (this may take 15–30 seconds)…'
                  : 'Submitting…'}
            </p>
          )}

          {/* Sticky Footer Actions (shrink-0 preserved) */}
          <div className="flex shrink-0 flex-col-reverse gap-2.5 border-t border-[#0F291E]/10 bg-[#F6F3EC] px-5 py-3.5 sm:flex-row sm:justify-end sm:px-7">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="min-h-[44px] rounded-full border border-[#0F291E]/18 bg-[#FCFBF8] px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.1em] text-[#0F291E] transition hover:bg-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || compressing}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#0A1D15] px-7 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#FCFBF8] transition hover:bg-[#17382A] disabled:opacity-65"
            >
              {submitting && (
                <Loader2 className="h-4 w-4 animate-spin text-[#D6B072]" aria-hidden="true" />
              )}
              <span>
                {submitting
                  ? 'Submitting…'
                  : isResubmit
                    ? 'Resubmit Work Log'
                    : 'Submit Work Log'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
