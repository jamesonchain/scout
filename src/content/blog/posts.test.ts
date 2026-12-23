import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { POSTS, getPost } from "./posts";

describe("blog posts", () => {
  it("has an mdx file for every post", () => {
    for (const post of POSTS) {
      expect(existsSync(path.join(__dirname, `${post.slug}.mdx`)), post.slug).toBe(true);
    }
  });

  it("lists posts newest first with unique slugs and valid dates", () => {
    const slugs = POSTS.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const post of POSTS) expect(post.publishedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const dates = POSTS.map((p) => p.publishedAt);
    expect([...dates].sort().reverse()).toEqual(dates);
  });

  it("finds a post by slug", () => {
    expect(getPost(POSTS[0]!.slug)).toBe(POSTS[0]);
    expect(getPost("nope")).toBeUndefined();
  });
});
