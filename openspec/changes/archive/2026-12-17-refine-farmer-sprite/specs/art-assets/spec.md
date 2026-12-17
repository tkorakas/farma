## MODIFIED Requirements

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

## ADDED Requirements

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
