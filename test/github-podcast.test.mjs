import assert from "node:assert/strict";
import test from "node:test";
import workflow from "../generated/github-podcast.json" with { type: "json" };
import { prepare, verify } from "../workflows/github-podcast/logic.mjs";

const now = "2030-04-02T00:00:00Z";
const origin = "https://service.invalid";
const config = {
  user: "sample-account",
  hours: 24,
  requests: 1,
  voices: [1, 2],
  model: "mock",
  ollama: origin,
  vvoxd: origin,
  castd: origin,
};
const event = {
  id: "1",
  type: "PushEvent",
  public: true,
  actor: { login: config.user },
  repo: { name: "example/demo" },
  created_at: "2030-04-01T09:00:00Z",
  payload: { message: "excluded" },
};
const script = {
  title: "Demo",
  description: "Synthetic",
  turns: ["One", "Two", "Three", "Four"],
};
const node = (name) => workflow.nodes.find((n) => n.name === name);
const AsyncFunction = (async () => {}).constructor;
const context = { Configure: prepare(config, now) };
function run(name, items = [], buffer) {
  const fn = new AsyncFunction("$input", "$", node(name).parameters.jsCode);
  return fn.call(
    { helpers: { getBinaryDataBuffer: async () => buffer } },
    { all: () => items, first: () => items[0] },
    (key) => ({ first: () => context[key][0] }),
  );
}
const rank = (body) =>
  run("Rank topics", [{ json: { statusCode: 200, body } }]);
const speak = (value, done = true) =>
  run("Prepare speech", [{ json: { response: JSON.stringify(value), done } }]);

test("inactive, no bindings, single guarded path", async () => {
  assert.equal(workflow.active, false);
  await assert.rejects(run("Configure"), /Configure/);
  for (const [i, n] of workflow.nodes.entries()) {
    assert.ok(!n.credentials && !n.onError && !n.continueOnFail);
    assert.equal(
      workflow.connections[n.name]?.main[0][0].node,
      workflow.nodes[i + 1]?.name,
    );
  }
  for (const name of ["Public events", "Publish"])
    assert.equal(node(name).parameters.genericAuthType, "httpBearerAuth");
  assert.match(node("Public events").parameters.url, /events\/public/);
  assert.equal(workflow.nodes.at(-2).name, "Check audio");
  assert.equal(workflow.nodes.at(-1).parameters.method, "PUT");
  assert.throws(() => prepare({ ...config, requests: 4 }, now));
  assert.deepEqual(
    prepare({ ...config, requests: 3 }, now).map((i) => i.json.page),
    [1, 2, 3],
  );
});
test("reject nonpublic, unknown, out of window and unrelated events", async () => {
  const excluded = [
    { public: false },
    { public: undefined },
    { created_at: now },
    { actor: null },
    { created_at: "invalid" },
  ].map((fields, i) => ({ ...event, ...fields, id: String(i + 5) }));
  assert.deepEqual(await rank(excluded), []);
  const [item] = await rank([...excluded, event, event]);
  assert.deepEqual(JSON.parse(item.json.prompt), [
    ["example/demo PushEvent", 1],
  ]);
  await assert.rejects(run("Rank topics"), /Missing/);
});
test("stop on partial model output or broken audio", async () => {
  await assert.rejects(speak(script, false));
  await assert.rejects(speak({ ...script, turns: ["One"] }));
  await assert.rejects(speak({ ...script, title: "" }));
  const binary = { audio: { mimeType: "audio/mpeg" } };
  await assert.rejects(run("Check audio", [{ binary }], new Uint8Array(0)));
  assert.throws(() => verify([], "text/html"));
  // Frame headers with dummy bytes only, no synthesized content.
  const bytes = new Uint8Array(834);
  for (const i of [0, 417]) bytes.set([255, 251, 144, 0], i);
  await assert.rejects(run("Check audio", [{ binary }], bytes.slice(0, -1)));
  context["Prepare speech"] = await speak(script);
  const [item] = await run("Check audio", [{ binary }], bytes);
  assert.deepEqual(
    item.json.segments.map((s) => s.voice),
    [1, 2, 1, 2],
  );
  assert.equal(item.binary.audio.fileName, "episode.mp3");
  assert.equal(item.json.title, script.title);
});
