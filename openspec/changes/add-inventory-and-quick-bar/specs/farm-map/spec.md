# Spec Delta

## MODIFIED Requirements

### Requirement: Tile hover and inspection
Hovering a tile SHALL highlight it. Clicking a tile SHALL open an info panel with its coordinates, terrain and structure (if any). Clicking a tile of a structure that stores items also opens that structure's storage window. Escape or clicking empty UI closes the panel.

#### Scenario: Inspect the farmhouse
- **WHEN** the player clicks a farmhouse tile
- **THEN** the info panel shows the tile's coordinates, "Grass" or the terrain beneath, and "Farmhouse"
- **AND** the farmhouse storage window opens

#### Scenario: Close the panel
- **WHEN** the info panel is open and the player presses Escape
- **THEN** the panel closes
