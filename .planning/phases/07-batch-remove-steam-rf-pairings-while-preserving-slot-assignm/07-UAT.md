---
status: testing
phase: 07-batch-remove-steam-rf-pairings-while-preserving-slot-assignm
source: [07-VERIFICATION.md]
started: 2026-12-04T06:35:46Z
updated: 2026-12-04T06:35:46Z
---

## Current Test

number: 1
name: Compatibility
expected: Check v27 where available, v28, v29, the prior panel against v29, and ReversePuck. Legacy controls and wire formats behave as before. Batch controls appear only for v29 OpenPuck in the new panel.
awaiting: operator response

## Tests

### 1. Compatibility
expected: Check v27 where available, v28, v29, the prior panel against v29, and ReversePuck. Legacy controls and wire formats behave as before. Batch controls appear only for v29 OpenPuck in the new panel.
result: [pending]

### 2. Keyboard, cancel, and races
expected: With sparse live and offline slots, select one or several with the keyboard. Cancel with the safe action and Escape. Check focus across polling, in-place live warnings, count grammar, and deselection of only replaced saved records. Cancellation sends zero removal commands.
result: [pending]

### 3. Pending state and live release
expected: Remove nonadjacent live and offline targets and retain an active controller in Steam and WebUSB-enabled translated modes where supported. The pending controls lock, selected host input is neutralized, and retained input stays at its original mapping. The card reports the selected vacancies and count.
result: [pending]

### 4. Save faults and durability
expected: Induce open, short write, sync, close, and rename faults where supported. Failed saves preserve all bonds and input, and fresh inventory permits new confirmation. On recoverable hardware, interrupt power around the save and verify that reboot shows all original records or all selected entries empty. Restore the final firmware and record unavailable fault stages as pending.
result: [pending]

### 5. Lost reply and identity
expected: Unplug before save, lose the reply after save, and reattach with same and changed descriptors where possible. Check all-original, all-empty, divergent, failed-read retry, and foreign-board behavior. Capture one removal per explicit approval and zero during recovery.
result: [pending]

### 6. Staged import boundary
expected: Stage a RAM-only legacy change during pending recovery and roll the USB session. Confirm that staged data cannot satisfy readback and that the old ticket cannot commit. Commit or discard staging safely, then verify read-only recovery against durable state.
result: [pending]

### 7. Physical persistence and refill
expected: Repower without the original puck attached. Verify vacancy, retained Steam index and input, paired Xbox BLE reconnect, and a non-default setting. Refill the intended vacancy using native pairing or original-puck transfer as fixtures permit and verify new input without a stale disconnect.
result: [pending]

## Summary

total: 7
passed: 0
issues: 0
pending: 7
skipped: 0
blocked: 0

## Gaps
