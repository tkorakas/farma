# Spec Delta

## MODIFIED Requirements

### Requirement: Starting layout
A new game SHALL start with a farmhouse, a roadside stand next to the road at the map edge, a dirt path connecting them, and two untilled beds near the farmhouse, each reachable on foot from the farmhouse door.

#### Scenario: Starting structures present
- **WHEN** a new game starts
- **THEN** the map contains exactly one farmhouse and one roadside stand
- **AND** a continuous dirt path leads from the farmhouse to the stand

#### Scenario: Starting beds present
- **WHEN** a new game starts
- **THEN** the map contains exactly two beds, both untilled
- **AND** each bed can be reached on foot from the farmhouse door tile
