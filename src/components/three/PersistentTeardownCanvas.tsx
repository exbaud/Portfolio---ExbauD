import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import type {
  QualityTier,
  TeardownPartId,
  TeardownPartSpec,
  TransitionMode,
  Vec3Tuple,
} from '../../types';
import {
  TEARDOWN_PARTS,
  buildCopperTracePoints,
  computeParallaxOffset,
  easeInOutCubic,
  getTeardownPartById,
  interpolateLayerPosition,
} from '../../utils/teardownParts';
import {
  evaluateQualityStep,
  getClampedPixelRatio,
  getQualityBudget,
} from '../../utils/adaptiveQuality';
import {
  createAvatarFallbackTexture,
  createBannerFallbackTexture,
  createCopperSweepMaterial,
  createExtrudedRoundedPlate,
  createMemoryModuleTexture,
  createMotherboardTexture,
  createSkillChipTexture,
  createTrophyStickerTexture,
} from './pcbTextures';
import { StudioEnvironment } from './StudioEnvironment';
import { SoftwareGlPacer } from './SoftwareGlPacer';
import { SoftContactShadow } from './SoftContactShadow';
import { InstancedSignalsAndSparks } from './InstancedSignalsAndSparks';

export type PersistentTeardownCanvasProps = {
  bannerUrl?: string;
  avatarUrl?: string;
  projectCount: number;
  featuredProjectIndices: readonly number[];
  skillGroupCount: number;
  hackathonCount: number;
  activePartId: TeardownPartId;
  fromPartId: TeardownPartId;
  transitionMode: TransitionMode;
  transitionNonce: number;
  skipNonce: number;
  isTransitioning: boolean;
  onTransitionComplete: () => void;
  onSkipTransition: () => void;
  exploded: boolean;
  skipBootNonce: number;
  resetViewNonce: number;
  hoveredPartId: TeardownPartId | null;
  onHoverPart: (id: TeardownPartId | null) => void;
  onSelectPart: (part: TeardownPartSpec) => void;
  onBootComplete?: () => void;
  activeSkillIndex: number | null;
  onSelectSkillIndex: (idx: number) => void;
  activeServiceIndex: number | null;
  activeProjectIndex: number | null;
  onSelectProjectIndex: (idx: number) => void;
  activeHackathonIndex: number | null;
  onSelectHackathonIndex: (idx: number) => void;
  tapPulse: { nonce: number; partId: TeardownPartId };
  onTriggerTap: (partId: TeardownPartId) => void;
  tiltEnabled: boolean;
  qualityTier: QualityTier;
  onQualityTierChange: (tier: QualityTier) => void;
  isSoftwareGl: boolean;
  isPaused: boolean;
};

const DEFAULT_CAM_POS = new THREE.Vector3(3.85, 1.35, 6.25);
const DEFAULT_CAM_TARGET = new THREE.Vector3(0.05, 0.02, 0.05);

const _camPosScratch = new THREE.Vector3();
const _camTargetScratch = new THREE.Vector3();
const _layerPos = new THREE.Vector3();
const _curveStart = new THREE.Vector3();
const _curveMid = new THREE.Vector3();
const _curveEnd = new THREE.Vector3();

const SKILL_CHIP_COORDS: readonly [number, number][] = [
  [-0.44, 0.86],
  [0.44, 0.86],
  [-0.46, -0.34],
  [0.46, -0.34],
  [0, -0.86],
];

const HACKATHON_PIN_COORDS: readonly [number, number][] = [
  [-0.42, 0.34],
  [0.42, 0.34],
  [0, -0.58],
];

function computeOverviewCamera(
  aspect: number,
  outPos: THREE.Vector3,
  outTarget: THREE.Vector3
) {
  const responsiveScale = aspect < 0.95 ? 1.46 : aspect < 1.3 ? 1.2 : 1.0;
  outPos.set(
    DEFAULT_CAM_POS.x * responsiveScale,
    DEFAULT_CAM_POS.y * (aspect < 0.95 ? 1.12 : 1.0),
    DEFAULT_CAM_POS.z * responsiveScale
  );
  outTarget.copy(DEFAULT_CAM_TARGET);
}

function computePartCamera(
  part: TeardownPartSpec,
  explodeFactor: number,
  aspect: number,
  outPos: THREE.Vector3,
  outTarget: THREE.Vector3
) {
  const [lx, ly, lz] = interpolateLayerPosition(part, explodeFactor);
  const mobilePull = aspect < 0.95 ? 1.52 : aspect < 1.85 ? 1.3 : 1.0;
  outTarget.set(
    lx + part.inspectTargetOffset[0],
    ly + part.inspectTargetOffset[1],
    lz + part.inspectTargetOffset[2]
  );
  outPos.set(
    lx + part.cameraOffset[0] * mobilePull,
    ly + part.cameraOffset[1] * mobilePull,
    lz + part.cameraOffset[2] * mobilePull
  );
}

function getShowcaseOrientation(
  partId: TeardownPartId,
  activePartId: TeardownPartId
): { rotX: number; rotZ: number } {
  if (activePartId === 'screen' || partId !== activePartId) {
    return { rotX: 0, rotZ: 0 };
  }
  switch (partId) {
    case 'processor':
      return { rotX: -0.16, rotZ: -Math.PI / 2 };
    case 'toolbox-tray':
      return { rotX: -0.16, rotZ: Math.PI / 2 };
    case 'memory-modules':
      return { rotX: -0.22, rotZ: Math.PI / 2 };
    case 'antenna':
      return { rotX: -0.14, rotZ: Math.PI / 2 };
    case 'front-camera':
      return { rotX: 0.06, rotZ: 0 };
    case 'trophy-sticker':
      return { rotX: 0.04, rotZ: 0 };
    default:
      return { rotX: 0, rotZ: 0 };
  }
}

function getActiveShadowDrop(partId: TeardownPartId): number {
  switch (partId) {
    case 'front-camera':
      return 0.42;
    case 'memory-modules':
      return 0.72;
    case 'antenna':
      return 0.78;
    case 'processor':
    case 'toolbox-tray':
      return 0.88;
    case 'trophy-sticker':
      return 1.25;
    default:
      return 1.85;
  }
}

function PersistentScene({
  bannerUrl,
  avatarUrl,
  projectCount,
  featuredProjectIndices,
  skillGroupCount,
  hackathonCount,
  activePartId,
  fromPartId,
  transitionMode,
  transitionNonce,
  skipNonce,
  isTransitioning,
  onTransitionComplete,
  onSkipTransition,
  exploded,
  skipBootNonce,
  resetViewNonce,
  hoveredPartId,
  onHoverPart,
  onSelectPart,
  onBootComplete,
  activeSkillIndex,
  onSelectSkillIndex,
  activeServiceIndex,
  activeProjectIndex,
  onSelectProjectIndex,
  activeHackathonIndex,
  onSelectHackathonIndex,
  tapPulse,
  onTriggerTap,
  tiltEnabled,
  qualityTier,
  onQualityTierChange,
  isSoftwareGl,
  isPaused,
}: PersistentTeardownCanvasProps) {
  const { camera, gl, size, invalidate } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const rootGroupRef = useRef<THREE.Group | null>(null);
  const parallaxGroupRef = useRef<THREE.Group | null>(null);
  const shadowGroupRef = useRef<THREE.Group | null>(null);
  const layerRefs = useRef<Record<string, THREE.Group | null>>({});
  const chipRefs = useRef<Array<THREE.Group | null>>([]);
  const toolBitRefs = useRef<Array<THREE.Mesh | null>>([]);
  const memorySlotRefs = useRef<Array<THREE.Group | null>>([]);
  const rfWaveRefs = useRef<Array<THREE.Mesh | null>>([]);

  const aspect = size.width / Math.max(1, size.height);
  const aspectRef = useRef(aspect);
  aspectRef.current = aspect;
  const activePartIdRef = useRef(activePartId);
  activePartIdRef.current = activePartId;
  const fromPartIdRef = useRef(fromPartId);
  fromPartIdRef.current = fromPartId;
  const transitionModeRef = useRef(transitionMode);
  transitionModeRef.current = transitionMode;
  const explodedRef = useRef(exploded);
  explodedRef.current = exploded;

  // Settled aspect for target header height (h-[240px] mobile / h-[300px] sm+ vs Home)
  const getTargetHeaderAspect = useCallback(
    (targetId: TeardownPartId) => {
      if (targetId === 'screen') {
        const homeH = size.width >= 640 ? 520 : 420;
        return size.width / Math.max(1, homeH);
      }
      const subH = size.width >= 640 ? 300 : 240;
      return size.width / Math.max(1, subH);
    },
    [size.width]
  );

  const qualityBudget = getQualityBudget(qualityTier, isSoftwareGl);

  // Sync pixel ratio to quality tier cleanly
  useEffect(() => {
    const nextDpr = getClampedPixelRatio(window.devicePixelRatio || 1, qualityTier, isSoftwareGl);
    gl.setPixelRatio(nextDpr);
    invalidate();
  }, [gl, qualityTier, isSoftwareGl, invalidate]);

  // Explode & boot state
  const explodeValueRef = useRef(activePartId === 'screen' ? (exploded ? 0.04 : 0) : 1);
  const bootDoneRef = useRef(activePartId !== 'screen');

  // Pointer & optional device-tilt depth parallax state
  const targetParallaxRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const currentParallaxRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pointerDownScreenRef = useRef<{ x: number; y: number } | null>(null);

  // Recoil impulses & per-layer disperse factor for unobstructed subpage headers
  const recoilMapRef = useRef<Record<string, number>>({});
  const disperseMapRef = useRef<Record<string, number>>(
    Object.fromEntries(
      TEARDOWN_PARTS.map((part) => [
        part.id,
        activePartId === 'screen' ? 0 : part.id === activePartId ? 0 : 1,
      ])
    )
  );

  // Camera transition flight state (0.65 - 0.8s smooth curves)
  const flightRef = useRef<{
    active: boolean;
    startWallMs: number;
    duration: number;
    startPos: THREE.Vector3;
    startTarget: THREE.Vector3;
    midPos: THREE.Vector3;
    goalPos: THREE.Vector3;
    goalTarget: THREE.Vector3;
  }>({
    active: false,
    startWallMs: 0,
    duration: 0.75,
    startPos: new THREE.Vector3(),
    startTarget: new THREE.Vector3(),
    midPos: new THREE.Vector3(),
    goalPos: new THREE.Vector3(),
    goalTarget: new THREE.Vector3(),
  });

  // Reset / quick-focus camera state
  const quickCamRef = useRef<{ active: boolean; pos: THREE.Vector3; target: THREE.Vector3 }>({
    active: false,
    pos: new THREE.Vector3(),
    target: new THREE.Vector3(),
  });

  // FPS rolling monitor (hardware GPU only)
  const fpsMonitorRef = useRef<{ frames: number; time: number; lowStreak: number }>({
    frames: 0,
    time: 0,
    lowStreak: 0,
  });

  // Initial camera placement on first mount matching entry route
  const mountedRef = useRef(false);
  useEffect(() => {
    if (mountedRef.current) return;
    mountedRef.current = true;
    const part = getTeardownPartById(activePartId);
    if (activePartId === 'screen') {
      computeOverviewCamera(aspect, _camPosScratch, _camTargetScratch);
    } else {
      explodeValueRef.current = 1;
      computePartCamera(part, 1, aspect, _camPosScratch, _camTargetScratch);
      for (const item of TEARDOWN_PARTS) {
        const grp = layerRefs.current[item.id];
        if (!grp) continue;
        const isTarget = item.id === activePartId;
        disperseMapRef.current[item.id] = isTarget ? 0 : 1;
        grp.visible = isTarget;
        grp.scale.setScalar(isTarget ? 1 : 0.001);
        const { rotX, rotZ } = getShowcaseOrientation(item.id, activePartId);
        grp.rotation.set(rotX, 0, rotZ);
      }
      if (shadowGroupRef.current) {
        const [lx, ly, lz] = interpolateLayerPosition(part, 1);
        shadowGroupRef.current.position.set(lx, ly - getActiveShadowDrop(activePartId), lz);
      }
    }
    camera.position.copy(_camPosScratch);
    camera.updateProjectionMatrix();
    if (controlsRef.current) {
      controlsRef.current.target.copy(_camTargetScratch);
      controlsRef.current.update();
    }
    invalidate();
  }, [activePartId, aspect, camera, invalidate]);

  // Adjust camera cleanly if container finishes resizing while settled (not mid-flight)
  useEffect(() => {
    if (!mountedRef.current || flightRef.current.active) return;
    const part = getTeardownPartById(activePartId);
    if (activePartId === 'screen') {
      computeOverviewCamera(aspect, _camPosScratch, _camTargetScratch);
    } else {
      computePartCamera(part, 1, aspect, _camPosScratch, _camTargetScratch);
    }
    camera.position.copy(_camPosScratch);
    camera.updateProjectionMatrix();
    if (controlsRef.current) {
      controlsRef.current.target.copy(_camTargetScratch);
      controlsRef.current.update();
    }
    invalidate();
  }, [aspect, activePartId, camera, invalidate]);

  // Trigger 0.75s route transition flight strictly once per transitionNonce
  useEffect(() => {
    if (transitionNonce === 0) return;

    const toId = activePartIdRef.current;
    const fromId = fromPartIdRef.current;
    const mode = transitionModeRef.current;
    const targetAspect = getTargetHeaderAspect(toId);
    const toPart = getTeardownPartById(toId);
    const fly = flightRef.current;
    fly.startPos.copy(camera.position);
    if (controlsRef.current) {
      fly.startTarget.copy(controlsRef.current.target);
    } else {
      fly.startTarget.copy(DEFAULT_CAM_TARGET);
    }

    if (mode === 'reassemble') {
      computeOverviewCamera(targetAspect, fly.goalPos, fly.goalTarget);
      fly.midPos
        .addVectors(fly.startPos, fly.goalPos)
        .multiplyScalar(0.5)
        .add(new THREE.Vector3(0.45, 0.35, 0.4));
      fly.duration = 0.78;
    } else if (mode === 'dive') {
      computePartCamera(toPart, 1, targetAspect, fly.goalPos, fly.goalTarget);
      fly.midPos
        .addVectors(fly.startPos, fly.goalPos)
        .multiplyScalar(0.5)
        .add(new THREE.Vector3(0.28, 0.22, 0.32));
      fly.duration = 0.75;
    } else {
      computePartCamera(toPart, 1, targetAspect, fly.goalPos, fly.goalTarget);
      const tracePts = buildCopperTracePoints(fromId, toId);
      fly.midPos.set(
        tracePts[1][0] + (toPart.cameraOffset[0] * 0.45),
        tracePts[1][1] + 0.35,
        tracePts[1][2] + 1.35
      );
      fly.duration = 0.72;
    }

    fly.startWallMs = performance.now();
    fly.active = true;
    quickCamRef.current.active = false;
    invalidate();
  }, [transitionNonce, camera, invalidate, getTargetHeaderAspect]);

  // Second-tap transition skip strictly once per skipNonce
  useEffect(() => {
    if (skipNonce === 0) return;
    const fly = flightRef.current;
    const toId = activePartIdRef.current;
    const targetAspect = getTargetHeaderAspect(toId);
    const part = getTeardownPartById(toId);
    if (toId === 'screen') {
      explodeValueRef.current = explodedRef.current ? 1 : 0;
      computeOverviewCamera(targetAspect, _camPosScratch, _camTargetScratch);
    } else {
      explodeValueRef.current = 1;
      computePartCamera(part, 1, targetAspect, _camPosScratch, _camTargetScratch);
    }
    for (const item of TEARDOWN_PARTS) {
      const grp = layerRefs.current[item.id];
      const isDispersed = toId !== 'screen' && item.id !== toId;
      disperseMapRef.current[item.id] = isDispersed ? 1 : 0;
      if (grp) {
        grp.visible = !isDispersed;
        grp.scale.setScalar(isDispersed ? 0.001 : 1);
        const { rotX, rotZ } = getShowcaseOrientation(item.id, toId);
        grp.rotation.set(rotX, 0, rotZ);
      }
    }
    fly.active = false;
    camera.position.copy(_camPosScratch);
    if (controlsRef.current) {
      controlsRef.current.target.copy(_camTargetScratch);
      controlsRef.current.update();
    }
    invalidate();
  }, [skipNonce, camera, invalidate, getTargetHeaderAspect]);

  // Home skip boot sequence
  useEffect(() => {
    if (skipBootNonce === 0) return;
    explodeValueRef.current = exploded ? 1 : 0;
    bootDoneRef.current = true;
    onBootComplete?.();
    invalidate();
  }, [skipBootNonce, exploded, onBootComplete, invalidate]);

  // Manual reset view
  useEffect(() => {
    if (resetViewNonce === 0) return;
    const part = getTeardownPartById(activePartId);
    if (activePartId === 'screen') {
      computeOverviewCamera(aspect, quickCamRef.current.pos, quickCamRef.current.target);
    } else {
      computePartCamera(part, 1, aspect, quickCamRef.current.pos, quickCamRef.current.target);
    }
    quickCamRef.current.active = true;
    invalidate();
  }, [resetViewNonce, activePartId, aspect, invalidate]);

  // Tap recoil impulse
  useEffect(() => {
    if (tapPulse.nonce === 0) return;
    recoilMapRef.current[tapPulse.partId] = 1;
    invalidate();
  }, [tapPulse, invalidate]);

  // Pointer parallax & optional device tilt
  useEffect(() => {
    const dom = gl.domElement;
    const onPointerMove = (e: PointerEvent) => {
      const rect = dom.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      targetParallaxRef.current = computeParallaxOffset(nx, ny, 0.14);
      if (isSoftwareGl) invalidate();
    };
    dom.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => dom.removeEventListener('pointermove', onPointerMove);
  }, [gl, isSoftwareGl, invalidate]);

  useEffect(() => {
    if (!tiltEnabled) return;
    const onOrient = (event: DeviceOrientationEvent) => {
      const gamma = typeof event.gamma === 'number' ? event.gamma / 35 : 0;
      const beta = typeof event.beta === 'number' ? (event.beta - 35) / 35 : 0;
      targetParallaxRef.current = computeParallaxOffset(gamma, beta, 0.16);
    };
    window.addEventListener('deviceorientation', onOrient, { passive: true });
    return () => window.removeEventListener('deviceorientation', onOrient);
  }, [tiltEnabled]);

  // Copper light sweep uniforms
  const sweepUniforms = useMemo(
    () => ({
      uSweepTime: { value: 0 },
      uSweepStrength: { value: qualityBudget.copperSweepEnabled ? 0.45 : 0 },
    }),
    []
  );

  useEffect(() => {
    sweepUniforms.uSweepStrength.value = qualityBudget.copperSweepEnabled ? 0.45 : 0;
  }, [qualityBudget.copperSweepEnabled, sweepUniforms]);

  // Procedural geometries & sweep materials created once
  const geometries = useMemo(() => {
    return {
      screenPlate: createExtrudedRoundedPlate(1.56, 3.16, 0.05, 0.16, 0.015),
      pcbPlate: createExtrudedRoundedPlate(1.44, 2.98, 0.045, 0.12, 0.01),
      trayPlate: createExtrudedRoundedPlate(1.48, 3.04, 0.055, 0.14, 0.012),
      backCoverPlate: createExtrudedRoundedPlate(1.56, 3.16, 0.06, 0.16, 0.018),
      cameraHousing: createExtrudedRoundedPlate(0.95, 0.34, 0.048, 0.05, 0.008),
      memoryCarrier: createExtrudedRoundedPlate(1.18, 1.1, 0.032, 0.06, 0.008),
      antennaCurve: new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.34, 1.22, 0),
          new THREE.Vector3(-0.34, 1.34, 0),
          new THREE.Vector3(0.08, 1.36, 0),
          new THREE.Vector3(0.42, 1.32, 0),
          new THREE.Vector3(0.46, 0.72, 0),
          new THREE.Vector3(0.46, -0.72, 0),
          new THREE.Vector3(0.42, -1.28, 0),
          new THREE.Vector3(0.05, -1.32, 0),
        ]),
        36,
        0.022,
        8,
        false
      ),
    };
  }, []);

  const copperSweepMat = useMemo(
    () =>
      createCopperSweepMaterial(sweepUniforms, {
        color: '#C87A3E',
        roughness: 0.28,
        metalness: 0.88,
      }),
    [sweepUniforms]
  );

  const copperTraceHighwayMat = useMemo(
    () =>
      createCopperSweepMaterial(sweepUniforms, {
        color: '#9C5A2B',
        roughness: 0.34,
        metalness: 0.84,
      }),
    [sweepUniforms]
  );

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      copperSweepMat.dispose();
      copperTraceHighwayMat.dispose();
    };
  }, [geometries, copperSweepMat, copperTraceHighwayMat]);

  // Textures (all local or procedural)
  const textures = useMemo(() => {
    const pcb = createMotherboardTexture();
    const trophy = createTrophyStickerTexture();
    const memory = createMemoryModuleTexture();
    const chipTop = createSkillChipTexture(false);
    const chipBottom = createSkillChipTexture(true);
    const bannerFallback = createBannerFallbackTexture();
    const avatarFallback = createAvatarFallbackTexture();
    const maxAniso = Math.min(4, gl.capabilities.getMaxAnisotropy());
    pcb.anisotropy = maxAniso;
    trophy.anisotropy = maxAniso;
    memory.anisotropy = maxAniso;
    chipTop.anisotropy = maxAniso;
    chipBottom.anisotropy = maxAniso;
    return { pcb, trophy, memory, chipTop, chipBottom, bannerFallback, avatarFallback };
  }, [gl]);

  const [bannerTexture, setBannerTexture] = useState<THREE.Texture>(textures.bannerFallback);
  const [avatarTexture, setAvatarTexture] = useState<THREE.Texture>(textures.avatarFallback);

  useEffect(() => {
    if (!bannerUrl) {
      setBannerTexture(textures.bannerFallback);
      return;
    }
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.load(
      bannerUrl,
      (loaded) => {
        if (cancelled) {
          loaded.dispose();
          return;
        }
        loaded.colorSpace = THREE.SRGBColorSpace;
        loaded.anisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy());
        setBannerTexture(loaded);
        invalidate();
      },
      undefined,
      () => {
        if (!cancelled) setBannerTexture(textures.bannerFallback);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [bannerUrl, gl, invalidate, textures.bannerFallback]);

  useEffect(() => {
    if (!avatarUrl) {
      setAvatarTexture(textures.avatarFallback);
      return;
    }
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.load(
      avatarUrl,
      (loaded) => {
        if (cancelled) {
          loaded.dispose();
          return;
        }
        loaded.colorSpace = THREE.SRGBColorSpace;
        loaded.anisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy());
        setAvatarTexture(loaded);
        invalidate();
      },
      undefined,
      () => {
        if (!cancelled) setAvatarTexture(textures.avatarFallback);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [avatarUrl, gl, invalidate, textures.avatarFallback]);

  useEffect(() => {
    return () => {
      textures.pcb.dispose();
      textures.trophy.dispose();
      textures.memory.dispose();
      textures.chipTop.dispose();
      textures.chipBottom.dispose();
      textures.bannerFallback.dispose();
      textures.avatarFallback.dispose();
    };
  }, [textures]);

  // Copper highway splines connecting all 7 exploded layers
  const interLayerHighwayCurves = useMemo(() => {
    const curves: THREE.CatmullRomCurve3[] = [];
    for (let i = 0; i < TEARDOWN_PARTS.length - 1; i++) {
      const pts = buildCopperTracePoints(TEARDOWN_PARTS[i].id, TEARDOWN_PARTS[i + 1].id);
      curves.push(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(pts[0][0], pts[0][1], pts[0][2]),
          new THREE.Vector3(pts[1][0], pts[1][1], pts[1][2]),
          new THREE.Vector3(pts[2][0], pts[2][1], pts[2][2]),
        ])
      );
    }
    return curves;
  }, []);

  const interLayerTubeGeos = useMemo(
    () =>
      interLayerHighwayCurves.map((c) => new THREE.TubeGeometry(c, 22, 0.0085, 6, false)),
    [interLayerHighwayCurves]
  );

  // Active route transition copper trace curve
  const activeTransitionCurve = useMemo(() => {
    if (!isTransitioning || fromPartId === activePartId) return null;
    const pts = buildCopperTracePoints(fromPartId, activePartId);
    return new THREE.CatmullRomCurve3([
      new THREE.Vector3(pts[0][0], pts[0][1], pts[0][2]),
      new THREE.Vector3(pts[1][0], pts[1][1], pts[1][2]),
      new THREE.Vector3(pts[2][0], pts[2][1], pts[2][2]),
    ]);
  }, [isTransitioning, fromPartId, activePartId]);

  const activeTransitionGeo = useMemo(
    () =>
      activeTransitionCurve
        ? new THREE.TubeGeometry(activeTransitionCurve, 28, 0.015, 7, false)
        : null,
    [activeTransitionCurve]
  );

  useEffect(() => {
    return () => {
      interLayerTubeGeos.forEach((g) => g.dispose());
    };
  }, [interLayerTubeGeos]);

  useEffect(() => {
    return () => {
      activeTransitionGeo?.dispose();
    };
  }, [activeTransitionGeo]);

  // PCB internal signal curves (in processor local coordinates, translated to exploded processor anchor for instanced signals)
  const allSignalCurves = useMemo(() => {
    const cpuPos = interpolateLayerPosition(getTeardownPartById('processor'), 1);
    const localCurves = [
      [
        [-0.44, 0.86, 0.05],
        [-0.2, 0.45, 0.05],
        [-0.1, 0.22, 0.05],
      ],
      [
        [0.44, 0.86, 0.05],
        [0.2, 0.45, 0.05],
        [0.1, 0.22, 0.05],
      ],
      [
        [0, -0.05, 0.05],
        [-0.3, -0.45, 0.05],
        [-0.46, -0.34, 0.05],
      ],
      [
        [0.14, -0.05, 0.05],
        [0.3, -0.55, 0.05],
        [0, -0.86, 0.05],
      ],
    ].map(
      (pts) =>
        new THREE.CatmullRomCurve3(
          pts.map(
            ([x, y, z]) => new THREE.Vector3(x + cpuPos[0], y + cpuPos[1], z + cpuPos[2])
          )
        )
    );
    return [...interLayerHighwayCurves, ...localCurves];
  }, [interLayerHighwayCurves]);

  // Spark emission origin matching the most recently tapped part
  const sparkOrigin = useMemo<Vec3Tuple>(() => {
    const part = getTeardownPartById(tapPulse.partId);
    return interpolateLayerPosition(part, exploded || activePartId !== 'screen' ? 1 : 0);
  }, [tapPulse, exploded, activePartId]);

  const handlePointerDown = useCallback((e: ThreeEvent<PointerEvent>) => {
    pointerDownScreenRef.current = { x: e.clientX, y: e.clientY };
  }, []);

  const isDragGesture = (e: ThreeEvent<MouseEvent>) => {
    const down = pointerDownScreenRef.current;
    if (!down) return false;
    return Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7;
  };

  const handlePartClick = useCallback(
    (e: ThreeEvent<MouseEvent>, part: TeardownPartSpec) => {
      e.stopPropagation();
      if (isDragGesture(e)) return;
      if (isTransitioning) {
        onSkipTransition();
        return;
      }
      onTriggerTap(part.id);
      onSelectPart(part);
    },
    [isTransitioning, onSkipTransition, onTriggerTap, onSelectPart]
  );

  const partProps = (part: TeardownPartSpec) => ({
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      document.body.style.cursor = 'pointer';
      onHoverPart(part.id);
    },
    onPointerOut: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      document.body.style.cursor = 'default';
      onHoverPart(null);
    },
    onPointerDown: handlePointerDown,
    onClick: (e: ThreeEvent<MouseEvent>) => handlePartClick(e, part),
  });

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.08);
    if (!isPaused) {
      sweepUniforms.uSweepTime.value += dt;
    }

    // Adaptive FPS guard on hardware GPU
    if (!isSoftwareGl && !isPaused) {
      const mon = fpsMonitorRef.current;
      mon.frames += 1;
      mon.time += delta;
      if (mon.time >= 0.75) {
        const avgFps = mon.frames / mon.time;
        const outcome = evaluateQualityStep(qualityTier, avgFps, mon.lowStreak, isSoftwareGl);
        mon.frames = 0;
        mon.time = 0;
        mon.lowStreak = outcome.nextLowStreak;
        if (outcome.changed) {
          onQualityTierChange(outcome.nextTier);
        }
      }
    }

    // Explode / reassemble animation
    const targetExplode = activePartId !== 'screen' ? 1 : exploded ? 1 : 0;
    explodeValueRef.current = THREE.MathUtils.damp(
      explodeValueRef.current,
      targetExplode,
      isSoftwareGl ? 7.5 : 4.8,
      dt
    );

    if (!bootDoneRef.current && Math.abs(explodeValueRef.current - targetExplode) < 0.04) {
      bootDoneRef.current = true;
      onBootComplete?.();
    }

    const t = explodeValueRef.current;

    // Position all 7 layers, peel non-active layers away on subpages, orient showcase hero, & apply tap recoil
    const zPushSign = activePartId === 'trophy-sticker' ? 1 : -1;
    for (const part of TEARDOWN_PARTS) {
      const grp = layerRefs.current[part.id];
      if (!grp) continue;
      const [lx, ly, lz] = interpolateLayerPosition(part, t);
      const bob =
        !isPaused && !isSoftwareGl
          ? Math.sin(state.clock.elapsedTime * 1.4 + part.layerOrder * 0.85) * 0.015 * t
          : 0;

      const recoil = recoilMapRef.current[part.id] ?? 0;
      if (recoil > 0.001) {
        recoilMapRef.current[part.id] = THREE.MathUtils.damp(recoil, 0, 12, dt);
      } else {
        recoilMapRef.current[part.id] = 0;
      }

      const targetDisperse = activePartId === 'screen' ? 0 : part.id === activePartId ? 0 : 1;
      const curDisperse = disperseMapRef.current[part.id] ?? targetDisperse;
      const nextDisperse = THREE.MathUtils.damp(
        curDisperse,
        targetDisperse,
        isSoftwareGl ? 10 : 6.4,
        dt
      );
      disperseMapRef.current[part.id] = nextDisperse;

      const angle = ((part.layerOrder - 1) / 6) * Math.PI * 2 + 0.45;
      const pushX = Math.cos(angle) * 3.8 * nextDisperse;
      const pushY = Math.sin(angle) * 2.1 * nextDisperse;
      const pushZ = zPushSign * 1.9 * nextDisperse;
      const layerScale = Math.max(0.001, 1 - easeInOutCubic(nextDisperse));

      _layerPos.set(lx + pushX, ly + bob + pushY, lz + pushZ + recoil * 0.065);
      grp.position.copy(_layerPos);
      grp.scale.setScalar(layerScale);
      grp.visible = layerScale > 0.025;

      const { rotX: targetRotX, rotZ: targetRotZ } = getShowcaseOrientation(part.id, activePartId);
      const orientLambda = isSoftwareGl ? 10 : 6.8;
      grp.rotation.x = THREE.MathUtils.damp(grp.rotation.x, targetRotX, orientLambda, dt);
      grp.rotation.z = THREE.MathUtils.damp(grp.rotation.z, targetRotZ, orientLambda, dt);
    }

    // Ground soft contact shadow underneath Home stack or active subpage hero
    if (shadowGroupRef.current) {
      if (activePartId === 'screen') {
        shadowGroupRef.current.position.x = THREE.MathUtils.damp(shadowGroupRef.current.position.x, 0, 7, dt);
        shadowGroupRef.current.position.y = THREE.MathUtils.damp(shadowGroupRef.current.position.y, -1.85, 7, dt);
        shadowGroupRef.current.position.z = THREE.MathUtils.damp(shadowGroupRef.current.position.z, 0, 7, dt);
      } else {
        const activeSpec = getTeardownPartById(activePartId);
        const [ax, ay, az] = interpolateLayerPosition(activeSpec, t);
        const drop = getActiveShadowDrop(activePartId);
        shadowGroupRef.current.position.x = THREE.MathUtils.damp(shadowGroupRef.current.position.x, ax, 8, dt);
        shadowGroupRef.current.position.y = THREE.MathUtils.damp(shadowGroupRef.current.position.y, ay - drop, 8, dt);
        shadowGroupRef.current.position.z = THREE.MathUtils.damp(shadowGroupRef.current.position.z, az, 8, dt);
      }
    }

    // Parallax blending (pointer drag / device tilt)
    currentParallaxRef.current.x = THREE.MathUtils.damp(
      currentParallaxRef.current.x,
      targetParallaxRef.current.x,
      6,
      dt
    );
    currentParallaxRef.current.y = THREE.MathUtils.damp(
      currentParallaxRef.current.y,
      targetParallaxRef.current.y,
      6,
      dt
    );
    if (parallaxGroupRef.current) {
      parallaxGroupRef.current.rotation.y = currentParallaxRef.current.x * 0.35;
      parallaxGroupRef.current.rotation.x = currentParallaxRef.current.y * 0.25;
    }

    // Gentle idle breathing sway on Home
    if (
      rootGroupRef.current &&
      activePartId === 'screen' &&
      !isPaused &&
      !isSoftwareGl &&
      !flightRef.current.active
    ) {
      rootGroupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.35) * 0.05;
    } else if (rootGroupRef.current) {
      rootGroupRef.current.rotation.y = THREE.MathUtils.damp(
        rootGroupRef.current.rotation.y,
        0,
        6,
        dt
      );
    }

    // Skills chips: lift & flip 180° when active
    for (let i = 0; i < skillGroupCount; i++) {
      const chip = chipRefs.current[i];
      if (!chip) continue;
      const isFlipped = activeSkillIndex === i;
      const targetZ = isFlipped ? 0.2 : 0.048;
      const targetRotY = isFlipped ? Math.PI : 0;
      chip.position.z = THREE.MathUtils.damp(chip.position.z, targetZ, 9, dt);
      chip.rotation.y = THREE.MathUtils.damp(chip.rotation.y, targetRotY, 8, dt);
    }

    // Toolbox bits: active service bit lifts & rotates smoothly
    for (let i = 0; i < 5; i++) {
      const bit = toolBitRefs.current[i];
      if (!bit) continue;
      const isActiveBit = activeServiceIndex !== null && activeServiceIndex % 5 === i;
      const targetZ = isActiveBit ? 0.16 : 0.05;
      bit.position.z = THREE.MathUtils.damp(bit.position.z, targetZ, 9, dt);
      if (isActiveBit && !isPaused) {
        bit.rotation.y += dt * 1.4;
      }
    }

    // Memory modules: active project module physically ejects out of its DIMM slot
    for (let i = 0; i < projectCount; i++) {
      const slot = memorySlotRefs.current[i];
      if (!slot) continue;
      const isEjected = activeProjectIndex === i;
      const targetZ = isEjected ? 0.26 : 0.04;
      const targetRotX = isEjected ? -0.16 : 0;
      slot.position.z = THREE.MathUtils.damp(slot.position.z, targetZ, 9, dt);
      slot.rotation.x = THREE.MathUtils.damp(slot.rotation.x, targetRotX, 9, dt);
    }

    // Antenna RF wavefront expansion
    for (let i = 0; i < 3; i++) {
      const wave = rfWaveRefs.current[i];
      if (!wave) continue;
      const phase = ((state.clock.elapsedTime * 0.75 + i * 0.33) % 1);
      const scale = 0.65 + phase * 1.45;
      wave.scale.setScalar(scale);
      const mat = wave.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - phase) * 0.55;
    }

    // Scripted camera flight (0.72 - 0.78s curved path, wall-clock synced & skippable)
    const fly = flightRef.current;
    if (fly.active && controlsRef.current) {
      const elapsedSec = (performance.now() - fly.startWallMs) / 1000;
      const u = easeInOutCubic(Math.min(1, elapsedSec / fly.duration));
      const inv = 1 - u;

      // Quadratic Bezier interpolation along copper/arc path (zero GC)
      _curveStart.copy(fly.startPos).multiplyScalar(inv * inv);
      _curveMid.copy(fly.midPos).multiplyScalar(2 * inv * u);
      _curveEnd.copy(fly.goalPos).multiplyScalar(u * u);
      camera.position.copy(_curveStart).add(_curveMid).add(_curveEnd);

      controlsRef.current.target.lerpVectors(fly.startTarget, fly.goalTarget, u);
      controlsRef.current.update();

      if (u >= 1) {
        fly.active = false;
        onTransitionComplete();
      }
    } else if (quickCamRef.current.active && controlsRef.current) {
      camera.position.lerp(quickCamRef.current.pos, 1 - Math.exp(-8 * dt));
      controlsRef.current.target.lerp(quickCamRef.current.target, 1 - Math.exp(-8 * dt));
      controlsRef.current.update();
      if (camera.position.distanceTo(quickCamRef.current.pos) < 0.05) {
        quickCamRef.current.active = false;
      }
    }
  });

  const isHighlighted = (id: TeardownPartId) => hoveredPartId === id;
  const isActivePart = (id: TeardownPartId) => activePartId === id;

  const screenPart = getTeardownPartById('screen');
  const camPart = getTeardownPartById('front-camera');
  const cpuPart = getTeardownPartById('processor');
  const trayPart = getTeardownPartById('toolbox-tray');
  const memPart = getTeardownPartById('memory-modules');
  const trophyPart = getTeardownPartById('trophy-sticker');
  const antennaPart = getTeardownPartById('antenna');

  const moduleIndices = useMemo(
    () => Array.from({ length: Math.max(1, projectCount) }, (_, i) => i),
    [projectCount]
  );

  return (
    <>
      <color attach="background" args={['#0B0D10']} />
      <fog attach="fog" args={['#0B0D10', 12, 24]} />
      <StudioEnvironment />

      {/* Warm/Cool Studio Hardware Lighting Rig */}
      <hemisphereLight args={['#9FB4CE', '#0D2818', 0.44]} />
      <directionalLight position={[4.2, 5.2, 5.8]} intensity={1.15} color="#FFF4E6" />
      <directionalLight position={[-4.5, 2.2, -3.5]} intensity={0.48} color="#7DAEFF" />
      <pointLight position={[0.6, -2.8, 3.2]} intensity={0.42} color="#C87A3E" />

      <OrbitControls
        ref={controlsRef}
        enabled={!flightRef.current.active}
        enablePan={false}
        enableDamping={!isSoftwareGl}
        dampingFactor={0.07}
        minDistance={0.78}
        maxDistance={12}
        onStart={() => {
          quickCamRef.current.active = false;
        }}
        onChange={() => invalidate()}
      />

      <SoftwareGlPacer active={isSoftwareGl && !isPaused} intervalMs={90} />

      <group ref={shadowGroupRef} position={[0, -1.85, 0]}>
        <SoftContactShadow y={0} opacity={activePartId === 'screen' ? 0.62 : 0.4} />
      </group>

      <group ref={parallaxGroupRef}>
        <group ref={rootGroupRef}>
          {/* Inter-component glowing copper trace highway visible on exploded Home & during route flights */}
          {(exploded && activePartId === 'screen') || isTransitioning ? (
            <group>
              {interLayerTubeGeos.map((geo, i) => (
                <mesh key={i} geometry={geo} material={copperTraceHighwayMat} />
              ))}
              {activeTransitionGeo && transitionMode === 'trace' ? (
                <mesh geometry={activeTransitionGeo}>
                  <meshBasicMaterial color="#2777FF" transparent opacity={0.85} />
                </mesh>
              ) : null}
            </group>
          ) : null}

          {/* Instanced Signal Packets & Tap Sparks */}
          <InstancedSignalsAndSparks
            curves={allSignalCurves}
            activeTraceCurve={activeTransitionCurve}
            sparkOrigin={sparkOrigin}
            sparkNonce={tapPulse.nonce}
            particleRatio={qualityBudget.particleRatio}
            showSignals={activePartId === 'screen' || isTransitioning}
            paused={isPaused}
          />

          {/* 1. SCREEN LAYER -> Home */}
          <group
            ref={(el) => {
              layerRefs.current.screen = el;
            }}
            {...partProps(screenPart)}
          >
            <mesh geometry={geometries.screenPlate}>
              <meshStandardMaterial
                color="#0E1116"
                roughness={0.34}
                metalness={0.55}
                emissive={isHighlighted('screen') ? '#2777FF' : '#000000'}
                emissiveIntensity={isHighlighted('screen') ? 0.14 : 0}
              />
            </mesh>
            <mesh position={[0, 0, 0.036]}>
              <planeGeometry args={[1.42, 2.94]} />
              <meshStandardMaterial color="#06080B" roughness={0.18} metalness={0.08} />
            </mesh>
            <mesh position={[0, 1.46, 0.044]}>
              <boxGeometry args={[0.92, 0.014, 0.01]} />
              <meshStandardMaterial
                color={isActivePart('screen') || isHighlighted('screen') ? '#2777FF' : '#252B34'}
                emissive={isActivePart('screen') || isHighlighted('screen') ? '#2777FF' : '#000000'}
                emissiveIntensity={isHighlighted('screen') ? 1.4 : isActivePart('screen') ? 0.9 : 0}
                roughness={0.3}
                metalness={0.3}
              />
            </mesh>
            {/* Uncropped 16:9 Kali Linux Banner */}
            <mesh position={[0, 0.14, 0.052]}>
              <planeGeometry args={[1.38, 0.777]} />
              <meshStandardMaterial
                map={bannerTexture}
                color="#ffffff"
                roughness={0.25}
                metalness={0.04}
                emissive="#101826"
                emissiveIntensity={0.22}
              />
            </mesh>
            <mesh position={[0, 0.542, 0.052]} material={copperSweepMat}>
              <boxGeometry args={[1.4, 0.014, 0.01]} />
            </mesh>
            <mesh position={[0, -0.262, 0.052]}>
              <boxGeometry args={[1.4, 0.014, 0.01]} />
              <meshStandardMaterial
                color="#2777FF"
                roughness={0.3}
                metalness={0.4}
                emissive="#2777FF"
                emissiveIntensity={0.65}
              />
            </mesh>
            <mesh position={[0, -0.78, 0.044]}>
              <boxGeometry args={[0.9, 0.012, 0.008]} />
              <meshStandardMaterial color="#1D2430" roughness={0.5} metalness={0.4} />
            </mesh>
            <mesh position={[0, -0.94, 0.044]} material={copperSweepMat}>
              <boxGeometry args={[0.56, 0.012, 0.008]} />
            </mesh>
            <mesh position={[0, 1.38, 0.045]}>
              <boxGeometry args={[0.32, 0.025, 0.015]} />
              <meshStandardMaterial color="#2B323D" roughness={0.45} metalness={0.8} />
            </mesh>
            <mesh position={[0.32, -1.42, -0.02]} material={copperSweepMat}>
              <boxGeometry args={[0.24, 0.14, 0.02]} />
            </mesh>
          </group>

          {/* 2. FRONT CAMERA -> About (multi-element optical module + avatar viewfinder plaque) */}
          <group
            ref={(el) => {
              layerRefs.current['front-camera'] = el;
            }}
            {...partProps(camPart)}
          >
            <mesh geometry={geometries.cameraHousing}>
              <meshStandardMaterial
                color="#141920"
                roughness={0.48}
                metalness={0.68}
                emissive={isHighlighted('front-camera') ? '#2777FF' : '#000000'}
                emissiveIntensity={isHighlighted('front-camera') ? 0.25 : 0}
              />
            </mesh>
            {/* Primary Optical Barrel */}
            <mesh position={[-0.25, 0, 0.038]} rotation={[Math.PI / 2, 0, 0]} material={copperSweepMat}>
              <cylinderGeometry args={[0.105, 0.105, 0.045, 20]} />
            </mesh>
            {/* Sapphire coated lens */}
            <mesh position={[-0.25, 0, 0.064]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.072, 0.072, 0.018, 18]} />
              <meshStandardMaterial
                color="#2777FF"
                roughness={0.08}
                metalness={0.25}
                emissive="#2777FF"
                emissiveIntensity={0.65}
              />
            </mesh>
            {/* IR dot projector */}
            <mesh position={[0.0, 0.02, 0.036]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.055, 0.055, 0.03, 16]} />
              <meshStandardMaterial color="#090C10" roughness={0.18} metalness={0.45} />
            </mesh>
            {/* Copper Flex Ribbon */}
            <mesh position={[-0.12, -0.22, 0]} material={copperSweepMat}>
              <boxGeometry args={[0.22, 0.16, 0.015]} />
            </mesh>
            {/* Framed Avatar OLED Viewfinder Plaque */}
            <mesh position={[0.3, 0, 0.034]}>
              <boxGeometry args={[0.28, 0.28, 0.022]} />
              <meshStandardMaterial color="#C87A3E" roughness={0.32} metalness={0.85} />
            </mesh>
            <mesh position={[0.3, 0, 0.048]}>
              <planeGeometry args={[0.24, 0.24]} />
              <meshStandardMaterial map={avatarTexture} color="#ffffff" roughness={0.28} metalness={0.06} />
            </mesh>
          </group>

          {/* 3. PROCESSOR & MOTHERBOARD -> Skills (chips lift & flip to reveal BGA pins & skills) */}
          <group
            ref={(el) => {
              layerRefs.current.processor = el;
            }}
            {...partProps(cpuPart)}
          >
            <mesh geometry={geometries.pcbPlate}>
              <meshStandardMaterial
                map={textures.pcb}
                color="#ffffff"
                roughness={0.6}
                metalness={0.12}
                emissive={isHighlighted('processor') ? '#2777FF' : '#000000'}
                emissiveIntensity={isHighlighted('processor') ? 0.16 : 0}
              />
            </mesh>
            {/* Central SoC Silicon Package */}
            <mesh position={[0, 0.22, 0.042]}>
              <boxGeometry args={[0.58, 0.58, 0.04]} />
              <meshStandardMaterial color="#11151B" roughness={0.65} metalness={0.25} />
            </mesh>
            <mesh position={[0, 0.22, 0.068]}>
              <boxGeometry args={[0.42, 0.42, 0.022]} />
              <meshStandardMaterial color="#2D3440" roughness={0.26} metalness={0.88} />
            </mesh>
            <mesh position={[0, 0.54, 0.04]} material={copperSweepMat}>
              <boxGeometry args={[0.5, 0.035, 0.024]} />
            </mesh>
            <mesh position={[0, -0.1, 0.04]} material={copperSweepMat}>
              <boxGeometry args={[0.5, 0.035, 0.024]} />
            </mesh>

            {/* 5 Interactive Skill Chips that lift & flip 180° to reveal BGA solder pad array */}
            {Array.from({ length: Math.min(skillGroupCount, SKILL_CHIP_COORDS.length) }, (_, idx) => {
              const [cx, cy] = SKILL_CHIP_COORDS[idx];
              const isFlipped = activeSkillIndex === idx;
              return (
                <group
                  key={idx}
                  ref={(el) => {
                    chipRefs.current[idx] = el;
                  }}
                  position={[cx, cy, 0.048]}
                  onPointerDown={handlePointerDown}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isDragGesture(e)) return;
                    if (activePartId === 'processor') {
                      onTriggerTap('processor');
                      onSelectSkillIndex(idx);
                    } else {
                      handlePartClick(e, cpuPart);
                    }
                  }}
                >
                  {/* Solder Pad Base on PCB */}
                  <mesh position={[0, 0, -0.015]} material={copperSweepMat}>
                    <boxGeometry args={[0.31, 0.31, 0.008]} />
                  </mesh>
                  {/* Double-sided chip body: front dark silicon die, back copper BGA pads */}
                  <mesh>
                    <boxGeometry args={[0.28, 0.28, 0.034]} />
                    <meshStandardMaterial
                      color={isFlipped ? '#2777FF' : '#141922'}
                      roughness={0.45}
                      metalness={0.35}
                      emissive={isFlipped ? '#2777FF' : '#000000'}
                      emissiveIntensity={isFlipped ? 0.3 : 0}
                    />
                  </mesh>
                  {/* Top face */}
                  <mesh position={[0, 0, 0.019]}>
                    <planeGeometry args={[0.26, 0.26]} />
                    <meshStandardMaterial map={textures.chipTop} color="#ffffff" roughness={0.4} metalness={0.2} />
                  </mesh>
                  {/* Underside BGA pad face (visible when flipped 180°) */}
                  <mesh position={[0, 0, -0.019]} rotation={[0, Math.PI, 0]}>
                    <planeGeometry args={[0.26, 0.26]} />
                    <meshStandardMaterial map={textures.chipBottom} color="#ffffff" roughness={0.32} metalness={0.55} />
                  </mesh>
                </group>
              );
            })}
          </group>

          {/* 4. TOOLBOX TRAY -> Services */}
          <group
            ref={(el) => {
              layerRefs.current['toolbox-tray'] = el;
            }}
            {...partProps(trayPart)}
          >
            <mesh geometry={geometries.trayPlate}>
              <meshStandardMaterial
                color="#181D24"
                roughness={0.68}
                metalness={0.5}
                emissive={isHighlighted('toolbox-tray') ? '#2777FF' : '#000000'}
                emissiveIntensity={isHighlighted('toolbox-tray') ? 0.22 : 0}
              />
            </mesh>
            {/* Recessed ESD Foam & Green PCB Tool Pockets */}
            <mesh position={[-0.3, 0.48, 0.038]}>
              <boxGeometry args={[0.52, 0.72, 0.024]} />
              <meshStandardMaterial color="#0D2818" roughness={0.62} metalness={0.18} />
            </mesh>
            <mesh position={[0.3, 0.48, 0.038]}>
              <boxGeometry args={[0.52, 0.72, 0.024]} />
              <meshStandardMaterial color="#11151B" roughness={0.75} metalness={0.35} />
            </mesh>
            {/* Precision Driver Handle + Spudger inside top trays */}
            <mesh position={[-0.3, 0.48, 0.062]} material={copperSweepMat}>
              <cylinderGeometry args={[0.065, 0.055, 0.56, 12]} />
            </mesh>
            <mesh position={[0.3, 0.48, 0.062]}>
              <boxGeometry args={[0.09, 0.58, 0.025]} />
              <meshStandardMaterial color="#2777FF" roughness={0.35} metalness={0.45} />
            </mesh>
            {/* Recessed ESD pocket for 5 parallel hex bits */}
            <mesh position={[0, -0.45, 0.036]}>
              <boxGeometry args={[1.08, 0.62, 0.02]} />
              <meshStandardMaterial color="#0D2818" roughness={0.62} metalness={0.18} />
            </mesh>
            {/* 5 Interactive Hex Copper/Kali Precision Bits */}
            {[-0.4, -0.2, 0, 0.2, 0.4].map((bx, i) => {
              const isActiveBit = activeServiceIndex !== null && activeServiceIndex % 5 === i;
              return (
                <mesh
                  key={i}
                  ref={(el) => {
                    toolBitRefs.current[i] = el;
                  }}
                  position={[bx, -0.45, 0.05]}
                >
                  <cylinderGeometry args={[0.044, 0.044, 0.48, 6]} />
                  <meshStandardMaterial
                    color={isActiveBit ? '#2777FF' : i % 2 === 0 ? '#C87A3E' : '#8A95A5'}
                    emissive={isActiveBit ? '#2777FF' : '#000000'}
                    emissiveIntensity={isActiveBit ? 0.85 : 0}
                    roughness={0.28}
                    metalness={0.84}
                  />
                </mesh>
              );
            })}
          </group>

          {/* 5. MEMORY MODULES -> Projects (project modules eject out of their slots) */}
          <group
            ref={(el) => {
              layerRefs.current['memory-modules'] = el;
            }}
            {...partProps(memPart)}
          >
            <mesh geometry={geometries.memoryCarrier}>
              <meshStandardMaterial
                color="#0D2818"
                roughness={0.62}
                metalness={0.14}
                emissive={isHighlighted('memory-modules') ? '#2777FF' : '#000000'}
                emissiveIntensity={isHighlighted('memory-modules') ? 0.22 : 0}
              />
            </mesh>
            {moduleIndices.map((idx) => {
              const yOffset = 0.39 - idx * 0.155;
              const isFeatured = featuredProjectIndices.includes(idx);
              const isEjected = activeProjectIndex === idx;
              return (
                <group
                  key={idx}
                  ref={(el) => {
                    memorySlotRefs.current[idx] = el;
                  }}
                  position={[0, yOffset, 0.04]}
                  onPointerDown={handlePointerDown}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isDragGesture(e)) return;
                    if (activePartId === 'memory-modules') {
                      onTriggerTap('memory-modules');
                      onSelectProjectIndex(idx);
                    } else {
                      handlePartClick(e, memPart);
                    }
                  }}
                >
                  <mesh>
                    <boxGeometry args={[0.98, 0.105, 0.04]} />
                    <meshStandardMaterial
                      map={textures.memory}
                      color="#cfd6df"
                      roughness={0.58}
                      metalness={0.18}
                      emissive={isEjected ? '#2777FF' : '#000000'}
                      emissiveIntensity={isEjected ? 0.32 : 0}
                    />
                  </mesh>
                  <mesh position={[-0.5, 0, 0]} material={copperSweepMat}>
                    <boxGeometry args={[0.045, 0.085, 0.044]} />
                  </mesh>
                  <mesh position={[0.42, 0, 0.025]}>
                    <boxGeometry args={[0.07, 0.032, 0.014]} />
                    <meshStandardMaterial
                      color={isFeatured || isEjected ? '#2777FF' : '#C87A3E'}
                      emissive={isFeatured || isEjected ? '#2777FF' : '#000000'}
                      emissiveIntensity={isEjected ? 2.0 : isFeatured ? 1.25 : 0}
                      roughness={0.28}
                      metalness={0.3}
                    />
                  </mesh>
                </group>
              );
            })}
          </group>

          {/* 6. TROPHY STICKER ON BACK COVER -> Hackathons */}
          <group
            ref={(el) => {
              layerRefs.current['trophy-sticker'] = el;
            }}
            {...partProps(trophyPart)}
          >
            <mesh geometry={geometries.backCoverPlate}>
              <meshStandardMaterial
                color="#111419"
                roughness={0.72}
                metalness={0.38}
                emissive={isHighlighted('trophy-sticker') ? '#2777FF' : '#000000'}
                emissiveIntensity={isHighlighted('trophy-sticker') ? 0.2 : 0}
              />
            </mesh>
            {/* Rear camera island */}
            <mesh position={[-0.36, 1.05, -0.045]}>
              <boxGeometry args={[0.52, 0.56, 0.04]} />
              <meshStandardMaterial color="#1B2028" roughness={0.35} metalness={0.82} />
            </mesh>
            {/* Etched Trophy Medallion (outer & inner window) */}
            <mesh position={[0, -0.06, -0.052]} rotation={[0, Math.PI, 0]}>
              <circleGeometry args={[0.46, 28]} />
              <meshStandardMaterial
                map={textures.trophy}
                color="#ffffff"
                roughness={0.32}
                metalness={0.55}
              />
            </mesh>
            <mesh position={[0, -0.06, 0.048]}>
              <circleGeometry args={[0.4, 28]} />
              <meshStandardMaterial
                map={textures.trophy}
                color="#ffffff"
                roughness={0.32}
                metalness={0.55}
              />
            </mesh>
            {/* 3 Hackathon Beacon Pins orbiting rear medallion */}
            {Array.from(
              { length: Math.min(hackathonCount, HACKATHON_PIN_COORDS.length) },
              (_, idx) => {
                const [px, py] = HACKATHON_PIN_COORDS[idx];
                const isActivePin = activeHackathonIndex === idx;
                return (
                  <mesh
                    key={idx}
                    position={[px, py, -0.065]}
                    rotation={[Math.PI / 2, 0, 0]}
                    onPointerDown={handlePointerDown}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isDragGesture(e)) return;
                      if (activePartId === 'trophy-sticker') {
                        onTriggerTap('trophy-sticker');
                        onSelectHackathonIndex(idx);
                      } else {
                        handlePartClick(e, trophyPart);
                      }
                    }}
                  >
                    <cylinderGeometry args={[0.065, 0.08, isActivePin ? 0.09 : 0.045, 16]} />
                    <meshStandardMaterial
                      color={isActivePin ? '#2777FF' : '#C87A3E'}
                      emissive={isActivePin ? '#2777FF' : '#000000'}
                      emissiveIntensity={isActivePin ? 1.5 : 0}
                      roughness={0.28}
                      metalness={0.75}
                    />
                  </mesh>
                );
              }
            )}
          </group>

          {/* 7. ANTENNA -> Contact (copper perimeter trace + pulsing RF signal arcs) */}
          <group
            ref={(el) => {
              layerRefs.current.antenna = el;
            }}
            {...partProps(antennaPart)}
          >
            <mesh geometry={geometries.antennaCurve} material={copperSweepMat} />
            <mesh position={[-0.34, 1.2, 0]} material={copperSweepMat}>
              <cylinderGeometry args={[0.055, 0.055, 0.06, 12]} />
            </mesh>
            {/* EMI RF Shield Can */}
            <mesh position={[0.42, 0.15, 0]}>
              <boxGeometry args={[0.16, 0.34, 0.05]} />
              <meshStandardMaterial color="#1C222B" roughness={0.38} metalness={0.78} />
            </mesh>
            {/* RF Feed Node */}
            <mesh position={[0.05, -1.32, 0]}>
              <sphereGeometry args={[0.062, 12, 12]} />
              <meshStandardMaterial
                color="#2777FF"
                emissive="#2777FF"
                emissiveIntensity={1.6}
                roughness={0.2}
                metalness={0.2}
              />
            </mesh>
            {/* Expanding Kali-blue RF Wavefront Arcs */}
            {[0, 1, 2].map((waveIdx) => (
              <mesh
                key={waveIdx}
                ref={(el) => {
                  rfWaveRefs.current[waveIdx] = el;
                }}
                position={[0.05, -1.32, 0]}
              >
                <torusGeometry args={[0.24, 0.01, 8, 24, Math.PI * 1.15]} />
                <meshBasicMaterial color="#2777FF" transparent opacity={0.45} />
              </mesh>
            ))}
          </group>
        </group>
      </group>
    </>
  );
}

export default function PersistentTeardownCanvas(props: PersistentTeardownCanvasProps) {
  const [contextLost, setContextLost] = useState(false);

  if (contextLost) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#0B0D10] p-6 text-center text-sm text-[#9AA7B8]">
        WebGL context interrupted. Use the hardware component menu or switch to 2D Schematic.
      </div>
    );
  }

  return (
    <Canvas
      dpr={getClampedPixelRatio(
        typeof window !== 'undefined' ? window.devicePixelRatio : 1,
        props.qualityTier,
        props.isSoftwareGl
      )}
      frameloop={props.isSoftwareGl ? 'demand' : props.isPaused ? 'never' : 'always'}
      camera={{ position: [3.85, 1.35, 6.25], fov: 38, near: 0.1, far: 45 }}
      gl={{
        antialias: !props.isSoftwareGl && props.qualityTier !== 'lite',
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
      }}
      onCreated={({ gl }) => {
        const canvas = gl.domElement;
        canvas.addEventListener(
          'webglcontextlost',
          (event) => {
            event.preventDefault();
            setContextLost(true);
          },
          false
        );
        canvas.addEventListener(
          'webglcontextrestored',
          () => {
            setContextLost(false);
          },
          false
        );
      }}
      className="h-full w-full touch-none"
    >
      <PersistentScene {...props} />
    </Canvas>
  );
}
