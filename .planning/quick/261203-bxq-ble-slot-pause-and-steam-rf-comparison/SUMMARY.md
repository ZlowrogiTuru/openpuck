---
status: complete
---
WebUSB opcode 0x2C pauses or resumes either BLE slot in RAM and preserves
## Initial session

the bond. The configuration panel shows each slot's pause state and the
shared scanner state. The Linux WebUSB guide describes the comparison.

Formatting with clang-format 18, trailing-comment lint, panel syntax,
and host fixtures for slot transitions and panel controls passed.
The firmware build requires arduino-cli, which is absent from the session.
The attached OpenPuck is visible in sysfs. The bench script fails with
libusb error -99 because the session lacks /dev/bus/usb. No RF samples
were collected. The Git index is read-only and the changes are uncommitted.

## Hardware bench preflight (2026-12-03)

OpenPuck BLE Gamepad (`1209:4f51`) appears in sysfs at bus 005,
device 016. This session has no `/dev/bus/usb`, and `lsusb` exits with
libusb error `-99`. USB enumeration in sysfs does not establish a WebUSB
connection or confirm controller state.

`make uf2` stopped at `arduino-cli: command not found`. The Adafruit nRF52
core was not found in the default Arduino data directory. The Arduino
download host could not be resolved from this session. No firmware was
flashed, and no WebUSB commands were sent. Saved pairings were left intact.

The trailing-comment checker and `git diff --check` passed. The previous
session's host fixtures for slot transitions and panel controls also passed
when rerun. `make check` fell back to clang-format 23.1.3 and reported
differences in `mode_switch_pro.cpp` and `rf_link.cpp`. The pinned
clang-format 18 is unavailable, so its result was not reverified here.
Git could not create `.git/index.lock` on the read-only filesystem.

Raw preflight output is in [bench-preflight.txt](bench-preflight.txt).
There are no raw `A5` or `AF` frames from this session.

| 30-second trial | Status before sample | Polls sent | Missed replies (count and %) | Maximum poll gap |
| --- | --- | ---: | ---: | ---: |
| 1. Scanner on | Not read | — | — | — |
| 2. Slot 1 paused (`2C 01 01`) | Not read | — | — | — |
| 3. Slot 1 resumed (`2C 01 00`) | Not read | — | — | — |

At this preflight stage, all three trials and the final Xbox BLE 2 reconnect check were pending.
Steam RF and Xbox BLE 1 connectivity and the Xbox BLE 2 saved-slot state
could not be confirmed through WebUSB.

## Firmware update and host-side collection

The user built the UF2 and confirmed a successful flash through the WebUSB
Firmware update tab. The current session still lacks `/dev/bus/usb`.
[run-bench.js](run-bench.js) runs from the connected configuration page's
browser console and downloads `openpuck-rf-bench.json`. It validates each
trial's starting and ending state, keeps the raw WebUSB frames, and waits
for Xbox BLE 2 to reconnect after the third trial. The script passed a
mock WebUSB sequence for all three trials and the reconnect check.
Hardware results are recorded below.

## Hardware results (2026-12-03)

Raw commands, `A5` status frames and `AF` counter replies are in
[openpuck-rf-bench.json.txt](openpuck-rf-bench.json.txt). The three samples ran
in order from 08:35:33 to 08:37:03 UTC, with a host wait of 30.0001 s each.

WebUSB status v26 confirmed BLE mode, Steam RF connected on zero-based slot 1,
Xbox BLE 1 connected and both Xbox slots saved before and after each sample.
Xbox BLE 2 reported reconnecting, paused, then reconnecting. The scanner
reported on, off, then on. The log shows `2C 01 01` and `2C 01 00` at the
transitions. For each trial, `29 81` reset the Steam RF trace and `29 01`
read the counters after the interval.

| 30-second trial | Polls sent | Missed replies | Missed % | Max poll gap (µs) |
| --- | ---: | ---: | ---: | ---: |
| 1. Scanner on | 4,504 | 1,083 | 24.05 | 31,341 |
| 2. Xbox BLE 2 paused | 5,871 | 1,313 | 22.36 | 16,508 |
| 3. Xbox BLE 2 resumed | 4,468 | 1,102 | 24.66 | 31,401 |

Compared with trial 1, pausing the slot increased sent polls by 30.4%,
reduced the missed share by 1.68 percentage points and shortened the maximum
poll gap by 47.3%. The absolute number of misses increased as more polls
were sent. After resuming, the maximum gap returned to about 31 ms.

After the final trial, Xbox BLE 2 reached Connected at 08:37:11.875 UTC
without re-pairing. The saved mask stayed at `0x03`, Xbox BLE 1 and Steam
RF remained connected at that read, and the scanner was off.

Git write access was restored after the hardware log was imported.
