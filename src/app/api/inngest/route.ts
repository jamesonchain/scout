import { serve } from "inngest/next";
import { inngest } from "@/inngest/client";
import { functions } from "@/inngest/functions";

// Discovery steps can take a minute; the client checkpoints at 240s.
export const maxDuration = 300;

export const { GET, POST, PUT } = serve({ client: inngest, functions });
