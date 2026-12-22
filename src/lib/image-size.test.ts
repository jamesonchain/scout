import { describe, expect, it } from "vitest";
import { imageSize } from "./image-size";

const bytes = (...values: number[]) => new Uint8Array(values);
const text = (value: string) => new TextEncoder().encode(value);

describe("imageSize", () => {
  it("reads png dimensions from the header", () => {
    const png = bytes(137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 1, 44, 0, 0, 0, 100);
    expect(imageSize(png, "image/png")).toEqual({ width: 300, height: 100 });
  });

  it("reads gif dimensions", () => {
    expect(imageSize(bytes(71, 73, 70, 56, 57, 97, 64, 1, 200, 0), "image/gif")).toEqual({ width: 320, height: 200 });
  });

  it("reads jpeg dimensions from the frame header, skipping other segments", () => {
    const jpeg = bytes(
      0xff, 0xd8,
      // APP0 segment, length 4 (two payload bytes).
      0xff, 0xe0, 0x00, 0x04, 0x00, 0x00,
      // SOF0: length, precision, height 480, width 640.
      0xff, 0xc0, 0x00, 0x11, 0x08, 0x01, 0xe0, 0x02, 0x80, 0x03,
    );
    expect(imageSize(jpeg, "image/jpeg")).toEqual({ width: 640, height: 480 });
  });

  it("reads svg width and height, or falls back to the viewBox", () => {
    expect(imageSize(text('<svg xmlns="x" width="120px" height="40">'), "image/svg+xml")).toEqual({ width: 120, height: 40 });
    expect(imageSize(text('<?xml?><svg viewBox="0 0 300 75" width="100%">'), "image/svg+xml")).toEqual({
      width: 300,
      height: 75,
    });
  });

  it("returns null for broken or mismatched data", () => {
    expect(imageSize(text("hello"), "image/png")).toBeNull();
    expect(imageSize(bytes(0xff, 0xd8, 0x00), "image/jpeg")).toBeNull();
    expect(imageSize(text("<svg>"), "image/svg+xml")).toBeNull();
    expect(imageSize(text("<svg>"), "image/webp")).toBeNull();
  });
});
