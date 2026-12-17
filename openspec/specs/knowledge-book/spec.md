# knowledge-book Specification

## Purpose

Lets the player look up real-world facts about every plant that exists in the game, so they learn how crops actually grow while they play the farm.

## Requirements

### Requirement: Open and close the book
The player SHALL be able to open the knowledge book from a toolbar button or its key, and close it with the same key, its close button or Escape. Opening it SHALL NOT pause the game or change any game state.

#### Scenario: Open by key
- **WHEN** the player presses the book key while the book is closed
- **THEN** the book opens and the game clock keeps running

#### Scenario: Close by Escape
- **WHEN** the book is open and the player presses Escape
- **THEN** the book closes

#### Scenario: Typing is not a shortcut
- **WHEN** the search box has focus and the player types letters that are also shortcuts
- **THEN** the letters go into the search box and trigger no shortcut

### Requirement: Only game plants are listed
The book SHALL list exactly the plant species that exist in the game, one entry each, ordered by name. It SHALL NOT list plants that are not in the game.

#### Scenario: Current species
- **WHEN** the book is opened in a game that has wheat and tomato
- **THEN** the list shows Tomato and Wheat and nothing else

#### Scenario: New species appears
- **WHEN** a new species is added to the game with its entry
- **THEN** the book lists it with no other change

### Requirement: Search
The book SHALL have a search box that filters the list as the player types. A plant matches when the text, ignoring case and accents, appears in its name, its botanical name or its family. An empty search shows every plant. When nothing matches, the book SHALL say so.

#### Scenario: Match by common name
- **WHEN** the player types "tom"
- **THEN** only Tomato is listed

#### Scenario: Match by botanical name
- **WHEN** the player types "solanum"
- **THEN** Tomato is listed

#### Scenario: Case is ignored
- **WHEN** the player types "WHEAT"
- **THEN** Wheat is listed

#### Scenario: No match
- **WHEN** the player types text that matches no plant
- **THEN** the list is empty and the book shows a "no plants found" message

### Requirement: Entry content
Selecting a plant SHALL show its entry: common and botanical name, family, a short description, and sections for growing conditions (sun, soil, water), pests and diseases, harvest and storage, and companion plants. The entry SHALL also show the plant's game art.

#### Scenario: Open an entry
- **WHEN** the player selects Tomato in the list
- **THEN** the entry shows its names, family, description and each of the sections

#### Scenario: First plant selected
- **WHEN** the book opens and nothing was selected before
- **THEN** the first plant in the list is shown

### Requirement: In-game numbers match the game
The entry SHALL show how this plant behaves in the game: days to ripe, days between waterings, and how many harvests it gives. These values SHALL be read from the plant's current game definition, not written into the entry text.

#### Scenario: Retuned growth time
- **WHEN** the growth time of tomato is changed in the balance config
- **THEN** the book shows the new number of days with no change to the entry

### Requirement: Every plant has a sourced entry
Every species in the game SHALL have a complete entry, and every entry SHALL list at least one source it was written from. A species without a complete, sourced entry SHALL fail the project's tests.

#### Scenario: Missing entry
- **WHEN** a species is added to the game without an entry
- **THEN** the test suite fails and names the species

#### Scenario: Entry without a source
- **WHEN** an entry has no sources
- **THEN** the test suite fails and names the species

#### Scenario: Sources are shown
- **WHEN** the player opens an entry
- **THEN** its sources are listed at the bottom with their names
