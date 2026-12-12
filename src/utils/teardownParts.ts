import type { TeardownPartId, TeardownPartSpec, TransitionMode, Vec3Tuple } from '../types';

export const TEARDOWN_PARTS: readonly TeardownPartSpec[] = [
  {
    id: 'screen',
    layerOrder: 1,
    partLabel: 'OLED Display',
    sectionLabel: 'Home',
    to: '/',
    assembledZ: 0.24,
    explodedZ: 1.38,
    explodedOffset: [0, 0, 1.38],
    cameraOffset: [0.35, 0.25, 4.1],
    inspectTargetOffset: [0, 0.1, 0],
    summaryLine: 'Uncropped Kali Linux banner & overview',
  },
  {
    id: 'front-camera',
    layerOrder: 2,
    partLabel: 'Front Camera',
    sectionLabel: 'About',
    to: '/about',
    assembledZ: 0.16,
    explodedZ: 0.94,
    explodedOffset: [-0.26, 0.56, 0.94],
    cameraOffset: [0.03, 0.02, 0.88],
    inspectTargetOffset: [0.02, -0.02, 0.02],
    summaryLine: 'Official Developer Card, avatar & Builder Passport',
  },
  {
    id: 'processor',
    layerOrder: 3,
    partLabel: 'Processor SoC',
    sectionLabel: 'Skills',
    to: '/skills',
    assembledZ: 0.03,
    explodedZ: 0.36,
    explodedOffset: [0, 0.04, 0.36],
    cameraOffset: [0.06, 0.38, 2.68],
    inspectTargetOffset: [0, 0, 0.04],
    summaryLine: 'Motherboard silicon chips & technical stack',
  },
  {
    id: 'toolbox-tray',
    layerOrder: 4,
    partLabel: 'Toolbox Tray',
    sectionLabel: 'Services',
    to: '/services',
    assembledZ: -0.05,
    explodedZ: -0.14,
    explodedOffset: [-0.36, -0.12, -0.14],
    cameraOffset: [0.06, 0.38, 2.74],
    inspectTargetOffset: [0, 0, 0.04],
    summaryLine: 'Android tinkering, automation & web advisory',
  },
  {
    id: 'memory-modules',
    layerOrder: 5,
    partLabel: 'Memory Modules',
    sectionLabel: 'Projects',
    to: '/projects',
    assembledZ: 0.01,
    explodedZ: -0.62,
    explodedOffset: [0.22, -0.2, -0.62],
    cameraOffset: [0.08, 0.34, 2.15],
    inspectTargetOffset: [0, 0, 0.06],
    summaryLine: 'Dedicated memory banks for 6 repositories',
  },
  {
    id: 'trophy-sticker',
    layerOrder: 6,
    partLabel: 'Trophy Sticker',
    sectionLabel: 'Hackathons',
    to: '/hackathons',
    assembledZ: -0.18,
    explodedZ: -1.16,
    explodedOffset: [0, 0, -1.16],
    cameraOffset: [0.24, 0.14, -2.68],
    inspectTargetOffset: [0, -0.08, -0.05],
    summaryLine: 'Rear cover emblem for global hackathons',
  },
  {
    id: 'antenna',
    layerOrder: 7,
    partLabel: 'Copper Antenna',
    sectionLabel: 'Contact',
    to: '/contact',
    assembledZ: -0.1,
    explodedZ: -0.78,
    explodedOffset: [0.56, 0.08, -0.78],
    cameraOffset: [0.04, 0.24, 2.52],
    inspectTargetOffset: [0, 0, 0],
    summaryLine: 'Direct signal channels & vCard export',
  },
] as const;

export function getTeardownPartById(id: TeardownPartId): TeardownPartSpec {
  const found = TEARDOWN_PARTS.find((part) => part.id === id);
  return found ?? TEARDOWN_PARTS[0];
}

export function getTeardownPartByRoute(pathname: string): TeardownPartSpec {
  if (pathname.startsWith('/projects')) {
    return getTeardownPartById('memory-modules');
  }
  const exact = TEARDOWN_PARTS.find((part) => part.to === pathname);
  return exact ?? getTeardownPartById('screen');
}

export function interpolateLayerPosition(
  part: TeardownPartSpec,
  explodeProgress: number
): Vec3Tuple {
  const t = Math.max(0, Math.min(1, explodeProgress));
  const x = part.explodedOffset[0] * t;
  const y = part.explodedOffset[1] * t;
  const z = part.assembledZ + (part.explodedZ - part.assembledZ) * t;
  return [x, y, z];
}

export function getTransitionMode(
  fromId: TeardownPartId,
  toId: TeardownPartId
): TransitionMode {
  if (fromId === toId) return 'idle';
  if (toId === 'screen') return 'reassemble';
  if (fromId === 'screen') return 'dive';
  return 'trace';
}

export function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Computes deterministic 3-point copper trace anchor coordinates connecting two
 * exploded smartphone parts, giving an arched signal path between layers.
 */
export function buildCopperTracePoints(
  fromId: TeardownPartId,
  toId: TeardownPartId
): readonly [Vec3Tuple, Vec3Tuple, Vec3Tuple] {
  const a = interpolateLayerPosition(getTeardownPartById(fromId), 1);
  const b = interpolateLayerPosition(getTeardownPartById(toId), 1);
  const midX = (a[0] + b[0]) * 0.5 + (a[0] <= b[0] ? 0.35 : -0.35);
  const midY = (a[1] + b[1]) * 0.5 + 0.24;
  const midZ = (a[2] + b[2]) * 0.5;
  return [a, [midX, midY, midZ], b];
}

export function computeCardTilt(
  normalizedX: number,
  normalizedY: number,
  maxDegrees = 6
): { rotateX: number; rotateY: number } {
  const cx = Math.max(-0.5, Math.min(0.5, normalizedX));
  const cy = Math.max(-0.5, Math.min(0.5, normalizedY));
  return {
    rotateX: Number((-cy * 2 * maxDegrees).toFixed(2)) || 0,
    rotateY: Number((cx * 2 * maxDegrees).toFixed(2)) || 0,
  };
}

export function computeParallaxOffset(
  normalizedX: number,
  normalizedY: number,
  maxAmplitude = 0.22
): { x: number; y: number } {
  const cx = Math.max(-1, Math.min(1, normalizedX));
  const cy = Math.max(-1, Math.min(1, normalizedY));
  return {
    x: Number((cx * maxAmplitude).toFixed(4)) || 0,
    y: Number((-cy * maxAmplitude * 0.7).toFixed(4)) || 0,
  };
}
