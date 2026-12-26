import test from "node:test";
import assert from "node:assert/strict";
import config from "../app.json" with { type: "json" };
test("native platforms", () =>
  assert.deepEqual(config.expo.platforms, ["ios", "android"]));
