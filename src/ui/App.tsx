import type { Game } from '../game';
import { JobsPanel } from './JobsPanel';
import { TilePanel } from './TilePanel';
import { Toolbar } from './Toolbar';
import { TopBar } from './TopBar';

export function App({ game }: { game: Game }) {
  return (
    <>
      <TopBar game={game} />
      <TilePanel game={game} />
      <JobsPanel game={game} />
      <Toolbar game={game} />
    </>
  );
}
