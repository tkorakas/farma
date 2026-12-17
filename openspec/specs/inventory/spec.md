# inventory Specification

## Purpose

Defines how goods are held on the farm: item types, slot-based inventories in the farmhouse and in
the farmer's pack, how the farmer moves goods between them on the player's orders, and the
storage window and quick bar that show them.

## Requirements

### Requirement: Item types
The game SHALL define a fixed set of item types. Each has a name, a stack limit and a usable flag. Wheat seeds, tomato seeds and fertilizer are usable. Eggs are not usable.

#### Scenario: Usable flag
- **WHEN** the item catalog is read
- **THEN** wheat seeds, tomato seeds and fertilizer are marked usable
- **AND** eggs are marked not usable

### Requirement: Slot-based inventory
An inventory SHALL have a fixed number of slots. Each slot is empty or holds one stack: a single item type with a quantity from 1 up to that type's stack limit. Capacity is counted in slots.

#### Scenario: Stack limit respected
- **WHEN** items are added to an inventory
- **THEN** no slot ever holds more than its item type's stack limit
- **AND** no slot holds two item types

#### Scenario: Adding merges before filling empty slots
- **WHEN** wheat seeds are added to storage that already has a partly filled wheat-seed stack
- **THEN** that stack is filled up to the stack limit first
- **AND** any remainder goes into empty slots

#### Scenario: Adding that does not fit changes nothing
- **WHEN** items are added and the whole amount does not fit
- **THEN** the inventory is unchanged

### Requirement: Farmhouse storage
The farmhouse SHALL have an inventory of 30 slots that can hold any item type. A new game starts with it empty.

#### Scenario: Empty at start
- **WHEN** a new game starts
- **THEN** the farmhouse storage has 30 slots, all empty

### Requirement: Farmer pack
The farmer SHALL carry a pack: an inventory of 10 slots that only ever holds usable items. A new game starts with it empty.

#### Scenario: Empty pack at start
- **WHEN** a new game starts
- **THEN** the farmer's pack has 10 slots, all empty

### Requirement: Order a fetch
The player SHALL be able to order a fetch from a farmhouse slot holding a usable item. It queues one fetch job for the smaller of the available quantity and the stack limit, into the first pack slot that is empty and not pending. The order is refused if the item is not usable, nothing is available, or no such pack slot exists.

#### Scenario: Fetch queued
- **WHEN** the farmhouse holds 20 wheat seeds in one slot and the player orders a fetch from it
- **THEN** a fetch job for 20 wheat seeds is queued
- **AND** the first empty pack slot is shown as pending

#### Scenario: Goods that are not usable cannot be fetched
- **WHEN** the player orders a fetch from a slot holding eggs
- **THEN** no job is queued

#### Scenario: Pack full
- **WHEN** every pack slot is filled or pending and the player orders a fetch
- **THEN** no job is queued

### Requirement: Order a store
The player SHALL be able to order a store for a pack slot that holds a stack and is not pending. It queues one store job for that whole stack. The order is refused if the farmhouse storage could not take the whole stack, counting the reservations of jobs already queued, or if plant jobs reserve seeds from that slot.

#### Scenario: Store queued
- **WHEN** a pack slot holds 5 fertilizer and the player orders a store for it
- **THEN** a store job for that slot is queued and the slot is shown as pending

#### Scenario: Storage full
- **WHEN** the farmhouse storage cannot fit the stack and the player orders a store
- **THEN** no job is queued

#### Scenario: Seeds reserved for planting
- **WHEN** a pack slot holds 20 wheat seeds and 3 plant jobs reserve seeds from it, and the player orders a store for it
- **THEN** no job is queued

### Requirement: Reservations
A queued or in-progress fetch, store or plant job SHALL reserve what it uses. A fetch reserves its quantity in its farmhouse slot and its target pack slot. A store reserves its pack slot and the storage room it needs. A plant job reserves one seed in its pack slot. No other order can claim reserved items or space. A reservation ends when its job leaves the queue for any reason.

#### Scenario: Reserved stock not fetched twice
- **WHEN** a fetch for all 20 wheat seeds in a farmhouse slot is queued and the player orders another fetch from that slot
- **THEN** the second order is refused

#### Scenario: Cancel releases the reservation
- **WHEN** the player cancels a queued fetch
- **THEN** the farmhouse slot's quantity is available again and the pack slot is no longer pending

#### Scenario: Seeds reserved by planting
- **WHEN** a pack slot holds 5 wheat seeds and 5 plant jobs from it are queued
- **THEN** a sixth plant order from that slot is refused

### Requirement: Transfer jobs
Fetch and store jobs SHALL be worked at the farmhouse door tile and need 5 game minutes of work. When a job completes, the whole transfer is applied at once: a fetch moves its items from the farmhouse slot into its pack slot, and a store moves the pack slot's stack into farmhouse storage. If the transfer can no longer be applied in full, nothing moves and the job ends.

#### Scenario: Fetch completes
- **WHEN** the farmer finishes a fetch job for 20 wheat seeds
- **THEN** the farmhouse slot has 20 fewer wheat seeds
- **AND** the target pack slot holds 20 wheat seeds

#### Scenario: Store completes
- **WHEN** the farmer finishes a store job for a pack slot holding 5 fertilizer
- **THEN** that pack slot is empty
- **AND** farmhouse storage holds 5 more fertilizer

#### Scenario: Nothing lost when a transfer cannot apply
- **WHEN** a transfer job's source no longer holds the items it needs
- **THEN** the job leaves the queue and neither inventory changes

### Requirement: Storage window
Clicking any tile of the farmhouse SHALL open a storage window showing every farmhouse slot with its item and quantity, the number of slots in use out of the total, and the quantity of each stack reserved by queued fetches. Usable stacks can be clicked to order a fetch. Stacks of goods that are not usable are shown dimmed and cannot be clicked. Escape or the close button closes the window.

#### Scenario: Open the window
- **WHEN** the player clicks a farmhouse tile
- **THEN** the storage window opens, listing all 30 slots and "0 / 30" slots in use for an empty farmhouse

#### Scenario: Click to fetch
- **WHEN** the window is open and the player clicks a stack of fertilizer
- **THEN** a fetch order for that slot is sent

#### Scenario: Close the window
- **WHEN** the storage window is open and the player presses Escape
- **THEN** the window closes

### Requirement: Quick bar
The game SHALL always show a quick bar of 10 slots at the bottom centre of the screen, mirroring the farmer's pack. Each slot shows its item and quantity, or empty, and shows when a fetch or store is pending for it. A slot with seeds reserved by plant jobs also shows how many of its seeds are free. Right-clicking a filled slot that is not pending orders a store.

#### Scenario: Bar mirrors the pack
- **WHEN** a fetch of 20 wheat seeds into pack slot 1 completes
- **THEN** quick bar slot 1 shows wheat seeds and 20

#### Scenario: Pending shown
- **WHEN** a fetch into pack slot 2 is queued
- **THEN** quick bar slot 2 is marked pending until the job completes or is cancelled

#### Scenario: Right-click to store
- **WHEN** the player right-clicks a filled quick bar slot
- **THEN** a store order for that slot is sent and no browser menu appears

#### Scenario: Free seeds shown
- **WHEN** pack slot 1 holds 20 wheat seeds and 6 plant jobs from it are queued
- **THEN** quick bar slot 1 shows that 14 of its seeds are free

### Requirement: Active brush slot
Left-clicking a filled quick bar slot SHALL make it the active slot, which is highlighted. Clicking the active slot again clears it. At most one slot is active, and an empty slot is never shown as active. When the active slot holds seeds, it is the seed brush used for planting. Other items in the active slot have no effect on the game yet.

#### Scenario: Select and deselect
- **WHEN** the player clicks a filled slot, then clicks it again
- **THEN** it is highlighted after the first click and not highlighted after the second

#### Scenario: Active slot emptied
- **WHEN** the active slot's stack is stored back to the farmhouse
- **THEN** no slot is shown as active

#### Scenario: Seeds become the brush
- **WHEN** the player makes a slot holding tomato seeds active
- **THEN** pressing on bed tiles orders tomato planting
