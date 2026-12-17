# debug-tools Specification

## Purpose

Gives the developer in-game shortcuts for playtesting, such as giving items and resetting
storage, through a debug panel that exists only in dev builds and grows a section per feature.

## Requirements

### Requirement: Dev builds only
Debug tools SHALL exist only in dev builds. A production build SHALL NOT show the debug panel, SHALL NOT respond to its toggle key, and its sim SHALL ignore every debug command.

#### Scenario: Production build has no panel
- **WHEN** the backquote key is pressed in a production build
- **THEN** no debug panel appears

#### Scenario: Production sim ignores debug commands
- **WHEN** a debug command is queued in a production build
- **THEN** the game state is unchanged after the step that applies it

### Requirement: Debug panel toggle
In a dev build, pressing the backquote key SHALL open the debug panel if it is closed and close it if it is open. The panel SHALL also have a close button. The key SHALL be ignored while a text or number field has focus.

#### Scenario: Open and close with the key
- **WHEN** the debug panel is closed and the player presses backquote
- **THEN** the debug panel opens
- **AND** pressing backquote again closes it

#### Scenario: Typing in a field
- **WHEN** a number field in the debug panel has focus and the player presses backquote
- **THEN** the panel stays open

#### Scenario: Closed at start
- **WHEN** a new game starts in a dev build
- **THEN** the debug panel is closed

### Requirement: Debug panel sections
The debug panel SHALL show its tools in named sections, each of which can be collapsed and expanded on its own. Opening and closing the panel SHALL NOT pause the game or change game state.

#### Scenario: Collapse a section
- **WHEN** the player collapses the Items section
- **THEN** its controls are hidden and its title stays visible
- **AND** expanding it shows them again

#### Scenario: Panel does not pause
- **WHEN** the game is running and the player opens the debug panel
- **THEN** the game clock keeps running

### Requirement: Give items to the farmhouse
The Items section SHALL let the player pick any item type and a quantity, and give that quantity to the farmhouse storage. Adding follows the normal inventory rules: merge into existing stacks first, then fill empty slots, and add nothing if the whole amount does not fit.

#### Scenario: Give fits
- **WHEN** the farmhouse is empty and the player gives 70 wheat seeds
- **THEN** after the next step the farmhouse holds 70 wheat seeds

#### Scenario: Works while paused
- **WHEN** the game is paused and the player gives 10 fertilizer
- **THEN** the farmhouse holds 10 more fertilizer without the clock moving

### Requirement: Give is blocked when it would not fit
The Items section SHALL disable Give and show a "won't fit" hint whenever the chosen quantity of the chosen item would not fit in the farmhouse storage. It SHALL also disable Give when the quantity is not a positive whole number.

#### Scenario: Storage full
- **WHEN** every farmhouse slot holds a full stack and the player chooses 1 wheat seed
- **THEN** Give is disabled and the "won't fit" hint is shown

#### Scenario: Invalid quantity
- **WHEN** the quantity field is 0, negative, fractional or empty
- **THEN** Give is disabled

### Requirement: One-stack shortcut
The Items section SHALL offer a "+1 stack" action that gives exactly one stack-limit's worth of the chosen item to the farmhouse. It is disabled when that amount would not fit.

#### Scenario: Give one stack
- **WHEN** the farmhouse is empty and the player picks wheat seeds and presses "+1 stack"
- **THEN** after the next step the farmhouse holds one full stack of wheat seeds in a single slot

### Requirement: Sim validates give commands
The sim SHALL ignore a give command whose quantity is not a positive whole number, or whose item is not a known item type.

#### Scenario: Bad quantity from the console
- **WHEN** the console sends a give command for -5 wheat seeds
- **THEN** the farmhouse storage is unchanged

### Requirement: Empty the farmhouse
The Items section SHALL offer an "Empty farmhouse" action that removes every item from the farmhouse storage. Queued fetch jobs whose source goods are gone SHALL be dropped the same way as any other job that has become invalid.

#### Scenario: Storage cleared
- **WHEN** the farmhouse holds several stacks and the player presses "Empty farmhouse"
- **THEN** after the next step all 30 farmhouse slots are empty

#### Scenario: Pending fetch dropped
- **WHEN** a fetch job is queued from a farmhouse slot and the player empties the farmhouse
- **THEN** that fetch job is removed from the job queue
- **AND** the farmer's pack is unchanged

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
