# Phase 3 research

Microsoft lists Xbox Wireless and Bluetooth for the Series controller. The
model 1914 identification remains provisional until the label is checked. Get
the installed firmware version from Xbox Accessories or a console if available,
and record the Linux kernel, loaded driver and USB ID of the existing adapter.
[Microsoft controller specifications](https://www.xbox.com/en-US/accessories/controllers/xbox-wireless-controller)

| Candidate | Evidence | What remains to establish |
|---|---|---|
| OpenPuck with onboard radio | The nRF52840 supports several 2.4 GHz modes. OpenPuck uses its direct radio path for Steam Controller input and already has Xbox-style USB output. | A demonstrated Xbox Wireless receive and pairing path for this radio. Neither the carrier band nor the USB profile establishes controller compatibility. [Nordic RADIO specification](https://docs.nordicsemi.com/r/bundle/ps_nrf52840/page/radio.html) |
| Standalone ESP32 | S3 offers 2.4 GHz Wi-Fi and BLE with USB OTG. C5 offers dual-band Wi-Fi. | Evidence for Xbox Wireless discovery, pairing, input and reconnect on the exact candidate chip, plus a working host-facing USB output path on the board. Wi-Fi frequency coverage alone is insufficient. [ESP32-S3 datasheet](https://documentation.espressif.com/esp32-s3_datasheet_en.pdf), [ESP32-C5 specifications](https://www.espressif.com/en/products/socs/esp32-c5) |
| Another board or added radio | The xone Linux driver supports the official 045e:02fe adapter and Xbox Series controllers. Its dongle transport initializes a MediaTek radio path and carries Xbox input. This makes a known-good official unit a useful replacement candidate and bench reference. | Confirm any generic or third-party radio by exact hardware and working driver or bench evidence. For an embedded bridge, validate USB hosting, power, firmware loading, and separate Linux-facing input output. [xone](https://github.com/dlundqvist/xone), [reference dongle source](https://github.com/medusalix/xone/blob/master/transport/dongle.c), [existing OpenPuck USB host design](../../../docs/PS5_AUTH.md) |

BLE-to-USB would use the Bluetooth link reserved for the second device. The
prototype requires Xbox Wireless for Linux input.

## Cost and decision

The used Microsoft 1790 listing gives a concrete local sourcing lead. A
marketplace search showed an adapter offer at 179.49 PLN delivered. The specific
ESP32-S3-USB-OTG development kit was listed at 239 PLN. These snapshots do
not establish the cheapest available unit or a qualifying bill of materials.
Check live offers for the exact revision and itemize all parts to buy, including
any host controller, antenna, connectors and cabling required by the design.
List shipping and already-owned parts separately.
[Used Microsoft 1790 listing](https://allegro.pl/produkt/adapter-bezprzewodowy-usb-microsoft-do-xbox-one-pc-bc7ba472-62e1-41bf-8d88-f286e5c8b4f6?offerId=11680370545),
[marketplace search snapshot](https://allegro.pl/listing?string=microsoft+adapter+wireless),
[ESP32-S3-USB-OTG retailer listing](https://botland.com.pl/moduly-wifi-i-bt-esp32/26736-esp32-s3-usb-otg-usb-hostdevice-wifibluetoothmicrosd-plytka-rozwojowa-z-ukladem-esp32-s3-mini-1-n8-5904422387990.html)

No qualifying path was substantiated during planning. First verify the user's
hardware and the Phase 2 note, then record a candidate decision before any
firmware work. A candidate needs evidence for the exact controller and the
receiver radio, a credible Linux USB input path, and a complete purchased-parts
total below 60 PLN. An unknown radio path or unpriced BOM entry leaves the
candidate unqualified.

## Bench evidence

Use USB enumeration and kernel events alongside input events to distinguish a
USB device disappearance from radio loss or driver failure. Compare the
existing adapter and any qualifying candidate on the same host when practical.
Treat a baseline that cannot stay connected long enough for an input test as
evidence of the observed failure. Record controller firmware and candidate
revision with all results. Verify persistence across receiver power loss and a
Bluetooth round trip on the actual second device. Preserve the existing
controller pairing until its baseline is recorded.
