import type { Game } from '../game';
import { bedTileIndex } from '../sim/beds';
import { jobForTarget, jobProgress, type PlantDetails } from '../sim/jobs';
import { plantJobFor } from '../sim/planting';
import { PLANTS } from '../plants';
import { BED_STATE_NAMES, getStructureAt, getTerrain, STRUCTURE_NAMES, TERRAIN_NAMES } from '../sim/map';
import { ITEMS } from '../sim/items';
import { removeBedLabel } from './bedRemoval';
import { careActions } from './careActions';
import { jobStatus } from './jobInfo';
import { plantInfo } from './plantInfo';
import { useGame } from './useGame';

const noFocus = (e: MouseEvent) => e.preventDefault();

/** What the selected bed tile holds: "Empty", "Planting ordered: Wheat" or "Wheat|Sprout|23|Growing". "" off a dug bed. */
function cropText(game: Game): string {
  if (!game.selected) return '';
  const { x, y } = game.selected;
  const bed = getStructureAt(game.state.map, x, y);
  if (bed?.kind !== 'bed' || bed.bed !== 'dug') return '';
  const i = bedTileIndex(bed, x, y);
  const planted = bed.crops?.[i];
  if (planted) {
    const info = plantInfo(planted, game.state.tick);
    return `${info.species}|${info.stage}|${info.progress}|${info.status}`;
  }
  const job = plantJobFor(game.state, bed.id, i);
  if (job) {
    const species = ITEMS[(job.details as PlantDetails).item].seedSpecies;
    return `Planting ordered${species ? `: ${PLANTS[species].name}` : ''}`;
  }
  return 'Empty';
}

/** Everything the panel shows, as one string, so it re-renders only when that changes. */
function panelKey(game: Game): string {
  if (!game.selected) return '';
  const { x, y } = game.selected;
  const s = getStructureAt(game.state.map, x, y);
  const job = s?.kind === 'bed' ? jobForTarget(game.state, 'dig', s.id) : null;
  const jobKey = job ? `${jobStatus(game.state, job)}|${Math.floor(jobProgress(game.state, job) * 100)}` : '';
  const confirm = s?.kind === 'bed' && game.removeConfirm === s.id ? removeBedLabel(s, true) : '';
  return `${x},${y}|${s?.id ?? ''}|${s?.bed ?? ''}|${jobKey}|${cropText(game)}|${careActions(game.state, game.selected)?.label ?? ''}|${confirm}`;
}

export function TilePanel({ game }: { game: Game }) {
  const key = useGame(game, panelKey);
  if (!key || !game.selected) return null;

  const { x, y } = game.selected;
  const { state } = game;
  const structure = getStructureAt(state.map, x, y);
  const bed = structure?.kind === 'bed' ? structure : null;
  const crop = cropText(game);
  const planted = bed && bed.bed === 'dug' ? bed.crops?.[bedTileIndex(bed, x, y)] : null;
  const plant = planted ? plantInfo(planted, state.tick) : null;
  const care = careActions(state, { x, y });
  const digJob = bed ? jobForTarget(state, 'dig', bed.id) : null;

  return (
    <div class="panel tile-panel" role="dialog" aria-label="Tile info">
      <header>
        <h2>Tile ({x}, {y})</h2>
        <button class="close" title="Close (Esc)" onMouseDown={noFocus} onClick={() => game.select(null)}>
          ×
        </button>
      </header>
      <dl>
        <dt>Terrain</dt>
        <dd>{TERRAIN_NAMES[getTerrain(state.map, x, y)]}</dd>
        <dt>Structure</dt>
        <dd>{structure ? STRUCTURE_NAMES[structure.kind] : 'None'}</dd>
        {bed && (
          <>
            <dt>Size</dt>
            <dd>
              {bed.w}×{bed.h}
            </dd>
            <dt>State</dt>
            <dd>{BED_STATE_NAMES[bed.bed ?? 'untilled']}</dd>
            {plant ? (
              <>
                <dt>Plant</dt>
                <dd>{plant.species}</dd>
                <dt>Stage</dt>
                <dd>
                  {plant.stage}
                  {plant.stage !== 'Dead' ? ` · ${plant.progress}%` : ''}
                </dd>
                <dt>Status</dt>
                <dd>{plant.status}</dd>
              </>
            ) : (
              crop && (
                <>
                  <dt>Crop</dt>
                  <dd>{crop}</dd>
                </>
              )
            )}
          </>
        )}
      </dl>
      {bed && digJob && (
        <p class="job-status">
          Dig: {jobStatus(state, digJob)}
          {digJob.workDone > 0 ? ` · ${Math.floor(jobProgress(state, digJob) * 100)}%` : ''}
        </p>
      )}
      {care && (
        <button class="action" onMouseDown={noFocus} onClick={() => game.send(care.command)}>
          {care.label}
        </button>
      )}
      {bed && !digJob && bed.bed === 'untilled' && (
        <button class="action" onMouseDown={noFocus} onClick={() => game.send({ type: 'orderDig', bedId: bed.id })}>
          Dig
        </button>
      )}
      {bed && (
        <button
          class={`action remove${game.removeConfirm === bed.id ? ' confirm' : ''}`}
          onMouseDown={noFocus}
          onClick={() => game.pressRemoveBed(bed.id)}
        >
          {removeBedLabel(bed, game.removeConfirm === bed.id)}
        </button>
      )}
    </div>
  );
}
