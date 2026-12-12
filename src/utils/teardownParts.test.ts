import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TEARDOWN_PARTS,
  buildCopperTracePoints,
  computeCardTilt,
  computeParallaxOffset,
  easeInOutCubic,
  getTeardownPartById,
  getTeardownPartByRoute,
  getTransitionMode,
  interpolateLayerPosition,
} from './teardownParts';

test('TEARDOWN_PARTS maps all 7 required smartphone components to their routes', () => {
  assert.equal(TEARDOWN_PARTS.length, 7);
  const routes = TEARDOWN_PARTS.map((p) => p.to);
  assert.deepEqual(routes, [
    '/',
    '/about',
    '/skills',
    '/services',
    '/projects',
    '/hackathons',
    '/contact',
  ]);
});

test('getTeardownPartByRoute resolves project detail sub-routes to memory-modules', () => {
  assert.equal(getTeardownPartByRoute('/projects/algostrict').id, 'memory-modules');
  assert.equal(getTeardownPartByRoute('/unknown-route').id, 'screen');
});

test('interpolateLayerPosition moves cleanly from assembledZ to explodedOffset', () => {
  const screen = getTeardownPartById('screen');
  const assembled = interpolateLayerPosition(screen, 0);
  assert.deepEqual(assembled, [0, 0, screen.assembledZ]);

  const exploded = interpolateLayerPosition(screen, 1);
  assert.deepEqual(exploded, [
    screen.explodedOffset[0],
    screen.explodedOffset[1],
    screen.explodedZ,
  ]);
});

test('getTransitionMode selects dive, trace, or reassemble correctly', () => {
  assert.equal(getTransitionMode('screen', 'processor'), 'dive');
  assert.equal(getTransitionMode('processor', 'memory-modules'), 'trace');
  assert.equal(getTransitionMode('antenna', 'screen'), 'reassemble');
  assert.equal(getTransitionMode('processor', 'processor'), 'idle');
});

test('buildCopperTracePoints generates valid 3-point curve anchors and eases smoothly', () => {
  const pts = buildCopperTracePoints('front-camera', 'memory-modules');
  assert.equal(pts.length, 3);
  assert.equal(easeInOutCubic(0), 0);
  assert.equal(easeInOutCubic(0.5), 0.5);
  assert.equal(easeInOutCubic(1), 1);
});

test('computeCardTilt and computeParallaxOffset clamp safely', () => {
  assert.deepEqual(computeCardTilt(0, 0, 6), { rotateX: 0, rotateY: 0 });
  const maxTilt = computeCardTilt(5, -5, 6);
  assert.deepEqual(maxTilt, { rotateX: 6, rotateY: 6 });

  const clampedParallax = computeParallaxOffset(4, -4, 0.2);
  assert.equal(clampedParallax.x, 0.2);
  assert.equal(clampedParallax.y, 0.14);
});
