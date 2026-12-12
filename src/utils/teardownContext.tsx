import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLocation } from 'react-router-dom';
import type { QualityTier, TeardownPartId, TransitionMode } from '../types';
import { getTeardownPartByRoute, getTransitionMode } from './teardownParts';
import { usePrefersReducedMotion, useWebGLCapability } from './useEnvironmentHooks';

type TapPulseEvent = {
  nonce: number;
  partId: TeardownPartId;
};

type TeardownContextValue = {
  activePartId: TeardownPartId;
  fromPartId: TeardownPartId;
  transitionMode: TransitionMode;
  isTransitioning: boolean;
  transitionNonce: number;
  skipNonce: number;
  contentReady: boolean;
  exploded: boolean;
  setExploded: (next: boolean | ((prev: boolean) => boolean)) => void;
  bootFinished: boolean;
  skipBootNonce: number;
  markBootFinished: () => void;
  skipBoot: () => void;
  resetViewNonce: number;
  triggerResetView: () => void;
  hoveredPartId: TeardownPartId | null;
  setHoveredPartId: (id: TeardownPartId | null) => void;
  skipTransition: () => void;
  completeTransition: () => void;
  force2D: boolean;
  setForce2D: (next: boolean) => void;
  show3D: boolean;
  canUse3D: boolean;
  isSoftwareGl: boolean;
  prefersReducedMotion: boolean;
  qualityTier: QualityTier;
  setQualityTier: (tier: QualityTier) => void;
  activeSkillIndex: number | null;
  setActiveSkillIndex: (idx: number | null) => void;
  activeServiceIndex: number | null;
  setActiveServiceIndex: (idx: number | null) => void;
  activeProjectIndex: number | null;
  setActiveProjectIndex: (idx: number | null) => void;
  activeHackathonIndex: number | null;
  setActiveHackathonIndex: (idx: number | null) => void;
  tapPulse: TapPulseEvent;
  triggerTapReaction: (partId?: TeardownPartId) => void;
  tiltSupported: boolean;
  tiltEnabled: boolean;
  enableTiltParallax: () => Promise<void>;
};

const TeardownContext = createContext<TeardownContextValue | null>(null);

export function TeardownProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const webgl = useWebGLCapability();
  const prefersReducedMotion = usePrefersReducedMotion();

  const canUse3D = webgl.supported && !prefersReducedMotion;
  const [force2D, setForce2D] = useState(false);
  const show3D = canUse3D && !force2D;

  const activePartId = getTeardownPartByRoute(location.pathname).id;
  const prevPartRef = useRef<TeardownPartId>(activePartId);
  const isFirstMountRef = useRef(true);

  const [fromPartId, setFromPartId] = useState<TeardownPartId>(activePartId);
  const [transitionMode, setTransitionMode] = useState<TransitionMode>('idle');
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [transitionNonce, setTransitionNonce] = useState(0);
  const [skipNonce, setSkipNonce] = useState(0);
  const [contentReady, setContentReady] = useState(true);

  const [exploded, setExploded] = useState(true);
  const [bootFinished, setBootFinished] = useState(false);
  const [skipBootNonce, setSkipBootNonce] = useState(0);
  const [resetViewNonce, setResetViewNonce] = useState(0);
  const [hoveredPartId, setHoveredPartId] = useState<TeardownPartId | null>(null);
  const [qualityTier, setQualityTier] = useState<QualityTier>('high');

  const [activeSkillIndex, setActiveSkillIndex] = useState<number | null>(null);
  const [activeServiceIndex, setActiveServiceIndex] = useState<number | null>(0);
  const [activeProjectIndex, setActiveProjectIndex] = useState<number | null>(null);
  const [activeHackathonIndex, setActiveHackathonIndex] = useState<number | null>(0);
  const [tapPulse, setTapPulse] = useState<TapPulseEvent>({ nonce: 0, partId: activePartId });

  const [tiltSupported] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return 'DeviceOrientationEvent' in window;
  });
  const [tiltEnabled, setTiltEnabled] = useState(false);

  const transitionTimerRef = useRef<number | null>(null);

  const clearTransitionTimer = useCallback(() => {
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
  }, []);

  const completeTransition = useCallback(() => {
    clearTransitionTimer();
    setIsTransitioning(false);
    setTransitionMode('idle');
    setContentReady(true);
  }, [clearTransitionTimer]);

  const skipTransition = useCallback(() => {
    setSkipNonce((n) => n + 1);
    completeTransition();
  }, [completeTransition]);

  useEffect(() => {
    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      prevPartRef.current = activePartId;
      return;
    }

    const previous = prevPartRef.current;
    prevPartRef.current = activePartId;
    if (previous === activePartId) return;

    const mode = getTransitionMode(previous, activePartId);
    setFromPartId(previous);
    setTransitionMode(mode);

    // Leaving Home forces explosion; returning to Home reassembles the phone
    if (mode === 'dive') {
      setExploded(true);
      setBootFinished(true);
    } else if (mode === 'reassemble') {
      setExploded(false);
      setBootFinished(true);
    }

    // Immediate completion under reduced motion or 2D schematic mode
    if (!show3D) {
      setIsTransitioning(false);
      setContentReady(true);
      return;
    }

    setIsTransitioning(true);
    setContentReady(false);
    setTransitionNonce((n) => n + 1);

    clearTransitionTimer();
    transitionTimerRef.current = window.setTimeout(() => {
      completeTransition();
    }, 820);

    return () => clearTransitionTimer();
  }, [activePartId, show3D, clearTransitionTimer, completeTransition]);

  const markBootFinished = useCallback(() => {
    setBootFinished(true);
  }, []);

  const skipBoot = useCallback(() => {
    setSkipBootNonce((n) => n + 1);
    setExploded(true);
    setBootFinished(true);
  }, []);

  const triggerResetView = useCallback(() => {
    setResetViewNonce((n) => n + 1);
  }, []);

  const triggerTapReaction = useCallback(
    (partId?: TeardownPartId) => {
      setTapPulse((prev) => ({
        nonce: prev.nonce + 1,
        partId: partId ?? activePartId,
      }));
    },
    [activePartId]
  );

  const enableTiltParallax = useCallback(async () => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return;
    if (tiltEnabled) {
      setTiltEnabled(false);
      return;
    }
    const devOrient = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof devOrient.requestPermission === 'function') {
      try {
        const res = await devOrient.requestPermission();
        if (res === 'granted') {
          setTiltEnabled(true);
        }
      } catch {
        // Permission dismissed or denied by user
      }
      return;
    }
    setTiltEnabled(true);
  }, [tiltEnabled]);

  const value = useMemo<TeardownContextValue>(
    () => ({
      activePartId,
      fromPartId,
      transitionMode,
      isTransitioning,
      transitionNonce,
      skipNonce,
      contentReady,
      exploded,
      setExploded,
      bootFinished,
      skipBootNonce,
      markBootFinished,
      skipBoot,
      resetViewNonce,
      triggerResetView,
      hoveredPartId,
      setHoveredPartId,
      skipTransition,
      completeTransition,
      force2D,
      setForce2D,
      show3D,
      canUse3D,
      isSoftwareGl: webgl.isSoftwareGl,
      prefersReducedMotion,
      qualityTier,
      setQualityTier,
      activeSkillIndex,
      setActiveSkillIndex,
      activeServiceIndex,
      setActiveServiceIndex,
      activeProjectIndex,
      setActiveProjectIndex,
      activeHackathonIndex,
      setActiveHackathonIndex,
      tapPulse,
      triggerTapReaction,
      tiltSupported,
      tiltEnabled,
      enableTiltParallax,
    }),
    [
      activePartId,
      fromPartId,
      transitionMode,
      isTransitioning,
      transitionNonce,
      skipNonce,
      contentReady,
      exploded,
      bootFinished,
      skipBootNonce,
      markBootFinished,
      skipBoot,
      resetViewNonce,
      triggerResetView,
      hoveredPartId,
      skipTransition,
      completeTransition,
      force2D,
      show3D,
      canUse3D,
      webgl.isSoftwareGl,
      prefersReducedMotion,
      qualityTier,
      activeSkillIndex,
      activeServiceIndex,
      activeProjectIndex,
      activeHackathonIndex,
      tapPulse,
      triggerTapReaction,
      tiltSupported,
      tiltEnabled,
      enableTiltParallax,
    ]
  );

  return <TeardownContext.Provider value={value}>{children}</TeardownContext.Provider>;
}

export function useTeardown(): TeardownContextValue {
  const ctx = useContext(TeardownContext);
  if (!ctx) {
    throw new Error('useTeardown must be used inside a TeardownProvider');
  }
  return ctx;
}
