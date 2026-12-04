# Phase 5 — Research

## Hardware evidence

Linux enumerates `28de:1304` with six interfaces, including
`OpenPuck Wake`. This confirms the running OpenPuck firmware. The
application USB identity is shared by the supported board targets. The
default Makefile target is `adafruit:nrf52:feather52840`.
`make build-raytac` handles MDBT50Q-CX-40 with the instructions in
`docs/BUILD_AND_DEPLOY.md`. Confirm the board marking or previous
deployment target before choosing a build. No bootloader transition
was performed. The current shell has no `arduino-cli`.

The user reports an ESP32-S3-Zero and an RP2040 dual-core board with
4 MB flash. The ESP32-S3-Zero family supports BLE and is a candidate
for offloading the two central links. Check the exact module marking
before selecting flash and PSRAM settings. For the RP2040 board,
4 MB identifies the flash capacity only. BLE requires an additional
radio, such as the CYW43439 on Raspberry Pi Pico W. No such radio
has been confirmed on this board.

Linux also sees a USB controller at `045e:0b12`. The reference BLE
pad is Xbox Series X|S 1914. The user confirmed both test pads are
Xbox. Record the second model, both firmware versions and BLE HID
compatibility at the bench before expanding to two links (D-06).

Sources: [ESP32-S3-Zero variants](https://www.waveshare.com/product/arduino/boards-kits/esp32-s3-zero.htm),
[Raspberry Pi Pico hardware](https://www.raspberrypi.com/documentation/microcontrollers/pico-series.html).

## Coexistence

Phase 5 D-02 requires simultaneous Steam RF and two BLE central links.
The single-pad boot from phase 4 is useful for report discovery and can
serve as a bench milestone. The final boot must exercise all three links.

Start by auditing `OpenPuck/radio.cpp`, `OpenPuck/rf_link.cpp` and
`OpenPuck/OpenPuck.ino` against the pinned S140 release. The existing
Steam reply window is 1,200 µs and the nominal poll period is 4,000 µs.
A grant must cover transmit, receive, cleanup and guard time. Keep USB,
flash, logging and unbounded radio waits outside the signal callback.
Inventory CLOCK, RADIO, TIMER, PPI and interrupt ownership. Account for
both scheduled peripheral events and scan/reconnect activity. Record
request denials, grant overruns, actual poll gaps and missed replies
against a Steam-only baseline. Validate on one Steam link and one BLE
link before expanding to two BLE links. If a legal radio schedule fails
on the selected board, retain the evidence and evaluate offloading BLE
to a confirmed BLE-capable ESP32 over a bounded wired link while
OpenPuck keeps Steam RF and USB. That alternative needs a separate
hardware decision based on the board inventory.

Sources: [Nordic S140 radio timeslot API](https://docs.nordicsemi.com/r/bundle/sds_s140/page/sds/s1xx/concurrent_multiprotocol_tsl_api/radio_tsl_api.html),
[Nordic timeslot events](https://docs.nordicsemi.com/r/bundle/sds_s140/page/sds/s1xx/concurrent_multiprotocol_tsl_api/tsl_events.html),
[Phase 4 feasibility](../04-replacement-receiver-designs-and-openpuck-bluetooth/04-FEASIBILITY.md).

## End-to-end path

- Keep phase 4's pinned Bluefruit central stack as the first candidate.
  Capture each actual pad's HOGP Report Map and Report References.
  Interpret notifications using the corresponding characteristic and
  report ID. Limit map, report and state sizes and reject unsupported
  or malformed input before it changes the corresponding USB device.
- Key BLE state by bonded peer and current connection generation.
  Rediscover or validate handles and resubscribe after reconnect.
  Neutralize only the lost slot and deliver its neutral report before
  fresh input. Verify Share on the reference pad, both triggers
  independently, and Linux evdev separation under interleaved input.
- Reuse the configurator mode switch in `OpenPuck/webusb_config.cpp`
  and `docs/index.html`. Use a finite, explicit pairing window and
  expose BLE-only deletion through the configurator. Keep Bluefruit
  central keys and the Steam store in `OpenPuck/bonds.cpp` independent.
- Use `OpenPuck/mode_dinput.cpp` for TinyUSB HID setup and
  `OpenPuck/mode_xinput.cpp` for backpressure and neutral delivery
  patterns. Prove descriptor and endpoint capacity on the actual board.
  Power-cycle with all three paired, then clear each type of bond and
  check that the other path still reconnects and delivers input.
