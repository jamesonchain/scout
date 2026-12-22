import "server-only";
import { env } from "@/env";
import { createDatabaseStorage } from "./database";
import { createR2Storage } from "./r2";
import type { FileStorage } from "./types";

let storage: FileStorage | null = null;

/** R2 when all R2_* variables are set, otherwise the Postgres fallback. */
export function getStorage(): FileStorage {
  if (storage) return storage;
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL } = env;
  storage =
    R2_ACCOUNT_ID && R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY && R2_BUCKET && R2_PUBLIC_URL
      ? createR2Storage({
          accountId: R2_ACCOUNT_ID,
          accessKeyId: R2_ACCESS_KEY_ID,
          secretAccessKey: R2_SECRET_ACCESS_KEY,
          bucket: R2_BUCKET,
          publicUrl: R2_PUBLIC_URL,
        })
      : createDatabaseStorage();
  return storage;
}

/** Public URL for a stored file, or null when there is no key. */
export function fileUrl(key: string | null | undefined): string | null {
  return key ? getStorage().publicUrl(key) : null;
}

export type { FileStorage } from "./types";
