# art-style Specification

## Purpose

Defines the visual rules every sprite in the game follows, so art made at different times and through the Aseprite MCP looks like one game, and the automated check that enforces the measurable rules.

## Requirements

### Requirement: Master palette
The project SHALL have exactly one master palette, Endesga 32, stored as a file under `assets/palette/`. Every opaque pixel of every exported sprite sheet SHALL be one of its colours.

#### Scenario: Sheet within the palette
- **WHEN** an exported sheet uses only palette colours and fully transparent pixels
- **THEN** the conformance check passes for that sheet

#### Scenario: Stray colour
- **WHEN** an exported sheet contains a pixel whose colour is not in the palette
- **THEN** the conformance check fails
- **AND** the failure names the sheet, the colour and one pixel position where it occurs

### Requirement: No partial transparency
Sprite pixels SHALL be either fully opaque or fully transparent.

#### Scenario: Semi-transparent pixel
- **WHEN** an exported sheet has a pixel with alpha between 1 and 254
- **THEN** the conformance check fails and names the sheet and the pixel position

### Requirement: Tile-aligned frames at 1:1 scale
Sprites SHALL be drawn at 1 sprite pixel per world pixel on the 32 px tile. Every frame's width and height SHALL be a whole multiple of 32.

#### Scenario: Character frame
- **WHEN** a character sheet's frames are 32 x 32
- **THEN** the size check passes

#### Scenario: Odd frame size
- **WHEN** a sheet's frames are 24 x 32
- **THEN** the conformance check fails and names the sheet and the frame size

### Requirement: Exempt legacy sheets
A sheet made before this standard MAY be listed as exempt from the conformance check. An exemption SHALL name the sheet and the change that will migrate it, and the check SHALL report exempt sheets rather than skipping them silently. No sheet is exempt once its migrating change is applied.

#### Scenario: Exempt sheet
- **WHEN** a sheet is listed as exempt pending a named change
- **THEN** its stray colours do not fail the check
- **AND** the check output lists the sheet as exempt

#### Scenario: Farmer no longer exempt
- **WHEN** the conformance check runs after `refine-farmer-sprite`
- **THEN** the farmer sheet is checked for palette, alpha and frame size like any other sheet
- **AND** the exempt list is empty

### Requirement: Perspective and facing
Sprites SHALL use a 3/4 top-down view lit from the top-left. A character SHALL have down, up and side poses for each action; the side pose faces right and the left-facing pose is the side pose mirrored, not drawn separately.

#### Scenario: New character
- **WHEN** a new character sprite is authored
- **THEN** it has down, up and right-facing side poses for every action it performs
- **AND** it has no separately drawn left-facing pose

### Requirement: Pivot on the feet
A character or standing prop SHALL be anchored at the bottom centre of its frame, where its feet or base touch the ground. Parts that rise above the frame's tile, such as a raised tool or a roof, SHALL overlap the tile above rather than shifting the anchor.

#### Scenario: Raised tool
- **WHEN** a dig frame lifts a spade above the character's head
- **THEN** the character's feet stay on the same row as in the idle frame

### Requirement: Style guide
The project SHALL keep a style guide that states the palette, perspective, proportions per kind of asset, outline, light and shading rules, facing directions, pivot and animation timing conventions. A sprite that breaks a rule SHALL be fixed, or the guide changed first.

#### Scenario: Rule needs to change
- **WHEN** a new sprite cannot meet a rule in the guide
- **THEN** the guide is updated with the new rule and its reason before the sprite is accepted
