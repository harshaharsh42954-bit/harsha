import { useEffect } from 'react';
import liquidGL, { type LiquidGLInstance } from 'liquid-gl';

export function useLiquidGL(dependencyKey: string) {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let lens: LiquidGLInstance | null = null;
    let cancelled = false;

    const timer = window.setTimeout(() => {
      if (cancelled) return;
      const targetExists = document.querySelector('.liquidGL');
      if (!targetExists) return;

      try {
        lens = liquidGL({
          target: '.liquidGL',
          snapshot: 'body',
          resolution: 2.0,
          engine: 'auto',
          zIndex: undefined,
          content: undefined,
          refraction: 0.01,
          aberration: 0,
          bevelDepth: 0.08,
          bevelWidth: 0.15,
          frost: 0,
          shadow: true,
          specular: true,
          reveal: 'fade',
          tilt: false,
          tiltFactor: 5,
          tiltEase: 400,
          draggable: false,
          interaction: 'none',
          interactionStrength: 0.5,
          interactionRadius: 0.35,
          interactionViscosity: 0.65,
          magnify: 1,
          tint: null,
          helper: false,
          on: {
            init: () => {},
          },
        });
      } catch {
        // Gracefully fall back to standard CSS surface if WebGPU/WebGL context is unavailable
      }
    }, 120);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (lens && typeof lens.destroy === 'function') {
        try {
          lens.destroy();
        } catch {
          // ignore cleanup errors
        }
      }
    };
  }, [dependencyKey]);
}
