import { record, list } from "./guards.ts";
export type Prepared = ReturnType<typeof prepare>[number]["json"];
export function prepare(config: unknown, now: string) {
  if (!record(config)) throw Error("Invalid config");
  const { user, hours, model, voices, ollama, vvoxd, castd } = config;
  if (
    typeof hours !== "number" ||
    typeof model !== "string" ||
    typeof ollama !== "string" ||
    typeof vvoxd !== "string" ||
    typeof castd !== "string" ||
    !list(voices) ||
    !voices.every(
      (v): v is number =>
        typeof v === "number" && Number.isSafeInteger(v) && v >= 0,
    ) ||
    typeof user !== "string" ||
    user.endsWith("-") ||
    user.includes("--") ||
    !/^[a-z0-9][a-z0-9-]{0,38}$/i.test(user) ||
    !user ||
    !Number.isInteger(hours) ||
    hours < 1 ||
    hours > 720 ||
    !model.trim() ||
    voices.length !== 2 ||
    new Set(voices).size !== 2 ||
    ![ollama, vvoxd, castd].every((url) =>
      /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(url),
    )
  ) {
    throw Error("Configure account, window, model, voices and HTTPS origins");
  }
  const end = Math.floor(Date.parse(now) / 1000) * 1000;
  if (!Number.isFinite(end)) throw Error("Invalid time");
  return [
    {
      json: {
        user,
        hours,
        model,
        voices,
        ollama,
        vvoxd,
        castd,
        start: end - hours * 3600000,
        end,
      },
    },
  ];
}

export function dialogue(config: Prepared, result: unknown) {
  if (!record(result) || typeof result.response !== "string")
    throw Error("Invalid generation");
  if (result.done !== true || result.done_reason === "length" || result.error)
    throw Error("Incomplete generation");
  const parsed: unknown = JSON.parse(result.response);
  if (!record(parsed)) throw Error("Invalid script");
  const { title, description, turns } = parsed;
  function clean(s: unknown) {
    if (
      typeof s !== "string" ||
      !s.trim() ||
      s.length > 240 ||
      /[<>\u0000-\u001f]/.test(s)
    )
      throw Error("Invalid text");
    return s.trim().replace(/\s+/g, " ");
  }
  if (!list(turns) || turns.length < 4 || turns.length > 12 || turns.length % 2)
    throw Error("Invalid dialogue");
  return [
    {
      json: {
        title: clean(title),
        description: clean(description),
        published_at: new Date(config.end).toISOString(),
        segments: turns.map((s, i) => ({
          voice: config.voices[i % 2],
          text: clean(s),
        })),
      },
    },
  ];
}

// Accept a contiguous MPEG Layer III stream with an optional leading ID3v2 tag.
export function verify(data: Uint8Array, mime: unknown) {
  if (mime !== "audio/mpeg") throw Error("Expected MP3");
  let offset = 0;
  if (data[0] === 73 && data[1] === 68 && data[2] === 51) {
    offset = 10 + data.slice(6, 10).reduce((size, n) => size * 128 + n, 0);
  }
  let frames = 0;
  while (offset < data.length) {
    const [sync, flags, info] = data.slice(offset, offset + 3);
    const version = (flags >> 3) & 3;
    const rate =
      [44100, 48000, 32000][(info >> 2) & 3] /
      (version === 3 ? 1 : version === 2 ? 2 : 4);
    const kbps = (
      version === 3
        ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
        : [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]
    )[info >> 4];
    if (
      sync !== 255 ||
      (flags & 230) !== 226 ||
      version === 1 ||
      !rate ||
      !kbps
    )
      throw Error("Invalid frame");
    offset +=
      Math.floor(((version === 3 ? 144000 : 72000) * kbps) / rate) +
      ((info >> 1) & 1);
    frames++;
  }
  if (frames < 2 || offset !== data.length) throw Error("Incomplete MP3");
}
