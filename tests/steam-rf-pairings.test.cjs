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
const readCode = html.slice(html.indexOf("async function readFrame("), html.indexOf("function applyBlob("));
const refreshCode = html.slice(html.indexOf("async function refresh(){"),
  html.indexOf("// ---- ReversePuck controller dongle: paired-pucks list"));
const board = [0x10203040, 0x50607080];

function fixture({ version = 28, dongle = false, result = 0, shortOut = false,
                   wrongBoard = false, malformed, readback, stallInventory = false, fragment = false,
                   occupied = 0b1010, live = 0b1000 } = {}) {
  const elements = new Map(), writes = [], reads = [], events = [];
  let focused, retired = false, releaseRead, chooserCalls = 0;
  const listeners = {};
  const masks = { occupied, live };
  let authorized = [], afterDeviceList, chosen;

  function element() {
    return {
      children: [], dataset: {}, replaceChildren() { this.children = []; }, open: false, hidden: false, textContent: "",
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
    let reply, removal, removed = false, closeRead, fragments = [];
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
        fragments = [];
        assert.equal(endpoint, 2);
        removal = bytes[0] === 0x2F || bytes[0] === 0x31;
        const batchInventory = bytes[0] === 0x30;
        const status = bytes[0] === 1;
        assert.equal(bytes.length, status ? 1 : removal ? 11 : 5);
        assert.ok(status || removal || batchInventory || bytes[0] === 0x2E);
        const data = new DataView(new ArrayBuffer(batchInventory ? 80 : 16));
        data.setUint8(0, status ? 0xA5 : bytes[0] === 0x31 ? 0xB3 : removal ? 0xB1 : batchInventory ? 0xB2 : 0xB0);
        data.setUint8(1, data.byteLength - 2);
        if (status) {
          data.setUint8(2, masks.version ?? version);
        } else {
          data.setUint32(2, new DataView(bytes.buffer).getUint32(1, true), true);
          data.setUint32(6, identity[0], true);
          data.setUint32(10, identity[1] + (removal && failRemoval && wrongBoard ? 1 : 0), true);
          data.setUint8(14, removal ? bytes[5] : removed ? readback?.occupied ?? masks.occupied : masks.occupied);
          const value = typeof result === "function" ? result(bytes, masks) : result;
          data.setUint8(15, removal ? value : (removed ? readback?.live ?? masks.live : masks.live) & data.getUint8(14));
          if (batchInventory) {
            for (let slot = 0; slot < 4; slot++) {
              if (data.getUint8(14) & (1 << slot))
                data.setUint8(16 + 16 * slot, (removed ? readback?.tags?.[slot] : undefined) ?? masks.tags?.[slot] ?? slot + 1);
            }
          }
          if (bytes[0] === 0x31 && value === 0 && !readback) masks.occupied &= ~bytes[5];
        }
        if (removal && failRemoval) {
          removed = true;
          malformed?.(data);
          if (shortOut) return { status: "ok", bytesWritten: bytes.length - 1 };
        }
        reply = data;
        if (fragment && (batchInventory || bytes[0] === 0x31)) {
          fragments = [new DataView(data.buffer, 0, 7), new DataView(data.buffer, 7)];
        }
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
        if ((!removal && removed && readback?.unavailable && [0xB0, 0xB2].includes(reply.getUint8(0))) ||
            (!removal && masks.unreadable))
          return { status: "stall" };
        if (stallInventory && failRemoval && reply.getUint8(0) === 0xB0)
          return new Promise(resolve => { closeRead = () => resolve({ status: "stall" }); });
        if (masks.stallStatus && reply.getUint8(0) === 0xA5)
          return new Promise(resolve => { closeRead = () => resolve({ status: "stall" }); });
        return { status: "ok", data: fragments.shift() ?? reply };
      },
      async close() { retired = true; closeRead?.(); }
    };
  }
  const dev = receiver(board, masks, true);
  const ctx = vm.createContext({
    $, Uint8Array, DataView, setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 25)),
    clearTimeout, queueMicrotask, dev, epIn: 1, epOut: 2, ifNum: 3, polling: false,
    cloneUSBBlocked: null, bleForgetPending: null, stabArmed: false, lizardLoaded: false,
    navigator: { usb: {
      addEventListener(name, fn) { listeners[name] = fn; },
      async getDevices() {
        const snapshot = authorized;
        const notify = afterDeviceList;
        afterDeviceList = null;
        notify?.();
        return snapshot;
      },
      async requestDevice() {
        chooserCalls++;
        if (chosen) return chosen;
        throw new Error("Unexpected chooser");
      }
    } },
    log() {}, async send(bytes) { writes.push(Array.from(bytes)); },
    applyBlob() {}, applyDeviceProfile() {}, cloneRender() {}, updateStabUI() {},
    startPolling() { lastStatus(); vm.runInContext("steamRfRender()", ctx); }, loadReleases() {},
    isDongle: dongle, lastP: [version], regularUSBTransfers: 0,
    inflight: false, backupBusy: false, lizardBusy: false, rfBusy: false,
    flightBusy: false, capturing: false, dfuBusy: false, cloneUSBActive: false,
    cloneWriting: false, cloneReading: false,
    crypto: { getRandomValues: arr => { arr[0] = 100; return arr; } },
    document: { createElement: element },
  });
  function lastStatus() { ctx.lastP = [version]; }
  vm.runInContext(openCode + attachCode + code + readCode + refreshCode + '\n' +
    'function onGone(reconnect){ steamRfReset(); dev=null; onRetire(reconnect); }\n' +
    'steamRfReset(); steamRfRender();', Object.assign(ctx, {
    onRetire(reconnect) { events.push(reconnect); }
  }));
  const rows = $("#steamRfSlots").children;
  return {
    $, rows, writes, reads, events, retired: () => retired, focused: () => focused,
    checkbox: slot => rows[slot].children[3],
    status: slot => rows[slot].children[1].textContent,
    button: slot => rows[slot].children[2],
    refresh: () => vm.runInContext("steamRfRefresh(true)", ctx),
    pollStatus: () => vm.runInContext("refresh()", ctx),
    makeRefreshDue: () => vm.runInContext("steamRfNextRead=0", ctx),
    confirm: () => $("#steamRfRemove").onclick(),
    authorize(...devices) { authorized = devices; },
    afterDeviceList(callback) { afterDeviceList = callback; },
    probing: () => vm.runInContext("steamRfProbing", ctx),
    receiver, dev, masks,
    attach: device => listeners.connect({ device }),
    current: () => ctx.dev,
    chooserCalls: () => chooserCalls,
    choose(device) { chosen = device; },
    armStability() { ctx.stabArmed = true; },
    pending: () => vm.runInContext("steamRfPending.size", ctx),
    retry: () => $("#steamRfRetryCheck").onclick(),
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

function selectBatch(page, ...slots) {
  page.$("#steamRfSelectMultiple").onclick();
  for (const slot of slots) {
    const checkbox = page.checkbox(slot);
    assert.equal(checkbox.hidden, false);
    checkbox.checked = true;
    checkbox.onchange();
  }
  page.$("#steamRfReviewSelection").onclick();
  assert.equal(page.$("#steamRfDialog").open, true);
}

test("PH07 browser tracer", async () => {
  const page = fixture({ version: 29 });
  await page.refresh();
  assert.equal(page.checkbox(1).hidden, true);
  selectBatch(page, 1);
  assert.equal(page.checkbox(0).hidden, true);
  assert.equal(page.$("#steamRfRemove").textContent, "Remove 1 pairing");
  page.$("#steamRfKeep").onclick();
  assert.equal(page.checkbox(1).checked, true);
  assert.deepEqual(page.writes, [[0x30, 101, 0, 0, 0]]);
  page.$("#steamRfReviewSelection").onclick();
  await page.confirm();
  assert.deepEqual(page.writes[1], [0x31, 102, 0, 0, 0, 2, 101, 0, 0, 0, 0]);
  assert.equal(page.status(1), "Free");
  assert.match(page.status(3), /Paired/);
  assert.match(page.$("#steamRfStatus").textContent, /Removed 1 pairing.*slots: 2/);
});

test("PH07 live consent", async () => {
  const page = fixture({ version: 29, live: 0 });
  await page.refresh();
  selectBatch(page, 1, 3);
  const warning = page.$("#steamRfDialogSlots").children[1];
  assert.match(warning.textContent, /Offline/);
  page.masks.live = 8;
  page.makeRefreshDue();
  const refresh = page.refresh();
  assert.equal(page.$("#steamRfRemove")["aria-disabled"], "true");
  await page.confirm();
  assert.equal(page.writes.filter(command => command[0] === 0x31).length, 0);
  await refresh;
  assert.equal(page.$("#steamRfDialogSlots").children[1], warning);
  assert.match(warning.textContent, /Connected.*disconnect/);
  assert.equal(page.focused(), page.$("#steamRfKeep"));
  await Promise.all([page.confirm(), page.confirm()]);
  assert.deepEqual(page.writes.filter(command => command[0] === 0x31).map(command => [command[5], command[10]]),
    [[10, 8]]);
});

test("batch review keeps other selections on a same-mask replacement", async () => {
  const page = fixture({ version: 29, occupied: 15 });
  await page.refresh();
  selectBatch(page, 0, 2);
  page.masks.tags = [1, 99, 3, 4];
  page.makeRefreshDue();
  await page.refresh();
  assert.equal(page.$("#steamRfDialog").open, true);
  page.masks.tags[0] = 100;
  page.makeRefreshDue();
  await page.refresh();
  assert.equal(page.$("#steamRfDialog").open, false);
  assert.equal(page.checkbox(0).checked, false);
  assert.equal(page.checkbox(2).checked, true);
  assert.match(page.$("#steamRfStatus").textContent, /changed.*1/);
  assert.equal(page.writes.some(command => command[0] === 0x31), false);
});

test("batch save failure retains all four visible selections and refreshes the ticket", async () => {
  const page = fixture({ version: 29, occupied: 15, result: 2 });
  await page.refresh();
  selectBatch(page, 0, 1, 2, 3);
  const removal = page.confirm();
  assert.equal(page.$("#steamRfDialog").open, false);
  assert.ok([0, 1, 2, 3].every(slot => page.checkbox(slot).checked && page.checkbox(slot).disabled));
  await removal;
  assert.match(page.$("#steamRfStatus").textContent, /Couldn’t save/);
  assert.ok([0, 1, 2, 3].every(slot => page.checkbox(slot).checked && !page.checkbox(slot).disabled));
  assert.deepEqual(page.writes.map(command => command[0]), [0x30, 0x31, 0x30]);
  page.$("#steamRfReviewSelection").onclick();
  assert.equal(page.$("#steamRfRemove").textContent, "Remove 4 pairings");
});

test("batch capability requires protocol 29 and OpenPuck", async () => {
  for (const [version, dongle, expected] of [[27, false, []], [28, false, [0x2E]],
    [29, false, [0x30]], [29, true, []]]) {
    const page = fixture({ version, dongle });
    await page.refresh();
    assert.equal(page.$("#steamRfSelectMultiple").hidden, version !== 29 || dongle);
    assert.deepEqual(page.writes.map(command => command[0]), expected);
  }
});

function assertRecoveryReads(page, from) {
  const commands = page.writes.slice(from).map(command => command[0]);
  assert.ok(commands.length > 0);
  assert.ok(commands.every(op => [1, 0x2E, 0x30].includes(op)), commands);
}

test("PH07 same board outcomes", async () => {
  for (const [occupied, tags, live, outcome] of [
    [0, undefined, 0, /Removed 2 pairings.*2, 4/],
    [10, undefined, 2, /still saved/],
    [2, undefined, 2, /slot 2: original pairing present.*slot 4: free/],
    [10, [0, 91, 0, 93], 8, /slot 2: different pairing present.*slot 4: different pairing present/]
  ]) {
    const page = fixture({ version: 29, shortOut: true });
    await page.refresh();
    selectBatch(page, 1, 3);
    await page.confirm();
    assert.equal(page.pending(), 1);
    const same = page.receiver(board, { occupied, tags, live }, false, 0x1209);
    same.productId = 0x1234;
    page.authorize(same);
    const from = page.writes.length;
    await page.attach(same);
    assertRecoveryReads(page, from);
    assert.equal(page.pending(), 0);
    assert.match(page.$("#steamRfStatus").textContent, outcome);
    assert.equal(page.$("#steamRfDialog").open, false);
    assert.equal(page.checkbox(1).checked, occupied === 10 && !tags);
    if (occupied === 10 && !tags) assert.match(page.status(1), /Connected/);
    assert.equal(page.writes.filter(command => command[0] === 0x31).length, 1);
  }
});

test("PH07 read only retry", async () => {
  const page = fixture({ version: 29, shortOut: true });
  await page.refresh();
  selectBatch(page, 1);
  page.armStability();
  const masks = { occupied: 8, live: 8, unreadable: true };
  const same = page.receiver(board, masks, false);
  page.authorize(same);
  await page.confirm();
  assert.equal(page.pending(), 1);
  assert.equal(page.$("#steamRfRetryCheck").hidden, false);
  assertRecoveryReads(page, 2);
  const from = page.writes.length;
  await page.refresh();
  assert.equal(page.writes.length, from);
  masks.unreadable = false;
  await page.retry();
  assertRecoveryReads(page, from);
  assert.equal(page.pending(), 0);
  assert.match(page.$("#steamRfStatus").textContent, /Removed 1 pairing/);
});

test("PH07 foreign board independence", async () => {
  const page = fixture({ version: 29, shortOut: true });
  await page.refresh();
  selectBatch(page, 1);
  await page.confirm();
  page.armStability();
  const foreign = page.receiver([board[0], board[1] + 1], { occupied: 10, live: 8 }, true);
  page.authorize(foreign);
  const from = page.writes.length;
  await page.attach(foreign);
  assertRecoveryReads(page, from);
  assert.equal(page.current(), foreign);
  assert.match(page.$("#steamRfReconnect").textContent, /Another OpenPuck/);
  selectBatch(page, 1);
  page.authorize();
  await page.confirm();
  assert.equal(page.pending(), 2);

  const same = page.receiver(board, { occupied: 8, live: 8 }, false);
  page.authorize(same);
  await page.attach(same);
  assert.equal(page.pending(), 1);
  assert.match(page.$("#steamRfStatus").textContent, /Removed 1 pairing/);
  const second = page.receiver([board[0], board[1] + 1], { occupied: 10, live: 0 }, false);
  page.authorize(second);
  await page.attach(second);
  assert.equal(page.pending(), 0);
  assert.equal(page.checkbox(1).checked, true);
  assert.equal(page.writes.filter(command => command[0] === 0x31).length, 2);
});

test("batch accepts fragmented correlated replies", async () => {
  const page = fixture({ version: 29, fragment: true });
  await page.refresh();
  selectBatch(page, 1);
  await page.confirm();
  assert.equal(page.pending(), 0);
  assert.equal(page.status(1), "Free");
});

test("unusable batch replies leave exactly one write and require fresh readback", async () => {
  const faults = [
    { wrongBoard: true },
    { malformed: data => data.setUint32(2, 999, true) },
    { malformed: data => data.setUint8(14, 8) },
    { malformed: data => data.setUint8(1, 12) },
    { malformed: data => data.setUint8(0, 0xB1) },
    { readback: { stall: true } }
  ];
  for (const fault of faults) {
    const page = fixture({ version: 29, ...fault });
    await page.refresh();
    selectBatch(page, 1);
    await page.confirm();
    assert.equal(page.pending(), 1);
    assert.equal(page.retired(), true);
    const same = page.receiver(board, { occupied: 8, live: 8 }, false);
    page.authorize(same);
    await page.attach(same);
    if (fault.readback?.stall) page.releaseRead();
    assert.equal(page.pending(), 0);
    assert.match(page.$("#steamRfStatus").textContent, /Removed 1 pairing/);
    assertRecoveryReads(page, 2);
  }
});

test("batch disconnect before and after commit reads once on authorized reopen", async () => {
  for (const occupied of [10, 8]) {
    const page = fixture({ version: 29, readback: { disconnect: true, occupied, live: 2 } });
    await page.refresh();
    selectBatch(page, 1);
    page.authorize(page.dev);
    await page.confirm();
    assert.equal(page.pending(), 0);
    assert.equal(page.checkbox(1).checked, occupied === 10);
    assertRecoveryReads(page, 2);
  }
});

test("retry uses the manual chooser when permission is required and gates old firmware", async () => {
  const page = fixture({ version: 29, shortOut: true });
  await page.refresh();
  selectBatch(page, 1);
  await page.confirm();
  const old = page.receiver(board, { version: 28, occupied: 8, live: 8 }, false);
  page.authorize(old);
  await page.attach(old);
  assert.equal(page.pending(), 1);
  assert.equal(page.button(3).disabled, true);
  assert.equal(page.$("#steamRfRetryCheck").hidden, false);
  const newer = page.receiver(board, { occupied: 8, live: 8 }, false);
  page.authorize();
  page.choose(newer);
  await page.retry();
  assert.equal(page.chooserCalls(), 1);
  assert.equal(page.pending(), 0);
  assertRecoveryReads(page, 2);
});

test("retry offers the chooser with an authorized foreign receiver still active", async () => {
  const page = fixture({ version: 29, shortOut: true });
  await page.refresh();
  selectBatch(page, 1);
  await page.confirm();
  const foreign = page.receiver([0, 0], { occupied: 8, live: 8 }, false);
  page.authorize(foreign);
  await page.attach(foreign);
  assert.equal(page.current(), foreign);
  const same = page.receiver(board, { occupied: 8, live: 8 }, false);
  page.choose(same);
  await page.retry();
  assert.equal(page.chooserCalls(), 1);
  assert.equal(page.current(), same);
  assert.equal(page.pending(), 0);
  assertRecoveryReads(page, 2);
});

test("a stalled status poll retires before pending readback can retry", async () => {
  const page = fixture({ version: 29, shortOut: true });
  await page.refresh();
  selectBatch(page, 1);
  await page.confirm();
  const foreignMasks = { occupied: 8, live: 8 };
  const foreign = page.receiver([0, 0], foreignMasks, false);
  page.authorize(foreign);
  await page.attach(foreign);
  assert.equal(page.current(), foreign);
  foreignMasks.stallStatus = true;
  await page.pollStatus();
  assert.equal(page.current(), null);
  assert.equal(page.pending(), 1);
  assert.equal(page.$("#steamRfRetryCheck").disabled, false);
  const same = page.receiver(board, { occupied: 8, live: 8 }, false);
  page.authorize(same);
  await page.retry();
  assert.equal(page.pending(), 0);
  assertRecoveryReads(page, 2);
});

test("connect during batch recovery schedules a fresh intended-board check", async () => {
  const page = fixture({ version: 29, shortOut: true });
  await page.refresh();
  selectBatch(page, 1);
  const foreign = page.receiver([0, 0], { occupied: 8, live: 8 }, false);
  page.authorize(foreign);
  const same = page.receiver(board, { occupied: 8, live: 8 }, false);
  page.afterDeviceList(() => {
    page.authorize(foreign, same);
    page.attach(same);
  });
  await page.confirm();
  for (let attempt = 0; page.pending() && attempt < 20; attempt++) {
    await new Promise(resolve => setImmediate(resolve));
  }
  assert.equal(page.pending(), 0);
  assert.equal(page.current(), same);
  assertRecoveryReads(page, 2);
});

test("an unsuccessful same-board scan restores the active foreign receiver", async () => {
  const page = fixture({ version: 29, shortOut: true });
  await page.refresh();
  selectBatch(page, 1);
  await page.confirm();
  const foreign = page.receiver([0, 0], { occupied: 10, live: 8 }, false);
  page.authorize(foreign);
  await page.attach(foreign);
  const unreadable = page.receiver(board, { occupied: 8, live: 8, unreadable: true }, false);
  page.authorize(foreign, unreadable);
  page.armStability();
  const from = page.writes.length;
  await page.attach(unreadable);
  assert.equal(page.current(), foreign);
  assert.equal(page.pending(), 1);
  assert.equal(page.button(1).disabled, false);
  assertRecoveryReads(page, from);
});

test("result feedback survives a subsequent read that finds a refilled slot", async () => {
  const page = fixture({ version: 29 });
  await page.refresh();
  selectBatch(page, 1);
  await page.confirm();
  page.masks.occupied |= 2;
  page.masks.tags = [0, 90, 0, 4];
  page.makeRefreshDue();
  await page.refresh();
  assert.match(page.$("#steamRfStatus").textContent, /Removed 1 pairing.*new inventory.*slots 2/);
  assert.match(page.status(1), /Paired/);
});

test("BLE pairing across receiver modes uses a complete capability status from the current receiver", () => {
  const supportCode = html.slice(html.indexOf("function blePairingCapable("),
    html.indexOf("function applyBlob("));
  const controlsCode = html.slice(html.indexOf("const sendBle ="),
    html.indexOf('for(const b of document.querySelectorAll(".modebtn"))', html.indexOf("const sendBle =")));
  const elements = new Map(), writes = [];
  const $ = key => {
    if (!elements.has(key)) elements.set(key, {});
    return elements.get(key);
  };
  const ctx = vm.createContext({ $, dev: {}, lastP: null, isDongle: false,
    send: bytes => writes.push(Array.from(bytes)) });
  vm.runInContext(supportCode + controlsCode, ctx);
  const clickPair = () => $("#blePair0").onclick();
  const status = (version, mode, flags, size = 254) => {
    const p = new Uint8Array(size);
    p[0] = version;
    p[1] = mode;
    p[253] = flags;
    ctx.lastP = p;
  };

  clickPair();
  status(29, 1, 0);
  clickPair();
  status(30, 1, 1, 253);
  clickPair();
  status(30, 1, 0);
  clickPair();
  assert.deepEqual(writes, []);
  status(30, 1, 1);
  clickPair();
  ctx.dev = null;
  clickPair();
  ctx.dev = {};
  ctx.lastP = null;
  clickPair();
  for (const mode of [0, 2, 3, 4, 5, 6, 10, 11, 12, 13, 14]) {
    status(30, mode, 1);
    clickPair();
  }
  status(31, 0, 2);
  clickPair();
  status(31, 0, 3);
  clickPair();
  status(29, 14, 0, 253);
  clickPair();
  ctx.isDongle = true;
  clickPair();
  assert.deepEqual(writes, Array.from({ length: 14 }, () => [0x2A, 0]));
});

test("versioned Steam transport labels follow the current live source", () => {
  const source = html.slice(html.indexOf("function liveSteamTransport("),
    html.indexOf("function applyBlob("));
  const { liveSteamTransport } = vm.runInNewContext(source + "\n({liveSteamTransport})");
  const p = new Uint8Array(254);
  p[0] = 32;
  p[61 + 3 * 2] = 1;
  p[247] = 3;
  p[253] = 1 | (4 << 1);
  assert.equal(liveSteamTransport(p, 2, false), "Wireless");
  assert.equal(liveSteamTransport(p, 0, false), "");
  assert.equal(liveSteamTransport(p, 1, true), "Bluetooth");
  assert.equal(liveSteamTransport(p, 0, true), "");
  assert.equal(liveSteamTransport(p.subarray(0, 253), 1, true), "");
  p[247] = 5;
  p[61 + 3 * 2] = 0;
  assert.equal(liveSteamTransport(p, 2, false), "");
  assert.equal(liveSteamTransport(p, 1, true), "");
  p[247] = 3;
  p[0] = 31;
  assert.equal(liveSteamTransport(p, 1, true), "");
  assert.equal(liveSteamTransport(null, 1, true), "");
});

test("Bluetooth disconnect diagnostics decode and gate the two slot records", () => {
  const source = html.slice(html.indexOf("const DISCONNECT_RECORD_OP"),
    html.indexOf("function applyBlob("));
  const { DISCONNECT_RECORD_OP, DISCONNECT_RECORD_REPLY, parseDisconnectRecord, bleDisconnectText } =
    vm.runInNewContext(source + "\n({DISCONNECT_RECORD_OP, DISCONNECT_RECORD_REPLY, parseDisconnectRecord, bleDisconnectText})");
  const reply = [DISCONNECT_RECORD_REPLY, 0x34, 0x12, 0x08, 0xff, 0xff, 0x13];
  const record = parseDisconnectRecord(reply);
  assert.deepEqual(Array.from(record, ({count, reason}) => [count, reason]),
    [[0x1234, 0x08], [0xffff, 0x13]]);
  assert.equal(parseDisconnectRecord(reply.slice(0, 6)), null);
  assert.equal(parseDisconnectRecord([...reply, 0]), null);
  assert.equal(parseDisconnectRecord([0, ...reply.slice(1)]), null);
  assert.equal(bleDisconnectText(record, [31]), "");
  assert.equal(bleDisconnectText(null, [32]), "");
  assert.equal(bleDisconnectText(record, null), "");
  assert.equal(bleDisconnectText(record, [32]),
    "Last Bluetooth disconnect: slot 1: 0x08 (count 4660) · slot 2: 0x13 (count 65535)");

  const firmware = readFileSync(join(__dirname, "../OpenPuck/webusb_config.cpp"), "utf8");
  const protocol = readFileSync(join(__dirname, "../docs/PROTOCOL.md"), "utf8");
  assert.equal(Number(firmware.match(/SLOT_DISCONNECT_RECORD = (0x[\dA-F]+)/)[1]), DISCONNECT_RECORD_OP);
  const opcode = firmware.match(/SLOT_DISCONNECT_RECORD_REPLY = (0x[\dA-F]+)/)[1];
  assert.equal(Number(opcode), DISCONNECT_RECORD_REPLY);
  assert.ok(protocol.split("\n").find(line => line.includes("read Bluetooth disconnect records")).includes(opcode));
});
