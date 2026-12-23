import { describe, expect, it, vi } from "vitest";
import { checkMxForDomains, hasMxRecords } from "./mx";

const fail = (code: string) => Object.assign(new Error(code), { code });

describe("hasMxRecords", () => {
  it("is true for a domain with mail servers", async () => {
    await expect(hasMxRecords("acme.com", async () => [{ exchange: "mx.acme.com", priority: 10 }])).resolves.toBe(true);
  });

  it("is false for a null MX or a domain with no records", async () => {
    await expect(hasMxRecords("acme.com", async () => [{ exchange: ".", priority: 0 }])).resolves.toBe(false);
    await expect(hasMxRecords("nope.invalid", async () => Promise.reject(fail("ENOTFOUND")))).resolves.toBe(false);
    await expect(hasMxRecords("acme.com", async () => Promise.reject(fail("ENODATA")))).resolves.toBe(false);
  });

  it("is unknown when the lookup itself fails", async () => {
    await expect(hasMxRecords("acme.com", async () => Promise.reject(fail("ETIMEOUT")))).resolves.toBeNull();
  });
});

describe("checkMxForDomains", () => {
  it("looks each domain up once", async () => {
    const resolve = vi.fn(async () => [{ exchange: "mx.x.com", priority: 1 }]);
    const answers = await checkMxForDomains(["a.com", "A.com", "b.com"], resolve);
    expect(resolve).toHaveBeenCalledTimes(2);
    expect([...answers]).toEqual([
      ["a.com", true],
      ["b.com", true],
    ]);
  });
});
