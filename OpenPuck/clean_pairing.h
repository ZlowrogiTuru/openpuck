#pragma once

#include <stdint.h>

class PairingHold {
    public:
	bool update(bool held, uint32_t now)
	{
		if (!held) {
			tracking = false;
			return false;
		}
		if (!tracking) {
			tracking = true;
			reported = false;
			started = now;
		}
		if (reported || now - started < holdMs)
			return false;
		reported = true;
		return true;
	}

    private:
	// A deliberate hold keeps ordinary gameplay presses from starting a scan.
	static constexpr uint32_t holdMs = 1500;
	uint32_t started = 0;
	bool tracking = false;
	bool reported = false;
};

void pairingChordInput(int input, bool held, uint32_t now);
void pairingChordTask();
