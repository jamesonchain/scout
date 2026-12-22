export type CreditLevel = "healthy" | "low" | "empty";

/** How full the credits meter is (0–1) and whether to warn. */
export function creditMeter(balance: number, granted: number): { ratio: number; level: CreditLevel } {
  if (balance <= 0) return { ratio: 0, level: "empty" };
  const ratio = granted > 0 ? Math.min(1, balance / granted) : 1;
  const level: CreditLevel = balance <= 2 || ratio < 0.2 ? "low" : "healthy";
  return { ratio, level };
}
