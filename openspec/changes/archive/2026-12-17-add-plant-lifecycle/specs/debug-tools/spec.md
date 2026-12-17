# Spec Delta

## ADDED Requirements

### Requirement: Plant debug commands
In development builds, the debug panel SHALL offer a command to water every plant and a command to advance the growth of every living plant by one game day. Neither SHALL exist in production builds.

#### Scenario: Water everything
- **WHEN** the developer uses the water-all command
- **THEN** every living plant counts as just watered

#### Scenario: Age plants
- **WHEN** the developer uses the grow-a-day command on a watered plant
- **THEN** its growth increases by one game day

#### Scenario: Not in production
- **WHEN** the game is a production build
- **THEN** these commands are not available
