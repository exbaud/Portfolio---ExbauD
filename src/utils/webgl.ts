export function isSoftwareWebGLRenderer(rendererString: string): boolean {
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererString);
}

export type WebGLProbeResult = {
  supported: boolean;
  isSoftwareGl: boolean;
  renderer: string;
};

export function probeWebGLCapability(): WebGLProbeResult {
  if (typeof document === 'undefined') {
    return { supported: false, isSoftwareGl: true, renderer: 'none' };
  }

  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
    if (!gl) {
      return { supported: false, isSoftwareGl: true, renderer: 'none' };
    }

    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const renderer = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();

    return {
      supported: true,
      isSoftwareGl: isSoftwareWebGLRenderer(renderer),
      renderer,
    };
  } catch {
    return { supported: false, isSoftwareGl: true, renderer: 'none' };
  }
}
