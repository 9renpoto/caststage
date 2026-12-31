import type {
  Hit,
  Search,
  Comment,
  Review,
} from "../workflows/github-podcast/github.ts";
import { record, list } from "../workflows/github-podcast/guards.ts";
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { build } from "../workflows/github-podcast/workflow.ts";
import { prepare, verify } from "../workflows/github-podcast/logic.ts";

const workflow = build();
const now = "2030-04-02T00:00:00Z";
const origin = "https://service.invalid";
const config = {
  user: "sample-account",
  hours: 24,
  voices: [1, 2],
  model: "mock",
  ollama: origin,
  vvoxd: origin,
  castd: origin,
};
const timestamp = "2030-04-01T09:00:00Z";
const script = {
  title: "Demo",
  description: "Synthetic",
  turns: ["One", "Two", "Three", "Four"],
};
function node(name: string) {
  const result = workflow.nodes.find((n) => n.name === name);
  assert.ok(result);
  return result;
}
function javascript(name: string) {
  const source = node(name).parameters.jsCode;
  assert.ok(typeof source === "string");
  return source;
}
function compile(...parts: string[]) {
  const body = parts.pop();
  return Function(...parts, "return (async()=>{" + body + "\n})()");
}
const context: Record<string, unknown[]> = {
  Configure: prepare(config, now),
  "Plan requests": [],
};
async function run(name: string, items: unknown[] = [], buffer?: Uint8Array) {
  const fn = compile("$input", "$", javascript(name));
  const output: unknown = await fn.call(
    { helpers: { getBinaryDataBuffer: async () => buffer } },
    { all: () => items, first: () => items[0] },
    (key: string) => ({
      first: () => context[key][0],
      all: () => context[key],
    }),
  );
  assert.ok(list(output));
  return output.map((item) => {
    assert.ok(record(item) && record(item.json));
    return {
      json: item.json,
      ...("binary" in item ? { binary: item.binary } : {}),
    };
  });
}
const speak = (value: unknown, done = true) =>
  run("Prepare speech", [{ json: { response: JSON.stringify(value), done } }]);

test("the CLI export matches an independent build byte for byte", () => {
  const file = new URL("../generated/github-podcast.json", import.meta.url);
  const exported = readFileSync(file, "utf8");
  assert.equal(exported, JSON.stringify(workflow, null, 2) + "\n");
  assert.deepEqual(JSON.parse(exported), workflow);
  assert.doesNotMatch(
    exported,
    /"(credentials|pinData|authorization|accessToken|apiKey|password)"\s*:/i,
  );
  const defaults = javascript("Configure").match(
    /const config = (\{[\s\S]*?\})\nreturn search/,
  );
  assert.ok(defaults);
  assert.deepEqual(JSON.parse(defaults[1]), {
    user: "",
    hours: 24,
    model: "",
    voices: [0, 1],
    ollama: "",
    vvoxd: "",
    castd: "",
  });
});

test("inactive, no bindings, single guarded path", async () => {
  assert.equal(workflow.active, false);
  await assert.rejects(run("Configure"), /Configure/);
  for (const [i, n] of workflow.nodes.entries()) {
    assert.ok(
      !("credentials" in n) && !("onError" in n) && !("continueOnFail" in n),
    );
    assert.equal(
      Object.entries(workflow.connections).find(([key]) => key === n.name)?.[1]
        .main[0][0].node,
      workflow.nodes[i + 1]?.name,
    );
  }
  for (const name of ["Search threads", "Read GitHub pages", "Publish"])
    assert.equal(node(name).parameters.genericAuthType, "httpBearerAuth");
  assert.match(String(node("Search threads").parameters.url), /search\/issues/);
  assert.equal(workflow.nodes.at(-2)?.name, "Check audio");
  assert.equal(workflow.nodes.at(-1)?.parameters.method, "PUT");
  assert.match(
    String(node("Search threads").parameters.url),
    /sort=updated&order=desc&per_page=1$/,
  );
  assert.doesNotMatch(JSON.stringify(workflow), /\/events\//);
});
test("stop on partial model output or broken audio", async () => {
  await assert.rejects(speak(script, false));
  await assert.rejects(speak({ ...script, turns: ["One"] }));
  await assert.rejects(speak({ ...script, title: "" }));
  const binary = { audio: { mimeType: "audio/mpeg" } };
  await assert.rejects(run("Check audio", [{ binary }], new Uint8Array(0)));
  assert.throws(() => verify(new Uint8Array(), "text/html"));
  // Frame headers with dummy bytes only, no synthesized content.
  const bytes = new Uint8Array(834);
  for (const i of [0, 417]) bytes.set([255, 251, 144, 0], i);
  await assert.rejects(run("Check audio", [{ binary }], bytes.slice(0, -1)));
  context["Prepare speech"] = await speak(script);
  const [item] = await run("Check audio", [{ binary }], bytes);
  assert.ok(list(item.json.segments));
  assert.deepEqual(
    item.json.segments.map((s) => {
      assert.ok(record(s));
      return s.voice;
    }),
    [1, 2, 1, 2],
  );
  assert.ok(record(item.binary) && record(item.binary.audio));
  assert.equal(item.binary.audio.fileName, "episode.mp3");
  assert.equal(item.json.title, script.title);
});

const page = (body: unknown, statusCode = 200) => ({
  json: { body, statusCode },
});
const hit = {
  repository_url: "https://api.github.com/repos/example/demo",
  number: 7,
  title: "Synthetic change",
  body: "a".repeat(900),
  updated_at: timestamp,
  comments_url: "https://ignored.invalid",
  url: "https://api.github.com/repos/example/demo/issues/7",
  pull_request: { url: "https://api.github.com/repos/example/demo/pulls/7" },
};
const result = {
  total_count: 20,
  incomplete_results: false,
  items: [hit],
} satisfies Pick<
  Search["response"]["data"],
  "total_count" | "incomplete_results"
> & {
  items: Pick<
    Hit,
    "number" | "url" | "repository_url" | "updated_at" | "title" | "body"
  >[];
};
test("generated search validates login and bounds the inclusive range", async () => {
  const code = javascript("Configure");
  const fn = compile(
    "Date",
    code.replace(
      /const config = [\s\S]+?\nreturn search/,
      "const config = " + JSON.stringify(config) + "\nreturn search",
    ),
  );
  const [item] = await fn(
    class extends Date {
      constructor(value = now) {
        super(value);
      }
    },
  );
  assert.equal(
    decodeURIComponent(item.json.query),
    "involves:sample-account updated:2030-04-01T00:00:00Z..2030-04-01T23:59:59Z",
  );
  for (const user of ["bad is:private", "x/y", "a--b", ["x"]])
    assert.throws(() => prepare({ ...config, user }, now));
});
test("empty search stops and invalid responses throw", async () => {
  const empty = { ...result, total_count: 0, items: [] };
  assert.deepEqual(await run("Plan requests", [page(empty)]), []);
  for (const response of [
    page(empty, 401),
    page(empty, 422),
    page(empty, 403),
    page(empty, 429),
    page({ ...empty, incomplete_results: true }),
    page({ ...empty, total_count: 1 }),
    page(result, 502),
  ])
    await assert.rejects(run("Plan requests", [response]));
  for (const fields of [
    { url: hit.url + "1" },
    { pull_request: { url: hit.url } },
    { repository: { full_name: "example/other" } },
    { repository_url: "https://ignored.invalid/repos/a/b" },
    { repository_url: "https://api.github.com/repos/a/.." },
    { number: "1?x" },
    { updated_at: now },
  ])
    await assert.rejects(
      run("Plan requests", [
        page({ ...result, items: [{ ...hit, ...fields }] }),
      ]),
    );
});
test("bounded Issue and PR excerpts through generated nodes", async () => {
  const issue = await run("Plan requests", [
    page({ ...result, items: [{ ...hit, pull_request: undefined }] }),
  ]);
  assert.equal(issue.length, 1);
  const jobs = await run("Plan requests", [page(result)]);
  assert.deepEqual(
    jobs.map((j) => j.json.path),
    [
      "/repos/example/demo/issues/7/comments?per_page=5",
      "/repos/example/demo/pulls/7/reviews?per_page=5",
    ],
  );
  const previous = context["Plan requests"];
  context["Plan requests"] = jobs;
  try {
    const comment = {
      issue_url: hit.url,
      created_at: timestamp,
      body: "b".repeat(500),
      user: { login: "excluded" },
    } satisfies Pick<Comment, "issue_url" | "created_at" | "body"> & {
      user: Pick<NonNullable<Comment["user"]>, "login">;
    };
    const [item] = await run("Prepare excerpts", [
      page([comment, { ...comment, created_at: now }]),
      page([
        {
          pull_request_url: hit.pull_request.url,
          submitted_at: timestamp,
          body: "Feedback",
        } satisfies Pick<Review, "pull_request_url" | "submitted_at" | "body">,
      ]),
    ]);
    assert.ok(typeof item.json.prompt === "string");
    const topic: unknown = JSON.parse(item.json.prompt);
    assert.ok(record(topic) && typeof topic.description === "string");
    assert.equal(topic.description.length, 600);
    assert.deepEqual(topic.comments, ["b".repeat(300)]);
    assert.deepEqual(topic.reviews, ["Feedback"]);
    assert.doesNotMatch(item.json.prompt, /excluded|ignored/);
    for (const pages of [
      [page([])],
      [page([]), page([], 429)],
      [page(Array(6).fill(comment)), page([])],
      [page([{}]), page([])],
    ])
      await assert.rejects(run("Prepare excerpts", pages));
  } finally {
    context["Plan requests"] = previous;
  }
});

test("all exported Code nodes parse as standalone JavaScript", () => {
  for (const stage of workflow.nodes.filter(
    (n) => n.type === "n8n-nodes-base.code",
  )) {
    const body = javascript(stage.name);
    assert.doesNotMatch(body, /\brequire\(|\bimport\s|@octokit/);
    compile("$input", "$", body);
  }
});

test("the typed builder and core agree with exported JavaScript", async () => {
  const { search, plan, summarize } = await import(
    "../workflows/github-podcast/discussions.ts"
  );
  const window = search(prepare(config, now)[0].json)[0].json;
  const jobs = plan(window, [page(result)]);
  assert.deepEqual(await run("Plan requests", [page(result)]), jobs);
  const pages = [
    page([{ issue_url: hit.url, created_at: timestamp, body: "Comment" }]),
    page([
      {
        pull_request_url: hit.pull_request.url,
        submitted_at: timestamp,
        body: "Review",
      },
    ]),
  ];
  const expected = summarize(window, jobs, pages);
  const previous = context["Plan requests"];
  try {
    context["Plan requests"] = jobs;
    const [output] = await run("Prepare excerpts", pages);
    assert.deepEqual(output.json, expected[0].json);
  } finally {
    context["Plan requests"] = previous;
  }
});

test("GitHub controls visibility and detail links must match the selected thread", async () => {
  const original = context["Plan requests"];
  try {
    for (const visibility of ["private", "public", "internal"]) {
      const input = {
        ...hit,
        repository: {
          full_name: "example/demo",
          visibility,
          private: visibility !== "public",
        },
      };
      const jobs = await run("Plan requests", [
        page({ ...result, items: [input] }),
      ]);
      assert.equal(jobs.length, 2);
      context["Plan requests"] = jobs;
      assert.equal(
        (await run("Prepare excerpts", [page([]), page([])])).length,
        1,
      );
    }
    const row = {
      created_at: timestamp,
      submitted_at: timestamp,
      body: "Fixture",
    };
    for (const pages of [
      [page([{ ...row, issue_url: hit.url + "1" }]), page([])],
      [page([]), page([{ ...row, pull_request_url: hit.url }])],
      [page([row]), page([])],
      [page([], 403), page([])],
      [page([]), page([], 401)],
    ])
      await assert.rejects(run("Prepare excerpts", pages));
  } finally {
    context["Plan requests"] = original;
  }
});
