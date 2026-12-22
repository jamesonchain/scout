import { describe, expect, it } from "vitest";
import { findCopyrightYear } from "./copyright";

const now = new Date("2026-06-01T00:00:00Z");

describe("findCopyrightYear", () => {
  it("reads a © notice", () => {
    expect(findCopyrightYear("© 2019 Acme Plumbing", now)).toBe(2019);
  });

  it("reads the HTML entity and the word Copyright", () => {
    expect(findCopyrightYear("&copy; 2021 Acme", now)).toBe(2021);
    expect(findCopyrightYear("Copyright 2014. All rights reserved", now)).toBe(2014);
    expect(findCopyrightYear("(c) 2012 Acme", now)).toBe(2012);
  });

  it("takes the end of a year range", () => {
    expect(findCopyrightYear("© 2008 - 2015 Acme", now)).toBe(2015);
    expect(findCopyrightYear("Copyright 2010–2024", now)).toBe(2024);
    expect(findCopyrightYear("&copy; 2003 &ndash; 2011", now)).toBe(2011);
  });

  it("returns the latest year across several notices", () => {
    expect(findCopyrightYear("© 2016 Acme … Copyright 2018 Theme Co", now)).toBe(2018);
  });

  it("ignores implausible years", () => {
    expect(findCopyrightYear("© 1066 Hastings", now)).toBeNull();
    expect(findCopyrightYear("© 2099 Future", now)).toBeNull();
  });

  it("accepts next year for sites that roll over early", () => {
    expect(findCopyrightYear("© 2027", now)).toBe(2027);
  });

  it("returns null without a notice", () => {
    expect(findCopyrightYear("Founded in 1998. Call us today.", now)).toBeNull();
  });
});
