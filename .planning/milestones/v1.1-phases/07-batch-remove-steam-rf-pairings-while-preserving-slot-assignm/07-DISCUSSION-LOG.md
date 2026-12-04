# Phase 7: Batch-remove Steam RF pairings while preserving slot assignments - Discussion Log

> Audit trail only. Planning decisions are recorded in 07-CONTEXT.md.

**Date:** 2026-12-04
**Phase:** 07-Batch-remove Steam RF pairings while preserving slot assignments
**Areas discussed:** Slot selection, Confirmation, Persistence, Interrupted connection

The user selected all four areas.

## Slot selection

| Question | Options presented | User decision |
|---|---|---|
| When to show checkboxes? | After clicking Remove multiple… / Immediately beside occupied slots | After clicking Remove multiple… |
| Include Select all? | Select all occupied slots / Individual selection only | Each occupied slot is selected individually. |
| Minimum selection? | One or more / Two or more | Allow removal from one selected slot. |
| Cancel confirmation? | Retain selection / Clear selection | Return to selection and retain checked slots. |

## Confirmation

| Question | Options presented | User decision |
|---|---|---|
| How should the confirmation show disconnects? | Per-slot state and warning / Slot numbers with a separate warning | List each selected physical slot with its current connection state and an inline disconnect warning for connected controllers. |
| What if the connection state changes while the confirmation is open? | Refresh in place / Keep the state at opening with a general warning | Refresh the displayed state and warnings in place. |
| What if a selected slot changes its saved pairing? | Close and deselect affected slots / Refresh confirmation and require new approval | Close the confirmation, deselect changed slots, and retain the other selections. |
| What should the confirmation action say? | Count in action label / Fixed action label | Show the number of pairings, with singular or plural as appropriate. |

## Persistence

| Question | Options presented | User decision |
|---|---|---|
| What if the receiver cannot save the entire deletion? | All or nothing / Allow partial results | Commit all selected removals atomically. A failed save retains all selected pairings. |
| What should happen after an acknowledged save failure? | Retain selection / Clear selection | Show the error, retain the selection, and allow the user to reopen confirmation. |
| What should happen after a confirmed save? | Return to normal card / Remain in selection mode | Return to the normal card, show freed physical slots, and report how many pairings were removed. |
| Where should the pending save status appear? | Status in the card / Status in the confirmation dialog | Close the dialog and show pending status in the card. Keep selection visible and temporarily disable selection changes and repeat submission. |

## Interrupted connection

| Question | Options presented | User decision |
|---|---|---|
| What if the original pairings are all still present after reconnect? | Restore selection / Return to normal card | Restore the selection and let the user reopen confirmation explicitly. |
| What if the reconciliation read fails after reconnect? | Manual read retry / Automatic repeated reads | Keep the outcome unconfirmed and offer Retry check to repeat the read only. Keep repeat deletion unavailable until slot state is known. |
| How should the UI handle a divergent readback? | Close attempt and require fresh selection / Restore only unchanged selections | Show the observed state of each selected slot and close the attempt. Require a new selection and confirmation for subsequent deletion. |
| What should happen if another receiver is connected? | Show pending notice while allowing independent use / Show no notice until the original receiver returns | Show its normal card and briefly indicate that another receiver has a pending outcome. Allow managing the connected receiver independently. Only the original receiver can resolve its pending operation. |

## Agent Discretion

None recorded.

## Deferred Ideas

None raised.
