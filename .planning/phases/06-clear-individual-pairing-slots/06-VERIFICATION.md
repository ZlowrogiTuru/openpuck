---
phase: 06-clear-individual-pairing-slots
verified: 2026-12-03T13:32:45Z
status: human_needed
score: 6/11 must-haves verified
covered_files: [
    ".planning/REQUIREMENTS.md",
    ".planning/ROADMAP.md",
    ".planning/phases/06-clear-individual-pairing-slots/.continue-here.md",
    ".planning/phases/06-clear-individual-pairing-slots/06-01-BENCH-CHECKLIST.md",
    ".planning/phases/06-clear-individual-pairing-slots/06-01-PLAN.md",
    ".planning/phases/06-clear-individual-pairing-slots/06-01-SUMMARY.md",
    ".planning/phases/06-clear-individual-pairing-slots/06-REVIEW-DISPOSITION.md",
    "OpenPuck/OpenPuck.ino",
    "OpenPuck/bonds.cpp",
    "OpenPuck/bonds.h",
    "OpenPuck/fault_diag.h",
    "OpenPuck/puck_hid.cpp",
    "OpenPuck/puck_hid.h",
    "OpenPuck/rf_link.cpp",
    "OpenPuck/rf_link.h",
    "OpenPuck/usb_tx.cpp",
    "OpenPuck/usb_tx.h",
    "OpenPuck/webusb_config.cpp",
    "docs/index.html",
    "tests/steam-rf-pairings.test.cjs"
  ]
covered_digest: "v4:sha256:a6059c9ad2cb9ae03b58a96046242635ca5cec193c775ad8fd708fa0d0a54060"
behavior_unverified: 5
overrides_applied: 0
behavior_unverified_items:
  - truth: "Plan D-03 — Connected removal releases selected host input and disconnects that controller."
    test: "Remove a live bond on the final image in Steam and WebUSB-enabled translated modes."
    expected: "The warning precedes confirmation, selected host state is released and retained input continues."
    why_human: "Browser and host harnesses simulate the device and endpoint."
  - truth: "Plan D-04 and roadmap criterion 4 — A fresh same-receiver read resolves interrupted removal."
    test: "Interrupt removal and exercise intended-board readback, including the legacy staging guard."
    expected: "A correlated durable intended-board inventory establishes occupied or free. Staged, stale, unreadable and foreign states keep recovery pending."
    why_human: "The browser fixture mocks USB and firmware persistence."
  - truth: "Plan persistence and roadmap criterion 5 — The vacancy, retained Steam index and input, BLE pairings and settings survive repower, and the vacancy is reusable."
    test: "Physically repower the final build and exercise native pairing and Backup & clone on designated fixtures."
    expected: "The vacancy and retained data survive, and refill restores new controller input at the intended index."
    why_human: "Task 1 repower covered only vacancy and retained indices. Final image, host input, BLE, settings and physical refill remain pending."
human_verification:
  - test: "Final configurator compatibility, inventory and cancellation"
    expected: "Older OpenPuck shows the update message and ReversePuck hides the card. The final image shows four correct physical rows in a sparse layout, exposes loading and unavailable states, fits at 320 CSS px, and returns focus on Keep or Escape with zero removal sends."
    why_human: "Task 1 has actual Chromium evidence for inventory, Keep, Escape, focus and narrow layout. Final image and physical compatibility fixtures remain pending."
  - test: "Final-image live removal in Steam mode"
    expected: "Hold input with two Steam bonds present. The warning identifies the connected slot, approval sends confirmed-live byte 1, and a saved reply precedes selected neutral input and bounded 0x79 disconnect notifications. Retained input continues without reboot. An offline-to-live transition requires fresh connected confirmation."
    why_human: "Real host reports from the final image require live Steam RF and HID fixtures."
  - test: "Final-image live removal in a WebUSB-enabled translated mode"
    expected: "Remove a controller while it holds buttons and, where presented, lizard keys. The old mapping releases selected host state, retained input continues on its original mapping, and the receiver stays up."
    why_human: "Host-visible translated and desktop input release needs physical fixtures."
  - test: "Checked removal save failures on a bench build"
    expected: "Induce open, short write, sync, close and rename failures where the seam supports them. Result 2 preserves selected and retained flash records and live input. Record unavailable fault cases and restore the final image."
    why_human: "The host harness injects one failed save at the function boundary. Device filesystem and live input effects need a bench fault seam."
  - test: "Interrupted removal and same-board readback on hardware"
    expected: "Exercise interruption before save, dropped acknowledgment after save while still connected, unreadable readback, foreign board with a free target index, and intended-board reattach with a changed descriptor. Check manual chooser when authorization is needed. A fresh intended-board read alone resolves occupied or free, and exactly one removal is sent."
    why_human: "Fixture coverage uses simulated transfers, disconnects and descriptors."
  - test: "Legacy staged restore isolation across USB sessions"
    expected: "With a pending removal, stage a RAM-only clear via 0x0D and cycle USB while retaining RAM. The old ticket is rejected and inventory is withheld before 0x0E. A failed save keeps the guard active. Reconcile read-only after checked commit and restart or actual discard."
    why_human: "Needs an isolated receiver and USB session rollover with RAM retained."
  - test: "Final-image physical repower with Steam input, BLE and settings"
    expected: "With the original puck unplugged, physically repower OpenPuck after removal. The selected index stays free, retained Steam controllers reconnect and send input at their original indices without re-pairing, the paired Xbox Series X|S 1914 reconnects via BLE, and a non-default saved setting persists."
    why_human: "The Task 1 physical repower only established the vacancy and retained indices, including one live bit."
  - test: "Physical refill by Backup & clone"
    expected: "Prepare the selected vacancy as the first free index. Transfer from an original puck, then unplug it. OpenPuck fills the intended index, retains other indices and delivers host input from the transferred Steam Controller."
    why_human: "Needs an original puck, OpenPuck and a transferable Steam RF pairing."
  - test: "Physical same-boot native pairing refill"
    expected: "Pair into the prepared vacancy without rebooting. Verify selection of the intended index, retained indices, first new host input and no old input or disconnect reports after new input begins."
    why_human: "The host harness covers install and release ordering through simulated endpoints. Native pairing and host input need the Steam Controller and pairing host."
---

# Phase 06 verification

**Goal** — Free and reuse a selected Steam RF slot from the WebUSB configurator while preserving other pairings and receiver settings.

**Status** — `human_needed` at `46e22b1`. Initial verification covers the five roadmap criteria and six plan truths. Three pending behavior groups account for five contract entries. No blocking code defect was established.

## Observable truths

| Contract | Truth | Verdict | Evidence |
|---|---|---|---|
| Roadmap 1 | Show all four physical positions, including offline occupied slots. | Verified | Chromium Task 1 inventory and post-repower readback, plus final fixture coverage for holes, empty state and gating. |
| Roadmap 2 | Confirm one occupied slot and preserve saved state on cancellation. | Verified | Task 1 Keep and Escape restored focus and issued zero removal sends. Current confirmation binds the physical slot and cancel only dismisses the modal. The final regression asserts zero mutation. |
| Roadmap 3 | Show Free after confirmed save. Failed save preserves occupancy. | Verified | Actual Task 1 result-0 exchange. Final browser regression exercises result 0 and result 2. Host-side management spot-check exercised failed save and subsequent success using the current transaction code. Individual filesystem faults remain pending onsite. |
| Roadmap 4 | Resolve a lost reply using fresh intended-receiver inventory. | Present, behavior unverified onsite | Fixture covers fresh empty and occupied reads, stale/malformed responses, retired reads, a foreign receiver and intended reattach during a probe. Hardware interruption and legacy staging remain pending. |
| Roadmap 5 | Physically repower with retained Steam reconnect, BLE and settings, then demonstrate refill. | Present, behavior unverified onsite | Task 1 physically retained the vacancy and indices. Final-image repower with host input, BLE and settings, and physical refill are pending. |
| Plan D-01 | Dedicated Controller card with all four ordered slots. | Verified | Four rows driven by inventory masks in production JavaScript. Chromium and final browser fixtures observed sparse positions and offline labels. |
| Plan D-02 | Confirmation identifies physical slot and connection state. Cancel preserves saved data. | Verified | Actual Task 1 cancel and Escape and final fixture coverage for offline and connected confirmation. No mutating send on cancellation. |
| Plan D-03 | Warn before removing an actively connected controller and disconnect it. | Present, behavior unverified onsite | Final browser fixture verifies warning, confirmed-live field and result 3 refresh. Host-side code spot-check verifies connected guard and successful post-save teardown. Real host release and disconnect in both mode families remain pending. |
| Plan D-04 | Keep uncertain removal pending until a fresh same-board read resolves it. | Present, behavior unverified onsite | Both FICR words key pending state. Tests exercise authorized probes and reject foreign inventory as resolution. Physical interrupted and legacy staged transactions remain pending. |
| Plan save and readback | Saved reply or fresh correlated empty read establishes Free. Explicit failure preserves occupied and live state. | Verified | Task 1 observed the saved route. Latest fixture covers both UI routes and failure. Current firmware transaction passed a host spot-check for result 2 with unchanged saved and live state. |
| Plan persistence and reuse | Repower preserves retained Steam, BLE and settings, and the vacancy can be filled. | Present, behavior unverified onsite | Actual Task 1 evidence proves the narrower vacancy and index claim. Native install and HID queue regressions support wiring. PAIR-06 needs physical end-to-end evidence. |

## Chromium and physical repower evidence

The [Task 1 bench capture](.continue-here.md) records Chromium 158.0.8127.88 on Linux at a loopback origin with a designated nRF52840 OpenPuck in Steam mode, build `06-01-task1`, protocol 28. A real `0xB0` inventory returned ticket `3885186349`, occupied mask `0x07` and live mask `0x00`. Chromium sent all 11 bytes of `0x2F` with request `3885186350`, slot index 0 and confirmed-live 0. Bulk IN returned `B1 0E` with the matching request, selected index, board identity and result 0. The UI showed slot 1 Free, with slots 2 and 3 still paired.

The operator physically removed and restored power. A fresh `0xB0` for request `2134302916` on the same board returned occupied `0x06` and live `0x02`. Slot 1 stayed Free, slot 2 was Connected, slot 3 stayed Offline and slot 4 stayed Free. Retained indices stayed fixed. Keep and native Escape on slot 3 issued zero additional `0x2F` sends and restored focus. At 320 CSS px all four rows fit the card and the card fit the viewport. The review record also documents a read-only four-slot check with the corrected page against the Task 1 receiver. Retained host input, BLE reconnection, setting preservation and refill await final bench observations.

## Artifacts and key links

| Source | Verified wiring |
|---|---|
| `docs/index.html` | `steamRfRender` maps occupied and live bits to physical rows. The confirmation captures the device, endpoints, generation, slot and ticket. `steamRfExchange` checks transfer size, frame length and reply correlation. `openDevice` and the authorized-device probe use fresh inventory and `steamRfApplyInventory` resolves pending state only for the matching board. |
| `OpenPuck/webusb_config.cpp` | Fixed 5- and 11-byte requests reach `webusbManageSlots`. The bond mutex protects ticket validation, record comparison and the indexed snapshot. The SOF drain sends whole session-matched frames. USB generation changes invalidate tickets and partial commands. Staged legacy import persists in RAM across generation rollover, invalidates the ticket and withholds inventory. Checked commit restarts into durable state. |
| `OpenPuck/bonds.cpp` | `saveBondSnapshot` checks open, full write, sync, close and rename of the temporary file. Only the selected entry is zeroed on removal. Boot loads indexed entries in order. This path writes the Steam bond file. BLE and settings have separate persistence paths. |
| `OpenPuck/rf_link.cpp`, `OpenPuck/puck_hid.cpp`, `OpenPuck/usb_tx.cpp`, `OpenPuck/OpenPuck.ino` | Durable removal precedes selected RF cleanup and host release. Steam queues neutral and disconnect reports and desktop input is recomputed. Translated modes release through the existing mapping. The loop applies checked native saves before installing a bond, derives its RF address before publishing it, and drains or times out old release traffic before refill. The clone merge selects the first free index and derives its address before setting it used. |
| `tests/steam-rf-pairings.test.cjs` | Executes production configurator code against a DOM and WebUSB seam. Assertions cover actual command bytes, selected rows, mutation counts and recovery scheduling. |

## Regressions and review

| Check | Result |
|---|---|
| `node --test --test-isolation=none tests/steam-rf-pairings.test.cjs` | 21 passed against the final checkout. |
| `make check CLANG_FORMAT=/tmp/openpuck-clang-format-18/clang_format/data/bin/clang-format` and phase diff whitespace check | Passed. |
| Temporary host regression rebuilt from current sources | Passed native persistence, durable export, inventory gating, release ordering, shared traffic, timeout and refill. A verifier spot-check also exercised management results 3, 2 and 0, checking selected and retained indexed data and live state. The harness stubs flash, RF and HID endpoints. |
| Final Feather nRF52840 build | Recorded clean build reviewed. The existing `build/06-01-final/OpenPuck.ino.uf2` hashes to `55a3031842340234c017f981eeb20aee698cbed633c6d2e85e6d4e887d7273b7`. Build and flashing were outside this verifier run. |

The fixes in `3a2ce66` and `e514fac` are present. Final regressions cover stalled read retirement and attach during a probe, and the source labels legacy backup restoration unverified until the operator checks it. The native regression exercises failed persistence and old HID release before replacement. The reviewed command path has bounded indices, session and ticket validation, a record recheck, and checked persistence upstream of teardown. Management inventory exposes masks and an opaque board identity. No unresolved high or critical review finding was established.

## Requirements coverage

| Requirement | Evidence from 06-01 | Verification |
|---|---|---|
| PAIR-03 | Roadmap 1 and D-01 | Verified with real Task 1 inventory and final fixtures. Final compatibility and layout are in UAT. |
| PAIR-04 | Roadmap 2 and D-02, with D-03 live extension | Confirmation and cancellation verified. Final-image live host release remains in UAT. |
| PAIR-05 | Roadmap 3–4 and D-04 | Durable saved reply and explicit failure behavior verified. Same-board recovery passes the browser fixture. Physical interruption, legacy staging and granular filesystem fault checks remain in UAT. |
| PAIR-06 | Roadmap 5 and plan persistence/reuse | Pending final physical repower with retained Steam host input, BLE reconnect and settings, plus at least one real refill on the original-puck/OpenPuck/Steam Controller bench. Record either refill path still outstanding as pending. |

## UAT handoff

Seed the nine pending cases from `human_verification`. Record revision and hash, receiver model, OS, Chromium and origin, USB mode, physical indices, request IDs and masks, and board identity equality. Keep identity bytes and bond records private. Carry the Task 1 observations forward with their build scope. The next command after seeding is `$gsd-verify-work 06`.
