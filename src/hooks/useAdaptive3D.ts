import { useCallback, useEffect, useRef, useState } from 'react';
import { STORAGE_KEYS } from '../config/branding';

export type RenderModePreference = 'auto' | '3d' | 'lite';
export type EffectiveRenderMode = '3d' | 'lite';

export type DowngradeReason =
  | 'reduced-motion'
  | 'no-webgl'
  | 'low-cores'
  | 'low-memory'
  | 'low-fps'
  | 'webgl-error'
  | 'manual'
  | null;

interface HardwareProbe {
  supportsWebGl: boolean;
  isSoftwareGl: boolean;
  reducedMotion: boolean;
  cores: number | null;
  memoryGb: number | null;
  autoReason: DowngradeReason;
}

function readStoredPreference(): RenderModePreference {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.renderMode);
    if (raw === '3d' || raw === 'lite' || raw === 'auto') {
      return raw;
    }
  } catch {
    // Ignore storage errors
  }
  return 'auto';
}

function persistPreference(pref: RenderModePreference): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.renderMode, pref);
  } catch {
    // Ignore storage errors
  }
}

function probeHardware(): HardwareProbe {
  if (typeof window === 'undefined') {
    return {
      supportsWebGl: false,
      isSoftwareGl: false,
      reducedMotion: false,
      cores: null,
      memoryGb: null,
      autoReason: 'no-webgl',
    };
  }

  const reducedMotion =
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  const cores =
    typeof navigator.hardwareConcurrency === 'number'
      ? navigator.hardwareConcurrency
      : null;

  const memoryGb =
    typeof (navigator as Navigator & { deviceMemory?: number }).deviceMemory === 'number'
      ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? null
      : null;

  let supportsWebGl = false;
  let isSoftwareGl = false;

  try {
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null);
    if (gl) {
      supportsWebGl = true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) ?? '');
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    supportsWebGl = false;
  }

  let autoReason: DowngradeReason = null;
  if (reducedMotion) {
    autoReason = 'reduced-motion';
  } else if (!supportsWebGl) {
    autoReason = 'no-webgl';
  } else if (cores !== null && cores < 4) {
    autoReason = 'low-cores';
  } else if (memoryGb !== null && memoryGb < 4) {
    autoReason = 'low-memory';
  }

  return {
    supportsWebGl,
    isSoftwareGl,
    reducedMotion,
    cores,
    memoryGb,
    autoReason,
  };
}

export interface Adaptive3DState {
  preference: RenderModePreference;
  effectiveMode: EffectiveRenderMode;
  isSoftwareGl: boolean;
  supportsWebGl: boolean;
  downgradeReason: DowngradeReason;
  toggleMode: () => void;
  setMode: (mode: RenderModePreference) => void;
  reportFrameTime: (deltaSeconds: number) => void;
  reportWebGlError: () => void;
}

const LOW_FPS_THRESHOLD = 24;
const LOW_FPS_DURATION_MS = 1500;

export function useAdaptive3D(): Adaptive3DState {
  const [probe] = useState<HardwareProbe>(() => probeHardware());
  const [preference, setPreference] = useState<RenderModePreference>(() =>
    readStoredPreference(),
  );
  const [fpsDowngraded, setFpsDowngraded] = useState(false);
  const [webGlFailed, setWebGlFailed] = useState(false);

  const lowFpsSinceRef = useRef<number | null>(null);
  const smoothFpsRef = useRef<number>(60);

  // Sync reduced-motion preference changes live
  const [liveReducedMotion, setLiveReducedMotion] = useState(probe.reducedMotion);
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const onChange = (event: MediaQueryListEvent) => {
      setLiveReducedMotion(event.matches);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const setMode = useCallback((next: RenderModePreference) => {
    setPreference(next);
    persistPreference(next);
    if (next === '3d') {
      setFpsDowngraded(false);
      lowFpsSinceRef.current = null;
    }
  }, []);

  const effectiveMode: EffectiveRenderMode = (() => {
    if (!probe.supportsWebGl || webGlFailed) return 'lite';
    if (preference === 'lite') return 'lite';
    if (preference === '3d') return '3d';
    if (liveReducedMotion) return 'lite';
    if (probe.autoReason !== null) return 'lite';
    if (fpsDowngraded) return 'lite';
    return '3d';
  })();

  const downgradeReason: DowngradeReason = (() => {
    if (!probe.supportsWebGl) return 'no-webgl';
    if (webGlFailed) return 'webgl-error';
    if (preference === 'lite') return 'manual';
    if (preference === '3d') return null;
    if (liveReducedMotion) return 'reduced-motion';
    if (probe.autoReason !== null) return probe.autoReason;
    if (fpsDowngraded) return 'low-fps';
    return null;
  })();

  const toggleMode = useCallback(() => {
    const next: RenderModePreference = effectiveMode === '3d' ? 'lite' : '3d';
    setMode(next);
  }, [effectiveMode, setMode]);

  const reportFrameTime = useCallback(
    (deltaSeconds: number) => {
      // Do not auto-downgrade when user forced 3D or on software WebGL preview pacing
      if (preference === '3d' || probe.isSoftwareGl || fpsDowngraded) return;
      if (deltaSeconds <= 0 || deltaSeconds > 1) return;

      const instantFps = 1 / deltaSeconds;
      smoothFpsRef.current = smoothFpsRef.current * 0.85 + instantFps * 0.15;

      const now = performance.now();
      if (smoothFpsRef.current < LOW_FPS_THRESHOLD) {
        if (lowFpsSinceRef.current === null) {
          lowFpsSinceRef.current = now;
        } else if (now - lowFpsSinceRef.current >= LOW_FPS_DURATION_MS) {
          setFpsDowngraded(true);
        }
      } else {
        lowFpsSinceRef.current = null;
      }
    },
    [preference, probe.isSoftwareGl, fpsDowngraded],
  );

  const reportWebGlError = useCallback(() => {
    setWebGlFailed(true);
  }, []);

  return {
    preference,
    effectiveMode,
    isSoftwareGl: probe.isSoftwareGl,
    supportsWebGl: probe.supportsWebGl,
    downgradeReason,
    toggleMode,
    setMode,
    reportFrameTime,
    reportWebGlError,
  };
}
