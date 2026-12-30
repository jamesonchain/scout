"use client";

import { useReturnPosition } from "@/hooks/use-return-position";

/** For a server-rendered list: brings it back to where the user left it when they come back. Renders nothing. */
export function ReturnPosition({ list }: { list: string }) {
  useReturnPosition({ list });
  return null;
}
