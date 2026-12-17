import type { Game } from '../game';
import { JobsPanel } from './JobsPanel';
import { QuickBar } from './QuickBar';
import { StorageWindow } from './StorageWindow';
import { TilePanel } from './TilePanel';
import { Toolbar } from './Toolbar';
import { TopBar } from './TopBar';

export function App({ game }: { game: Game }) {
  return (
    <>
      <TopBar game={game} />
      <TilePanel game={game} />
      <JobsPanel game={game} />
      <StorageWindow game={game} />
      <Toolbar game={game} />
      <QuickBar game={game} />
    </>
  );
}
