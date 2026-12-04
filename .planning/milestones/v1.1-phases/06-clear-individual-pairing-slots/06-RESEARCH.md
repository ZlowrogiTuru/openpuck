# Phase 6 — Clear individual pairing slots

<user_constraints>

## User Constraints (from CONTEXT.md)

### Locked Decisions

DATA_G7vL3pQ2_START

## Implementation Decisions

### Placement

- **D-01:** Add a dedicated Steam RF pairings card in the Controller tab. Show all four physical slots in order, including free slots and slots occupied by offline controllers.

### Slot labels and confirmation

- **D-02:** Identify the pairing in the confirmation by physical slot number and connection state. Canceling leaves all saved data intact.

### Removal while connected

- **D-03:** Allow removal of an actively connected controller. Warn in the confirmation that removing its pairing will disconnect it.

### Recovery after interrupted removal

- **D-04:** If OpenPuck disconnects before the outcome is verified, keep the removal unconfirmed. When the same receiver reconnects, automatically read its slot state and resolve the outcome from that read. A different receiver's state cannot resolve the pending removal.
- A saved-deletion acknowledgment or a fresh read confirming the slot is empty is required before displaying it as free. A failed save leaves the slot occupied.

DATA_G7vL3pQ2_END

### The agent's Discretion

The context defines no separate discretion section.

### Deferred Ideas (OUT OF SCOPE)

DATA_N9xh2M6q_START

None raised.

DATA_N9xh2M6q_END

</user_constraints>

## Research Basis

Research date 2026-12-03. The codebase map was flagged stale with 15 changed structural elements. Findings below use current firmware and configurator sources. Scope and acceptance come from the Phase 6 CONTEXT and UI-SPEC, ROADMAP, REQUIREMENTS and PROJECT. The archived Phase 1 context supplies the original-puck transfer and power-cycle precedent. Its description of copy acknowledgment is historical. The current clone handler persists before returning a correlated result. [VERIFIED: OpenPuck/webusb_config.cpp:899-945]

<phase_requirements>

## Phase Requirements

| ID | Description | Research support |
|---|---|---|
| PAIR-03 | Users can see which physical Steam RF slots are occupied on the connected OpenPuck, including slots for offline controllers. | Physical occupancy and link state have separate firmware sources. |
| PAIR-04 | Users can confirm removal of one occupied slot. Canceling leaves all saved data intact. | Confirm against the current receiver and physical slot, then issue one checked operation. |
| PAIR-05 | The configurator shows the slot as free after the receiver confirms that it saved the deletion, or after a fresh receiver read establishes that it is free when the reply is lost. | Persist before publishing. Correlate replies and verify against a stable board identity after reattachment. |
| PAIR-06 | Other pairings and receiver settings survive a physical power cycle after deletion. Users can reuse the freed slot through pairing or pairing transfer. | Preserve the indexed file layout and exercise reconnect and refill onsite. |

[VERIFIED: .planning/REQUIREMENTS.md:11-14]

</phase_requirements>

## Project Constraints (from AGENTS.md)

- Use Linux kernel style, eight-column tabs, 80 columns and clang-format 18. Comments explain protocol or hardware constraints and design rationale. Keep long comments above code with a blank line. Keep generated `OpenPuck/git_version.h` out of git.
- For implementation checks use `make build`. Before pushing use `make format` and `make check`.
- If a later stage calls for delegation in a managed Herdr pane, read `herdr --skill`, open a small sibling pane without taking focus, monitor the session, verify saved outputs, and close the pane after completion. Leave it open pending input or approval. Preserve permissions, main pane space, and focus. Monitor context and save handoff state at a safe checkpoint.
- End reports with the exact next GSD command and any pending approval. This research invocation calls for one artifact and no implementation or commits. Nyquist is disabled.

## Standard Stack

| Layer | Reuse |
|---|---|
| Firmware | Arduino nRF52, TinyUSB vendor interface, FreeRTOS bond mutex and Adafruit InternalFS/LittleFS. The default build declares `FQBN ?= adafruit:nrf52:feather52840`. [VERIFIED: Makefile:31-31,82-83] [VERIFIED: OpenPuck/bonds.cpp:1-46] |
| Browser | The existing inline HTML/CSS and JavaScript configurator, native modal and WebUSB. Follow the Controller card specification and existing device-profile and connection lifecycle. [VERIFIED: docs/index.html:1222-1265] [VERIFIED: .planning/phases/06-clear-individual-pairing-slots/06-UI-SPEC.md:12-35] |
| Browser permission | WebUSB requires a secure context. The chooser requires user activation and `getDevices()` enumerates connected devices already authorized by the origin. Claim the interface before endpoint I/O. [CITED: https://developer.chrome.com/docs/capabilities/usb] |

## Architecture Patterns

### Physical inventory and capability

- The on-disk and RAM order is physical. `#define NSLOT 4`, `Slot g_slot[NSLOT];` and `uint8_t rec[24];` define the indexed source. Preserve holes and map labels to the index plus one. USB presentation uses a separate map built from connected controllers and mount order. Never target a presentation index or a compacted record array. [VERIFIED: OpenPuck/bonds.h:11-26] [VERIFIED: OpenPuck/bonds.cpp:6-9,69-81] [VERIFIED: OpenPuck/usb_mount.cpp:26-91]
- Export already preserves holes. The handler `else if (op == 0x09)` produces the frame described as `[0xA7][len][ver=1][usedMask][slot0 rec 24]...[slot3 rec 24]`. The regular status body supplies link freshness from `g_slot[s].used && g_connReplyMs[s] != 0 && (nowMs - g_connReplyMs[s]) < 300u`. An offline occupied row follows from the occupancy bit and link-down state. The total bonded count alone cannot identify holes. [VERIFIED: OpenPuck/webusb_config.cpp:257-268,409-438,1030-1033]
- Advertise management support through a positive status version or feature discriminator before issuing any new command. The source currently has `p[2] = 27;` and `#define WB_PAYLEN 253`. The two-byte header and the 256-byte FIFO budget leave one byte in the existing frame at the standard setting. Use the existing status-version gate pattern and a separate small management read response containing occupancy, live mask, and receiver identity. This also avoids sending portable pairing records for routine card hydration. Keep the existing export wire format for backup and clone. Confirm opcode and frame marker allocation against both firmware trees at plan time. [VERIFIED: OpenPuck/webusb_config.cpp:130-145,185-189,409-438,983-1019] [VERIFIED: docs/index.html:2082-2091]
- Check claimed WebUSB bulk endpoints and then validated OpenPuck status. The current profile uses `dev.productId === 0x1302` for ReversePuck. The USB chooser's vendor filters only find candidates. Some firmware personalities omit the interface by design, as shown by `const bool xboxClean = g_usbMode == MODE_XBOX;`, `s_dynWantWebusb = !psClean;` and `if (!puckMode && !psClean && !xboxClean)`. Check actual interface availability on each test mode. [VERIFIED: docs/index.html:1222-1251] [VERIFIED: OpenPuck/OpenPuck.ino:179-210,239-257]

### Checked persistence and concurrent writers

- Use the clone merge transaction as the model. In firmware loop context validate request length and the physical index, acquire `lockBonds()`, copy all indexed entries, clear just the selected entry's flag and record, and call `saveBondSnapshot(entries)` before publishing any live change. It checks full write, sync, close and rename under the filesystem lock. The targets are defined as `#define BOND_FILE "/bonds.bin"` and `#define BOND_TEMP "/bonds.tmp"`. Startup reads the same indexed file and regenerates session addresses for used slots. Save failure must preserve the live slot, including its link, and emit an explicit result. [VERIFIED: OpenPuck/bonds.cpp:11-46,69-82] [VERIFIED: OpenPuck/webusb_config.cpp:874-923] [VERIFIED: OpenPuck/OpenPuck.ino:145-169]
- Serialize the snapshot, checked save and commit with the HID pairing writer, which uses the bond mutex and sets `g_dirty = true;`. Audit other writers, especially legacy WebUSB import, and prevent overlapping browser backup/import/clone/remove operations. The deferred save runs from the same loop and snapshots indexed RAM, so avoid delaying a prepared snapshot across a later command or losing a concurrent HID dirty update. Keep RF cleanup after the durable commit and within the slot lifecycle. Keep critical sections bounded and do filesystem I/O off the USB task. [VERIFIED: OpenPuck/puck_hid.cpp:513-530] [VERIFIED: OpenPuck/bonds.cpp:57-67] [VERIFIED: OpenPuck/OpenPuck.ino:365-378] [VERIFIED: OpenPuck/webusb_config.cpp:1130-1163]
- Settings, BLE selections and BLE keys are logically separate from the Steam snapshot. Config uses `#define CFG_FILE "/cfg.bin"`, BLE slot selection uses `constexpr char slotFile[] = "/ble-slots";`, and BLE Forget separately removes a peer key via `keyPath(path, sizeof path, pad.peer.id_addr_info);`. The remove path should use only the Steam snapshot and per-slot runtime teardown. [VERIFIED: OpenPuck/config.cpp:90-90,165-182] [VERIFIED: OpenPuck/mode_ble.cpp:55-59,787-815]
- Use explicit command/result correlation, mirroring clone request IDs and its USB-session guard. Queue the result for the SOF drain, using whole-frame FIFO checks. Discard replies and partial requests from an old USB session. Give recovery reads their own correlation token so delayed export or status traffic cannot establish a fresh outcome. Report a save result only once the checked write finishes. A transport completion conveys delivery of bytes. [VERIFIED: OpenPuck/webusb_config.cpp:22-60,646-666,926-983] [CITED: https://developer.chrome.com/docs/capabilities/usb]

### Live removal and refill

- Re-derive the session address when a replacement record is installed. `rfGenSessionAddr(int slot)` mixes the bond UUID with the receiver hardware ID. The clone path already invokes it, while the HID pairing handler stages the record and dirty flag without invoking it. Include a same-boot native refill check for this gap. When adding the refresh, preserve the loop ownership of RF work. [VERIFIED: OpenPuck/radio.cpp:22-59] [VERIFIED: OpenPuck/webusb_config.cpp:909-916] [VERIFIED: OpenPuck/puck_hid.cpp:513-530]
- A cleared used bit removes the slot from ordinary RF polling and discovery, and the shared-radio path releases an active slot when that bit clears. Clear selected-slot reply time, pending query and relay work, input/dedupe and other state that could carry into its next bond. Reuse `relayClearSlot(slot)` and the existing per-mode release machinery. Avoid global RF teardown or a forced reboot to disconnect one controller. [VERIFIED: OpenPuck/rf_link.cpp:544-550,4064-4075,4180-4254,4346-4367] [VERIFIED: OpenPuck/webusb_config.cpp:909-916]
- **Steam host edge needs an explicit plan.** The status loop skips `if (!g_slot[s].used || !hid[s].ready())` before sending connection edges and resets its remembered connection state later. The neutral-report call after an RF down edge also reaches a Steam forwarding path with an occupancy guard. Preserve a post-commit, per-slot way to release held input and send the Steam disconnect edge even after occupancy clears. Keep existing bounded disconnect resends where practical. Exercise held buttons and lizard keys in addition to RF state. In translated modes verify neutral behavior even while the old USB interface remains mounted. [VERIFIED: OpenPuck/puck_hid.cpp:719-759,960-1004,1063-1066] [VERIFIED: OpenPuck/rf_link.cpp:4346-4367] [VERIFIED: OpenPuck/usb_mount.cpp:112-152]
- Clone merge matches duplicates by the first eight record bytes and fills vacant physical indices in ascending order via `freeSlots[freeCount++] = i;`. Steam's existing host pairing write uses the addressed slot through `case IBEX_CMD_TRITON_A2_OBSERVED_PAIRING_RECORD:`. Test the requested reuse on a layout where the intended hole is the only vacancy or the first available slot for transfer. Keep higher-number retained bonds in place and verify refill starts with a newly derived address and clean slot state. [VERIFIED: OpenPuck/webusb_config.cpp:874-923] [VERIFIED: OpenPuck/puck_hid.cpp:513-535]

### Browser transaction and receiver identity

- The Xbox BLE Forget UI gives a local example of associating feedback with a device, slot and token. Its acknowledgment condition is `ack && ack.device===dev && p[249]===ack.slot && p[250]===ack.token && p[251]`. Use the same correlation principle for Steam, with a durable save result and the separate reattach verification flow. [VERIFIED: docs/index.html:1384-1397]
- Use two identities. Bind in-flight I/O to its captured device object, endpoints and connection generation. Bind pending removal across reattachment to a firmware identifier derived from both raw `NRF_FICR->DEVICEID[0]` and `NRF_FICR->DEVICEID[1]`, returned by the management handshake. Current `g_unit` folds the words with XOR and masks to `0xFFFFF`. It can collide and the descriptor adds mode and mounted/bond count in translated modes. Neither exact descriptor matching nor stripping its suffix is sufficient. Keep the identifier opaque to the UI and avoid changing descriptors or the existing pairing identity. [VERIFIED: OpenPuck/identity.cpp:29-36] [VERIFIED: OpenPuck/OpenPuck.ino:82-103,226-237]
- Current auto-connect picks the first authorized vendor match. Prefer eligible same-receiver recovery when possible, and verify identity once the candidate is opened. Connecting a different receiver can load its own inventory while the earlier result remains pending. Keep pending state keyed by receiver, separate from the currently displayed card. Ensure both the USB event and manual Connect paths invoke the same verification after reattachment. A changed descriptor can require chooser authorization on the target host. Test that case onsite, along with the case where another authorized receiver is present. [VERIFIED: docs/index.html:1222-1317] [CITED: https://developer.chrome.com/docs/capabilities/usb]
- Pause competing endpoint readers before sending management traffic. Reuse the clone pattern of checked writes, exclusive transfers, framed parsing and a bounded deadline. The generic `send()` logs and swallows exceptions, and `readFrame()` searches marker bytes inside the whole transfer. Neither can prove a destructive transaction's outcome alone. The clone deadline uses `Promise.race([task,timeout])`, which leaves the underlying read pending. Settle or retire that transport before letting it consume a new request's reply. Prefer one endpoint reader or close/reopen the interface when a timed-out transfer cannot be drained safely, and invalidate stale continuations. Never resend deletion automatically after uncertain delivery. [VERIFIED: docs/index.html:1318-1354,1682-1693,1929-1935,2038-2091,2137-2148]
- Implement the UI-SPEC's four rows, accessible modal, focus restoration, live-region status and Connect-area recovery message. On cancel or Escape send no mutation. After confirmation disable removal controls. Successful saved reply or correlated empty read from the same board establishes Free. Explicit save failure or verified occupied read restores occupied state. Timeout followed by an unavailable read preserves the pending operation. A different device, malformed response or old connection generation cannot resolve it. [VERIFIED: .planning/phases/06-clear-individual-pairing-slots/06-UI-SPEC.md:23-35,65-87]

## Don't Hand-Roll

- Reuse the indexed snapshot writer and clone transaction mechanics. The legacy import path labeled `0x0D` and `0x0E` publishes RAM first and reboots through a void save. The `0x08` branch calls `hapticSendShutdown();` and does not delete a pairing. Avoid both for this operation. [VERIFIED: OpenPuck/webusb_config.cpp:1070-1073,1130-1163] [VERIFIED: OpenPuck/bonds.cpp:57-67]
- Reuse the existing WebUSB interface and native configurator styling. Use the card's specified status and confirmation copy and keep it out of the ReversePuck profile. [VERIFIED: .planning/phases/06-clear-individual-pairing-slots/06-UI-SPEC.md:12-35,65-87]

## Common Pitfalls

| Pitfall | Plan implication |
|---|---|
| Old status or RAM-first clear looks like success | Commit before publishing. Require a correlated saved reply or fresh matched read. |
| Controller A is replaced in the slot while a dialog is open | Invalidate the dialog if receiver or selected inventory changes. Consider a firmware-verified expected bond token or slot generation to reject a stale confirmation when host HID pairing can change the slot concurrently. |
| A stale transfer wins a race against a new reader | Use single ownership of the bulk endpoint, bounded operations and connection-generation checks. Test delayed traffic and a disconnect after save but before ack. |
| Deleting the last linked controller changes USB presentation | Continue using physical slot identity and match full board identity on reconnect. Keep dynamic enumeration behavior intact. |
| UI shows the expected vacancy while Steam holds its connection or input | Verify the per-slot host disconnect and neutral reports with inputs held. Test Steam mode and a WebUSB-enabled translated mode with dynamic mount. |

## Code Examples

Planner pseudocode with proposed control flow. Wire names and values are assigned during planning.

```text
firmware remove(request):
  validate complete request and physical slot
  under bond mutex:
    check selected entry and expected identity of its bond if supplied
    copy indexed entries and clear the selected entry in the copy
    if checked snapshot write fails: return save failure
    publish selected entry and arrange per-slot RF and host cleanup
  enqueue saved result for this USB generation and request

browser reconcile(pending, connection):
  capture connection and read fresh management state
  require current generation and matching response token and receiver identity
  empty selected physical slot -> verified removal
  occupied selected physical slot -> pairing remains
  unavailable result -> keep operation pending
```

## Environment Availability

| Dependency | Required by | Observed | Fallback |
|---|---|---|---|
| Arduino CLI and Adafruit nRF52 core | Firmware compile | CLI 1.5.1 and core 1.7.0 from `arduino-cli version` and `arduino-cli core list` | `make build` on the implementation runner |
| GNU Make | Repository targets | 4.4.1 from `make --version` | — |
| clang-format 18 | Format gate | `command -v clang-format-18` returned no path and bare `clang-format --version` returned 23.1.3 | Use the Makefile override with a verified version 18 binary or a CI environment |
| Chromium and secure origin | Browser UI and WebUSB | Chromium 158.0.8127.88 from `chromium --version`. No physical WebUSB claim attempted | Test a secure origin onsite |
| USB hardware and host access | Power-cycle, re-enumeration and RF checks | `lsusb` returned `unable to initialize libusb: -99`. Hardware presence was not established | Onsite fixture and browser authorization |

## Onsite Verification Constraints

- Bring an original puck, OpenPuck and a Steam Controller for transfer/refill. Use at least two distinct saved Steam RF bonds and, for retained reconnect and simultaneous-link regression, the corresponding working controllers. Use a second OpenPuck for the different-receiver check. Add a supported Xbox Series X|S 1914 pad and an observable non-default setting for BLE/settings preservation. Record OS, browser/origin, firmware build, board and USB personalities. Use the archived Phase 1 practice of unplugging the original puck before testing OpenPuck reconnect and checking host input. [VERIFIED: .planning/ROADMAP.md:22-29] [VERIFIED: .planning/PROJECT.md:5-5] [VERIFIED: .planning/milestones/v1-phases/01-reliable-pairing-migration/01-CONTEXT.md:39-41]
- Seed a sparse arrangement and record four-row state before touching anything. Exercise cancellation, explicit save failure, offline removal and live removal with held input. After removal compare the other physical indices, physically remove power and plug back in, then confirm saved settings, BLE and retained Steam reconnect without re-pairing. Refill the hole through the onsite pairing or transfer workflow. Also exercise the other refill path when its fixture is available.
- Use a controlled test seam or instrumented build to induce a write failure and reply loss at known times. Test interruption before persistence and after persistence but before reply, a lost reply on the still-connected receiver, readback failure, and reattachment of the intended receiver with another previously authorized device present. Exercise descriptor changes and distinguish an automatically reopened interface from a chooser-required authorization. Physical power-cycle and live input results remain onsite acceptance evidence.
- Verify older firmware, ReversePuck, loading and unavailable rows, narrow layout, modal keyboard focus and the disconnect message. No Nyquist validation architecture requested.

## Confidence and Open Questions

- **High** for indexed storage and clone persistence, slot identity, and current USB and RF control flow. These are source findings. The checked write still needs target-side failure and physical power-cycle tests.
- **Medium** for the proposed same-board recovery mechanism. The firmware already reads both device-ID words. Browser authorization and the re-enumeration sequence on the target host remain to be observed.
- **Medium** for live teardown integration. The current Steam notification and neutral-report guards establish the gap. Verify the per-mode release sequence and retained-link continuity onsite.
- Resolve exact command, feature version and frame allocations in planning. Decide whether to guard confirmation with a firmware-checked bond token, and schedule access to the fixtures needed for multi-controller and different-receiver checks.

## Next Step

Run `$gsd-plan-phase 06 --skip-research`.
