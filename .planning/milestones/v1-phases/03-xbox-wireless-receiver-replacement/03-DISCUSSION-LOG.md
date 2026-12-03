# Phase 3 — Xbox Wireless receiver replacement discussion

**Date:** 2026-12-01  
**Areas discussed:** Hardware and symptoms, wireless transport, receiver hardware and budget, prototype acceptance

This log records the alternatives considered. Phase decisions appear in `03-CONTEXT.md`.

| Area | Options discussed | User's selection |
| --- | --- | --- |
| Controller | Original Elite, Elite Series 2, Xbox One S, or Xbox Series X\|S | The pad has a battery cover, textured grips, USB-C and a Share button. These indicate Series X\|S model 1914, pending confirmation. |
| Adapter failure | Initial connection failure, drops in play, or USB disappearance and replugging | All three. Linux detected the adapter as `045e:02fe`. |
| Wireless transport | BLE with USB output, Xbox Wireless with USB output, or compare both | Xbox Wireless. Bluetooth is needed for a second device. |
| Receiver hardware | Built-in radio, add a radio, or change boards | Prefer a built-in solution. An extra radio or a different board is allowed if the parts cost is below the 60 PLN replacement price. |
| Steam Controller | Simultaneous operation, a separate mode, or a separate receiver | A separate OpenPuck mode is sufficient. Simultaneous operation would be ideal. |
| Prototype acceptance | Basic Linux input, Linux with rumble, or Linux and Windows | Basic Linux input and reliable reconnect. Rumble and Windows can wait. |

The user approved saving the phase context after reviewing the decisions.
