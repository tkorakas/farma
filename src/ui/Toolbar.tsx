import type { Game } from '../game';
import { useGame } from './useGame';

const noFocus = (e: MouseEvent) => e.preventDefault();

/** Bottom bar: build tools and the jobs panel toggle. */
export function Toolbar({ game }: { game: Game }) {
  const tool = useGame(game, (g) => g.tool);
  const jobsOpen = useGame(game, (g) => g.jobsOpen);
  const jobCount = useGame(game, (g) => g.state.jobs.length);

  return (
    <div class="panel toolbar" role="toolbar" aria-label="Tools">
      <button
        class={tool === 'bed' ? 'active' : ''}
        aria-pressed={tool === 'bed'}
        title="Bed tool: drag to mark out a bed (Esc or right-click to stop)"
        onMouseDown={noFocus}
        onClick={() => game.setTool(tool === 'bed' ? 'select' : 'bed')}
      >
        Bed
      </button>
      <span class="divider" />
      <button title="Game menu: save, load, new game" onMouseDown={noFocus} onClick={() => game.setMenuOpen(true)}>
        Menu
      </button>
      <button
        class={jobsOpen ? 'active' : ''}
        aria-pressed={jobsOpen}
        title="Jobs (J)"
        onMouseDown={noFocus}
        onClick={() => game.toggleJobs()}
      >
        Jobs ({jobCount})
      </button>
    </div>
  );
}
