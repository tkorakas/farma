# notices Specification

## Purpose

Gives the game a short, unobtrusive way to tell the player why an order did nothing, shown on the
map where it applies, optionally with one action that fixes the problem.

## Requirements

### Requirement: Notice on the map
A notice SHALL be a short line of text shown on the map next to the tile it is about. It stays next to that tile when the camera pans or zooms. At most one notice is shown at a time, and a new notice replaces the current one.

#### Scenario: Shown at the tile
- **WHEN** a notice is raised for a tile
- **THEN** the notice appears next to that tile on screen

#### Scenario: Replaced
- **WHEN** a notice is shown and another is raised
- **THEN** only the new notice is shown

### Requirement: Notice fades on its own
A notice SHALL disappear about 3 seconds of real time after it appears, whether or not the game is paused. While the cursor is over the notice it does not disappear, and its countdown starts again when the cursor leaves.

#### Scenario: Fades while paused
- **WHEN** a notice is raised while the game is paused
- **THEN** it disappears after about 3 seconds

#### Scenario: Hover keeps it
- **WHEN** the cursor stays over a notice for 10 seconds
- **THEN** the notice is still shown
- **AND** it disappears about 3 seconds after the cursor leaves

### Requirement: Notice action
A notice SHALL carry at most one action button. Pressing it sends the action's order and closes the notice. Notices without an action are text only.

#### Scenario: Press the action
- **WHEN** the player presses a notice's action button
- **THEN** the action's order is sent
- **AND** the notice closes

### Requirement: Dismiss a notice
The player SHALL be able to close a notice early by clicking on its text or by pressing Escape.

#### Scenario: Escape closes it
- **WHEN** a notice is shown and the player presses Escape
- **THEN** the notice closes
