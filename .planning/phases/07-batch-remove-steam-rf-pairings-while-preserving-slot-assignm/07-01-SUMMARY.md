---
phase: 07-batch-remove-steam-rf-pairings-while-preserving-slot-assignm
plan: "01"
subsystem: WebUSB and Steam RF pairings
tags: [webusb, firmware, littlefs, steam-rf, protocol-29]
requires:
  - phase: 06-clear-individual-pairing-slots
    provides: Indexed bond snapshots and single-slot removal
provides:
  - Protocol 29 batch inventory and atomic indexed removal
  - Configurator selection, live confirmation, and same-board readback
  - Browser and host firmware regression coverage
affects: [configurator, firmware, bench-verification]
tech-stack:
  added: []
  patterns:
    - Session-bound batch tickets and full-record checks under the bond mutex
    - Read-only reconciliation keyed by both board identity words
key-files:
  created: [tests/steam-rf-batch-firmware.test.cjs]
  modified: [OpenPuck/webusb_config.cpp, docs/index.html, tests/steam-rf-pairings.test.cjs]
key-decisions:
  - Use the protocol 29 batch ticket for both removal paths on protocol 29 firmware.
  - Keep pending attempts and equality fingerprints in page memory.
requirements-completed: [PAIR-07, PAIR-08, PAIR-09]
commits: [733da94, 328d198]
completed: 2026-12-04
status: complete
---

# Phase 07 Plan 01 Summary

The configurator removes explicitly selected Steam RF pairings in one indexed snapshot save. The receiver releases only the selected inputs after the save. After an interrupted reply, fresh inventory from the same receiver establishes the outcome without repeating the deletion.

## Automated evidence

| Check | Result |
|---|---|
| Task 1 browser and firmware tracer | 23 tests passed. Both tracers started at occupied mask `0x0A`, removed `0x02`, and retained `0x08`. The host tracer checked the 80-byte inventory frame, 16-byte removal reply, SHA-derived tags, one complete snapshot write and rename, and slot 2 teardown. |
| Task 1 sketch build | Compile and link passed with a sketch size report. The initial local environment lacked `adafruit-nrfutil`, so this checkpoint used a temporary Arduino CLI wrapper that skipped the DFU packaging recipe. |
| Task 2 multi-slot and atomic save checks | 31 tests passed, including `PH07 staged import guard`, `PH07 atomic save faults`, and `PH07 live consent`. Host tests exercised five LittleFS failures, stale and wrong-kind tickets, full-record mismatch, session rollover, replay, incomplete command quarantine, sparse retained indices, and all-four removal. Browser tests exercised live warning updates, same-mask replacement, pending control lock, and retained selection after result 2. |
| Task 3 combined regression suite | 41 tests passed. All eight required named tracer and regression checks were present. The suite exercised uncertain and fragmented replies, readback after disconnect, changed descriptors, retry after read failure, foreign receiver restoration, two pending boards, the manual chooser, and a same-board protocol downgrade. Stability-test coverage checked that recovery sent only status and inventory bulk requests. |
| Compatibility | The browser fixture covered protocol 27 update gating, protocol 28 single-slot controls, protocol 29 batch controls, and ReversePuck exclusion. The production firmware host harness exercised legacy `0x2E/0x2F` requests and `0xB0/0xB1` replies. The indexed bond file retains four 25-byte entries. |
| Final format and source checks | Clang-format 18.1.8 `make check`, explicit trailing-comment lint on `OpenPuck/webusb_config.cpp`, the plan's path-scoped diff check, full tracked diff whitespace check, and `node --check` on the extracted panel script passed. |
| Final sketch build and DFU package | `PATH=/tmp/openpuck-phase07-dfu/bin:$PATH XDG_CACHE_HOME=/tmp/op-cache make build BUILD_PATH=/tmp/op-final-build OUTPUT_DIR=/tmp/op-final-output` passed. The Adafruit Feather nRF52840 build used 329,628 of 815,104 bytes of flash and 57,536 of 237,568 bytes of RAM. The build emitted a non-fatal assembler warning about the section attributes for `.data.opk_ramfunc`. `unzip -t` passed for the generated DFU archive. |

The final test command was `node --test --test-isolation=none --test-reporter=spec tests/steam-rf-pairings.test.cjs tests/steam-rf-batch-firmware.test.cjs`. Builds and test artifacts were placed under `/tmp`. The final DFU archive is `/tmp/op-final-output/OpenPuck.ino.zip` with SHA-256 `dde6cf547cfecb3ce0604809713db1ead4441173cc0905ca91cf08855f538536`.

The firmware harness compiles extracted production framing, dispatch, transaction, and snapshot-save code and links the production hash. It substitutes USB, clock, LittleFS, and RF/HID dependencies. The browser fixture evaluates production panel code against DOM and WebUSB doubles. The explicit comment lint required moving or shortening five existing trailing comments in the plan-owned firmware file.

The integrated review found two retry issues (WR-01 and WR-02). Commit `328d198` makes the chooser reachable with an authorized foreign receiver and bounds status exchanges while batch recovery is pending. The final regression suite passed all 43 tests.

The final bench DFU archive was rebuilt with embedded source revision `328d1981`. Build and `unzip -t` passed at 329,628 bytes of flash and 57,536 bytes of RAM. The package is `/tmp/openpuck-phase07-final-aKlEmf/output/OpenPuck.ino.zip`, SHA-256 `c36e7f2e51877a798c42ce9c874866d30db45841b506dc06122c1a2b939ac476`.

## Pending operator bench matrix

Use disposable or recoverable pairings. Record firmware revision and artifact hash, board model, mode, browser, OS, origin, physical indices, masks, request IDs, board identity equality, and pass, fail, or pending per row. Exclude raw board identities, pairing fingerprints, and raw bond records from captures.

| Case | Expected observation | Status |
|---|---|---|
| Compatibility | Check v27 where available, v28, v29, the prior panel against v29, and ReversePuck. Legacy controls and wire formats behave as before. Batch controls appear only for v29 OpenPuck in the new panel. | Pending |
| Keyboard, cancel, and races | With sparse live and offline slots, select one or several with the keyboard. Cancel with the safe action and Escape. Check focus across polling, in-place live warnings, count grammar, and deselection of only replaced saved records. Cancellation sends zero removal commands. | Pending |
| Pending state and live release | Remove nonadjacent live and offline targets and retain an active controller in Steam and WebUSB-enabled translated modes where supported. The pending controls lock, selected host input is neutralized, and retained input stays at its original mapping. The card reports the selected vacancies and count. | Pending |
| Save faults and durability | Induce open, short write, sync, close, and rename faults where supported. Failed saves preserve all bonds and input, and fresh inventory permits new confirmation. On recoverable hardware, interrupt power around the save and verify that reboot shows all original records or all selected entries empty. Restore the final firmware and record unavailable fault stages as pending. | Pending |
| Lost reply and identity | Unplug before save, lose the reply after save, and reattach with same and changed descriptors where possible. Check all-original, all-empty, divergent, failed-read retry, and foreign-board behavior. Capture one removal per explicit approval and zero during recovery. | Pending |
| Staged import boundary | Stage a RAM-only legacy change during pending recovery and roll the USB session. Confirm that staged data cannot satisfy readback and that the old ticket cannot commit. Commit or discard staging safely, then verify read-only recovery against durable state. | Pending |
| Physical persistence and refill | Repower without the original puck attached. Verify vacancy, retained Steam index and input, paired Xbox BLE reconnect, and a non-default setting. Refill the intended vacancy using native pairing or original-puck transfer as fixtures permit and verify new input without a stale disconnect. | Pending |

Phase 06 remains operator-deferred under `06-VERIFICATION.md` (`human_needed`, 6 of 11 must-haves verified). Its physical evidence covers scoped inventory, cancellation and focus, single removal, and an initial repower check of vacancy and retained indices. Final-image host release, per-stage LittleFS faults, physical interruption and staging, final-image repower with live input/BLE/settings, and refill still need operator evidence.

## Handoff

Implementation and review fixes are integrated. Run `$gsd-verify-work 07` with the operator and use the pending bench matrix above. Hardware acceptance remains pending.
