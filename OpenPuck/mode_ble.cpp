#include "mode_ble.h"

#include <Adafruit_TinyUSB.h>
#include <bluefruit.h>
#include <InternalFileSystem.h>

using Adafruit_LittleFS_Namespace::File;
using Adafruit_LittleFS_Namespace::FILE_O_READ;

#include "ble_disconnect_log.h"
#include "ble_hogp.h"
#include "clean_pairing.h"
#include "config.h"
#include "gamepad_util.h"
#include "radio.h"
#include "triton.h"
#include "usb_tx.h"

namespace
{
constexpr uint32_t pairWindowMs = 30000;
constexpr uint32_t reconnectWindowMs = 60000;
constexpr uint16_t pairingTriggerThreshold = 768;
constexpr uint16_t xboxSelect = 1u << 6; // View in the decoded Xbox report

bool xboxPairingHeld(const BlePadReport &report)
{
	return (report.buttons & xboxSelect) &&
	       report.triggers[0] >= pairingTriggerThreshold &&
	       report.triggers[1] >= pairingTriggerThreshold;
}
constexpr uint16_t hidService = 0x1812;
constexpr uint16_t reportMapUuid = 0x2A4B;
constexpr uint16_t reportUuid = 0x2A4D;
constexpr uint16_t reportRefUuid = 0x2908;
constexpr uint16_t protocolModeUuid = 0x2A4E;
constexpr uint16_t cccdUuid = 0x2902;
constexpr uint16_t attMtu = 64;

// Share is the twelfth button on USB, independent of the Xbox button.
constexpr uint8_t usbReportMap[] = {
	0x05, 0x01, 0x09, 0x05, 0xA1, 0x01, 0x09, 0x30, 0x09, 0x31, 0x09, 0x33,
	0x09, 0x34, 0x15, 0x00, 0x27, 0xFF, 0xFF, 0x00, 0x00, 0x75, 0x10, 0x95,
	0x04, 0x81, 0x02, 0x09, 0x32, 0x09, 0x35, 0x26, 0xFF, 0x03, 0x95, 0x02,
	0x81, 0x02, 0x05, 0x09, 0x19, 0x01, 0x29, 0x0C, 0x25, 0x01, 0x75, 0x01,
	0x95, 0x0C, 0x81, 0x02, 0x95, 0x04, 0x81, 0x03, 0x05, 0x01, 0x09, 0x39,
	0x15, 0x01, 0x25, 0x08, 0x75, 0x08, 0x95, 0x01, 0x81, 0x42, 0xC0,
};

enum class Step : uint8_t {
	None,
	Security,
	Mtu,
	Service,
	Characteristics,
	Map,
	ProtocolMode,
	DeviceInfo,
	DeviceIdentity,
	PnpId,
	Firmware,
	Descriptors,
	Reference,
	Subscribe,
	Input,
};

struct ReportCharacteristic {
	uint16_t value;
	uint16_t start;
	uint16_t end;
	uint16_t reference;
	uint16_t cccd;
};

constexpr uint8_t padCount = BLE_INPUT_SLOTS;
constexpr uint8_t noPad = padCount;
static_assert(padCount == BleDisconnectLog::slotCount);
BleDisconnectLog disconnectLog;
constexpr char slotFile[] = "/ble-slots";
constexpr char slotTemp[] = "/ble-slots.tmp";

struct Pad {
	Adafruit_USBD_HID usb;
	BlePairStatus status = BlePairStatus::Idle;
	uint16_t link = BLE_CONN_HANDLE_INVALID;
	uint32_t setupDeadline;
	ble_gap_id_key_t peer = {};
	bool selected = false;
	Step step = Step::None;
	uint16_t serviceEnd, mapHandle, mapLength, inputHandle;
	uint16_t protocolModeHandle, deviceInfoEnd, pnpHandle, firmwareHandle;
	uint8_t mapBytes[512];
	ReportCharacteristic reports[8];
	uint8_t reportCount, reportIndex;
	BlePadLayout layout;
	BlePadReport latest = BLE_PAD_NEUTRAL;
	uint8_t steamReport[STEAM_BLE_INPUT_SIZE + 1];
	bool steam = false;
	bool inputPending = false;
	bool neutralPending = true;
};

Pad pads[padCount];
volatile bool inputConnected[padCount];
bool steamInput[padCount];
uint8_t steamInputReports[padCount][STEAM_BLE_INPUT_SIZE + 1];
Adafruit_USBD_HID usbSteam;
BlePadReport steamReport = BLE_PAD_NEUTRAL;
bool steamPending;
bool steamNeutralPending = true;
bool initialized;
bool radioOwned;
StaticSemaphore_t mutexStorage;
SemaphoreHandle_t mutex;
uint8_t dialing = noPad;
bool dialPaused;
uint8_t pairing = noPad;
uint32_t deadline;
bool reconnectWindow;
uint32_t reconnectDeadline;
ble_gap_addr_t candidate;

class BleLock {
    public:
	explicit BleLock(TickType_t wait = portMAX_DELAY)
		: held(xSemaphoreTake(mutex, wait) == pdTRUE)
	{
	}
	~BleLock()
	{
		if (held)
			xSemaphoreGive(mutex);
	}
	explicit operator bool() const
	{
		return held;
	}

    private:
	bool held;
};

struct SavedSlot {
	uint8_t used;
	ble_gap_addr_t address;
};

bool saveSlots()
{
	SavedSlot slots[padCount] = {};
	for (uint8_t i = 0; i < padCount; i++) {
		slots[i].used = pads[i].selected;
		slots[i].address = pads[i].peer.id_addr_info;
	}
	InternalFS._lockFS();
	auto *fs = InternalFS._getFS();
	lfs_file_t file;
	int err = lfs_file_open(fs, &file, slotTemp,
				LFS_O_WRONLY | LFS_O_CREAT | LFS_O_TRUNC);
	if (!err) {
		const auto written =
			lfs_file_write(fs, &file, slots, sizeof slots);
		const int closed = lfs_file_close(fs, &file);
		err = written == sizeof slots ? closed : LFS_ERR_IO;
		if (!err)
			err = lfs_rename(fs, slotTemp, slotFile);
	}
	InternalFS._unlockFS();
	return err == 0;
}

void keyPath(char *path, size_t size, const ble_gap_addr_t &address)
{
	const auto *a = address.addr;
	snprintf(path, size, BOND_DIR_CNTR "/%02X%02X%02X%02X%02X%02X", a[0],
		 a[1], a[2], a[3], a[4], a[5]);
}

bool samePeer(const ble_gap_addr_t &a, const ble_gap_addr_t &b)
{
	return a.addr_type == b.addr_type &&
	       memcmp(a.addr, b.addr, sizeof(a.addr)) == 0;
}

bool readKey(File &file, bond_keys_t &keys)
{
	return file && file.read() == sizeof keys &&
	       file.read(&keys, sizeof keys) == sizeof keys;
}

void loadSlots()
{
	SavedSlot slots[padCount];
	File saved(slotFile, FILE_O_READ, InternalFS);
	if (saved) {
		if (saved.read(slots, sizeof slots) != sizeof slots)
			return;
		for (uint8_t i = 0; i < padCount; i++) {
			if (slots[i].used != 1)
				continue;
			char path[sizeof BOND_DIR_CNTR + 13];
			keyPath(path, sizeof path, slots[i].address);
			File file(path, FILE_O_READ, InternalFS);
			bond_keys_t keys;
			if (readKey(file, keys) &&
			    samePeer(keys.peer_id.id_addr_info,
				     slots[i].address)) {
				pads[i].peer = keys.peer_id;
				pads[i].selected = true;
			}
		}
	} else {
		// The single-pad firmware stored only the Bluefruit central key.
		File dir(BOND_DIR_CNTR, FILE_O_READ, InternalFS);
		for (auto &pad : pads) {
			while (File file = dir.openNextFile(FILE_O_READ)) {
				bond_keys_t keys;
				if (readKey(file, keys)) {
					pad.peer = keys.peer_id;
					pad.selected = true;
					break;
				}
			}
		}
		saveSlots();
	}
	for (auto &pad : pads)
		if (pad.selected)
			pad.status = BlePairStatus::Reconnecting;
}

void fail(Pad &pad)
{
	pad.step = Step::None;
	pad.status = BlePairStatus::Error;
	if (pad.link != BLE_CONN_HANDLE_INVALID)
		sd_ble_gap_disconnect(
			pad.link, BLE_HCI_REMOTE_USER_TERMINATED_CONNECTION);
}

void startReconnectWindow()
{
	reconnectDeadline = millis() + reconnectWindowMs;
	reconnectWindow = true;
}

bool reconnectWindowOpen(uint32_t now)
{
	return reconnectWindow && int32_t(now - reconnectDeadline) < 0;
}

bool matches(Pad &pad, ble_gap_addr_t address)
{
	return pad.selected &&
	       (samePeer(pad.peer.id_addr_info, address) ||
		(address.addr_type ==
			 BLE_GAP_ADDR_TYPE_RANDOM_PRIVATE_RESOLVABLE &&
		 Bluefruit.Security.resolveAddress(&address,
						   &pad.peer.id_info)));
}

bool linkSetupInProgress()
{
	for (const auto &pad : pads)
		if (pad.link != BLE_CONN_HANDLE_INVALID &&
		    pad.step != Step::Input)
			return true;
	return false;
}

void scanReport(const ble_gap_evt_adv_report_t *adv)
{
	if (dialing != noPad)
		return;
	if (linkSetupInProgress()) {
		Bluefruit.Scanner.resume();
		return;
	}
	bool supportedName = false;
	for (uint16_t pos = 0; pos < adv->data.len;) {
		const uint8_t n = adv->data.p_data[pos++];
		if (!n || n > adv->data.len - pos)
			break;
		const uint8_t type = adv->data.p_data[pos];
		const uint8_t *data = adv->data.p_data + pos + 1;
		if (type == BLE_GAP_AD_TYPE_COMPLETE_LOCAL_NAME ||
		    type == BLE_GAP_AD_TYPE_SHORT_LOCAL_NAME)
			supportedName |= blePadMatchName(data, n - 1);
		pos += n;
	}
	const uint32_t now = millis();
	const bool pairingOpen = pairing != noPad &&
				 int32_t(now - deadline) < 0;
	uint8_t target = supportedName && pairingOpen ? pairing : noPad;
	for (uint8_t i = 0; i < padCount; i++) {
		auto &pad = pads[i];
		if (!matches(pad, adv->peer_addr))
			continue;
		const bool reconnect = reconnectWindowOpen(now) &&
				       pad.link == BLE_CONN_HANDLE_INVALID &&
				       pad.status ==
					       BlePairStatus::Reconnecting;
		target = reconnect ? i : noPad;
		break;
	}
	if (target == noPad) {
		Bluefruit.Scanner.resume();
		return;
	}
	// The wrapper otherwise keeps its running flag set on a failed dial.
	Bluefruit.Scanner.stop();
	if (Bluefruit.Central.connect(adv)) {
		candidate = adv->peer_addr;
		dialing = target;
		dialPaused = false;
	}
}

uint32_t discoverReports(Pad &pad)
{
	while (pad.reportIndex < pad.reportCount) {
		const auto &report = pad.reports[pad.reportIndex];
		if (report.start <= report.end) {
			pad.step = Step::Descriptors;
			const ble_gattc_handle_range_t range = { report.start,
								 report.end };
			return sd_ble_gattc_descriptors_discover(pad.link,
								 &range);
		}
		pad.reportIndex++;
	}
	return NRF_ERROR_NOT_FOUND;
}

uint32_t discoverHid(Pad &pad)
{
	const ble_uuid_t uuid = { hidService, BLE_UUID_TYPE_BLE };
	pad.step = Step::Service;
	return sd_ble_gattc_primary_services_discover(pad.link, 1, &uuid);
}

BlePadReport steamMappedReport(const uint8_t *raw)
{
	constexpr uint32_t buttons[] = {
		TB_A,	 TB_B,	  TB_X,	    TB_Y,  TB_LB, TB_RB,
		TB_MENU, TB_VIEW, TB_STEAM, TB_L3, TB_R3, TB_QAM,
	};
	const uint32_t pressed = btnsOf(raw);
	BlePadReport mapped = BLE_PAD_NEUTRAL;
	for (unsigned i = 0; i < sizeof buttons / sizeof buttons[0]; i++)
		if (pressed & buttons[i])
			mapped.buttons |= 1u << i;
	mapped.axes[0] = 32768 + s16off(raw, 8);
	mapped.axes[1] = 32768 - s16off(raw, 10) - (s16off(raw, 10) == -32768);
	mapped.axes[2] = 32768 + s16off(raw, 12);
	mapped.axes[3] = 32768 - s16off(raw, 14) - (s16off(raw, 14) == -32768);
	mapped.triggers[0] = trigU8(u16off(raw, 4)) * 1023u / 255u;
	mapped.triggers[1] = trigU8(u16off(raw, 6)) * 1023u / 255u;
	mapped.hat = (psHatNibble(pressed) + 1) % 9;
	return mapped;
}

uint32_t gattEvent(Pad &pad, const ble_gattc_evt_t &evt, uint16_t id)
{
	if (id == BLE_GATTC_EVT_HVX && pad.step != Step::Input)
		return NRF_SUCCESS;
	if (id == BLE_GATTC_EVT_EXCHANGE_MTU_RSP)
		return pad.step == Step::Mtu ? discoverHid(pad) : NRF_SUCCESS;
	const bool ok = evt.gatt_status == BLE_GATT_STATUS_SUCCESS;
	switch (pad.step) {
	case Step::Service: {
		if (id != BLE_GATTC_EVT_PRIM_SRVC_DISC_RSP || !ok ||
		    !evt.params.prim_srvc_disc_rsp.count)
			break;
		const auto &service = evt.params.prim_srvc_disc_rsp.services[0];
		pad.serviceEnd = service.handle_range.end_handle;
		pad.step = Step::Characteristics;
		return sd_ble_gattc_characteristics_discover(
			pad.link, &service.handle_range);
	}
	case Step::Characteristics: {
		if (id != BLE_GATTC_EVT_CHAR_DISC_RSP)
			break;
		if (ok) {
			const auto &response = evt.params.char_disc_rsp;
			if (!response.count)
				break;
			for (uint16_t i = 0; i < response.count; i++) {
				const auto &chr = response.chars[i];
				if (pad.reportCount &&
				    pad.reports[pad.reportCount - 1].end ==
					    pad.serviceEnd)
					pad.reports[pad.reportCount - 1].end =
						chr.handle_decl - 1;
				if (chr.uuid.uuid == reportMapUuid)
					pad.mapHandle = chr.handle_value;
				else if (chr.uuid.uuid == protocolModeUuid)
					pad.protocolModeHandle =
						chr.handle_value;
				if (chr.uuid.uuid == reportUuid &&
				    chr.char_props.notify) {
					if (pad.reportCount ==
					    sizeof(pad.reports) /
						    sizeof(pad.reports[0]))
						return NRF_ERROR_DATA_SIZE;
					pad.reports[pad.reportCount++] = {
						chr.handle_value,
						uint16_t(chr.handle_value + 1),
						pad.serviceEnd, 0, 0
					};
				}
			}
			const uint16_t last =
				response.chars[response.count - 1].handle_value;
			if (last < pad.serviceEnd) {
				const ble_gattc_handle_range_t range = {
					uint16_t(last + 1), pad.serviceEnd
				};
				return sd_ble_gattc_characteristics_discover(
					pad.link, &range);
			}
		} else if (evt.gatt_status !=
			   BLE_GATT_STATUS_ATTERR_ATTRIBUTE_NOT_FOUND) {
			break;
		}
		if (!pad.mapHandle || !pad.reportCount)
			break;
		pad.step = Step::Map;
		return sd_ble_gattc_read(pad.link, pad.mapHandle, 0);
	}
	case Step::Map: {
		if (id != BLE_GATTC_EVT_READ_RSP)
			break;
		if (ok) {
			const auto &rsp = evt.params.read_rsp;
			if (rsp.handle != pad.mapHandle ||
			    rsp.offset != pad.mapLength ||
			    rsp.len > sizeof(pad.mapBytes) - pad.mapLength)
				break;
			memcpy(pad.mapBytes + pad.mapLength, rsp.data, rsp.len);
			pad.mapLength += rsp.len;
			const uint16_t peerMtu =
				Bluefruit.Connection(pad.link)->getMtu();
			const uint16_t mtu = peerMtu < attMtu ? peerMtu :
								attMtu;
			if (rsp.len == mtu - 1)
				return sd_ble_gattc_read(
					pad.link, pad.mapHandle, pad.mapLength);
		} else if (evt.gatt_status !=
			   BLE_GATT_STATUS_ATTERR_INVALID_OFFSET) {
			break;
		}
		pad.steam = bleSteamMatchMap(pad.mapBytes, pad.mapLength);
		if (pad.steam) {
			if (Bluefruit.Connection(pad.link)->getMtu() <
			    STEAM_BLE_INPUT_SIZE + 3)
				return NRF_ERROR_DATA_SIZE;
			pad.layout = {};
			pad.layout.id = STEAM_BLE_INPUT_ID;
			pad.layout.size = STEAM_BLE_INPUT_SIZE;
			if (!pad.protocolModeHandle)
				break;
			pad.step = Step::ProtocolMode;
			return sd_ble_gattc_read(pad.link,
						 pad.protocolModeHandle, 0);
		}
		if (blePadParseMap(pad.mapBytes, pad.mapLength, pad.layout))
			return discoverReports(pad);
		break;
	}
	case Step::ProtocolMode: {
		if (id != BLE_GATTC_EVT_READ_RSP || !ok)
			break;
		const auto &rsp = evt.params.read_rsp;
		if (rsp.handle != pad.protocolModeHandle || rsp.offset ||
		    rsp.len != 1 || rsp.data[0] != 1)
			break;
		// The captured device streams in Report mode after subscription.
		const ble_uuid_t deviceInfo = { 0x180A, BLE_UUID_TYPE_BLE };
		pad.step = Step::DeviceInfo;
		return sd_ble_gattc_primary_services_discover(pad.link, 1,
							      &deviceInfo);
	}
	case Step::DeviceInfo: {
		if (id != BLE_GATTC_EVT_PRIM_SRVC_DISC_RSP || !ok ||
		    !evt.params.prim_srvc_disc_rsp.count)
			break;
		const auto &range =
			evt.params.prim_srvc_disc_rsp.services[0].handle_range;
		pad.deviceInfoEnd = range.end_handle;
		pad.step = Step::DeviceIdentity;
		return sd_ble_gattc_characteristics_discover(pad.link, &range);
	}
	case Step::DeviceIdentity: {
		if (id != BLE_GATTC_EVT_CHAR_DISC_RSP || !ok ||
		    !evt.params.char_disc_rsp.count)
			break;
		const auto &response = evt.params.char_disc_rsp;
		for (uint16_t i = 0; i < response.count; i++) {
			const auto &chr = response.chars[i];
			if (chr.uuid.uuid == 0x2A50)
				pad.pnpHandle = chr.handle_value;
			else if (chr.uuid.uuid == 0x2A26)
				pad.firmwareHandle = chr.handle_value;
		}
		if (pad.pnpHandle && pad.firmwareHandle) {
			pad.step = Step::PnpId;
			return sd_ble_gattc_read(pad.link, pad.pnpHandle, 0);
		}
		const uint16_t last =
			response.chars[response.count - 1].handle_value;
		if (last >= pad.deviceInfoEnd)
			break;
		const ble_gattc_handle_range_t range = { uint16_t(last + 1),
							 pad.deviceInfoEnd };
		return sd_ble_gattc_characteristics_discover(pad.link, &range);
	}
	case Step::PnpId: {
		if (id != BLE_GATTC_EVT_READ_RSP || !ok)
			break;
		const auto &rsp = evt.params.read_rsp;
		constexpr uint8_t steamPnp[] = {
			2, 0xDE, 0x28, 0x03, 0x13, 0, 1
		};
		if (rsp.handle != pad.pnpHandle || rsp.offset ||
		    rsp.len != sizeof steamPnp ||
		    memcmp(rsp.data, steamPnp, sizeof steamPnp))
			break;
		pad.step = Step::Firmware;
		return sd_ble_gattc_read(pad.link, pad.firmwareHandle, 0);
	}
	case Step::Firmware: {
		if (id != BLE_GATTC_EVT_READ_RSP || !ok)
			break;
		const auto &rsp = evt.params.read_rsp;
		constexpr char firmware[] = "6ae90bc5";
		if (rsp.handle != pad.firmwareHandle || rsp.offset ||
		    rsp.len != sizeof firmware - 1 ||
		    memcmp(rsp.data, firmware, sizeof firmware - 1))
			break;
		return discoverReports(pad);
	}
	case Step::Descriptors: {
		if (id != BLE_GATTC_EVT_DESC_DISC_RSP)
			break;
		auto &report = pad.reports[pad.reportIndex];
		if (ok) {
			const auto &rsp = evt.params.desc_disc_rsp;
			if (!rsp.count)
				break;
			for (uint16_t i = 0; i < rsp.count; i++) {
				const auto &desc = rsp.descs[i];
				if (desc.uuid.uuid == reportRefUuid)
					report.reference = desc.handle;
				if (desc.uuid.uuid == cccdUuid)
					report.cccd = desc.handle;
			}
			const uint16_t last = rsp.descs[rsp.count - 1].handle;
			if (last < report.end &&
			    (!report.reference || !report.cccd)) {
				const ble_gattc_handle_range_t range = {
					uint16_t(last + 1), report.end
				};
				return sd_ble_gattc_descriptors_discover(
					pad.link, &range);
			}
		} else if (evt.gatt_status !=
			   BLE_GATT_STATUS_ATTERR_ATTRIBUTE_NOT_FOUND) {
			break;
		}
		if (report.reference && report.cccd) {
			pad.step = Step::Reference;
			return sd_ble_gattc_read(pad.link, report.reference, 0);
		}
		pad.reportIndex++;
		return discoverReports(pad);
	}
	case Step::Reference: {
		if (id != BLE_GATTC_EVT_READ_RSP || !ok)
			break;
		const auto &rsp = evt.params.read_rsp;
		const auto &report = pad.reports[pad.reportIndex];
		if (rsp.handle != report.reference || rsp.len != 2)
			break;
		if (rsp.data[0] != pad.layout.id || rsp.data[1] != 1) {
			pad.reportIndex++;
			return discoverReports(pad);
		}
		const uint8_t notify[] = { 1, 0 };
		ble_gattc_write_params_t write = {};
		write.write_op = BLE_GATT_OP_WRITE_REQ;
		write.handle = report.cccd;
		write.len = sizeof(notify);
		write.p_value = notify;
		pad.inputHandle = report.value;
		pad.step = Step::Subscribe;
		return sd_ble_gattc_write(pad.link, &write);
	}
	case Step::Subscribe:
		if (id != BLE_GATTC_EVT_WRITE_RSP || !ok ||
		    evt.params.write_rsp.handle !=
			    pad.reports[pad.reportIndex].cccd)
			break;
		{
			bond_keys_t keys;
			if (!Bluefruit.Connection(pad.link)->loadBondKey(&keys))
				return NRF_ERROR_NOT_FOUND;
			if (pad.selected) {
				if (!samePeer(pad.peer.id_addr_info,
					      keys.peer_id.id_addr_info))
					return NRF_ERROR_INVALID_DATA;
			} else {
				if (pairing == noPad ||
				    &pad != &pads[pairing] ||
				    int32_t(millis() - deadline) >= 0)
					return NRF_ERROR_INVALID_STATE;
				for (const auto &other : pads)
					if (other.selected &&
					    samePeer(other.peer.id_addr_info,
						     keys.peer_id.id_addr_info))
						return NRF_ERROR_INVALID_DATA;
				pad.peer = keys.peer_id;
				pad.selected = true;
				if (!saveSlots()) {
					pad.selected = false;
					return NRF_ERROR_INTERNAL;
				}
			}
			if (pairing != noPad && &pad == &pads[pairing])
				pairing = noPad;
		}
		pad.step = Step::Input;
		pad.status = BlePairStatus::Ready;
		return NRF_SUCCESS;
	case Step::Input:
		if (id == BLE_GATTC_EVT_HVX && ok) {
			const auto &notification = evt.params.hvx;
			if (notification.handle == pad.inputHandle &&
			    notification.type == BLE_GATT_HVX_NOTIFICATION) {
				BlePadReport decoded;
				if (pad.steam) {
					if (bleSteamInput(notification.data,
							  notification.len,
							  pad.steamReport)) {
						pad.latest = steamMappedReport(
							pad.steamReport);
						pad.inputPending = true;
					}
				} else if (blePadDecode(pad.layout,
							notification.data,
							notification.len,
							decoded)) {
					pad.latest = decoded;
					pad.inputPending = true;
				}
			}
		}
		return NRF_SUCCESS;
	default:
		return NRF_SUCCESS;
	}
	return NRF_ERROR_INVALID_DATA;
}

void onEvent(ble_evt_t *event)
{
	BleLock lock;
	const uint16_t id = event->header.evt_id;
	const auto &gap = event->evt.gap_evt;
	if (id == BLE_GAP_EVT_ADV_REPORT) {
		scanReport(&gap.params.adv_report);
		return;
	}
	if (id == BLE_GAP_EVT_CONNECTED) {
		const uint8_t target = dialing;
		dialing = noPad;
		if (target == noPad || dialPaused ||
		    (!pads[target].selected &&
		     (target != pairing ||
		      int32_t(millis() - deadline) >= 0)) ||
		    !samePeer(candidate, gap.params.connected.peer_addr)) {
			sd_ble_gap_disconnect(
				gap.conn_handle,
				BLE_HCI_REMOTE_USER_TERMINATED_CONNECTION);
			return;
		}
		auto &pad = pads[target];
		pad.link = gap.conn_handle;
		pad.mapHandle = pad.mapLength = pad.reportCount =
			pad.reportIndex = 0;
		pad.latest = BLE_PAD_NEUTRAL;
		pad.steam = false;
		pad.protocolModeHandle = pad.pnpHandle = pad.firmwareHandle = 0;
		memset(pad.steamReport, 0, sizeof pad.steamReport);
		pad.step = Step::Security;
		pad.setupDeadline = millis() + 10000;
		// Bluefruit starts encryption before dispatching CONNECTED.
		auto *connection = Bluefruit.Connection(pad.link);
		if (!connection->bonded() &&
		    (target != pairing || !connection->requestPairing()))
			fail(pad);
		return;
	}
	if (id == BLE_GAP_EVT_TIMEOUT &&
	    gap.params.timeout.src == BLE_GAP_TIMEOUT_SRC_CONN) {
		dialing = noPad;
		return;
	}
	for (auto &pad : pads) {
		if (pad.link == BLE_CONN_HANDLE_INVALID ||
		    pad.link != event->evt.common_evt.conn_handle)
			continue;
		switch (id) {
		case BLE_GAP_EVT_DISCONNECTED:
			disconnectLog.record(&pad - pads,
					     gap.params.disconnected.reason);
			pad.link = BLE_CONN_HANDLE_INVALID;
			pad.step = Step::None;
			pad.inputPending = false;
			pad.latest = BLE_PAD_NEUTRAL;
			pad.neutralPending = true;
			if (pad.status == BlePairStatus::Ready)
				pad.status = BlePairStatus::Reconnecting;
			break;
		case BLE_GAP_EVT_AUTH_STATUS:
			if (pad.step == Step::Security &&
			    gap.params.auth_status.auth_status !=
				    BLE_GAP_SEC_STATUS_SUCCESS)
				fail(pad);
			break;
		case BLE_GAP_EVT_CONN_SEC_UPDATE: {
			if (pad.step != Step::Security)
				break;
			const auto &security =
				gap.params.conn_sec_update.conn_sec.sec_mode;
			if (security.sm != 1 || security.lv < 2) {
				if ((pairing == noPad ||
				     &pad != &pads[pairing]) ||
				    !Bluefruit.Connection(pad.link)
					     ->requestPairing())
					fail(pad);
				break;
			}
			// A 45-byte HOGP notification needs an ATT MTU of at least 48.
			auto *connection = Bluefruit.Connection(pad.link);
			if (connection->getMtu() == BLE_GATT_ATT_MTU_DEFAULT &&
			    connection->requestMtuExchange(attMtu)) {
				pad.step = Step::Mtu;
			} else if (discoverHid(pad) != NRF_SUCCESS) {
				fail(pad);
			}
			break;
		}
		default:
			if (id >= BLE_GATTC_EVT_BASE &&
			    id <= BLE_GATTC_EVT_LAST &&
			    Bluefruit.Connection(pad.link)->secured() &&
			    gattEvent(pad, event->evt.gattc_evt, id) !=
				    NRF_SUCCESS)
				fail(pad);
			break;
		}
		return;
	}
}

void drainUsb()
{
	if ((steamNeutralPending || steamPending) && usbSteam.ready()) {
		const auto &report = steamNeutralPending ? BLE_PAD_NEUTRAL :
							   steamReport;
		if (usbSteam.sendReport(0, &report, sizeof(report))) {
			if (steamNeutralPending)
				steamNeutralPending = false;
			else
				steamPending = false;
		}
	}

	BleLock lock(0);
	if (!lock)
		return;
	for (auto &pad : pads) {
		if ((!pad.neutralPending && !pad.inputPending) ||
		    !pad.usb.ready())
			continue;
		const auto &report = pad.neutralPending ? BLE_PAD_NEUTRAL :
							  pad.latest;
		if (pad.usb.sendReport(0, &report, sizeof report)) {
			if (pad.neutralPending)
				pad.neutralPending = false;
			else
				pad.inputPending = false;
		}
	}
}

class BleController : public IController {
	void begin() override
	{
		USBDevice.setID(0x1209, 0x4F51);
		USBDevice.setManufacturerDescriptor("OpenPuck");
		USBDevice.setProductDescriptor("OpenPuck BLE Gamepad");
		pads[0].usb.setReportDescriptor(usbReportMap,
						sizeof(usbReportMap));
		pads[0].usb.setPollInterval(1);
		pads[0].usb.begin();
		usbSteam.setStringDescriptor("Steam RF Gamepad");
		usbSteam.setReportDescriptor(usbReportMap,
					     sizeof(usbReportMap));
		usbSteam.setPollInterval(1);
		usbSteam.begin();
		pads[1].usb.setStringDescriptor("Xbox BLE Gamepad 2");
		pads[1].usb.setReportDescriptor(usbReportMap,
						sizeof(usbReportMap));
		pads[1].usb.setPollInterval(1);
		pads[1].usb.begin();
		usbTxRegisterDrain(drainUsb);
	}

	void onReport45(int slot, const uint8_t *report, bool, uint8_t) override
	{
		if (!report) {
			steamPending = false;
			steamNeutralPending = true;
			return;
		}
		const auto &in = g_in[slot];
		constexpr uint32_t buttons[] = {
			TB_A,	 TB_B,	  TB_X,	 TB_Y,	TB_LB,	  TB_RB,
			TB_MENU, TB_VIEW, TB_L3, TB_R3, TB_STEAM, TB_QAM,
		};
		steamReport.axes[0] = uint16_t(32768 + in.lx);
		steamReport.axes[1] = uint16_t(32767 - in.ly);
		steamReport.axes[2] = uint16_t(32768 + in.rx);
		steamReport.axes[3] = uint16_t(32767 - in.ry);
		steamReport.triggers[0] = uint16_t(in.lt * 1023u / 255u);
		steamReport.triggers[1] = uint16_t(in.rt * 1023u / 255u);
		steamReport.buttons = 0;
		for (unsigned i = 0; i < sizeof(buttons) / sizeof(buttons[0]);
		     i++)
			if (in.buttons & buttons[i])
				steamReport.buttons |= 1u << i;
		steamReport.hat = (psHatNibble(in.buttons) + 1) % 9;
		steamPending = true;
	}
};

BleController controller;
}

IController &g_bleCtl = controller;

bool bleOwnsRadio()
{
	return radioOwned;
}

bool blePairingAvailable()
{
	return initialized;
}

bool bleInputConnected(int input)
{
	return input >= NSLOT && input < INPUT_SLOTS &&
	       inputConnected[input - NSLOT];
}

int bleFirstInput()
{
	for (int input = NSLOT; input < INPUT_SLOTS; input++)
		if (bleInputConnected(input))
			return input;
	return -1;
}

const uint8_t *bleSteamInputReport(int input)
{
	return bleInputConnected(input) && steamInput[input - NSLOT] ?
		       steamInputReports[input - NSLOT] :
		       nullptr;
}

void puckInputReport45(const PuckInput &in, uint8_t (&report)[46])
{
	memset(report, 0, sizeof report);
	report[0] = 0x45;
	for (unsigned i = 0; i < 4; i++)
		report[2 + i] = in.buttons >> (8 * i);
	const uint16_t fields[] = {
		uint16_t(in.lt << 7), uint16_t(in.rt << 7), uint16_t(in.lx),
		uint16_t(in.ly),      uint16_t(in.rx),	    uint16_t(in.ry),
	};
	for (unsigned i = 0; i < sizeof fields / sizeof fields[0]; i++) {
		report[6 + 2 * i] = fields[i];
		report[7 + 2 * i] = fields[i] >> 8;
	}
}

void bleInputReport45(int input, uint8_t (&report)[46])
{
	puckInputReport45(g_in[input], report);
}

static void updateMappedInput()
{
	constexpr uint32_t buttons[] = {
		TB_A,	 TB_B,	  TB_X,	    TB_Y,  TB_LB, TB_RB,
		TB_MENU, TB_VIEW, TB_STEAM, TB_L3, TB_R3, TB_QAM,
	};
	constexpr uint32_t hats[] = {
		0,
		TB_DUP,
		TB_DUP | TB_DRT,
		TB_DRT,
		TB_DDN | TB_DRT,
		TB_DDN,
		TB_DDN | TB_DLF,
		TB_DLF,
		TB_DUP | TB_DLF,
	};
	for (unsigned slot = 0; slot < padCount; slot++) {
		auto &pad = pads[slot];
		auto &in = g_in[NSLOT + slot];
		inputConnected[slot] = pad.status == BlePairStatus::Ready;
		steamInput[slot] = inputConnected[slot] && pad.steam;
		if (pad.neutralPending || !inputConnected[slot]) {
			in = {};
			memset(steamInputReports[slot], 0,
			       sizeof steamInputReports[slot]);
			steamInputReports[slot][0] = STEAM_BLE_INPUT_ID;
			pad.neutralPending = false;
			continue;
		}
		if (!pad.inputPending)
			continue;
		if (pad.steam) {
			const auto *raw = pad.steamReport;
			memcpy(steamInputReports[slot], raw,
			       sizeof pad.steamReport);
			in.buttons = btnsOf(raw);
			if (modeIsCleanPS(g_usbMode) &&
			    steamPairingHeld(in.buttons))
				in.buttons &= ~steamPairingButtons;
			in.lx = s16off(raw, 8);
			in.ly = s16off(raw, 10);
			in.rx = s16off(raw, 12);
			in.ry = s16off(raw, 14);
			in.lt = trigU8(u16off(raw, 4));
			in.rt = trigU8(u16off(raw, 6));
			in.lpx = s16off(raw, 16);
			in.lpy = s16off(raw, 18);
			in.rpx = s16off(raw, 22);
			in.rpy = s16off(raw, 24);
			imuFrom45(raw, &in.ax, &in.ay, &in.az, &in.gx, &in.gy,
				  &in.gz);
			in.imuTimestampUs = micros();
			pad.inputPending = false;
			continue;
		}
		const auto &report = pad.latest;
		in.buttons = report.hat < 9 ? hats[report.hat] : 0;
		for (unsigned i = 0; i < sizeof buttons / sizeof buttons[0];
		     i++)
			if (report.buttons & (1u << i))
				in.buttons |= buttons[i];
		in.lx = int32_t(report.axes[0]) - 32768;
		in.ly = 32767 - int32_t(report.axes[1]) + (report.axes[1] != 0);
		in.rx = int32_t(report.axes[2]) - 32768;
		in.ry = 32767 - int32_t(report.axes[3]) + (report.axes[3] != 0);
		in.lt = report.triggers[0] * 255u / 1023u;
		in.rt = report.triggers[1] * 255u / 1023u;
		if (modeIsCleanPS(g_usbMode) && xboxPairingHeld(report)) {
			in.buttons &= ~TB_MENU;
			in.lt = in.rt = 0;
		}
		pad.inputPending = false;
	}
}

void bleTask()
{
	if (!initialized)
		return;
	BleLock lock;
	if (g_usbMode == MODE_XBOX) {
		static uint8_t active = noPad;
		if (active != noPad && pads[active].neutralPending) {
			pads[active].neutralPending = false;
			g_active->onBleReport(nullptr);
			active = noPad;
		}
		if (active == noPad) {
			for (uint8_t slot = 0; slot < padCount; slot++) {
				if (pads[slot].status == BlePairStatus::Ready) {
					active = slot;
					pads[slot].neutralPending = false;
					pads[slot].inputPending = true;
					break;
				}
			}
		}
		if (active != noPad && pads[active].inputPending) {
			g_active->onBleReport(&pads[active].latest);
			pads[active].inputPending = false;
		}
	} else if (g_usbMode != MODE_BLE)
		updateMappedInput();
	const uint32_t now = millis();
	for (unsigned slot = 0; slot < padCount; slot++) {
		const auto &pad = pads[slot];
		const bool held =
			pad.status == BlePairStatus::Ready &&
			(pad.steam ? steamPairingHeld(btnsOf(pad.steamReport)) :
				     xboxPairingHeld(pad.latest));
		pairingChordInput(NSLOT + slot, held, now);
	}
	reconnectWindow = reconnectWindowOpen(now);
	if (pairing != noPad && int32_t(now - deadline) >= 0) {
		auto &pad = pads[pairing];
		pad.status = BlePairStatus::Expired;
		if (dialing == pairing &&
		    sd_ble_gap_connect_cancel() == NRF_SUCCESS)
			dialing = noPad;
		if (pad.link != BLE_CONN_HANDLE_INVALID) {
			pad.step = Step::None;
			sd_ble_gap_disconnect(
				pad.link,
				BLE_HCI_REMOTE_USER_TERMINATED_CONNECTION);
		}
		pairing = noPad;
	}
	bool scan = pairing != noPad;
	for (auto &pad : pads) {
		if (pad.link != BLE_CONN_HANDLE_INVALID &&
		    pad.step != Step::None && pad.step != Step::Input &&
		    int32_t(millis() - pad.setupDeadline) >= 0)
			fail(pad);
		scan |= reconnectWindow &&
			pad.status == BlePairStatus::Reconnecting &&
			pad.link == BLE_CONN_HANDLE_INVALID;
	}
	if (dialing != noPad || linkSetupInProgress())
		return;
	if (scan && !Bluefruit.Scanner.isRunning())
		Bluefruit.Scanner.start();
	else if (!scan && Bluefruit.Scanner.isRunning())
		Bluefruit.Scanner.stop();
}

void bleBegin()
{
	mutex = xSemaphoreCreateMutexStatic(&mutexStorage);
	Bluefruit.configCentralConn(attMtu, BLE_GAP_EVENT_LENGTH_DEFAULT,
				    BLE_GATTS_HVN_TX_QUEUE_SIZE_DEFAULT,
				    BLE_GATTC_WRITE_CMD_TX_QUEUE_SIZE_DEFAULT);
	initialized = Bluefruit.begin(0, padCount);
	uint8_t enabled = 0;
	radioOwned = initialized ||
		     sd_softdevice_is_enabled(&enabled) != NRF_SUCCESS ||
		     enabled;
	if (radioOwned)
		rfSharedBegin();
	if (!initialized)
		return;
	loadSlots();
	startReconnectWindow();
	Bluefruit.autoConnLed(false);
	Bluefruit.setEventCallback(onEvent);
	// Short scan windows leave gaps for Steam exchanges during pairing.
	Bluefruit.Scanner.setIntervalMS(50, 10);
	Bluefruit.Scanner.useActiveScan(true);
	Bluefruit.Scanner.restartOnDisconnect(false);
}

void bleDisconnectSnapshot(uint8_t *payload)
{
	BleLock lock;
	disconnectLog.snapshot(payload);
}

BlePairInfo blePairInfo()
{
	BlePairInfo info = {};
	if (!mutex)
		return info;
	BleLock lock;
	info.scanning = initialized && Bluefruit.Scanner.isRunning();
	const bool reconnecting = reconnectWindowOpen(millis());
	for (uint8_t i = 0; i < padCount; i++) {
		info.slotStatus[i] = initialized ? pads[i].status :
						   BlePairStatus::Error;
		if (info.slotStatus[i] == BlePairStatus::Reconnecting &&
		    !reconnecting)
			info.slotStatus[i] = BlePairStatus::Waiting;
		if (pads[i].selected)
			info.saved |= 1u << i;
		if (info.slotStatus[i] == BlePairStatus::Ready && pads[i].steam)
			info.steamLive |= 1u << i;
	}
	info.status = info.slotStatus[0];
	const auto &pad = pads[0];
	if (pad.status == BlePairStatus::Ready) {
		info.reportId = pad.layout.id;
		info.reportSize = pad.layout.size;
		info.mapHandle = pad.mapHandle;
		info.inputHandle = pad.inputHandle;
		info.referenceHandle = pad.reports[pad.reportIndex].reference;
		info.cccdHandle = pad.reports[pad.reportIndex].cccd;
		info.mapSize = pad.mapLength;
		memcpy(info.offsets, pad.layout.offsets, sizeof info.offsets);
	}
	return info;
}

void bleSearchSaved()
{
	if (!initialized)
		return;
	BleLock lock;
	startReconnectWindow();
}

void bleStartPairing(uint8_t slot)
{
	if (!initialized || slot >= padCount)
		return;
	BleLock lock;
	auto &pad = pads[slot];
	if (pairing != noPad || pad.selected ||
	    pad.status == BlePairStatus::Paused ||
	    pad.link != BLE_CONN_HANDLE_INVALID)
		return;
	deadline = millis() + pairWindowMs;
	pairing = slot;
	pad.status = BlePairStatus::Active;
}

bool bleForget(uint8_t slot)
{
	if (!initialized || slot >= padCount)
		return false;
	BleLock lock;
	auto &pad = pads[slot];
	if (dialing == slot || pairing == slot ||
	    (pad.link != BLE_CONN_HANDLE_INVALID && pad.step != Step::Input))
		return false;
	if (pad.selected) {
		char path[sizeof BOND_DIR_CNTR + 13];
		keyPath(path, sizeof path, pad.peer.id_addr_info);
		InternalFS._lockFS();
		const int err = lfs_remove(InternalFS._getFS(), path);
		InternalFS._unlockFS();
		if (err != 0 && err != LFS_ERR_NOENT)
			return false;
	}
	pad.selected = false;
	if (pad.status != BlePairStatus::Paused)
		pad.status = BlePairStatus::Idle;
	pad.step = Step::None;
	pad.inputPending = false;
	pad.neutralPending = true;
	if (pad.link != BLE_CONN_HANDLE_INVALID)
		sd_ble_gap_disconnect(
			pad.link, BLE_HCI_REMOTE_USER_TERMINATED_CONNECTION);
	// Startup treats an absent key as an empty slot even after power loss
	// between key deletion and updating the slot index.
	return saveSlots();
}

void bleSetPaused(uint8_t slot, bool paused)
{
	if (!initialized || slot >= padCount)
		return;
	BleLock lock;
	auto &pad = pads[slot];
	if (!paused) {
		if (pad.status == BlePairStatus::Paused) {
			if (pad.selected)
				startReconnectWindow();
			pad.status = pad.selected ?
					     BlePairStatus::Reconnecting :
					     BlePairStatus::Idle;
		}
		return;
	}
	if (pad.status == BlePairStatus::Paused)
		return;
	if (dialing == slot) {
		// CONNECTED may already be queued when cancellation fails.
		dialPaused = true;
		if (sd_ble_gap_connect_cancel() == NRF_SUCCESS)
			dialing = noPad;
	}
	if (pairing == slot)
		pairing = noPad;
	pad.status = BlePairStatus::Paused;
	pad.step = Step::None;
	pad.inputPending = false;
	pad.neutralPending = true;
	if (pad.link != BLE_CONN_HANDLE_INVALID)
		sd_ble_gap_disconnect(
			pad.link, BLE_HCI_REMOTE_USER_TERMINATED_CONNECTION);
}
