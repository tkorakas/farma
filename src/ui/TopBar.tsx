import type { Game } from '../game';
import { formatClock, type Speed } from '../sim/clock';
import { useGame } from './useGame';

const SPEEDS: { speed: Speed; label: string; key: string }[] = [
  { speed: 1, label: '1×', key: '1' },
  { speed: 2, label: '2×', key: '2' },
  { speed: 4, label: '4×', key: '3' },
];

/** Keep buttons from taking focus, so Space never "clicks" the last-pressed button. */
const noFocus = (e: MouseEvent) => e.preventDefault();

export function TopBar({ game }: { game: Game }) {
  const time = useGame(game, (g) => formatClock(g.state.clock));
  const paused = useGame(game, (g) => g.state.clock.paused);
  const speed = useGame(game, (g) => g.state.clock.speed);

  return (
    <div class="panel top-bar">
      <span class="clock">{time}</span>
      <div class="speed-buttons" role="group" aria-label="Game speed">
        <button
          class={paused ? 'active' : ''}
          aria-pressed={paused}
          title="Pause (Space)"
          onMouseDown={noFocus}
          onClick={() => game.send({ type: 'togglePause' })}
        >
          ❚❚
        </button>
        {SPEEDS.map((s) => {
          const active = !paused && speed === s.speed;
          return (
            <button
              key={s.speed}
              class={active ? 'active' : paused && speed === s.speed ? 'selected' : ''}
              aria-pressed={active}
              title={`${s.label} speed (${s.key})`}
              onMouseDown={noFocus}
              onClick={() => game.send({ type: 'setSpeed', speed: s.speed })}
            >
              {s.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
