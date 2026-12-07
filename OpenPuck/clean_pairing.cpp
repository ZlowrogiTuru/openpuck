#include "clean_pairing.h"
#include "mode_ble.h"
#include "status_led.h"
#include "triton.h"

namespace
{
PairingHold holds[INPUT_SLOTS];
uint32_t lastRfInput[NSLOT];
bool requested;
int pairingSlot = -1;
}

void pairingChordInput(int input, bool held, uint32_t now)
{
	if (input < NSLOT) {
		// A gap longer than the RF link timeout breaks a continuous hold.
		if (now - lastRfInput[input] >= 300)
			holds[input].update(false, now);
		lastRfInput[input] = now;
	}
	requested |= holds[input].update(held, now);
}

void pairingChordTask()
{
	if (requested) {
		requested = false;
		bleSearchSaved();
		const auto info = blePairInfo();
		if (info.slotStatus[0] != BlePairStatus::Active &&
		    info.slotStatus[1] != BlePairStatus::Active) {
			const int slot = (info.saved & 1) == 0 ? 0 :
					 (info.saved & 2) == 0 ? 1 :
								 -1;
			if (slot < 0) {
				ledPairing(PairingLed::Full);
			} else {
				bleStartPairing(slot);
				if (blePairInfo().slotStatus[slot] ==
				    BlePairStatus::Active) {
					pairingSlot = slot;
					ledPairing(PairingLed::Open);
				}
			}
		}
	}
	if (pairingSlot < 0)
		return;
	const auto info = blePairInfo();
	const auto status = info.slotStatus[pairingSlot];
	if (status == BlePairStatus::Active)
		return;
	ledPairing(status == BlePairStatus::Ready &&
				   (info.saved & (1u << pairingSlot)) ?
			   PairingLed::Paired :
			   PairingLed::Off);
	pairingSlot = -1;
}
