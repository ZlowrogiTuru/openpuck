# Phase 7: Batch-remove Steam RF pairings while preserving slot assignments - Context

**Gathered:** 2026-12-04
**Status:** Ready for planning

<domain>
## Phase Boundary

Remove selected saved Steam RF pairings in one operation from the connected OpenPuck WebUSB configurator. Preserve the physical slot assignments of all unselected pairings, Xbox BLE pairings, and receiver settings.

</domain>

<decisions>
## Implementation Decisions

### Slot selection

- **D-01:** Show checkboxes for occupied slots after the user clicks “Remove multiple…”.
- **D-02:** Each occupied slot is selected individually.
- **D-03:** Allow removal from one selected slot.
- **D-04:** When the user cancels confirmation, return to selection and retain checked slots.

### Confirmation

- **D-05:** List each selected physical slot with its current connection state and an inline disconnect warning for connected controllers.
- **D-06:** Refresh the displayed state and warnings in place.
- **D-07:** Close the confirmation, deselect changed slots, and retain the other selections.
- **D-08:** Show the number of pairings, with singular or plural as appropriate.

### Persistence

- **D-09:** Commit all selected removals atomically. A failed save retains all selected pairings.
- **D-10:** Show the error, retain the selection, and allow the user to reopen confirmation.
- **D-11:** Return to the normal card, show freed physical slots, and report how many pairings were removed.
- **D-12:** Close the dialog and show pending status in the card. Keep selection visible and temporarily disable selection changes and repeat submission.

### Interrupted connection

- **D-13:** Restore the selection and let the user reopen confirmation explicitly.
- **D-14:** Keep the outcome unconfirmed and offer Retry check to repeat the read only. Keep repeat deletion unavailable until slot state is known.
- **D-15:** Show the observed state of each selected slot and close the attempt. Require a new selection and confirmation for subsequent deletion.
- **D-16:** Show its normal card and briefly indicate that another receiver has a pending outcome. Allow managing the connected receiver independently. Only the original receiver can resolve its pending operation.
- Reconcile an unconfirmed outcome automatically from a fresh read when the same receiver reconnects. If every selected slot is empty, report the confirmed result and return to the normal card. Never resend deletion as part of reconciliation.
</decisions>

<canonical_refs>
## Canonical References

- `.planning/ROADMAP.md` — Phase 7 scope and dependency on Phase 6.
- `.planning/REQUIREMENTS.md` — Phase 6 requirements PAIR-03 through PAIR-06 establish the individual removal behavior.
- `.planning/PROJECT.md` — OpenPuck configurator and receiver constraints.
- `.planning/phases/06-clear-individual-pairing-slots/06-CONTEXT.md` — Physical slot identity, active-controller removal and same-receiver recovery.
- `.planning/phases/06-clear-individual-pairing-slots/06-VERIFICATION.md` — Verification evidence and outstanding hardware UAT for the dependency.

</canonical_refs>

<code_context>
## Existing Code Insights

- `docs/index.html` contains the Steam RF pairings card in the Controller tab and the existing per-slot removal, confirmation, and WebUSB readback flow.
- `OpenPuck/webusb_config.cpp` handles WebUSB pairing operations. `OpenPuck/bonds.cpp` owns persistent Steam RF records, and `OpenPuck/rf_link.cpp` owns live link state.
- `OpenPuck/usb_mount.cpp` maps USB presentation slots to physical bond slots. The selection, confirmation and readback use physical slots.

</code_context>

<specifics>
## Specific Ideas

Use “Remove multiple…” to enter selection mode, “Remove 2 pairings” as an example confirmation label, and “Retry check” for a manual recovery read.

</specifics>

<deferred>
## Deferred Ideas

None raised.

</deferred>

---

*Phase: 07-Batch-remove Steam RF pairings while preserving slot assignments*
*Context gathered: 2026-12-04*
