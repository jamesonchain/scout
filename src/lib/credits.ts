export type CreditLevel = "healthy" | "low" | "empty";

/** How full the credits meter is (0–1) and whether to warn. */
export function creditMeter(balance: number, granted: number): { ratio: number; level: CreditLevel } {
  if (balance <= 0) return { ratio: 0, level: "empty" };
  const ratio = granted > 0 ? Math.min(1, balance / granted) : 1;
  const level: CreditLevel = balance <= 2 || ratio < 0.2 ? "low" : "healthy";
  return { ratio, level };
}

/** Why a scan could not start for lack of credits, with what to do about it. */
export function notEnoughCreditsMessage(needed: number, balance: number): string {
  const leads = needed === 1 ? "this lead" : `these ${needed} leads`;
  const credits = `${needed} ${needed === 1 ? "credit" : "credits"}`;
  if (balance <= 0) return `You're out of credits. Scanning ${leads} needs ${credits}.`;
  return `Scanning ${leads} needs ${credits} and you have ${balance}. Select fewer leads or add credits.`;
}
