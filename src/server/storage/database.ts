import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { storedFiles } from "@/db/schema";
import { env } from "@/env";
import type { FileStorage } from "./types";

/**
 * Keeps files in Postgres and serves them from /api/files. Used only when R2
 * is not configured, so local development works without Cloudflare keys.
 */
export function createDatabaseStorage(): FileStorage {
  return {
    name: "database",
    async put(key, body, contentType) {
      const data = Buffer.from(body);
      await db
        .insert(storedFiles)
        .values({ key, contentType, size: data.byteLength, data })
        .onConflictDoUpdate({ target: storedFiles.key, set: { contentType, size: data.byteLength, data } });
    },
    async get(key) {
      const [row] = await db
        .select({ data: storedFiles.data, contentType: storedFiles.contentType })
        .from(storedFiles)
        .where(eq(storedFiles.key, key))
        .limit(1);
      return row ? { body: new Uint8Array(row.data), contentType: row.contentType } : null;
    },
    publicUrl(key) {
      return `${env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "")}/api/files/${key}`;
    },
  };
}
