---
phase: 07-batch-remove-steam-rf-pairings-while-preserving-slot-assignm
reviewed: 2026-12-04T06:30:41Z
depth: standard
files_reviewed: 4
files_reviewed_list:
  - OpenPuck/webusb_config.cpp
  - docs/index.html
  - tests/steam-rf-batch-firmware.test.cjs
  - tests/steam-rf-pairings.test.cjs
findings:
  critical: 0
  warning: 2
  info: 0
  total: 2
  necessity: 0
status: issues_found
---

# Phase 07: Code Review Report

**Reviewed:** 2026-12-04T06:30:41Z
**Depth:** standard
**Files Reviewed:** 4
**Status:** issues_found

## Summary

Reviewed the integrated diff from `bcecb6ce` to `7444dce18985fd39e3be531c75b563e0653285c6`. The indexed commit and firmware guards are covered by the host suite. Two recovery issues remain in the browser.

## Narrative Findings (AI reviewer)

### Warnings

#### WR-01: Retry check skips the chooser when only a foreign receiver is authorized

**File:** [docs/index.html:1395](../../../docs/index.html#L1395)

**Issue:** After receiver A has an unconfirmed removal, receiver B can be the only authorized receiver. With B active, the scan skips B and returns early at line 1406. With B disconnected from the page but available to the browser, the fallback at line 1408 can reopen B. In both paths, Retry check never offers the chooser for A. The existing chooser test empties the authorized list immediately before retry ([test](../../../tests/steam-rf-pairings.test.cjs#L674)). A temporary extension of the production fixture kept B authorized and active, supplied A as the picker result, and observed zero picker calls.

**Fix:** In `autoConnect`, distinguish a pending entry resolved by this scan from a receiver merely opened or restored. On an explicit retry that cannot access any matching receiver, make the existing chooser reachable even when foreign devices are authorized. Preserve the active receiver until the user picks a device. If asynchronous probing can outlast browser user activation, expose a direct chooser action on the unresolved notice. Keep automatic scans picker-free. Extend the chooser test with a retained authorized B and assert read-only traffic and that only A settles its entry.

#### WR-02: An outstanding status read can defer explicit recovery indefinitely

**File:** [docs/index.html:1374](../../../docs/index.html#L1374)

**Issue:** A recovery/fallback open restarts ordinary polling at [line 1337](../../../docs/index.html#L1337) even when a batch remains pending. The regular status poll owns `inflight` ([line 1842](../../../docs/index.html#L1842)) and uses a bulk read without a deadline ([line 1492](../../../docs/index.html#L1492)). If that read stays outstanding, Retry check remains enabled but `autoConnect` only reschedules every 250 ms. Neither the batch exchange deadline nor its interface retirement logic can run before the busy flags clear. This path was established by source tracing.

**Fix:** Bound the ordinary status exchange when a batch is pending, including the status write and read. On timeout, retire only its captured current receiver/generation before clearing the shared-reader flags and allowing readback to proceed. Preserve pending entries and route the follow-up through the existing read-only recovery path. Add a regression with a never-settling status read after fallback and assert bounded retirement, reachable retry, and zero removal writes.
