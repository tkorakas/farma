# Proposal

## Why

The farm has nowhere to keep things, and the farmer can't carry anything. Seeds, fertilizer,
harvests and eggs all need somewhere to be stored and a way to get to where they're used. This
change adds the first physical inventory: goods stored in the farmhouse and a small pack the farmer
carries, with the player deciding what goes in the pack. Crops and chickens build on it later.

The player never holds items. The player gives orders, and the farmer walks to the farmhouse to
load or unload the pack. This keeps the orders-from-above model in `docs/DESIGN.md`.

## What Changes

- **Items**: a catalog of item types. Each type has a name, a stack limit, and whether it is
  *usable* (it can go in the farmer's pack and be applied to the world, like seeds or
  fertilizer). Other goods (eggs, for example) can only be stored.
- **Inventories**: a fixed number of slots, each empty or holding one stack of a single item type.
  Capacity is counted in slots.
- **Farmhouse storage**: the farmhouse has a 30-slot inventory. It is the only storage for now.
- **Farmer pack**: the farmer has a 10-slot inventory, holding usable items only.
- **Storage window**: clicking any farmhouse tile opens a window listing the farmhouse's slots,
  and how many are in use.
- **Fetch order**: clicking a usable stack in the storage window queues a *fetch* job. The farmer
  walks to the farmhouse door and loads up to one full stack into a free pack slot.
- **Store order**: right-clicking a pack slot queues a *store* job. The farmer walks to the
  farmhouse door and unloads that slot into storage.
- **Reservations**: a queued fetch or store reserves its stock and slot as soon as it is ordered,
  so two orders can't claim the same items or space. Cancelling the job releases them.
- **Quick bar**: a 10-slot bar at the bottom of the screen showing the farmer's pack. Slots with a
  pending fetch or store are shown as pending. The player can select one slot as the active brush.
  The brush does nothing yet; crops will use it.
- The build toolbar moves from the bottom centre to make room for the quick bar.

## Capabilities

### New Capabilities
- `inventory`: item types, slot-based inventories, farmhouse storage, the farmer's pack, fetch and
  store transfers with reservations, the storage window and the quick bar.

### Modified Capabilities
- `worker-jobs`: jobs can carry details beyond a target structure (item, amount, slots). Two new
  job types, fetch and store. Cancelling or dropping a job releases its reservations.
- `farm-map`: clicking a farmhouse tile also opens the storage window.

## Non-goals (later changes)

- Starting stock. The farmhouse starts empty until a change adds a source of items.
- Using items: planting, fertilizing, and any action for the brush.
- Number-key hotkeys for the bar. Keys 1 to 3 stay as game speed.
- Drag and drop between windows, splitting stacks, or choosing a quantity.
- More storage buildings, item age and spoilage (`add-chickens-and-storage`), and selling.

## Impact

- `src/sim`: new item catalog and inventory module, inventory on the farmhouse and the farmer,
  fetch and store job handlers, job details, new commands, plus tests.
- `src/ui`: storage window, quick bar, toolbar moved, brush selection held on `Game` (UI state,
  not sim).
- `add-chickens-and-storage` lists `inventory` as a modified capability. After this change, that
  holds: it should add age and spoilage on top of this inventory.
