# Replacement receiver and OpenPuck Bluetooth feasibility

**Decision, 2026-12-02.** Prototype one boot-selected BLE input mode on
OpenPuck. The SDK and source paths support a one-pad bench experiment. The
user's exact controller firmware, bond recovery and two-Bluetooth-host round
trip still need testing. Neither Xbox Wireless replacement clears both the
radio evidence gate and the complete purchased-parts cap of less than 60 PLN.

## Official Microsoft adapter baseline

Phase 3 observed `045e:02fe` (XBOX ACC, USB revision 1.00) enumerate and
reset on Linux 7.2.11-arch1-1. The kernel bound `mt76x2u`, which logged
MCU response errors and registered a WLAN interface. The live trace ends
at that binding. `xone-dongle` was unavailable and the input events found
in the journal came from Bluetooth. The user later confirmed pairing
without naming the transport or reporting Linux input or reconnect. USB-C
and Share are consistent with model 1914. The label, installed pad
firmware and adapter case markings remain unrecorded.
[Phase 3 trace](../03-xbox-wireless-receiver-replacement/03-FEASIBILITY.md)

The expected path in xone v0.5.7
(`a16304ccdecc5bfc7aafdeb759c706da314d15fa`) is:

1. `xone-dongle` matches `045e:02fe`, loads
   `xone_dongle_02fe.bin` through the MT76 transport, initializes the radio
   and enables a short startup pairing window for reconnect. The dongle
   button opens the normal pairing window. The association path installs a
   wireless client and its GIP adapter. The release includes a cold/warm
   initialization and automatic reconnect fix. A controller already paired to
   the radio should reconnect on power-on after receiver initialization.
   [Dongle source][xd] · [Release notes][xr]
2. Received USB traffic goes through the dongle WLAN handler. QoS frames
   belonging to an associated wireless client reach `gip_process_buffer`.
   GIP dispatches input command `0x20` to the bound gamepad driver's input
   operation. The driver validates the report size, maps the A bit to
   `BTN_A` (Linux `BTN_SOUTH` alias), converts the little-endian left
   stick X to signed 16-bit `ABS_X`, and calls `input_sync`. These are
   the expected evdev events for a press and a stick movement.
   [Dongle source][xd] · [GIP dispatch][xp] · [Gamepad driver][xg]
3. Pairing to the adapter uses the Xbox Wireless side of the pad. Microsoft
   documents switching between an Xbox Wireless connection and a Bluetooth
   device using the Pair button. On the exact pad, verify Bluetooth input on
   the second device, return to the adapter and verify input without a fresh
   pair. Reconnect, continuous play and the round trip remain pending.
   [Microsoft switching description][ms]

## Replacement receiver designs

| Design | Pairing, reports and reconnect | Linux USB and disposition |
| --- | --- | --- |
| Standalone Espressif ESP32-S3-DevKitC-1-N8R8, ESP32-S3-WROOM-1-N8R8 radio module | The module supports 2.4 GHz Wi-Fi and BLE. Evidence for Xbox Wireless discovery, pairing, decoding button and axis reports, and persistent reconnect on this radio is missing. An Xbox Wireless implementation would leave the pad's Bluetooth available for the other device. | Native USB OTG can expose a TinyUSB HID gamepad to Linux with a single data cable. The board quote is over the cap and the radio gate fails. The retailer does not specify the PCB spin. [Board listing][tme] · [Espressif USB device reference][espusb] |
| OpenPuck nRF52840 with Adafruit 5858 MAX3421E FeatherWing and a Microsoft `045e:02fe` rev 1.00 adapter | Reuses the radio supported by xone and leaves the pad's Bluetooth available. The embedded host still has to load the adapter firmware, handle vendor control and bulk pipes, implement association and persisted reconnect behavior and decode GIP button and axis reports. Test with the specific adapter while operating at full speed. | OpenPuck's separate TinyUSB device port can send gamepad reports to Linux using its single upstream USB cable. The PS5 authentication bridge demonstrates the SPI USB-host arrangement. The embedded driver, power margin and full-speed operation remain open. The host board alone is over budget. [FeatherWing guide][wing] · [Adapter descriptor capture][desc] · [OpenPuck host integration](../../../docs/PS5_AUTH.md) |

On the Pro Micro-style wiring in `mode_ps5_auth.cpp`, the FeatherWing can
use SPIM2 with P0.17 SCK, P0.20 MOSI, P0.22 MISO, P0.24 CS and P0.11 IRQ
after confirming the board exposes those pins and choosing the matching
CS/IRQ pads. Share ground and provide 3.3 V logic. The FeatherWing has a
5 V VBUS boost and USB-A receptacle. The captured dongle descriptor requests
500 mA and shows 512-byte high-speed bulk packets plus a full-speed
other-speed descriptor with 64-byte packets. Check actual full-speed
enumeration, TinyUSB handling of the eight vendor bulk endpoints, transfer
sizes and peak startup current against upstream USB power before claiming a
single-plug build. The boost rating alone does not establish available input
power. Use a short secured USB-A extension or secure the adapter directly
to the FeatherWing and strain-relieve the SPI/power harness.

### Parts and delivery

Gross single-unit PLN, checked against returned retailer pages on 2026-12-02.
Stock is the seller-page snapshot. Delivery is separate from the strict
parts gate. The host PC, controller, existing adapter and OpenPuck are owned.

| Quantity | Part or assembly | Seller and availability | Purchased parts, PLN | Delivery, PLN |
| ---: | --- | --- | ---: | --- |
| 1 | Existing `045e:02fe` rev 1.00, plugs directly into PC | Owned, condition unresolved | 0.00 | 0.00 |
| 1 | Replacement Microsoft V2 advertised as model 1790 | Allegro page marks the original offer inactive and shows a separate _SKGA_ listing with one unit at 186.99. Exact USB ID and checkout stock unconfirmed. | 186.99 snapshot | 10.49 shown, 0 with eligible Smart delivery |
| 1 | Generic Xbox USB adapter | Allegro suggested a 55.00 PLN listing with unknown radio, revision and xone compatibility. | 55.00 snapshot | Unknown |
| 1 | ESP32-S3-DevKitC-1-N8R8 | TME shows 0 stock and a single-unit list price. Botland shows available with price unavailable. | 74.20 TME list | Unknown |
| 1 | USB data cable for standalone | Match host connector to native USB port. Ownership and quote unconfirmed. | Unknown | Unknown |
| 1 | OpenPuck nRF52840 plus existing adapter | Owned | 0.00 | 0.00 |
| 1 | Adafruit 5858 USB Host FeatherWing | Kamami lists five available | 81.60 | Unknown |
| 1 set each | SPI/power harness and mounting or strain relief | Exact connectors and mounting depend on bench board. Verify whether the build also needs a USB-A extension or additional VBUS power circuitry. | Unknown | Unknown |

[Allegro adapter page][al] · [TME board][tme] · [Botland board][bot] ·
[Kamami FeatherWing][ka]

The quoted standalone subtotal is 74.20 PLN plus any cable. The quoted
bridge subtotal is 81.60 PLN plus wiring and mounting with the owned
adapter, or 268.59 PLN plus those parts at the replacement listing price.
Neither subtotal meets the cap even with all unpriced parts available on
hand. Reopen Xbox Wireless selection with a trace of a known-compatible
radio pairing, producing a button and an axis event, reconnecting over Xbox
Wireless and retaining the Bluetooth round trip, plus a credible Linux USB
path and an available, fully itemized total below 60 PLN.

## OpenPuck BLE input

Use Adafruit nRF52 Arduino core 1.7.0
(`ba4ad90d7e90c2ad5d4c98c10539f1f77fafa6ab`) and S140 6.1.1. The
Bluefruit central HID example demonstrates scanning, connection, security
and notification subscription. Its Adafruit HID client binds a single
Report characteristic to an Adafruit gamepad structure. Xbox HOGP needs
general report discovery and decoding. Keep Bluefruit GAP and security,
and write a small HOGP client using GATT discovery/read/subscribe:
read HID Report Map (`0x2a4b`), enumerate Report characteristics
(`0x2a4d`), and read each Report Reference (`0x2908`) for ID and type.
Subscribe to the input report CCCDs once security and peer selection pass.
Allow the bonded peer to reconnect even if its advertising packet lacks a
HID UUID. [Bluefruit example][bf] · [Adafruit HID client][bh]

Bluefruit stores central keys in InternalFS under
`/adafruit/bond_cntr`. Bond lookup can resolve a private address using
stored identity material, and central security can encrypt using the saved
keys. Restrict new pairing to an explicit pairing window and confirm the
peer before routing input. Outside the window, use the stored identity and
require successful encryption. If stale keys fail, stay neutral and offer
an explicit BLE-only clear and re-pair action. Keep the Steam `/bonds.bin`
and its four slots separate. Full-device recovery intentionally wipes
persistent storage and is outside ordinary mode switching.
[Bluefruit connection][bc] · [Bond storage][bb] ·
[Security implementation][bs] · [OpenPuck boot](../../../OpenPuck/OpenPuck.ino)

Nordic nRF Connect SDK v2.9.0 Central HIDS demonstrates scanning for HIDS,
requesting `BT_SECURITY_L2`, loading settings where enabled, assigning
HOGP handles and iterating and subscribing by input report type and ID.
The sample receives raw notifications. It provides a reference for the
GATT client, while porting the whole SDK would require replacing or
integrating the existing Arduino, USB and build environment. The
prototype uses the existing Arduino stack. [Nordic Central HIDS][nc]

Bluepad32 documents BLE support for model 1914 with firmware 5.15 or
newer. Its Xbox parser at
`d49ff7afb30ea29317d913b1fdea4434515cfe6e` maps Generic Desktop
X/Y/Z/Rz to the four stick axes, Simulation Controls Accelerator/Brake
to independent triggers, Button usage 1 to A and Consumer Record to
Share on model 1914. Use this as a decoding reference, then verify the
actual firmware's Report Map, Report References and captured reports.
Validate the active connection, expected report ID, length and usage
ranges before updating input. Parse a GATT report payload using the ID
from its Report Reference, with any parser-side ID framing handled at the
boundary. [Supported pads][bp] · [Xbox parser][bpx]

Give the initial BLE mode one slot keyed to the bonded identity and current
connection generation. Maintain button, hat, stick and independent trigger
state in normalized per-slot input, following the ownership pattern in
`triton.h` without fabricating a Steam RF report or populating a Steam
bond slot. The existing XInput mode shows how to queue a coherent report
and prioritize a neutral report across USB endpoint retries.
`xinput_usb.cpp` belongs to the USB class/control path. The current
Xbox 360-style packet lacks a distinct Share field, so use a static
TinyUSB HID gamepad descriptor with a separate Share control in the BLE
prototype. The existing DirectInput mode demonstrates the HID class and
descriptor setup. Confirm the Share event in Linux evdev and Steam.
On disconnect or link timeout, clear all input, invalidate queued reports
from that connection and enqueue a neutral report until sent. Leave USB
enumerated. On reconnect, rediscover or verify report handles and
subscribe again before allowing fresh input.
[Slot state](../../../OpenPuck/triton.h) ·
[XInput mode](../../../OpenPuck/mode_xinput.cpp) ·
[XInput USB](../../../OpenPuck/xinput_usb.cpp) ·
[DirectInput mode](../../../OpenPuck/mode_dinput.cpp)

Select the BLE mode before radio or USB mode setup. SoftDevice owns RADIO
for the whole BLE boot. Skip the Steam radio initialization, pairing,
polling and rumble paths. Restart into Steam mode with BLE disabled and
load the existing Steam bonds. During concurrent operation, the existing
direct RADIO access would conflict with S140 ownership. S140 Radio
Timeslot grants could schedule bounded Steam exchanges between BLE events,
but grants may be delayed or blocked. Steam targets a 4 ms cycle and each
miss can occupy a 1.2 ms receive window plus overhead. Four full windows
alone take 4.8 ms. The Bluefruit example also scans with a 50 ms window
every 100 ms. Measure the pad's negotiated BLE interval, event length,
scan/reconnect occupancy, grant denials, maximum Steam poll gap and
miss/reconnect behavior across slot counts before revisiting coexistence.
Nordic MPSL timeslots provide an SDK alternative with similar measurement
needs. [Steam polling](../../../OpenPuck/rf_link.cpp) ·
[S140 specification][sd] · [Nordic MPSL sample][mp]

In BLE mode, both OpenPuck and the second device use the pad's Bluetooth
transport. Microsoft's switching description covers Xbox Wireless plus
Bluetooth. Bluefruit can keep OpenPuck's keys across boot, while the pad's
retention of both BLE peer relationships and its host selection behavior
remain unknown. Test the return after disconnecting or disabling Bluetooth
on the second host. If the pad or either host requires re-pairing, record
where it occurs and whether the other host still reconnects.

## Prototype bench procedure

Use an Adafruit Feather nRF52840 Express (PID 4062, record the board's
silkscreen revision), OpenPuck baseline
`2868af15d46b9e8acdc4ac1e7818b2a9ffd54b1b`, Adafruit core 1.7.0,
S140 6.1.1 and the core's TinyUSB. Use the user's controller after
recording its label and firmware in Xbox Accessories, a Steam Controller
with a saved OpenPuck bond, the Phase 3 Linux host or an equivalent host
with the kernel version recorded, and a second Bluetooth PC or phone.
Run `make check` and `make build` on the future implementation before
flashing. [Feather hardware][feather]

1. Record USB enumeration and the BLE Report Map and Report References.
   Pair during an explicit pairing window. Check that a different peer and
   unexpected or malformed report IDs and sizes cannot produce USB input.
2. Use `evtest` and Steam's controller input view to verify every button
   including Share, full travel and center of both sticks, the D-pad and
   independently operated triggers. Play for at least 30 minutes and log
   disconnects, stale input and reconnect time.
3. Power the pad off while holding an input. Check that all controls return
   to neutral and the USB device stays enumerated. Power the pad on and
   verify automatic reconnect and fresh input. Repeat through three physical
   USB replug cycles with no re-pairing. Confirm the stored central bond was
   reused after each receiver power loss.
4. Connect the pad to the second Bluetooth host and verify input there.
   Disconnect that host and return to OpenPuck. Record whether each side
   used stored keys, needed manual host selection or required a fresh
   pairing. Repeat the return to the second host.
5. Boot back into Steam mode and verify the previously paired Steam
   Controller reconnects and sends input. Boot into BLE again and verify
   the BLE bond. Check that clearing the BLE bond leaves Steam pairing
   usable, and that Steam slot management leaves BLE pairing usable.

All prototype bench results are pending.

[xd]: https://github.com/dlundqvist/xone/blob/a16304ccdecc5bfc7aafdeb759c706da314d15fa/transport/dongle.c
[xr]: https://github.com/dlundqvist/xone/releases/tag/v0.5.7
[xp]: https://github.com/dlundqvist/xone/blob/a16304ccdecc5bfc7aafdeb759c706da314d15fa/bus/protocol.c
[xg]: https://github.com/dlundqvist/xone/blob/a16304ccdecc5bfc7aafdeb759c706da314d15fa/driver/gamepad.c
[ms]: https://news.xbox.com/en-us/podcast/diving-deeper-into-call-of-duty-season-3/
[tme]: https://www.tme.eu/pl/details/esp32s3devkc-8r8/zestawy-do-transmisji-danych/espressif/esp32-s3-devkitc-1-n8r8/
[espusb]: https://docs.espressif.com/projects/esp-idf/en/v5.1.2/esp32s3/api-reference/peripherals/usb_device.html
[wing]: https://learn.adafruit.com/adafruit-usb-host-featherwing-with-max3421e
[desc]: https://github.com/DJm00n/ControllersInfo/blob/master/xboxone/DescriptorDump_Adapter%20%28Xbox%20Wireless%20Adapter%20for%20Windows%29.txt
[al]: https://allegro.pl/produkt/adapter-bezprzewodowy-usb-microsoft-do-xbox-one-pc-bc7ba472-62e1-41bf-8d88-f286e5c8b4f6?offerId=11680370545
[bot]: https://botland.com.pl/moduly-esp32/26547-esp32-s3-devkitc-1-n8r8-wifi-bluetooth-plytka-rozwojowa-z-ukladem-esp32-s3-wroom-1.html
[ka]: https://kamami.pl/moduly-rozszerzajace-feather-thing-plus/1202025-modul-usb-host-featherwing-max3421e-usb-a-adafruit-5858-5902186333994.html
[bf]: https://github.com/adafruit/Adafruit_nRF52_Arduino/blob/ba4ad90d7e90c2ad5d4c98c10539f1f77fafa6ab/libraries/Bluefruit52Lib/examples/Central/central_hid/central_hid.ino
[bh]: https://github.com/adafruit/Adafruit_nRF52_Arduino/blob/ba4ad90d7e90c2ad5d4c98c10539f1f77fafa6ab/libraries/Bluefruit52Lib/src/clients/BLEClientHidAdafruit.cpp
[bc]: https://github.com/adafruit/Adafruit_nRF52_Arduino/blob/ba4ad90d7e90c2ad5d4c98c10539f1f77fafa6ab/libraries/Bluefruit52Lib/src/BLEConnection.cpp
[bb]: https://github.com/adafruit/Adafruit_nRF52_Arduino/blob/ba4ad90d7e90c2ad5d4c98c10539f1f77fafa6ab/libraries/Bluefruit52Lib/src/utility/bonding.cpp
[bs]: https://github.com/adafruit/Adafruit_nRF52_Arduino/blob/ba4ad90d7e90c2ad5d4c98c10539f1f77fafa6ab/libraries/Bluefruit52Lib/src/BLESecurity.cpp
[nc]: https://github.com/nrfconnect/sdk-nrf/tree/v2.9.0/samples/bluetooth/central_hids
[bp]: https://github.com/ricardoquesada/bluepad32/blob/d49ff7afb30ea29317d913b1fdea4434515cfe6e/docs/supported_gamepads.md
[bpx]: https://github.com/ricardoquesada/bluepad32/blob/d49ff7afb30ea29317d913b1fdea4434515cfe6e/src/components/bluepad32/parser/uni_hid_parser_xboxone.c
[sd]: https://docs.nordicsemi.com/r/bundle/sds_s140
[mp]: https://nrfconnectdocs.nordicsemi.com/ncs/latest/nrf/samples/mpsl/timeslot/README.html
[feather]: https://www.adafruit.com/product/4062
