# Phase 08 bench record

## Accepted Xbox coexistence checkpoint

The 2026-12-07 protocol-30 capture from FXB996026BF27 demonstrated independent
XInput reports and continued deliberate input when each transport disconnected.
See [08-01 summary](08-01-SUMMARY.md) for the recorded neutral and subsequent
input times. This result applies to the Xbox tracer image.

## Steam BLE tracer

Candidate source is commit `4476069`, built in the existing shared checkout
with the pre-existing local mode-switch changes. Use
`build/phase08-steam-ble-report-mode/OpenPuck.ino.uf2` for the
Adafruit Feather nRF52840 target. The build uses WebUSB protocol 32 and retains
the existing USB device identities.

- UF2 SHA-256 `cfc647e9a614a559c2d418196310fd1d0b862ca87dba3d30cd318f35ec3d1ac4`
- The UF2 validator found 1,315 contiguous block numbers, family
  `0xADA52840` and first target address `0x26000`. The ELF contains build
  identifier `44760696`.
- `make check` passed using clang-format 18.1.8. The Feather nRF52840
  build and UF2 conversion passed. The clean build printed an assembler
  warning for `.data.opk_ramfunc` and the installed UF2 converter printed a
  Python escape-sequence warning.
- The Steam HOGP, Steam RF configurator, RF batch firmware, USB mount and
  mode-switch Node suites passed. The Steam HOGP fixture uses the captured
  map and notification, checks mutation and lengths, and verifies that the
  notification bytes survive framing. The configurator fixture checks live,
  offline, malformed, legacy and cleared transport status.

The [direct BlueZ capture](08-STEAM-BLE-CAPTURE.md) identifies the Steam
Controller (2026) firmware `6ae90bc5`, PnP `28de:1303`, Report mode,
exact 372-byte HID map and 45-byte notifications from report `0x45`.
The candidate validates those fields on each BLE connection and subscribes to
the matching input report. The host-facing candidate uses the existing puck
HID interface, with controller product attributes on feature report ID 1.
Steam host recognition through OpenPuck is pending.

### Bench setup and upload status

The test receiver at USB port 5-4.3 reported mode 1 and protocol 30.
Both saved BLE slots were populated. The operator approved replacing only
BLE slot 1 with the Steam Controller for this test.

The protocol-30 WebUSB command to enter UF2 rebooted the receiver. It
enumerated as a Steam puck (28de:1304) and no UF2 volume appeared. Chromium
held the device open and a separate WebUSB claim returned EBUSY. The
operator was asked to disconnect the configurator or use the physical
double-reset to enter UF2. The candidate had not been uploaded and no
BLE slot had been removed at this point.

On retry the WebUSB interface was free. The same receiver entered the
nice!nano UF2 bootloader on USB port 5-4.3. The candidate SHA-256 matched
before upload. After the volume ejected, the receiver enumerated as
28de:1304 and reported serial FXB996026BF27, build `44760696`,
WebUSB protocol 32, Steam mode (0) and saved BLE mask `0x3`.
Both saved BLE slots were still present after the upgrade. The Steam
Controller pairing and host identity tests remain pending.

### Controlled Wave 2 gate

Use a separate RF-paired Steam Controller alongside the measured Steam BLE
controller. Reserve an unused puck HID position by using a receiver with at
least one empty RF pairing slot. Do not remove any saved pairing for this
check.

1. In Steam mode (0), open the configurator pairing window and confirm that
   the measured pad becomes Connected · Bluetooth. Confirm that the live
   RF pad shows Paired · Connected · Wireless.
2. Record the USB enumeration and per-interface bindings. Confirm that Steam
   lists both controllers and that deliberate input from each reaches Steam's
   controller test. Disconnect each in turn and check neutral and intentional
   input from the other route.
3. Switch to Lizard mode (3) and confirm that the BLE pad reconnects from its
   saved slot and still reaches Steam as a Steam Controller. Verify mouse
   and keyboard input from the RF pad and both transport labels.
4. If a link becomes ready but Steam fails to recognize input, record its USB
   descriptor, interfaces, HID binding and Steam enumeration before changing
   the presentation. If the BLE link itself fails, record the configurator
   state and the observable GATT failure instead.

Other USB identities remain outside this tracer. Passing both modes permits
expansion. An observed topology conflict requires the Plan 08-02 decision.

| Mode | Presentation | Physical results |
| --- | --- | --- |
| 0 | Steam puck | USB enumerated. Steam recognized product 1303 and the operator confirmed input. Mixed Steam RF/BLE, live label display and neutral remain pending. |
| 1 | Xbox 360 | Protocol 30 Xbox coexistence passed. Protocol 32 Steam BLE input passed as XInput. XInput is the expected presentation under the revised scope. Mixed Steam RF/BLE and transport labels remain pending. |
| 2 | Switch HORIPAD | Build `c19324fe` (UF2 SHA-256 `14d6eb180d32ba9bf65cb7b9d20bfd2be91a81f73ce606a7036a1bdf12c8f8e1`). Xbox BLE input, Steam BLE input and Steam BLE neutralization passed. No spontaneous drop during either controlled Steam input trial. During the wait between trials both slots recorded count 1, reason `0x13`. A controlled Steam power-off incremented slot 1 to count 2, reason `0x13`. See Wave 6 checkpoint below. |
| 3 | Lizard | Firmware 88ee7d27 exposes mouse and keyboard. Operator confirmed BLE mouse movement. BLE keyboard events were captured on event10. Steam client listing, mixed transports, labels and neutral remain pending. |
| 4 | Switch Pro | Pending |
| 5 | PS5 DualSense | Pending |
| 6 | HID gyro | Pending |
| 7 | PS5 game | Pending |
| 8 | DS4 game | Pending |
| 9 | PS3 | Pending |
| 10 | Original Xbox | Pending |
| 11 | DirectInput | Pending |
| 12 | SInput | Pending |
| 13 | PS5 console authentication | Pending |
| 14 | BLE gamepad | Pending |

Final acceptance also requires both BLE slots and the RF bond store to survive
mode transitions and a physical power cycle without re-pairing.

### Wave 2 resume check (2026-12-07)

Linux sysfs enumerated receiver FXB996026BF27 as USB `28de:1304` at
`5-4.3`. The current session had no USB or input device nodes, so this
enumeration does not establish Steam recognition or controller input.
Pairing, input, and transport-label results in modes 0 and 3 remain pending.

The Steam HOGP, BLE USB mount, Steam RF pairing, and RF batch firmware Node
suites passed, as did the trailing-comment lint. The local `make check`
used clang-format 23.1.5 and reported formatting differences. The project
requires clang-format 18. With the Arduino cache redirected to `/tmp`,
`make build` reached packaging and stopped because `adafruit-nrfutil`
was unavailable. These reruns leave the earlier candidate build record intact.

### Slot 1 pairing attempt

Receiver FXB996026BF27 reported protocol 32, Steam mode, and saved BLE mask
`0x3`. The receiver acknowledged the approved removal of BLE slot 1 and
opened its pairing window. The window expired with slot 1 empty and saved
mask `0x2`. Slot 2 remained saved. Retry with the Steam Controller
advertising for BLE pairing.

The operator indicated the controller was ready before the second attempt.
OpenPuck again confirmed the slot 1 pairing window opened and expired with
saved mask `0x2`. No Bluetooth advertisement was captured because BlueZ
returned `org.bluez.Error.NotReady` for the host scan. The firmware requires
a complete local name of `Steam Controller` for an unpaired Steam pad.
Compare that predicate against a capture of the actual advertisement before
changing it. The device-information model and the OS input device name do
not establish the advertising name.

With the host adapter enabled, an LE scan saw the measured controller at
-52 dBm and BlueZ immediately reconnected it. BlueZ reported the stored name
`Steam Ctrl (BT) FXA9962803A96`. The current advertising name field was not
captured. The host link was disconnected without removing its bond. The
first OpenPuck claim returned EBUSY. On retry the receiver opened slot 1,
then reported expiration again with saved mask `0x2`.

### Advertising-name candidate

An active LE scan discovered the measured pad at a new random address under
the name `Steam Ctrl (BT) FXA9962803A96`. The previous scanner accepted only
`Steam Controller` for Steam. Build `8c65bb46` matches the Bluetooth prefix
and serial suffix in either local-name field and still validates Steam input
against the measured HID profile.

Four BLE and RF Node suites and the trailing-comment lint passed. The Feather
nRF52840 compile used the same local mode-switch changes as the earlier
candidate. The Arduino DFU ZIP recipe was disabled because
`adafruit-nrfutil` was unavailable. The HEX was converted with `gen_uf2.sh`.
The UF2 contains 1,316 validated nRF52840 blocks in the application region.

- `build/phase08-steam-advertising/OpenPuck.ino.uf2`
- SHA-256 `ee7e7ae59e48c9d07dba9ab4f73f47ecc2b3bc405af007f46174d660bd3d0959`

Upload and slot 1 pairing are pending.

The test receiver entered the nice!nano bootloader (239a:00b3) at USB
port 5-4.3 after the operator's physical reset. The mounted NICENANO disk
resolved to that port, and the UF2 checksum matched before copying. The
volume disappeared and FXB996026BF27 re-enumerated as 28de:1304. Chromium
held the WebUSB interface after reboot, so build identifier readback and
slot 1 pairing are pending.

WebUSB readback confirmed build `8c65bb46`, protocol 32, Steam mode, and
saved mask `0x2`. The first pairing window on this build expired with
slot 1 still empty. A host BlueZ query during the attempt listed no connected
devices. Advertising during the OpenPuck window and the receiver-side
connection attempt still need to be correlated before assigning a cause.

Two synchronized windows expired without a named Steam advertisement in
the filtered host scan. The operator confirmed the controller's pairing
indicator. During the next synchronized attempt, an unfiltered LE scan
discovered `Steam Ctrl (BT) FXA9962803A96` at a new random address.
Build `8c65bb46` in Steam mode reported BLE slot 1 state 3, saved mask
`0x3`, and flags `0x7`. These fields confirm the saved slot 1 Steam BLE
connection and preserved slot 2. BlueZ showed no direct host connection
afterward. Steam application recognition, input and coexistence with a
separate RF controller remain pending.

### Steam host identity checkpoint

The operator reported that Steam Settings showed the puck with no assigned
controllers. At the same time WebUSB still reported Steam mode, BLE slot 1
connected, saved mask `0x3`, and flags `0x7`. USB enumerated as
`28de:1304` and Linux bound `usbhid` to interfaces 2–5.

The Steam controller log for the attempt shows interface opens, input on
controller index 0 and `wireless_established`. It also shows controller
HWID and firmware timestamp both zero, rejects `Steam Controller` as a
PCB serial, and reports `Unable to read bond when recording triton pair
bond last used`. The current presentation returns a minimal controller
attribute set and keeps A3 scoped to RF bond records. These results establish
an identity and inventory discrepancy. They do not establish which response
controls the UI listing. Plan 08-02 Task 2 is pending. Compare the native
puck's feature exchanges before choosing a host presentation for BLE.

### Live HID baseline on OpenPuck

With the BLE controller connected, read queries issued through Linux
hidraw confirmed the current on-wire presentation in Steam mode. USB
interface 2 reported connected (`B4` report ID 2, state `02`) and a
zero-filled, 24-byte A3 bond payload. Its report-ID-1 83 reply contained
only the product attribute `1303`; report ID 2 returned the puck's
25-byte attribute payload with product `1304`. Report-ID-1 AE returned
a synthetic unit serial at index 1, the captured BLE firmware string at
index 3, and `Steam Controller` at indices 2, 4 and 5.

Interfaces 3 and 4 returned populated A3 records and disconnected B4
states. Interface 5 returned an empty A3 and a disconnected B4 state.
No bond bytes were retained. This receiver can provide a connected native
RF reference on interfaces 3 or 4 once a controller with a matching saved
pairing is powered on. The RF reference on OpenPuck exposes the controller
responses that the firmware relays, while an original puck is needed for
a stock receiver comparison.

### Live RF reference on the same OpenPuck

With the operator's RF pad powered on, the same receiver reported USB
interface 4 connected (B4 state `02`) and a populated 24-byte A3 record.
The BLE slot was offline and both BLE pairings were still saved. Retrying
HID GET after the expected EPIPE while RF replies were pending yielded
the controller's report-ID-1 identity:

| Query | Live RF reference | Live BLE baseline |
| --- | --- | --- |
| 83 product | `1302` | `1303` |
| 83 capability / boot build / firmware build / HWID / tag 0B | `0 / 68D2F92E / 6AE90BC5 / 4A / 4000` | Absent |
| AE index 1 | `FXA9962803A96` | Receiver-derived serial with BLE suffix |
| AE index 2 | `NA` | `Steam Controller` |
| AE index 3 | `1c979e4f05d6` | `6ae90bc5` |
| AE index 4 | `MXA2G627100CC` | `Steam Controller` |
| AE index 5 | `NA` | `Steam Controller` |
| B4 report ID 2 | `02` | `02` |
| A3 report ID 2 | Populated RF record | Empty RF record |

The RF unit serial matches the serial suffix of the BLE advertising name,
so these are two transports of the same controller. The PCB serial reply
at index 4 was measured on RF. The exact dependency of Steam's Assigned
Controllers UI on A3 remains unverified. No bond bytes were retained.

### Task 2 scope decision and stock receiver comparison

The operator chose to preserve native Steam recognition across all receiver
modes and continue investigating the USB presentation. The stock receiver
comparison remains pending. USB sysfs exposed only the OpenPuck receiver
(`28de:1304`, `FXB996026BF27`) among Valve devices in this session.

With the original Valve puck and its paired Steam Controller available,
record Steam's Assigned Controllers result, collect the USB interface
layout and capture the order of controller and receiver feature queries.
Compare report-ID-1 83 and AE and report-ID-2 B4 and A3 against the OpenPuck
baseline above. Record the A3 payload length and whether a record is
present. Exclude bond bytes from the evidence. Use the comparison to
choose the next USB presentation to test before expanding across modes.
Coexistence testing requires two physical controllers because the measured
RF and BLE identities are from the same unit.

### Stock Valve receiver reference

The original receiver FXB99628043CA enumerated as `28de:1304`, USB
release `0002`. Interfaces 0 and 1 were communications and data.
Interfaces 2–6 were HID, with two endpoints each. Steam opened the five
HID interfaces with its V1 dongle protocol. The Steam UI log recorded
configuration of the RF controller as type 10, product 4866 (`1302`),
serial FXA9962803A96, and firmware build `6AE90BC5`. The Assigned
Controllers panel itself was not inspected.

| Interface | B4 state | A3 length | A3 record |
| --- | --- | --- | --- |
| 2 | 01 | 24 | Empty |
| 3 | 02 | 24 | Present |
| 4 | 01 | 24 | Present |
| 5 | 01 | 24 | Present |
| 6 | 01 | 0 | Absent |

All five reported the same 25-byte receiver 83 attributes (product
`1304`, boot build `68D2F9F2`, firmware build `6AC6869B`, HWID `47`).
On the connected interface, the 30-byte controller 83 response and AE
indices 1–5 matched the live OpenPuck RF reference above. The open HID
interfaces returned EPIPE for controller 83 when disconnected. No A3
bond bytes were retained. No usbmon device was available to verify the
exact order of Steam's USB feature requests.

The reference confirms that an A3 record can be present without a live
controller. It does not isolate A3, controller identity or USB topology
as the cause of the BLE inventory failure. For the next comparison,
capture direct BLE recognition in Steam and contrast it with the dongle
path. Test a separate Steam HID presentation for BLE if the direct path
establishes the corresponding host identity. Keep RF A3 responses tied
to RF records and use a second physical controller for coexistence.

### Direct BLE recognition in Steam

With the Valve receiver unplugged, BlueZ reported FXA9962803A96 paired,
bonded, and connected over LE. The Device Information modalias was
`usb:v28DEp1303d0100`. Linux exposed a Bluetooth UHID device under
`hid-generic` with the correct controller name and a 372-byte report
descriptor (SHA-256
`315a037c849ef9510d222ae520bb18c1b72552d26eb116c91b0750901a5c51fd`),
but its kernel HID ID was `0005:00000000:00000000`. Steam's controller
logs showed the stock RF device closing and contained no subsequent
controller open or configuration for the direct BLE device. The
Settings panel and deliberate input were not observed for this run.

The stock RF log also contains a bond last-used read failure after
successful Steam configuration. That message alone cannot distinguish
the OpenPuck BLE inventory issue from stock behavior. The direct BLE
session did not establish a Steam-recognized native HID presentation.
Use a wired USB reference for the same controller to obtain the
controller-facing descriptors and Steam identity before building the
separate USB presentation.

### Wired USB controller reference

FXA9962803A96 enumerated as a standalone `28de:1302` Steam Controller,
USB release `0404`. Linux bound `hid-steam`. The device exposes one HID
interface with interrupt endpoints `81` IN and `01` OUT, each 64 bytes
with a 1 ms polling interval. The 372-byte HID descriptor has the same
SHA-256 as the direct BLE descriptor above. Controller feature 83 and
AE indices 1–5 matched the live stock RF values. The Steam client
process was running, but no process held the wired hidraw node during
the probe and Steam's controller logs had no new entry for the wired
connection. Settings and input still need an app-level check.

A standalone USB prototype can use this measured device layout. In a
composite USB device the VID/PID applies to the whole device, so adding
an interface to an existing receiver mode cannot independently expose
the standalone controller VID/PID. A standalone result cannot by itself
validate mixed transport or any of the console-facing modes.

### Wired Steam recognition and BLE identity candidate

Steam's UI log recorded configuration of the wired controller as type 10,
product `1302`, serial FXA9962803A96, and firmware build `6AE90BC5`.
It loaded the controller configuration. No deliberate button-input
result was captured in this run.

Candidate `f52e7e6` changes the existing BLE-over-dongle presentation
before testing a different USB topology. It adds the build value to
controller 83 for the firmware already validated over GATT. AE returns
the existing synthetic unit serial, with `NA` for fields unavailable
over BLE. Product `1303`, USB descriptors and A3 RF storage are unchanged.
This isolates the effect of the corrected identity responses.

On a clean checkout, clang-format 18 `make check`, both Steam RF Node
fixtures, and `make uf2` passed. The UF2 is
`/tmp/openpuck08-f52e7e6-uf2/OpenPuck.ino.uf2` (SHA-256
`976836f449c9dfb290d206953d3a7b19378fe5fd9b6266f2aa4e392e2c4cce67`).
Upload and Steam-mode hardware verification are pending.

The checksum-verified UF2 was copied to the NICENANO volume on USB port
5-4.3. The receiver re-enumerated as FXB996026BF27, product `1304`. Its
WebUSB status reported protocol 32, Steam mode, and both saved BLE slots
(`0x3`). The build string was `unknown` in the detached-worktree image.
The saved-controller search moved both slots from waiting to searching.
The first post-flash HID probe found all four interfaces disconnected.
The connected BLE 83 response and Steam input still need verification.

With operator approval, BLE slot 1 was cleared and paired again. The
saved mask changed from `0x3` to `0x2` and returned to `0x3`; slot 2
remained saved throughout. Slot 1 reached connected state 3 and HID
interface 2 reported B4 state `02`. Controller 83 returned product
`1303` and build `6AE90BC5`; AE returned the synthetic serial and
`NA` for indices 2–5. This wire response identifies the candidate
despite the unknown WebUSB build string.

Steam logged wireless establishment and configured controller 0 as
type 10, product 4867 (`1303`), with firmware `6AE90BC5`. Steam loaded
the desktop configuration. Confirm the Settings listing and deliberate
input, then verify coexistence with a separate Steam RF controller,
the transport labels, reconnect, and the alternate mode. Phase
acceptance remains open.

A 12-second passive hidraw capture observed 113 distinct input-field
samples on interface 2. Operator actions and Steam input-test results
were not correlated with those samples.

The operator confirmed the controller worked in Steam's input test in
Steam mode. The follow-up WebUSB read reported protocol 32, mode 0, BLE
slot 1 connected, both BLE slots saved (`0x3`), and transport flags
`0x7`. These values select the Bluetooth label for slot 1 in the
configurator. All four RF live flags were zero, so simultaneous RF/BLE
input and the Wireless label still require a second controller.

### Single-controller bench limitation

The operator has one Steam Controller. Simultaneous Steam RF and Steam
BLE input and the two live labels on physical hardware remain pending
until a second Steam Controller is available. The configurator fixture
covers both live transport flags. Continue with single-controller mode
transitions, Steam BLE reconnect, persistence across a physical power
cycle, and neutral-on-disconnect observations as hardware permits.

### Steam to Lizard transition (2026-12-07)

Before switching, FXB996026BF27 reported protocol 32, mode 0, BLE states
`[3, 7]`, saved mask `0x3`, transport flags `0x7` and no live RF slots.
The normal WebUSB mode switch re-enumerated the receiver as `28de:1304`
with serial `FXB996026BF27L`. USB still exposed six interfaces. The puck
HID report descriptor length increased from 387 to 416 bytes. The next
status read reported mode 3, BLE states `[3, 5]`, saved mask `0x3`
and transport flags `0x7`. Slot 1 reconnected without pairing. Slot 2
remained saved. Steam logged closure of the previous mode's HID devices. At 11:52:56 CET
it logged wireless establishment, firmware `6AE90BC5` and the start of
controller configuration. The Settings listing and deliberate input in
Lizard require operator confirmation. RF bond persistence and physical power-cycle persistence
remain pending.

The current working tree passed `make check` with clang-format 18.1.8
and `make build` for Adafruit Feather nRF52840. The Steam HOGP, Steam RF
pairings, RF batch firmware, BLE USB mount and mode-switch persistence
Node suites passed. Native XInput regressions passed with UBSan. The build
included the existing local mode-switch changes. The compiler reported the
existing assembler warning about the section attributes for
`.data.opk_ramfunc`.

### Lizard input and physical power cycle (2026-12-07)

Steam configured the controller in Lizard as type 10, product 4867
(`1303`), serial `FXB996026BF27B1` and firmware `6AE90BC5`. The operator
confirmed that the buttons worked. WebUSB showed slot 1 connected with
both BLE slots saved and no live RF slots.

The operator physically unplugged and reconnected OpenPuck. The USB
address changed from 35 to 36. Protocol 32 reported Steam mode and the
persist-mode toggle was off, consistent with the one-shot Lizard
selection. Both BLE slots were still saved (`0x3`). RF inventory
reported saved slots 2 and 3 (`0x6`), with neither live. A pre-cycle RF
inventory was unavailable for comparison. Both BLE slots initially
reported reconnecting. The operator reported the Steam Controller had
stayed on, but slot 1 did not reach connected during the initial window
or the first explicit saved-device search.

After the operator turned the controller off and back on, a saved-device
search reached slot 1 state 3 with transport flags `0x7` and saved mask
`0x3`. Steam again configured product `1303`, serial `FXB996026BF27B1`
and firmware `6AE90BC5`. The bond was usable after power loss without
re-pairing. Recovery with the controller continuously powered, live
reconnect of slot 2, and RF inventory comparison across a power cycle
remain open.

### Xbox 360 USB topology and Steam BLE input (2026-12-07)

Before switching from Steam, receiver FXB996026BF27 reported protocol 32,
BLE saved mask `0x3`, slot 1 connected, and RF saved mask `0x6`.
The receiver re-enumerated on the same USB port as `045e:028e`, USB
serial `931DF06D2C3A`. Linux created two XInput event nodes: event9
on interface 0 and event10 on interface 4. In a 24-second capture of
the operator exercising the Steam BLE controller, interface 4
reported axis movement and 22 A press/release pairs. Interface 0
reported no input during that interval.

The Xbox USB configuration had six vendor-class interfaces: XInput
and its auxiliary interfaces plus WebUSB. No puck HID interface was
present. Steam BLE input therefore reaches the host through the selected
Xbox presentation, with no native Steam identity on this topology.
The current driver pins the XInput interfaces and endpoints and leaves
endpoint 7 to WebUSB. The measured result keeps the native-identity
requirement open. The Xbox USB node was readable by the operator's
account but could not be opened for WebUSB control transfers.

The operator left the Xbox controller on and physically replugged
OpenPuck. The device returned to Steam mode at USB address 38.
Before the next explicit search request, protocol 32 reported BLE states
`[5, 3]` and saved mask `0x3`. Slot 2 was already connected without
pairing. RF inventory matched the pre-transition saved mask `0x6`
with no live RF slots. This verifies survival of both saved inventories
over the Steam to Xbox mode transition and subsequent USB power cycle.
Slot 2 input in Xbox mode and simultaneous Steam RF/BLE still need
physical verification.

### Xbox 360 endpoint and identity review

The measured configuration advertises IN endpoints 1 and 2 for the
two XInput routes, 3, 5 and 6 for the accessory descriptors, and 7
for WebUSB. Endpoint 4 is reserved by the fixed XInput layout and
TinyUSB allocation. The driver leaves the accessory endpoints unopened,
but their addresses remain part of the advertised USB configuration.
The nRF52840 has bulk/interrupt IN endpoints 1–7. Endpoint 8 uses the
isochronous hardware. Appending a puck HID interface to this descriptor
requires changing the existing endpoint allocation.

USB assigns VID/PID at device level. A HID interface under the Xbox
device would inherit `045e:028e`. The measured working puck enumerates as
`28de:1304`, and the wired reference enumerates as `28de:1302`. SDL's
Triton driver uses the controller or dongle product identity and, for
the puck, interface positions 2–5. This is evidence for SDL. Steam
client behavior on a custom composite device has not been measured.

A separate USB device address could carry the Valve presentation
independently of the Xbox device. Providing both from one connection
would require a hub and another USB device controller, along with a
report path between them. Enumeration and authentication on the
target consoles would still need validation. The current hardware
provides one USB device controller.

Sources: [Nordic nRF52840 USBD specification](https://docs.nordicsemi.com/r/bundle/ps_nrf52840/page/usbd.html)
and [SDL Triton driver](https://github.com/libsdl-org/SDL/blob/main/src/joystick/hidapi/SDL_hidapi_steam_triton.c).

The Steam HOGP, Steam RF pairings, RF batch firmware and BLE USB mount
Node suites passed on this resume.


### Revised presentation scope

The operator requires native Steam identity exclusively in Steam mode.
All controllers in alternate modes follow the selected USB presentation.
The measured Xbox result already matches the selected output mapping.
The earlier Lizard Steam recognition belongs to the previous firmware.
For the revised Lizard candidate, verify a keyboard and mouse for both
transports, media keys where configured, neutral on disconnect, and no
native Steam controller entry. Verify native Steam input after returning
to mode 0.

The build, clang-format 18.1.8 check and four Node regression suites
passed. Parsing both report descriptors confirmed that the Steam descriptor
matches the previous firmware and Lizard exposes only mouse, keyboard and
consumer-control reports. The Lizard USB VID/PID is retained for existing
WebUSB discovery. Hardware verification remains pending.

### Revised Lizard image ready for UF2 bootloader

Commit `88ee7d2` built in a clean detached worktree with embedded build
identifier `88ee7d27`. The candidate is
`/tmp/openpuck08-lizard-uf2/OpenPuck.ino.uf2` with SHA-256
`351e6f940e54e9c961da0cfb96f816c75dda9f3c9168cbd042fe3518b3a48d9f`.
All 1,314 UF2 blocks target the application range below the RF journal
and use board family `0xADA52840`.

Before the bootloader request, FXB996026BF27 reported Steam mode,
protocol 32, both BLE slots connected, BLE saved mask `0x3`, and RF
saved mask `0x6`. The WebUSB UF2 request rebooted the device from USB
address 38 to 39. It returned as the Steam puck and no NICENANO volume
appeared. The candidate awaits a physical double-reset before upload.

### Revised Lizard BLE input (2026-12-07)

On firmware `88ee7d27`, USB serial `FXB996026BF27L` exposed the Lizard
mouse and keyboard HID interfaces as Linux `event9` and `event10`.
During the operator's BLE-controller action, the keyboard interface
reported key codes 106, 108, 28, 105 and 103. The operator noted that
the controller action interrupted the active session. This correlates
the Lizard keyboard output with the BLE controller action while Steam RF
was idle. USB identifies the presentation as the Lizard puck; this run
did not independently check Steam's controller list.

The operator confirmed mouse movement from the BLE controller in Lizard.

### HORIPAD Steam BLE disconnect

After switching the receiver to HORIPAD, the operator reported that the
Steam Controller BLE began blinking and powered off while the Xbox
controller stayed connected. After the operator turned Steam BLE back on,
the configurator reported slot 1 Connected. Before controlled input could
be captured, the Steam Controller again blinked and powered off. The
HORIPAD device remained enumerated as 0F0D:0092 with one gamepad interface.
The cause of the BLE disconnect is unknown. Steam BLE input in HORIPAD is
not verified and this hardware row remains open.

With Steam BLE powered off, the operator moved the Xbox BLE stick and
pressed A during a 15-second capture. The HORIPAD gamepad interface
reported axis events and five BTN_SOUTH press events. This verifies the
selected HORIPAD mapping for Xbox BLE in this mode.

### Wave 6 disconnect diagnostics checkpoint

The diagnostic candidate is commit `c19324fe`. Clang-format 18.1.8,
`make check`, the native disconnect-log test with warnings as errors,
all 41 Steam RF pairing/configurator tests, and `make uf2` passed on the
clean candidate. The firmware uses 339,260 bytes of flash and 58,848
bytes of RAM. All 1,329 UF2 blocks target the application range below the
RF journal.

- UF2: `/tmp/openpuck-wave6.2f6pQM/build/openpuck/OpenPuck.ino.uf2`
- SHA-256: `14d6eb180d32ba9bf65cb7b9d20bfd2be91a81f73ce606a7036a1bdf12c8f8e1`
- Verified WebUSB build identifier: `c19324fe`
- Upload: the operator entered the nice!nano bootloader (`239a:00b3`)
  on USB port `5-4.3`. The UF2 hash and the mounted volume's USB path
  matched before copying. The final host `fsync` returned an I/O error,
  then receiver `FXB996026BF27` enumerated in Steam mode (`28de:1304`).
  WebUSB confirmed build `c19324fe`, protocol 33, both BLE slots saved
  (mask `0x3`), and a zero disconnect count in both slots.
- Row 2: the second mode-switch attempt enumerated HORIPAD
  (`0f0d:0092`) with one gamepad interface. The live USB and input
  device nodes require host access for the capture. Steam BLE input,
  neutralization and disconnect reasons are pending.
- On HORIPAD, the diagnostic request returned protocol 33, both saved
  slots and zero counts before the pads were turned on. A saved-device
  search reported Xbox BLE connected in slot 2 after 1.06 seconds.
  WebUSB then returned a pipe error and HORIPAD re-enumerated with two
  gamepad interfaces. Device-node access must be renewed after
  re-enumeration. Slot 1 was still searching at the last successful read.
- The operator performed the Xbox-only input trial on the HORIPAD
  candidate at USB address 7. The address stayed stable during the
  capture. Linux `event17` recorded 84 key events and 1,997 axis events,
  confirming host input from Xbox BLE. The other interface reported no
  axis events. Steam BLE input and its disconnect reason remain pending.
  Raw local capture: `build/phase08-bench/capture.dRroDp/`.
- The first Steam-only input trial ran at port `5-4.1`, USB address 17,
  on build `c19324fe`. At the first read, both BLE slots reported
  Connected and count zero. No disconnect status change was observed
  over the 25-second polling window. The address stayed at 17.
  HORIPAD interface 2 (`event264`) recorded 63 key events and 2,348
  axis events during the Steam-only trial. This confirms Steam BLE
  input on the host. A second trial and disconnect neutralization
  remain pending. Raw local capture: `build/phase08-bench/capture.wp0dlH/`.
- The operator reported that both controllers disconnected during
  the wait between trials. With both reconnected, the second capture
  began with count 1 and reason `0x13` on each slot. The installed S140
  headers identify `0x13` as Remote User Terminated Connection. The
  records do not establish the controller-side trigger or whether the
  earlier disconnects happened together. No new disconnect occurred
  during the second capture. The third HORIPAD interface (`event18`)
  reported 38 key events and 3,423 axis events while the Xbox pad
  remained untouched. USB address 14 was stable. Raw local capture:
  `build/phase08-bench/capture.cgRNVJ/`. The neutralization trial followed on the same USB address.
- Controlled Steam BLE power-off passed. The two stick axes changed
  from their last held values (243 and 226) to 128 in the same host
  report at Unix time 1796718450.726608. The next diagnostic observation
  at 1796718450.848 showed slot 1 waiting, count 2, reason `0x13`.
  Xbox BLE remained connected at count 1, and USB address 14 stayed
  stable. Raw local capture: `build/phase08-bench/capture.Dda20r/`.
- Mixed Steam RF/BLE labels (rows 0, 1 and 3): pending a second Steam
  Controller. The last bench inventory had one Steam Controller.

The extension uses the existing WebUSB length header and advertises a
capability bit. Existing protocol 32 and 33 builds without the bit do not
receive the request.

### Steam HID capacity with four saved RF bonds

Status: pending physical verification in 08-07 Task 3. Use four Steam
RF controllers and a Steam BLE controller on a Steam host. Record the
saved bond inventory before and after the test. Connect all four RF
controllers and confirm that a connected native Steam BLE controller
waits for a Steam HID position. Turn off one RF incumbent and confirm
that Steam recognizes the BLE controller. Reconnect the RF controller
and confirm that it waits without interrupting BLE input. Turn off
another RF incumbent and confirm that the waiting RF controller takes
that position. Verify releases, controller identity, controller-directed
commands, and unchanged bond records. Firmware and panel checks do not
establish the Steam client's behavior during this transition.
