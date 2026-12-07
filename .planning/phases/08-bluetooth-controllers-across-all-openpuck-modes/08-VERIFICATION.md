---
phase: 08-bluetooth-controllers-across-all-openpuck-modes
verified: 2026-12-07T12:13:59Z
status: gaps_found
score: 2/6 must-haves verified
covered_files: [".planning/phases/08-bluetooth-controllers-across-all-openpuck-modes/08-01-PLAN.md",".planning/phases/08-bluetooth-controllers-across-all-openpuck-modes/08-01-SUMMARY.md",".planning/phases/08-bluetooth-controllers-across-all-openpuck-modes/08-02-PLAN.md",".planning/phases/08-bluetooth-controllers-across-all-openpuck-modes/08-02-SUMMARY.md",".planning/phases/08-bluetooth-controllers-across-all-openpuck-modes/08-BENCH.md","OpenPuck/OpenPuck.ino","OpenPuck/ble_hogp.cpp","OpenPuck/ble_hogp.h","OpenPuck/config.h","OpenPuck/controllers.h","OpenPuck/mode_ble.cpp","OpenPuck/mode_ble.h","OpenPuck/mode_lizard.cpp","OpenPuck/mode_ps3.cpp","OpenPuck/mode_ps5_auth.cpp","OpenPuck/mode_sinput.cpp","OpenPuck/mode_xbox_og.cpp","OpenPuck/mode_xinput.cpp","OpenPuck/mode_xinput.h","OpenPuck/puck_hid.cpp","OpenPuck/rf_link.cpp","OpenPuck/triton.cpp","OpenPuck/triton.h","OpenPuck/usb_mount.cpp","OpenPuck/usb_mount.h","OpenPuck/webusb_config.cpp","docs/index.html","tests/ble-usb-mount.test.cjs","tests/steam-ble-hogp.test.cjs","tests/steam-rf-pairings.test.cjs","tests/xinput/mode_test.cpp"]
covered_digest: "v4:sha256:54daf08fcc0b8c37c88108ac7834c70a0c7dd55230266cd26497f7ac9957afa2"
behavior_unverified: 2
overrides_applied: 0
gaps:
  - truth: "Every shipped receiver mode can pair and reconnect supported BLE controllers while Steam RF continues to work concurrently."
    status: failed
    reason: "Four clean PlayStation presentations omit the configurator transport. Original Xbox, PS3 and PS5 console authentication select RF first and use BLE solely as fallback."
    artifacts:
      - path: OpenPuck/OpenPuck.ino
        issue: "No in-mode WebUSB pairing interface in clean modes."
      - path: OpenPuck/mode_xbox_og.cpp
        issue: "The active RF slot suppresses BLE reports."
      - path: OpenPuck/mode_ps3.cpp
        issue: "The active input selector returns an RF source before considering BLE."
      - path: OpenPuck/mode_ps5_auth.cpp
        issue: "The authenticated input selector returns an RF source before considering BLE."
    missing:
      - "Resolve the all-mode pairing and concurrent-input requirement against clean USB descriptors and single-controller presentations."
      - "Verify each accepted route through the physical mode matrix."
  - truth: "The configurator labels each connected Steam Controller by its active transport and exposes available BLE pairing controls regardless of the selected mode."
    status: partial
    reason: "The wire format and rendering work when WebUSB is present. Clean modes have no live configurator connection, and live mixed Steam labels have not been verified on hardware."
    artifacts:
      - path: OpenPuck/OpenPuck.ino
        issue: "Clean USB presentations omit the configurator interface."
    missing:
      - "Resolve configurator availability in clean modes and confirm both exact labels on a live mixed receiver."
behavior_unverified_items:
  - truth: "Steam Controllers retain native identity in Steam mode and supported controllers follow the selected USB presentation in all other modes."
    test: "Complete the open controller and receiver combinations in 08-BENCH.md, including the Steam BLE retry in HORIPAD."
    expected: "Each controller stays connected and drives the selected USB presentation, then releases controls on disconnect."
    why_human: "Console enumeration, BLE stability and host input need physical devices."
  - truth: "Generic BLE pads reconnect after mode changes and use the selected output mapping across the matrix."
    test: "Switch between the remaining mode IDs with existing BLE and RF pairings and exercise each connected pad."
    expected: "Supported controllers reconnect without replacing saved pairings, then report usable input."
    why_human: "Automated mapping checks cannot exercise physical reconnection and console enumeration."
---

# Phase 08 Verification

**Goal:** Pair, reconnect and use supported Bluetooth controllers across all OpenPuck modes, alongside Steam RF, with accurate transport labels and persistent bonds.

## Observable truths

| Truth | Result | Evidence |
| --- | --- | --- |
| Every shipped mode supports BLE pairing and reconnection alongside concurrent Steam RF input | Failed | The clean PlayStation modes disable WebUSB in `OpenPuck.ino:189–208,262` and use saved pairings made elsewhere. The static Original Xbox, PS3 and PS5 authentication paths select BLE only when RF is idle. |
| Steam BLE has native identity in Steam mode and uses the selected USB presentation in other modes | Present, behavior unverified across all modes | Steam recognized product 1303 and the operator confirmed Steam input. Xbox 360 XInput and revised Lizard output were observed. HORIPAD repeatedly lost Steam BLE before input capture, with Xbox BLE mapping observed. Modes 4–14 remain open. |
| The configurator displays active transport and available pairing controls | Partial | Protocol 32 and the configurator fixture exercise mixed status, legacy and malformed frames. Clean USB presentations provide no configurator transport. The live mixed labels remain open. |
| BLE and RF saved pairings survive mode switches and physical power cycles | Verified for the observed transition and power cycle | The bench records the same BLE mask 0x3 and RF mask 0x6 after the Steam to Xbox transition and return via physical replug. BLE slot 2 connected without pairing. |
| Xbox BLE and Steam RF deliver independent live input in Xbox mode | Verified | The protocol-30 bench capture observed deliberate input after each transport separately neutralized. The native XInput suite exercises independent routes and neutral reports. |
| Generic BLE uses the selected mapping and reconnects after mode changes across modes | Present, behavior unverified across all modes | The shared input loop, dynamic mount mapping and static mode readers consume BLE input. The outstanding physical mode rows remain in 08-BENCH.md. |

## Artifacts and wiring

- Both plan artifact queries passed. `mode_ble.cpp` handles GATT notifications and forwards decoded inputs to `g_in`, the Xbox endpoint, or mode-14 USB drains. `puck_hid.cpp` takes the native BLE report from the same input slot, announces the assigned HID interface and returns the Steam product attributes.
- Both browser-to-firmware key links were verified manually. The GSD path-reference checker cannot follow a USB wire format. Firmware writes full-frame bytes 248–249 for BLE status and byte 255 for capabilities and live Steam BLE flags. The browser strips the two-byte frame header and reads payload bytes 246–247 and 253 in `blePairingCapable` and `liveSteamTransport`. RF labels use the live RF record from that same frame. The rendered values originate in live status, not fixture constants.
- The Phase 08 change adds the Steam BLE mapping without changing RF bond indices. USB mounting uses the separate BLE input index range, and the Steam puck uses only HID positions with no saved RF bond. Four saved RF bonds can therefore leave connected BLE without a Steam HID route.

## Requirements

| Requirement | Plans | Result |
| --- | --- | --- |
| BLE-01 | 08-01, 08-02 | Blocked by in-mode pairing and concurrent input gaps. |
| BLE-02 | 08-02 | Native Steam identity observed in mode 0. Alternate-mode acceptance remains open. |
| BLE-03 | 08-02 | Wire and fixture coverage pass. Clean-mode availability and physical mixed transport labels remain open. |
| BLE-04 | 08-01, 08-02 | Observed Steam/Xbox transition and power cycle retain both bond inventories. Full reconnect matrix remains open. |

## Checks and bench continuation

The Feather nRF52840 build and `make check` with clang-format 18.1.8 passed on the current checkout. All five Node suites and the native XInput suite passed. These checks include pre-existing local firmware changes.

The Steam BLE report and dynamic USB mount fixtures passed. The configurator status fixture and native XInput regressions passed in this run. No unresolved debt-marker comments were found in the phase-changed source files. USB hardware is unavailable in this session. The last HORIPAD result demonstrates repeated Steam BLE disconnects, with the cause still undetermined.

The remaining bench acceptance includes Steam RF and Steam BLE at the same time, both exact labels on live devices, each neutral-on-disconnect result, both saved BLE devices across mode transitions, and enumeration and input for modes 4–14. See [08-BENCH.md](08-BENCH.md).
