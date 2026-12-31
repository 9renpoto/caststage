import type { Search } from "./github.ts";
import { search, plan, summarize } from "./discussions.ts";
import { prepare, dialogue, verify } from "./logic.ts";

import { record, list, response } from "./guards.ts";
type Params = Record<string, unknown>;
type Stage = {
  id: string;
  name: string;
  type: string;
  typeVersion: number;
  position: [number, number];
  parameters: Params;
};
type Links = Record<
  string,
  { main: { node: string; type: "main"; index: number }[][] }
>;
type Bearer = {
  authentication: "genericCredentialType";
  genericAuthType: "httpBearerAuth";
};
type Post = { method: "POST"; sendBody: true; specifyBody: "json" };
type Request = { url: string } & (
  | (Bearer & { method?: never })
  | (Post & { jsonBody: string })
  | (Bearer & {
      method: "PUT";
      sendBody: true;
      contentType: "multipart-form-data";
      bodyParameters: {
        parameters: (
          | {
              parameterType: "formBinaryData";
              name: "audio";
              inputDataFieldName: "audio";
            }
          | { parameterType: string; name: string; value: string }
        )[];
      };
    })
);
type ResponseOptions =
  | { responseFormat: "json"; fullResponse?: boolean }
  | { responseFormat: "file"; outputPropertyName: "audio" }
  | Record<string, never>;
const defaults: Omit<import("./logic.ts").Prepared, "start" | "end"> = {
  user: "",
  hours: 24,
  model: "",
  voices: [0, 1],
  ollama: "",
  vvoxd: "",
  castd: "",
};

export function build() {
  const nodes: Stage[] = [];
  const connections: Links = {};
  function add(
    name: string,
    type: "code" | "httpRequest" | "scheduleTrigger",
    typeVersion: number,
    parameters: Params,
  ) {
    const previous = nodes.at(-1);
    if (previous)
      connections[previous.name] = {
        main: [[{ node: name, type: "main", index: 0 }]],
      };
    nodes.push({
      id: "stage-" + nodes.length,
      name,
      type: "n8n-nodes-base." + type,
      typeVersion,
      position: [nodes.length * 240, 0],
      parameters,
    });
  }
  const code = (
    name: string,
    fn: (...args: never[]) => unknown,
    body: string,
  ) =>
    add(name, "code", 2, {
      jsCode: [record, list, response, fn].join("\n") + "\n" + body,
    });
  const bearer: Bearer = {
    authentication: "genericCredentialType",
    genericAuthType: "httpBearerAuth",
  };
  function http(
    name: string,
    parameters: Request,
    response: ResponseOptions = {},
  ) {
    add(name, "httpRequest", 4.2, {
      ...parameters,
      options: {
        timeout: 900000,
        redirect: { redirect: { followRedirects: false } },
        response: { response },
      },
    });
  }
  const config = "$('Configure').first().json";
  const post: Post = { method: "POST", sendBody: true, specifyBody: "json" };
  add("Daily", "scheduleTrigger", 1.2, {
    rule: {
      interval: [
        {
          field: "days",
          daysInterval: 1,
          triggerAtHour: 7,
          triggerAtMinute: 0,
        },
      ],
    },
  });
  code(
    "Configure",
    prepare,
    search.toString() +
      "\nconst config = " +
      JSON.stringify(defaults, null, 2) +
      "\nreturn search(prepare(config, new Date().toISOString())[0].json)",
  );
  const page: ResponseOptions = { fullResponse: true, responseFormat: "json" };
  const searchParams = {
    q: "{{ $json.query }}",
    sort: "updated",
    order: "desc",
    per_page: 1,
  } satisfies Search["parameters"];
  http(
    "Search threads",
    {
      ...bearer,
      url:
        "=https://api.github.com/search/issues?" +
        Object.entries(searchParams)
          .map(([key, value]) => key + "=" + value)
          .join("&"),
    },
    page,
  );
  code("Plan requests", plan, "return plan(" + config + ", $input.all())");
  http(
    "Read GitHub pages",
    { ...bearer, url: "=https://api.github.com{{ $json.path }}" },
    page,
  );
  code(
    "Prepare excerpts",
    summarize,
    "return summarize(" + config + ", $('Plan requests').all(), $input.all())",
  );
  http(
    "Write script",
    {
      ...post,
      url: "={{ " + config + ".ollama }}/api/generate",
      jsonBody: "={{ JSON.stringify($json) }}",
    },
    { responseFormat: "json" },
  );
  code(
    "Prepare speech",
    dialogue,
    "return dialogue(" + config + ", $input.first().json)",
  );
  http(
    "Synthesize",
    {
      ...post,
      url: "={{ " + config + ".vvoxd }}/v1/audio/dialogue",
      jsonBody:
        '={{ JSON.stringify({segments:$json.segments,response_format:"mp3"}) }}',
    },
    { responseFormat: "file", outputPropertyName: "audio" },
  );
  code(
    "Check audio",
    verify,
    `
const binary = $input.first().binary
verify(await this.helpers.getBinaryDataBuffer(0,'audio'), binary.audio.mimeType)
binary.audio.fileName = 'episode.mp3'
return [{json:$('Prepare speech').first().json,binary}]`,
  );
  http("Publish", {
    ...bearer,
    method: "PUT",
    url:
      "={{ " +
      config +
      ".castd }}/api/episodes/github-{{ " +
      config +
      ".user }}-{{ " +
      config +
      ".end }}",
    sendBody: true,
    contentType: "multipart-form-data",
    bodyParameters: {
      parameters: [
        {
          parameterType: "formBinaryData",
          name: "audio",
          inputDataFieldName: "audio",
        },
        ...["title", "description", "published_at"].map((name) => ({
          parameterType: "formData",
          name,
          value: "={{ $json." + name + " }}",
        })),
      ],
    },
  });
  return {
    name: "caststage | GitHub podcast",
    active: false,
    nodes,
    connections,
    settings: { executionOrder: "v1", timezone: "UTC" },
  };
}
