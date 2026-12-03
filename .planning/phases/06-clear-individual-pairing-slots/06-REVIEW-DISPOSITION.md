# Phase 06 Code Review Disposition

| Finding | Severity | Disposition | Source |
|---------|----------|-------------|--------|
| CR-01 | critical | fixed | `e514fac` saves native snapshots before publication, blocks management while the outcome is unsettled and keeps the prior live state on failure. The host regression exercised the failed-save path and the inventory/export gates. |
| WR-01 | warning | fixed | `3a2ce66` retires the stuck reader and attempts reopening once. The inventory stays Unavailable until a reconnect or fresh authorization. The fixture stalls the read until close. |
| WR-02 | warning | fixed | `3a2ce66` queues a follow-up device scan for an attach received during a probe. The fixture attaches the intended board after the first candidate list is captured. |
| WR-03 | warning | fixed | `e514fac` holds native replacement until the old HID release drains or 100 ms elapses. The host regression exercised report order, shared traffic, timeout and empty-slot refill. Live hardware UAT remains pending. |
| WR-04 | warning | fixed | `3a2ce66` checks the commit transfer and labels the restore unverified. The dialog instructs the user to verify after restart and explains how to retry the staged restore or discard the staged pairings by repowering. |
