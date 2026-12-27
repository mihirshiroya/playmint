import test from "node:test";
import assert from "node:assert/strict";
import { resultTone, actionTone } from "../src/ui/sounds.ts";
test("only the winner hears the fanfare, except on a shared phone", () => {
  assert.equal(resultTone(-1, 2), "draw");
  assert.equal(resultTone(2, 1), "finish");
  assert.equal(resultTone(1, 2), "finish");
  assert.equal(resultTone(2, 2), "win");
  assert.equal(resultTone(2), "win");
});
test("feedback distinguishes misses, moves and scoring", () => {
  assert.equal(actionTone("memory", "No match"), "miss");
  assert.equal(actionTone("math", "Missed · 5 + 2 = 7"), "miss");
  assert.equal(actionTone("math", "Correct! 5 + 2 = 7"), "reward");
  assert.equal(actionTone("dots", "Claimed 1 · Play again"), "reward");
  assert.equal(actionTone("dots", ""), "link");
  assert.equal(actionTone("sea", "A5 · Hit"), "capture");
});
