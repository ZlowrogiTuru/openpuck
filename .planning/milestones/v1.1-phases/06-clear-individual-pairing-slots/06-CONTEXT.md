# Phase 6: Clear individual pairing slots

**Gathered:** 2026-12-03
**Status:** Ready for planning

<domain>

## Phase Boundary

The WebUSB configurator lets users inspect all four physical Steam RF slots on a connected OpenPuck and remove one saved pairing. The removal preserves the other physical slot assignments, Xbox BLE pairings, and receiver settings through a power cycle. Users can refill the free slot through pairing or pairing transfer.

</domain>

<decisions>

## Implementation Decisions

### Placement

- **D-01:** Add a dedicated Steam RF pairings card in the Controller tab. Show all four physical slots in order, including free slots and slots occupied by offline controllers.

### Slot labels and confirmation

- **D-02:** Identify the pairing in the confirmation by physical slot number and connection state. Canceling leaves all saved data intact.

### Removal while connected

- **D-03:** Allow removal of an actively connected controller. Warn in the confirmation that removing its pairing will disconnect it.

### Recovery after interrupted removal

- **D-04:** If OpenPuck disconnects before the outcome is verified, keep the removal unconfirmed. When the same receiver reconnects, automatically read its slot state and resolve the outcome from that read. A different receiver's state cannot resolve the pending removal.
- A saved-deletion acknowledgment or a fresh read confirming the slot is empty is required before displaying it as free. A failed save leaves the slot occupied.

</decisions>

<canonical_refs>

## Canonical References

Downstream agents must read these before planning or implementing.

- `.planning/ROADMAP.md` defines the Phase 6 boundary, acceptance criteria, and hardware checks.
- `.planning/REQUIREMENTS.md` defines PAIR-03 through PAIR-06.
- `.planning/PROJECT.md` provides the milestone goal and receiver constraints.
- `.planning/milestones/v1-phases/01-reliable-pairing-migration/01-CONTEXT.md` records the pairing transfer and persistence decisions that Phase 6 builds on.

</canonical_refs>

<code_context>

## Existing Code Insights

- `docs/index.html` contains the Controller tab, the Xbox BLE **Forget** confirmation and status flow, and the pairing transfer UI. The confirmation flow provides a UI precedent.
- `OpenPuck/webusb_config.cpp` reports per-slot link status and supports reading all four stored Steam RF records. Review the existing read and write paths for reuse.
- `OpenPuck/bonds.cpp` owns Steam RF bond persistence, and `OpenPuck/rf_link.cpp` owns live RF link state. `OpenPuck/usb_mount.cpp` maps USB presentation slots to physical bond slots. Use the physical bond slot as the target of removal.

</code_context>

<specifics>

## Specific Ideas

An offline confirmation can identify the target as “Steam RF slot 3” and say that the controller is offline.

</specifics>

<deferred>

## Deferred Ideas

None raised.

</deferred>
