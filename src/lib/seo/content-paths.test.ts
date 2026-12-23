import { describe, expect, it } from "vitest";
import { POSTS } from "@/content/blog/posts";
import { SAMPLES } from "@/content/samples";
import { isUnknownContentPath } from "./content-paths";

describe("isUnknownContentPath", () => {
  it("flags slugs that do not exist", () => {
    expect(isUnknownContentPath("/blog/not-a-post")).toBe(true);
    expect(isUnknownContentPath("/examples/nobody")).toBe(true);
    expect(isUnknownContentPath("/for/dentists")).toBe(true);
  });

  it("allows real content", () => {
    expect(isUnknownContentPath(`/blog/${POSTS[0]!.slug}`)).toBe(false);
    expect(isUnknownContentPath(`/examples/${SAMPLES[0]!.slug}`)).toBe(false);
    expect(isUnknownContentPath("/for/agencies")).toBe(false);
    expect(isUnknownContentPath("/for/agencies/")).toBe(false);
  });

  it("leaves index pages, nested files and other routes alone", () => {
    expect(isUnknownContentPath("/blog")).toBe(false);
    expect(isUnknownContentPath("/blog/not-a-post/opengraph-image-abc123")).toBe(false);
    expect(isUnknownContentPath("/pricing")).toBe(false);
    expect(isUnknownContentPath("/r/abc")).toBe(false);
  });
});
