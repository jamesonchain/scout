/** Months in a yearly cycle after the first, which the order itself pays for. */
export const YEARLY_EXTRA_MONTHS = 11;

/** The date `months` calendar months after `start`, keeping the day where the month allows. */
export function addMonths(start: Date, months: number): Date {
  const date = new Date(start);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return date;
}

/**
 * Which monthly grants of a yearly cycle are due by now: month 1 one month
 * after the cycle started, up to month 11. Month 0 came with the payment,
 * and month 12 comes with the next year's payment.
 */
export function yearlyMonthsDue(cycleStart: Date, now: Date): number[] {
  const due: number[] = [];
  for (let month = 1; month <= YEARLY_EXTRA_MONTHS; month += 1) {
    if (addMonths(cycleStart, month) > now) break;
    due.push(month);
  }
  return due;
}
