// Static wired Xbox 360 personality; one route each for Steam RF and Xbox BLE.
#pragma once
#include "controllers.h"
#include <stdint.h>

class XboxController : public IController {
    public:
	void begin() override;
	void onReport45(int slot, const uint8_t *rep, bool fresh,
			uint8_t bodyTlen) override;
	void onBleReport(const BlePadReport *report) override;
	void task() override;
	bool dynamicMount() const override
	{
		return false;
	}
	void usbIdentity() override;
};
extern XboxController g_xboxCtl;
