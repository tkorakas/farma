import { useState } from 'preact/hooks';
import type { Game } from '../../game';
import { useGame } from '../useGame';
import { DEBUG_SECTIONS } from './sections';

const noFocus = (e: MouseEvent) => e.preventDefault();

export default function DebugPanel({ game }: { game: Game }) {
  const open = useGame(game, (g) => g.debugOpen);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  if (!open) return null;

  return (
    <div class="panel debug-panel" role="dialog" aria-label="Debug panel">
      <header>
        <h2>Debug</h2>
        <button class="close" title="Close (`)" onMouseDown={noFocus} onClick={() => game.toggleDebug()}>
          ×
        </button>
      </header>
      {DEBUG_SECTIONS.map(({ id, title, Component }) => {
        const isCollapsed = !!collapsed[id];
        return (
          <section key={id} class="debug-section">
            <button
              class="debug-section-title"
              aria-expanded={!isCollapsed}
              onMouseDown={noFocus}
              onClick={() => setCollapsed({ ...collapsed, [id]: !isCollapsed })}
            >
              {isCollapsed ? '▸' : '▾'} {title}
            </button>
            {!isCollapsed && (
              <div class="debug-section-body">
                <Component game={game} />
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
