import type { Game } from '../game';
import { useGame } from './useGame';

const noFocus = (e: MouseEvent) => e.preventDefault();

const CARE_TOOLS = [
  { id: 'water', label: 'Water', title: 'Water tool: drag over plants to order watering (Esc or right-click to stop)' },
  { id: 'harvest', label: 'Harvest', title: 'Harvest tool: drag over ripe plants to order a harvest (Esc or right-click to stop)' },
  { id: 'clear', label: 'Clear', title: 'Clear tool: drag over spent or dead plants to clear them (Esc or right-click to stop)' },
] as const;

/** Bottom bar: build tools and the jobs panel toggle. */
export function Toolbar({ game }: { game: Game }) {
  const tool = useGame(game, (g) => g.tool);
  const jobsOpen = useGame(game, (g) => g.jobsOpen);
  const bookOpen = useGame(game, (g) => g.bookOpen);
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
      {CARE_TOOLS.map(({ id, label, title }) => (
        <button
          key={id}
          class={tool === id ? 'active' : ''}
          aria-pressed={tool === id}
          title={title}
          onMouseDown={noFocus}
          onClick={() => game.setTool(tool === id ? 'select' : id)}
        >
          {label}
        </button>
      ))}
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
      <button
        class={bookOpen ? 'active' : ''}
        aria-pressed={bookOpen}
        title="Knowledge book (B)"
        onMouseDown={noFocus}
        onClick={() => game.toggleBook()}
      >
        Book
      </button>
    </div>
  );
}
