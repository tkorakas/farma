import { useState } from 'preact/hooks';
import type { Game } from '../game';
import { PLANTS, type SpeciesId } from '../plants';
import { PLANT_ART } from '../plants/art';
import { KNOWLEDGE } from '../plants/knowledge';
import { gameFacts, ripeArt, searchPlants } from './knowledge';
import { useGame } from './useGame';

const noFocus = (e: MouseEvent) => e.preventDefault();
const ART_SCALE = 3;

function PlantArt({ id }: { id: SpeciesId }) {
  const crop = ripeArt(PLANT_ART[id]);
  if (!crop) return null;
  return (
    <div
      class="book-art"
      role="img"
      aria-label={`${PLANTS[id].name}, ripe`}
      style={{
        width: `${crop.w * ART_SCALE}px`,
        height: `${crop.h * ART_SCALE}px`,
        backgroundImage: `url(${crop.url})`,
        backgroundSize: `${crop.sheetW * ART_SCALE}px ${crop.sheetH * ART_SCALE}px`,
        backgroundPosition: `-${crop.x * ART_SCALE}px -${crop.y * ART_SCALE}px`,
      }}
    />
  );
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function Entry({ id }: { id: SpeciesId }) {
  const species = PLANTS[id];
  const k = KNOWLEDGE[id];
  const facts = gameFacts(species);
  return (
    <article class="book-entry">
      <div class="book-head">
        <PlantArt id={id} />
        <div>
          <h3>{species.name}</h3>
          <div class="muted">
            <i>{k.botanicalName}</i> · {k.family}
          </div>
        </div>
      </div>
      <p>{k.description}</p>

      <h4>In this game</h4>
      <ul class="book-facts">
        <li>Ripe after {plural(facts.daysToRipe, 'day')}</li>
        <li>Needs water every {plural(facts.waterEveryDays, 'day')}</li>
        <li>Gives {plural(facts.harvests, 'harvest')}</li>
      </ul>

      <h4>Growing</h4>
      <dl>
        <dt>Sun</dt>
        <dd>{k.growing.sun}</dd>
        <dt>Soil</dt>
        <dd>{k.growing.soil}</dd>
        <dt>Water</dt>
        <dd>{k.growing.water}</dd>
      </dl>

      <h4>Pests and diseases</h4>
      <ul>
        {k.pestsAndDiseases.map((p) => (
          <li key={p.name}>
            <strong>{p.name}.</strong> {p.note}
          </li>
        ))}
      </ul>

      <h4>Harvest and storage</h4>
      <p>{k.harvestAndStorage}</p>

      <h4>Companion plants</h4>
      <p>
        {k.companions.good.length > 0 && (
          <>
            <strong>Good with:</strong> {k.companions.good.join(', ')}.{' '}
          </>
        )}
        {k.companions.avoid.length > 0 && (
          <>
            <strong>Keep apart from:</strong> {k.companions.avoid.join(', ')}.
          </>
        )}
      </p>

      <h4>Sources</h4>
      <ul class="book-sources">
        {k.sources.map((s) => (
          <li key={s.url}>
            <a href={s.url} target="_blank" rel="noopener noreferrer">
              {s.name}
            </a>
          </li>
        ))}
      </ul>
    </article>
  );
}

/** The knowledge book: every plant in the game, searchable, with real-world facts. A window; the game keeps running. */
export function KnowledgeBook({ game }: { game: Game }) {
  const open = useGame(game, (g) => g.bookOpen);
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<SpeciesId | null>(null);
  if (!open) return null;

  const found = searchPlants(query);
  const shown = picked && found.includes(picked) ? picked : (found[0] ?? null);

  return (
    <div class="panel book-panel" role="dialog" aria-label="Knowledge book">
      <header>
        <h2>Knowledge book</h2>
        <button class="close" title="Close (B or Esc)" onMouseDown={noFocus} onClick={() => game.toggleBook()}>
          ×
        </button>
      </header>
      <div class="book-body">
        <nav class="book-list">
          <input
            type="search"
            placeholder="Search plants"
            aria-label="Search plants"
            value={query}
            autoFocus
            onInput={(e) => setQuery(e.currentTarget.value)}
          />
          {found.length === 0 && <p class="muted">No plants found.</p>}
          <ul>
            {found.map((id) => (
              <li key={id}>
                <button class={id === shown ? 'active' : ''} aria-pressed={id === shown} onClick={() => setPicked(id)}>
                  {PLANTS[id].name}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        {shown && <Entry id={shown} />}
      </div>
    </div>
  );
}
