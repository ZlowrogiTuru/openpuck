# OpenPuck v1.1 pairing deletion pitfalls

**Researched** 2026-12-03\
**Scope** Confirmed deletion of one occupied Steam RF pairing slot through WebUSB.\
**Confidence** High for the cited repository behavior. Power-loss recovery, host disconnect behavior, and immediate slot reuse require hardware verification.

## Critical pitfalls

### Deleting the wrong physical slot

The status blob carries a total bond count and per-slot link telemetry. An offline pairing can look like a free slot, and a count cannot resolve gaps. The bond export response (`0xA7`, version 1) carries a four-bit occupancy mask and a fixed 24-byte record for each slot. Steam HID interface N owns bond slot N, so compacting the records after deletion also changes the other controllers' interface assignments.

Use the occupancy mask to render all four physical slots. Confirm the receiver and slot, with the controller serial when present. Keep the receiver's zero-based index explicit across rendering, confirmation, and command encoding. Bind the request to the selected device and the record the user saw. Validate the index, occupancy, and expected record against current firmware state at mutation time. Clone deduplicates on the first eight record bytes and explicitly handles a serial appearing with a different pairing identity, so a displayed serial alone cannot protect against stale confirmation.

**Detection** Populate nonadjacent slots, turn one paired controller off, and delete an occupied slot above a gap. Change the selected record between reading and confirming and verify that the stale request leaves the replacement intact. [Bond layout](../../../OpenPuck/bonds.h) · [Status and export](../../../OpenPuck/webusb_config.cpp#L416) · [Clone diagnostics](../../../docs/index.html#L2102)

### Reporting success before the deletion is durable

Legacy WebUSB `0x0D` changes the slot in RAM and requests a generic status blob. Its `0x0E` commit calls `saveBonds()`, which returns void and drops the persistence result, then reboots. Steam HID `0xA2` also acknowledges before the deferred dirty save. These paths can make a deletion appear successful until the receiver loses power. The factory-reset path formats shared storage, including `/cfg.bin` and `/bonds.bin`.

Follow the clone transaction's persistence order. Under the bond mutex, copy the latest four entries, zero the target entry, and save through `saveBondSnapshot()`. That helper checks the full write, sync, close, and rename of `/bonds.tmp` over `/bonds.bin`. Publish the target's in-memory change only after success and return an explicit save error on failure. Preserve every byte of the other entries and confine the operation to the Steam bond store. Audit the legacy import writes, which bypass the bond mutex, and the dirty-save path before assuming the mutex covers every writer. Keep flash work in the loop context and the response in the existing USB drain path.

**Detection** Simulate a failed save and check that the occupied entry survives in RAM and on reboot. After a successful deletion, physically power-cycle and compare all four exported entries and saved settings against the baseline. [Bond persistence](../../../OpenPuck/bonds.cpp#L24) · [Clone transaction](../../../OpenPuck/webusb_config.cpp#L862) · [Legacy import](../../../OpenPuck/webusb_config.cpp#L1134) · [Dirty save](../../../OpenPuck/OpenPuck.ino#L372) · [Factory erase](../../../OpenPuck/config.cpp#L299)

### Leaving a deleted live controller visible to the host

The Steam HID status loop skips unused slots before sending the `0x79` disconnect edge and then resets its remembered connection state. Clearing `used` therefore bypasses the normal disconnect path for an active controller. RF also retains per-slot state beyond the bond record, including the last reply timestamp, cached session addressing, queued relay traffic, and pending feature queries. A recycled slot can inherit stale input or output state if its lifecycle stops at clearing the record.

Decide how the host sees the deleted slot disconnect and held input release in supported modes. Review the active-slot fallback and RF handoff behavior, and reset slot-scoped transient state where needed. Keep the other slot indices and state intact. A reboot reinitializes runtime state but interrupts every active controller, so a reboot-based implementation must deliver the durable acknowledgment before detaching and verify that surviving controllers reconnect.

**Detection** Delete a live controller while an input is held and another paired controller is active. Check for host disconnect, released input and uninterrupted operation of the survivor if deletion is live. Reuse the freed slot and check for a fresh connection with regenerated addressing and no stale relay traffic. [Steam HID status loop](../../../OpenPuck/puck_hid.cpp#L963) · [RF active-slot selection](../../../OpenPuck/rf_link.cpp#L4228) · [Session addressing](../../../OpenPuck/radio.cpp#L40) · [Clone slot initialization](../../../OpenPuck/webusb_config.cpp#L909)

## Moderate pitfalls

### Losing or misattributing the acknowledgment

Status polls, backup, clone, capture, and other features share the WebUSB IN endpoint. The generic `send()` logs exceptions without exposing a write result to its caller, and the generic frame reader scans for a marker byte. Even a complete OUT transfer only confirms transport. A second reader can consume the delete reply, and a timeout can occur after flash commit. Timing out a JavaScript promise does not retire the underlying USB read.

Use the clone path as the local reference for exclusive USB access, checked writes, length-aware frame parsing, a request ID, and a bounded deadline. Correlate success with the request and slot on the same connection. Defer the response to the SOF drain and retain it until FIFO space is available or the USB session changes. On a lost response, show that the result is unknown and reconcile with a fresh occupancy read after the old connection is retired. Avoid automatically repeating a destructive command against whatever is currently in that slot.

**Detection** Exercise a status read already in flight, a full TX FIFO, duplicate submission, and unplugging after commit but before the reply. Verify that only a correlated success updates the slot to free and that reconnect shows authoritative occupancy. [Generic USB helpers](../../../docs/index.html#L1320) · [Clone USB transaction](../../../docs/index.html#L2020) · [SOF reply drain](../../../OpenPuck/webusb_config.cpp#L646) · [USB session changes](../../../OpenPuck/webusb_config.cpp#L31)

### Overlapping protocol generations or pairing stores

The WebUSB byte-stream parser has explicit accepted opcode ranges and command lengths. Older firmware can drop an unknown opcode and resynchronize byte by byte, risking interpretation of its payload as legacy commands. The status blob already occupies 255 bytes including its header against a 256-byte vendor TX FIFO. Its BLE fields and the existing Xbox forget action refer to separate BLE slot storage. The panel also supports ReversePuck, which uses a separate status format.

Gate deletion on an explicit firmware capability before sending any command bytes. Review opcode and reply-marker allocation, exact command length, and handling of partial input and USB session resets together. Keep the blob within the FIFO limit if adding a capability field. In BLE mode, keep Steam RF slot controls distinct from the Xbox BLE forget controls. Keep the action unavailable on unsupported devices and WebUSB modes.

**Detection** Connect an older OpenPuck, a current OpenPuck in BLE mode, and a ReversePuck. Verify capability gating and confirm that deleting a Steam pairing leaves saved Xbox BLE slots intact. Test split and truncated delete commands and out-of-range slot values. [Blob/FIFO assertion](../../../OpenPuck/webusb_config.cpp#L136) · [Command parser](../../../OpenPuck/webusb_config.cpp#L948) · [BLE forget](../../../OpenPuck/mode_ble.cpp#L792) · [Device handling](../../../docs/index.html#L1243)

## Phase-specific warnings

| Phase topic | Verification to plan |
|---|---|
| Firmware transaction | Exercise first, last, offline, empty, stale, and invalid slots. Compare the full bond snapshot after success, save failure, and power cycle. |
| WebUSB confirmation and transport | Verify cancel sends no mutation, repeated clicks submit once, and stale acknowledgments or reconnects cannot confirm a different slot. |
| Hardware acceptance | Use the original puck as the source for known-good records. Check reconnection of surviving Steam pairings, persistence of non-default receiver settings, and re-pairing into the freed slot after a physical power cycle. Include an active-controller deletion with held input and a saved Xbox BLE pairing where applicable. |

Repository inspection establishes the current code paths. The failure cases and acceptance checks above describe behavior to verify during implementation.
