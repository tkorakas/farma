import type { Game } from '../../game';

const noFocus = (e: MouseEvent) => e.preventDefault();

/** Dev-only plant tools, until care orders exist: water everything, age every plant a day. */
export function PlantsSection({ game }: { game: Game }) {
  return (
    <div class="debug-plants">
      <div class="row">
        <button onMouseDown={noFocus} onClick={() => game.send({ type: 'debugWaterAll' })}>
          Water all
        </button>
        <button onMouseDown={noFocus} onClick={() => game.send({ type: 'debugGrowDay' })}>
          Grow +1 day
        </button>
      </div>
    </div>
  );
}
