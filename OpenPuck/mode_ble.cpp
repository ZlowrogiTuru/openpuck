#include "mode_ble.h"

#include <Adafruit_TinyUSB.h>
#include <bluefruit.h>

#include "ble_hogp.h"
#include "gamepad_util.h"
#include "radio.h"
#include "triton.h"
#include "usb_tx.h"

namespace
{
constexpr uint32_t pairWindowMs = 30000;

// Bluefruit 0.21 passes this value directly to S140, which uses 10 ms units.
constexpr uint16_t scanTimeout = pairWindowMs / 10;
constexpr uint16_t hidService = 0x1812;
constexpr uint16_t reportMapUuid = 0x2A4B;
constexpr uint16_t reportUuid = 0x2A4D;
constexpr uint16_t reportRefUuid = 0x2908;
constexpr uint16_t cccdUuid = 0x2902;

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
	Service,
	Characteristics,
	Map,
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

Adafruit_USBD_HID usbPad;
Adafruit_USBD_HID usbSteam;
BlePadReport steamReport = BLE_PAD_NEUTRAL;
bool steamPending;
bool steamNeutralPending = true;
volatile BlePairStatus status = BlePairStatus::Idle;
bool initialized;
volatile bool dialing;
volatile uint32_t deadline;
uint16_t link = BLE_CONN_HANDLE_INVALID;
ble_gap_addr_t candidate;
ble_gap_id_key_t peer;
bool selected;
Step step;
uint16_t serviceEnd, mapHandle, mapLength, inputHandle;
uint8_t mapBytes[512];
ReportCharacteristic reports[8];
uint8_t reportCount, reportIndex;
BlePadLayout layout;
BlePadReport latest;
bool inputPending;
bool neutralPending = true;

bool samePeer(const ble_gap_addr_t &a, const ble_gap_addr_t &b)
{
	return a.addr_type == b.addr_type &&
	       memcmp(a.addr, b.addr, sizeof(a.addr)) == 0;
}

void fail()
{
	step = Step::None;
	if (status == BlePairStatus::Active || status == BlePairStatus::Ready ||
	    status == BlePairStatus::Reconnecting)
		status = BlePairStatus::Error;
	if (link != BLE_CONN_HANDLE_INVALID)
		sd_ble_gap_disconnect(
			link, BLE_HCI_REMOTE_USER_TERMINATED_CONNECTION);
}

bool acceptingPeer()
{
	return status == BlePairStatus::Reconnecting ||
	       (status == BlePairStatus::Active &&
		int32_t(millis() - deadline) < 0);
}

void scanReport(const ble_gap_evt_adv_report_t *adv)
{
	if (!acceptingPeer())
		return;
	if (dialing || link != BLE_CONN_HANDLE_INVALID)
		return;
	bool xbox = false;
	for (uint16_t pos = 0; pos < adv->data.len;) {
		const uint8_t n = adv->data.p_data[pos++];
		if (!n || n > adv->data.len - pos)
			break;
		const uint8_t type = adv->data.p_data[pos];
		const uint8_t *data = adv->data.p_data + pos + 1;
		constexpr char name[] = "Xbox Wireless Controller";
		if (type == BLE_GAP_AD_TYPE_COMPLETE_LOCAL_NAME &&
		    n == sizeof(name))
			xbox = memcmp(data, name, sizeof(name) - 1) == 0;
		pos += n;
	}
	auto address = adv->peer_addr;
	const bool known =
		selected &&
		(samePeer(peer.id_addr_info, address) ||
		 (address.addr_type ==
			  BLE_GAP_ADDR_TYPE_RANDOM_PRIVATE_RESOLVABLE &&
		  Bluefruit.Security.resolveAddress(&address, &peer.id_info)));
	if (known || (!selected && xbox)) {
		candidate = adv->peer_addr;
		dialing = Bluefruit.Central.connect(adv);
		if (dialing)
			return;
	}
	Bluefruit.Scanner.resume();
}

uint32_t discoverReports()
{
	while (reportIndex < reportCount) {
		const auto &report = reports[reportIndex];
		if (report.start <= report.end) {
			step = Step::Descriptors;
			const ble_gattc_handle_range_t range = { report.start,
								 report.end };
			return sd_ble_gattc_descriptors_discover(link, &range);
		}
		reportIndex++;
	}
	return NRF_ERROR_NOT_FOUND;
}

uint32_t gattEvent(const ble_gattc_evt_t &evt, uint16_t id)
{
	if (id == BLE_GATTC_EVT_EXCHANGE_MTU_RSP || id == BLE_GATTC_EVT_HVX)
		if (step != Step::Input)
			return NRF_SUCCESS;
	const bool ok = evt.gatt_status == BLE_GATT_STATUS_SUCCESS;
	switch (step) {
	case Step::Service: {
		if (id != BLE_GATTC_EVT_PRIM_SRVC_DISC_RSP || !ok ||
		    !evt.params.prim_srvc_disc_rsp.count)
			break;
		const auto &service = evt.params.prim_srvc_disc_rsp.services[0];
		serviceEnd = service.handle_range.end_handle;
		step = Step::Characteristics;
		return sd_ble_gattc_characteristics_discover(
			link, &service.handle_range);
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
				if (reportCount &&
				    reports[reportCount - 1].end == serviceEnd)
					reports[reportCount - 1].end =
						chr.handle_decl - 1;
				if (chr.uuid.uuid == reportMapUuid)
					mapHandle = chr.handle_value;
				if (chr.uuid.uuid == reportUuid &&
				    chr.char_props.notify) {
					if (reportCount ==
					    sizeof(reports) /
						    sizeof(reports[0]))
						return NRF_ERROR_DATA_SIZE;
					reports[reportCount++] = {
						chr.handle_value,
						uint16_t(chr.handle_value + 1),
						serviceEnd, 0, 0
					};
				}
			}
			const uint16_t last =
				response.chars[response.count - 1].handle_value;
			if (last < serviceEnd) {
				const ble_gattc_handle_range_t range = {
					uint16_t(last + 1), serviceEnd
				};
				return sd_ble_gattc_characteristics_discover(
					link, &range);
			}
		} else if (evt.gatt_status !=
			   BLE_GATT_STATUS_ATTERR_ATTRIBUTE_NOT_FOUND) {
			break;
		}
		if (!mapHandle || !reportCount)
			break;
		step = Step::Map;
		return sd_ble_gattc_read(link, mapHandle, 0);
	}
	case Step::Map: {
		if (id != BLE_GATTC_EVT_READ_RSP)
			break;
		if (ok) {
			const auto &rsp = evt.params.read_rsp;
			if (rsp.handle != mapHandle ||
			    rsp.offset != mapLength ||
			    rsp.len > sizeof(mapBytes) - mapLength)
				break;
			memcpy(mapBytes + mapLength, rsp.data, rsp.len);
			mapLength += rsp.len;
			if (rsp.len == Bluefruit.Connection(link)->getMtu() - 1)
				return sd_ble_gattc_read(link, mapHandle,
							 mapLength);
		} else if (evt.gatt_status !=
			   BLE_GATT_STATUS_ATTERR_INVALID_OFFSET) {
			break;
		}
		if (blePadParseMap(mapBytes, mapLength, layout))
			return discoverReports();
		break;
	}
	case Step::Descriptors: {
		if (id != BLE_GATTC_EVT_DESC_DISC_RSP)
			break;
		auto &report = reports[reportIndex];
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
					link, &range);
			}
		} else if (evt.gatt_status !=
			   BLE_GATT_STATUS_ATTERR_ATTRIBUTE_NOT_FOUND) {
			break;
		}
		if (report.reference && report.cccd) {
			step = Step::Reference;
			return sd_ble_gattc_read(link, report.reference, 0);
		}
		reportIndex++;
		return discoverReports();
	}
	case Step::Reference: {
		if (id != BLE_GATTC_EVT_READ_RSP || !ok)
			break;
		const auto &rsp = evt.params.read_rsp;
		const auto &report = reports[reportIndex];
		if (rsp.handle != report.reference || rsp.len != 2)
			break;
		if (rsp.data[0] != layout.id || rsp.data[1] != 1) {
			reportIndex++;
			return discoverReports();
		}
		const uint8_t notify[] = { 1, 0 };
		ble_gattc_write_params_t write = {};
		write.write_op = BLE_GATT_OP_WRITE_REQ;
		write.handle = report.cccd;
		write.len = sizeof(notify);
		write.p_value = notify;
		inputHandle = report.value;
		step = Step::Subscribe;
		return sd_ble_gattc_write(link, &write);
	}
	case Step::Subscribe:
		if (id != BLE_GATTC_EVT_WRITE_RSP || !ok ||
		    evt.params.write_rsp.handle != reports[reportIndex].cccd)
			break;
		{
			bond_keys_t keys;
			if (!Bluefruit.Connection(link)->loadBondKey(&keys))
				return NRF_ERROR_NOT_FOUND;
			peer = keys.peer_id;
			selected = true;
		}
		step = Step::Input;
		status = BlePairStatus::Ready;
		return NRF_SUCCESS;
	case Step::Input:
		if (id == BLE_GATTC_EVT_HVX && ok) {
			const auto &notification = evt.params.hvx;
			if (notification.handle == inputHandle &&
			    notification.type == BLE_GATT_HVX_NOTIFICATION) {
				BlePadReport decoded;
				if (blePadDecode(layout, notification.data,
						 notification.len, decoded)) {
					taskENTER_CRITICAL();
					latest = decoded;
					inputPending = true;
					taskEXIT_CRITICAL();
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
	const uint16_t id = event->header.evt_id;
	const auto &gap = event->evt.gap_evt;
	switch (id) {
	case BLE_GAP_EVT_ADV_REPORT:
		scanReport(&event->evt.gap_evt.params.adv_report);
		return;
	case BLE_GAP_EVT_CONNECTED: {
		link = gap.conn_handle;
		dialing = false;
		if (!acceptingPeer() ||
		    !samePeer(candidate, gap.params.connected.peer_addr)) {
			fail();
			return;
		}
		mapHandle = mapLength = reportCount = reportIndex = 0;
		step = Step::Security;
		// Bluefruit starts encryption with the saved key before this
		// callback. Starting SMP here would race that encryption.
		auto *connection = Bluefruit.Connection(link);
		if (!connection->bonded() && (status != BlePairStatus::Active ||
					      !connection->requestPairing()))
			fail();
		return;
	}
	case BLE_GAP_EVT_DISCONNECTED:
		if (link != gap.conn_handle)
			return;
		link = BLE_CONN_HANDLE_INVALID;
		step = Step::None;
		taskENTER_CRITICAL();
		inputPending = false;
		neutralPending = true;
		taskEXIT_CRITICAL();
		if (status == BlePairStatus::Ready)
			status = BlePairStatus::Reconnecting;
		if (status == BlePairStatus::Active)
			status = BlePairStatus::Error;
		return;
	case BLE_GAP_EVT_TIMEOUT:
		if (gap.params.timeout.src == BLE_GAP_TIMEOUT_SRC_CONN) {
			dialing = false;
			if (status == BlePairStatus::Active)
				status = BlePairStatus::Error;
		}
		return;
	case BLE_GAP_EVT_AUTH_STATUS:
		if (gap.conn_handle == link && step == Step::Security &&
		    gap.params.auth_status.auth_status !=
			    BLE_GAP_SEC_STATUS_SUCCESS)
			fail();
		return;
	case BLE_GAP_EVT_CONN_SEC_UPDATE: {
		if (gap.conn_handle != link || step != Step::Security)
			return;
		const auto &security =
			gap.params.conn_sec_update.conn_sec.sec_mode;
		if (security.sm != 1 || security.lv < 2) {
			if (status != BlePairStatus::Active ||
			    !Bluefruit.Connection(link)->requestPairing())
				fail();
			return;
		}
		const ble_uuid_t uuid = { hidService, BLE_UUID_TYPE_BLE };
		step = Step::Service;
		if (sd_ble_gattc_primary_services_discover(link, 1, &uuid) !=
		    NRF_SUCCESS)
			fail();
		return;
	}
	default:
		break;
	}
	if (id >= BLE_GATTC_EVT_BASE && id <= BLE_GATTC_EVT_LAST &&
	    link != BLE_CONN_HANDLE_INVALID &&
	    event->evt.gattc_evt.conn_handle == link &&
	    Bluefruit.Connection(link)->secured() &&
	    gattEvent(event->evt.gattc_evt, id) != NRF_SUCCESS)
		fail();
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

	BlePadReport report;
	taskENTER_CRITICAL();
	const bool neutral = neutralPending;
	const bool pending = neutral || inputPending;
	report = neutral ? BLE_PAD_NEUTRAL : latest;
	if (!neutral && pending)
		inputPending = false;
	taskEXIT_CRITICAL();
	if (!pending)
		return;

	if (!usbPad.ready() || !usbPad.sendReport(0, &report, sizeof(report))) {
		if (!neutral) {
			taskENTER_CRITICAL();
			if (!neutralPending)
				inputPending = true;
			taskEXIT_CRITICAL();
		}
		return;
	}
	if (neutral) {
		taskENTER_CRITICAL();
		neutralPending = false;
		taskEXIT_CRITICAL();
	}
}

class BleController : public IController {
	void begin() override
	{
		USBDevice.setID(0x1209, 0x4F51);
		USBDevice.setManufacturerDescriptor("OpenPuck");
		USBDevice.setProductDescriptor("OpenPuck BLE Gamepad");
		usbPad.setReportDescriptor(usbReportMap, sizeof(usbReportMap));
		usbPad.setPollInterval(1);
		usbPad.begin();
		usbSteam.setStringDescriptor("Steam RF Gamepad");
		usbSteam.setReportDescriptor(usbReportMap,
					     sizeof(usbReportMap));
		usbSteam.setPollInterval(1);
		usbSteam.begin();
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

	void task() override
	{
		if (status == BlePairStatus::Reconnecting &&
		    link == BLE_CONN_HANDLE_INVALID && !dialing &&
		    !Bluefruit.Scanner.isRunning()) {
			if (!Bluefruit.Scanner.start(scanTimeout))
				status = BlePairStatus::Error;
			return;
		}
		if (status != BlePairStatus::Active ||
		    int32_t(millis() - deadline) < 0)
			return;
		status = BlePairStatus::Expired;
		Bluefruit.Scanner.stop();
		if (dialing)
			sd_ble_gap_connect_cancel();
		dialing = false;
		if (link != BLE_CONN_HANDLE_INVALID)
			sd_ble_gap_disconnect(
				link,
				BLE_HCI_REMOTE_USER_TERMINATED_CONNECTION);
	}
};

BleController controller;
}

IController &g_bleCtl = controller;

void bleBegin()
{
	initialized = Bluefruit.begin(0, 1);
	if (!initialized) {
		status = BlePairStatus::Error;
		return;
	}
	rfSharedBegin();
	Bluefruit.autoConnLed(false);
	Bluefruit.setEventCallback(onEvent);
	// Short scan windows leave gaps for Steam exchanges during pairing.
	Bluefruit.Scanner.setIntervalMS(50, 10);
	Bluefruit.Scanner.useActiveScan(true);
	Bluefruit.Scanner.restartOnDisconnect(false);
}

BlePairInfo blePairInfo()
{
	BlePairInfo info = {};
	taskENTER_CRITICAL();
	info.status = status;
	if (status == BlePairStatus::Ready) {
		info.reportId = layout.id;
		info.reportSize = layout.size;
		info.mapHandle = mapHandle;
		info.inputHandle = inputHandle;
		info.referenceHandle = reports[reportIndex].reference;
		info.cccdHandle = reports[reportIndex].cccd;
		info.mapSize = mapLength;
		memcpy(info.offsets, layout.offsets, sizeof(info.offsets));
	}
	taskEXIT_CRITICAL();
	return info;
}

void bleStartPairing()
{
	if (!initialized || link != BLE_CONN_HANDLE_INVALID ||
	    status == BlePairStatus::Active)
		return;
	if (status == BlePairStatus::Reconnecting && dialing)
		return;
	deadline = millis() + pairWindowMs;
	status = BlePairStatus::Active;
	if (!Bluefruit.Scanner.isRunning() &&
	    !Bluefruit.Scanner.start(scanTimeout))
		status = BlePairStatus::Error;
}
