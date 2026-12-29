import test from "node:test";
import assert from "node:assert/strict";
import { arcadeChannel } from "../src/network/arcade.ts";
import { encode, reader } from "../src/network/session.ts";

for (const id of ["sumo", "blade"])
  test(
    id + " delivers first inputs during mount and handles simultaneous pauses",
    () => {
      const host = arcadeChannel(id, 1, (msg) => readGuest(encode(msg)));
      const guest = arcadeChannel(id, 2, (msg) => readHost(encode(msg)));
      const readGuest = reader(guest.receive),
        readHost = reader(host.receive);
      const events = [],
        hostPaused = [],
        guestPaused = [];
      host.link.send({ tick: 1 });
      host.link.setPaused(true);
      const stop = guest.link.subscribe((msg) => events.push(msg));
      guest.link.onPause((p) => guestPaused.push(p));
      host.link.onPause((p) => hostPaused.push(p));
      guest.link.setPaused(true);
      host.link.setPaused(false);
      assert.deepEqual(guestPaused, [true, false]);
      assert.deepEqual(hostPaused, [false, true]);
      guest.link.setPaused(false);
      assert.deepEqual(hostPaused, [false, true, false]);
      host.link.send({ tick: 2 });
      stop();
      host.link.send({ tick: 3 });
      assert.deepEqual(events, [{ tick: 1 }, { tick: 2 }]);
      guest.link.subscribe((msg) => events.push(msg));
      assert.deepEqual(events.at(-1), { tick: 3 });
      assert.throws(() => guest.receive({ payload: [] }));
    },
  );
