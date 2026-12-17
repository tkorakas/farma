# Design

## Context

A species today is a folder under `src/plants/<id>/` with `species.ts` (built with `defineWaterSpecies`), `art.ts` and `knowledge.ts`, registered in `src/plants/index.ts`, `src/plants/art.ts` and `src/plants/knowledge.ts`. Its numbers live in `PLANT_TUNING` and its items in `STACK_LIMITS` and `ITEMS`. The knowledge registry and the art registry are typed by `SpeciesId`, so a species missing either does not compile. Tests already loop over `SPECIES_IDS` for entries, sources and art frames. Bed markers take their colour from `CROP_COLORS`, also typed by `SpeciesId`. See proposal.md for scope.

## Goals / Non-Goals

**Goals:**
- Ten species added with no change to the lifecycle, planting, job or save code.
- The type system and the existing loop tests catch an incomplete species.
- A balance spread that makes the crop choice real, kept in one table.

**Non-Goals:**
- A new need, stage model or harvest rule. If a vegetable does not fit `defineWaterSpecies`, it is left out rather than bending the model.
- A seed supply. Seeds still arrive through the farmhouse stock and the debug give command.

## Decisions

**One folder per species, copying the existing shape.** Same three files as tomato. Alternative: a data table of species in one file. Rejected: the knowledge text and art mapping are bulky per species, and the project already chose folders ("a new one is a folder and one line here").

**Same four stages for all** (`seed`, `sprout`, `growing`, `ripe`), at 0, 0.2, 0.55 and 1 of growth time, and the same six-frame sheet layout as tomato (frames 0-3 stages, 4 wilting, 5 dead). Alternative: per-species stage counts. Rejected: no gameplay gain, and the art and frame tests stay uniform.

**Balance table in `PLANT_TUNING`, in days.** Starting points for the balance pass, not final:

| Species | Grow | Water every | Grace | Harvests | Regrow | Yield |
| --- | --- | --- | --- | --- | --- | --- |
| radish | 1.5 | 1 | 0.5 | 1 | none | 3 |
| lettuce | 2.5 | 1 | 0.5 | 1 | none | 3 |
| peas | 3.5 | 1.5 | 0.75 | 3 | 1.5 | 3 |
| carrot | 4 | 2 | 1 | 1 | none | 4 |
| cucumber | 4 | 1 | 0.5 | 3 | 2 | 2 |
| beetroot | 4.5 | 2 | 1 | 1 | none | 3 |
| onion | 5 | 3 | 1.5 | 1 | none | 4 |
| cabbage | 6 | 2 | 1 | 1 | none | 2 |
| potato | 7 | 3 | 1.5 | 1 | none | 5 |
| pumpkin | 8 | 3 | 1.5 | 1 | none | 2 |

Wheat (6, 2, 1, 1) and tomato (3, 1, 0.5, 3) are unchanged. The shape of the table follows the spec: radish is the fastest, potato and pumpkin outlast tomato, lettuce is thirstier than potato, and only peas and cucumber give repeat harvests. A test asserts these relationships instead of the exact numbers, so the balance pass can retune freely.

**Items follow the existing pattern.** Each species adds `<name>Seeds` (usable, with `seedSpecies`) and a harvest item (not usable) to `STACK_LIMITS` and `ITEMS`. Seeds stack to 50 and harvests to 50, like today. Harvest item names are plural where natural (`carrots`, `potatoes`, `peas`). Alternative: one generic `seeds` item with a species field. Rejected: the stack, quick bar and planting code key on item type.

**Colours by hue, from Endesga 32.** One `CROP_COLORS` entry per species, chosen so no two neighbours in the table look alike (orange carrot, purple beetroot, pale green lettuce, and so on). A test asserts all colours are distinct, and the palette check in the art docs applies.

**Art as ten sheets, made with the `make-sprite` skill.** One 32x32, six-frame sheet each, crop proportions from `docs/ART_STYLE.md` (ripe stage at most 20 px tall). Sprite work is its own task group so it can be reviewed in batches, and code can use a copy of an existing sheet as a stand-in until each is drawn. Alternative: shared stand-in art for all. Rejected as the final state, since players must tell crops apart.

**Knowledge entries written per `docs/KNOWLEDGE.md`**: own words, cross-checked, sources listed, no game numbers in the text.

## Risks / Trade-offs

- [Ten sprites and ten entries is the bulk of the work] → Group tasks by kind (code, art, text), commit per kind, and ship species in the same order throughout so a partial state still compiles.
- [Quick bar and farmhouse have limited slots (10 pack, 30 farmhouse) and twelve seed types plus harvests may crowd them] → Stacks are shared per item, so twelve seeds fit in 12 slots; note it in balance follow-up, no change here.
- [Balance numbers are guesses] → Kept in `PLANT_TUNING` and tested only by relationships.
- [Knowledge text accuracy] → Each claim checked against two sources, as the docs require.

## Migration Plan

Saves store species ids and item types as strings, and only wheat and tomato exist in old saves, so nothing migrates. Rollback is removing the folders and registry lines; saves made with new species would then fail to load, which is acceptable pre-release.
