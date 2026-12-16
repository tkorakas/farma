import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'openspec', 'docs'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser } },
  },
  {
    // The simulation is pure: it must never depend on rendering, UI or the DOM-facing libraries.
    files: ['src/sim/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/render', '**/render/**', '**/ui', '**/ui/**', '../game', '../main'],
              message: 'src/sim must not import from render/ui/game: keep the simulation pure.',
            },
            {
              group: ['pixi.js', 'pixi.js/**', 'preact', 'preact/**'],
              message: 'src/sim must not depend on rendering or UI libraries.',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        { name: 'window', message: 'No DOM in sim.' },
        { name: 'document', message: 'No DOM in sim.' },
        { name: 'performance', message: 'Sim time comes from the clock, not real time.' },
      ],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'Use the seeded RNG in sim/rng.ts.' },
        { object: 'Date', property: 'now', message: 'Sim time comes from the clock, not real time.' },
      ],
    },
  },
);
