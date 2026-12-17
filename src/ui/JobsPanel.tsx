import type { Game } from '../game';
import { jobRow, type JobRow } from './jobInfo';
import { useGame } from './useGame';

const noFocus = (e: MouseEvent) => e.preventDefault();

export function JobsPanel({ game }: { game: Game }) {
  // Serialized rows: a primitive, so the panel re-renders only when something shown changes.
  const json = useGame(game, (g) => (g.jobsOpen ? JSON.stringify(g.state.jobs.map((j) => jobRow(g.state, j))) : ''));
  if (!json) return null;
  const rows = JSON.parse(json) as JobRow[];

  return (
    <div class="panel jobs-panel" role="dialog" aria-label="Jobs">
      <header>
        <h2>Jobs</h2>
        <button class="close" title="Close (J)" onMouseDown={noFocus} onClick={() => game.toggleJobs()}>
          ×
        </button>
      </header>
      {rows.length === 0 ? (
        <p class="empty">No jobs. Select a bed and press Dig.</p>
      ) : (
        <ol>
          {rows.map((r) => (
            <li key={r.id}>
              <div class="job-main">
                <strong>{r.type}</strong> <span class="muted">{r.target}</span>
                {r.detail && <div>{r.detail}</div>}
                <div class={r.status.startsWith('Waiting') ? 'status warn' : 'status'}>
                  {r.status}
                  {r.percent > 0 ? ` · ${r.percent}%` : ''}
                </div>
              </div>
              <button
                class="cancel"
                title="Cancel job"
                onMouseDown={noFocus}
                onClick={() => game.send({ type: 'cancelJob', jobId: r.id })}
              >
                Cancel
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
