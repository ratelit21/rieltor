export type LivePhase = 'assets' | 'render';
export interface LiveMountOptions {
  canvas: HTMLCanvasElement;
  slider: HTMLInputElement;
  play: HTMLButtonElement;
  day: HTMLButtonElement;
  closer: HTMLButtonElement;
  farther: HTMLButtonElement;
  orientation: HTMLElement;
  clock: HTMLOutputElement;
  period: HTMLElement;
  reset: HTMLButtonElement;
  modelUrl: string;
  furnitureUrl: string;
  signal?: AbortSignal;
  onPhase: (phase: LivePhase) => void;
  onReady: () => void;
  onError: (error: unknown) => void;
}
export interface LiveSceneHandle { ready: Promise<boolean>; dispose: () => void; }
export function mountLiveScene(options: LiveMountOptions): LiveSceneHandle;
