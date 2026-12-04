---
phase: 07-batch-remove-steam-rf-pairings-while-preserving-slot-assignm
verified: 2026-12-04T06:35:46Z
status: human_needed
score: 5/6 must-haves verified
covered_files:
  - .planning/phases/07-batch-remove-steam-rf-pairings-while-preserving-slot-assignm/07-01-PLAN.md
  - .planning/phases/07-batch-remove-steam-rf-pairings-while-preserving-slot-assignm/07-01-SUMMARY.md
  - OpenPuck/bonds.cpp
  - OpenPuck/puck_hid.cpp
  - OpenPuck/rf_link.cpp
  - OpenPuck/webusb_config.cpp
  - docs/index.html
  - tests/steam-rf-batch-firmware.test.cjs
  - tests/steam-rf-pairings.test.cjs
covered_digest: "v4:sha256:79b840239ff8935eeede62741c46e36e8b2c17533be8dbadd8de0698e828b010"
behavior_unverified: 1
overrides_applied: 0
gaps: []
human_verification:
  - test: "Compatibility"
    expected: "Check v27 where available, v28, v29, the prior panel against v29, and ReversePuck. Legacy controls and wire formats behave as before. Batch controls appear only for v29 OpenPuck in the new panel."
    why_human: Requires the physical receiver, controller fixtures, or a real browser session.
  - test: "Keyboard, cancel, and races"
    expected: "With sparse live and offline slots, select one or several with the keyboard. Cancel with the safe action and Escape. Check focus across polling, in-place live warnings, count grammar, and deselection of only replaced saved records. Cancellation sends zero removal commands."
    why_human: Requires the physical receiver, controller fixtures, or a real browser session.
  - test: "Pending state and live release"
    expected: "Remove nonadjacent live and offline targets and retain an active controller in Steam and WebUSB-enabled translated modes where supported. The pending controls lock, selected host input is neutralized, and retained input stays at its original mapping. The card reports the selected vacancies and count."
    why_human: Requires the physical receiver, controller fixtures, or a real browser session.
  - test: "Save faults and durability"
    expected: "Induce open, short write, sync, close, and rename faults where supported. Failed saves preserve all bonds and input, and fresh inventory permits new confirmation. On recoverable hardware, interrupt power around the save and verify that reboot shows all original records or all selected entries empty. Restore the final firmware and record unavailable fault stages as pending."
    why_human: Requires the physical receiver, controller fixtures, or a real browser session.
  - test: "Lost reply and identity"
    expected: "Unplug before save, lose the reply after save, and reattach with same and changed descriptors where possible. Check all-original, all-empty, divergent, failed-read retry, and foreign-board behavior. Capture one removal per explicit approval and zero during recovery."
    why_human: Requires the physical receiver, controller fixtures, or a real browser session.
  - test: "Staged import boundary"
    expected: "Stage a RAM-only legacy change during pending recovery and roll the USB session. Confirm that staged data cannot satisfy readback and that the old ticket cannot commit. Commit or discard staging safely, then verify read-only recovery against durable state."
    why_human: Requires the physical receiver, controller fixtures, or a real browser session.
  - test: "Physical persistence and refill"
    expected: "Repower without the original puck attached. Verify vacancy, retained Steam index and input, paired Xbox BLE reconnect, and a non-default setting. Refill the intended vacancy using native pairing or original-puck transfer as fixtures permit and verify new input without a stale disconnect."
    why_human: Requires the physical receiver, controller fixtures, or a real browser session.
behavior_unverified_items:
  - truth: "Unselected Steam RF positions, Xbox BLE pairings and receiver settings survive a physical reboot."
    test: "Repower final firmware with the original puck unplugged, check retained input and settings, then refill the vacancy."
    expected: "Only selected positions remain free after reboot. Retained Steam and Xbox BLE input and the saved setting survive. Refill uses the intended position."
    why_human: "The host harness stubs the storage, RF and HID devices and has no physical Xbox BLE reconnect or power-cycle observation."
---

# Phase 07: Batch-remove Steam RF pairings while preserving slot assignments

**Phase Goal:** Remove selected saved Steam RF pairings in a single transaction through the OpenPuck WebUSB configurator while preserving all other physical slot assignments, Xbox BLE pairings, and receiver settings.

**Verified:** 2026-12-04T06:35:46Z
**Status:** human_needed
**Re-verification:** Yes, both review findings fixed and retested
**Scope:** `bcecb6ce` to `328d198`

## Goal Achievement

### Observable Truths

| Must-have | Status | Evidence |
|---|---|---|
| D-01–D-04 — select occupied physical slots, accept one, retain selection on cancel | VERIFIED | [Stable rows and checkboxes](../../../docs/index.html#L2198), [dialog and cancel](../../../docs/index.html#L2525), browser tracer. |
| D-05–D-08 — current per-slot warnings, fingerprint invalidation and count | VERIFIED | [Inventory application](../../../docs/index.html#L2356) and [warning updates](../../../docs/index.html#L2551). Live consent and same-mask replacement tests pass. |
| D-09–D-12 — one checked save, retained pairings on failure, exact vacancies/count and locked pending UI | VERIFIED in the automated fixture | [Firmware commit](../../../OpenPuck/webusb_config.cpp#L953), [browser submission](../../../docs/index.html#L2560), fault harness and four-slot retry tests. Physical durability remains pending. |
| D-13–D-16 — restore originals, retry read-only, classify divergent results and support another receiver | VERIFIED | [Reconciliation](../../../docs/index.html#L2415) and the foreign-authorization chooser and stalled-status retry regressions pass. Both findings are closed in [07-REVIEW-DISPOSITION.md](07-REVIEW-DISPOSITION.md). |
| Reconnect clause — fresh read on authorized original receiver reattach, all-empty confirms count without replay | VERIFIED | [Connect event](../../../docs/index.html#L1460), [readback](../../../docs/index.html#L1299), tests for same-board outcomes, changed descriptor and disconnect before/after commit. |
| Preserve retained physical indices, Xbox BLE, settings and legacy single-slot behavior | PRESENT_BEHAVIOR_UNVERIFIED in part | The indexed snapshot leaves other entries in place. BLE and settings stores are outside its write path. Both legacy wire directions are exercised in doubles. Physical reboot, BLE reconnect, settings and refill are pending. |

### Required Artifacts and Key Links

| Artifact | Existence, substance, wiring |
|---|---|
| [Firmware](../../../OpenPuck/webusb_config.cpp#L1015) | Dispatches protocol 29 and legacy operations, builds the reply, and invokes the common validator and transaction. |
| [Configurator](../../../docs/index.html#L2261) | Binds UI actions to protocol 29 inventory and removal commands and parses their matching replies. |
| [Browser fixture](../../../tests/steam-rf-pairings.test.cjs#L446) | Evaluates production UI and recovery functions with DOM/WebUSB doubles. |
| [Firmware fixture](../../../tests/steam-rf-batch-firmware.test.cjs#L325) | Compiles production protocol/transaction sections with USB, storage and teardown doubles. |
| [Snapshot and release](../../../OpenPuck/webusb_config.cpp#L976) | One full indexed snapshot reaches `saveBondSnapshot` under the bond mutex. Successful commit precedes per-slot `rfClearSlot` and `puckSlotRemoved`. |

### Data-Flow Trace

Inventory request → locked indexed records and live mask → correlated tagged inventory → selected physical bits and displayed live consent → one ticketed mutation → checked snapshot save → selected input release and reply. On uncertainty, the in-page pending record retains the selected mask and fingerprints. A correlated fresh inventory with the original board identity classifies the attempt without replay. Foreign-board inventories leave that entry pending.

### Behavioral Spot-Checks

- Combined production-based browser and firmware suite passed all 43 tests, including chooser fallback with a foreign receiver active and read-only recovery after a stalled status poll.
- Clang-format 18.1.8 `make check`, explicit trailing-comment lint and integrated diff whitespace check passed.
- A clean sketch build in temporary directories passed at 329,628 bytes flash and 57,536 bytes RAM. The DFU archive passed `unzip -t`. The assembler warned about section attributes for `.data.opk_ramfunc`.

### Requirements Coverage

| Requirement | Status | Evidence or gap |
|---|---|---|
| PAIR-07 | Verified in fixtures | Sparse selection, cancel, current live warning and changed fingerprint coverage. Physical keyboard and race case pending. |
| PAIR-08 | Verified in fixtures, physical acceptance pending | One indexed commit and five injected save faults, exact selected vacancies, fresh confirmation on acknowledged failure. Physical persistence, retained Xbox BLE/settings and input release pending. |
| PAIR-09 | Verified in fixtures | Same-board attribution, read-only retry, the chooser fallback and stalled status retirement pass. Physical reconnect and identity evidence remain pending. |

Every assigned requirement maps to implementation and evidence. Physical acceptance remains pending for the seven cases below.

### Human Verification Required

| Bench case | Status | Expected evidence |
|---|---|---|
| Compatibility | Pending | v27 if available, v28, v29, old panel against v29 and ReversePuck; legacy framing and correct batch gating. |
| Keyboard, cancel and races | Pending | Focus across polling, safe cancel and Escape with zero mutations, current warnings and selective invalidation. |
| Pending state and live release | Pending | One batch command, locked selection, selected neutral/disconnect and retained input in Steam and WebUSB-enabled translated modes. |
| Save faults and durability | Pending | Five save seams where possible; original or fully cleared selected records after interruption; fresh review after failure. |
| Lost reply and identity | Pending | Original-only attribution across disconnect and descriptor changes, read-only retry, divergent outcomes and independent foreign receiver. |
| Staged import boundary | Pending | Staging and rollover cannot provide durable readback or authorize stale removal; fresh read after the guard clears. |
| Physical persistence and refill | Pending | Repower without original puck; retained indices, Steam input, Xbox BLE and non-default setting survive; intended vacancy accepts refill. |

Phase 06 remains operator-deferred with its existing evidence scope.

### Gaps Summary

Apply WR-01 and WR-02 in [07-REVIEW.md](07-REVIEW.md). Rerun the combined fixture suite with the two targeted recovery cases and repeat the Phase 07 defensive audit. Run the seven-case operator bench matrix after code gaps close.
