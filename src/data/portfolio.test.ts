import test from 'node:test';
import assert from 'node:assert/strict';
import { portfolioData } from './portfolio';

test('portfolioData enforces content and structural invariants', () => {
  assert.equal(portfolioData.identity.slogan, 'I want to go into politics!');
  assert.equal(portfolioData.servicesSection.items.length, 10);
  assert.equal(portfolioData.hackathonsSection.items.length, 3);
  assert.equal(portfolioData.projectsSection.items.length, 6);

  const featured = portfolioData.projectsSection.items.filter((p) => p.featured);
  assert.equal(featured.length, 2);
  assert.equal(featured[0]?.id, 'algostrict');
  assert.equal(featured[1]?.id, 'ultra-agent');

  const serialized = JSON.stringify(portfolioData);
  assert.equal(
    /Built via VibeCoding/i.test(serialized),
    false,
    'Portfolio data must never contain a "Built via VibeCoding" label'
  );
});
