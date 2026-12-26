import test from "node:test";
import assert from "node:assert/strict";
import { start, move, blank } from "../src/games/base.ts";
import { tic, four, gomoku, ultimate } from "../src/games/lines.ts";
for (const [g, list] of [
  [tic, [0, 1, 4, 2, 8]],
  [four, [35, 36, 28, 29, 21, 22, 14]],
  [gomoku, [0, 15, 1, 16, 2, 17, 3, 18, 4]],
])
  test(g.title, () => {
    const s = list.reduce((s, i) => move(g, s, i), start(g));
    assert.equal(s.winner, 1);
    assert.equal(move(g, s, 5), s);
  });
test("forced sub-board", () => {
  const s = move(ultimate, start(ultimate), 10);
  assert.equal(s.target, 4);
  assert.equal(move(ultimate, s, 0), s);
  assert.equal(ultimate.moves(s).length, 9);
});
import { checkers, go, reversi } from "../src/games/strategy.ts";
test("jump chain is mandatory", () => {
  let s = start(checkers);
  s.b.fill(0);
  s.b[40] = 1;
  s.b[33] = s.b[19] = 2;
  assert.deepEqual(checkers.moves(s), [40 * 64 + 26]);
  s = move(checkers, s, 40 * 64 + 26);
  assert.equal(s.target, 26);
  assert.equal(move(checkers, s, 26 * 64 + 12).winner, 1);
});
test("reversi flips", () => {
  assert.equal(move(reversi, start(reversi), 19).b[27], 1);
});
test("Go captures and rejects suicide before pass scoring", () => {
  let s = start(go);
  s.b[0] = 2;
  s.b[1] = 1;
  s = move(go, s, 19);
  assert.equal(s.b[0], 0);
  assert.equal(move(go, s, 0), s);
  assert.equal(move(go, move(go, s, 361), 361).winner, 1);
});
import { ludo, track, dots, sea, snakes } from "../src/games/table.ts";
test("rolls and exact finish", () => {
  const s = start(snakes);
  s.extra[0] = 98;
  assert.equal(move(snakes, s, 0, () => 0.2).winner, 1);
  assert.equal(move(snakes, start(snakes), 0, () => 0.2).extra[0], 22);
  assert.equal(new Set(track).size, 52);
  let t = move(ludo, start(ludo), -1, () => 0.99);
  t = move(ludo, t, 0);
  assert.equal(t.extra[0], 0);
  assert.equal(t.turn, 1);
});
test("fleet has 17 targets and shots are immutable", () => {
  const s = start(sea);
  assert.equal(s.fleets[1].filter(Boolean).length, 17);
  const i = s.fleets[1].indexOf(1);
  assert.equal(move(sea, s, i).shots[0][i], 2);
  assert.equal(s.shots[0][i], 0);
});
test("box earns repeat turn", () => {
  const s = [1, 9, 11, 19].reduce((s, i) => move(dots, s, i), start(dots));
  assert.equal(s.b[10], 2);
  assert.equal(s.turn, 2);
});
import { choose, games } from "../src/games/index.ts";
for (const g of Object.values(games))
  test(g.title + " has legal offline turns", () => {
    let seed = 47;
    const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let s = start(g, 2, rng);
    for (let t = 0; t < 1000 && !s.winner; t++) {
      const next = move(g, s, choose(g, s, rng), rng);
      assert.notEqual(s, next);
      s = next;
    }
    assert.ok(s.winner);
  });
test("Go ko rejects immediate recapture", () => {
  const s = start(go);
  for (const i of [1, 19, 39]) s.b[i] = 1;
  for (const i of [20, 2, 22, 40]) s.b[i] = 2;
  const after = move(go, s, 21);
  assert.equal(after.b[20], 0);
  assert.equal(move(go, after, 20), after);
});
test("crowning ends a jump even with a backward capture available", () => {
  const s = start(checkers);
  s.b.fill(0);
  s.b[17] = 1;
  s.b[10] = s.b[12] = 2;
  const next = move(checkers, s, 17 * 64 + 3);
  assert.equal(next.turn, 2);
  assert.equal(next.b[3], 3);
});
test("Ludo captures on shared routes and requires exact home", () => {
  let s = start(ludo);
  s.extra[0] = 26;
  s.extra[4] = 1;
  s.roll = 1;
  assert.equal(move(ludo, s, 0).extra[4], -1);
  s.extra.splice(0, 4, 56, 56, 56, 55);
  s.roll = 2;
  assert.deepEqual(ludo.moves(s), []);
  s.roll = 1;
  assert.equal(move(ludo, s, 3).winner, 1);
});
test("Ultimate awards three boards in a row", () => {
  const s = start(ultimate);
  s.extra[0] = s.extra[1] = 1;
  s.b[6] = s.b[7] = 1;
  assert.equal(move(ultimate, s, 8).winner, 1);
});
test("stacked local seats rotate in all multiplayer games", () => {
  for (const g of [dots, ludo, snakes]) {
    const s = start(g, 4);
    s.turn = 4;
    assert.equal(move(g, s, g.moves(s)[0], () => 0).turn, 1);
  }
});
