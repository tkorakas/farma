# game-clock Specification

## Purpose

Keeps in-game time for the whole simulation: days and hours, the day/night cycle, and the player's
pause and speed controls. Every timed system (growth, needs, travel, payments) is driven by this clock.

## Requirements

### Requirement: Game starts on day 1 at 06:00
A new game SHALL begin on day 1 at 06:00, paused at 1× speed selected.

#### Scenario: New game start time
- **WHEN** the player starts a new game
- **THEN** the clock shows "Day 1, 06:00"
- **AND** the game is paused

### Requirement: Simulation advances in fixed steps
The simulation SHALL advance in fixed time steps of in-game time, independent of the display frame rate, so the same inputs always produce the same game state.

#### Scenario: Frame rate does not change outcomes
- **GIVEN** two runs of the same game with the same player commands
- **WHEN** one runs at 30 FPS and the other at 144 FPS for the same in-game duration
- **THEN** both reach an identical game state

#### Scenario: Slow frames catch up within a limit
- **WHEN** a single frame takes much longer than usual (e.g. the tab was in the background)
- **THEN** the simulation advances at most a bounded number of steps for that frame instead of freezing the game to catch up

### Requirement: Day length at normal speed
At 1× speed, the daytime period from 06:00 to 22:00 SHALL take about 4 real minutes.

#### Scenario: One working day at 1×
- **WHEN** the game runs unpaused at 1× from 06:00
- **THEN** the clock reaches 22:00 after about 240 real seconds

### Requirement: Nights pass quickly
Between 22:00 and 06:00 the clock SHALL run much faster than daytime, so a night takes only a few real seconds at 1×.

#### Scenario: Night fast-forward
- **WHEN** the clock passes 22:00 on day N while unpaused
- **THEN** it reaches 06:00 on day N+1 within about 10 real seconds at 1×

### Requirement: Speed controls
The player SHALL be able to pause and set speed to 1×, 2× or 4×, by toolbar buttons or keyboard (Space toggles pause, keys 1/2/3 pick 1×/2×/4×).

#### Scenario: Change speed
- **WHEN** the player presses 3 while the game is running at 1×
- **THEN** in-game time advances four times as fast

#### Scenario: Toggle pause
- **WHEN** the player presses Space while the game is running
- **THEN** in-game time stops
- **AND** pressing Space again resumes at the previously selected speed

#### Scenario: Picking a speed while paused
- **WHEN** the player picks 2× while paused
- **THEN** the game unpauses at 2×

### Requirement: Paused game still accepts input
While paused, the player SHALL still be able to move the camera and inspect the map.

#### Scenario: Inspect while paused
- **WHEN** the game is paused and the player clicks a tile
- **THEN** the tile info panel opens and the clock does not move

### Requirement: Clock display
The top bar SHALL show the current day and time as "Day N, HH:MM" and highlight the active speed.

#### Scenario: Display updates
- **WHEN** in-game time advances from 07:59 to 08:00 on day 3
- **THEN** the top bar reads "Day 3, 08:00"

### Requirement: Day change event
The clock SHALL signal the start of each new day at 06:00, so that daily systems can react to it.

#### Scenario: New day signal
- **WHEN** the clock moves from day 4 into day 5 at 06:00
- **THEN** exactly one new-day signal for day 5 is raised
