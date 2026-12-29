/** Each page in this section fades in when you move between them; the section's own header stays put. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in flex min-w-0 flex-col gap-8">{children}</div>;
}
