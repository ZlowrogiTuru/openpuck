# Phase 07 pattern map

**Mapped:** 2026-12-04
**Scope:** OpenPuck WebUSB request/reply, static configurator and regressions.

| Target | Role and data flow | Closest production analog | Pattern to carry forward |
|---|---|---|---|
| `OpenPuck/webusb_config.cpp` | Controller, session-scoped request/reply and serialized write | `webusbManageSlots`, `removeSlot`, `webusbPoll`, SOF drain around `g_slotReplyPending` | Validate request ID, session, native revision and staging under the mutex. Copy once, mutate indexed entries, save once, then release each target. Preserve per-marker frame lengths and exact send lengths when widening the static reply buffer. Both inventory markers share staleness and staged-import suppression. |
| `docs/index.html` | Component and transport, DOM events plus WebUSB | `steamRfRender`, `steamRfConfirm`, `steamRfDismiss`, `steamRfExchange`, `steamRfRefresh`, `openDevice`, `autoConnect` | Keep four persistent physical rows, reuse the native dialog/status, put focus on the safe action and restore it to the invoker or a surviving control. Guard activation while preserving native focus across polls. Retire a failed transfer before a new reader starts. Use the pending board-keyed map with typed single/batch entries. |
| `tests/steam-rf-pairings.test.cjs` | Browser behavior regression, event-driven DOM and scripted transport | `fixture`, `receiver`, captured `writes`, `reads` and attach/disconnect handlers | Evaluate the actual production script. Verify wire bytes and target board, UI state, focus and mutation counts. Retain all protocol 28 cases with version 28 as their fixture default. Add protocol 29 and per-slot fingerprint fixtures. |
| `tests/steam-rf-batch-firmware.test.cjs` (new) | Host-side transaction regression, fake LittleFS, RF, HID and USB boundaries | Node's built-in runner from the browser fixture and host C++ shims under `tests/xinput/` | Compile actual production functions with narrowly scoped stubs. Fail loudly on missing source boundaries. Use a temporary directory, clean it on completion, and trace persistence/teardown ordering and exact frame bytes. Use the sketch build to exercise full-TU integration. |

## Source excerpts and reuse boundaries

### Indexed persistence and post-save release

`OpenPuck/webusb_config.cpp`, `removeSlot`:

```cpp
copyBondEntries(entries);
entries[slot] = {};
if (session != g_cloneSession)
	return SLOT_INVALID;
if (!saveBondSnapshot(entries))
	return SLOT_SAVE_FAILED;
```

Generalize the selection inside the checked snapshot. `OpenPuck/bonds.cpp` owns the `lfs_file_open` → `lfs_file_write` → `lfs_file_sync` → `lfs_file_close` → `lfs_rename` sequence. `OpenPuck/rf_link.cpp::rfClearSlot` and `OpenPuck/puck_hid.cpp::puckSlotRemoved` own release semantics. `OpenPuck/usb_mount.h` distinguishes physical indices from presented USB indices. These are reuse references. The phase needs no changes to their storage formats or mode mappings.

### Browser target and request correlation

`docs/index.html`, `steamRfCurrent`:

```js
return dev===target.device && epIn===target.input && epOut===target.output &&
  steamRfGeneration===target.generation;
```

Keep these checks after awaits. Match request ID, both board words, echoed mask and result code on batch replies. Use `steamRfRetire` for unsettled reads and short mutating writes. In `steamRfApplyInventory`, separate acknowledged operations from readback classification. Preserve board-keyed outcomes across `steamRfReset`, while dropping transient UI from the old connection.

### Inventory invalidation

`OpenPuck/webusb_config.cpp`, `nativeInventoryStale`:

```cpp
const bool stale = puckSlotWritesPending() ||
		   g_inventoryNativeRevision != puckSlotWriteRevision();
```

Preserve this invariant at the drain as well as dispatch. Keep `g_importMask` across session rollover. Reuse the fixed-command timeout quarantine for both new operations. Use `OpenPuck/src/libxsm3/excrypt_sha.c::ExCryptSha` for bounded record equality hints. Raw records continue to stay out of management replies.

### Freeze versus update

Phase 06's `steamRfRefresh` freezes inventory while the single confirmation is open. Batch confirmation needs periodic read-only sampling and in-place updates. Keep the single guard for Phase 06 and make the batch guard discriminate the confirmation kind. Avoid replacing focused checkboxes or dialog action nodes during polling.
