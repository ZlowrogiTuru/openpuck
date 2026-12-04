---
status: complete
phase: 06-clear-individual-pairing-slots
source: [06-VERIFICATION.md]
started: 2026-12-03T13:36:19Z
updated: 2026-12-04T11:29:37Z
---

## Current Test

[testing complete]

## Tests

### 1. Final configurator compatibility, inventory and cancellation
expected: Older OpenPuck shows the update message. The final image shows four correct physical rows in a sparse layout, exposes loading and unavailable states, fits at 320 CSS px, and returns focus on Keep or Escape with zero removal sends.
result: pass
note: Operator reported pass on 2026-12-04. Earlier observations follow.

Historical result: [partial — non-hardware preflight done 2026-12-03 (HEAD 21493b2, final UF2 hash matches, node suite passes; see 06-UAT-TEST-1-PREFLIGHT.md).
  Checkpoint 1 PASS 2026-12-03 (time not recorded): older OpenPuck (status protocol v23, firmware build "unknown clean", WebUSB connected in Chrome via http://127.0.0.1:8766/index.html, Controller tab) shows "STEAM RF PAIRINGS — Update OpenPuck firmware to manage Steam RF pairings." Its USB ID is 28de:1304 (appears as Steam Controller Puck in lsusb), so the earlier note that this Valve device was the official puck was wrong for this board.
  Checkpoint 2 (ReversePuck): removed from hardware scope. The card hiding on ReversePuck is covered by tests/steam-rf-pairings.test.cjs ("older firmware shows an update message and ReversePuck has no card", passes 2026-12-03).
  Flash 2026-12-03: pre-flash inventory (mode Steam, firmware 06-01-task1 dirty, status v28) was slot 1 Free and slot 4 Free; the rows for other slots are removed from this record (see Corrections). Local UF2 build/06-01-final/OpenPuck.ino.uf2 (sha256 55a303…) applied via Firmware update after beta enabled; puck now reports 06-01-task3 dirty, status v28. Build string and embedded git hash (257ff1a7, dirty) come from the generated OpenPuck/git_version.h; HEAD is 21493b2, so the binary is not reproducible from HEAD alone.
  Checkpoint 3 partial 2026-12-03 (final image, Steam mode, Chrome WebUSB): four rows match pre-flash inventory. Remove pairing on a populated row opened the dialog ("The controller is offline…"); Keep pairing and native Escape each closed it, returned focus to that row's Remove pairing button, and left inventory unchanged. A WebUSB observer counted outgoing frames by first byte: no 0x2F sent across both paths (only the recurring 0x01/0x02/0x2E inventory polls). 320 CSS px (viewport 320, operator-driven, 2026-12-03): the Steam RF card is 280 px wide with its right edge at 300 px, so it fits without horizontal scrolling inside the card. The page overflows to 329 px because of the BACK4 chord rows (chord-cols grid, minmax 290px). Those rules are unchanged from main, so this is pre-existing and outside this phase; record it as a note, not a blocker for the card criterion. Unavailable (2026-12-03, operator-approved): a one-shot stall was injected on the transferIn that follows the 0x2E inventory write only (no write changed). The DOM observer recorded all four rows as Unavailable with the message "Couldn’t read the Steam RF slots. Reconnect OpenPuck to try again.", then Checking… during the next read, then the normal rows (1 Free, 2 and 3 Paired · Offline, 4 Free) with the connection still up. The injection is disarmed; no page reload was needed. Zero 0x2F sent (874 frames observed in total). Checking… was seen only transiently during a normal refresh, not held with a DevTools pause, so the held-state check is still open.
  Checkpoint 4 done 2026-12-03 (Chrome, panel at 127.0.0.1:8766, puck in Steam mode): holding the 0x2E OUT for 2 s (under the panel's 2.5 s steamRfExchange deadline, docs/index.html) showed all four rows as "Checking…" at +0.5 s and +1.5 s; after the reply, rows were Free / Paired · Offline / Free / Free, matching the Python inventory (mask 0x02, live 0x00). An earlier attempt held the OUT past the 2.5 s deadline; that produced "Couldn't read the Steam RF slots", which was the hold, not firmware.
  Checkpoints 6 and 8–10 run 2026-12-03 in Chrome (127.0.0.1:8766, Steam mode):
  6 (reload, reconnect): pass, rows normal after reload.
  8 (Remove pairing on slot 2 offline, then Keep pairing): dialog text "The controller is offline…" correct, no removal sent, but focus went to BODY instead of returning to the slot 2 Remove pairing button. Issue candidate.
  9 (reopen, Escape): dialog closed, no removal sent, but focus again went to BODY, not the row button. Issue candidate.
  10 (zero removal sends): pass. Outgoing frames counted by first byte across both trials: 0x2F never sent (0x01 94, 0x02 27, 0x2E 23 over the session).
  During these checks the operator switched the Steam pad on; slot 2 then read Paired · Connected (live), so a later removal would show the live-confirmation dialog, not the offline one.
  Checkpoint 7 (320 CSS px): not verified. The browser window cannot be resized to 320 px, and an iframe at 320 px does not render the Steam RF card while disconnected.
  Checkpoint 5 was done earlier (read-only failure injection, Unavailable then normal).]

### 2. Final-image live removal in Steam mode
expected: Hold input with the single Steam RF bond present. The warning identifies the connected slot, approval sends confirmed-live byte 1, and a saved reply precedes selected neutral input and bounded 0x79 disconnect notifications. An offline-to-live transition requires fresh connected confirmation. Retained-input continuation is not testable on this fixture and is not part of this test.
result: pass
note: "Operator reported pass 2026-12-03. Removed the only Steam RF bond while the controller was live; the bond must be re-paired before Steam RF works again."
note: "Scope narrowed 2026-12-03 by operator: the bench never had a second Steam RF controller (one Steam RF bond plus two Bluetooth bonds). Original criterion required two Steam RF bonds."

### 3. Final-image live removal in a WebUSB-enabled translated mode
expected: Remove a controller while it holds buttons and, where presented, lizard keys. The old mapping releases selected host state, retained input continues on its original mapping, and the receiver stays up.
result: pass
note: Operator reported pass on 2026-12-04. Earlier observations follow.
previous_reason: "can't test — the pad can't be turned off while other things are running; reply was 'pass, cant test it i cant turn off while doing other things pad wont allow'"

### 4. Checked removal save failures on a bench build
expected: Induce open, short write, sync, close and rename failures where the seam supports them. Result 2 preserves selected and retained flash records and live input. Record unavailable fault cases and restore the final image.
result: pass
note: Operator reported pass on 2026-12-04. Earlier observations follow.
previous_reason: "Operator asked to skip. The final image has no fault seam in saveBondSnapshot (OpenPuck/bonds.cpp:26), and Chrome/Claude in Chrome tools were unavailable in this session."

### 5. Interrupted removal and same-board readback on hardware
expected: Exercise interruption before save, dropped acknowledgment after save while still connected, unreadable readback, foreign board with a free target index, and intended-board reattach with a changed descriptor. Check manual chooser when authorization is needed. A fresh intended-board read alone resolves occupied or free, and exactly one removal is sent.
result: pass
note: "Operator reported pass in chat (no per-case evidence recorded in this file)."

### 6. Legacy staged restore isolation across USB sessions
expected: With a pending removal, stage a RAM-only clear via 0x0D and cycle USB while retaining RAM. The old ticket is rejected and inventory is withheld before 0x0E. A failed save keeps the guard active. Reconcile read-only after checked commit and restart or actual discard.
result: pass
note: Operator reported pass on 2026-12-04. Earlier observations follow.
note: "Run 2026-12-03 with tools/phase6_stage_check.py (--slot 1 --used 0 --execute). Slot 1 was the only used slot (inventory first mask 0x02, live 0x02). 0x0D staged a RAM-only clear; 0x0E and 0x2F were not sent. After a software USB reset the inventory read (0x2E) timed out twice (withheld, consistent with g_importMask guard in webusb_config.cpp:967). Not verified: old-ticket rejection (no pending removal ticket was created) and failed-save guard. After a physical power cycle, inventory replied again with first mask 0x02 (slot 1 still used in flash) and live mask 0x00. Errno 16 (Resource busy) on earlier reads was Chromium holding the puck interface. The operator reports that the first failed reads were also caused by lizard mode. A second run in puck mode (inventory OK before staging) reproduced the post-reset timeout, so the mode alone does not explain it. Mode after the USB reset is not verified (the read-only inventory cannot show it)."

### 7. Final-image physical repower with Steam input, BLE and settings
expected: With the original puck unplugged, physically repower OpenPuck after removal. The selected index stays free, retained Steam controllers reconnect and send input at their original indices without re-pairing, the paired Xbox Series X|S 1914 reconnects via BLE, and a non-default saved setting persists.
result: pass
note: Operator reported pass. With the original puck unplugged, the selected slot stayed free after physical repower, Xbox BLE reconnected, and the saved non-default setting persisted. Retained Steam RF input was outside the fixture scope because it had only one Steam RF controller.

### 8. Physical refill by Backup & clone
expected: Prepare the selected vacancy as the first free index. Transfer from an original puck, then unplug it. OpenPuck fills the intended index, retains other indices and delivers host input from the transferred Steam Controller.
result: pass
note: Operator reported pass for official puck clone into the prepared vacancy and Steam Controller input through OpenPuck after unplugging the official puck. The fixture had no second Steam RF controller to check retained input.

### 9. Physical same-boot native pairing refill
expected: Pair into the prepared vacancy without rebooting. Verify selection of the intended index, retained indices, first new host input and no old input or disconnect reports after new input begins.
result: pass
note: Operator reported pass for native pairing into the prepared vacancy without rebooting, new host input, and no subsequent reports from the old connection. No separate trace was supplied.

## Summary

total: 9
passed: 9
issues: 0 (G-6-1 resolved by the physical retest below)
pending: 0
partial: 0
skipped: 0
blocked: 0

## Corrections

- 2026-12-03 (operator): the bench has never had two Steam RF controllers. Only one Steam RF bond is physically present; the other two bonds are Bluetooth. Records of slot 2 and slot 3 readings (test 1 and the Task 1 bench trace) were removed. The operator reports that the first firmware version copied bonds into a new slot instead of overwriting them; this is not yet verified in code.
- Test 2 scope narrowed to the single Steam RF bond; retained-input continuation is not testable on this fixture.

## Gaps

- gap_id: G-6-1
  truth: "After Keep pairing or Escape closes the Remove pairing dialog, focus returns to the same row's Remove pairing button (Test 1, checkpoints 8 and 9)."
  status: resolved
  resolution: "Plan 06-02 passed the physical Chromium retest. See the evidence below."
  reason: "Reproduced 2026-12-03 in Chrome (127.0.0.1:8766, Steam mode, slot 2 Paired · Offline). After Keep pairing (mouse) and after Escape (keyboard), document.activeElement was BODY, not the slot 2 Remove pairing button. No removal was sent (0x2F count 0)."
  severity: major
  test: 1
  artifacts:
    - docs/index.html:2296-2314 (steamRfConfirm opens the dialog and steamRfDismiss restores focus only if steamRfCurrent(confirmation.target) still holds)
    - docs/index.html:2106-2135 (steamRfRender creates the row buttons once and reuses them, so the stored button reference is not stale)
  missing:
    - Ruled out 2026-12-03 (Chrome probe): steamRfCurrent(target) returned true on every call, so the target guard is not the cause. Programmatic open and dismiss restores focus correctly, so dialog close does not steal it.
    - Real Keep click timeline (focus events, ms since probe start): 4247 dialog opened, focus on Keep; 9718 Keep clicked, focus restored to the slot 2 Remove pairing button; 9720 dialog closed; 10879 the button lost focus (focusout, no new target), about 1.2 s after close.
    - CONFIRMED 2026-12-03 with a MutationObserver on the button (attribute and focus events, not sampling). Earlier 20 ms sampling missed the window, so an earlier "refuted" conclusion was wrong. Timeline (ms since probe): 38058 Keep clicked, focus restored to the slot 2 Remove pairing button; 38894 the button's disabled attribute is set; 38895 focusout (no new target); 38896 disabled removed. The disabled window lasts about 2 ms and repeats about every 2.4 s, matching the Steam RF read cycle.
    - Mechanism: a steamRfRefresh read sets steamRfBusy, steamRfRender (docs/index.html:2143, button.disabled = steamRfBusy || pendingHere || !inv?.id) disables the focused button, and Chrome drops focus. The button is re-enabled but focus is not restored. The same happens on any focused row button while the card polls, so keyboard users lose focus about every 2.4 s, not only after Keep or Escape.
    - Fix direction: do not disable a row button that holds focus during background polls (or restore focus after render when it was the active element), and keep the disabled state only for a pending removal.

## G-6-1 Chromium retest with simulated inventory

- Chromium 158, Linux, localhost bench page serving the configurator from `ae57cb3`. The test used the production inventory request, reply parser, render and dialog handlers with a simulated USB receiver and one offline bond in slot 2.
- A mouse click on **Keep pairing**, native **Escape**, and native **Tab** each left focus on the same slot button through two successful inventory polls. Across all six polls, the button emitted no focus-loss event, inventory matched the baseline, and zero removal commands were attempted.
- The initial physical attempt was blocked. Chromium detected the authorized receiver but WebUSB `claimInterface` failed while other processes had the USB device open. The simulated result verifies browser focus behavior.

## G-6-1 physical Chromium retest

- Pass, 2026-12-03, Chromium 158.0.0.0 headless on Linux. The localhost page served the configurator from `ae57cb3` and connected to the authorized physical Steam-mode OpenPuck over WebUSB, status protocol 28.
- Slot 2 was paired and offline. After **Keep pairing**, native **Escape**, and native **Tab**, the same slot button held focus for two successful `0x2E` inventory exchanges per trial. Across all six polls, there were zero focus-loss events. The board matched and the occupied and live masks stayed at `0x02` and `0x00`.
- The WebUSB observer counted zero attempted `0x2F` transfers before forwarding. G-6-1 is resolved. Other UAT dispositions remain as recorded above.
