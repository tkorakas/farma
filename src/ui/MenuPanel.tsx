import { useEffect, useState } from 'preact/hooks';
import type { Game } from '../game';
import type { SaveMeta } from '../persistence/store';
import { useGame } from './useGame';

const noFocus = (e: MouseEvent) => e.preventDefault();

/** The game menu. The game saves itself, so there is only Continue (the one save) and New Game. */
export function MenuPanel({ game }: { game: Game }) {
  const open = useGame(game, (g) => g.menuOpen);
  const message = useGame(game, (g) => g.menuMessage);
  // undefined while reading, null when there is no save.
  const [saved, setSaved] = useState<SaveMeta | null | undefined>(undefined);

  useEffect(() => {
    if (!open) {
      setSaved(undefined);
      return;
    }
    let current = true;
    void game.savedGame().then((meta) => current && setSaved(meta));
    return () => {
      current = false;
    };
  }, [open, message]);

  if (!open) return null;

  return (
    <div class="menu-backdrop">
      <div class="panel menu-panel" role="dialog" aria-label="Game menu">
        <header>
          <h2>Farm</h2>
          <button class="close" title="Close (Esc)" onMouseDown={noFocus} onClick={() => game.setMenuOpen(false)}>
            ×
          </button>
        </header>

        <div class="menu-main">
          <button
            disabled={!saved}
            title={saved ? `Day ${saved.day}, saved ${new Date(saved.savedAt).toLocaleString()}` : 'No saved game yet'}
            onClick={() => void game.load()}
          >
            Continue
          </button>
          <button
            title="Start over. Your saved farm is replaced as soon as you play."
            onClick={() => {
              game.newGame();
              game.setMenuOpen(false);
            }}
          >
            New Game
          </button>
        </div>

        {saved && (
          <p class="menu-saved">
            Saved farm: day {saved.day}, {new Date(saved.savedAt).toLocaleString()}
          </p>
        )}
        <p class="menu-note">The game saves itself as you play.</p>

        {message && (
          <p class="menu-message" role="status">
            {message}
          </p>
        )}
      </div>
    </div>
  );
}
