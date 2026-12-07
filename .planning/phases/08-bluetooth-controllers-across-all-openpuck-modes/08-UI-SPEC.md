# Phase 08 UI contract

Use the existing OpenPuck configurator sections and control styles. The connected receiver's capability determines whether BLE pairing controls are available. Legacy firmware retains the existing mode-14 pairing panel. Keep connection status, pairing progress, saved state and available actions in the existing per-device rows.

Use `Wireless` for Steam RF and `Bluetooth` for BLE beside each connected Steam Controller, in every OpenPuck mode that presents the configurator, and not in clean PlayStation modes 7, 8, 9 and 13 (chord-labels-webusb; narrowing recorded in REQUIREMENTS.md BLE-03). Use fresh receiver status for the label. Remove the active transport label on disconnection or when changing receivers. Keep saved pairing rows identifiable even while offline.

Preserve row focus through polling, use text for status, and keep the existing keyboard order and confirmation behavior. Disable unavailable actions while a pairing operation is pending. Exercise receiver swaps, mixed live transports, legacy payloads and in-place updates with the configurator fixture. Check the same interactions in Chromium with the receiver attached.
