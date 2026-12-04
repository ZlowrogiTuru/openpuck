# Wireless Xbox Elite input on OpenPuck

OpenPuck's Xbox USB mode presents controller input to a host. Wireless
input currently comes through the Steam Controller RF implementation. Xbox
Elite support would require a new input transport and a mapping from its
reports into the existing USB output path. See
[the RF protocol](PROTOCOL.md), [RF implementation](../OpenPuck/rf_link.cpp)
and [Xbox USB implementation](../OpenPuck/mode_xinput.cpp).

## Models and transports

| Model | Wireless options | OpenPuck assessment |
|---|---|---|
| Original Elite (1698) | Xbox Wireless. The adapter driver lists this model, and distinguishes the later Bluetooth-capable 1708. [xow hardware support](https://github.com/medusalix/xow#supported-devices) | Investigate an official USB Xbox Wireless Adapter if support for this model is required. |
| Elite Series 2 (1797), including the Series 2 Core product variant | Xbox Wireless and Bluetooth. Microsoft announced BLE support through a firmware update. Confirm the firmware and transport on the specific unit. [Microsoft product specifications](https://www.xbox.com/en-US/accessories/controllers/elite-wireless-controller-series-2), [Series 2 Core](https://www.xbox.com/en-GB/accessories/xbox-elite-controllers), [Microsoft BLE firmware announcement](https://news.xbox.com/en-us/2021/09/08/xbox-controller-firmware-update-rolling-out-to-insiders-starting-today/), [xow model list](https://github.com/medusalix/xow#supported-devices) | BLE is the first candidate for a Series 2 unit with BLE-enabled firmware. Xbox Wireless remains an adapter-based option. |

## Hardware paths

- **BLE central on nRF52840.** The Nordic radio supports BLE. A receiver
  needs controller discovery, pairing and bond persistence, HID report
  parsing, and reconnection. OpenPuck also directly schedules the radio
  for Steam Controller traffic. Concurrent use would need measured radio
  scheduling and latency. Start with a separate BLE-only mode if this
  path is prototyped. [Nordic RADIO specification](https://docs.nordicsemi.com/r/bundle/ps_nrf52840/page/radio.html),
  [OpenPuck radio implementation](../OpenPuck/radio.cpp).
- **Official Xbox Wireless Adapter on a USB host port.** xone implements
  Linux input through Microsoft's adapter. OpenPuck has an external USB
  host implementation for PS5 authentication using MAX3421E. That is a
  reference for hardware integration. Adapter initialization, USB endpoint
  compatibility, power budget, and GIP input handling would each need
  validation on the embedded host. [xone](https://github.com/medusalix/xone),
  [OpenPuck PS5 adapter documentation](PS5_AUTH.md).
- **Direct Xbox Wireless in OpenPuck firmware.** The adapter driver shows
  a working path through dedicated adapter hardware. The nRF52840 radio's
  support for 2.4 GHz and its documented modulation modes does not
  establish Xbox Wireless protocol compatibility. No direct receiver path
  has been demonstrated here. [xow](https://github.com/medusalix/xow),
  [Nordic RADIO specification](https://docs.nordicsemi.com/r/bundle/ps_nrf52840/page/radio.html).

## Hardware evidence still needed

1. Read the controller model and firmware version. For Series 2, verify
   BLE advertising and pairing on a known-good host with the official
   adapter disconnected. For 1698, establish a baseline with the official
   adapter and record its hardware revision.
2. On the candidate OpenPuck transport, verify buttons, both sticks and
   triggers reach the USB host. Observe paddle behavior and rumble
   separately because they can differ by transport and controller profile.
3. Verify cold reconnect and repeated power cycles, then measure input
   latency. If concurrent Steam Controller use is required, repeat while
   both transports are active.

No Xbox Elite controller was tested through OpenPuck for this note.
