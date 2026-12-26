export interface RaceInputState {
  /** Steering in [-1, 1]: negative = left, positive = right. */
  steer: number;
  /** Throttle in [0, 1]. */
  throttle: number;
  /** Brake / reverse in [0, 1]. */
  brake: number;
  /** Optional handbrake trigger. */
  handbrake?: boolean;
  /** Optional pause toggle edge or held flag. */
  pause?: boolean;
  /** Optional quick reset/restart trigger. */
  restart?: boolean;
}

/**
 * Pluggable control source so keyboard, touch, and future remote phone
 * controllers can all drive the race game without changing game logic.
 */
export interface InputAdapter {
  readonly id: string;
  read(): RaceInputState;
  reset?(): void;
  dispose?(): void;
}
