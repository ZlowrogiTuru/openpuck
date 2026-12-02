#pragma once

#include "controllers.h"

enum class BlePairStatus : uint8_t {
	Idle,
	Active,
	Expired,
	Ready,
	Error,
	Reconnecting,
};

extern IController &g_bleCtl;

struct BlePairInfo {
	BlePairStatus status;
	uint8_t reportId;
	uint8_t reportSize;
	uint16_t mapHandle;
	uint16_t inputHandle;
	uint16_t referenceHandle;
	uint16_t cccdHandle;
	uint16_t mapSize;
	uint16_t offsets[19];
};

void bleBegin();
BlePairInfo blePairInfo();
void bleStartPairing();
