import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SceneErrorBoundary } from './SceneErrorBoundary';
import type { EffectiveRenderMode } from '../hooks/useAdaptive3D';

export interface EcoScene3DProps {
  mode: EffectiveRenderMode;
  isSoftwareGl: boolean;
  skipIntro: boolean;
  variant?: 'hero' | 'ambient';
  onFrameTime?: (deltaSeconds: number) => void;
  onWebGlError?: () => void;
}

const _targetPos = new THREE.Vector3();

function createTopographicGlobeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Deep Canopy Obsidian-Emerald base gradient
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#0D261C');
    grad.addColorStop(0.28, '#103124');
    grad.addColorStop(0.5, '#0B2219');
    grad.addColorStop(0.75, '#0E2B1F');
    grad.addColorStop(1, '#071710');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle botanical landmass relief washes
    const patches = [
      { x: 240, y: 190, rx: 145, ry: 85, a: 0.22 },
      { x: 640, y: 230, rx: 185, ry: 95, a: 0.2 },
      { x: 850, y: 165, rx: 115, ry: 72, a: 0.16 },
      { x: 420, y: 340, rx: 130, ry: 68, a: 0.14 },
    ];
    for (const p of patches) {
      const pg = ctx.createRadialGradient(p.x, p.y, 12, p.x, p.y, p.rx);
      pg.addColorStop(0, `rgba(45, 106, 79, ${p.a})`);
      pg.addColorStop(0.6, `rgba(27, 67, 50, ${p.a * 0.55})`);
      pg.addColorStop(1, 'rgba(10, 29, 21, 0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.rx, p.ry, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine luminous topographic contour lines
    for (let row = 0; row < 28; row++) {
      const baseY = 18 + row * 17.5;
      const isBrass = row % 6 === 0;
      ctx.strokeStyle = isBrass
        ? 'rgba(214, 176, 114, 0.34)'
        : 'rgba(116, 168, 138, 0.19)';
      ctx.lineWidth = isBrass ? 1.2 : 0.75;
      ctx.beginPath();
      for (let x = 0; x <= 1024; x += 12) {
        const wave =
          Math.sin(x * 0.0122 + row * 0.55) * 9.5 +
          Math.cos(x * 0.0245 - row * 0.35) * 4.5 +
          Math.sin(x * 0.0061 + row * 0.9) * 6;
        const y = baseY + wave;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Delicate meridian drafting lines
    ctx.strokeStyle = 'rgba(214, 176, 114, 0.09)';
    ctx.lineWidth = 0.75;
    for (let x = 0; x < 1024; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }

    // Tiny luminous node accents along key contour intersections
    for (let i = 0; i < 42; i++) {
      const nx = ((i * 197) % 980) + 22;
      const ny = ((i * 131) % 380) + 66;
      const r = i % 5 === 0 ? 2.2 : 1.3;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(228, 200, 146, 0.78)' : 'rgba(134, 198, 160, 0.52)';
      ctx.beginPath();
      ctx.arc(nx, ny, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

function createGlowSpriteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255, 250, 238, 1)');
    g.addColorStop(0.22, 'rgba(228, 200, 146, 0.78)');
    g.addColorStop(0.55, 'rgba(126, 184, 146, 0.2)');
    g.addColorStop(1, 'rgba(10, 29, 21, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Museum-grade static topographic planetary & botanical artwork for Lite Mode (zero WebGL / zero loops).
 */
export function StaticEcoArtwork({ variant = 'hero' }: { variant?: 'hero' | 'ambient' }) {
  return (
    <div
      data-testid="eco-scene-static"
      data-render-mode="lite"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#0A1D15]"
      aria-hidden="true"
    >
      {/* Subtle emerald-to-obsidian radial atmospheric light */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 76% 38%, rgba(45, 106, 79, 0.34) 0%, rgba(16, 41, 31, 0.45) 38%, rgba(10, 29, 21, 1) 76%)',
        }}
      />
      <div
        className="absolute -bottom-32 -left-24 h-96 w-96 rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(214, 176, 114, 0.08) 0%, rgba(10, 29, 21, 0) 70%)',
        }}
      />
      <div className="pm-grain absolute inset-0 opacity-[0.03]" />

      {/* Fine architectural brass topographic & botanical linework */}
      <svg
        viewBox="0 0 680 680"
        className={`absolute transition-opacity duration-500 ${
          variant === 'hero'
            ? 'right-[-150px] top-[46%] h-[420px] w-[420px] -translate-y-1/2 opacity-55 sm:right-[-110px] sm:h-[540px] sm:w-[540px] sm:opacity-80 lg:right-[-2%] lg:top-[48%] lg:h-[650px] lg:w-[650px] lg:opacity-95'
            : 'right-[-170px] top-[50%] h-[520px] w-[520px] -translate-y-1/2 opacity-30'
        }`}
        fill="none"
      >
        <defs>
          <radialGradient id="pmObsidianGlobe" cx="38%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#1F4F3B" stopOpacity="0.65" />
            <stop offset="52%" stopColor="#0E281E" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#07150F" stopOpacity="0.95" />
          </radialGradient>
        </defs>

        {/* Fine orbital brass meridian rings */}
        <ellipse
          cx="340"
          cy="340"
          rx="302"
          ry="116"
          transform="rotate(-24 340 340)"
          stroke="#D6B072"
          strokeOpacity="0.44"
          strokeWidth="0.9"
        />
        <ellipse
          cx="340"
          cy="340"
          rx="272"
          ry="92"
          transform="rotate(32 340 340)"
          stroke="#D6B072"
          strokeOpacity="0.22"
          strokeWidth="0.75"
          strokeDasharray="4 7"
        />
        <ellipse
          cx="340"
          cy="340"
          rx="244"
          ry="210"
          transform="rotate(-12 340 340)"
          stroke="#6AA082"
          strokeOpacity="0.16"
          strokeWidth="0.75"
        />

        {/* Core obsidian planetary silhouette */}
        <circle cx="340" cy="340" r="184" fill="url(#pmObsidianGlobe)" />
        <circle cx="340" cy="340" r="184" stroke="#D6B072" strokeOpacity="0.32" strokeWidth="1" />
        <circle cx="340" cy="340" r="196" stroke="#D6B072" strokeOpacity="0.12" strokeWidth="0.6" strokeDasharray="2 5" />

        {/* Concentric topographic contour rings */}
        <path
          d="M210 295 C235 235, 315 215, 385 245 C445 270, 470 345, 430 405 C395 458, 305 470, 245 432 C198 402, 190 342, 210 295 Z"
          stroke="#D6B072"
          strokeOpacity="0.22"
          strokeWidth="0.8"
        />
        <path
          d="M238 308 C260 260, 322 246, 376 268 C422 288, 438 342, 408 388 C380 430, 312 438, 266 408 C228 384, 222 342, 238 308 Z"
          stroke="#7EB892"
          strokeOpacity="0.26"
          strokeWidth="0.75"
        />
        <path
          d="M268 322 C284 288, 326 278, 362 292 C394 305, 404 342, 384 372 C366 398, 320 404, 288 384 C262 368, 258 344, 268 322 Z"
          stroke="#D6B072"
          strokeOpacity="0.34"
          strokeWidth="0.8"
        />
        <ellipse cx="340" cy="340" rx="92" ry="184" stroke="#D6B072" strokeOpacity="0.14" strokeWidth="0.6" />
        <ellipse cx="340" cy="340" rx="184" ry="56" stroke="#7EB892" strokeOpacity="0.14" strokeWidth="0.6" />

        {/* Delicate botanical leaf-vein linework */}
        <path
          d="M340 218 C385 268, 392 365, 340 462 C288 365, 295 268, 340 218 Z"
          stroke="#D6B072"
          strokeOpacity="0.32"
          strokeWidth="0.85"
        />
        <line x1="340" y1="224" x2="340" y2="456" stroke="#D6B072" strokeOpacity="0.28" strokeWidth="0.75" />
        <path d="M340 278 L368 258 M340 278 L312 258 M340 318 L374 294 M340 318 L306 294 M340 358 L370 338 M340 358 L310 338 M340 398 L360 384 M340 398 L320 384" stroke="#7EB892" strokeOpacity="0.28" strokeWidth="0.65" />

        {/* Luminous brass orbital beads */}
        <circle cx="592" cy="242" r="3.6" fill="#E4C892" fillOpacity="0.9" />
        <circle cx="118" cy="442" r="2.8" fill="#D6B072" fillOpacity="0.65" />
        <circle cx="498" cy="472" r="2.5" fill="#7EB892" fillOpacity="0.75" />
        <circle cx="176" cy="202" r="2.2" fill="#E4C892" fillOpacity="0.58" />
      </svg>
    </div>
  );
}

function EcoSceneCanvas({
  isSoftwareGl,
  skipIntro,
  variant = 'hero',
  onFrameTime,
  onWebGlError,
}: Omit<EcoScene3DProps, 'mode'>) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [introActive, setIntroActive] = useState(!skipIntro && variant === 'hero');
  const [ready, setReady] = useState(false);

  const onFrameTimeRef = useRef(onFrameTime);
  const onWebGlErrorRef = useRef(onWebGlError);
  const variantRef = useRef(variant);
  const skipIntroRef = useRef(skipIntro);

  useEffect(() => {
    onFrameTimeRef.current = onFrameTime;
    onWebGlErrorRef.current = onWebGlError;
    variantRef.current = variant;
  }, [onFrameTime, onWebGlError, variant]);

  useEffect(() => {
    if (skipIntro) {
      skipIntroRef.current = true;
      setIntroActive(false);
    }
  }, [skipIntro]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let pmremGenerator: THREE.PMREMGenerator | null = null;
    let frameId = 0;
    let disposed = false;

    const cleanupFns: Array<() => void> = [];

    try {
      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height);
      renderer.setClearColor(0x0a1d15, 1);

      const canvas = renderer.domElement;
      canvas.style.display = 'block';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      container.innerHTML = '';
      container.appendChild(canvas);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        onWebGlErrorRef.current?.();
      };
      canvas.addEventListener('webglcontextlost', handleContextLost);
      cleanupFns.push(() => canvas.removeEventListener('webglcontextlost', handleContextLost));

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#0A1D15');
      scene.fog = new THREE.FogExp2('#0A1D15', 0.032);

      // Subtle metallic studio environment reflections for brushed brass orbital rings
      pmremGenerator = new THREE.PMREMGenerator(renderer);
      const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.05).texture;
      scene.environment = envTexture;
      pmremGenerator.dispose();
      pmremGenerator = null;

      const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 60);
      camera.position.set(0, 0.25, 8.6);

      // Gallery rim-lighting rig for dark Canopy Obsidian stage
      const hemiLight = new THREE.HemisphereLight('#C8E4D3', '#07150F', 0.65);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight('#FFEED1', 2.1);
      keyLight.position.set(5, 5, 6);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight('#5BA37A', 1.25);
      rimLight.position.set(-6, 3, -5);
      scene.add(rimLight);

      const warmAccentLight = new THREE.PointLight('#D6B072', 2.4, 14);
      warmAccentLight.position.set(3.8, -1.6, 3.2);
      scene.add(warmAccentLight);

      // Composite sculptural centerpiece
      const sculptureRoot = new THREE.Group();
      scene.add(sculptureRoot);

      // 1. Primary form: Obsidian-emerald topographic planetary sphere
      const globeTexture = createTopographicGlobeTexture();
      globeTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const coreGeo = new THREE.SphereGeometry(1.58, 64, 48);
      const coreMat = new THREE.MeshStandardMaterial({
        map: globeTexture,
        color: 0xffffff,
        roughness: 0.42,
        metalness: 0.35,
      });
      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      sculptureRoot.add(coreMesh);

      // 2. Precision brass latitude/longitude graticule shell
      const graticuleGeo = new THREE.SphereGeometry(1.63, 24, 16);
      const graticuleMat = new THREE.MeshBasicMaterial({
        color: '#D6B072',
        wireframe: true,
        transparent: true,
        opacity: 0.085,
      });
      const graticuleMesh = new THREE.Mesh(graticuleGeo, graticuleMat);
      sculptureRoot.add(graticuleMesh);

      // 3. Soft feathered emerald atmospheric halo sprite (no hard sphere rim)
      const atmoCanvas = document.createElement('canvas');
      atmoCanvas.width = 256;
      atmoCanvas.height = 256;
      const actx = atmoCanvas.getContext('2d');
      if (actx) {
        const ag = actx.createRadialGradient(128, 128, 46, 128, 128, 128);
        ag.addColorStop(0, 'rgba(64, 145, 108, 0.30)');
        ag.addColorStop(0.48, 'rgba(45, 106, 79, 0.16)');
        ag.addColorStop(0.78, 'rgba(20, 62, 44, 0.05)');
        ag.addColorStop(1, 'rgba(10, 29, 21, 0)');
        actx.fillStyle = ag;
        actx.fillRect(0, 0, 256, 256);
      }
      const atmoTexture = new THREE.CanvasTexture(atmoCanvas);
      atmoTexture.colorSpace = THREE.SRGBColorSpace;
      const atmoMat = new THREE.SpriteMaterial({
        map: atmoTexture,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const atmoSprite = new THREE.Sprite(atmoMat);
      atmoSprite.scale.set(5.6, 5.6, 1);
      sculptureRoot.add(atmoSprite);

      // 4. Delicate brushed-brass & botanical orbital meridian rings
      const orbitGroup = new THREE.Group();
      sculptureRoot.add(orbitGroup);

      const outerBrassGeo = new THREE.TorusGeometry(2.42, 0.011, 14, 128);
      const outerBrassMat = new THREE.MeshStandardMaterial({
        color: '#D6B072',
        roughness: 0.22,
        metalness: 0.94,
      });
      const outerBrassRing = new THREE.Mesh(outerBrassGeo, outerBrassMat);
      outerBrassRing.rotation.set(1.16, 0.36, 0.18);
      orbitGroup.add(outerBrassRing);

      const midBrassGeo = new THREE.TorusGeometry(2.12, 0.007, 12, 128);
      const midBrassMat = new THREE.MeshStandardMaterial({
        color: '#B88B4A',
        roughness: 0.3,
        metalness: 0.88,
      });
      const midBrassRing = new THREE.Mesh(midBrassGeo, midBrassMat);
      midBrassRing.rotation.set(1.44, -0.52, 0.62);
      orbitGroup.add(midBrassRing);

      const sageArcGeo = new THREE.TorusGeometry(2.74, 0.0055, 10, 128);
      const sageArcMat = new THREE.MeshStandardMaterial({
        color: '#6AA082',
        roughness: 0.35,
        metalness: 0.68,
        transparent: true,
        opacity: 0.72,
      });
      const sageArcRing = new THREE.Mesh(sageArcGeo, sageArcMat);
      sageArcRing.rotation.set(0.86, 0.74, -0.35);
      orbitGroup.add(sageArcRing);

      // Small luminous brass meridian beads
      const beadGeo = new THREE.SphereGeometry(0.042, 16, 16);
      const beadGoldMat = new THREE.MeshStandardMaterial({
        color: '#F2DCAB',
        emissive: '#D6B072',
        emissiveIntensity: 0.85,
        roughness: 0.18,
        metalness: 0.9,
      });
      const beadSageMat = new THREE.MeshStandardMaterial({
        color: '#A7D7B8',
        emissive: '#5BA37A',
        emissiveIntensity: 0.65,
        roughness: 0.28,
        metalness: 0.4,
      });

      const bead1 = new THREE.Mesh(beadGeo, beadGoldMat);
      bead1.position.set(2.42, 0, 0);
      outerBrassRing.add(bead1);

      const bead2 = new THREE.Mesh(beadGeo, beadGoldMat);
      bead2.position.set(-2.12, 0, 0);
      bead2.scale.setScalar(0.75);
      midBrassRing.add(bead2);

      const bead3 = new THREE.Mesh(beadGeo, beadSageMat);
      bead3.position.set(0, 2.74, 0);
      bead3.scale.setScalar(0.72);
      sageArcRing.add(bead3);

      // 5. Soft glowing gold & sage pollen / firefly motes (Points sprite system)
      const moteCount = isSoftwareGl ? 70 : 120;
      const motePositions = new Float32Array(moteCount * 3);
      const moteColors = new Float32Array(moteCount * 3);
      const moteMeta: Array<{
        angle: number;
        radius: number;
        baseY: number;
        speed: number;
        phase: number;
      }> = [];
      const tmpColor = new THREE.Color();

      for (let i = 0; i < moteCount; i++) {
        const angle = (i / moteCount) * Math.PI * 2 + (i % 7) * 0.37;
        const radius = 2.0 + ((i * 53) % 100) / 38;
        const baseY = (((i * 29) % 100) / 100 - 0.5) * 4.4;
        const speed = 0.045 + ((i * 17) % 12) * 0.008;
        moteMeta.push({ angle, radius, baseY, speed, phase: i * 1.13 });

        motePositions[i * 3] = Math.cos(angle) * radius;
        motePositions[i * 3 + 1] = baseY;
        motePositions[i * 3 + 2] = Math.sin(angle) * radius;

        tmpColor.set(i % 3 === 0 ? '#E4C892' : i % 3 === 1 ? '#8BC49E' : '#F6E8C8');
        moteColors[i * 3] = tmpColor.r;
        moteColors[i * 3 + 1] = tmpColor.g;
        moteColors[i * 3 + 2] = tmpColor.b;
      }

      const moteGeo = new THREE.BufferGeometry();
      const posAttr = new THREE.BufferAttribute(motePositions, 3);
      moteGeo.setAttribute('position', posAttr);
      moteGeo.setAttribute('color', new THREE.BufferAttribute(moteColors, 3));

      const glowTex = createGlowSpriteTexture();
      const moteMat = new THREE.PointsMaterial({
        size: isSoftwareGl ? 0.14 : 0.16,
        map: glowTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      });
      const motes = new THREE.Points(moteGeo, moteMat);
      sculptureRoot.add(motes);

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      // Pointer parallax state (subtle damped tilt on desktop)
      let pointerX = 0;
      let pointerY = 0;
      const onPointerMove = (e: PointerEvent) => {
        pointerX = (e.clientX / window.innerWidth) * 2 - 1;
        pointerY = (e.clientY / window.innerHeight) * 2 - 1;
      };
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      cleanupFns.push(() => window.removeEventListener('pointermove', onPointerMove));

      const onResize = () => {
        if (!container || !renderer) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', onResize);
      cleanupFns.push(() => window.removeEventListener('resize', onResize));

      const startTime = performance.now();
      let lastTime = startTime;
      const INTRO_MS = 1200;
      let introDismissed = skipIntroRef.current || variantRef.current !== 'hero';

      function updateAndRender() {
        if (disposed || !renderer) return;
        const now = performance.now();
        const delta = Math.min(0.1, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        const elapsed = (now - startTime) / 1000;

        onFrameTimeRef.current?.(delta);

        let introT = 1;
        if (!introDismissed && !skipIntroRef.current) {
          introT = Math.min(1, (now - startTime) / INTRO_MS);
          if (introT >= 1) {
            introDismissed = true;
            setIntroActive(false);
          }
        }
        const eased = 1 - Math.pow(1 - introT, 3);

        const isWide = (container?.clientWidth || window.innerWidth) >= 1024;
        const isHero = variantRef.current === 'hero';
        const restX = isWide ? (isHero ? 2.55 : 3.2) : 0.35;
        const restY = isWide ? (isHero ? 0.15 : 0.05) : 0.9;
        const restZ = isWide ? (isHero ? -0.3 : -1.5) : -1.8;

        _targetPos.set(
          THREE.MathUtils.lerp(0.5, restX, eased),
          THREE.MathUtils.lerp(0.25, restY, eased),
          THREE.MathUtils.lerp(1.4, restZ, eased),
        );
        sculptureRoot.position.x = THREE.MathUtils.damp(sculptureRoot.position.x, _targetPos.x, 4.2, delta);
        sculptureRoot.position.y = THREE.MathUtils.damp(sculptureRoot.position.y, _targetPos.y, 4.2, delta);
        sculptureRoot.position.z = THREE.MathUtils.damp(sculptureRoot.position.z, _targetPos.z, 4.2, delta);

        const targetScale = isHero ? (isWide ? 1.02 : 0.72) : 0.78;
        const s = THREE.MathUtils.damp(
          sculptureRoot.scale.x,
          THREE.MathUtils.lerp(0.84, targetScale, eased),
          4.2,
          delta,
        );
        sculptureRoot.scale.setScalar(s);

        // Graceful celestial rotation + damped pointer tilt
        coreMesh.rotation.y = elapsed * 0.085;
        graticuleMesh.rotation.y = -elapsed * 0.04;
        outerBrassRing.rotation.z = 0.18 + elapsed * 0.18;
        midBrassRing.rotation.z = 0.62 - elapsed * 0.13;
        sageArcRing.rotation.z = -0.35 + elapsed * 0.09;

        sculptureRoot.rotation.x = THREE.MathUtils.damp(sculptureRoot.rotation.x, pointerY * 0.12, 2.8, delta);
        sculptureRoot.rotation.y = THREE.MathUtils.damp(sculptureRoot.rotation.y, pointerX * 0.16, 2.8, delta);

        // Gentle vertical drift for pollen/firefly motes
        for (let i = 0; i < moteCount; i++) {
          const m = moteMeta[i];
          const a = m.angle + elapsed * m.speed;
          motePositions[i * 3] = Math.cos(a) * m.radius;
          motePositions[i * 3 + 1] = m.baseY + Math.sin(elapsed * 0.55 + m.phase) * 0.16;
          motePositions[i * 3 + 2] = Math.sin(a) * m.radius;
        }
        posAttr.needsUpdate = true;

        renderer.render(scene, camera);

        if (isSoftwareGl) {
          afterDraw(updateAndRender);
        } else {
          frameId = window.requestAnimationFrame(updateAndRender);
        }
      }

      function afterDraw(cb: () => void) {
        if (disposed || !renderer) return;
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      }

      if (introDismissed) {
        const isWide = width >= 1024;
        const isHero = variantRef.current === 'hero';
        sculptureRoot.position.set(
          isWide ? (isHero ? 2.55 : 3.2) : 0.35,
          isWide ? (isHero ? 0.15 : 0.05) : 0.9,
          isWide ? (isHero ? -0.3 : -1.5) : -1.8,
        );
        sculptureRoot.scale.setScalar(isHero ? (isWide ? 1.02 : 0.72) : 0.78);
      }

      setReady(true);
      updateAndRender();

      cleanupFns.push(() => {
        coreGeo.dispose();
        coreMat.dispose();
        globeTexture.dispose();
        graticuleGeo.dispose();
        graticuleMat.dispose();
        atmoTexture.dispose();
        atmoMat.dispose();
        outerBrassGeo.dispose();
        outerBrassMat.dispose();
        midBrassGeo.dispose();
        midBrassMat.dispose();
        sageArcGeo.dispose();
        sageArcMat.dispose();
        beadGeo.dispose();
        beadGoldMat.dispose();
        beadSageMat.dispose();
        moteGeo.dispose();
        moteMat.dispose();
        glowTex.dispose();
        envTexture.dispose();
        scene.clear();
      });
    } catch {
      onWebGlErrorRef.current?.();
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      cleanupFns.forEach((fn) => fn());
      if (pmremGenerator) pmremGenerator.dispose();
      if (renderer) {
        renderer.dispose();
        renderer.domElement.remove();
      }
    };
  }, [isSoftwareGl]);

  return (
    <div
      data-testid="eco-scene-3d"
      data-render-mode="3d"
      data-scene-ready={ready ? 'true' : 'false'}
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#0A1D15]"
    >
      <div ref={mountRef} className="h-full w-full" />
      {/* Editorial left-edge & mobile Canopy Obsidian vignette so hero typography reads crisply */}
      <div
        className={`absolute inset-0 transition-opacity duration-300 ${
          variant === 'ambient'
            ? 'bg-[#0A1D15]/74'
            : 'bg-[#0A1D15]/58 lg:bg-transparent lg:bg-gradient-to-r lg:from-[#0A1D15]/92 lg:via-[#0A1D15]/48 lg:to-transparent'
        }`}
      />
      <div className="pm-grain absolute inset-0 opacity-[0.025]" />
      {introActive && (
        <button
          type="button"
          onClick={() => {
            skipIntroRef.current = true;
            setIntroActive(false);
          }}
          className="pointer-events-auto fixed right-4 top-20 z-30 rounded-full border border-[#D6B072]/35 bg-[#0A1D15]/90 px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#E4C892] backdrop-blur-md transition hover:border-[#D6B072] hover:bg-[#10291F] focus-visible:outline-2"
        >
          Skip intro
        </button>
      )}
    </div>
  );
}

export function EcoScene3D({
  mode,
  isSoftwareGl,
  skipIntro,
  variant = 'hero',
  onFrameTime,
  onWebGlError,
}: EcoScene3DProps) {
  const staticFallback = <StaticEcoArtwork variant={variant} />;

  if (mode === 'lite') {
    return staticFallback;
  }

  return (
    <SceneErrorBoundary fallback={staticFallback} onError={onWebGlError}>
      <EcoSceneCanvas
        isSoftwareGl={isSoftwareGl}
        skipIntro={skipIntro}
        variant={variant}
        onFrameTime={onFrameTime}
        onWebGlError={onWebGlError}
      />
    </SceneErrorBoundary>
  );
}
