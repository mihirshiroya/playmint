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
