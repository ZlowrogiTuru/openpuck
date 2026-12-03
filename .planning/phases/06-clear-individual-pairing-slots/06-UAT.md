---
status: testing
phase: 06-clear-individual-pairing-slots
source: [06-VERIFICATION.md]
started: 2026-12-03T13:36:19Z
updated: 2026-12-03T13:36:19Z
---

## Current Test

number: 1
name: Final configurator compatibility, inventory and cancellation
expected: |
  Older OpenPuck shows the update message and ReversePuck hides the card. The final image shows four correct physical rows in a sparse layout, exposes loading and unavailable states, fits at 320 CSS px, and returns focus on Keep or Escape with zero removal sends.
awaiting: user response

## Tests

### 1. Final configurator compatibility, inventory and cancellation
expected: Older OpenPuck shows the update message and ReversePuck hides the card. The final image shows four correct physical rows in a sparse layout, exposes loading and unavailable states, fits at 320 CSS px, and returns focus on Keep or Escape with zero removal sends.
result: [pending]

### 2. Final-image live removal in Steam mode
expected: Hold input with two Steam bonds present. The warning identifies the connected slot, approval sends confirmed-live byte 1, and a saved reply precedes selected neutral input and bounded 0x79 disconnect notifications. Retained input continues without reboot. An offline-to-live transition requires fresh connected confirmation.
result: [pending]

### 3. Final-image live removal in a WebUSB-enabled translated mode
expected: Remove a controller while it holds buttons and, where presented, lizard keys. The old mapping releases selected host state, retained input continues on its original mapping, and the receiver stays up.
result: [pending]

### 4. Checked removal save failures on a bench build
expected: Induce open, short write, sync, close and rename failures where the seam supports them. Result 2 preserves selected and retained flash records and live input. Record unavailable fault cases and restore the final image.
result: [pending]

### 5. Interrupted removal and same-board readback on hardware
expected: Exercise interruption before save, dropped acknowledgment after save while still connected, unreadable readback, foreign board with a free target index, and intended-board reattach with a changed descriptor. Check manual chooser when authorization is needed. A fresh intended-board read alone resolves occupied or free, and exactly one removal is sent.
result: [pending]

### 6. Legacy staged restore isolation across USB sessions
expected: With a pending removal, stage a RAM-only clear via 0x0D and cycle USB while retaining RAM. The old ticket is rejected and inventory is withheld before 0x0E. A failed save keeps the guard active. Reconcile read-only after checked commit and restart or actual discard.
result: [pending]

### 7. Final-image physical repower with Steam input, BLE and settings
expected: With the original puck unplugged, physically repower OpenPuck after removal. The selected index stays free, retained Steam controllers reconnect and send input at their original indices without re-pairing, the paired Xbox Series X|S 1914 reconnects via BLE, and a non-default saved setting persists.
result: [pending]

### 8. Physical refill by Backup & clone
expected: Prepare the selected vacancy as the first free index. Transfer from an original puck, then unplug it. OpenPuck fills the intended index, retains other indices and delivers host input from the transferred Steam Controller.
result: [pending]

### 9. Physical same-boot native pairing refill
expected: Pair into the prepared vacancy without rebooting. Verify selection of the intended index, retained indices, first new host input and no old input or disconnect reports after new input begins.
result: [pending]

## Summary

total: 9
passed: 0
issues: 0
pending: 9
skipped: 0
blocked: 0

## Gaps
