#pragma once

#include "controllers.h"

enum class BlePairStatus : uint8_t {
	Idle,
	Active,
	Expired,
	Ready,
	Error,
	Reconnecting,
	Paused,
	Waiting,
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
	BlePairStatus slotStatus[2];
	uint8_t saved;
	uint8_t steamLive;
	bool scanning;
};

bool bleOwnsRadio();
bool blePairingAvailable();
bool bleInputConnected(int input);
int bleFirstInput();
const uint8_t *bleSteamInputReport(int input);
struct PuckInput;
void puckInputReport45(const PuckInput &in, uint8_t (&report)[46]);
void bleInputReport45(int input, uint8_t (&report)[46]);
void bleBegin();
void bleTask();
BlePairInfo blePairInfo();
void bleSearchSaved();
void bleStartPairing(uint8_t slot);
bool bleForget(uint8_t slot);
void bleSetPaused(uint8_t slot, bool paused);
