# Phase 4 research

## Xbox Wireless receiver

Phase 3 stopped at driver binding on the owned Microsoft adapter (USB
045e:02fe). Linux bound mt76x2u and exposed a WLAN interface. The reference
[xone driver](https://github.com/dlundqvist/xone) documents Series controller
pairing and includes the dongle transport and Linux gamepad driver. That
supports an official-adapter baseline under the correct driver. The repo
record has no adapter-backed input event, and the later user pairing report
leaves transport and input unconfirmed.

Standalone ESP32-S3 offers USB and a 2.4 GHz radio. ESP32-C5 adds dual-band
Wi-Fi. The vendor specifications establish radio capabilities without
establishing Series pairing or input over Xbox Wireless. Treat these as
screening candidates and seek exact-radio evidence before pricing them as
working designs. [ESP32-S3 datasheet](https://documentation.espressif.com/esp32-s3_datasheet_en.pdf)
[ESP32-C5 specifications](https://www.espressif.com/en/products/socs/esp32-c5)

A USB-host bridge built around known adapter hardware has a clearer radio
starting point. OpenPuck's MAX3421E integration in
`OpenPuck/mode_ps5_auth.cpp` demonstrates separate host and device USB paths.
The bridge would need adapter firmware loading, compatible USB transfers,
pairing control and translation of incoming GIP reports to OpenPuck input.
Assess power, connectors, enclosure or short cable, and board pin use. An
adapter's direct xone support is evidence about the radio, while the
embedded USB bridge remains an integration question.

Use Phase 3 prices as historical leads. Collect current Polish quotes during
execution and account for every part required for each proposed build.
Distinguish already-owned parts and delivery from purchased parts.

## Bluetooth input

[Bluepad32's supported-gamepad list](https://github.com/ricardoquesada/bluepad32/blob/main/docs/supported_gamepads.md)
documents model 1914 over BLE with firmware qualifications. Its parser
provides a reference for decoding Xbox input. Confirm the user's model
and firmware before applying that evidence, and check the actual HID
Report Map, Report Reference descriptors and notifications.

[Adafruit's central HID sample](https://github.com/adafruit/Adafruit_nRF52_Arduino/blob/master/libraries/Bluefruit52Lib/examples/Central/central_hid/central_hid.ino)
shows a Bluefruit central with gamepad callbacks. Its Adafruit HID client
needs a source review for Xbox report discovery and layout. The
[Nordic Central HIDS sample](https://github.com/nrfconnect/sdk-nrf/blob/main/samples/bluetooth/central_hids/README.rst)
provides a second reference for general HOGP characteristic discovery and
notifications, with SDK and build integration to account for. Neither
reference establishes a completed integration in OpenPuck.

OpenPuck already uses the Adafruit nRF52 Arduino core and TinyUSB.
`OpenPuck/radio.cpp` programs RADIO directly and `OpenPuck/rf_link.cpp`
documents a 4 ms Steam polling period and blocking receive windows. A
boot-selected mode can be evaluated with one radio owner at a time.
Concurrent operation would require scheduling Steam exchanges around BLE
events, bounding receive gaps and measuring the effect on both links.
[Nordic's MPSL timeslot sample](https://nrfconnectdocs.nordicsemi.com/ncs/latest/nrf/samples/mpsl/timeslot/README.html)
shows radio arbitration for an nRF Connect SDK approach. Confirm the
equivalent ownership rules for the pinned Arduino SoftDevice before weighing
a coexistence design.

OpenPuck would act as a BLE central and persist a bond to the controller.
Its USB gamepad path can be investigated independently of how the controller
chooses a BLE host. A stored bond on OpenPuck alone gives no evidence that the
controller remembers both OpenPuck and another BLE host. Check the round trip
and document any manual selection, overwritten bond or re-pairing.
