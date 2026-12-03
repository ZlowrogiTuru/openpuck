(async () => {
  if (!dev || backupBusy || capturing || flightBusy || lizardBusy || rfBusy) {
    throw new Error("Connect OpenPuck and close any active capture or transfer.");
  }

  const device = dev;
  const entries = [];
  const results = [];
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  const hex = bytes => Array.from(bytes, b => b.toString(16).padStart(2, "0")).join(" ");

  async function transfer(operation) {
    let timer;
    try {
      return await Promise.race([
        operation,
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error("WebUSB transfer timed out")), 3000);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  }

  async function write(bytes) {
    const data = Uint8Array.from(bytes);
    const reply = await transfer(device.transferOut(epOut, data));
    if (reply.status !== "ok" || reply.bytesWritten !== data.length) {
      throw new Error("WebUSB write failed");
    }
    entries.push({time: new Date().toISOString(), out: hex(data)});
  }

  async function read(marker, length) {
    for (let attempt = 0; attempt < 4; attempt++) {
      const reply = await transfer(device.transferIn(epIn, 256));
      if (reply.status !== "ok") throw new Error("WebUSB read failed");
      const data = new Uint8Array(reply.data.buffer, reply.data.byteOffset, reply.data.byteLength);
      entries.push({time: new Date().toISOString(), in: hex(data)});
      if (data[0] === marker && data[1] >= length && data.length >= data[1] + 2) {
        return data.subarray(2, data[1] + 2);
      }
    }
    throw new Error("Expected frame " + marker.toString(16));
  }

  async function status(request = true) {
    if (request) await write([0x01]);
    const payload = await read(0xA5, 253);
    if (payload[0] < 26 || payload[1] !== 14) {
      throw new Error("Firmware status v26+ in BLE mode is required");
    }
    return payload;
  }

  function check(payload, secondState, scanner, slot) {
    if ((payload[248] & 3) !== 3 || payload[246] !== 3 ||
        payload[247] !== secondState || payload[252] !== scanner ||
        payload[61 + slot * 3] !== 1) {
      throw new Error("Unexpected state: " + JSON.stringify({
        xbox1: payload[246], xbox2: payload[247], savedMask: payload[248],
        scanner: payload[252], steamRF: payload[61 + slot * 3], slot,
      }));
    }
  }

  let paused = false;
  backupBusy = true;
  try {
    for (let attempt = 0; inflight && attempt < 30; attempt++) await sleep(100);
    if (inflight || dev !== device) throw new Error("Panel transfer still active");

    const initial = await status();
    const activeSlots = [0, 1, 2, 3].filter(slot => initial[61 + slot * 3] === 1);
    if (activeSlots.length !== 1) throw new Error("Connect exactly one Steam RF controller");
    const slot = activeSlots[0];
    if (initial[0] >= 27 && [5, 7].includes(initial[247])) {
      const expectedScanner = initial[252];
      check(initial, initial[247], expectedScanner, slot);
      await write([0x2D]);
      let searching = await status(false);
      for (let attempt = 0; attempt < 15; attempt++) {
        if (searching[247] === 5 && searching[252] === 1) break;
        await sleep(200);
        searching = await status();
      }
      check(searching, 5, 1, slot);
    } else {
      check(initial, 5, 1, slot);
    }

    for (const [label, secondState, scanner, pause] of [
      ["scanner on", 5, 1, null],
      ["slot paused", 6, 0, 1],
      ["slot resumed", 5, 1, 0],
    ]) {
      let before;
      if (pause !== null) {
        await write([0x2C, 0x01, pause]);
        paused = Boolean(pause);
        before = await status(false);
        for (let attempt = 0; attempt < 15; attempt++) {
          if (before[247] === secondState && before[252] === scanner) break;
          await sleep(200);
          before = await status();
        }
      } else {
        before = await status();
      }
      check(before, secondState, scanner, slot);

      console.info("30 s:", label, "Steam RF slot", slot);
      await write([0x29, slot | 0x80]);
      if ((await read(0xAF, 33))[0] !== slot) throw new Error("Wrong RF trace slot");
      const start = performance.now();
      await sleep(30000);
      const elapsedMs = performance.now() - start;
      await write([0x29, slot]);
      const trace = await read(0xAF, 33);
      if (trace[0] !== slot) throw new Error("Wrong RF trace slot");
      const view = new DataView(trace.buffer, trace.byteOffset, trace.byteLength);
      const polls = view.getUint32(1, true);
      const missed = view.getUint32(5, true);
      const maxGapUs = view.getUint32(9, true);
      const result = {
        label, slot, elapsedMs, polls, missed, missedPercent: polls ? 100 * missed / polls : null,
        maxGapUs, endStatusVerified: false,
      };
      results.push(result);
      check(await status(), secondState, scanner, slot);
      result.endStatusVerified = true;
      if (!polls || missed > polls || elapsedMs > 30250) throw new Error("Invalid sample");
    }

    console.table(results);
    if (initial[0] >= 27) {
      await write([0x2D]);
      await status(false);
    }
    console.info("Turn on Xbox BLE 2 now. Waiting up to 60 seconds.");
    const deadline = performance.now() + 60000;
    let reconnected = false;
    while (performance.now() < deadline) {
      const payload = await status();
      if (payload[247] === 3 && (payload[248] & 2)) {
        reconnected = true;
        break;
      }
      await sleep(1000);
    }
    entries.push({reconnected});
    console.info("Xbox BLE 2 reconnected:", reconnected);
  } catch (error) {
    entries.push({error: error.message});
    console.error(error);
  } finally {
    if (paused && dev === device) {
      try {
        await write([0x2C, 0x01, 0x00]);
      } catch (error) {
        entries.push({resumeError: error.message});
      }
    }
    backupBusy = false;
    const url = URL.createObjectURL(new Blob(
      [JSON.stringify({results, entries}, null, 2)], {type: "application/json"},
    ));
    const link = document.createElement("a");
    link.href = url;
    link.download = "openpuck-rf-bench.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
})();
