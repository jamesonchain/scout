import { describe, expect, it } from "vitest";
import { z } from "zod";
import { parseModelJson, toModelSchema } from "./schema";

describe("toModelSchema", () => {
  it("drops the $schema marker and keeps the shape", () => {
    const schema = toModelSchema(z.object({ headline: z.string().max(80), tags: z.array(z.string()).max(3) }));
    expect(schema).not.toHaveProperty("$schema");
    expect(schema).toMatchObject({
      type: "object",
      required: ["headline", "tags"],
      properties: { headline: { type: "string", maxLength: 80 }, tags: { type: "array", maxItems: 3 } },
    });
  });
});

describe("parseModelJson", () => {
  it("parses plain JSON", () => {
    expect(parseModelJson('{"a":1}')).toEqual({ a: 1 });
  });

  it("parses JSON wrapped in a code fence", () => {
    expect(parseModelJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(parseModelJson("```\n[1,2]\n```")).toEqual([1, 2]);
  });

  it("throws on text that is not JSON", () => {
    expect(() => parseModelJson("Sure! Here you go")).toThrow();
  });
});
