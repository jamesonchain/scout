import { describe, expect, it } from "vitest";
import { fail, invalid, keepValues, ok, submittedValues } from "./action-result";

describe("submittedValues", () => {
  it("keeps the form's text fields and leaves out files and React's hidden fields", () => {
    const data = new FormData();
    data.set("name", "Ada");
    data.set("hourlyRate", "fifty");
    data.set("whiteLabel", "on");
    data.set("$ACTION_ID_abc", "");
    data.set("logo", new File(["x"], "logo.png"));
    expect(submittedValues(data)).toEqual({ name: "Ada", hourlyRate: "fifty", whiteLabel: "on" });
  });
});

describe("keepValues", () => {
  const data = new FormData();
  data.set("city", "Lagos");

  it("attaches what was sent to a failure, with its errors", () => {
    expect(keepValues(invalid({ hourlyRate: "Hourly rate must be an amount like 50 or 1,250." }), data)).toEqual({
      ok: false,
      fieldErrors: { hourlyRate: "Hourly rate must be an amount like 50 or 1,250." },
      values: { city: "Lagos" },
    });
    expect(keepValues(fail("Only owners can do that."), data)).toEqual({ ok: false, error: "Only owners can do that.", values: { city: "Lagos" } });
  });

  it("leaves a success alone", () => {
    expect(keepValues(ok("Saved."), data)).toEqual({ ok: true, message: "Saved." });
  });
});
