# Spec Delta

## MODIFIED Requirements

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
