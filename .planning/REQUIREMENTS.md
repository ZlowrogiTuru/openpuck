# OpenPuck v1.1 Requirements

**Defined:** 2026-12-03

**Core value:** A paired controller reconnects reliably whenever OpenPuck powers on.

## v1.1 Requirements

### Individual Steam RF pairing removal

- [ ] **PAIR-03:** Users can see which physical Steam RF slots are occupied on the connected OpenPuck, including slots for offline controllers.
- [ ] **PAIR-04:** Users can confirm removal of one occupied slot. Canceling leaves all saved data intact.
- [ ] **PAIR-05:** The configurator shows the slot as free after the receiver confirms that it saved the deletion, or after a fresh receiver read establishes that it is free when the reply is lost.
- [ ] **PAIR-06:** Other pairings and receiver settings survive a physical power cycle after deletion. Users can reuse the freed slot through pairing or pairing transfer.

### Batch Steam RF pairing removal

- [ ] **PAIR-07:** Users can select one or more occupied physical Steam RF slots, review each selected slot's current connection state and disconnect warning, and cancel confirmation while retaining their selection. Replacing a selected pairing invalidates its confirmation.
- [ ] **PAIR-08:** OpenPuck saves all selected removals in one transaction. An acknowledged failure preserves every selected pairing and lets the user retry through a fresh confirmation. Success reports the removal count and frees only the selected physical slots while preserving Xbox BLE pairings and receiver settings.
- [ ] **PAIR-09:** After an interrupted batch removal, the configurator uses fresh readback from the original receiver to classify the outcome without resending the deletion. Users can retry a failed read and manage a different receiver independently.

## Future Requirements

None identified for this capability.

## Out of Scope

| Feature | Reason |
|---------|--------|
| Slot compaction | Individual and batch removal preserve the physical assignments of other pairings. |
| Changes to Xbox BLE Forget or ReversePuck removal | The milestone targets the Steam RF slots on OpenPuck. |

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| PAIR-03 | Phase 6 | Pending |
| PAIR-04 | Phase 6 | Pending |
| PAIR-05 | Phase 6 | Pending |
| PAIR-06 | Phase 6 | Pending |
| PAIR-07 | Phase 7 | Implemented, hardware UAT pending |
| PAIR-08 | Phase 7 | Implemented, hardware UAT pending |
| PAIR-09 | Phase 7 | Implemented, hardware UAT pending |

**Coverage**

- v1.1 requirements: 7
- Mapped to phases: 7
- Unmapped: 0
