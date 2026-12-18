import { lazy, Suspense } from 'preact/compat';
import type { Game } from '../game';
import { BedSizeLabel } from './BedSizeLabel';
import { JobsPanel } from './JobsPanel';
import { KnowledgeBook } from './KnowledgeBook';
import { MenuPanel } from './MenuPanel';
import { NoticeView } from './NoticeView';
import { QuickBar } from './QuickBar';
import { StorageWindow } from './StorageWindow';
import { TilePanel } from './TilePanel';
import { Toolbar } from './Toolbar';
import { TopBar } from './TopBar';

// Dev builds only: the constant-false branch lets the bundler drop the panel from production.
const DebugPanel = import.meta.env.DEV ? lazy(() => import('./debug/DebugPanel')) : null;

export function App({ game }: { game: Game }) {
  return (
    <>
      <TopBar game={game} />
      <TilePanel game={game} />
      <JobsPanel game={game} />
      <StorageWindow game={game} />
      <KnowledgeBook game={game} />
      <Toolbar game={game} />
      <QuickBar game={game} />
      <BedSizeLabel game={game} />
      <NoticeView game={game} />
      <MenuPanel game={game} />
      {DebugPanel && (
        <Suspense fallback={null}>
          <DebugPanel game={game} />
        </Suspense>
      )}
    </>
  );
}
