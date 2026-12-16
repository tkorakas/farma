import { useEffect, useState } from 'preact/hooks';
import type { Game } from '../game';

/**
 * Reads a value from the game and re-renders only when it changes.
 * Selectors should return primitives (or stable references) so equal values skip rendering.
 */
export function useGame<T>(game: Game, select: (game: Game) => T): T {
  const [value, setValue] = useState(() => select(game));
  useEffect(() => game.subscribe(() => setValue(select(game))), [game]);
  return value;
}
