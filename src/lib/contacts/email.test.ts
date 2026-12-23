import { describe, expect, it } from "vitest";
import { emailDomain, emailKind, isEmailSyntax, isOnDomain } from "./email";

describe("isEmailSyntax", () => {
  it("accepts ordinary business addresses", () => {
    for (const email of ["mail@headrowdental.com", "jane.doe+quotes@bloom-salon.co.uk", "a@b.io"]) {
      expect(isEmailSyntax(email)).toBe(true);
    }
  });

  it("rejects broken ones", () => {
    for (const email of ["@x.com", "x@", "x@@y.com", "x..y@z.com", "x@y", "x@-y.com", "x@y.c0m", ".x@y.com", "x y@z.com"]) {
      expect(isEmailSyntax(email)).toBe(false);
    }
  });
});

describe("emailKind", () => {
  it("flags shared inboxes", () => {
    expect(emailKind("info@acme.com")).toBe("role");
    expect(emailKind("Hello@acme.com")).toBe("role");
    expect(emailKind("front.desk@acme.com")).toBe("role");
  });

  it("treats a person's address as named", () => {
    expect(emailKind("aman.bharti@headrowdental.com")).toBe("named");
  });
});

describe("domains", () => {
  it("reads the domain and matches the business's own site", () => {
    expect(emailDomain("X@Acme.COM")).toBe("acme.com");
    expect(isOnDomain("jo@acme.com", "www.acme.com")).toBe(true);
    expect(isOnDomain("jo@mail.acme.com", "acme.com")).toBe(true);
    expect(isOnDomain("jo@gmail.com", "acme.com")).toBe(false);
    expect(isOnDomain("jo@notacme.com", "acme.com")).toBe(false);
    expect(isOnDomain("jo@acme.com", null)).toBe(false);
  });
});
