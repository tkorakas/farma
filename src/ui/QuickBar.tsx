import type { Game } from '../game';
import { ITEMS } from '../sim/items';
import { reservedInPackSlot } from '../sim/planting';
import { pendingPackSlots } from '../sim/transfers';
import { shownActiveSlot } from './brush';
import { useGame } from './useGame';

const noFocus = (e: MouseEvent) => e.preventDefault();

/** The farmer's pack at the bottom centre: item, quantity, pending marker, active highlight. */
export function QuickBar({ game }: { game: Game }) {
  const key = useGame(game, (g) => {
    const pack = g.state.farmers[0]!.pack;
    return JSON.stringify({
      slots: pack.slots,
      pending: [...pendingPackSlots(g.state)],
      reserved: pack.slots.map((_, i) => reservedInPackSlot(g.state, i)),
      active: shownActiveSlot(g.activeSlot, pack),
    });
  });
  const { slots, pending, reserved, active } = JSON.parse(key) as {
    slots: ({ item: keyof typeof ITEMS; qty: number } | null)[];
    pending: number[];
    reserved: number[];
    active: number | null;
  };

  return (
    <div class="panel quick-bar" role="toolbar" aria-label="Quick bar">
      {slots.map((s, i) => {
        const cls = ['slot', s ? '' : 'empty', pending.includes(i) ? 'pending' : '', active === i ? 'active' : '']
          .filter(Boolean)
          .join(' ');
        return (
          <button
            key={i}
            class={cls}
            title={s ? `${ITEMS[s.item].name}: click to select, right-click to store` : 'Empty'}
            onMouseDown={noFocus}
            onClick={() => game.setActiveSlot(i)}
            onContextMenu={(e) => {
              e.preventDefault();
              game.send({ type: 'orderStore', packSlot: i });
            }}
          >
            {s && (
              <>
                <span>{ITEMS[s.item].name}</span>
                <span class="qty">{s.qty}</span>
                {reserved[i]! > 0 && <span class="reserved">{s.qty - reserved[i]!} free</span>}
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
