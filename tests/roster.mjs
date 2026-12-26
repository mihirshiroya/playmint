import test from "node:test";
import assert from "node:assert/strict";
import { buildRoster, initial, limit, modes } from "../src/core/roster.ts";
test("occupied seats and fallbacks", () => {
  assert.equal(initial.mode, "local2");
  assert.deepEqual(
    modes.map((mode) => buildRoster({ ...initial, mode }).length),
    [1, 2, 2, 3, 4],
  );
  assert.equal(
    buildRoster({ ...initial, names: ["  ", "", "", ""] })[0].name,
    "Player 1",
  );
});
test("UTF-16 boundary", () => {
  for (const n of [18, 19]) assert.equal(limit("a".repeat(n)).length, 18);
  for (const n of [16, 17])
    assert.equal(
      limit("a".repeat(n) + "😀"),
      "a".repeat(n) + (n === 16 ? "😀" : ""),
    );
});
test("mode changes preserve duplicates and hidden humans", () => {
  const names = Object.freeze(["Jo", "Jo", "Sam", "Val"]);
  const seats = (mode) => buildRoster({ mode, names });
  const four = seats("local4");
  assert.deepEqual(
    four.map((s) => s.name),
    names,
  );
  assert.deepEqual(seats("solo"), four.slice(0, 1));
  assert.deepEqual(seats("ai")[1], {
    number: 2,
    name: "Computer",
    control: "computer",
  });
  assert.deepEqual(seats("local4"), four);
});
