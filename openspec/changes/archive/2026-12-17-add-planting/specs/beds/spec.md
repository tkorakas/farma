# Spec Delta

## MODIFIED Requirements

### Requirement: Bed inspection
Clicking a bed tile SHALL show in the tile panel that the tile belongs to a bed, the bed's size and its state. For a dug bed it also shows the clicked tile's crop: empty, planting ordered (with the crop), or planted (with the crop).

#### Scenario: Inspect untilled bed
- **WHEN** the player clicks a tile of an untilled 4×3 bed
- **THEN** the tile panel shows "Bed", "4×3" and "Untilled"

#### Scenario: Inspect planted tile
- **WHEN** the player clicks a tile of a dug bed planted with wheat
- **THEN** the tile panel shows "Dug" and that the tile holds wheat

#### Scenario: Inspect empty dug tile
- **WHEN** the player clicks an empty tile of a dug bed
- **THEN** the tile panel shows "Dug" and that the tile is empty
