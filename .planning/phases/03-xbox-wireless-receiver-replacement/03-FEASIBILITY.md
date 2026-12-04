# Xbox Wireless receiver replacement feasibility

**Decision, 2026-12-01:** No candidate demonstrated both an Xbox Wireless
path to Linux USB gamepad input and a complete purchased-parts cost below
60 PLN. Prototype acceptance is inapplicable.

## Reference trace

The Phase 2 Elite feasibility note was reviewed for the radio and USB
constraints. The target is the user's Series X|S pad, consistent with model
1914 from its USB-C port and Share button. A label reading and controller
firmware version are missing from the record. The Bluetooth HID descriptor
version in the journal is insufficient to identify the installed firmware.

Linux 7.2.11-arch1-1 enumerated the existing Microsoft adapter as
`045e:02fe`, `XBOX ACC`, USB revision `1.00`, at path `3-1`. Physical
case markings are unrecorded. The boot journal shows enumeration at
16:08:28 and a USB reset a second later. The active interface driver was
`mt76x2u`. It logged three MCU response errors and registered a WLAN
interface. The device remained present in sysfs at inspection, with no
adapter-backed gamepad input device. `xone-dongle` was unavailable for this
kernel. The Xbox gamepad event devices recorded later in the journal used
Bluetooth and were excluded from the trace.

This trace stops at driver binding. The user had reported failed initial
connection, drops in play, and USB disappearance or recovery after replug.
No fresh replug or play session was observed, so the cause of those
historical drops remains open. Pairings and the host driver configuration
were preserved.

## Candidate comparison

| Path | Xbox Wireless and Linux input evidence | Verdict |
|---|---|---|
| Owned OpenPuck, onboard nRF52840 | OpenPuck uses its direct radio for Steam Controller input and already exposes an Xbox-style USB gamepad through `mode_xinput.cpp` and `xinput_usb.cpp`. The [Nordic RADIO specification](https://docs.nordicsemi.com/r/bundle/ps_nrf52840/page/radio.html) and the existing Steam path provide no Series controller discovery, pairing, input or reconnect implementation. | No proven radio path. If one emerges, start with a separate Xbox mode until Steam coexistence is demonstrated. |
| Standalone ESP32-S3 | The [ESP32-S3 datasheet](https://documentation.espressif.com/esp32-s3_datasheet_en.pdf) documents Wi-Fi, BLE and USB OTG. USB device support could present a gamepad to Linux, but discovery, pairing, reports and reconnect over Xbox Wireless remain unsubstantiated. The [ESP32-C5](https://www.espressif.com/en/products/socs/esp32-c5) adds dual-band Wi-Fi without establishing that protocol path or a host-facing gamepad implementation. | No proven radio path. Receiving over BLE would consume the transport reserved for the second device. |
| Known-good Microsoft adapter direct to Linux | The [xone driver](https://github.com/dlundqvist/xone) documents pairing for Xbox Series controllers and dongle firmware for PID `02fe`. Its [dongle transport](https://github.com/dlundqvist/xone/blob/master/transport/dongle.c) and Linux GIP gamepad driver provide a source-supported path from the MediaTek adapter to Linux input. Reconnect and Bluetooth switching still need bench verification on the exact controller. | The examined replacement offers exceed budget or lack a confirmed exact revision and current price. |
| OpenPuck with added Microsoft adapter | The [MAX3421E integration](../../../docs/PS5_AUTH.md) demonstrates an embedded USB host for another device. An adapter bridge still needs compatible USB endpoints, power, firmware loading, pairing and GIP input handling, plus independent Linux-facing gamepad output. No standalone generic MediaTek or third-party receiver was substantiated as an equivalent. | Unknown integration and total. Even the direct replacement adapter quotes exceed the cap before adding host parts. |

## Parts and sourcing

Gross prices or asking prices in PLN, checked 2026-12-01. Delivery is
excluded from the parts cap. The PC, controller, existing adapter, and
OpenPuck are already owned.

| Quantity | Exact part or listing | Seller and availability | Parts | Delivery |
|---:|---|---|---:|---:|
| 1 | Espressif ESP32-S3-USB-OTG, ESP32-S3-MINI-1-N8, MCS-26736 | Botland product page reported available, with price shown in the retailer's alternatives listing | 239.00 | From 8.99 |
| 1 | Waveshare ESP32-S3-DEV-KIT-N8R8, 24363 | Botland product page reported available, verified checkout price unavailable | Unknown | From 8.99 |
| 1 | Used Microsoft Xbox Wireless Adapter V2, model 1790, offer 11680370545 | Allegro indexed offer at 178.99, current seller and availability unverified on the returned product page | 178.99 indexed | Unknown |
| 1 | Used Microsoft Xbox Wireless Adapter, physical revision unspecified | OLX seller marcinlasek1985, listing visible, current stock unconfirmed | 70.00 asking | Unknown |
| 1 each | Microsoft adapter plus MAX3421E host board and required power/connectors | Adapter leads above. Exact compatible host board and cabling unresolved | Adapter quote plus unpriced host parts | Unknown |

[Botland OTG product](https://botland.com.pl/moduly-wifi-i-bt-esp32/26736-esp32-s3-usb-otg-usb-hostdevice-wifibluetoothmicrosd-plytka-rozwojowa-z-ukladem-esp32-s3-mini-1-n8-5904422387990.html)
· [Botland Waveshare and OTG price](https://botland.com.pl/moduly-wifi-i-bt-esp32/23340-esp32-s3-dev-kit-n8r8-plytka-rozwojowa-wifi-bluetooth-bez-zlacz-waveshare-24363.html)
· [Allegro offer](https://allegro.pl/produkt/adapter-bezprzewodowy-usb-microsoft-do-xbox-one-pc-bc7ba472-62e1-41bf-8d88-f286e5c8b4f6?offerId=11680370545)
· [OLX offer](https://www.olx.pl/d/oferta/adapter-usb-do-padow-xbox-CID99-ID1cFqXp.html)

A direct adapter requires one purchased part. The 70.00 and 178.99 PLN
quotes exceed the cap by 10.00 and 118.99 PLN respectively. The 239.00 PLN
OTG board alone exceeds it by 179.00 PLN. OpenPuck has zero known board
cost, with no supported receiver design to price. The other designs have
incomplete bills of materials.

Reopen candidate selection with a known-good supported adapter for less
than 60 PLN, or exact-board evidence of Xbox Wireless discovery, pairing,
reconnect and Linux USB input with an itemized total below 60 PLN.
A trace with the correct driver on the already-owned adapter could clarify
the reference failure while keeping the purchase cost at zero.

## Prototype acceptance

Unrun because no candidate qualified. This includes the Share button and
other buttons, full stick travel and independent triggers, connection at
controller power-on, a monitored session of at least 30 minutes, USB
enumeration during radio loss, three unplug/replug cycles without
re-pairing, and a Bluetooth round trip to the second device without
re-pairing to the receiver.
