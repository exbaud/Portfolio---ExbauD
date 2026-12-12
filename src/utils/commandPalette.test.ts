import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCommandPaletteItems, filterCommands } from './commandPalette';
import { portfolioData } from '../data/portfolio';

test('buildCommandPaletteItems includes multi-page navigation, copy actions, vcf, and project routes', () => {
  const items = buildCommandPaletteItems(portfolioData);

  const navProjects = items.find((i) => i.id === 'nav-projects');
  assert.ok(navProjects);
  assert.deepEqual(navProjects.action, { type: 'navigate', to: '/projects' });

  const algoItem = items.find((i) => i.id === 'project-algostrict');
  assert.ok(algoItem);
  assert.deepEqual(algoItem.action, { type: 'navigate', to: '/projects/algostrict' });

  assert.ok(items.some((i) => i.id === 'action-save-vcf'));
  assert.ok(items.some((i) => i.id === 'action-copy-email'));
});

test('filterCommands filters by label, subtitle, or keywords', () => {
  const items = buildCommandPaletteItems(portfolioData);

  const vcfMatches = filterCommands(items, 'vcf');
  assert.ok(vcfMatches.some((i) => i.id === 'action-save-vcf'));

  const algoMatches = filterCommands(items, 'algostrict kotlin');
  assert.equal(algoMatches.length, 1);
  assert.equal(algoMatches[0]?.id, 'project-algostrict');

  const allMatches = filterCommands(items, '   ');
  assert.equal(allMatches.length, items.length);
});
