import test from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import { games, choose } from "../src/games/index.ts";
import {
  room,
  enter,
  replay,
  reader,
  encode,
  localAddress,
} from "../src/network/session.ts";
test("local addresses and split or combined frames", () => {
  assert.ok(localAddress("192.168.43.1"));
  for (const ip of ["8.8.8.8", "10.0.0.256", "127.0.0.1", "010.2.2.2"])
    assert.ok(!localAddress(ip));
  const seen = [],
    read = reader((m) => seen.push(m));
  const m = encode({ name: "🎲" });
  read(m.slice(0, 4));
  read(m.slice(4) + m);
  assert.deepEqual(seen, [{ name: "🎲" }, { name: "🎲" }]);
  assert.throws(() => read("a".repeat(32769)));
});
for (const id of Object.keys(games))
  test("two peers agree • " + id, () => {
    const host = room(id);
    let f = host.initial(),
      guest = enter(host.join());
    assert.equal(host.play(2, 0, 0), undefined);
    for (let n = 0; n < 25 && !f.state.winner; n++) {
      const k = choose(games[id], f.state, () => 0.4);
      const result = host.play(f.state.turn, f.revision, k);
      assert.ok(result);
      assert.equal(host.play(f.state.turn, f.revision, k), undefined);
      guest = replay(guest, JSON.parse(encode(result.event)));
      f = result.frame;
      if (id === "sea") {
        assert.deepEqual(guest.state.shots, f.state.shots);
        assert.ok(
          guest.state.fleets[0].every(
            (v, i) => !v || guest.state.shots[1][i] === 2,
          ),
        );
      } else if (id === "memory") {
        assert.deepEqual(
          guest.state.deck,
          f.state.deck.map((v, i) => f.state.known[i] || 0),
        );
        assert.deepEqual({ ...guest.state, deck: f.state.deck }, f.state);
      } else assert.deepEqual(guest, f);
    }
  });
test("TCP loopback exchange", { timeout: 3000 }, async () => {
  const host = room("tic");
  const server = net.createServer((s) =>
    s.on(
      "data",
      reader((m) => s.end(encode(host.play(2, m.revision, m.action).event))),
    ),
  );
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const peer = net.connect(server.address().port, "127.0.0.1");
  try {
    const guest = replay(enter(host.join()), host.play(1, 0, 4).event);
    const event = await new Promise((resolve, reject) => {
      peer.on("error", reject);
      peer.on("data", reader(resolve));
      peer.write(encode({ revision: 1, action: 0 }));
    });
    assert.equal(replay(guest, event).state.b[0], 2);
  } finally {
    peer.destroy();
    server.close();
  }
});
