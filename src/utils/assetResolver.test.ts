import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveAssetsFromGlob } from './assetResolver';

test('resolveAssetsFromGlob returns empty object when no assets exist', () => {
  const result = resolveAssetsFromGlob({});
  assert.deepEqual(result, {});
});

test('resolveAssetsFromGlob matches banner, avatar, and badge case-insensitively', () => {
  const result = resolveAssetsFromGlob({
    '../assets/Banner.PNG': '/assets/Banner-123.png',
    '../assets/avatar.webp': '/assets/avatar-456.webp',
    '../assets/badge.jpeg': '/assets/badge-789.jpeg',
    '../assets/unrelated.jpg': '/assets/unrelated.jpg',
    '../assets/notes.txt': '/assets/notes.txt',
  });

  assert.deepEqual(result, {
    banner: '/assets/Banner-123.png',
    avatar: '/assets/avatar-456.webp',
    badge: '/assets/badge-789.jpeg',
  });
});
