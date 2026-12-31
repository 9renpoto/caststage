import assert from "node:assert/strict";
import test from "node:test";
import {
  prepare,
  dialogue,
  verify,
} from "../workflows/github-podcast/logic.ts";

const origin = "https://fixture.invalid";
const config = {
  user: "fixture",
  model: "mock",
  voices: [2, 4],
  hours: 1,
  ollama: origin,
  vvoxd: origin,
  castd: origin,
};
const now = "2030-01-01T01:00:00Z";
const window = prepare(config, now)[0].json;
test("reject incomplete scripts and alternate configured speakers", () => {
  const script = {
    title: "Demo",
    description: "Test",
    turns: ["a", "b", "c", "d"],
  };
  const response = JSON.stringify(script);
  assert.throws(() => dialogue(window, { done: false, response }));
  const [item] = dialogue(window, { done: true, response });
  assert.deepEqual(
    item.json.segments.map((s) => s.voice),
    [2, 4, 2, 4],
  );
});

test("reject invalid credentials destinations and truncated frames", () => {
  assert.throws(() =>
    prepare({ ...config, castd: "http://fixture.invalid" }, now),
  );
  assert.throws(() => verify(Uint8Array.of(255, 251, 144, 0), "audio/mpeg"));
});

test("external data must pass runtime checks", () => {
  for (const invalid of [
    null,
    [],
    { ...config, hours: "1" },
    { ...config, voices: ["2", 4] },
  ])
    assert.throws(() => prepare(invalid, now));
  for (const response of [
    null,
    {},
    { done: true, response: "null" },
    { done: true, response: 42 },
  ])
    assert.throws(() => dialogue(window, response));
});
