# art-assets Specification

## Purpose

Defines where sprite art is stored, the export and tag contract a sprite sheet must meet, how the
game loads sheets into named animation clips, and what happens when art is missing or invalid.

## Requirements

### Requirement: Asset layout
Art SHALL live under `assets/`. Each sprite keeps its editable `.aseprite` source, its exported spritesheet `.png` and its metadata `.json` together under the same base name. Preview GIFs SHALL live in a `preview/` folder beside them and SHALL NOT be loaded by the game.

#### Scenario: Complete sprite set
- **WHEN** a sprite is added to the project
- **THEN** its `.aseprite`, `.png` and `.json` files exist side by side under `assets/`
- **AND** the `.png` and `.json` were exported from that `.aseprite`

#### Scenario: Previews are not loaded
- **WHEN** the game starts
- **THEN** no file in a `preview/` folder is requested

### Requirement: Sheet export format
A sprite sheet SHALL be a horizontal strip of equal-size frames, with metadata listing every frame's rectangle and duration in milliseconds and every animation tag's name, first frame, last frame and direction.

#### Scenario: Timings come from metadata
- **WHEN** a clip is played
- **THEN** each frame is shown for the duration the metadata gives it
- **AND** no frame duration is fixed in game code

### Requirement: Character tag contract
A character sheet SHALL provide the tags its role requires. Tags for a character action SHALL be named `<action>-<down|up|side>`. The farmer sheet SHALL provide `idle`, `walk`, `dig` and `plant` in each of `down`, `up` and `side`, twelve tags in all. A sheet missing a required tag is invalid.

#### Scenario: Valid farmer sheet
- **WHEN** the farmer sheet's metadata has all twelve tags from `idle-down` to `plant-side`
- **THEN** the sheet is accepted

#### Scenario: Missing tag
- **WHEN** the farmer sheet's metadata has no `dig-up` tag
- **THEN** the sheet is rejected as invalid
- **AND** the reason names the missing tag `dig-up`

#### Scenario: Old undirected sheet
- **WHEN** the farmer sheet only has the tags `idle`, `walk`, `dig` and `plant`
- **THEN** the sheet is rejected as invalid
- **AND** the reason names the missing directional tags

### Requirement: Named animation clips
The game SHALL load each sheet once at startup and expose its tags as named clips. A clip is an ordered list of frames with their durations and its playback direction. Forward, reverse and ping-pong directions SHALL be honoured.

#### Scenario: Clip lookup
- **WHEN** a view asks for the farmer's `walk` clip
- **THEN** it receives the frames of the `walk` tag in order, with their durations

#### Scenario: Ping-pong playback
- **WHEN** a clip's direction is ping-pong
- **THEN** playback runs forward to the last frame and back to the first, without repeating the end frames

#### Scenario: Loaded once
- **WHEN** several views use the same sheet
- **THEN** the sheet is fetched and decoded once

### Requirement: Pixel-exact rendering
Sprites SHALL be drawn with nearest-neighbour sampling so pixels stay sharp at any zoom.

#### Scenario: Zoomed in
- **WHEN** the camera is zoomed in on a sprite
- **THEN** its pixels appear as sharp squares, not blurred

### Requirement: Missing or invalid assets fall back
If a sheet cannot be loaded or is invalid, the game SHALL still start. The views that use it SHALL keep their primitive drawing, and the failure SHALL be reported once.

#### Scenario: File missing
- **WHEN** the farmer sheet file cannot be fetched
- **THEN** the game starts and the farmer is drawn as before
- **AND** one error naming the sheet is logged

#### Scenario: Invalid sheet
- **WHEN** a sheet fails the tag contract
- **THEN** the game starts and the affected view keeps its primitive drawing
- **AND** one error naming the missing tag is logged

### Requirement: Authoring workflow
The project SHALL record how art is authored with the Aseprite MCP: the tool saves under `~/.local/share/aseprite-mcp/`, so finished `.aseprite` files MUST be copied into `assets/` and re-exported from there after every edit. New and edited sprites SHALL be made by following the project's authoring recipe, starting from the master palette, and SHALL pass the art-style conformance check before they are committed.

#### Scenario: Edit then export
- **WHEN** a sprite is edited through the Aseprite MCP
- **THEN** the updated `.aseprite` is copied into `assets/`
- **AND** its `.png` and `.json` are re-exported so they match

#### Scenario: New sprite follows the recipe
- **WHEN** a new sprite is created
- **THEN** it is drawn with the master palette loaded, following the recipe's passes in order
- **AND** its exported sheet passes the conformance check

### Requirement: Farmer clip follows facing
The farmer view SHALL play the clip for what the farmer is doing in the direction it faces. While moving, it faces the direction of the last step: down for +y, up for -y, side for +x or -x. While working, it faces the job's target. Facing left SHALL play the `side` clip mirrored horizontally. A change of action or facing restarts the clip.

#### Scenario: Walking down
- **WHEN** the farmer steps toward +y
- **THEN** the `walk-down` clip plays

#### Scenario: Walking left
- **WHEN** the farmer steps toward -x
- **THEN** the `walk-side` clip plays mirrored horizontally

#### Scenario: Working on a bed above
- **WHEN** the farmer is digging a bed on the tile above its own
- **THEN** the `dig-up` clip plays

#### Scenario: Idle keeps last facing
- **WHEN** the farmer stops after walking up
- **THEN** the `idle-up` clip plays

#### Scenario: Diagonal difference
- **WHEN** the target or step differs in both axes
- **THEN** the axis with the larger difference decides, and a tie picks the horizontal side

### Requirement: Sprite-matched fallback colours
Views drawn from shapes, including fallbacks for a missing sheet, SHALL use colours from the master palette so they match the sprites.

#### Scenario: Fallback farmer
- **WHEN** the farmer sheet fails to load
- **THEN** the primitive farmer is drawn in palette colours
