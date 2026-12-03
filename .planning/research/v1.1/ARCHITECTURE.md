# Architecture Patterns

**Project** OpenPuck v1.1\
**Domain** Steam RF pairing management over the existing WebUSB configurator\
**Researched** 2026-12-03\
**Confidence** High for the repository findings. The proposed wire format and live retirement behavior require implementation and hardware verification.

## Recommended Architecture

Add a dedicated Steam-slot deletion transaction to the existing WebUSB channel. The browser confirms a physical slot number, firmware validates and persists a snapshot with that one entry cleared, and a correlated acknowledgment lets the browser update the pairing list. Keep the four slot indices stable because they also identify Steam HID interfaces. Use the existing bond file layout and target only Steam bond storage.

### Component Boundaries

| Component | Responsibility |
|---|---|
| [Browser configurator](../../../docs/index.html) | Render occupancy from firmware, confirm the selected slot on the connected receiver, serialize the bulk exchange, and report its outcome. |
| [WebUSB transport](../../../OpenPuck/webusb_config.cpp) | Advertise support, validate and dispatch the command in `webusbPoll()`, and deliver a session-scoped acknowledgment through `webusbSofDrain()`. |
| [Steam bond storage](../../../OpenPuck/bonds.cpp) | Own the locked read-modify-save-publish operation. Persist four fixed 25-byte entries through `saveBondSnapshot()`, which writes, syncs and closes `/bonds.tmp` before renaming it to `/bonds.bin`. |
| [RF link](../../../OpenPuck/rf_link.cpp) and [Steam HID](../../../OpenPuck/puck_hid.cpp) | Retire the selected slot from live routing, release any input it owns, and present its disconnect to Steam. A later pairing reuses the same physical slot. |

### Data Flow

1. Extend the existing `0xA5` status blob with an authoritative four-bit Steam occupancy mask from `g_slot[s].used`. A candidate is protocol v28 with one appended byte at firmware frame offset 255. The current frame is 255 bytes including its header, so this fills the 256-byte FIFO and browser read budget exactly. Check delivery at the exact packet boundary, including the next bulk read. Gate on the version and complete frame length. Use the same mask for normal refresh and the initial pairing-management display. Keep the current heuristic for legacy diagnostics on older firmware and hide deletion there.
2. Show all four physical positions as occupied or free in the pairing controls, with a delete action for occupied slots only. Existing diagnostic tabs disappear when the count is one or zero. Confirm the slot's one-based label and the receiver identity if available, then recheck the device, session and selection before sending. Occupancy comes from the mask even when RF telemetry is zero. Keep the `0x09` / `0xA7` backup exchange as the record export path.
3. Use a short fixed-length command with a slot index, request ID and guard against a replaced bond. A candidate is a new `0x2E` command, which would require extending the current parser range and length dispatch. Bind the guard to the bond observed at confirmation, for example through a per-session bond-table revision returned alongside the occupancy view. If a revision needs more room than the status blob has, carry it in a compact pairing-status reply and refresh that view before confirmation. Validate the session, range, occupancy and guard under the mutation boundary. Return distinct outcomes for invalid slot, empty slot, changed selection and storage failure.
4. Under the bond mutex, copy current records, zero both the `used` byte and record of the selected entry, and save the complete candidate. Publish the change only after the save succeeds. Keep the mutex across snapshot creation, persistence and publication as `mergeClone()` does. Route every Steam bond writer through compatible serialization, including the legacy `0x0D` RAM import and the `saveBonds()` path, which currently releases the bond mutex before saving its snapshot. The filesystem lock protects filesystem calls while the bond lock protects snapshot ordering. Preserve normal HID dirty-save behavior and ensure a later flush cannot restore a previous snapshot.
5. In loop context, retire only the deleted slot and queue an acknowledgment carrying the request ID, slot, result and committed mask. Reuse the clone reply's session generation and pending-send pattern. Drop replies after a session change and retain the current session's reply until the vendor FIFO has space. The USB drain should consume a published reply and occupancy snapshot without waiting on the bond mutex during flash I/O.
6. Serialize this exchange against polling, settings writes, backup/restore, clone, capture and other bulk readers. The legacy `send()` helper catches write errors and `readFrame()` searches for a marker. Follow the clone transaction's explicit transfer-status checks and device capture, and parse complete frames by marker and length before matching slot and request ID. Keep one bulk IN in flight. On timeout or disconnect show the outcome as unconfirmed and reconcile against a fresh receiver status before allowing another deletion. A save can succeed before the reply is lost. After a successful acknowledgment, apply the returned mask and resume status polling.

## Patterns to Follow

### Separate the persistent record from the live slot

`Slot` holds both the persistent pairing and HID reply staging. RF code also keeps per-slot state outside that struct. Clearing the persisted entry must retire the matching session, timestamps, cached input, pending queries and relay queue through their owners. Review the current-slot selector, power-off and handoff grace, diagnostic data, and session-address initialization for slot reuse. Discard or neutralize queued input through the existing presentation path so held buttons release in the active USB mode. Keep unrelated slots' runtime state intact.

In Steam mode, `puck_hid.cpp` skips unused slots before its normal `0x79` disconnect handling. Deletion of a connected slot therefore needs a targeted disconnect transition that can complete after occupancy becomes false and reset the per-interface edge bookkeeping before reuse. In BLE mode, `rfSharedLinkTask()` already notices when its selected Steam slot becomes unused and clears that input. Its shared-radio lifecycle and flash timing still need hardware verification. BLE mode reaches `webusbPoll()` before returning from its own loop branch, bypassing the normal `g_dirty` flush, so a deletion should persist synchronously through the dedicated transaction wherever supported.

### Keep the write and acknowledgment specific to deletion

The existing `0x0D` / `0x0E` import stages live writes, calls a void save function and reboots. The clone merge provides the useful save-before-publication pattern and correlated response. Reuse that persistence and transport design for deletion while keeping its optional reboot handshake out of the new transaction. Preserve `/cfg.bin`, BLE peer bonds, mappings and the current USB mode. Treat ReversePuck's separate `0x30` action and Xbox BLE Forget as confirmation UI precedents with their own wire and storage contracts.

## Anti-Patterns to Avoid

- **Inferring occupied slots from diagnostics.** The current status supplies a count and per-slot link, battery and RSSI fields. The panel can fall back to contiguous positions. A sparse table after deletion or a cold boot with offline controllers makes that unsafe for choosing a destructive target.
- **Optimistically clearing the row after bulk OUT.** Report success only on a matching receiver acknowledgment after flash commit. Recover uncertain outcomes by rereading occupancy and require fresh confirmation before sending again.
- **Clearing all slots or reimporting a modified backup.** A stale backup can overwrite unrelated bonds and settings. The receiver should derive the candidate snapshot from its current records and clear exactly one entry.

## Roadmap and Verification

1. Define the status and acknowledgment contract and implement the serialized single-slot persistence path. Verify that invalid, empty and stale requests never affect a bond, and exercise save failure and interleaving with HID and legacy writers.
2. Implement slot retirement and verify online and offline deletion, removal of the last occupied slot, neutral input and disconnect behavior, and immediate slot reuse. Cover Steam USB presentation and any other advertised modes, including the Steam RF path in BLE mode if capability is advertised there.
3. Wire the browser confirmation and bulk exchange. Cover sparse occupancy at cold boot, one occupied slot, cancel, old firmware, lost acknowledgment, reconnect and exact-size status delivery.
4. On hardware, compare pre/post exports for untouched slot bytes and receiver settings, verify after physical power loss, reconnect an untouched controller, and pair into the freed slot. Use the original puck and migrated pairings for the project recovery scenario. In BLE mode, also verify the Xbox peers remain paired.

The table has a fixed capacity of four, so each transaction needs one small snapshot and one outstanding acknowledgment per receiver. There is no user-count scaling dependency.

## Sources

- Milestone scope and recovery requirements. [Project context](../../PROJECT.md)
- Fixed slot layout, checked snapshot writer, startup loading and deferred save. [bonds.h](../../../OpenPuck/bonds.h), [bonds.cpp](../../../OpenPuck/bonds.cpp), [OpenPuck.ino](../../../OpenPuck/OpenPuck.ino)
- Status layout, backup exchange, clone merge and USB reply ownership. [webusb_config.cpp](../../../OpenPuck/webusb_config.cpp), [Browser configurator](../../../docs/index.html)
- Per-slot Steam HID behavior, RF routing and separate settings persistence. [puck_hid.cpp](../../../OpenPuck/puck_hid.cpp), [rf_link.cpp](../../../OpenPuck/rf_link.cpp), [config.cpp](../../../OpenPuck/config.cpp)
