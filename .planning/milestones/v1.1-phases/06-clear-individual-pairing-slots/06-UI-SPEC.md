---
phase: "06"
slug: "clear-individual-pairing-slots"
status: draft
shadcn_initialized: false
preset: none
created: "2026-12-03"
---

# Phase 6 — UI Design Contract

The Controller tab in `docs/index.html` gains a **Steam RF pairings** card immediately after **USB mode**. This contract applies PAIR-03 through PAIR-06 and decisions D-01 through D-04 from `06-CONTEXT.md`.

## Design System

| Property | Value |
|---|---|
| Tool | none |
| Preset | Not applicable |
| Component library | None. Reuse the configurator's inline CSS and native HTML controls. |
| Icon library | None |
| Font | `-apple-system, Segoe UI, Roboto, sans-serif` |

Use the existing card, note, pill, button and danger button styles. The phase requires no images, illustrations, icons or generated assets.

## Layout and Interaction

- Render a semantic list of exactly four rows in physical slot order. Use the visible names **Steam RF slot 1** through **Steam RF slot 4**. Place the status after the name and the action at the trailing edge. Let the status and action wrap below the label when space is constrained. At 320 CSS px, keep every label and action readable without horizontal scrolling.
- Show an enabled **Remove pairing** button only for a currently verified occupied slot when no removal is in progress. Give each button an accessible name that starts with its visible label and includes the physical slot, such as “Remove pairing from Steam RF slot 3.”
- Open a labeled modal confirmation with **Keep pairing** focused first. Both buttons have visible keyboard focus. Keep pairing and Escape dismiss without sending a command and return focus to the originating button. On a confirmed removal, if the button becomes unavailable, move focus to the corresponding slot row. Keep the dialog within the viewport and allow its content and buttons to wrap.
- Use a persistent polite live region for card-level progress and result text. Announce state changes once. Keep the affected slot distinguishable while a removal is in progress or its outcome is unconfirmed.
- After a removal request, disable the card’s removal actions until confirmation, a verified determination that the slot remains occupied, or a terminal failure. A saved-deletion acknowledgment can establish **Free**. If the reply is lost, read back from the same receiver. If it disconnects, keep the outcome unconfirmed and automatically read again when the same receiver reconnects. A different receiver can populate its own card and cannot resolve the earlier operation.
- Render all four rows while a supported receiver’s slots are loading, with **Checking…** until each state is established. Show **Unavailable** when a slot state cannot be established. With no connected receiver, use the existing Connect surface. If a removal is unconfirmed after disconnect, surface its reconnect instruction near that control while the card is hidden. Keep the card off the ReversePuck panel.

The four physical slot labels and their adjacent states form the card’s focal point. Keep the row actions visually secondary. In the confirmation, the heading and slot number establish the focal point, and **Remove pairing** is the sole danger-styled action.

## Spacing Scale

| Token | Value | Usage |
|---|---|---|
| xs | 4px | Gap from dialog title to message |
| sm | 8px | Slot status and button gaps, wrap spacing |
| md | 16px | Card rhythm and vertical inset, gap before dialog actions |
| lg | 24px | Confirmation dialog padding |
| xl | 32px | Available for layout gaps |
| 2xl | 48px | Available for major section breaks |
| 3xl | 64px | Available for page-level spacing |

Keep inherited geometry on `.card`, `.card h2`, `.pill`, and `button`. New slot rows use the `sm` token for vertical padding and internal gaps.

## Typography

| Role | Size | Weight | Line Height |
|---|---|---|---|
| Slot state and card feedback | 12px | 600 for status pills, 400 for feedback | 1.5 |
| Card heading | 13px | 600 | 1.5 |
| Slot labels | 14px | 600 | 1.5 |
| Buttons and dialog body | 14px | 400, with 600 for danger buttons | 1.5 |
| Dialog heading | 16px | 600 | 1.2 |

Use semibold slot labels as row anchors, regular card feedback as supporting copy, and the larger semibold dialog heading to lead the confirmation.

## Color

The proportions describe visual emphasis across the configurator.

| Role | Value | Usage |
|---|---|---|
| Dominant (60%) | `--bg` `#11131a` | Page background |
| Secondary (30%) | `--card` `#1b1f2b` | Card and dialog surfaces |
| Accent (10%) | `--acc` `#5bd6a0` | Connected slot pill text on `#143626` |
| Destructive | `#ff9bb0` on `#3a1420` | Confirmed removal action in the dialog, using `button.danger` |
| Text | `--fg` `#e7ecf3`, `--mut` `#8a93a6` | Body text and secondary labels |

Accent reserved for the **Paired · Connected** pill. Use neutral styling for **Paired · Offline**, **Free**, **Checking…** and **Unavailable**. Use explicit status text in every state. Preserve the configurator’s blue control hover border and a visible focus outline.

## Copywriting Contract

Replace `{slot}` with the visible physical slot number.

| Element | Copy |
|---|---|
| Card heading | Steam RF pairings |
| Slot label | Steam RF slot {slot} |
| Slot states | Free · Paired · Offline · Paired · Connected · Checking… · Unavailable (render one of **Free**, **Paired · Offline**, **Paired · Connected**, **Checking…**, or **Unavailable**) |
| Primary CTA | Remove pairing |
| Confirmation heading | Remove pairing from Steam RF slot {slot}? |
| Confirmation body, connected | The controller is connected. Removing its pairing will disconnect it. To use it again, pair it or transfer its pairing. |
| Confirmation body, offline | The controller is offline. To use it again, pair it or transfer its pairing. |
| Confirmation buttons | Keep pairing, Remove pairing |
| Empty state heading | No saved Steam RF pairings |
| Empty state body | Pair a Steam Controller or use Backup & clone to transfer a pairing. |
| Reading | Reading Steam RF slots… |
| Reading failed | Couldn’t read the Steam RF slots. Reconnect OpenPuck to try again. |
| Unsupported firmware | Update OpenPuck firmware to manage Steam RF pairings. |
| Removal pending | Removing pairing from Steam RF slot {slot}… |
| Verification pending | Checking whether the pairing was removed from Steam RF slot {slot}… |
| Unconfirmed after disconnect or unsuccessful readback | Removal from Steam RF slot {slot} is unconfirmed. Reconnect the same OpenPuck to check the slot. |
| Saved removal failed or fresh read still shows occupied | Steam RF slot {slot} still has a pairing. Check the slot and try again. |
| Saved removal verified | Steam RF slot {slot} is free. |

Show the empty state copy below the four **Free** rows only after verifying that all four slots are empty.

## Registry Safety

The card uses local CSS and native HTML. Registry vetting is inapplicable.

## Checker Sign-Off

- [x] Dimension 1 Copywriting
- [x] Dimension 2 Visuals
- [x] Dimension 3 Color
- [x] Dimension 4 Typography
- [x] Dimension 5 Spacing
- [x] Dimension 6 Registry Safety
- [x] Dimension 7 Inventory Provenance

**Approval:** verified by the UI checker (7/7)

## UI Considerations

| Element | Consideration | Verified behavior |
|---|---|---|
| Steam RF slot list | Empty, populated, and zero/one/many | The list shows four rows in physical slot order for zero, one, or multiple saved pairings. The empty-state copy appears only when all four rows are verified free. |
| Steam RF slot list | Loading, error, and partial data | Unverified slots show Checking… while reading and Unavailable if the read cannot establish their state. Verified rows retain their current device data. |
| Steam RF slot list | Overflow | Labels, status, and controls wrap within the card at narrow viewport widths. |
| Remove pairing control | Loading and error | A removal in progress disables the card's removal actions. Failure feedback preserves the occupied state when the save fails or readback confirms the pairing remains. |
| Remove pairing control | Long text | Button labels remain visible as the row wraps within the card. |
| Confirmation dialog | Long text and overflow | The dialog stays within the viewport and wraps its message and actions. Focus starts on Keep pairing, and Escape dismisses without sending a command. |
| Progress and result messages | Loading and error | The live region announces pending and terminal states. A disconnect before verification keeps the result unconfirmed, and reconnecting the same receiver starts a fresh read automatically. |
| Progress and result messages | Long text and overflow | Status text wraps in its container, including the reconnect instruction shown near Connect. |
