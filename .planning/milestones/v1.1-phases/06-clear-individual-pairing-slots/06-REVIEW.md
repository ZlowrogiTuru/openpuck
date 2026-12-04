---
phase: 06-clear-individual-pairing-slots
reviewed: 2026-12-03T13:22:53Z
depth: standard
files_reviewed: 10
files_reviewed_list:
  - OpenPuck/OpenPuck.ino
  - OpenPuck/puck_hid.cpp
  - OpenPuck/puck_hid.h
  - OpenPuck/rf_link.cpp
  - OpenPuck/rf_link.h
  - OpenPuck/usb_tx.cpp
  - OpenPuck/usb_tx.h
  - OpenPuck/webusb_config.cpp
  - docs/index.html
  - tests/steam-rf-pairings.test.cjs
findings:
  critical: 1
  warning: 4
  info: 0
  total: 5
  necessity: 0
status: issues_found
---

# Phase 06 Code Review Report

**Reviewed:** 2026-12-03T13:22:53Z
**Depth:** standard
**Files Reviewed:** 10
**Status:** issues_found

## Summary

Reviewed the changed source between `9f72283` and `2efb30e` against the plan, summary, bench checklist and PAIR-03 through PAIR-06. All 19 browser fixture tests passed with `node --test --test-isolation=none tests/steam-rf-pairings.test.cjs`. Firmware findings are from source inspection. Physical USB and phase verification were outside this review.

## Narrative Findings (AI reviewer)

### Critical Issues

#### CR-01: An unpersisted native clear can resolve a removal as Free

**File:** `OpenPuck/webusb_config.cpp:950–965`, `OpenPuck/puck_hid.cpp:52–67`, `OpenPuck/OpenPuck.ino:372–378`, `OpenPuck/bonds.cpp:57–66`

**Issue:** A native HID clear publishes an empty slot in RAM and marks the bonds dirty. The loop clears the dirty flag and calls `saveBonds()`, which discards the checked save result. If that save fails, inventory still reports the RAM slot as empty. A fresh same-board reply can then resolve an uncertain browser removal as Free while flash still contains the bond. The old pairing can return after repower, violating PAIR-05 and PAIR-06.

**Fix:** Track the persisted snapshot or the slots whose RAM state differs from flash. Preserve the unsaved state after a failed native save, and withhold authoritative inventory for those slots until checked persistence succeeds or RAM is restored to the persisted state. Cover a native clear with a failed save followed by same-board inventory.

### Warnings

#### WR-01: Inventory timeout closes WebUSB and leaves the configurator disconnected

**File:** `docs/index.html:2203–2209`, `docs/index.html:2236–2257`, `docs/index.html:1403–1417`, `tests/steam-rf-pairings.test.cjs:88–96`

**Issue:** If an inventory read never settles, the exchange calls `onGone(false)` and closes the interface. The refresh handler has lost its generation by then, so it cannot render Unavailable. It also never schedules reopening. This can happen when firmware intentionally withholds inventory for a staged legacy import. The whole panel disappears with a reconnecting indicator even though the receiver is still attached. The unreadable-inventory fixture resolves with a stall status, which bypasses the timeout retirement branch.

**Fix:** Have the refresh owner handle timeout recovery after transport retirement. Use bounded reopen attempts and show an explicit unavailable or reconnect state if readback stays blocked. Keep any removal pending and send only inventory during recovery. Add a fixture whose inventory read remains unsettled until close.

#### WR-02: An attach event can be lost during an authorized-device scan

**File:** `docs/index.html:1349–1380`, `docs/index.html:1417`, `tests/steam-rf-pairings.test.cjs:288–306`

**Issue:** The attach handler calls `autoConnect()`, which immediately returns while a scan is already probing. If the intended board attaches after the scan captures its device list, the running scan can finish with the foreign device or no device. The attach schedules no second scan, so the intended board can remain attached and the removal stay unconfirmed. The fixture attaches the intended board before starting its scan.

**Fix:** Record an attach that occurs during probing and schedule a fresh scan after the current owner releases the interface. Test attachment after the first device list is captured, with a foreign receiver already open.

#### WR-03: Native replacement discards its own neutral and disconnect notification

**File:** `OpenPuck/puck_hid.cpp:52–61`, `OpenPuck/puck_hid.cpp:958–988`, `OpenPuck/usb_tx.cpp:76–95`, `OpenPuck/OpenPuck.ino:372–393`

**Issue:** When a native HID write replaces an occupied slot, `puckSlotRemoved()` queues the Steam neutral report and marks the disconnect pending. The same loop call immediately invokes `puckSlotInstalled()`, which discards the neutral and clears the pending disconnect before the HID task or transmit pump runs. If the old controller was holding input and the replacement remains offline, the host may keep the old state and receive no disconnect edge.

**Fix:** Retire the old slot before publishing the replacement. Give its release reports a bounded opportunity to drain, then cancel remaining resends before the new occupant can emit input. Exercise direct replacement of an occupied slot with held input as well as refill of an empty slot.

#### WR-04: Backup restore reports success when checked persistence fails

**File:** `OpenPuck/webusb_config.cpp:989–1004`, `OpenPuck/webusb_config.cpp:1310–1313`, `docs/index.html:2018–2023`

**Issue:** If the checked legacy import save fails, firmware retains the staged entries, sends no result and skips reboot. The browser reports “Backup restored” after sending the command. The user sees success while the original bonds remain on disk and the staged import blocks pairing management.

**Fix:** Provide a version-gated, checked import result and require it before reporting success. On failure, identify the staged restore and offer an explicit retry or discard that also clears the management guard when appropriate.

---

_Reviewed: 2026-12-03T13:22:53Z_
_Reviewer: gsd-code-reviewer_
_Depth: standard_
