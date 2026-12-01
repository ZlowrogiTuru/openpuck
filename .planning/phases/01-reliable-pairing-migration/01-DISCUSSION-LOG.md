# Phase 1 — Reliable pairing migration discussion log

The phase context records the decisions for planning. This log preserves the alternatives considered.

**Date:** 2026-12-01

## Read failure and retry

**How should the browser retry a stalled read?**

- Show an error and offer a retry
- Retry once automatically

**Decision.** End the attempt with an error and let the user click Read pairings again.

**What should the error message show?**

- A plain-language reason and next step
- The same guidance plus technical details

**Decision.** Show a plain-language reason and next step.

**What happens to earlier pairings if a new read fails?**

- Keep the earlier pairings and label them clearly
- Clear the earlier pairings

**Decision.** Keep the earlier pairings and clearly identify them as coming from the previous successful read.

**What should the browser show during a read?**

- One status message
- Stage-by-stage status

**Decision.** Show Reading pairings… and disable the read button until the attempt finishes.

## Pairings already on OpenPuck

**How should copying handle duplicates?**

- Skip duplicates and copy the missing pairings
- Ask before copying the missing pairings

**Decision.** Skip duplicates and copy missing pairings while preserving existing pairings.

**What if there are too few free slots?**

- Copy nothing and explain how many slots to free
- Copy as many as fit

**Decision.** Copy nothing, retain the source pairings for retry, and report how many slots to free.

**What if all source pairings already exist on the target?**

- Report the result and clear the held copy
- Report the result and keep the held copy

**Decision.** Report that all pairings are already on this OpenPuck, clear the held copy, and leave the receiver running.

**Should we discuss interrupted writes?**

- Discuss interrupted writes
- Move on to copy confirmation

**Decision.** Discuss interrupted writes.

**How should copying recover from an interrupted write?**

- Retry manually
- Resume automatically after reconnection

**Decision.** Keep the source pairings, prompt the user to reconnect OpenPuck and retry manually, then check the target and copy only missing pairings.

## Copy confirmation

**What should the user see after copying?**

- Confirmation and instructions for checking the connection
- Brief confirmation

**Decision.** Show the copied count, explain that OpenPuck is rebooting, and ask the user to keep the original puck unplugged, turn on the controller, and check that the host receives input.

**When should the browser show success?**

- Once OpenPuck confirms the write
- After reboot and another pairing read

**Decision.** Show success once OpenPuck confirms the write. Keep the source pairings for retry if confirmation does not arrive.

**Should success include the number of skipped duplicates?**

- Show both counts when duplicates were skipped
- Show the copied count only

**Decision.** Show the skipped count when any duplicates were skipped, alongside the copied count.

**Where should the result appear?**

- Copy dialog and pairing section
- Copy dialog only

**Decision.** Show the result in the copy dialog and keep it visible in the pairing section after reconnecting to OpenPuck.

## Hardware verification

**Which host configurations should be covered?**

- Usual setup
- Two configurations

**Decision.** Use the usual setup and record the actual OS and USB mode.

**How should the target be prepared?**

- Target missing the test pairing
- Empty pairing list

**Decision.** Use a target without the specific test pairing. Other pairings may remain.

**How many power cycles should be tested?**

- One cycle
- Three cycles

**Decision.** Run three cycles and check reconnect and host input after each.

**Should the controller stay powered?**

- Keep it on for all cycles
- Start the controller after the receiver on the third cycle

**Decision.** Keep the controller switched on throughout all three cycles.

The user selected all four areas and approved saving the context after reviewing the hardware test approach.
