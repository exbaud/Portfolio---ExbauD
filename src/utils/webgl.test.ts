import test from 'node:test';
import assert from 'node:assert/strict';
import { isSoftwareWebGLRenderer } from './webgl';

test('isSoftwareWebGLRenderer identifies software renderers accurately', () => {
  assert.equal(
    isSoftwareWebGLRenderer('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))'),
    true
  );
  assert.equal(isSoftwareWebGLRenderer('llvmpipe (LLVM 15.0.7, 256 bits)'), true);
  assert.equal(isSoftwareWebGLRenderer('Microsoft Basic Render Driver'), true);
  assert.equal(isSoftwareWebGLRenderer('ANGLE (ARM, Mali-G68 MC4, OpenGL ES 3.2)'), false);
  assert.equal(isSoftwareWebGLRenderer('Apple M2 GPU'), false);
});
