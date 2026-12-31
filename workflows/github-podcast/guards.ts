export function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
export function list(value: unknown): value is unknown[] {
  return Array.isArray(value);
}
export function response(input: unknown) {
  if (!record(input) || !record(input.json) || input.json.statusCode !== 200)
    throw Error("Invalid HTTP response");
  return input.json.body;
}
