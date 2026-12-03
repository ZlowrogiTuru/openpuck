const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const html = readFileSync(join(__dirname, "../docs/index.html"), "utf8");
const code = html.slice(html.indexOf("function cloneDeadline("), html.indexOf("function cloneLoad("));
const openCode = html.slice(html.indexOf("const USB_FILTERS="), html.indexOf("function onGone("));
const attachCode = html.slice(html.indexOf('navigator.usb && navigator.usb.addEventListener("connect"'),
  html.indexOf("let regularUSBTransfers="));
const board = [0x10203040, 0x50607080];

function fixture({ version = 28, dongle = false, result = 0, shortOut = false,
                   wrongBoard = false, malformed, readback, stallInventory = false,
                   occupied = 0b1010, live = 0b1000 } = {}) {
  const elements = new Map(), writes = [], reads = [], events = [];
  let focused, retired = false, releaseRead, chooserCalls = 0;
  const listeners = {};
  let authorized = [], afterDeviceList;

  function element() {
    return {
      children: [], open: false, hidden: false, textContent: "",
      classList: { contains: () => false, remove() {} },
      append(...children) {
        this.children.push(...children);
        for (const child of children) child.parentElement = this;
      },
      setAttribute(name, value) { this[name] = value; },
      addEventListener(name, fn) { this[name] = fn; },
      showModal() { this.open = true; },
      close() { this.open = false; },
      focus() { focused = this; }
    };
  }
  function $(selector) {
    if (!elements.has(selector)) elements.set(selector, element());
    return elements.get(selector);
  }
  function receiver(identity, masks, failRemoval, vendorId = 0x28DE) {
    let reply, removal, removed = false, closeRead;
    return {
      vendorId, productId: 0x1304,
      configuration: { interfaces: [{ interfaceNumber: 3, alternate: {
        interfaceClass: 0xFF, endpoints: [
          { type: "bulk", direction: "in", endpointNumber: 1 },
          { type: "bulk", direction: "out", endpointNumber: 2 }
        ]
      } }] },
      async open() {},
      async claimInterface() {},
      async controlTransferOut() {},
      async transferOut(endpoint, bytes) {
        writes.push(Array.from(bytes));
        assert.equal(endpoint, 2);
        removal = bytes[0] === 0x2F;
        const status = bytes[0] === 1;
        assert.equal(bytes.length, status ? 1 : removal ? 11 : 5);
        assert.ok(status || removal || bytes[0] === 0x2E);
        const data = new DataView(new ArrayBuffer(16));
        data.setUint8(0, status ? 0xA5 : removal ? 0xB1 : 0xB0);
        data.setUint8(1, 14);
        if (status) {
          data.setUint8(2, version);
        } else {
          data.setUint32(2, new DataView(bytes.buffer).getUint32(1, true), true);
          data.setUint32(6, identity[0], true);
          data.setUint32(10, identity[1] + (removal && failRemoval && wrongBoard ? 1 : 0), true);
          data.setUint8(14, removal ? bytes[5] : removed ? readback?.occupied ?? masks.occupied : masks.occupied);
          const value = typeof result === "function" ? result(bytes, masks) : result;
          data.setUint8(15, removal ? value : masks.live);
        }
        if (removal && failRemoval) {
          removed = true;
          malformed?.(data);
          if (shortOut) return { status: "ok", bytesWritten: bytes.length - 1 };
        }
        reply = data;
        return { status: "ok", bytesWritten: bytes.length };
      },
      async transferIn(endpoint) {
        assert.equal(endpoint, 1);
        reads.push(endpoint);
        if (removal && failRemoval && readback?.disconnect) {
          listeners.disconnect({ device: this });
          return { status: "ok", data: reply };
        }
        if (removal && failRemoval && readback?.stall) {
          const stale = reply;
          return new Promise(resolve => {
            releaseRead = () => resolve({ status: "ok", data: stale });
          });
        }
        if (!removal && removed && readback?.unavailable && reply.getUint8(0) === 0xB0)
          return { status: "stall" };
        if (stallInventory && failRemoval && reply.getUint8(0) === 0xB0)
          return new Promise(resolve => { closeRead = () => resolve({ status: "stall" }); });
        return { status: "ok", data: reply };
      },
      async close() { retired = true; closeRead?.(); }
    };
  }
  const dev = receiver(board, { occupied, live }, true);
  const ctx = vm.createContext({
    $, Uint8Array, DataView, setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 25)),
    clearTimeout, queueMicrotask, dev, epIn: 1, epOut: 2, ifNum: 3, polling: false,
    cloneUSBBlocked: null, stabArmed: false, lizardLoaded: false,
    navigator: { usb: {
      addEventListener(name, fn) { listeners[name] = fn; },
      async getDevices() {
        const snapshot = authorized;
        const notify = afterDeviceList;
        afterDeviceList = null;
        notify?.();
        return snapshot;
      },
      async requestDevice() { chooserCalls++; throw new Error("Unexpected chooser"); }
    } },
    log() {}, applyDeviceProfile() {}, cloneRender() {}, updateStabUI() {},
    startPolling() { lastStatus(); vm.runInContext("steamRfRender()", ctx); }, loadReleases() {},
    isDongle: dongle, lastP: [version], regularUSBTransfers: 0,
    inflight: false, backupBusy: false, lizardBusy: false, rfBusy: false,
    flightBusy: false, capturing: false, dfuBusy: false, cloneUSBActive: false,
    cloneWriting: false, cloneReading: false,
    crypto: { getRandomValues: arr => { arr[0] = 100; return arr; } },
    document: { createElement: element },
  });
  function lastStatus() { ctx.lastP = [version]; }
  vm.runInContext(openCode + attachCode + code + '\n' +
    'function onGone(reconnect){ steamRfReset(); dev=null; onRetire(reconnect); }\n' +
    'steamRfReset(); steamRfRender();', Object.assign(ctx, {
    onRetire(reconnect) { events.push(reconnect); }
  }));
  const rows = $("#steamRfSlots").children;
  return {
    $, rows, writes, reads, events, retired: () => retired, focused: () => focused,
    status: slot => rows[slot].children[1].textContent,
    button: slot => rows[slot].children[2],
    refresh: () => vm.runInContext("steamRfRefresh(true)", ctx),
    makeRefreshDue: () => vm.runInContext("steamRfNextRead=0", ctx),
    confirm: () => $("#steamRfRemove").onclick(),
    authorize(...devices) { authorized = devices; },
    afterDeviceList(callback) { afterDeviceList = callback; },
    probing: () => vm.runInContext("steamRfProbing", ctx),
    receiver, dev,
    attach: device => listeners.connect({ device }),
    current: () => ctx.dev,
    chooserCalls: () => chooserCalls,
    open: device => { ctx.chosen = device; return vm.runInContext("openDevice(chosen)", ctx); },
    releaseRead: () => releaseRead(),
  };
}

function assertRemovalRequest(writes) {
  assert.deepEqual(writes, [
    [0x2E, 101, 0, 0, 0],
    [0x2F, 102, 0, 0, 0, 1, 101, 0, 0, 0, 0],
  ]);
}

test("four physical rows preserve holes and offer connected removal", async () => {
  const page = fixture();
  assert.equal(page.rows.length, 4);
  assert.deepEqual(page.rows.map(row => row.children[0].textContent),
    ["Steam RF slot 1", "Steam RF slot 2", "Steam RF slot 3", "Steam RF slot 4"]);
  assert.equal(page.status(1), "Checking…");
  await page.refresh();
  assert.deepEqual(page.rows.map((_, slot) => page.status(slot)),
    ["Free", "Paired · Offline", "Free", "Paired · Connected"]);
  assert.equal(page.button(1).disabled, false);
  assert.equal(page.button(3).disabled, false);
  page.button(3).onclick();
  assert.equal(page.$("#steamRfDialog").open, true);
  assert.match(page.$("#steamRfDialogBody").textContent, /connected.*will disconnect it/);
  assert.deepEqual(page.writes, [[0x2E, 101, 0, 0, 0]]);
});

test("cancel and Escape restore focus through inventory refresh without mutation", async () => {
  const page = fixture();
  await page.refresh();
  const button = page.button(1);
  const dialog = page.$("#steamRfDialog");
  for (const dismiss of [
    () => page.$("#steamRfKeep").onclick(),
    () => dialog.cancel({ preventDefault() {} })
  ]) {
    button.onclick();
    assert.equal(dialog.open, true);
    assert.equal(page.focused(), page.$("#steamRfKeep"));
    assert.match(page.$("#steamRfDialogTitle").textContent, /slot 2/);
    assert.match(page.$("#steamRfDialogBody").textContent, /offline/);
    page.makeRefreshDue();
    const writesBeforeDismiss = page.writes.length;
    await page.refresh();
    assert.equal(page.writes.length, writesBeforeDismiss);
    dismiss();
    assert.equal(dialog.open, false);
    assert.equal(page.focused(), button);

    page.makeRefreshDue();
    const refresh = page.refresh();
    assert.equal(button.disabled, false, "inventory polling must preserve native focus");
    assert.equal(page.focused(), button);
    button.onclick();
    assert.equal(dialog.open, false);
    await refresh;
    assert.equal(page.button(1), button);
    assert.equal(page.focused(), button);
  }
  assert.deepEqual(page.writes.map(([opcode]) => opcode), [0x2E, 0x2E, 0x2E]);
});

test("older firmware shows an update message and ReversePuck has no card", async () => {
  const older = fixture({ version: 27 });
  await older.refresh();
  assert.equal(older.$("#steamRfCard").hidden, false);
  assert.equal(older.$("#steamRfSlots").hidden, true);
  assert.match(older.$("#steamRfStatus").textContent, /Update OpenPuck firmware/);
  assert.deepEqual(older.writes, []);
  const reverse = fixture({ dongle: true });
  await reverse.refresh();
  assert.equal(reverse.$("#steamRfCard").hidden, true);
  assert.deepEqual(reverse.writes, []);
});

test("a matching saved reply frees just the confirmed offline slot", async () => {
  const page = fixture();
  await page.refresh();
  page.button(1).onclick();
  await page.confirm();
  assertRemovalRequest(page.writes);
  assert.equal(page.status(1), "Free");
  assert.equal(page.status(3), "Paired · Connected");
  assert.equal(page.$("#steamRfStatus").textContent, "Steam RF slot 2 is free.");
  assert.equal(page.focused(), page.rows[1]);
  assert.equal(page.$("#steamRfEmpty").hidden, true);
});

test("explicit save failure preserves the occupied slot", async () => {
  const page = fixture({ result: 2 });
  await page.refresh();
  page.button(1).onclick();
  await page.confirm();
  assertRemovalRequest(page.writes);
  assert.equal(page.status(1), "Paired · Offline");
  assert.equal(page.status(3), "Paired · Connected");
  assert.equal(page.$("#steamRfStatus").textContent,
    "Steam RF slot 2 still has a pairing. Check the slot and try again.");
});

for (const options of [{ shortOut: true }, { wrongBoard: true }]) {
  test("uncertain removal retires the transport without resending (" + Object.keys(options)[0] + ")", async () => {
    const page = fixture(options);
    await page.refresh();
    page.button(1).onclick();
    await page.confirm();
    await page.confirm();
    assertRemovalRequest(page.writes);
    assert.equal(page.reads.length, options.shortOut ? 1 : 2);
    assert.deepEqual(page.events, [false]);
    assert.equal(page.retired(), true);
    assert.match(page.$("#steamRfReconnect").textContent, /slot 2 is unconfirmed/);
    assert.equal(page.$("#steamRfEmpty").hidden, true);
  });
}

test("the empty message needs a verified empty inventory", async () => {
  const page = fixture({ occupied: 0, live: 0 });
  assert.equal(page.$("#steamRfEmpty").hidden, true);
  await page.refresh();
  assert.equal(page.$("#steamRfEmpty").hidden, false);
  assert.ok(page.rows.every((_, slot) => page.status(slot) === "Free"));
});

for (const [label, malformed] of [
  ["old ID", data => data.setUint32(2, 101, true)],
  ["wrong length", data => data.setUint8(1, 13)],
  ["wrong slot", data => data.setUint8(14, 3)],
  ["wrong marker", data => data.setUint8(0, 0xB0)]
]) {
  test(label + " requires fresh readback", async () => {
    const page = fixture({ malformed, readback: { occupied: 8 } });
    page.authorize(page.dev);
    await page.refresh();
    page.button(1).onclick();
    await page.confirm();
    assert.equal(page.status(1), "Free");
    assert.equal(page.$("#steamRfReconnect").hidden, true);
    assert.deepEqual(page.writes.map(bytes => bytes[0]), [0x2E, 0x2F, 1, 0x2E]);
  });
}

for (const [label, readback, expected] of [
  ["disconnect before save", { disconnect: true, occupied: 10 }, "Paired · Offline"],
  ["disconnect after save", { disconnect: true, occupied: 8 }, "Free"],
  ["retired reader", { stall: true, occupied: 10 }, "Paired · Offline"]
]) {
  test(label + " reconciles from the fresh inventory", async () => {
    const page = fixture({ readback });
    page.authorize(page.dev);
    await page.refresh();
    page.button(1).onclick();
    await page.confirm();
    if (readback.stall) page.releaseRead();
    await Promise.resolve();
    assert.equal(page.status(1), expected);
    assert.equal(page.$("#steamRfReconnect").hidden, true);
    assert.deepEqual(page.writes.map(bytes => bytes[0]), [0x2E, 0x2F, 1, 0x2E]);
  });
}

test("unreadable inventory keeps recovery pending through foreign open and authorized attach", async () => {
  const page = fixture({ shortOut: true, readback: { unavailable: true } });
  page.authorize(page.dev);
  await page.refresh();
  page.button(1).onclick();
  await page.confirm();
  assert.match(page.$("#steamRfReconnect").textContent, /unconfirmed/);
  const foreign = page.receiver([board[0], board[1] + 1], { occupied: 0, live: 0 });
  assert.equal(await page.open(foreign), true);
  assert.equal(page.status(1), "Free");
  assert.match(page.$("#steamRfReconnect").textContent, /unconfirmed/);
  const intended = page.receiver(board, { occupied: 8, live: 8 }, false, 0x1209);
  page.authorize(foreign, intended);
  await page.attach(intended);
  assert.equal(page.current(), intended);
  assert.equal(page.$("#steamRfReconnect").hidden, true);
  assert.equal(page.status(1), "Free");
  assert.equal(page.chooserCalls(), 0);
  assert.equal(page.writes.filter(bytes => bytes[0] === 0x2F).length, 1);
});

test("a stalled inventory closes its reader and reopens with Unavailable", async () => {
  const page = fixture({ stallInventory: true });
  page.authorize(page.dev);
  await page.refresh();
  assert.equal(page.retired(), true);
  assert.equal(page.current(), page.dev);
  assert.ok(page.rows.every((_, slot) => page.status(slot) === "Unavailable"));
  assert.match(page.$("#steamRfStatus").textContent, /Couldn’t read/);
  await page.refresh();
  assert.deepEqual(page.writes.map(bytes => bytes[0]), [0x2E]);
});

test("an intended attach during a foreign probe schedules another inventory scan", async () => {
  const page = fixture({ shortOut: true, readback: { unavailable: true } });
  await page.refresh();
  page.button(1).onclick();
  await page.confirm();
  const foreign = page.receiver([board[0], board[1] + 1], { occupied: 0, live: 0 });
  const intended = page.receiver(board, { occupied: 8, live: 8 }, false, 0x1209);
  await page.open(foreign);
  page.authorize(foreign);
  page.afterDeviceList(() => {
    page.authorize(foreign, intended);
    page.attach(intended);
  });
  await page.attach(foreign);
  for (let turn = 0; turn < 20 && page.probing(); turn++)
    await new Promise(resolve => setImmediate(resolve));
  assert.equal(page.current(), intended);
  assert.equal(page.$("#steamRfReconnect").hidden, true);
  assert.equal(page.writes.filter(bytes => bytes[0] === 0x2F).length, 1);
});

test("confirming the connected warning sends confirmedLive and frees only the selected slot", async () => {
  const page = fixture();
  await page.refresh();
  page.button(3).onclick();
  assert.match(page.$("#steamRfDialogBody").textContent, /will disconnect it/);
  await page.confirm();
  assert.deepEqual(page.writes[1], [0x2F, 102, 0, 0, 0, 3, 101, 0, 0, 0, 1]);
  assert.equal(page.status(3), "Free");
  assert.equal(page.status(1), "Paired · Offline");
});

test("result 3 refreshes a newly live target before a separate connected confirmation", async () => {
  const page = fixture({
    result(bytes, masks) {
      if (bytes[0] !== 0x2F || bytes[10]) return 0;
      masks.live |= 1 << bytes[5];
      return 3;
    }
  });
  await page.refresh();
  page.button(1).onclick();
  assert.match(page.$("#steamRfDialogBody").textContent, /offline/);
  await page.confirm();
  assert.equal(page.status(1), "Paired · Connected");
  assert.equal(page.$("#steamRfDialog").open, false);
  assert.deepEqual(page.writes.map(bytes => bytes[0]), [0x2E, 0x2F, 0x2E]);
  assert.equal(page.writes[1][10], 0);
  page.button(1).onclick();
  assert.match(page.$("#steamRfDialogBody").textContent, /will disconnect it/);
  await page.confirm();
  assert.deepEqual(page.writes[3], [0x2F, 104, 0, 0, 0, 1, 103, 0, 0, 0, 1]);
  assert.equal(page.status(1), "Free");
});

test("stale ticket result refreshes the slot without retrying removal", async () => {
  const page = fixture({ result: 1 });
  await page.refresh();
  page.button(1).onclick();
  await page.confirm();
  assert.equal(page.status(1), "Paired · Offline");
  assert.deepEqual(page.writes.map(bytes => bytes[0]), [0x2E, 0x2F, 0x2E]);
});
