# persistence Specification

## Purpose

Lets the player keep their game across sessions by saving and loading the full game state through a storage backend that can be swapped (browser storage now, a server later) without changing game behavior.

## Requirements

### Requirement: A save restores the game exactly
Loading a save SHALL restore the complete game state as it was when saved: clock, map and structures, crops, inventories, farmer, jobs, pending commands and random-number state.

#### Scenario: Round trip
- **GIVEN** a game that has run for several days with beds, crops and jobs in progress
- **WHEN** the game is saved and then loaded
- **THEN** the loaded state equals the saved state

#### Scenario: Same future after loading
- **GIVEN** a saved game
- **WHEN** the original and the loaded copy each run the same number of steps with the same commands
- **THEN** both reach an identical state

### Requirement: Loaded games start paused
A loaded game SHALL be paused, keeping the speed that was selected when it was saved.

#### Scenario: Load while running
- **GIVEN** the game is running at 2× speed
- **WHEN** the player continues the game
- **THEN** the game shows the saved day and time and is paused
- **AND** unpausing resumes at the speed saved in that save

### Requirement: Saves are versioned
Every save SHALL carry a format version. A save whose version the game cannot read, or whose data is corrupt, SHALL be refused with a message that tells the player why, and the running game SHALL be left untouched.

#### Scenario: Save from a newer version
- **WHEN** the player continues from a save written by a newer format version
- **THEN** the load is refused with a message that the save is from a newer version
- **AND** the current game keeps running unchanged

#### Scenario: Corrupt save
- **WHEN** the player continues from a save whose data is not a valid game state
- **THEN** the load is refused with a message that the save is unreadable
- **AND** the current game keeps running unchanged

### Requirement: One save per game
A game SHALL have exactly one save, which the game keeps up to date by itself. Each save replaces the previous one. The player is not asked to name, choose or manage saves.

#### Scenario: Saving replaces
- **GIVEN** a game that already has a save
- **WHEN** the game saves again
- **THEN** there is still exactly one save, holding the newer state

#### Scenario: No manual saving
- **WHEN** the player opens the menu
- **THEN** it offers no way to name, add, list or delete saves

### Requirement: Saves happen automatically
The game SHALL save by itself: when a new in-game day begins, shortly after the player's commands (grouping a burst of commands into one save), and when the page is hidden or closed, so that at most a moment of play is lost. It SHALL NOT save while the startup menu is still offering to continue the saved game, so a fresh game never overwrites the save before the player chooses.

#### Scenario: New day
- **WHEN** the clock reaches 06:00 of a new day
- **THEN** the save holds the state of that moment, labelled with the new day number

#### Scenario: Action then reload
- **WHEN** the player places a bed and reloads the page a few seconds later
- **THEN** Continue restores a game that includes the bed

#### Scenario: Burst of commands
- **WHEN** the player issues many commands in quick succession
- **THEN** they produce one save shortly after the last one, and at least one every ten seconds while the burst lasts

#### Scenario: Leaving the page
- **WHEN** the page is hidden or closed
- **THEN** the game saves immediately

#### Scenario: Closing before the write finishes
- **GIVEN** the player acted less than a second before closing the tab
- **WHEN** the game is opened again
- **THEN** Continue restores that action, even if the browser cut off the storage write

#### Scenario: Startup menu
- **GIVEN** the startup menu is open over a fresh game
- **WHEN** the player presses keys or sends commands without choosing New Game, Continue or closing the menu
- **THEN** the existing save is not changed

### Requirement: Menu to start or continue
The game SHALL offer a menu with New Game and Continue. Continue loads the game's save.

#### Scenario: Continue
- **GIVEN** the game has a save
- **WHEN** the player chooses Continue
- **THEN** the saved game is loaded, showing its day and time, and paused

#### Scenario: No save yet
- **GIVEN** the game has no save
- **WHEN** the player opens the menu
- **THEN** Continue is unavailable
- **AND** New Game starts a fresh game on day 1 at 06:00

#### Scenario: New game
- **GIVEN** the game has a save
- **WHEN** the player chooses New Game
- **THEN** a fresh game starts and the old save is kept until the new game first saves over it

### Requirement: Storage is pluggable
The game SHALL read and write saves only through a storage interface (list, get, put, delete), so a different backend can replace the browser storage without changing the saved data or the game's behavior.

#### Scenario: Same behavior on any backend
- **GIVEN** two storage backends that follow the interface
- **WHEN** the same sequence of saves and loads is performed on each
- **THEN** both produce the same results

### Requirement: Storage failures do not stop play
If a save or load fails because storage is unavailable or full, the game SHALL tell the player and keep running.

#### Scenario: Saving fails
- **GIVEN** browser storage is unavailable
- **WHEN** a new day begins
- **THEN** the player sees a message that saving failed
- **AND** the game keeps running
