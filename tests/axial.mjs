import test from "node:test";
import assert from "node:assert/strict";
import { start, move } from "../src/games/base.ts";
import {
  hex,
  havannah,
  disk,
  star,
  chinese,
  pack,
} from "../src/games/axial.ts";
test("Hex connects both directions", () => {
  for (const p of [1, 2]) {
    const s = start(hex);
    s.turn = p;
    for (let i = 0; i < 10; i++) s.b[i * (p === 1 ? 11 : 1)] = p;
    assert.equal(move(hex, s, p === 1 ? 110 : 10).winner, p);
  }
});
test("Havannah recognizes bridges, forks and rings", () => {
  for (const [name, cells] of [
    ["Bridge", [4, 5, 6, 7, 8]],
    ["Ring", disk.near[40]],
    ["Fork", [6, 15, 24, 33, 42, 41, 40, 39, 38, 37, 46, 55, 64, 73, 36 + 9]],
  ]) {
    const s = start(havannah);
    for (const i of cells.slice(0, -1)) s.b[i] = 1;
    assert.equal(move(havannah, s, cells.at(-1)).message, name);
  }
});
test("121 holes, ten per camp and chained jumps", () => {
  assert.equal(star.cells.length, 121);
  for (const n of [2, 3, 4]) {
    const s = start(chinese, n);
    for (let p = 1; p <= n; p++)
      assert.equal(s.b.filter((v) => v === p).length, 10);
  }
  const s = start(chinese);
  s.b.fill(0);
  s.b[144] = 1;
  s.b[145] = s.b[147] = 2;
  assert.ok(chinese.moves(s).includes(pack(144, 148)));
});
import {
  island,
  originals,
  market,
  pulse,
  flock,
  resource,
} from "../src/games/islands.ts";
import { choose } from "../src/games/index.ts";
for (const g of [hex, havannah, chinese, ...Object.values(originals)])
  test(g.title + " finishes with legal moves", () => {
    for (const n of g.multi ? [2, 3, 4] : [2]) {
      let s = start(g, n);
      for (let t = 0; t < 600 && !s.winner; t++) {
        const next = move(
          g,
          s,
          choose(g, s, () => 0.5),
        );
        assert.notEqual(next, s);
        s = next;
      }
      assert.ok(s.winner);
    }
  });
test("resource sets are consumed", () => {
  let s = start(market);
  for (const kind of [0, 1, 2]) {
    s.turn = 1;
    s = move(
      market,
      s,
      island.cells.find((i) => resource(i) === kind),
    );
  }
  assert.deepEqual(s.shots[0], [0, 0, 0]);
  assert.ok(s.extra[0] >= 7);
});
test("outward slide and conserved flock sizes", () => {
  const s = start(pulse);
  s.b[25] = 2;
  assert.equal(move(pulse, s, 24).b[26], 2);
  const f = start(flock);
  assert.equal(
    move(flock, f, flock.moves(f)[0]).extra.reduce((a, b) => a + b),
    32,
  );
});
test("Drift pursues the center and scores without abandoning it", () => {
  const g = originals.drift;
  let s = start(g);
  for (let i = 0; i < 4; i++)
    s = move(
      g,
      s,
      choose(g, s, () => 0.5),
    );
  assert.ok(s.extra[0] >= 1);
  assert.equal(s.b[24], 1);
});
test("Chinese Checkers ends with the tenth marble", () => {
  const s = start(chinese);
  s.b.fill(0);
  for (const i of star.cells) if (star.coords(i)[1] > 4) s.b[i] = 1;
  s.b[13 * 17 + 7] = 0;
  s.b[12 * 17 + 7] = 1;
  assert.equal(move(chinese, s, pack(12 * 17 + 7, 13 * 17 + 7)).winner, 1);
});
