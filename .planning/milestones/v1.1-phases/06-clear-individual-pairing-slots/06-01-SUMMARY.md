---
phase: 06-clear-individual-pairing-slots
plan: "01"
subsystem: [webusb, steam-rf, hid]
status: complete
requirements-addressed: [PAIR-03, PAIR-04, PAIR-05, PAIR-06]
requirements-completed: [PAIR-03, PAIR-05, PAIR-06]
---

# Phase 6 plan 06-01 summary

The Controller tab can remove one saved Steam RF bond by physical slot. An
uncertain result is reconciled from a fresh inventory on the same board. Live
removal requires the disconnect warning and a checked save before slot teardown.

## Tasks and commits

| Task | Result | Commit |
|---|---|---|
| 1. Offline inventory and removal | Browser fixture and physical smoke passed. The real browser received result 0. An operator repower preserved the vacancy and retained indices. Chromium also passed Keep, Escape, focus and 320 CSS px checks. | `af279b5` code, `5961dba` repower evidence, `257ff1a` browser UI evidence |
| 2. Intended-board recovery | Browser tests passed. Pending state is keyed by both board ID words. Recovery uses a new inventory ticket and probes authorized devices even if a foreign device is open. Recovery sends no second removal. The isolated legacy staged-RAM test remains onsite. | `edbaf47` |
| 3. Connected removal and slot reuse | Browser tests, firmware compilation and HID queue checks passed. Live host neutral/disconnect and same-boot refill remain onsite. | `2efb30e` |

## Implementation details

- Firmware rejects an offline confirmation if the slot became live. A stale
  ticket or changed link forces a fresh inventory before another confirmation.
  Checked-save failure returns before teardown.
- Removal clears the selected slot's RF freshness, input, pending queries and
  relay queue. Translated push modes reuse the neutral-report path with the
  previous mapping. Steam HID releases input on the old slot interface and
  queues bounded disconnect notifications while that physical slot is free.
  Desktop input is recomputed from the remaining controllers.
- Native HID writes stage per slot and install under the bond mutex in the main
  loop with the RF address derived before publication. The existing clone merge
  still selects the first vacancy and derives its address before marking it used.
- The HID queue now discards unsent reports in `0x42–0x7F` for the selected
  interface at removal and refill. This includes queued neutral reports,
  status and disconnect edges from the previous pairing. The shared slot-zero
  mouse, keyboard and consumer reports stay in order. A transfer already armed
  on the USB endpoint completes before the same endpoint accepts a new report.

## Automated validation

| Check | Result |
|---|---|
| `node --test tests/steam-rf-pairings.test.cjs` | Pass |
| `node --test --test-isolation=none tests/steam-rf-pairings.test.cjs` | 19 passed. Includes fresh-ID readback, foreign-board and descriptor-change recovery, connected warning, confirmed-live byte, and stale-ticket refresh. |
| `make check CLANG_FORMAT=/tmp/openpuck-clang-format-18/clang_format/data/bin/clang-format` | Pass with clang-format 18.1.8 |
| `python3 tools/check-trailing-comments.py`, full inline JavaScript syntax check, and `git diff --check` | Pass |
| Host-side queue check against the production enqueue, discard and drain functions | Pass. Covered wrapped queue compaction, removal neutral IDs `0x42`, `0x45`, `0x47`, status and edge IDs, retained-interface traffic and slot-zero shared reports. |
| `PATH="$PWD/.venv-openpuck/bin:$PATH" make build BUILD_PATH=build/cache/06-01-task-3 OUTPUT_DIR=build/06-01-task-3` | Pass for `adafruit:nrf52:feather52840`. Built 326,508 bytes of flash and 57,312 bytes of RAM. The assembler emitted the existing `.data.opk_ramfunc` section-attribute warning. |

Local Task 3 build artifacts are in `build/06-01-task-3`. The build reports
`06-01-task3`, WebUSB protocol 28 and source base `257ff1a` with working-tree
changes. Its HEX SHA-256 is
`ca2b6a8c0cf95eb643ef000feeaef55759dc8147ab6ff2c4ad2c183d13bb5eac`.
The derived `OpenPuck.ino.uf2` SHA-256 is
`fedb4144c7db984a557a2e40daa7a0c36a2d5b38b621b2cc83c8d27f00a3ea15`.

## Security and onsite status

The management route still validates session, frame, slot and ticket, checks the
record under the bond mutex and leaves runtime state intact on save failure.
The browser validates correlated replies before publishing results or
reconciling across receivers. Review found no new trust boundary. Final hardware
evidence for the staged-RAM guard and selected-host release remains open.

The [bench checklist](06-01-BENCH-CHECKLIST.md) distinguishes Task 1 observations
from pending final-build checks. This executor used no physical USB hardware.
Phase verification and requirement closure belong to the orchestrator.

## Self-check

Verified the Task 1 and Task 2 commits and their bench evidence commits are
ancestors of HEAD. Confirmed both handoff documents exist and the Task 3 patch
matches the verified source changes. The orchestrator committed the reviewed Task 3 source as `2efb30e`.

Run `$gsd-verify-work 6` with the designated fixtures after the phase verifier prepares UAT.

## Review fixes and final bench image

`3a2ce66` fixes stuck inventory reads and the attach-during-probe race. The browser now labels legacy backup restoration unverified until the operator checks it on the receiver. The final browser fixture reports 21 passing tests. The corrected page also read four physical slots on the same Task 1 receiver in Chromium without changing any pairing.

`e514fac` makes native HID writes durable before publication and waits for old input and disconnect reports to drain before publishing a replacement, with a 100 ms bound. Failed saves preserve the previous bond and live state. The temporary host regression covered save failure, the inventory and backup export behavior, release order, timeout and refill. clang-format 18, comment lint and the clean Feather nRF52840 build passed.

Use `build/06-01-final/OpenPuck.ino.uf2` for the pending release-build bench checks. Its SHA-256 is `55a3031842340234c017f981eeb20aee698cbed633c6d2e85e6d4e887d7273b7`. The final image has yet to be flashed. See the [review disposition](06-REVIEW-DISPOSITION.md).

## Closeout acceptance

[06-UAT.md](06-UAT.md) records all nine cases passed by the operator in
`9ffc3e2`. Earlier bench observations above retain their original scope.
