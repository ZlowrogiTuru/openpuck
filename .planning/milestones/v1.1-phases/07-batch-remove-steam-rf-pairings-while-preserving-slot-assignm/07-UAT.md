---
status: complete
phase: 07-batch-remove-steam-rf-pairings-while-preserving-slot-assignm
source: [07-VERIFICATION.md]
started: 2026-12-04T06:35:46Z
updated: 2026-12-04T11:29:37Z
---

## Current Test

[testing complete]

## Tests

### 1. Compatibility
expected: Check OpenPuck v27 where available, v28, v29, and the prior panel against v29. Legacy controls and wire formats behave as before. Batch controls appear in the new panel with OpenPuck v29.
result: pass

### 2. Keyboard, cancel, and races
expected: With sparse live and offline slots, select one or several with the keyboard. Cancel with the safe action and Escape. Check focus across polling, in-place live warnings, count grammar, and deselection of only replaced saved records. Cancellation sends zero removal commands.
result: pass
note: The batch control was absent on v28 as expected. The receiver was updated to v29 without a factory reset. A USB read verified v29 and the same three occupied Steam RF slots. The operator then reported pass.

### 3. Pending state and live release
expected: Remove nonadjacent live and offline targets and retain an active controller in Steam and WebUSB-enabled translated modes where supported. The pending controls lock, selected host input is neutralized, and retained input stays at its original mapping. The card reports the selected vacancies and count.
result: pass
note: Operator reported pass.

### 4. Save faults and durability
expected: Induce open, short write, sync, close, and rename faults where supported. Failed saves preserve all bonds and input, and fresh inventory permits new confirmation. On recoverable hardware, interrupt power around the save and verify that reboot shows all original records or all selected entries empty. Restore the final firmware and record unavailable fault stages as pending.
result: pass
note: Operator reported pass on 2026-12-04. Earlier observations follow.
previously_blocked_by: physical-device
previous_reason: The operator lacks a fault-injection firmware build. Power interruption during a physical save remains unverified.
note: The firmware and panel suites passed all 43 cases. The firmware fixture injected open, short write, sync, close, and rename faults. The live USB interface was busy during the independent readback attempt.

### 5. Lost reply and identity
expected: Unplug before save, lose the reply after save, and reattach with same and changed descriptors where possible. Check all-original, all-empty, divergent, failed-read retry, and foreign-board behavior. Capture one removal per explicit approval and zero during recovery.
result: pass
note: The operator reported pass for the same-receiver reconnect checkpoint. Changed descriptors and foreign receiver behavior were exercised by automated fixtures.

### 6. Staged import boundary
expected: Stage a RAM-only legacy change during pending recovery and roll the USB session. Confirm that staged data cannot satisfy readback and that the old ticket cannot commit. Commit or discard staging safely, then verify read-only recovery against durable state.
result: pass
note: Operator reported pass on 2026-12-04. Earlier observations follow.
previously_blocked_by: physical-device
previous_reason: The operator lacks a client that can stage a RAM-only import without committing it on the receiver.
note: The automated PH07 staged import guard passed.

### 7. Physical persistence and refill
expected: Repower without the original puck attached. Verify vacancy, retained Steam index and input, paired Xbox BLE reconnect, and a non-default setting. Refill the intended vacancy using native pairing or original-puck transfer as fixtures permit and verify new input without a stale disconnect.
result: pass
note: Operator reported pass on 2026-12-04. Earlier observations follow.
previously_blocked_by: physical-device
previous_reason: The full Xbox BLE reconnect and settings persistence sequence after a physical power cycle still needs confirmation.
note: The operator and a direct WebUSB mode switch both reproduced the return to Steam on v29. The receiver reported an intentional software reset (raw 0x4) and returned on USB 28de:1304 with mode 0 and no saved BLE bonds. With Persist last mode temporarily enabled and confirmed before the request, it still returned in Steam and reported that option off. Steam occupancy remained 0x06 throughout these mode-switch attempts. After LittleFS recovery and restoration of both Steam bonds, direct WebUSB confirmed mode switching and the operator reported Xbox BLE working on the recovered receiver. The operator also reported pass for the physical Steam persistence and refill checkpoint.

### 8. ReversePuck compatibility (deferred)
expected: The Phase 07 panel reads Paired pucks from ReversePuck and hides Steam RF pairings and batch removal.
result: pass
note: Operator reported pass on 2026-12-04. Earlier observations follow.
previously_blocked_by: physical-device
previous_reason: The operator reports that ReversePuck does not work on their Steam Deck and deferred ReversePuck testing until the end of development.

## Summary

total: 8
passed: 8
issues: 0
pending: 0
skipped: 0
blocked: 0

## Gaps
