# Steam Controller (2026) BLE capture

Captured on 2026-12-07 using Linux 7.3.6-arch1-2, BlueZ 5.88 and
the host's USB Bluetooth adapter. The Steam Controller paired and resolved
services over LE directly with BlueZ. This trace establishes the controller
side of the link. Steam recognition through OpenPuck remains pending.

| Observation | Value |
| --- | --- |
| Device Information model | Steam Controller |
| Firmware and software revision | `6ae90bc5` |
| PnP ID | `02 de 28 03 13 00 01` (USB vendor `28de`, product `1303`, revision `0100`) |
| HID service | `1812`, declaration handle `004b` |
| Protocol mode | `2a4e`, value `01` (Report mode) |
| Report Map | `2a4b`, value handle `0088`, length 372 |
| Input report `0x42` | `2a4d` value handle `0057`, CCCD `0058`, report reference `0059` containing `42 01` |
| Input report `0x45` | `2a4d` value handle `0063`, CCCD `0064`, report reference `0065` containing `45 01` |
| Feature report `0x01` | `2a4d` value handle `0085`, report reference `0086` containing `01 03` |
| Vendor service | `100f6c32-1735-4313-b402-38567131e5f3` |

BlueZ subscribed to both input report characteristics. Report `0x45`
delivered 45-byte notifications without the report ID in the payload.
The capture issued no HID feature writes or protocol-mode changes.
Both input characteristics advertised `read` and `notify`; the
`0x01` feature characteristic advertised `read` and `write`. Samples
below show the input stream at rest and during operator movement. The Linux HID
device initially bound to hid-generic with ID 0000:0000 while BlueZ was resolving
the PnP ID. Host identity through the OpenPuck presentation needs a separate
test with Steam.

```text
45 rest   ce0000000000000000ae001b029ffe00000000000000000000000000001b7ceb041d0fccec563bffffffff0100
45 active dc00000030000077578901c6027cff3bff00000000000000000000000089171206f3014538d811cafced00a400
45 active de000080300000ff7f3201c60266ffa9ff0000000000000000000000003d56120621046336b813d5fdb300f900
45 active f900000038917f00008901950250ff3bff00000000000000000000000090651506c20a2c42980ebbf93dfe4000
45 rest   fd0000003000000000b501ae02beff7dff00000000000000000000000079d315061c0db7346712c7f968fd5201
```

## HID Report Map

```text
05 01 09 02 a1 01 85 40 09 01 a1 00 05 09 19 01
29 02 15 00 25 01 75 01 95 02 81 02 75 06 95 01
81 01 05 01 09 30 09 31 15 81 25 7f 75 08 95 02
81 06 95 01 09 38 81 06 05 0c 0a 38 02 95 01 81
06 c0 c0 05 01 09 06 a1 01 85 41 05 07 19 e0 29
e7 15 00 25 01 75 01 95 08 81 02 81 01 19 00 29
65 15 00 25 65 75 08 95 06 81 00 c0 06 00 ff 09
01 a1 01 85 42 15 00 26 ff 00 75 08 95 35 09 42
81 02 85 44 15 00 26 ff 00 75 08 95 05 09 44 81
02 85 79 15 00 26 ff 00 75 08 95 01 09 79 81 02
85 43 15 00 26 ff 00 75 08 95 0e 09 43 81 02 85
7b 15 00 26 ff 00 75 08 95 0c 09 7b 81 02 85 45
15 00 26 ff 00 75 08 95 2d 09 45 81 02 85 80 15
00 26 ff 00 75 08 95 09 09 80 91 02 85 81 15 00
26 ff 00 75 08 95 07 09 81 91 02 85 82 15 00 26
ff 00 75 08 95 03 09 82 91 02 85 83 15 00 26 ff
00 75 08 95 09 09 83 91 02 85 84 15 00 26 ff 00
75 08 95 08 09 84 91 02 85 85 15 00 26 ff 00 75
08 95 03 09 85 91 02 85 86 15 00 26 ff 00 75 08
95 03 09 86 91 02 85 87 15 00 26 ff 00 75 08 95
3f 09 87 91 02 85 89 15 00 26 ff 00 75 08 95 3f
09 89 91 02 85 88 15 00 26 ff 00 75 08 95 3f 09
88 91 02 85 01 95 3f 09 01 b1 02 85 02 95 3f 09
01 b1 02 c0
```
