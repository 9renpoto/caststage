import { prepare, select, dialogue, verify } from "./logic.mjs";

const defaults = {
  user: "",
  hours: 24,
  requests: 1,
  model: "",
  voices: [0, 1],
  ollama: "",
  vvoxd: "",
  castd: "",
};

export function build() {
  const nodes = [];
  const connections = {};
  function add(name, type, typeVersion, parameters) {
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
  const code = (name, fn, body) =>
    add(name, "code", 2, { jsCode: fn.toString() + "\n" + body });
  const bearer = {
    authentication: "genericCredentialType",
    genericAuthType: "httpBearerAuth",
  };
  function http(name, parameters, response = {}) {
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
  const post = { method: "POST", sendBody: true, specifyBody: "json" };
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
    "const config = " +
      JSON.stringify(defaults, null, 2) +
      "\nreturn prepare(config, new Date().toISOString())",
  );
  http(
    "Public events",
    {
      ...bearer,
      url: "=https://api.github.com/users/{{ $json.user }}/events/public?per_page=100&page={{ $json.page }}",
    },
    { fullResponse: true, responseFormat: "json" },
  );
  code("Rank topics", select, "return select(" + config + ", $input.all())");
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
    name: "caststage | Public GitHub podcast",
    active: false,
    nodes,
    connections,
    settings: { executionOrder: "v1", timezone: "UTC" },
  };
}
