# Phase 07 research — Remove selected Steam RF pairings

**Research date:** 2026-12-04
**Recommendation:** Add protocol 29 batch operations alongside the protocol 28 operations and use a single indexed snapshot transaction. Confidence is high for the local integration points and medium for live multi-controller timing until bench evidence exists.

## User decisions and scope

[07-CONTEXT.md](07-CONTEXT.md) owns D-01–D-16 and the same-receiver reconnect clause. [07-DISCUSSION-LOG.md](07-DISCUSSION-LOG.md) distinguishes a changed saved pairing (invalidate confirmation) from a changed live state (refresh the warning). The retention boundary covers physical indices, unselected Steam pairings, Xbox BLE pairings and receiver settings. No dependencies or data migration are necessary. Use the existing static configurator, WebUSB transport, native Arduino build and Node fixture.

## Verified baseline

| Boundary | Code evidence and consequence |
|---|---|
| Protocol 28 | `SLOT_PROTOCOL = 28`, `SLOT_INVENTORY = 0x2E, SLOT_REMOVE = 0x2F`, `SLOT_INVENTORY_REPLY = 0xB0, SLOT_REMOVE_REPLY = 0xB1`, `SLOT_REPLY_LEN = 14`. Status version comes from `p[2] = SLOT_PROTOCOL`. One inventory ticket stores the record snapshot and native revision. The removal compares full saved records and consumes a ticket before saving. `SLOT_SAVED`, `SLOT_INVALID`, `SLOT_SAVE_FAILED` and `SLOT_LIVE` are ordered 0 through 3. [VERIFIED: OpenPuck/webusb_config.cpp:32-49,218-220,925-1006] |
| Transport | `webusbPoll` admits opcode ranges, determines frame size and quarantines incomplete management commands after `500` ms until session rollover. USB events change `g_cloneSession`. The SOF drain checks session and FIFO space. Inventory is withheld during staged legacy import and native pending/installing writes. Stage `0x0D` cancels a queued inventory. The drain also rejects inventory made stale by a native write. [VERIFIED: OpenPuck/webusb_config.cpp:58-68,450-459,707-718,1030-1034,1135-1203,1316-1341] |
| Atomic store | `#define BOND_FILE "/bonds.bin"`, `#define BOND_TEMP "/bonds.tmp"`, `sizeof(BondEntry) == 25`, and `#define NSLOT 4`. `saveBondSnapshot` locks LittleFS and checks open, exact write, sync, close and rename. `copyBondEntries` and `loadBonds` iterate in index order. The bond mutex serializes management, native pairing and import with the durable save. Preserve existing file layout and boot behavior. [VERIFIED: OpenPuck/bonds.cpp:8-80; OpenPuck/bonds.h:9-45; OpenPuck/puck_hid.cpp:1010-1067] |
| Live cleanup | `slotIsLive` requires occupancy and a nonzero RF timestamp younger than `300u` ms. Existing removal saves before `rfClearSlot`, clearing the slot and `puckSlotRemoved`. RF cleanup releases translated state using the existing mapping. Steam teardown queues neutral input and `0x79` disconnect, and native refill waits for old removal traffic. WebUSB rows use physical bond indices, separate from `g_usbToBond` and `g_bondToUsb`. [VERIFIED: OpenPuck/webusb_config.cpp:55-60,925-955; OpenPuck/rf_link.cpp:4061-4109; OpenPuck/puck_hid.cpp:948-980,1010-1067; OpenPuck/usb_mount.h:8-21] |
| Configurator | `steamRfExchange` assembles length-prefixed replies across reads, checks frame and request identity, captures device, endpoints and generation, and retires unsettled transfers. `steamRfPending` is a page-session map keyed by both FICR words, independent of USB descriptors. Current `steamRfApplyInventory` only knows occupancy, and `steamRfRefresh` pauses during single confirmation. `openDevice` probes with fresh status and inventory, and `autoConnect` searches authorized devices. Batch needs a distinct recovery rule and modal polling without changing single-removal behavior. [VERIFIED: docs/index.html:1255-1395,2077-2359] |
| Baseline checks | The existing Node suite evaluates production JS with DOM and WebUSB doubles and records actual transfer bytes. Ran `node --test --test-isolation=none tests/steam-rf-pairings.test.cjs` and observed 21 passes. [VERIFIED: tests/steam-rf-pairings.test.cjs:1-150 and local run] |

## Proposed protocol and invariants

The following byte assignments are planning choices. The slot-management dispatch currently ends at `SLOT_REMOVE`; the proposed commands belong to the OpenPuck WebUSB bulk stream. The similarly named Steam HID command constants belong to a separate interface.

| Protocol 29 addition | Fixed wire shape |
|---|---|
| `0x30` batch inventory request | opcode + nonzero request ID u32 LE (5 bytes total) |
| `0xB2` batch inventory reply | marker + length 78 + request ID u32 LE + two board ID u32 LE + occupied mask + live mask + four 16-byte fingerprints in physical order (80 bytes total) |
| `0x31` batch remove request | opcode + nonzero request ID u32 LE + selected mask + inventory ticket u32 LE + confirmed-live subset mask (11 bytes total) |
| `0xB3` batch remove reply | marker + length 14 + request ID u32 LE + two board ID u32 LE + echoed selected mask + result 0/1/2/3 (16 bytes total) |

Use bits 0–3 for physical slots, require a nonempty selection and reject any consent bits outside the selection. Ticket must come from batch inventory in this USB session. Check every selected record against the ticket snapshot under the bond mutex before any write, even if tags match in the UI. Sample live bits at validation and reject the entire batch if a selected live bit lacks consent. A consumed ticket cannot be retried. Require a fresh inventory and explicit confirmation after rejection. Use distinct version/tag gating so a batch command never falls through to the legacy parser or single-removal path.

An occupied fingerprint is the first 16 bytes of the existing `ExCryptSha` output over the board ID bytes (8 LE), physical slot byte and complete saved record (24 bytes). The 33-byte input fits the single-block implementation. Empty slots occupy 16 zero bytes and occupancy is authoritative. [VERIFIED implementation base: OpenPuck/src/libxsm3/excrypt_sha.h:1-7; OpenPuck/src/libxsm3/excrypt_sha.c:9-33] Fingerprints provide stable equality across reboot for the same record at the same board and index. Treat them as opaque equality hints, keep them in page memory, and omit them and raw board IDs from logs. They do not authenticate a receiver. A byte-identical record at the same physical slot counts as the same pairing. No new flash metadata is needed. A firmware hash conflict must never authorize removal of a record different from its ticket snapshot.

Produce one full copied snapshot with all selected entries zeroed. Save once. Until save succeeds, leave live and saved state intact. After success, retire selected slots using the existing release order and publish result 0 only for the current session. A disconnect at the persistence boundary may hide a successful outcome. Run a fresh read on reattach and classify the observed state rather than retrying the command. Validate the existing temp-file/rename boundary with fault injection and measure real power-cycle behavior separately.

## Browser state and failure routing

- Compare per-slot occupancy and fingerprints against selection baselines. Live updates only change warning rows in place. If selected saved records change, close confirmation and remove only changed selections. Use the freshest completed ticket and the live mask displayed to the user. Exclude submission while a refresh is in flight without losing focus. A receiver-side invalid/live result covers races after that refresh.
- Capture the board, selected mask and original selected fingerprints before the mutating transfer. Keep the pending selection visible and locked while waiting. Correlated result 0 confirms success; result 2 reports failed save and retains selection. Other explicit rejections refresh and require separate approval.
- A lost, invalid, timed-out, short or uncorrelated result leaves the outcome unconfirmed. Reuse retirement so late replies cannot satisfy a new read. No timer, reconnect or retry path writes a removal. After an unsuccessful reconciliation read, pause automatic recovery for that connection attempt and expose **Retry check** even if identity has yet to be rediscovered. A genuinely new reconnect gets a fresh automatic check.
- Recovery through `openDevice` needs a read-only intent. The normal open path can resume an armed stability test by sending `0x0F 0x01` after the pending entry is gone. Suppress that and other normal startup writes for the recovery exchange. [VERIFIED: docs/index.html:1255-1344]
- Same board with every selected bit clear means confirmed removal. All original records still present means restore selection using the newly observed live state and require explicit confirmation. Mixed empties, replaced records, or all replaced records mean show the observed current status of every selected slot and close the attempt. A lower protocol on the same board cannot establish original-record equality for occupied slots. Keep batch outcomes pending unless read with protocol 29 batch inventory.
- Foreign receivers retain their own selection and pending operations. Only fresh correlated same-board inventory may consume a pending entry. Browser authorization can require the existing manual picker after descriptor changes. Preserve a connected foreign receiver through unsuccessful searches and allow normal use of an authorized foreign receiver when the original is absent.

## Compatibility and evidence boundary

Protocol 29 keeps both legacy request and reply shapes and the status layout. A protocol 28 receiver continues with Phase 06 management only. Pre-28 and ReversePuck keep their existing gates. Existing bond files can be read after upgrade or rollback. Removed contents can be recreated via established pairing/backup workflows where fixtures allow. Any lost reply on a protocol 29 transaction requires protocol 29 reconciliation after reconnect.

[06-VERIFICATION.md](../06-clear-individual-pairing-slots/06-VERIFICATION.md) records physical inventory, single-removal and scoped focus evidence. Its final-image live host release, per-filesystem-stage faults, physical interruption and staged imports, final repower with Steam input/BLE/settings, and refill evidence remain operator-deferred. Carry the record and scope forward and leave Phase 06 verification status untouched. Phase 07 requires its own batch bench evidence.

## Suggested stable requirement IDs

The initial roadmap entry used `TBD`. The current roadmap and requirements use PAIR-07 through PAIR-09 for Phase 07, preserving PAIR-03 through PAIR-06 for Phase 06. Slot compaction remains out of scope.

| ID | Proposed roadmap acceptance | Decisions |
|---|---|---|
| PAIR-07 | Select one or more occupied physical Steam RF slots, cancel safely, and confirm with current per-slot connection state and count. Changed saved pairings require renewed approval. | D-01–D-08 |
| PAIR-08 | Remove the selection in one durable save, with pending/error/success feedback. Retained physical positions, Steam input, Xbox BLE pairings and settings survive repower. | D-09–D-12 |
| PAIR-09 | Resolve lost replies by fresh same-receiver inventory, classify original/empty/divergent outcomes, support read-only retry, and leave other receivers independently manageable. | D-13–D-16 and reconnect clause |
