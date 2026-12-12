import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';

type SoftwareGlPacerProps = {
  active: boolean;
  intervalMs?: number;
};

/**
 * Software WebGL (SwiftShader/llvmpipe) render pacer:
 * waits for GPU command completion via fenceSync + flushes, then waits intervalMs
 * before calling invalidate() so CPU rendering never starves the browser main thread.
 */
export function SoftwareGlPacer({ active, intervalMs = 85 }: SoftwareGlPacerProps) {
  const { gl, invalidate } = useThree();

  useEffect(() => {
    if (!active) return;

    let cancelled = false;
    let timerId = 0;

    const scheduleAfterDraw = () => {
      if (cancelled) return;
      const context = gl.getContext() as WebGL2RenderingContext;
      if (typeof context.fenceSync === 'function') {
        const sync = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0);
        context.flush();
        const poll = () => {
          if (cancelled) {
            if (sync) context.deleteSync(sync);
            return;
          }
          const status = sync ? context.getSyncParameter(sync, context.SYNC_STATUS) : context.SIGNALED;
          if (status === context.UNSIGNALED) {
            timerId = window.setTimeout(poll, 8);
          } else {
            if (sync) context.deleteSync(sync);
            timerId = window.setTimeout(() => {
              if (!cancelled) {
                invalidate();
                scheduleAfterDraw();
              }
            }, intervalMs);
          }
        };
        timerId = window.setTimeout(poll, 8);
      } else {
        timerId = window.setTimeout(() => {
          if (!cancelled) {
            invalidate();
            scheduleAfterDraw();
          }
        }, intervalMs);
      }
    };

    invalidate();
    scheduleAfterDraw();

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [active, gl, intervalMs, invalidate]);

  return null;
}
