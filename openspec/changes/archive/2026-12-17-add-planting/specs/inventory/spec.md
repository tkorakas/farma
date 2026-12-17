# Spec Delta

## MODIFIED Requirements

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
