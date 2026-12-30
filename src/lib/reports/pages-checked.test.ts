import { describe, expect, it } from "vitest";
import { pagesCheckedFrom, pagesCheckedLine } from "./pages-checked";

describe("pages checked", () => {
  it("names the homepage and the linked pages Scout read", () => {
    expect(pagesCheckedLine(["/"])).toBe("Pages checked: the homepage");
    expect(pagesCheckedLine(["/", "/contact", "/s/order"])).toBe("Pages checked: the homepage, /contact and /s/order");
  });

  it("reads them from a scan, and falls back to the homepage for older scans", () => {
    expect(pagesCheckedFrom({ pages: { checked: ["/", "/menu"] } }, "https://a.com/")).toEqual(["/", "/menu"]);
    expect(pagesCheckedFrom({ html: {} }, "https://a.com/")).toEqual(["/"]);
    expect(pagesCheckedFrom(null, "not a url")).toEqual(["/"]);
  });
});
