import { describe, expect, it } from "vitest";
import { locate, moveCard, POSITION_STEP, positionAfterMove, positionBetween, type Board } from "./board";

const board: Board = { new: ["a", "b", "c"], contacted: ["d"], won: [] };

describe("positionBetween", () => {
  it("starts an empty column at one step", () => expect(positionBetween(null, null)).toBe(POSITION_STEP));
  it("goes a step before the first card", () => expect(positionBetween(null, 2048)).toBe(1024));
  it("goes a step after the last card", () => expect(positionBetween(2048, null)).toBe(3072));
  it("splits the gap between two cards", () => expect(positionBetween(1024, 2048)).toBe(1536));
});

describe("locate", () => {
  it("finds a card's stage and index", () => expect(locate(board, "c")).toEqual({ stageId: "new", index: 2 }));
  it("is null for an unknown card", () => expect(locate(board, "zzz")).toBeNull());
});

describe("moveCard", () => {
  it("moves a card to another stage at an index", () => {
    expect(moveCard(board, "b", "contacted", 0)).toEqual({ new: ["a", "c"], contacted: ["b", "d"], won: [] });
  });

  it("reorders within a stage", () => {
    expect(moveCard(board, "a", "new", 2).new).toEqual(["b", "c", "a"]);
  });

  it("clamps the index to the column", () => {
    expect(moveCard(board, "a", "won", 99).won).toEqual(["a"]);
    expect(moveCard(board, "c", "new", -3).new).toEqual(["c", "a", "b"]);
  });

  it("does not change the input", () => {
    moveCard(board, "a", "won", 0);
    expect(board).toEqual({ new: ["a", "b", "c"], contacted: ["d"], won: [] });
  });

  it("ignores unknown cards and stages", () => {
    expect(moveCard(board, "zzz", "won", 0)).toBe(board);
    expect(moveCard(board, "a", "nowhere", 0)).toBe(board);
  });
});

describe("positionAfterMove", () => {
  const positions = { a: 1024, b: 2048, c: 3072, d: 1024 };

  it("sits between its new neighbours", () => {
    expect(positionAfterMove(moveCard(board, "d", "new", 1), "d", positions)).toBe(1536);
  });

  it("goes before the first card", () => {
    expect(positionAfterMove(moveCard(board, "c", "new", 0), "c", positions)).toBe(0);
  });

  it("goes after the last card", () => {
    expect(positionAfterMove(moveCard(board, "a", "contacted", 1), "a", positions)).toBe(2048);
  });

  it("starts an empty column", () => {
    expect(positionAfterMove(moveCard(board, "a", "won", 0), "a", positions)).toBe(POSITION_STEP);
  });
});
