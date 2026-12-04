# Phase 1 — Reliable pairing migration

**Gathered:** 2026-12-01  
**Status:** Ready for planning

<domain>

## Phase Boundary

Restore reading Steam Controller pairings from an original puck in the browser, copy them to OpenPuck, and verify that the controller reconnects and delivers input to the host after power cycling. This covers PAIR-01 and PAIR-02.

</domain>

<decisions>

## Implementation Decisions

### Read failure and retry

- **D-01:** Show “Reading pairings…” and disable the read button while an attempt is active.
- **D-02:** End a stalled attempt with a plain-language reason and actionable next step. Restore the read button so the user can retry manually.
- **D-03:** Keep pairings from the last successful read when a later attempt fails and clearly identify the held pairings as coming from the earlier read.

### Pairings already on OpenPuck

- **D-04:** Skip duplicates, copy missing pairings, and preserve existing pairings and settings.
- **D-05:** If the missing pairings exceed available slots, leave the target untouched, show how many slots to free, and retain the source pairings for retry.
- **D-06:** If all source pairings already exist on the target, report that result, clear the held copy, and leave the receiver running.
- **D-07:** On interrupted or unconfirmed writes, retain the source pairings and prompt the user to reconnect OpenPuck and retry manually. Recheck the target before copying and write only the missing pairings.

### Copy confirmation

- **D-08:** Report success once OpenPuck confirms the write. If confirmation does not arrive, retain the source pairings for retry.
- **D-09:** Report the number copied and the number of skipped duplicates when any were skipped. Explain the reboot and ask the user to keep the original puck unplugged, turn on the controller, and check that input reaches the host.
- **D-10:** Show the outcome in the copy dialog and keep it visible in the pairing section after reconnecting to OpenPuck.

### Hardware verification

- **D-11:** Use the user's usual configuration and record the actual OS and USB mode in the test results. The exact values are open.
- **D-12:** Verify that the target starts without the test controller's pairing. Other pairings may remain.
- **D-13:** Copy the pairing from the original puck, disconnect the original puck, and power-cycle OpenPuck three times while the controller stays switched on. After each cycle verify that the controller reconnects without pairing again and that input reaches the host.

</decisions>

<canonical_refs>

## Canonical References

- `.planning/ROADMAP.md` Phase 1 defines the goal and success criteria.
- `.planning/REQUIREMENTS.md` defines PAIR-01 and PAIR-02.
- `.planning/PROJECT.md` records the reported stall, reconnect symptom, and hardware constraints.
- `docs/index.html` contains the browser read, copy, and status flow.
- `OpenPuck/webusb_config.cpp` handles WebUSB requests. `OpenPuck/bonds.cpp` and `OpenPuck/rf_link.cpp` handle bond persistence and RF reconnect.
- `docs/TESTING_GUIDE.md` documents physical pairing, reconnect, and host input checks.

</canonical_refs>

<code_context>

## Existing Code Insights

- The clone flow caches source pairings in local storage so a user with one USB port can swap receivers, including across reloads.
- `cloneWrite()` reads target slots, filters duplicate bond keys, checks capacity before writing, and uses the existing copy dialog and reboot flow.
- The current success path follows completion of the commit/reboot USB send. Trace the existing firmware response and persistence behavior when planning confirmation. The relationship between the reported read stall and reconnect failure remains open.

</code_context>

<specifics>

## Specific Ideas

Use a single “Reading pairings…” status. For a stalled read, explain that the original puck stopped responding and give a manual retry instruction appropriate to the failure.

</specifics>

<deferred>

## Deferred Ideas

None raised.

</deferred>
