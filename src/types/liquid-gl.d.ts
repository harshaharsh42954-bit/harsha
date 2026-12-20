declare module 'liquid-gl' {
  export interface LiquidGLCallbacks {
    init?: (instance: LiquidGLInstance) => void;
    dragstart?: (instance: LiquidGLInstance, info: { x: number; y: number }) => void;
    drag?: (instance: LiquidGLInstance, info: { x: number; y: number }) => void;
    dragend?: (instance: LiquidGLInstance, info: { x: number; y: number }) => void;
  }

  export interface LiquidGLOptions {
    target: string;
    snapshot?: string;
    resolution?: number;
    engine?: 'auto' | 'webgpu' | 'webgl2' | 'webgl';
    zIndex?: number;
    content?: string | boolean;
    refraction?: number;
    aberration?: number;
    bevelDepth?: number;
    bevelWidth?: number;
    frost?: number;
    shadow?: boolean;
    specular?: boolean;
    reveal?: 'none' | 'fade';
    tilt?: boolean;
    tiltFactor?: number;
    tiltEase?: number;
    draggable?: boolean;
    interaction?: 'none' | 'fluid';
    interactionStrength?: number;
    interactionRadius?: number;
    interactionViscosity?: number;
    magnify?: number;
    tint?: string | null;
    helper?: boolean;
    on?: LiquidGLCallbacks;
  }

  export interface LiquidGLInstance {
    destroy: () => void;
    setTint?: (color: string | null) => void;
    setDraggable?: (draggable: boolean) => void;
  }

  export type LiquidGLLens = LiquidGLInstance;

  export interface LiquidGLFunction {
    (options: LiquidGLOptions): LiquidGLInstance;
    registerDynamic?: (elements: string | Element[] | NodeListOf<Element>) => void;
    syncWith?: (config?: Record<string, unknown>) => { lenis?: unknown; locomotiveScroll?: unknown } | undefined;
  }

  const liquidGL: LiquidGLFunction;
  export default liquidGL;
}
