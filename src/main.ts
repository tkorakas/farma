import { render, h } from 'preact';
import { Game } from './game';
import type { ItemType } from './sim/items';
import { App } from './ui/App';

const game = new Game();
await game.mount(document.getElementById('game')!);
render(h(App, { game }), document.getElementById('ui')!);

// Dev builds only: inspect the running game from the browser console (`game.state`),
// and put items in the farmhouse with `game.debugGive('wheatSeeds', 70)`.
if (import.meta.env.DEV) {
  Object.assign(game, {
    debugGive: (item: ItemType, qty: number) => game.send({ type: 'debugGive', item, qty }),
  });
  Object.assign(window, { game });
}
