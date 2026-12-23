import { describe, expect, it } from "vitest";
import { messageCopySchema, modelMessageCopySchema } from "./message-schema";

const good = {
  opener: "Hi, I found Beauty Hair Salon on Google Maps but no website. Could I show you a simple one?",
  followUps: ["Just checking you saw my note about a website for the salon.", "Last message from me. Reply any time if you want a site."],
  callScript: {
    opening: "Hi, this is Ada from Lee Studio. Is this the owner of Beauty Hair Salon?",
    offer: "I build simple websites for salons so new customers can find you and book.",
    priceAnswer: "Most salon sites I build cost between $800 and $2,000, fixed before I start.",
  },
};

describe("message copy schemas", () => {
  it("accepts a well formed answer", () => {
    expect(messageCopySchema.parse(good)).toEqual(good);
  });

  it("drops extra follow ups from the model", () => {
    expect(modelMessageCopySchema.parse({ ...good, followUps: [...good.followUps, "A third one we did not ask for."] }).followUps).toHaveLength(2);
  });

  it("rejects an opener far too long for a text message", () => {
    expect(() => messageCopySchema.parse({ ...good, opener: "x".repeat(400) })).toThrow();
  });
});
