import { isNight } from './clock';
import type { GameState } from './state';
import { applyCommands, step, type SimEvent } from './step';

/** Real milliseconds per in-game minute at 1× during the day: 16 h (960 min) in 240 s. */
export const DAY_MS_PER_STEP = 250;
/** Nights run this many times faster than daytime (8 h ≈ 2.4 s at 1×). */
export const NIGHT_MULTIPLIER = 50;
/** Upper bound on steps per frame, so one slow frame can't freeze the game catching up. */
export const MAX_STEPS_PER_FRAME = 200;

export function msPerStep(state: GameState): number {
  const night = isNight(state.clock.minute) ? NIGHT_MULTIPLIER : 1;
  return DAY_MS_PER_STEP / (state.clock.speed * night);
}

/**
 * Fixed-step driver. Feed it real elapsed time per frame; it runs whole sim steps.
 * Step cost depends on current speed and time of day, so a speed change or nightfall
 * takes effect from the very next step even within one frame.
 */
export class SimLoop {
  private accumulator = 0;

  constructor(
    readonly state: GameState,
    private readonly onEvent: (event: SimEvent) => void = () => {},
    private readonly onStep: (state: GameState) => void = () => {},
  ) {}

  /** Runs as many steps as `realMs` pays for. Returns the number of steps run. */
  frame(realMs: number): number {
    const { state } = this;
    // Commands must apply even while paused (otherwise nothing could unpause).
    for (const event of applyCommands(state)) this.onEvent(event);
    if (state.clock.paused) {
      this.accumulator = 0;
      return 0;
    }

    this.accumulator += realMs;
    let steps = 0;
    while (this.accumulator >= msPerStep(state)) {
      if (steps >= MAX_STEPS_PER_FRAME) {
        this.accumulator = 0; // drop the backlog
        break;
      }
      this.accumulator -= msPerStep(state);
      for (const event of step(state)) this.onEvent(event);
      this.onStep(state);
      steps++;
      if (state.clock.paused) {
        this.accumulator = 0;
        break;
      }
    }
    return steps;
  }

  /** Fraction (0..1) of the way to the next step, for render interpolation. */
  get alpha(): number {
    if (this.state.clock.paused) return 0;
    return Math.min(1, this.accumulator / msPerStep(this.state));
  }
}
