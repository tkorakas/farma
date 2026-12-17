# ground-art Specification

## Purpose

Defines how the ground of the farm (grass, dirt path and beds) is drawn from sprite sheets so it looks like terrain rather than flat colour, and how drawing falls back when art is missing.

## Requirements

### Requirement: Grass variants
Grass tiles SHALL be drawn from at least four variants of the grass sprite. The variant of a tile SHALL depend only on its position, so the same tile always shows the same variant.

#### Scenario: Grass is not uniform
- **WHEN** a large area of grass is displayed
- **THEN** it shows more than one variant

#### Scenario: Stable variant
- **WHEN** the map is redrawn or a game is reloaded
- **THEN** each grass tile shows the same variant as before

### Requirement: Path edges
A dirt path tile SHALL be drawn with an edge on each side that faces a tile that is not path (or road), and with no edge on a side that faces another path or road tile, so a path reads as one connected strip with corners, ends and junctions. The dirt SHALL fill most of the tile, with a smooth, slightly uneven edge rather than a scalloped one.

#### Scenario: Straight path
- **WHEN** a path tile has path on two opposite sides and grass on the other two
- **THEN** it is drawn with edges only on the grass sides

#### Scenario: Path end
- **WHEN** a path tile has path on one side only
- **THEN** it is drawn with edges on the other three sides

### Requirement: Wild grass
The border outside the farm SHALL be drawn from at least four wild grass variants, darker and longer than farm grass, picked by position like grass, so the farm's edge reads clearly.

#### Scenario: Border differs from farm grass
- **WHEN** the farm edge is displayed
- **THEN** the wild grass outside looks different from the grass inside

### Requirement: Beds drawn as one plot
A bed tile SHALL be drawn with a rim on each side that faces a tile outside the bed, and no rim on a side that faces another tile of the same bed. Untilled and dug beds SHALL use different soil art. A dug bed SHALL show furrows across its soil.

#### Scenario: Interior tiles
- **WHEN** a 4x3 bed is displayed
- **THEN** only its outer tiles show a rim, on the sides facing outside the bed

#### Scenario: Digging changes the look
- **WHEN** a dig job on a bed completes
- **THEN** the bed is drawn with the dug-soil art and furrows

#### Scenario: Crops stay readable
- **WHEN** a plant stands on a dug bed tile
- **THEN** the plant is drawn above the soil art and remains clearly visible

### Requirement: Sprite ground follows the art style
Ground sheets SHALL follow the art-style rules for palette, opacity and tile-aligned frames, with no outline around tiles, and SHALL tile without visible seams.

#### Scenario: Conformance
- **WHEN** the art conformance check runs
- **THEN** the ground sheets pass it like every other sheet

### Requirement: Ground falls back to flat colour
If a ground sheet cannot be loaded or is invalid, the game SHALL still start and the affected terrain or beds SHALL be drawn in flat palette colours as before, with one error naming the sheet logged.

#### Scenario: Missing ground sheet
- **WHEN** the ground sheet cannot be fetched
- **THEN** the game starts with grass and path drawn in flat colours
- **AND** one error naming the sheet is logged
