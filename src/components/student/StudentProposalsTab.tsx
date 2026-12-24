import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardPlus,
  Clock,
  Loader2,
  Plus,
  XCircle,
} from 'lucide-react';
import { THRUST_AREA_OPTIONS } from '../../config/branding';
import { formatShortDate } from '../../lib/notifications';
import type { Proposal, ProposalStatus, ProposalSubmitPayload } from '../../types/portal';

interface StudentProposalsTabProps {
  volunteerEmail: string;
  proposals: Proposal[];
  onSubmitProposal: (payload: ProposalSubmitPayload) => Promise<{ ok: boolean; error?: string }>;
  onLogWorkForProposal: (proposal: Proposal) => void;
}

const PROPOSAL_STATUS_META: Record<
  ProposalStatus,
  { label: string; className: string; borderAccent: string }
> = {
  Approved: {
    label: 'Approved',
    className: 'bg-[#ECFDF5] text-[#14532D] ring-1 ring-[#14532D]/15',
    borderAccent: 'border-l-[#14532D]',
  },
  Pending: {
    label: 'Pending Review',
    className: 'bg-[#EFECE3] text-[#2A4035]',
    borderAccent: 'border-l-[#B88B4A]',
  },
  Rejected: {
    label: 'Not Approved',
    className: 'bg-[#FDF6EC] text-[#9A3412] ring-1 ring-[#9A3412]/25',
    borderAccent: 'border-l-[#9A3412]',
  },
};

export function StudentProposalsTab({
  volunteerEmail,
  proposals,
  onSubmitProposal,
  onLogWorkForProposal,
}: StudentProposalsTabProps) {
  const [formOpen, setFormOpen] = useState(proposals.length === 0);
  const [title, setTitle] = useState('');
  const [domain, setDomain] = useState<string>(THRUST_AREA_OPTIONS[1]);
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (title.trim().length < 3) {
      setError('Please enter a proposal title (at least 3 characters).');
      return;
    }
    if (description.trim().length < 10) {
      setError('Please describe your idea in at least 10 characters.');
      return;
    }

    setSubmitting(true);
    const res = await onSubmitProposal({
      volunteerEmail,
      title,
      domain,
      description,
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error ?? 'Could not submit proposal.');
      return;
    }

    setTitle('');
    setDescription('');
    setDomain(THRUST_AREA_OPTIONS[1]);
    setFormOpen(false);
  };

  return (
    <div className="pm-enter space-y-6">
      <div className="border-b border-[#0F291E]/10 pb-5">
        <p className="pm-mono-label text-[#997035]">04 / Initiatives</p>
        <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#0F291E] sm:text-4xl">
          Activity Proposals
        </h1>
        <p className="mt-1.5 text-sm text-[#4A5D54]">
          Pitch your own campus or community environmental initiatives aligned with Paryavaran
          Mitra&apos;s thrust areas.
        </p>
      </div>

      {/* Expandable Submit New Proposal Card */}
      <section className="overflow-hidden rounded-3xl border border-[#0F291E]/12 bg-[#FCFBF8]">
        <button
          type="button"
          aria-expanded={formOpen}
          onClick={() => setFormOpen((prev) => !prev)}
          className="flex min-h-[60px] w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-[#F6F3EC] sm:px-6"
        >
          <span className="inline-flex items-center gap-3 font-display text-xl font-medium text-[#0F291E]">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#0A1D15] text-[#D6B072]">
              <Plus className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>Submit New Proposal</span>
          </span>
          {formOpen ? (
            <ChevronUp className="h-4 w-4 text-[#4A5D54]" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#4A5D54]" aria-hidden="true" />
          )}
        </button>

        {formOpen && (
          <form
            onSubmit={handleSubmit}
            className="space-y-4 border-t border-[#0F291E]/10 bg-white px-5 pb-6 pt-5 sm:px-6"
            noValidate
          >
            <div className="space-y-1.5">
              <label htmlFor="prop-title" className="pm-mono-label block text-[#2A4035]">
                Proposal Title <span className="text-[#9A3412]">*</span>
              </label>
              <input
                id="prop-title"
                type="text"
                placeholder="e.g., Campus Zero-Plastic Canteen Week"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#0F291E]/18 bg-[#FCFBF8] px-4 text-sm text-[#0F291E] focus:border-[#B88B4A] focus:outline-none focus:ring-2 focus:ring-[#B88B4A]/25"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="prop-domain" className="pm-mono-label block text-[#2A4035]">
                Thrust Area / Domain <span className="text-[#9A3412]">*</span>
              </label>
              <select
                id="prop-domain"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#0F291E]/18 bg-[#FCFBF8] px-4 text-sm text-[#0F291E] focus:border-[#B88B4A] focus:outline-none focus:ring-2 focus:ring-[#B88B4A]/25"
              >
                {THRUST_AREA_OPTIONS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="prop-desc" className="pm-mono-label block text-[#2A4035]">
                Proposal Description <span className="text-[#9A3412]">*</span>
              </label>
              <textarea
                id="prop-desc"
                rows={3}
                placeholder="Describe what you plan to organize, location, estimated participants, and expected outcome."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-[#0F291E]/18 bg-[#FCFBF8] px-4 py-3 text-sm text-[#0F291E] focus:border-[#B88B4A] focus:outline-none focus:ring-2 focus:ring-[#B88B4A]/25"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-[#9A3412]/25 bg-[#FDF6EC] px-4 py-2.5 text-xs font-medium text-[#9A3412]"
              >
                {error}
              </p>
            )}

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="min-h-[44px] rounded-full border border-[#0F291E]/18 bg-[#FCFBF8] px-5 py-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[#0F291E] hover:bg-[#F6F3EC]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#0A1D15] px-6 py-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#FCFBF8] transition hover:bg-[#17382A] disabled:opacity-65"
              >
                {submitting && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D6B072]" aria-hidden="true" />
                )}
                <span>{submitting ? 'Submitting…' : 'Submit Proposal'}</span>
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Submitted Proposals List */}
      {proposals.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#0F291E]/18 bg-[#FCFBF8] px-6 py-12 text-center">
          <p className="text-sm text-[#4A5D54]">You have not submitted any proposals yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {proposals.map((prop) => {
            const meta = PROPOSAL_STATUS_META[prop.status];
            return (
              <article
                key={prop.id}
                className={`rounded-2xl border border-[#0F291E]/10 border-l-[3px] ${meta.borderAccent} bg-[#FCFBF8] p-5 sm:p-6`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] ${meta.className}`}
                    >
                      {prop.status === 'Approved' ? (
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      ) : prop.status === 'Rejected' ? (
                        <XCircle className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <Clock className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span>{meta.label}</span>
                    </span>
                    <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[#4A5D54]">
                      {prop.domain}
                    </span>
                  </div>
                  <span className="font-mono text-[10.5px] tabular-nums text-[#4A5D54]">
                    Submitted {formatShortDate(prop.createdAt)}
                  </span>
                </div>

                <h2 className="mt-3 font-display text-2xl font-medium text-[#0F291E]">
                  {prop.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#2A4035]">{prop.description}</p>

                {prop.adminComment && (
                  <p className="mt-4 rounded-xl border border-[#0F291E]/10 bg-[#F6F3EC] px-4 py-3 text-xs leading-relaxed text-[#2A4035]">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#0F291E]">
                      Ma&apos;am&apos;s comment:{' '}
                    </span>
                    {prop.adminComment}
                  </p>
                )}

                {prop.status === 'Approved' && (
                  <div className="mt-4 border-t border-[#0F291E]/10 pt-4">
                    <button
                      type="button"
                      onClick={() => onLogWorkForProposal(prop)}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#0A1D15] px-5 py-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-[#FCFBF8] transition hover:bg-[#17382A]"
                    >
                      <ClipboardPlus className="h-3.5 w-3.5 text-[#D6B072]" aria-hidden="true" />
                      <span>Log Work Under This Proposal</span>
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
