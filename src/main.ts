import { render, h } from 'preact';
import { Game } from './game';
import { App } from './ui/App';

const game = new Game();
await game.mount(document.getElementById('game')!);
render(h(App, { game }), document.getElementById('ui')!);

// Dev builds only: inspect the running game from the browser console (`game.state`).
if (import.meta.env.DEV) Object.assign(window, { game });
