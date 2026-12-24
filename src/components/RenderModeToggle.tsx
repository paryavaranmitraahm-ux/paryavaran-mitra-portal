import { Box, Leaf } from 'lucide-react';
import type { DowngradeReason, EffectiveRenderMode } from '../hooks/useAdaptive3D';

interface RenderModeToggleProps {
  mode: EffectiveRenderMode;
  supportsWebGl: boolean;
  downgradeReason: DowngradeReason;
  onToggle: () => void;
}

const REASON_LABELS: Record<Exclude<DowngradeReason, null>, string> = {
  'reduced-motion': 'Lite Mode enabled (reduced motion preference)',
  'no-webgl': 'Lite Mode enabled (WebGL unavailable on this device)',
  'low-cores': 'Lite Mode enabled automatically for smoother speed',
  'low-memory': 'Lite Mode enabled automatically for lower memory',
  'low-fps': 'Lite Mode enabled automatically after low frame rate',
  'webgl-error': 'Lite Mode enabled after graphics fallback',
  manual: 'Lite Mode selected',
};

export function RenderModeToggle({
  mode,
  supportsWebGl,
  downgradeReason,
  onToggle,
}: RenderModeToggleProps) {
  const is3D = mode === '3d';
  const titleText =
    downgradeReason && !is3D ? REASON_LABELS[downgradeReason] : 'Toggle 3D planetary view or Lite Mode';

  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={!supportsWebGl}
      title={titleText}
      aria-pressed={is3D}
      aria-label={is3D ? 'Switch to Lite Mode' : 'Switch to 3D View'}
      className="z-40 inline-flex min-[641px]:fixed min-[641px]:bottom-4 min-[641px]:right-4 min-h-[44px] items-center gap-2 rounded-full border border-[#D6B072]/30 bg-[#0A1D15]/92 px-3.5 py-2 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-[#F6F3EC] shadow-lg backdrop-blur-md transition hover:border-[#D6B072]/65 hover:bg-[#10291F] focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {is3D ? (
        <Box className="h-3.5 w-3.5 text-[#D6B072]" aria-hidden="true" />
      ) : (
        <Leaf className="h-3.5 w-3.5 text-[#E4C892]" aria-hidden="true" />
      )}
      <span className="whitespace-nowrap">{is3D ? '3D View' : 'Lite Mode'}</span>
    </button>
  );
}
