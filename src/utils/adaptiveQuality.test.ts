import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateQualityStep,
  getClampedPixelRatio,
  getQualityBudget,
} from './adaptiveQuality';

test('getClampedPixelRatio caps pixel ratio at 1.5 on high tier and 1 on software WebGL', () => {
  assert.equal(getClampedPixelRatio(3, 'high', false), 1.5);
  assert.equal(getClampedPixelRatio(2, 'balanced', false), 1.15);
  assert.equal(getClampedPixelRatio(2, 'lite', false), 1);
  assert.equal(getClampedPixelRatio(3, 'high', true), 1);
});

test('evaluateQualityStep steps down quality after two low-FPS windows on GPU', () => {
  const firstDrop = evaluateQualityStep('high', 24, 0, false);
  assert.equal(firstDrop.nextTier, 'high');
  assert.equal(firstDrop.nextLowStreak, 1);
  assert.equal(firstDrop.changed, false);

  const secondDrop = evaluateQualityStep(firstDrop.nextTier, 22, firstDrop.nextLowStreak, false);
  assert.equal(secondDrop.nextTier, 'balanced');
  assert.equal(secondDrop.nextLowStreak, 0);
  assert.equal(secondDrop.changed, true);

  const thirdDrop = evaluateQualityStep('balanced', 25, 1, false);
  assert.equal(thirdDrop.nextTier, 'lite');
  assert.equal(thirdDrop.changed, true);
});

test('evaluateQualityStep never downgrades software WebGL or healthy GPU FPS', () => {
  const softwareOutcome = evaluateQualityStep('high', 11, 4, true);
  assert.equal(softwareOutcome.nextTier, 'high');
  assert.equal(softwareOutcome.changed, false);

  const healthyOutcome = evaluateQualityStep('high', 58, 1, false);
  assert.equal(healthyOutcome.nextTier, 'high');
  assert.equal(healthyOutcome.nextLowStreak, 0);
  assert.equal(healthyOutcome.changed, false);

  assert.equal(getQualityBudget('lite', false).copperSweepEnabled, false);
});
