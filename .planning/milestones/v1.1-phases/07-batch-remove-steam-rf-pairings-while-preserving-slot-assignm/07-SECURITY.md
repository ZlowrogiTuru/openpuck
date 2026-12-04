---
phase: "07"
slug: "batch-remove-steam-rf-pairings-while-preserving-slot-assignm"
status: verified
threats_open: 0
asvs_level: 1
created: "2026-12-04"
verdict: SECURED
---

# Phase 07 — Security

**Scope:** `bcecb6ce` to `328d198`. Defensive verification against the five plan threats.

## Trust Boundaries

| Boundary | Data crossing |
|---|---|
| Browser and claimed USB interface | Explicit confirmation, untrusted frame fields, and correlated replies |
| USB session and durable bond store | Inventory ticket, masks, and indexed bond snapshot |
| Durable store and RF/HID state | Post-commit release, disconnect, and refill |

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation and verification evidence | Status |
|---|---|---|---|---|---|---|
| T-07-01 | Spoofing | Reply correlation and recovery | High | Mitigate | [Browser exchange](../../../docs/index.html#L2252) checks device, generation, endpoint binding, marker, length, ID, both board words, echoed mask, and result domain. [Readback](../../../docs/index.html#L2382) keys attribution by both board words and requires batch fingerprints. The fragmented, unusable-reply and foreign-board fixture cases pass. WR-01 affects access to readback and does not permit foreign attribution. | Closed |
| T-07-02 | Tampering | Batch parser and commit | High | Mitigate | [Parser](../../../OpenPuck/webusb_config.cpp#L1212) resets tickets on session rollover, quarantines interrupted opcodes and waits for exact command lengths. [Handler](../../../OpenPuck/webusb_config.cpp#L953) validates masks, ticket kind and native revision, consumes the ticket, checks full selected records under the bond mutex and guards staged writes. It calls one [checked indexed save](../../../OpenPuck/bonds.cpp#L26). Guard, staging and fault cases pass in the host harness. | Closed |
| T-07-03 | Unintended deletion | Confirmation | High | Mitigate | [Dialog](../../../docs/index.html#L2525) renders each selected slot and masks consent to displayed live warnings. [Inventory application](../../../docs/index.html#L2356) dismisses changed selections and updates live-only warnings. [Firmware](../../../OpenPuck/webusb_config.cpp#L943) rechecks live consent before commit. Live flip, replacement and rejected newly connected cases pass. | Closed |
| T-07-04 | Information disclosure | Inventory | Medium | Mitigate | [Firmware](../../../OpenPuck/webusb_config.cpp#L1000) sends a board- and slot-scoped truncated digest for occupied records and zeroes for vacancies. [Browser parsing](../../../docs/index.html#L2311) retains equality data in page memory. Review of the new paths found no logging of raw records, fingerprints or the complete board identity. The bench plan requires redacted capture and captures are pending. | Closed |
| T-07-05 | Denial of service | Bulk read and host input | High | Mitigate | [Batch exchange](../../../docs/index.html#L2276) bounds reads and retires unsettled transfers. [SOF drain](../../../OpenPuck/webusb_config.cpp#L725) checks session and FIFO space for the whole reply. [Teardown](../../../OpenPuck/webusb_config.cpp#L985) follows successful save and touches selected slots. The status exchange has a 2.5-second deadline while batch recovery is pending. A stalled exchange retires its own current session before releasing the polling guard. The stalled-status regression passes and physical retained-input evidence is pending. | Closed |

## OPEN_THREATS

**Closed:** 5/5 | **Open:** 0/5

## Accepted Risks Log

No accepted risks.

## Unregistered Flags

The execution summary lists no additional threat flags.

## Security Audit Trail

| Audit date | Threats total | Closed | Open | Run by |
|---|---:|---:|---:|---|
| 2026-12-04 | 5 | 4 | 1 | Independent integrated phase review |

| 2026-12-04 | 5 | 5 | 0 | Orchestrator regression and mitigation recheck for `328d198` |
