import { describe, expect, it } from "vitest";
import { isPrivateAddress, isPublicHost } from "./public-host";

describe("isPrivateAddress", () => {
  it.each(["127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1"])(
    "treats %s as private",
    (address) => {
      expect(isPrivateAddress(address)).toBe(true);
    },
  );

  it.each(["8.8.8.8", "104.21.3.4", "172.32.0.1", "2606:4700::1111"])("treats %s as public", (address) => {
    expect(isPrivateAddress(address)).toBe(false);
  });
});

describe("isPublicHost", () => {
  it("accepts a host that resolves to public addresses", async () => {
    expect(await isPublicHost("acme.com", async () => [{ address: "93.184.216.34" }])).toBe(true);
  });

  it("rejects a host with any private address", async () => {
    expect(
      await isPublicHost("acme.com", async () => [{ address: "93.184.216.34" }, { address: "10.0.0.5" }]),
    ).toBe(false);
  });

  it("rejects a host that does not resolve", async () => {
    expect(
      await isPublicHost("nope.invalid", async () => {
        throw new Error("ENOTFOUND");
      }),
    ).toBe(false);
  });

  it("checks literal IPs without a lookup", async () => {
    expect(await isPublicHost("127.0.0.1")).toBe(false);
  });
});
