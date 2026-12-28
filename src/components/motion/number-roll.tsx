import { cn } from "@/lib/utils";

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

/**
 * A number that rolls like an odometer when it changes ("$49" to "$390").
 * Each digit is a column of 0 to 9 moved with transform only. Digits are
 * keyed from the right, so the ones column stays the ones column and rolls.
 * The strips draw their digits with CSS content, so the element's text (for
 * screen readers, search and tests) is just the value itself.
 */
export function NumberRoll({ value, className }: { value: string; className?: string }) {
  const chars = value.split("");
  return (
    <span className={cn("relative inline-flex", className)}>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="inline-flex">
        {chars.map((char, index) => {
          const key = chars.length - index;
          if (!/\d/.test(char)) {
            return (
              <span key={`c${key}`} className="roll-char" data-char={char} />
            );
          }
          return (
            <span key={`d${key}`} className="roll-window">
              <span className="roll-strip" style={{ "--roll-digit": Number(char) } as React.CSSProperties}>
                {DIGITS.map((digit) => (
                  <span key={digit} className="roll-char" data-char={digit} />
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
