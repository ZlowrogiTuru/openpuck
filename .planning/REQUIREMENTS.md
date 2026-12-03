# OpenPuck v1.1 Requirements

**Defined:** 2026-12-03

**Core value:** A paired controller reconnects reliably whenever OpenPuck powers on.

## v1.1 Requirements

### Individual Steam RF pairing removal

- [ ] **PAIR-03:** Users can see which physical Steam RF slots are occupied on the connected OpenPuck, including slots for offline controllers.
- [ ] **PAIR-04:** Users can confirm removal of one occupied slot. Canceling leaves all saved data intact.
- [ ] **PAIR-05:** The configurator shows the slot as free after the receiver confirms that it saved the deletion, or after a fresh receiver read establishes that it is free when the reply is lost.
- [ ] **PAIR-06:** Other pairings and receiver settings survive a physical power cycle after deletion. Users can reuse the freed slot through pairing or pairing transfer.

## Future Requirements

None identified for this capability.

## Out of Scope

| Feature | Reason |
|---------|--------|
| Batch removal and slot compaction | The milestone covers one physical slot at a time and preserves the other slot assignments. |
| Changes to Xbox BLE Forget or ReversePuck removal | The milestone targets the Steam RF slots on OpenPuck. |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| PAIR-03 | Phase 6 | Pending |
| PAIR-04 | Phase 6 | Pending |
| PAIR-05 | Phase 6 | Pending |
| PAIR-06 | Phase 6 | Pending |

**Coverage**

- v1.1 requirements: 4
- Mapped to phases: 4
- Unmapped: 0
