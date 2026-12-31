import assert from "node:assert/strict";
import test from "node:test";
import {
  prepare,
  select,
  dialogue,
  verify,
} from "../workflows/github-podcast/logic.ts";

const origin = "https://fixture.invalid";
const config = {
  user: "fixture",
  model: "mock",
  voices: [2, 4],
  hours: 1,
  requests: 2,
  ollama: origin,
  vvoxd: origin,
  castd: origin,
};
const now = "2030-01-01T01:00:00Z";
const window = prepare(config, now)[0].json;
const page = (...body: unknown[]) => ({ json: { statusCode: 200, body } });

test("rank public event counts across pages without forwarding payloads", () => {
  const event = {
    id: "1",
    public: true,
    repo: { name: "example/demo" },
    created_at: "2030-01-01T00:00:00Z",
    type: "PushEvent",
    actor: { login: config.user },
    payload: { message: "discard" },
  };
  const pages = [
    page(event, { ...event, id: "2", type: "ReleaseEvent" }),
    page(
      event,
      { ...event, id: "3", type: "ReleaseEvent" },
      { ...event, id: "4", public: false },
      { ...event, id: "5", created_at: now },
    ),
  ];
  const [result] = select(window, pages);
  assert.deepEqual(JSON.parse(result.json.prompt), [
    ["example/demo ReleaseEvent", 2],
    ["example/demo PushEvent", 1],
  ]);
  assert.throws(() => select(window, [page()]));
  assert.deepEqual(select(window, [page(), page()]), []);
});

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
  assert.throws(() => select(window, [null, page()]));
});
