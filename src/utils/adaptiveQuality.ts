import type { QualityTier } from '../types';

export type QualityBudget = {
  tier: QualityTier;
  maxDpr: number;
  particleRatio: number;
  copperSweepEnabled: boolean;
};

const QUALITY_BUDGETS: Record<QualityTier, QualityBudget> = {
  high: {
    tier: 'high',
    maxDpr: 1.5,
    particleRatio: 1,
    copperSweepEnabled: true,
  },
  balanced: {
    tier: 'balanced',
    maxDpr: 1.15,
    particleRatio: 0.6,
    copperSweepEnabled: true,
  },
  lite: {
    tier: 'lite',
    maxDpr: 1,
    particleRatio: 0.35,
    copperSweepEnabled: false,
  },
};

export function getQualityBudget(tier: QualityTier, isSoftwareGl: boolean): QualityBudget {
  if (isSoftwareGl) {
    return {
      tier: 'high',
      maxDpr: 1,
      particleRatio: 1,
      copperSweepEnabled: true,
    };
  }
  return QUALITY_BUDGETS[tier];
}

export function getClampedPixelRatio(
  devicePixelRatio: number,
  tier: QualityTier,
  isSoftwareGl: boolean
): number {
  if (isSoftwareGl) return 1;
  const maxDpr = QUALITY_BUDGETS[tier].maxDpr;
  return Math.max(1, Math.min(devicePixelRatio || 1, maxDpr));
}

export type FpsSampleOutcome = {
  nextTier: QualityTier;
  nextLowStreak: number;
  changed: boolean;
};

/**
 * Evaluates a rolling FPS window (~0.75s). Never downgrades when running under
 * SoftwareGlPacer (which intentionally renders on-demand at ~11 Hz).
 */
export function evaluateQualityStep(
  currentTier: QualityTier,
  averageFps: number,
  lowStreak: number,
  isSoftwareGl: boolean,
  fpsThreshold = 36
): FpsSampleOutcome {
  if (isSoftwareGl || !Number.isFinite(averageFps) || averageFps <= 0) {
    return { nextTier: currentTier, nextLowStreak: 0, changed: false };
  }

  if (averageFps >= fpsThreshold) {
    return { nextTier: currentTier, nextLowStreak: 0, changed: false };
  }

  const incremented = lowStreak + 1;
  if (incremented < 2) {
    return { nextTier: currentTier, nextLowStreak: incremented, changed: false };
  }

  if (currentTier === 'high') {
    return { nextTier: 'balanced', nextLowStreak: 0, changed: true };
  }
  if (currentTier === 'balanced') {
    return { nextTier: 'lite', nextLowStreak: 0, changed: true };
  }
  return { nextTier: 'lite', nextLowStreak: 2, changed: false };
}
