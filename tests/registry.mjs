import test from "node:test";
import assert from "node:assert/strict";
import { registry, catalog } from "../src/core/registry.ts";
test("only valid listings enter a registry", () => {
  const item = { id: "fixture", title: "Fixture", modes: ["solo"] };
  assert.deepEqual(registry([]), []);
  assert.equal(catalog.length, 24);
  assert.deepEqual(registry([item]), [item]);
  assert.throws(() => registry([item, item]));
  assert.throws(() => registry([{ ...item, id: " " }]));
  for (const modes of [[], ["unknown"], ["ai", "ai"]])
    assert.throws(() => registry([{ ...item, modes }]));
});

test("arcade games support solo, AI and two seats only", () => {
  for (const id of ["sumo", "blade"]) {
    assert.deepEqual(catalog.find((game) => game.id === id)?.modes, [
      "solo",
      "ai",
      "local2",
    ]);
  }
});
