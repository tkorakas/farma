# Tasks

## 1. Palette

- [x] 1.1 Fetch Endesga 32's hex values from its Lospec page and write `assets/palette/endesga-32.gpl` (32 entries, source URL in a comment line); verify the file has 32 unique colours and Aseprite loads it via the MCP `set_palette`/`get_palette` round trip

## 2. Conformance check

- [x] 2.1 Add `pngjs` (and its types) as a dev dependency; verify `pnpm install` and `pnpm typecheck` succeed
- [x] 2.2 Write the `.gpl` parser and the sheet checks (palette colour, alpha 0/255, frame size a multiple of 32) with unit tests against small in-memory images, covering a pass, a stray colour, a semi-transparent pixel and a 24x32 frame; verify `pnpm test` passes
- [x] 2.3 Add the test that walks `assets/sprites/*.png` + `.json`, with the `EXEMPT` map `{ farmer: 'refine-farmer-sprite' }` logging exempt sheets; verify `pnpm test` passes and prints `farmer` as exempt, and that temporarily removing the exemption makes it fail and name a stray farmer colour

## 3. Style guide

- [x] 3.1 Write `docs/ART_STYLE.md` with the rules from design.md (perspective, palette, scale, proportions, outline, light, shading, facing, pivot, timing) and a short "changing a rule" section; verify every rule in the `art-style` spec appears in it
- [x] 3.2 Update `docs/ASSETS.md` to link the style guide and the recipe, and to describe the conformance test and exemptions; verify the links resolve

## 4. Authoring recipe

- [x] 4.1 Write `.claude/skills/make-sprite/SKILL.md`: trigger description (creating or refining any sprite), the passes as concrete Aseprite MCP calls, the palette load from `assets/palette/endesga-32.gpl`, review calls after each pass, pinned export settings, copy-back to `assets/sprites/`, and running `pnpm test` at the end; verify the skill appears in Claude Code's skill list
- [x] 4.2 Dry-run the recipe on a throwaway 32x32 prop (e.g. a seed bag) in `~/.local/share/aseprite-mcp/` only, export it to the scratchpad, and run the checks on it; verify it passes, and fix the recipe or guide wherever a step was unclear (do not commit the prop)

## Workflow follow-up

- Archive this change, then continue with `refine-farmer-sprite`.
