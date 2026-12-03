# Roadmap: OpenPuck

## Milestones

- ✅ **v1** completed Phases 1–5. [Archived roadmap](milestones/v1-ROADMAP.md)
- 🚧 **v1.1 Usuwanie pojedynczych parowań** covers Phase 6.

## v1.1 — Usuwanie pojedynczych parowań

Phase 6 promotes backlog item 999.1 and delivers individual Steam RF pairing removal on a connected OpenPuck through the WebUSB configurator.

## Phases

- [ ] **Phase 6: Clear individual pairing slots** - Confirm removal of one saved Steam RF pairing and reuse its slot.

## Phase Details

### Phase 6: Clear individual pairing slots

**Goal**: Users can free a selected Steam RF slot from the WebUSB configurator and reuse it while preserving other pairings and receiver settings.
**Depends on**: Nothing
**Requirements**: PAIR-03, PAIR-04, PAIR-05, PAIR-06
**Success Criteria**:

1. The configurator identifies all four physical Steam RF slots on the connected OpenPuck and shows the correct occupied and free positions, including occupied slots for offline controllers.
2. The user can confirm removal of the selected occupied slot. Canceling preserves all saved pairings and receiver settings.
3. When the receiver replies, the configurator shows the selected slot as free only after the receiver confirms that it saved the deletion. A failed save leaves the slot occupied.
4. If the reply is lost, a fresh read of the connected receiver resolves the slot's status. The configurator shows it as free only if that read confirms it is empty.
5. After a physical OpenPuck power cycle, the deleted slot is still free, retained Steam pairings keep their original slots and reconnect, and saved Xbox BLE pairings and receiver settings persist. In a hardware check with an original puck, OpenPuck, and a Steam Controller, users can refill the freed slot through pairing or pairing transfer.

**Plans:** 1/2 plans executed
**Wave 1**
- [x] 06-01-PLAN.md — Add Steam RF slot removal and verify persistence, reconnect recovery, and reuse.

**Wave 2** *(blocked on Wave 1 completion)*
- [ ] 06-02-PLAN.md — Preserve Steam RF row focus through inventory polling (G-6-1).
**UI hint**: yes

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 6. Clear individual pairing slots | 1/1 | In Progress | - |
