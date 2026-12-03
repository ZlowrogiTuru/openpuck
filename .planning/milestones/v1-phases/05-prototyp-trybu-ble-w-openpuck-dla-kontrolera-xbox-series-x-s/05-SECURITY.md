---
phase: 05-prototyp-trybu-ble-w-openpuck-dla-kontrolera-xbox-series-x-s
status: secured
asvs_level: 1
threats_open: 0
register_authored_at_plan_time: true
---

# Phase 5 security assessment

| Threat | Mitigation and verification |
| --- | --- |
| T-05-01 | A bounded, explicit pairing window admits a new Xbox candidate. Reconnect uses the saved identity or IRK, requires an encrypted connection and checks the assigned identity before accepting input. Physical reconnects and slot-specific clearing passed. |
| T-05-02 | The HID parser checks report map length, report ID, size and field offsets. GATT notifications are scoped to the current connection and subscribed value handle. WebUSB checks command lengths and BLE slot bounds. |
| T-05-03 | Shared mode touches RADIO and TIMER0 inside S140 grants, with bounded cleanup. Measured alongside two BLE links for 30 minutes with zero grant budget faults. Steam RF missed 21.8% of polls in that window. All sampled link states were live. |
| T-05-04 | BLE forget uses the selected central bond path and serializes state transitions with the BLE event handler. It clears that input queue and sets a neutral report. Steam uses a separate store. Hardware checks covered both deletion directions and restoration of the test Steam entry. |

[Bench evidence](05-02-BENCH.md)
