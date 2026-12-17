import { render, h } from 'preact';
import { Game } from './game';
import { IndexedDbStore } from './persistence/indexedDbStore';
import type { ItemType } from './sim/items';
import { App } from './ui/App';

const game = new Game(new IndexedDbStore());
game.holdAutosave = true; // until the player picks New Game, Continue or closes the menu
await game.mount(document.getElementById('game')!);
await game.recoverPendingAutosave(); // an autosave a closing page could not finish writing
game.setMenuOpen(true); // start on the menu: New Game, or Continue from a save
render(h(App, { game }), document.getElementById('ui')!);

// Dev builds only: inspect the running game from the browser console (`game.state`),
// and put items in the farmhouse with `game.debugGive('wheatSeeds', 70)`
// (also `tomatoSeeds`, `carrotSeeds`, `potatoSeeds`, ... one `<name>Seeds` item per species).
if (import.meta.env.DEV) {
  Object.assign(game, {
    debugGive: (item: ItemType, qty: number) => game.send({ type: 'debugGive', item, qty }),
  });
  Object.assign(window, { game });
}
