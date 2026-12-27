import test from "node:test";
import assert from "node:assert/strict";
import { start } from "../src/games/base.ts";
import { games, choose, levels } from "../src/games/index.ts";
import { problem } from "../src/games/brain.ts";
test("each level offers legal opening moves on every board", () => {
  for (const g of Object.values(games)) {
    const s = start(g, 2),
      before = structuredClone(s);
    for (const level of levels)
      assert.ok(g.moves(s).includes(choose(g, s, () => 0.35, level)), g.title);
    assert.deepEqual(s, before);
  }
});
test("Moderate takes a winning five even with a competing immediate threat", () => {
  const s = start(games.gomoku, 2);
  s.b.fill(2, 0, 4);
  s.b.fill(1, 15, 19);
  assert.equal(
    choose(games.gomoku, s, () => 0),
    19,
  );
});
test("unseen cards and ship positions never influence selection", () => {
  for (const g of [games.memory, games.sea]) {
    const s = start(g, 2);
    const hidden = {
      ...s,
      deck: [],
      fleets: [],
      b: g === games.sea ? [] : s.b,
    };
    for (const level of levels)
      assert.equal(
        choose(g, s, () => 0.9, level),
        choose(g, hidden, () => 0.9, level),
      );
  }
});
test("math accuracy follows the chosen level", () => {
  const s = start(games.math, 2);
  assert.deepEqual(
    levels.map(
      (level) =>
        Array.from({ length: 100 }, (_, i) =>
          choose(games.math, s, () => i / 100, level),
        ).filter((v) => v === problem(s).correct).length,
    ),
    [48, 74, 96],
  );
});
import { winningLine } from "../src/games/lines.ts";
test("win strokes join both ends through the last move and skip draws", () => {
  for (const [g, line] of [
    [games.tic, [2, 4, 6]],
    [games.four, [14, 21, 28, 35]],
    [games.gomoku, [15, 16, 17, 18, 19, 20]],
  ]) {
    const s = start(g, 2);
    s.last = line[1];
    s.winner = 1;
    for (const i of line) s.b[i] = 1;
    assert.deepEqual(
      winningLine(g, s).sort((a, b) => a - b),
      [line[0], line.at(-1)],
    );
    s.winner = -1;
    assert.equal(winningLine(g, s), undefined);
  }
});
