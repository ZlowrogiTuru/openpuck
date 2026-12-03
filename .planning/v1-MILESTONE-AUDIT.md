---
milestone: v1
audited: 2026-12-03T06:28:51Z
status: tech_debt
scores:
  requirements: 6/6
  phases: 5/5
  integration: 4/4
  flows: 5/5
gaps:
  requirements: []
  integration: []
  flows: []
tech_debt:
  - phase: "03"
    items:
      - "The archived reference trace lacks confirmed controller firmware and a fresh adapter replug observation."
  - phase: "05"
    items:
      - "Steam RF recorded 21.8% unanswered polls during the 30-minute three-controller run."
---

# OpenPuck v1 milestone audit

**Verdict:** All requirements are satisfied and all phases have passing verification. The cross-phase review found all four handoffs wired and no broken runtime flow. The deferred hardware evidence and measured Steam RF poll loss remain for tech debt review.

GSD returned no active milestone version. This report uses v1 from the requirements heading and phases 1–5 from the roadmap. Phase 999.1 remains in the backlog. Nyquist discovery was skipped because the verify hook is inactive.

## Requirements

| Requirement | Phase | Traceability | Summary | Verification | Audit |
|---|---|---|---|---|---|
| PAIR-01 | 1 | Complete, checkbox reconciled | 01-01 | Passed, Chromium read and synthetic recovery cases | Satisfied |
| PAIR-02 | 1 | Complete, checkbox reconciled | 01-01 | Passed, host input after physical reconnects | Satisfied |
| COMP-01 | 2 | Complete, checked | 02-SUMMARY | Passed, feasibility note reviewed against both roadmap criteria | Satisfied |
| BLE-01 | 5 | Complete, checked | 05-01 | Passed, Xbox 1914 input including Share | Satisfied |
| BLE-02 | 5 | Complete, checked | 05-02 | Passed, three independent inputs and isolated neutralization | Satisfied |
| BLE-03 | 5 | Complete, checked | 05-02 | Passed, three physical power cycles and independent bond removal | Satisfied |

The [Phase 2 feasibility note](../docs/XBOX_ELITE_FEASIBILITY.md) covers Xbox Elite models 1698 and 1797, their wireless transports, cited constraints, and pending hardware checks.

## Phases

| Phase | Audit result | Evidence |
|---|---|---|
| 1 | Passed | [Pairing migration verification](milestones/v1-phases/01-reliable-pairing-migration/01-VERIFICATION.md) |
| 2 | Passed | [Xbox Elite feasibility verification](milestones/v1-phases/02-xbox-elite-feasibility/02-VERIFICATION.md) |
| 3 | Passed | [Receiver replacement feasibility verification](milestones/v1-phases/03-xbox-wireless-receiver-replacement/03-VERIFICATION.md) |
| 4 | Passed | [Receiver design and BLE feasibility verification](milestones/v1-phases/04-replacement-receiver-designs-and-openpuck-bluetooth/04-VERIFICATION.md) |
| 5 | Passed | [BLE prototype verification](milestones/v1-phases/05-prototyp-trybu-ble-w-openpuck-dla-kontrolera-xbox-series-x-s/05-VERIFICATION.md) |

## Integration

| Handoff | Requirements | Verified connection |
|---|---|---|
| 1 → 5 | PAIR-01, PAIR-02, BLE-03 | Configurator retains the migration flow and Steam bond persistence. BLE peer keys have separate storage and removal commands. |
| 2 → 3 | COMP-01 | Receiver feasibility consumes the Xbox transport and USB findings. |
| 3 → 4 | — | Receiver design comparison uses the Linux adapter trace and retains the parts limit below 60 PLN. |
| 4 → 5 | BLE-01, BLE-02, BLE-03 | The selected boot-time BLE prototype uses HOGP, separate USB interfaces, saved peers and bounded Steam RF grants. |

## End-to-end flows

| Flow | Evidence |
|---|---|
| Read Valve pairings | Chromium bench read plus browser failure and timeout fixtures. |
| Copy and reconnect | Save acknowledgment gates reboot. Physical reconnect restored host input with the original puck disconnected. |
| Enable BLE and pair | Browser mode and pair commands reach the firmware. Xbox Share reaches Linux as `BTN_START`. |
| Use three controllers | Separate evdev devices received input. Link loss neutralized the affected input independently. |
| Reconnect and manage bonds | All three links returned after USB replug. Each BLE Forget operation and the reciprocal Steam removal preserved unrelated bonds. |

The integration checker traced current source and used recorded bench evidence. Firmware and configurator source matched Phase 5 bench commit `0a046d0`. No new hardware run was performed.

## Deferred evidence and follow-up

- Phase 3 found no Xbox Wireless design that passed the radio and cost gates. Its conditional prototype checks therefore never ran. Phase 4 selected BLE for the Phase 5 prototype.
- A follow-up USB attach on 2026-12-03 enumerated the Microsoft adapter as `045e:02fe`. Linux bound `mt76x2u`, logged three MCU response errors during initialization, and registered network interface `wlp42s0f3u1`. Controller input and recovery across a deliberate unplug/replug cycle remain untested.
- The Phase 5 coexistence run recorded 21.8% unanswered Steam polls, zero radio grant budget faults, and three live links in all 61 status samples.
- After the bench run, the user confirmed Xbox Accessories reported firmware `5.23.6.0` on both model 1914 controllers. A photo documents the reading on one controller.
- A follow-up on OpenPuck build `0.9.1` sampled Steam slot 1 for 25 seconds per mode. With both Xbox BLE links active, 911 of 4,919 polls went unanswered (18.5%) and the longest poll gap was 16,937 µs. In standalone Steam mode, 64 of 6,299 went unanswered (1.0%) and the longest gap was 6,207 µs. The BLE sample showed zero grant denials, requests without START, and budget faults. BLE mode was restored after the comparison.
- With one Xbox pad connected and the other saved slot reconnecting, 872 of 3,766 transmitted Steam polls went unanswered (23.2%) over 25 seconds. The longest gap was 31,919 µs. Another 734 radio requests ended without START, with zero grant budget faults. This measures a connected pad alongside reconnect scanning.
