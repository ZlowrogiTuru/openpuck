const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const html = readFileSync(join(__dirname, "../docs/index.html"), "utf8");
const code = html.slice(html.indexOf("function cloneDeadline("), html.indexOf("function cloneLoad("));
const board = [0x10203040, 0x50607080];

function fixture({ version = 28, dongle = false, result = 0, shortOut = false,
                   wrongBoard = false, occupied = 0b1010, live = 0b1000 } = {}) {
  const elements = new Map(), writes = [], reads = [], events = [];
  let focused, reply, retired = false;

  function element() {
    return {
      children: [], open: false, hidden: false, textContent: "",
      classList: { contains: () => false },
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
  const dev = {
    async transferOut(endpoint, bytes) {
      writes.push(Array.from(bytes));
      assert.equal(endpoint, 2);
      assert.equal(bytes.length, bytes[0] === 0x2E ? 5 : 11);
      const inventory = bytes[0] === 0x2E;
      assert.ok(inventory || bytes[0] === 0x2F);
      const data = new DataView(new ArrayBuffer(16));
      data.setUint8(0, inventory ? 0xB0 : 0xB1);
      data.setUint8(1, 14);
      data.setUint32(2, new DataView(bytes.buffer).getUint32(1, true), true);
      data.setUint32(6, board[0], true);
      data.setUint32(10, board[1] + (!inventory && wrongBoard ? 1 : 0), true);
      data.setUint8(14, inventory ? occupied : bytes[5]);
      data.setUint8(15, inventory ? live : result);
      reply = data;
      if (!inventory && shortOut) return { status: "ok", bytesWritten: bytes.length - 1 };
      return { status: "ok", bytesWritten: bytes.length };
    },
    async transferIn(endpoint) {
      assert.equal(endpoint, 1);
      reads.push(endpoint);
      return { status: "ok", data: reply };
    },
    async close() { retired = true; }
  };
  const ctx = vm.createContext({
    $, Uint8Array, DataView, setTimeout, clearTimeout, dev, epIn: 1, epOut: 2,
    isDongle: dongle, lastP: [version], regularUSBTransfers: 0,
    inflight: false, backupBusy: false, lizardBusy: false, rfBusy: false,
    flightBusy: false, capturing: false, dfuBusy: false, cloneUSBActive: false,
    cloneWriting: false, cloneReading: false,
    crypto: { getRandomValues: arr => { arr[0] = 100; return arr; } },
    document: { createElement: element },
  });
  vm.runInContext(code + '\n' +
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
  };
}

function assertRemovalRequest(writes) {
  assert.deepEqual(writes, [
    [0x2E, 101, 0, 0, 0],
    [0x2F, 102, 0, 0, 0, 1, 101, 0, 0, 0, 0],
  ]);
}

test("four physical rows preserve holes and connected slots cannot be removed", async () => {
  const page = fixture();
  assert.equal(page.rows.length, 4);
  assert.deepEqual(page.rows.map(row => row.children[0].textContent),
    ["Steam RF slot 1", "Steam RF slot 2", "Steam RF slot 3", "Steam RF slot 4"]);
  assert.equal(page.status(1), "Checking…");
  await page.refresh();
  assert.deepEqual(page.rows.map((_, slot) => page.status(slot)),
    ["Free", "Paired · Offline", "Free", "Paired · Connected"]);
  assert.equal(page.button(1).disabled, false);
  assert.equal(page.button(3).disabled, true);
  page.button(3).onclick();
  assert.equal(page.$("#steamRfDialog").open, false);
  assert.deepEqual(page.writes, [[0x2E, 101, 0, 0, 0]]);
});

test("cancel and Escape restore focus and send no mutation while refresh is suspended", async () => {
  const page = fixture();
  await page.refresh();
  for (const dismiss of [
    () => page.$("#steamRfKeep").onclick(),
    () => page.$("#steamRfDialog").cancel({ preventDefault() {} })
  ]) {
    page.button(1).onclick();
    assert.equal(page.$("#steamRfDialog").open, true);
    assert.equal(page.focused(), page.$("#steamRfKeep"));
    assert.match(page.$("#steamRfDialogTitle").textContent, /slot 2/);
    assert.match(page.$("#steamRfDialogBody").textContent, /offline/);
    page.makeRefreshDue();
    await page.refresh();
    dismiss();
    assert.equal(page.$("#steamRfDialog").open, false);
    assert.equal(page.focused(), page.button(1));
  }
  assert.deepEqual(page.writes, [[0x2E, 101, 0, 0, 0]]);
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
