# Plan 05-02 shared-radio bench checkpoint

Tracer commit `70d53aa`. `make check` passed with clang-format 18.1.8.
The application build passed on Adafruit nRF52 1.7.0 using
`adafruit:nrf52:feather52840:softdevice=s140v6`. The app-only image is
`build/openpuck-05-02-shared-radio.uf2` and covers flash addresses
`0x26000` through `0x743ff`. The bench receiver that was verified in
Plan 05-01 reports nice!nano and S140 6.1.1. The UF2 bootloader
confirmed the same board and S140 version before deployment. The receiver
returned as the Steam puck and reported build `70d53aa1` on Linux
`7.2.11-arch1-1`. The first diagnostic requests succeeded but showed
zero saved Steam bonds and zero transmitted polls. Those reads do not
provide a Steam link baseline.

## Radio ownership

- Shared mode requests an S140 grant at normal priority with the crystal
  already running. A poll uses a 2,200 µs grant for the 1,200 µs receive
  window. TX-only beacons use 1,000 µs and relays use 1,400 µs.
- RADIO and TIMER0 are accessed only in the priority-zero START callback.
  TIMER0 starts at grant entry. The callback stops the exchange 200 µs
  before the grant ends and bounds the cleanup wait. The tracer uses no
  PPI channels, direct CLOCK writes or application NVIC configuration.
  RTC0, the SoftDevice's interrupt lines and its PPI channels stay under
  S140 control.
- The firmware loop processes the captured reply, queues USB input, and
  runs haptics, WebUSB and persistence after the callback returns.
  Standalone Steam mode handles new Steam pairing. Shared mode uses the
  first responding saved Steam slot and does not run the direct-radio pairing,
  diagnostics, channel sweep, channel handoff or radio reset paths.
- Bluefruit 0.21 owns the SoC event queue. A rejected request and a
  request that ends without START are counted together as denials.

[Nordic S140 radio timeslot API](https://docs.nordicsemi.com/r/bundle/sds_s140/page/sds/s1xx/concurrent_multiprotocol_tsl_api/radio_tsl_api.html)
[Nordic S140 hardware peripherals](https://docs.nordicsemi.com/r/bundle/sds_s140/page/sds/s1xx/sd_resource_reqs/hw_block_interrupt_vector.html)

## Comparison

Use the same Steam bond and firmware in standalone Steam and BLE modes.
The local bench script `python3 build/logs/05-02-bench.py sample` takes a
15-second sample of the live Steam slot. Use `--slot N` to select an
explicit slot. The firmware exposes the counters via WebUSB command
`[0x29, slot]` and returns them as five little-endian uint32 values
after the `[0xAF, 21, slot]` header. Bit 7 of the requested slot resets
the counters after reporting them.

| Mode | Transmitted Steam polls | Missing replies | Longest poll gap (µs) | Grant denials | Grant budget faults |
| --- | ---: | ---: | ---: | ---: | ---: |
| Standalone Steam, 15 s | 3,768 | 28 | 6,307 | N/A | N/A |
| One connected BLE pad and Steam, 25 s | 1,227 | 0 | 90,023 | 2,208 | 0 |
| BLE scanning with Steam link live, 20 s | 1,921 | 0 | 67,991 | 1,424 | 0 |
| Tuned scan with Steam link live, 12 s | 1,954 | 91 | 27,038 | 285 | 0 |
| Tuned coexistence, 25 s | 4,912 | 1,029 | 16,387 | 0 | 0 |

The checkpoint also requires independent Linux input from both pads.
Phase completion and the second BLE slot depend on this checkpoint.

## Steam slot acquisition follow-up

With the receiver reconnected, Linux saw a host-Bluetooth Xbox gamepad
and OpenPuck in Steam mode. After switching OpenPuck to BLE mode, Linux
enumerated both OpenPuck gamepad interfaces. The BLE-mode USB serial
reported three saved Steam bonds. The user observed that the Steam pad
dropped when switching modes. Build `70d53aa` polled only the first saved
slot, so an earlier inactive bond could hide the active controller.

Commit `996b2f6` probes all saved slots until one replies and then
services that slot. `make check` and the S140 6.1.1 Feather build passed.
The revised app-only image is `build/openpuck-05-02-active-steam-bond.uf2`.
All 1,253 application blocks matched the mounted bootloader readback.
The receiver booted as a Steam puck after a physical replug and then
enumerated both OpenPuck gamepad interfaces in BLE mode. A 35-second
capture observed no input events on either interface. Chromium still
held the WebUSB interface, so firmware link status and poll counters
could not be read during that capture.

After opening a new pairing window, the configurator reported
`Controller connected` for the Xbox pad. The user confirmed that the
Steam pad still did not connect during that BLE session. The
coexistence checkpoint remains blocked on Steam RF. The next bench
read needs per-slot poll counts and grant counters while the Xbox
link remains active.

With Chromium closed, WebUSB verified build `996b2f6d`, BLE pairing
status Ready, three saved Steam bonds and no live Steam slots. Across a
10-second sample there were 2,449 unsuccessful grant attempts, zero
Steam poll transmissions across all slots and zero budget faults.
That build combined session and request errors with accepted requests
that did not reach START in a single counter.

The next diagnostic build increases the earliest-start timeout from
1,600 to 5,000 µs, leaving the exchange and cleanup limits unchanged.
Its 0xAF frame starts with the same five values and appends the
S140 session-open result, last request result and accepted requests
without START as three little-endian uint32 values.

Build `1ad1ca87` passed `make check` and the selected board build, then
booted on the bench receiver. In BLE mode before pairing, S140 session
open and request both returned success. The trace showed 115 transmitted
polls and 115 missing replies on each of the three saved slots, with a
maximum per-slot poll gap of about 20.2 ms during acquisition. There
were no denials, accepted requests without START, or budget faults.
A standalone Steam trace in the same bench session also showed no
replies on any saved slot, so a baseline with a live Steam pad and a
coexistence sample with both controllers are still pending.

With the Steam pad powered on and the Xbox pairing window opened over
WebUSB, the config frame confirmed Xbox Ready and Steam slot 1 live.
A 25-second connected sample recorded 1,227 Steam polls, zero missing
replies, a maximum gap of 90,023 µs, 2,208 accepted requests that did
not reach START and zero grant budget faults. Linux captured 109 Steam
RF input events and zero Xbox events over a 35-second capture.
Controller input on both streams still needs verification.

With the same Steam pad and firmware in standalone mode, slot 1 stayed
live during a 15-second sample. The receiver transmitted 3,768 polls
with 28 missing replies and a maximum gap of 6,307 µs. With Xbox
connected, Steam ran at about 49 polls/s versus about 251 polls/s
standalone. The 90 ms connected coexistence gap is about 14 times the
standalone maximum.

With the Xbox pad off, BLE scan status stayed Active and Steam slot 1
remained live throughout the 20-second scan measurement. It received
1,921 replies to 1,921 transmitted polls, with a 67,991 µs maximum
gap, 1,424 accepted requests without START and zero budget faults.

The follow-up scheduler trial holds HFCLK using the S140 clock API and
uses a timeslot request without per-grant crystal-startup allowance
only after S140 reports the crystal is running. It also changes the
scan interval and window from 100/50 ms to 50/10 ms to reduce
uninterrupted periods of scan activity.

Build `13696837` passed the format and lint checks and the selected
board build. With Steam slot 1 live and Xbox off, a 12-second active
scan produced 1,954 polls, 91 missing replies, a 27,038 µs maximum
gap, 285 accepted requests without START and no grant budget faults.
This reduced the maximum gap from 68 ms to 27 ms during scanning.

With both controllers connected on build `13696837`, a 25-second
sample produced 4,912 Steam polls, 1,029 missing replies, and a
16,387 µs maximum gap. S140 open and request returned success. No
request ended without START and no grant budget faults occurred.
A separate simultaneous 35-second Linux evdev capture logged 1,082
Steam RF events and 511 Xbox BLE events on different USB interfaces.
The trace is about 196 polls/s and 155 replies/s, compared with about
251 polls/s and 249 replies/s in the standalone sample. The user could not
assess input continuity during the sample. The hardware checkpoint
remains open with the higher Steam reply-loss rate unresolved.

## Shared-radio checkpoint result

The user confirmed that both controllers responded smoothly when used
together and that Steam remained smooth when the Xbox was turned off
and BLE scanning resumed. The measured Steam reply-loss increase
remains recorded above. The observed input and zero budget faults
allowed the plan to proceed on the shared radio.

## Two BLE slots

Commit `0a046d0d` passed clang-format 18.1.8, trailing-comment lint,
the configurator JavaScript syntax check, and the Feather build with
Adafruit nRF52 1.7.0 and S140 6.1.1. The application-only
`build/openpuck-05-02-dual-ble.uf2` covers addresses `0x26000` through
`0x74cff`. The nice!nano bootloader confirmed the target and SoftDevice.
After deployment, the receiver reported build `0a046d0d` on Linux
`7.2.11-arch1-1`. The Steam RF link was live in standalone mode and
BLE mode. In BLE mode Linux exposed three distinct joystick event nodes,
the original Xbox bond loaded in slot 1, and all three Steam bonds
were still present. Slot 2 was empty. Concurrent input, neutralization,
physical power cycles and bond deletion still require the bench check.

The original Xbox reconnected automatically. The second Xbox paired
into slot 2 while slot 1 stayed connected. A 60-second Linux capture
recorded 5,630 Steam RF events, 2,001 Xbox slot 1 events and 1,478 Xbox
slot 2 events on separate evdev devices.

A 30-minute capture (14:20:39 to 14:50:39 CET) recorded 25,477 Steam RF
events, 5,109 Xbox slot 1 events and 5,557 Xbox slot 2 events. All 61
status samples showed both Xbox links and Steam slot 1 live, with all
three Steam bonds and both BLE bonds saved. The live Steam slot sent
349,211 polls, with 76,043 unanswered (21.8%). Across the session four
additional requests ended without START and no grant budget faults
were reported. Sampling every 30 seconds establishes the state at each
sample. The trace has no continuous link-state event stream.

For each controller, an evdev trace showed the held left trigger at
1,023, a single transition to zero on power-off, and fresh trigger
input after powering it back on. The other interfaces did not emit
trigger transitions during those power-off intervals. All three
wireless links reconnected without pairing across three physical
USB replug cycles (USB device numbers 87, 88 and 89, with power-on
reset reported for each). The receiver was temporarily set to
persist BLE mode for those cycles.

Chromium's configurator confirmed each slot-specific Forget action.
After removing Xbox BLE 1, the USB status showed slot 1 empty, slot 2
connected and the Steam controller live. The user confirmed Xbox BLE 2
and Steam reconnected without pairing before slot 1 was paired again.
For the opposite case, WebUSB verified slot 2 empty, slot 1 connected
and Steam live both before and after a receiver reboot.

For the reciprocal test, Steam slot 0 was saved to a private backup
and confirmed inactive in standalone Steam mode before removing it.
With two Steam records remaining, the receiver rebooted into BLE and
showed both Xbox links connected and Steam slot 1 still live. The
original Steam inventory was restored and matched the full export
byte for byte. The original boot-mode setting was also restored.

The user restored Xbox BLE 2 using Pair and a normal controller
power-on. Holding the controller pairing button was unnecessary in
this instance. The final USB status showed both Xbox slots connected,
all three Steam bonds present and Steam slot 1 live.
