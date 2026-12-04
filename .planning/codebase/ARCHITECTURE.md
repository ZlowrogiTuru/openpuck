---
last_mapped_commit: 512a406e4749ee31b8887f57ad2f9160d89e9e80
last_mapped_at: 2026-12-01
---
<!-- refreshed: 2026-12-01 -->
# Architecture

**Analysis Date:** 2026-12-01

## System Overview

```text
Steam Controller
    ↕ RF
OpenPuck/radio.cpp → OpenPuck/rf_link.cpp → OpenPuck/triton.h (per-slot input)
                         ↕                         ↓
                  OpenPuck/haptics.cpp     OpenPuck/controllers.h (dispatch)
                                                   ↓
                                      OpenPuck/usb_tx.cpp → USB host

Linux input → ReversePuck/openctrl.py → CDC → ReversePuckFirmware/deck_input.cpp
                                                    ↓
                                           ReversePuckFirmware/ctrl_link.cpp ↔ puck

RF capture → puck_sniffer/puck_sniffer.ino → WebUSB → docs/sniffer.html
```

## Component Responsibilities

| Component | Responsibility | File |
|---|---|---|
| Receiver lifecycle | Initialize persistence and identity, select a personality, configure USB, service subsystem tasks and the watchdog | `OpenPuck/OpenPuck.ino` |
| RF hardware | Drive the nRF RADIO peripheral for TX and RX | `OpenPuck/radio.cpp` |
| Receiver protocol | Pair and maintain links, schedule polls, decode RF replies, dispatch controller input and manage link loss | `OpenPuck/rf_link.cpp` |
| USB personality registry | Resolve a persisted mode to an `IController` singleton | `OpenPuck/controllers.cpp`, `OpenPuck/controllers.h` |
| Steam puck personality | Implement the Valve HID-facing interface and relay input and auxiliary reports | `OpenPuck/puck_hid.cpp` |
| USB transport | Pump queued device-to-host reports and mode-specific drains in loop context | `OpenPuck/usb_tx.cpp`, `OpenPuck/xinput_usb.cpp` |
| Controller emulator | Ingest Deck input and answer puck RF polls with synthesized controller reports | `ReversePuckFirmware/deck_input.cpp`, `ReversePuckFirmware/ctrl_link.cpp`, `ReversePuckFirmware/report45.cpp` |
| Host management | Browse bonds and diagnostics, set configuration, and stage firmware updates over USB | `docs/index.html`, `OpenPuck/webusb_config.cpp`, `ReversePuckFirmware/webusb_ctrl.cpp` |

## Pattern Overview

- The Arduino sketch is the composition root. Keep board setup, descriptor lifecycle, and subsystem scheduling in `OpenPuck/OpenPuck.ino`.
- Use `IController` to adapt protocol input to host-specific descriptors and reports. The sketch and RF link dispatch through the selected singleton exposed by `OpenPuck/controllers.h`.
- Build personality-independent decoding and per-slot state in the RF layer, then encode host-specific reports in each mode. See `OpenPuck/rf_link.cpp`, `OpenPuck/triton.h`, and `OpenPuck/mode_sinput.cpp`.
- Treat receiver, controller-emulator, and sniffer as independent Arduino sketches. Each has a local radio implementation and setup/loop entry point in `OpenPuck/`, `ReversePuckFirmware/`, or `puck_sniffer/`.

## Layers

- **Hardware and platform.** `OpenPuck/board_config.h` owns board choices and `OpenPuck/radio.cpp` drives RF hardware. `OpenPuck/identity.cpp` derives device identity.
- **Protocol and state.** `OpenPuck/rf_link.cpp` orchestrates discovery, steady-state traffic, and reconnects. `OpenPuck/bonds.cpp` persists slot records, and `OpenPuck/triton.cpp` provides shared input decoding helpers.
- **Host presentation.** `OpenPuck/puck_hid.cpp` presents Valve's interface. Files such as `OpenPuck/mode_switch_pro.cpp` and `OpenPuck/mode_xinput.cpp` supply other report layouts and host command handlers. Shared report helpers live in `OpenPuck/gamepad_util.cpp`.
- **Administration.** `OpenPuck/webusb_config.cpp` polls browser commands, `OpenPuck/serial_console.cpp` handles CDC commands, and `OpenPuck/fw_update.cpp` supports staged updates and boot-time application.

## Data Flow

### Controller input to USB

1. The sketch services `rfLinkTask()` on each pass through `loop()` (`OpenPuck/OpenPuck.ino:343`, `OpenPuck/rf_link.cpp:4163`).
2. The link polls on the selected slot and decodes the controller's RF reply. Controller input updates that slot's `g_in` before dispatch to `g_active->onReport45()` (`OpenPuck/rf_link.cpp:3322`, `OpenPuck/rf_link.cpp:3763`, `OpenPuck/triton.h:93`).
3. Push personalities construct reports on receipt. Stream personalities read `g_in` on their own cadence through `IController::task()`. The loop pumps pending USB output through `usbTxPump()` (`OpenPuck/controllers.h`, `OpenPuck/usb_tx.cpp`).
4. On link loss, RF processing clears stale input and sends a neutral transition to push personalities (`OpenPuck/rf_link.cpp:4208`).

### Host output and haptics

1. USB personality handlers decode host reports and resolve the target bond slot using the active USB mapping where applicable (`OpenPuck/mode_xinput.cpp`, `OpenPuck/puck_hid.cpp`, `OpenPuck/usb_mount.cpp`).
2. Haptic and relay work crosses through the queue interfaces in `OpenPuck/haptics.h`. RF transmission runs in loop context through `OpenPuck/rf_link.cpp` and `OpenPuck/haptics.cpp`.

### ReversePuck input and feedback

1. The Python bridge reads Linux input and writes CDC frames using `ReversePuck/openctrl.py`, `ReversePuck/input_source.py`, and `ReversePuck/frame.py`.
2. `deckInputPoll()` updates emulator input, then `ctrlLinkTask()` services the RF link. The sketch returns link status and haptics to the host on CDC (`ReversePuckFirmware/ReversePuckFirmware.ino:84`, `ReversePuckFirmware/deck_input.cpp`).

### State Management

- Keep live controller state indexed by bond slot through `OpenPuck/bonds.h` and `OpenPuck/triton.h`. Dynamic USB presentation translates between dense USB slots and those bond slots with `g_usbToBond` and `g_bondToUsb` in `OpenPuck/usb_mount.cpp`.
- Persist receiver settings and bonds through InternalFS in `OpenPuck/config.cpp` and `OpenPuck/bonds.cpp`. The receiver loop flushes dirty bond records in `OpenPuck/OpenPuck.ino`. The emulator owns a separate bond store in `ReversePuckFirmware/ctrl_bonds.cpp`.

## Key Abstractions

- **`IController`** owns mode-specific USB initialization, incoming RF report handling, and periodic work. A dynamic personality also supplies identity and mounting hooks for the interface pool (`OpenPuck/controllers.h`, `OpenPuck/mode_switch_pro.cpp`).
- **`PuckInput` and `Slot`** represent decoded input and bonded peer state respectively. Keep wire bytes, decoded input, and USB report encodings at their existing boundaries (`OpenPuck/triton.h`, `OpenPuck/bonds.h`, `OpenPuck/rf_link.cpp`).
- **USB mount watcher** debounces connectivity transitions and builds a dense slot map before invoking the sketch's descriptor rebuild (`OpenPuck/usb_mount.cpp`, `OpenPuck/OpenPuck.ino:80`).

## Entry Points

- `OpenPuck/OpenPuck.ino:124` boots the receiver. Its `loop()` at line 343 services USB, RF, housekeeping, and diagnostics.
- `ReversePuckFirmware/ReversePuckFirmware.ino:38` boots the controller emulator with CDC, control HID, and WebUSB. `ReversePuck/openctrl.py` is the Linux bridge entry point.
- `puck_sniffer/puck_sniffer.ino:570` boots the capture sketch. Its companion viewer is `docs/sniffer.html`.
- `docs/index.html` serves the browser firmware and management interface. `pairtui/pairtui.py` serves the terminal pairing workflow.

## Architectural Constraints

- **Threading.** The Arduino loop handles synchronous RF and application tasks. TinyUSB's higher-priority task runs HID callbacks and class-driver transfers with a small stack. Keep callbacks bounded and use the queue handoffs in `OpenPuck/haptics.cpp` and `OpenPuck/usb_tx.cpp`. Execution contexts are indexed in `CODE_MAP.md`.
- **Global state.** `g_active` selects one personality per boot. Bond slots and input state are shared through module interfaces in `OpenPuck/controllers.h`, `OpenPuck/bonds.h`, and `OpenPuck/triton.h`.
- **Dependency shape.** Modules exchange state through headers, and setup/loop calls into peers. For example, `OpenPuck/usb_mount.cpp` calls the lifecycle function implemented by `OpenPuck/OpenPuck.ino`.
- **USB descriptors.** Preserve TinyUSB instance ordering when reusing the initialized interface pool across detach and reattach (`OpenPuck/OpenPuck.ino`, `OpenPuck/controllers.h`).

## Anti-Patterns

- **Blocking work from a USB callback.** Formatting, flash writes, or synchronous RF consume scarce callback stack or interfere with timing. Use the queued work patterns in `OpenPuck/puck_hid.cpp` and `OpenPuck/haptics.cpp`, and keep persistence in the loop in `OpenPuck/OpenPuck.ino`.
- **Using a USB slot as a bond slot.** Dynamic mounts pack connected slots into a prefix, which can route output to a different peer if indices are used directly. Translate using the maps in `OpenPuck/usb_mount.cpp`.

## Error Handling

- Skip malformed RF replies and neutralize stale state according to the link-loss handling in `OpenPuck/rf_link.cpp`.
- Bound USB mount waits and feed the hardware watchdog in the sketch loop. Use stage breadcrumbs and retained fault diagnostics to inspect resets (`OpenPuck/OpenPuck.ino`, `OpenPuck/fault_diag.cpp`).
- Stage and validate an update before arming boot-time apply. The boot path checks the staged image again before changing application flash (`OpenPuck/fw_update.cpp`, `ReversePuckFirmware/fw_update.cpp`).

## Cross-Cutting Concerns

- **Logging.** CDC diagnostics span `OpenPuck/serial_console.cpp` and `OpenPuck/fault_diag.cpp`. Use `OPK_LOG` when adding optional capture or high-volume diagnostics (`OpenPuck/build_info.h`, `OpenPuck/haptics.cpp`).
- **Validation.** Decode bounded RF frames and validate command lengths and tunables at the interface that accepts them (`OpenPuck/rf_link.cpp`, `OpenPuck/webusb_config.cpp`).
- **Authentication and pairing.** RF peer identity and persistence live in `OpenPuck/bonds.cpp` and `ReversePuckFirmware/ctrl_bonds.cpp`. Host protocol authentication belongs to the applicable USB personality, such as `OpenPuck/xinput_auth.cpp` and `OpenPuck/mode_ps5_auth.cpp`.

---

*Architecture analysis: 2026-12-01*
