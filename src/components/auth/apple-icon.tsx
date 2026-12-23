/** Apple logo for the Sign in with Apple button. Uses currentColor. */
export function AppleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" className={className}>
      <path d="M16.37 12.7c-.02-2.38 1.95-3.53 2.04-3.59a4.4 4.4 0 0 0-3.46-1.87c-1.47-.15-2.88.87-3.63.87-.75 0-1.9-.85-3.13-.83a4.64 4.64 0 0 0-3.92 2.38c-1.68 2.9-.43 7.2 1.2 9.56.8 1.15 1.75 2.44 2.99 2.4 1.2-.05 1.65-.78 3.1-.78 1.44 0 1.85.78 3.11.75 1.29-.02 2.1-1.17 2.88-2.33a10.2 10.2 0 0 0 1.31-2.69 4.15 4.15 0 0 1-2.49-3.87ZM14 5.73A4.2 4.2 0 0 0 14.98 2.7a4.3 4.3 0 0 0-2.8 1.44 4 4 0 0 0-1.01 2.92A3.56 3.56 0 0 0 14 5.73Z" />
    </svg>
  );
}
