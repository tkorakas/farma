import { useState } from 'preact/hooks';
import type { Game } from '../../game';
import { ITEMS, type ItemType } from '../../sim/items';
import { findStorage } from '../../sim/transfers';
import { useGame } from '../useGame';
import { checkGive } from './give';

const noFocus = (e: MouseEvent) => e.preventDefault();
const ITEM_TYPES = Object.keys(ITEMS) as ItemType[];

/** The farmhouse slots as one string, so the section re-renders only when storage changes. */
function storageSignature(game: Game): string {
  const inv = findStorage(game.state)?.inventory;
  if (!inv) return '';
  return inv.slots.map((s) => (s ? `${s.item}:${s.qty}` : 'null')).join('|');
}

export function ItemsSection({ game }: { game: Game }) {
  useGame(game, storageSignature); // re-render when the farmhouse contents change
  const [item, setItem] = useState<ItemType>(ITEM_TYPES[0]!);
  const [qtyText, setQtyText] = useState('10');

  const inv = findStorage(game.state)?.inventory;
  if (!inv) return <p class="muted">No farmhouse.</p>;

  const give = checkGive(inv, item, qtyText);
  const stackQty = ITEMS[item].stackLimit;
  const stackFits = checkGive(inv, item, String(stackQty)).fits;
  const send = (qty: number) => game.send({ type: 'debugGive', item, qty });

  return (
    <div class="debug-items">
      <div class="row">
        <select value={item} onChange={(e) => setItem(e.currentTarget.value as ItemType)}>
          {ITEM_TYPES.map((t) => (
            <option key={t} value={t}>
              {ITEMS[t].name}
            </option>
          ))}
        </select>
        <input
          type="number"
          min="1"
          step="1"
          value={qtyText}
          aria-label="Quantity"
          onInput={(e) => setQtyText(e.currentTarget.value)}
        />
      </div>
      <div class="row">
        <button disabled={!give.fits} onMouseDown={noFocus} onClick={() => send(give.qty)}>
          Give
        </button>
        <button disabled={!stackFits} onMouseDown={noFocus} onClick={() => send(stackQty)}>
          +1 stack ({stackQty})
        </button>
      </div>
      {((give.valid && !give.fits) || !stackFits) && <p class="warn">Won't fit in the farmhouse.</p>}
      <div class="row">
        <button onMouseDown={noFocus} onClick={() => game.send({ type: 'debugClearStorage' })}>
          Empty farmhouse
        </button>
      </div>
    </div>
  );
}
