import type { Game } from '../game';
import { usedSlots } from '../sim/inventory';
import { ITEMS } from '../sim/items';
import { getStructureAt } from '../sim/map';
import { reservedInSlot } from '../sim/transfers';
import { useGame } from './useGame';

const noFocus = (e: MouseEvent) => e.preventDefault();

interface SlotView {
  item: keyof typeof ITEMS | null;
  qty: number;
  reserved: number;
}

/** Everything the window shows, as one string, so it re-renders only when that changes. */
function windowKey(game: Game): string {
  if (!game.selected) return '';
  const s = getStructureAt(game.state.map, game.selected.x, game.selected.y);
  if (!s?.inventory) return '';
  const slots: SlotView[] = s.inventory.slots.map((st, i) => ({
    item: st?.item ?? null,
    qty: st?.qty ?? 0,
    reserved: st ? reservedInSlot(game.state, i) : 0,
  }));
  return JSON.stringify({ name: s.kind, used: usedSlots(s.inventory), slots });
}

export function StorageWindow({ game }: { game: Game }) {
  const key = useGame(game, windowKey);
  if (!key) return null;
  const { used, slots } = JSON.parse(key) as { used: number; slots: SlotView[] };

  return (
    <div class="panel storage-window" role="dialog" aria-label="Farmhouse storage">
      <header>
        <h2>
          Farmhouse <span class="count">{used} / {slots.length}</span>
        </h2>
        <button class="close" title="Close (Esc)" onMouseDown={noFocus} onClick={() => game.select(null)}>
          ×
        </button>
      </header>
      <div class="grid">
        {slots.map((s, i) => {
          if (!s.item) return <div key={i} class="slot empty" />;
          const info = ITEMS[s.item];
          return (
            <button
              key={i}
              class={`slot${info.usable ? '' : ' dim'}`}
              disabled={!info.usable}
              title={info.usable ? `Fetch ${info.name}` : `${info.name} (storage only)`}
              onMouseDown={noFocus}
              onClick={() => game.send({ type: 'orderFetch', fromSlot: i })}
            >
              <span>{info.name}</span>
              <span class="qty">{s.qty}</span>
              {s.reserved > 0 && <span class="reserved">{s.reserved} reserved</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
