import type { InputAdapter, RaceInputState } from './types';

export interface TouchControlHandle {
  adapter: InputAdapter;
  element: HTMLElement;
}

/**
 * Minimal on-screen touch InputAdapter for phones and tablets.
 * Implements the same InputAdapter contract as keyboard and future remote phone controllers.
 */
export function createTouchInputAdapter(): TouchControlHandle {
  const state = {
    left: false,
    right: false,
    throttle: false,
    brake: false,
  };

  const el = document.createElement('div');
  el.className = 'touch-controls';
  el.innerHTML = `
    <div class="touch-cluster touch-left">
      <button type="button" data-act="left" aria-label="Steer Left">◀</button>
      <button type="button" data-act="right" aria-label="Steer Right">▶</button>
    </div>
    <div class="touch-cluster touch-right">
      <button type="button" data-act="brake" aria-label="Brake">■</button>
      <button type="button" data-act="throttle" aria-label="Accelerate">▲</button>
    </div>
  `;

  const cleanups: Array<() => void> = [];
  el.querySelectorAll<HTMLButtonElement>('button[data-act]').forEach((btn) => {
    const act = btn.dataset.act as keyof typeof state;
    const onDown = (e: Event): void => {
      e.preventDefault();
      state[act] = true;
      btn.classList.add('pressed');
    };
    const onUp = (e: Event): void => {
      e.preventDefault();
      state[act] = false;
      btn.classList.remove('pressed');
    };
    btn.addEventListener('pointerdown', onDown);
    btn.addEventListener('pointerup', onUp);
    btn.addEventListener('pointercancel', onUp);
    btn.addEventListener('pointerleave', onUp);
    cleanups.push(() => {
      btn.removeEventListener('pointerdown', onDown);
      btn.removeEventListener('pointerup', onUp);
      btn.removeEventListener('pointercancel', onUp);
      btn.removeEventListener('pointerleave', onUp);
    });
  });

  const adapter: InputAdapter = {
    id: 'touch',
    read(): RaceInputState {
      return {
        steer: (state.right ? 1 : 0) - (state.left ? 1 : 0),
        throttle: state.throttle ? 1 : 0,
        brake: state.brake ? 1 : 0,
      };
    },
    reset(): void {
      state.left = false;
      state.right = false;
      state.throttle = false;
      state.brake = false;
      el.querySelectorAll('.pressed').forEach((n) => n.classList.remove('pressed'));
    },
    dispose(): void {
      for (const fn of cleanups) fn();
      el.remove();
    },
  };

  return { adapter, element: el };
}

/** Combines multiple InputAdapters (e.g., keyboard + touch) seamlessly behind one interface. */
export function combineInputAdapters(adapters: InputAdapter[]): InputAdapter {
  return {
    id: adapters.map((a) => a.id).join('+'),
    read(): RaceInputState {
      let steer = 0;
      let throttle = 0;
      let brake = 0;
      let handbrake = false;
      let pause = false;
      let restart = false;
      for (const a of adapters) {
        const s = a.read();
        steer += s.steer;
        throttle = Math.max(throttle, s.throttle);
        brake = Math.max(brake, s.brake);
        handbrake = handbrake || Boolean(s.handbrake);
        pause = pause || Boolean(s.pause);
        restart = restart || Boolean(s.restart);
      }
      return {
        steer: Math.max(-1, Math.min(1, steer)),
        throttle,
        brake,
        handbrake,
        pause,
        restart,
      };
    },
    reset(): void {
      for (const a of adapters) a.reset?.();
    },
    dispose(): void {
      for (const a of adapters) a.dispose?.();
    },
  };
}
