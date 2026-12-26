import assert from "node:assert/strict";
import test from "node:test";
import { memory, math, problem } from "../src/games/brain.ts";
import { start, move } from "../src/games/base.ts";
import { choose } from "../src/games/index.ts";
test("matching pairs keep the turn, misses pass and the AI remembers reveals", () => {
  let s = start(memory, 4, () => 0.999);
  s = move(memory, s, 0);
  assert.equal(move(memory, s, 0), s);
  s = move(memory, s, 1);
  assert.deepEqual(s.open, [0, 1]);
  assert.equal(s.turn, 2);
  s = move(memory, s, 8);
  assert.deepEqual(s.open, [8]);
  assert.equal(choose(memory, s), 0);
  for (let i = 0; i < 8; i++) {
    if (i) s = move(memory, s, i + 8);
    s = move(memory, s, i);
    assert.equal(move(memory, s, i), s);
  }
  assert.equal(s.winner, 2);
  assert.equal(s.extra[1], 8);
});
test("distinct answers, six rounds per seat and tied scores", () => {
  for (const n of [2, 3, 4]) {
    let s = start(math, n);
    for (let i = 0; i < 6 * n; i++) {
      const q = problem(s);
      assert.equal(new Set(q.choices).size, 4);
      assert.equal(q.choices[q.correct], q.answer);
      assert.equal(s.winner, 0);
      s = move(math, s, q.correct);
    }
    assert.equal(s.winner, -1);
    assert.deepEqual(s.extra, Array(n).fill(6));
  }
});
