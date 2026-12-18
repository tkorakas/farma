import type { Game } from '../game';
import { useGame } from './useGame';

/** The `W×H` size of the bed being dragged, just above the preview's top-right corner. */
export function BedSizeLabel({ game }: { game: Game }) {
  // Position and text as one string, so it re-renders only when something visible changes.
  const key = useGame(game, (g) => {
    const label = g.bedPreviewLabel();
    return label ? `${Math.round(label.x)}|${Math.round(label.y)}|${label.text}` : '';
  });
  if (!key) return null;
  const [x, y, text] = key.split('|');
  return (
    <div class="bed-size" aria-hidden="true" style={{ left: `${x}px`, top: `${y}px` }}>
      {text}
    </div>
  );
}
