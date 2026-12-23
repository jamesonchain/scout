import { serve } from "inngest/next";
import { inngest } from "@/inngest/client";
import { functions } from "@/inngest/functions";

// Netlify's function limit (see config/runtime.ts). Must be a literal for Next.
export const maxDuration = 60;

export const { GET, POST, PUT } = serve({ client: inngest, functions });
