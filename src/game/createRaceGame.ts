import type { InputAdapter } from '../input/types';

export type RaceMode = 'quick-race' | 'time-trial';
export type QualityPreset = 'low' | 'high';

export interface RaceGameOptions {
  /** Initial input source (keyboard, touch, or future remote phone adapter). */
  input?: InputAdapter;
  mode?: RaceMode;
  playerVehicleId?: string;
  aiVehicleIds?: string[];
  quality?: QualityPreset;
}

export interface RaceGameHandle {
  start(): void;
  pause(): void;
  resume(): void;
  restart(): void;
  setInputAdapter(adapter: InputAdapter): void;
  dispose(): void;
}

/**
 * Public race game factory preserved as the integration seam for keyboard,
 * touch, and future remote phone controllers.
 * Full track, garage, and race loop land in Phases 4–5.
 */
export function createRaceGame(container: HTMLElement, options: RaceGameOptions = {}): RaceGameHandle {
  let activeInput: InputAdapter | undefined = options.input;
  let disposed = false;

  const ensureActive = (): boolean => !disposed;

  return {
    start() {
      if (!ensureActive()) return;
      container.dataset.gameState = 'ready';
    },
    pause() {
      if (!ensureActive()) return;
      container.dataset.gameState = 'paused';
    },
    resume() {
      if (!ensureActive()) return;
      container.dataset.gameState = 'running';
    },
    restart() {
      if (!ensureActive()) return;
      activeInput?.reset?.();
      container.dataset.gameState = 'running';
    },
    setInputAdapter(adapter: InputAdapter) {
      if (!ensureActive()) return;
      activeInput = adapter;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      activeInput?.dispose?.();
      delete container.dataset.gameState;
    },
  };
}
