# Phase 08 research

## Existing paths

- `OpenPuck/OpenPuck.ino` chooses an `IController`, configures USB before `bleBegin()`, and currently pumps `rfSharedLinkTask()` only in mode 14. Other modes pump the standalone RF path. `OpenPuck/radio.cpp` already contains S140 session open/request support. Route coexistence through the shared scheduler and audit which standalone initialization, diagnostics, pairing writes, and recovery operations touch reserved peripherals or depend on the old loop.
- `OpenPuck/mode_ble.cpp` owns the two saved BLE slots, Bluefruit link lifecycle and input mailboxes, alongside the mode-14 USB presentation. `OpenPuck/ble_hogp.cpp` decodes a generic gamepad report into `BlePadReport`. Move the link service behind the existing controller dispatch and preserve the mode-14 presentation as a compatibility case. Keep BLE peer identity and slot allocation independent of Steam RF's physical bond indices.
- `OpenPuck/config.h` enumerates receiver modes 0–14 and identifies console-facing configurations. Inspect each presentation's endpoint budget and authentication constraints before adding Steam HID. Verify actual host recognition, including input and the identity handshake. VID/PID or a browser label alone cannot establish Steam identity.
- `OpenPuck/webusb_config.cpp` already encodes BLE state and dispatches pairing commands. `docs/index.html` currently gates the BLE panel on mode 14. Use capability-based gating, preserve wire compatibility and account for the status reader's 256-byte cap. Use a separate capability-gated inventory request if the required per-controller data exceeds the status budget.
- The repository targets the Steam Controller paired by production Steam RF. Record its exact model and firmware on the bench before choosing a BLE profile. Valve publishes distinct BLE instructions for the [2015 model](https://help.steampowered.com/en/faqs/view/1796-5FC3-88B3-C85F) and the [2026 model](https://help.steampowered.com/en/faqs/view/33E8-5EDF-24E6-4CFB). A model-specific descriptor and input trace are required evidence for the implementation.

## Proposed execution decisions

Use a transport-qualified controller identity internally and retain actual source association through disconnect and reconnect. If the same physical controller appears through both paths and can be proven to be the same peer, expose one live route and send neutral before switching routes. Keep saved records independent. Initial evidence covers existing Xbox BLE HOGP support and the Steam Controller model supported by this repository. A compatibility claim requires a model and firmware in the bench matrix.

Concurrent radio timing, USB topology on console-facing modes, and Steam host recognition require a bench run. If a target cannot enumerate both the selected presentation and Steam Controller identity, stop at the decision checkpoint with descriptor and host evidence before accepting any reduced behavior.
