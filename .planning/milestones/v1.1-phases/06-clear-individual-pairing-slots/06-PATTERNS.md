# Phase 06: Clear individual pairing slots - Pattern Map

**Mapped:** 2026-12-03
**Files analyzed:** 8 implementation candidates
**Analogs found:** 8 / 8

## File Classification

| Modified File | Scope | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|---|
| `docs/index.html` | Core | component | event-driven, request-response | Xbox BLE Forget and clone flow in `docs/index.html` | exact |
| `OpenPuck/webusb_config.cpp` | Core | controller | request-response | clone transaction and bond export in `OpenPuck/webusb_config.cpp` | exact |
| `OpenPuck/rf_link.cpp` | Core | service | event-driven | per-slot RF down edge in `OpenPuck/rf_link.cpp` | exact |
| `OpenPuck/puck_hid.cpp` | Core | controller | event-driven | per-slot Steam disconnect and HID pairing write in `OpenPuck/puck_hid.cpp` | exact |
| `OpenPuck/bonds.cpp` | Conditional if a persistence helper is needed | store | CRUD, file-I/O | indexed snapshot and reload in `OpenPuck/bonds.cpp` | exact |
| `OpenPuck/bonds.h` | Conditional if exposing a helper | model | CRUD | `BondEntry` and bond API in `OpenPuck/bonds.h` | exact |
| `OpenPuck/identity.cpp` | Conditional if centralizing the management ID | utility | transform | FICR read in `OpenPuck/identity.cpp` | role-match |
| `OpenPuck/OpenPuck.ino` | Conditional if coordinating refill in the loop | service | event-driven | deferred bond save in `OpenPuck/OpenPuck.ino` | exact |

CONTEXT and RESEARCH imply changes to existing entry points. They specify onsite scenarios and leave any instrumented failure seam to planning. Existing USB mount mapping, radio address derivation, haptic cleanup, settings, and BLE persistence are integration references.

## Pattern Assignments

### `docs/index.html` (component, event-driven and request-response)

**Analog:** `docs/index.html`. The Xbox BLE Forget handler guards confirmation and binds a pending operation to a device, slot, and token (3086–3095).

```js
if(!dev || bleForgetPending || !confirm("Forget Xbox BLE "+(slot+1)+"?")) return;
const token = Number($("#bleForget"+slot).dataset.token);
```

```js
bleForgetPending={device:dev,slot,token,timeout};
$("#bleForgetStatus").textContent="Removing pairing…";
send([0x2B,slot,token]);
```

Its status handler matches all three before clearing pending state (1390–1393).

```js
const ack = bleForgetPending;
if(ack && ack.device===dev && p[249]===ack.slot && p[250]===ack.token && p[251]) {
  clearTimeout(ack.timeout);
  bleForgetPending=null;
```

Use the four physical rows, dialog copy and focus behavior in `06-UI-SPEC.md`. Bind confirmation to the selected receiver and inventory. Disable mutation controls during the transaction and expose the outcome through a live region. The BLE timeout clears its pending operation. Steam removal needs to retain an uncertain outcome and reconcile it on a fresh read. The diagnostic slot tabs use presence heuristics (1451–1503). Build management rows from an explicit occupancy mask and a separate live mask.

**Checked USB transaction** (2042–2047, 2081–2091, 2100).

```js
const sendChecked=async(bytes)=>{
  assertTarget();
  const result=await deadline.run(target.transferOut(output,bytes));
  assertTarget();
  if(result.status!=="ok" || result.bytesWritten!==bytes.length) throw new Error("USB write did not finish.");
};
```

```js
const ack=await frame(0xAE,p=>p.byteLength===8 && p.getUint32(0,true)===id);
```

Reuse the clone capability gate and framed parser (2048–2066, 2081–2091). Its idle wait drains competing reads before claiming endpoint ownership (2071–2081). Capture device, endpoints and connection generation. A deadline must also settle or retire the outstanding reader before another request can use that endpoint. A checked write establishes transport delivery. A correlated saved reply, or a fresh correlated empty read from the same receiver, establishes deletion.

**Connection guard** (1240–1243).

```js
ifNum=found.ifNum; epIn=found.epIn; epOut=found.epOut;
await dev.claimInterface(ifNum);
await dev.controlTransferOut({requestType:"class", recipient:"interface", request:0x22, value:0x01, index:ifNum});
isDongle = (dev.productId === 0x1302); // ReversePuck controller dongle vs a puck (0x1304 / real)
```

Use the shared `openDevice` lifecycle for manual and automatic recovery after positive firmware identification. Key pending removal by opaque management board ID across reattachment. A different receiver can load its own inventory while the original operation remains pending. Retry the verification read after reattachment and keep delete submission tied to explicit confirmation.

### `OpenPuck/webusb_config.cpp` (controller, request-response)

**Analog:** `OpenPuck/webusb_config.cpp`. The controller already imports the dependencies needed for a loop-owned transaction (1–8).

```cpp
#include "webusb_config.h"
#include "board_config.h"
#include "config.h"
#include "bonds.h"
#include "rf_link.h"
#include "radio.h"
#include "haptics.h"
#include "puck_hid.h"
```

**Physical inventory** (426–432, 262–264).

```cpp
uint8_t mask = 0;
for (int s = 0; s < NSLOT; s++) {
	if (g_slot[s].used)
		mask |= (uint8_t)(1u << s);
	memcpy(&p[4 + s * 24], g_slot[s].rec, 24);
}
p[3] = mask;
```

```cpp
bool sup = g_slot[s].used && g_connReplyMs[s] != 0 &&
	   (nowMs - g_connReplyMs[s]) < 300u;
p[63 + s * 3] = sup ? 1 : 0;
```

Use the mask and link predicate in a small management frame with receiver identity and a read token. Keep the export format for backup and clone. Allocate request and response values after checking both firmware trees, extend the parser opcode and length handling (983–1020), and validate the physical index before indexing or changing anything.

**Commit and result** (874–882, 909–920, 932–940).

```cpp
if (saveBondSnapshot(entries)) {
	for (int i = 0; i < missingCount; i++) {
		uint8_t slot = freeSlots[i];
		relayClearSlot(slot);
		memcpy(g_slot[slot].rec, entries[slot].rec, 24);
		rfGenSessionAddr(slot);
		g_slot[slot].used = true;
	}
	copied = missingCount;
} else {
	result = 3;
}
```

```cpp
uint8_t result = mergeClone(cmd + 6, cmd[5], copied, skipped, needed);
if (session != g_cloneSession)
	return;
memcpy(g_cloneReply + 2, cmd + 1, 4);
g_cloneReply[6] = result;
```

The clone transaction takes the bond lock before copying all indexed entries. Adapt that transaction to clear just the selected snapshot entry. A failed save preserves occupancy and live state. After a successful save, publish the selected entry and arrange per-slot teardown. Match the generation before enqueuing a reply and recheck it in the SOF drain. The existing clone reply waits for a connected interface and whole-frame FIFO capacity (646–655).

### `OpenPuck/rf_link.cpp` (service, event-driven)

**Analog:** `OpenPuck/rf_link.cpp` down-edge handling (4352–4366).

```cpp
if (wasUp[s] && !up) {
	memset(&g_in[s], 0, sizeof g_in[s]);
	tritonTimestamp47Reset((uint8_t)s);
	g_lastInputRid[s] = 0;
	if (g_active)
		g_active->onReport45(s, neutral45, true,
				     sizeof neutral45);
}
wasUp[s] = up;
```

Keep teardown local to the removed physical slot. Clear its reply freshness, pending query, relay work, and input/dedupe state. Use the existing per-mode release machinery with the Steam occupancy guard accounted for. The connection scan already restricts polling to used slots (4064–4075). Preserve loop ownership when regenerating the address on native refill.

### `OpenPuck/puck_hid.cpp` (controller, event-driven)

**Analog:** `OpenPuck/puck_hid.cpp` per-slot Steam connection edge (976–984).

```cpp
if (g_powerOffMs[s] && g_powerOffMs[s] != poHandled[s]) {
	poHandled[s] = g_powerOffMs[s];
	uint8_t st = 0x01;
	hapLogAdd(0xFB, 0x79, &st, 1); // ->host push (capture)
	usbTxHid(&hid[s], 0x79, &st, 1);
	usbConn[s] = false;
	discEdgeMs[s] = millis();
	last79[s] = millis();
}
```

Preserve the per-interface report shape and bounded resends (999–1006). The status loop skips unused slots (968–970) and Steam report forwarding also checks occupancy (733–736). Plan an explicit post-commit release and disconnect path that works for an empty slot. Test held gamepad and lizard input. The addressed HID pairing writer locks the update, clears queued relay data on fresh installation, and requests deferred persistence (513–530). Use that writer as the native refill integration point and arrange address regeneration in loop context.

### `OpenPuck/bonds.cpp` (store, CRUD and file-I/O)

**Analog:** `OpenPuck/bonds.cpp` checked temp-file replacement (34–46).

```cpp
int err = lfs_file_open(fs, &file, BOND_TEMP,
			LFS_O_WRONLY | LFS_O_CREAT | LFS_O_TRUNC);
if (!err) {
	bool written = lfs_file_write(fs, &file, entries,
				      sizeof entries) == sizeof entries;
	int sync = written ? lfs_file_sync(fs, &file) : LFS_ERR_IO;
	int close = lfs_file_close(fs, &file);
	err = sync ? sync : close;
	if (!err)
		err = lfs_rename(fs, BOND_TEMP, BOND_FILE);
}
InternalFS._unlockFS();
return err == 0;
```

Reuse the checked writer and indexed load loop (69–82). The legacy void wrapper snapshots under the mutex and saves after releasing it (57–67). The clone caller supplies the checked, serialized transaction pattern needed for removal.

### `OpenPuck/bonds.h` (model, CRUD)

**Analog:** `OpenPuck/bonds.h` persisted entry and API boundary (36–43).

```cpp
struct BondEntry {
	uint8_t used;
	uint8_t rec[24];
};

void lockBonds();
void unlockBonds();
bool saveBondSnapshot(const BondEntry (&entries)[NSLOT]);
```

Keep the fixed `NSLOT` snapshot and 25-byte entry layout. Keep runtime feature replies and pending-query state in `Slot` (14–25). Declare any new cross-module helper next to the existing owner API.

### `OpenPuck/identity.cpp` (utility, transform)

**Analog:** `OpenPuck/identity.cpp` reads FICR in the existing identity module (29–35).

```cpp
uint32_t id = NRF_FICR->DEVICEID[0] ^ NRF_FICR->DEVICEID[1];
snprintf(g_unit, sizeof g_unit, "FXB99602%05lX",
	 (unsigned long)(id & 0xFFFFF));
```

Reuse hardware access only. Encode both full words for the opaque management ID. The display serial folds and truncates those words, and translated modes add descriptor suffixes.

### `OpenPuck/OpenPuck.ino` (service, event-driven)

**Analog:** `OpenPuck/OpenPuck.ino` loop-owned consumption of a HID writer signal (372–378).

```cpp
if (g_dirty) {
	g_dirty = false;
	// A bond flash write erases+programs a page with interrupts effectively stalled for ms -- a known
	// watchdog-hang class on slow-flash clones, so leave a crumb bracketing it in the recorder.
	faultDiagTrace(FR_SAVE, 0);
	saveBonds();
}
```

If native refill needs another deferred action, preserve per-slot scheduling and synchronize with the bond writer so a newer record or dirty update survives. The void save path supplies a loop ownership precedent. The checked WebUSB transaction supplies removal acknowledgment.

## Shared Patterns

- **Physical indices.** The export bit `1u << s` identifies firmware slot `s`, and the UI label is `s + 1`. USB presentation translates through `g_usbToBond[u]` in `OpenPuck/usb_mount.cpp:37–57`. Use the physical index for storage, live cleanup, recovery, and refill.
- **Transaction boundaries.** Follow `OpenPuck/webusb_config.cpp:874–945` for lock, complete snapshot, save, publish, and correlate. The clone merge fills recorded holes in ascending physical order. Audit the legacy import writer and serialize browser operations sharing the bulk endpoint.
- **USB lifecycle.** `OpenPuck/webusb_config.cpp:32–36,57–60` advances the clone session on bus reset, unplug, and interface reopen. Apply the same generation guard to partial management commands and queued replies. Use hardware identity for recovery across sessions.
- **Verification.** Use a sparse inventory, a live removal with held input, an explicit write failure, and a disconnect after save but before reply. Verify the same receiver resolves uncertainty and a different receiver leaves it pending. Power-cycle to check retained indices, BLE pairings, and settings. Exercise native and transfer refill and check the new session address in the same boot.

## No Analog Found

All eight candidate files have tracked precedents. The combination of a full board ID, uncertain deletion, and fresh readback after reattachment is new. Compose it from the clone transport, FICR identity access, and the shared browser connection lifecycle.

## Metadata

**Analog search scope:** `OpenPuck/`, `docs/index.html`, and ReversePuck WebUSB source discovery
**Files scanned:** 9 tracked source files read for patterns or integration context
**Pattern extraction date:** 2026-12-03
