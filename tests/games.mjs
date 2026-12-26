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
