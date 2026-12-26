import type { InputAdapter, RaceInputState } from './types';

export function createKeyboardInputAdapter(): InputAdapter {
  const keys = new Set<string>();
  let restartQueued = false;
  let pauseQueued = false;

  const onKeyDown = (e: KeyboardEvent): void => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!keys.has(e.code)) {
      if (e.code === 'KeyR') restartQueued = true;
      if (e.code === 'Escape' || e.code === 'KeyP') pauseQueued = true;
    }
    keys.add(e.code);
  };

  const onKeyUp = (e: KeyboardEvent): void => {
    keys.delete(e.code);
  };

  const onBlur = (): void => {
    keys.clear();
  };

  window.addEventListener('keydown', onKeyDown, { passive: false });
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  return {
    id: 'keyboard',
    read(): RaceInputState {
      const left = keys.has('ArrowLeft') || keys.has('KeyA');
      const right = keys.has('ArrowRight') || keys.has('KeyD');
      const up = keys.has('ArrowUp') || keys.has('KeyW');
      const down = keys.has('ArrowDown') || keys.has('KeyS');
      const handbrake = keys.has('Space');

      const state: RaceInputState = {
        steer: (right ? 1 : 0) - (left ? 1 : 0),
        throttle: up ? 1 : 0,
        brake: down ? 1 : 0,
        handbrake,
        pause: pauseQueued,
        restart: restartQueued,
      };
      pauseQueued = false;
      restartQueued = false;
      return state;
    },
    reset(): void {
      keys.clear();
      restartQueued = false;
      pauseQueued = false;
    },
    dispose(): void {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    },
  };
}
