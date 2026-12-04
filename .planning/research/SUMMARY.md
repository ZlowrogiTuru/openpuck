# OpenPuck milestone research

## Pairing transfer and power-cycle reconnect

- The configurator reads the original puck through WebHID. `readOfficialBonds()` awaits the chooser, interface open, feature report send and receive, and interface close without an application deadline. Per-interface rejections are swallowed. A pending promise or an ignored rejection are plausible explanations to investigate for the symptom at `Read pairings`. See [the read path](../../docs/index.html#L1847).
- The destination is handled separately through WebUSB. The firmware stages imported records in memory, then calls `saveBonds()` and reboots. The browser reports success when it has sent the commit command. The firmware has no persistence confirmation in that flow. See [the import handler](../../OpenPuck/webusb_config.cpp#L948).
- `saveBonds()` removes the previous file and ignores write results. `loadBonds()` marks a slot as used before checking that the full record was read. These are persistence risks visible in the code. Their role in the reported reconnect failure is unverified. See [bond storage](../../OpenPuck/bonds.cpp#L21).
- Reproduce the read stall with the original puck and identify the first operation that fails or stays pending. Separately compare the destination's pairing state after import and after removing and restoring power, with the original puck unplugged for the reconnect check. Verify that the controller reconnects and sends input without pairing again.

## Xbox Elite feasibility

- The current receiver implements Steam Controller RF. The Xbox mode presents a USB controller to the host. Adding wireless Xbox Elite input requires a receiver-side transport.
- Microsoft lists Xbox Wireless and Bluetooth for Elite Series 2 and documents BLE support after a firmware update. Nordic documents BLE support on the nRF52840. A BLE receiver for an updated Series 2 is a plausible direction inferred from those sources. The remaining questions are whether the target controller exposes the expected input reports and whether OpenPuck can schedule BLE and Steam Controller RF on its radio within the timing requirements. See [Xbox Series 2 connectivity](https://www.xbox.com/en-US/accessories/controllers/elite-wireless-controller-series-2), [Microsoft's BLE firmware announcement](https://news.xbox.com/en-us/2021/09/08/xbox-controller-firmware-update-rolling-out-to-insiders-starting-today/), and [Nordic's nRF52840 specification](https://docs.nordicsemi.com/r/bundle/ps_nrf52840/page/keyfeatures_html5.html).
- The user's Elite model and firmware version are unknown. Treat the original Elite as a separate case and verify its transport from model-specific evidence. Compatibility with Microsoft's Xbox Wireless protocol remains unverified on OpenPuck hardware. Shared use of the 2.4 GHz band supplies no evidence of protocol interoperability.

## Milestone implications

Prioritize a bounded, diagnosable pairing read and a hardware-verified reconnect after power loss. Document Xbox Elite feasibility by model and firmware version, with evidence and open questions. This research was based on source inspection and vendor documentation. Hardware reproduction and protocol testing remain pending.
