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
  first saved Steam slot and does not run the direct-radio pairing,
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
| Standalone Steam | Pending | Pending | Pending | N/A | N/A |
| One connected BLE pad and Steam | Pending | Pending | Pending | Pending | Pending |
| BLE scanning with Steam input | Pending | Pending | Pending | Pending | Pending |

The checkpoint also requires independent Linux input from both pads.
Phase completion and the second BLE slot depend on this checkpoint.
