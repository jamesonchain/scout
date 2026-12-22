import { z } from "zod";

/**
 * Turns a Zod schema into the plain JSON Schema object model APIs accept:
 * the `$schema` dialect marker is dropped because some providers reject it.
 */
export function toModelSchema(schema: z.ZodType): Record<string, unknown> {
  const json = z.toJSONSchema(schema, { target: "draft-2020-12", unrepresentable: "any" }) as Record<
    string,
    unknown
  >;
  const { $schema: _dialect, ...rest } = json;
  void _dialect;
  return rest;
}

/** Parses model output that should be JSON, tolerating a ```json fence. */
export function parseModelJson(text: string): unknown {
  const trimmed = text.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/.exec(trimmed);
  return JSON.parse(fenced ? fenced[1] : trimmed);
}
