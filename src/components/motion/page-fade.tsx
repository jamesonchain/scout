"use client";

import { m } from "motion/react";
import { useEffect, useState } from "react";

// Set after the first page has mounted. Lives in the browser only, since
// effects never run on the server.
let hasNavigated = false;

/**
 * A quick fade between marketing pages. The first page a visitor lands on
 * is never faded, so its content paints straight away; only opacity
 * changes, so nothing moves.
 */
export function PageFade({ children }: { children: React.ReactNode }) {
  const [fade] = useState(() => hasNavigated);
  useEffect(() => {
    hasNavigated = true;
  }, []);

  return (
    <m.div
      className="flex flex-1 flex-col"
      initial={fade ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
    >
      {children}
    </m.div>
  );
}
