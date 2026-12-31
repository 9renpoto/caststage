// Restrict field names using the API schema. Every value still needs validation.
export function record<T = Record<string, unknown>>(
  value: unknown,
): value is Partial<Record<keyof T, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
export function list(value: unknown): value is unknown[] {
  return Array.isArray(value);
}
export function response(input: unknown) {
  if (
    !record(input) ||
    !record(input.json) ||
    typeof input.json.statusCode !== "number"
  )
    throw Error("Invalid HTTP response");
  if (input.json.statusCode !== 200)
    throw Error("GitHub HTTP " + input.json.statusCode);
  return input.json.body;
}
