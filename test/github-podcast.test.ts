import { record, list } from "../workflows/github-podcast/guards.ts";
import assert from "node:assert/strict";
import test from "node:test";
import workflow from "../generated/github-podcast.json" with { type: "json" };
import { prepare, verify } from "../workflows/github-podcast/logic.ts";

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
  "Plan requests": [{ json: { kind: "events" } }],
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
const rank = (body: unknown) =>
  run("Rank topics", [{ json: { statusCode: 200, body } }]);
const speak = (value: unknown, done = true) =>
  run("Prepare speech", [{ json: { response: JSON.stringify(value), done } }]);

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
  assert.match(node("Search threads").parameters.url ?? "", /search\/issues/);
  assert.equal(workflow.nodes.at(-2)?.name, "Check audio");
  assert.equal(workflow.nodes.at(-1)?.parameters.method, "PUT");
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
  assert.ok(typeof item.json.prompt === "string");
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
  updated_at: event.created_at,
  comments_url: "https://ignored.invalid",
  pull_request: {},
};
const result = { total_count: 20, incomplete_results: false, items: [hit] };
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
    "is:public involves:sample-account updated:2030-04-01T00:00:00Z..2030-04-01T23:59:59Z",
  );
  for (const user of ["bad is:private", "x/y", "a--b", ["x"]])
    assert.throws(() => prepare({ ...config, user }, now));
});
test("only a complete zero result schedules public Events", async () => {
  const empty = { ...result, total_count: 0, items: [] };
  const jobs = await run("Plan requests", [page(empty)]);
  assert.equal(
    jobs[0].json.path,
    "/users/sample-account/events/public?per_page=100&page=1",
  );
  for (const response of [
    page(empty, 403),
    page(empty, 429),
    page({ ...empty, incomplete_results: true }),
    page({ ...empty, total_count: 1 }),
    page(result, 502),
  ])
    await assert.rejects(run("Plan requests", [response]));
  for (const fields of [
    { private: true },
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
      created_at: event.created_at,
      body: "b".repeat(500),
      user: { login: "excluded" },
    };
    const [item] = await run("Rank topics", [
      page([comment, { ...comment, created_at: now }]),
      page([{ submitted_at: event.created_at, body: "Feedback" }]),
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
      await assert.rejects(run("Rank topics", pages));
  } finally {
    context["Plan requests"] = previous;
  }
});

test("all exported Code nodes parse as standalone JavaScript", () => {
  for (const stage of workflow.nodes.filter(
    (n) => n.type === "n8n-nodes-base.code",
  )) {
    const body = javascript(stage.name);
    assert.doesNotMatch(body, /\brequire\(|\bimport\s/);
    compile("$input", "$", body);
  }
});

test("the typed builder and core agree with exported JavaScript", async () => {
  const { build } = await import("../workflows/github-podcast/workflow.ts");
  const { search, plan, summarize } = await import(
    "../workflows/github-podcast/discussions.ts"
  );
  const { select } = await import("../workflows/github-podcast/logic.ts");
  assert.deepEqual(build(), workflow);
  const window = search(prepare(config, now)[0].json)[0].json;
  const jobs = plan(window, [page(result)]);
  assert.deepEqual(await run("Plan requests", [page(result)]), jobs);
  const pages = [
    page([{ created_at: event.created_at, body: "Comment" }]),
    page([{ submitted_at: event.created_at, body: "Review" }]),
  ];
  const expected = summarize(window, jobs, pages, select);
  const previous = context["Plan requests"];
  try {
    context["Plan requests"] = jobs;
    const [output] = await run("Rank topics", pages);
    assert.deepEqual(output.json, expected[0].json);
  } finally {
    context["Plan requests"] = previous;
  }
  const fallback = plan(window, [
    page({ ...result, total_count: 0, items: [] }),
  ]);
  assert.deepEqual(
    summarize(window, fallback, [page([event])], select),
    select(window, [page([event])]),
  );
});

test("private access requires explicit scope and never falls back to Events", async () => {
  const { search, plan, summarize } = await import(
    "../workflows/github-podcast/discussions.ts"
  );
  const { select } = await import("../workflows/github-podcast/logic.ts");
  const scoped = {
    ...config,
    includePrivate: true,
    allowedRepos: ["Example/Demo"],
  };
  for (const allowedRepos of [
    [],
    Array(9).fill("a/b"),
    ["a/.."],
    ["a/b is:public"],
    ["a/b%20"],
    ["a/b/c"],
    [null],
    "a/b",
  ]) {
    assert.throws(() => prepare({ ...scoped, allowedRepos }, now));
  }
  for (const includePrivate of [false, "true", 1, null])
    assert.throws(() => prepare({ ...scoped, includePrivate }, now));
  const settings = search(prepare(scoped, now)[0].json);
  const window = settings[0].json;
  assert.match(
    decodeURIComponent(window.query),
    /^repo:example\/demo involves:sample-account updated:/,
  );
  const generated = compile(
    "Date",
    javascript("Configure").replace(
      /const config = [\s\S]+?\nreturn search/,
      "const config = " + JSON.stringify(scoped) + "\nreturn search",
    ),
  );
  assert.deepEqual(
    await generated(
      class extends Date {
        constructor(value = now) {
          super(value);
        }
      },
    ),
    settings,
  );
  const original = { ...context };
  try {
    context.Configure = settings;
    const empty = { ...result, total_count: 0, items: [] };
    assert.deepEqual(await run("Plan requests", [page(empty)]), []);
    assert.throws(() => select(window, [page([event])]));
    for (const code of [401, 403, 429])
      await assert.rejects(run("Plan requests", [page(empty, code)]));
    for (const fields of [
      { repository_url: "https://api.github.com/repos/example/other" },
      { repository: { visibility: "internal" } },
      { private: "true" },
      { repository: { full_name: "example/other" } },
    ]) {
      await assert.rejects(
        run("Plan requests", [
          page({ ...result, items: [{ ...hit, ...fields }] }),
        ]),
      );
    }
    const input = [page({ ...result, items: [{ ...hit, private: true }] })];
    const jobs = plan(window, input);
    assert.deepEqual(await run("Plan requests", input), jobs);
    assert.equal(1 + jobs.length, 4);
    assert.deepEqual(
      jobs.map((j) => j.json.path),
      [
        "/repos/example/demo/issues/7/comments?per_page=5",
        "/repos/example/demo/pulls/7/reviews?per_page=5",
        "/repos/example/demo",
      ],
    );
    context["Plan requests"] = jobs;
    const comment = {
      created_at: event.created_at,
      body: "Synthetic",
      issue_url: hit.repository_url + "/issues/7",
    };
    const review = {
      submitted_at: event.created_at,
      body: "Synthetic",
      pull_request_url: hit.repository_url + "/pulls/7",
    };
    const repo = {
      full_name: "example/demo",
      private: true,
      visibility: "private",
    };
    const pages = [page(Array(5).fill(comment)), page([review]), page(repo)];
    const [item] = await run("Rank topics", pages);
    assert.deepEqual(item.json, summarize(window, jobs, pages, select)[0].json);
    for (const invalid of [
      page({ ...repo, visibility: "public" }),
      page({ ...repo, full_name: "example/other" }),
      page({}),
      page(repo, 403),
    ])
      await assert.rejects(run("Rank topics", [pages[0], pages[1], invalid]));
    for (const invalid of [
      page(Array(6).fill(comment)),
      page([{ ...comment, issue_url: "https://ignored.invalid" }]),
      page([], 401),
      page([], 429),
    ])
      await assert.rejects(run("Rank topics", [invalid, pages[1], pages[2]]));
    await assert.rejects(
      run("Rank topics", [
        pages[0],
        page([
          { ...review, pull_request_url: hit.repository_url + "/pulls/8" },
        ]),
        pages[2],
      ]),
    );
    const issueJobs = plan(window, [
      page({ ...result, items: [{ ...hit, pull_request: undefined }] }),
    ]);
    assert.equal(issueJobs.length, 2);
    assert.equal(
      summarize(
        window,
        issueJobs,
        [page([]), page({ ...repo, private: false, visibility: "public" })],
        select,
      ).length,
      1,
    );
  } finally {
    Object.assign(context, original);
  }
});

test("one bounded search checks every allowed repository hit before selecting the latest", async () => {
  const { search, plan, summarize } = await import(
    "../workflows/github-podcast/discussions.ts"
  );
  const { select } = await import("../workflows/github-podcast/logic.ts");
  const scoped = {
    ...config,
    includePrivate: true,
    allowedRepos: ["Example/Demo", "EXAMPLE/demo", "Example/Next"],
  };
  const prepareSearch = (allowedRepos: string[]) =>
    search(prepare({ ...scoped, allowedRepos }, now)[0].json);
  const settings = prepareSearch(scoped.allowedRepos);
  const window = settings[0].json;
  assert.equal(settings.length, 1);
  assert.equal(window.candidates, 2);
  assert.match(
    decodeURIComponent(window.query),
    /^repo:example\/demo repo:example\/next involves:/,
  );
  assert.equal(
    prepareSearch(Array.from({ length: 8 }, (_, i) => "example/r" + i))[0].json
      .candidates,
    8,
  );
  assert.throws(
    () =>
      prepareSearch([
        "example/" + "a".repeat(100),
        "example/" + "b".repeat(100),
      ]),
    /256/,
  );
  const generated = compile(
    "Date",
    javascript("Configure").replace(
      /const config = [\s\S]+?\nreturn search/,
      "const config = " + JSON.stringify(scoped) + "\nreturn search",
    ),
  );
  assert.deepEqual(
    await generated(
      class extends Date {
        constructor(value = now) {
          super(value);
        }
      },
    ),
    settings,
  );
  assert.match(
    node("Search threads").parameters.url ?? "",
    /per_page=\{\{ \$json.candidates \}\}/,
  );
  const latest = {
    ...hit,
    repository_url: "https://api.github.com/repos/example/next",
    private: true,
    updated_at: "2030-04-01T20:00:00Z",
  };
  const input = (...items: unknown[]) => [page({ ...result, items })];
  const jobs = plan(window, input(hit, latest));
  assert.equal(1 + jobs.length, 4);
  for (const job of jobs)
    assert.match(job.json.path, /^\/repos\/example\/next(?:\/|$)/);
  const original = { ...context };
  try {
    context.Configure = settings;
    assert.deepEqual(await run("Plan requests", input(hit, latest)), jobs);
    assert.deepEqual(await run("Plan requests", input(latest, hit)), jobs);
    for (const bad of [
      input(latest),
      input(latest, {
        ...hit,
        repository_url: "https://api.github.com/repos/example/other",
      }),
      input(latest, null),
      input(hit, latest, hit),
    ])
      await assert.rejects(run("Plan requests", bad));
    context["Plan requests"] = jobs;
    const metadata = {
      full_name: "example/next",
      private: true,
      visibility: "private",
    };
    const pages = [page([]), page([]), page(metadata)];
    const [output] = await run("Rank topics", pages);
    assert.deepEqual(
      output.json,
      summarize(window, jobs, pages, select)[0].json,
    );
    await assert.rejects(
      run("Rank topics", [
        page([]),
        page([]),
        page({ ...metadata, full_name: "example/demo" }),
      ]),
    );
  } finally {
    Object.assign(context, original);
  }
});
