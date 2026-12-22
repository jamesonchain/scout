import { AwsClient } from "aws4fetch";
import type { FileStorage } from "./types";

export type R2Config = {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  /** The bucket's public URL: an r2.dev subdomain or a custom domain. */
  publicUrl: string;
};

/**
 * Cloudflare R2 through its S3-compatible API, signed with aws4fetch so the
 * server bundle stays small. Objects are immutable: keys include an id.
 */
export function createR2Storage(config: R2Config, fetchImpl: typeof fetch = fetch): FileStorage {
  const client = new AwsClient({
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey,
    service: "s3",
    region: "auto",
  });
  const endpoint = `https://${config.accountId}.r2.cloudflarestorage.com/${config.bucket}`;
  const objectUrl = (key: string) => `${endpoint}/${key.split("/").map(encodeURIComponent).join("/")}`;

  return {
    name: "r2",
    async put(key, body, contentType) {
      const request = await client.sign(objectUrl(key), {
        method: "PUT",
        body: body as BodyInit,
        headers: { "content-type": contentType, "cache-control": "public, max-age=31536000, immutable" },
      });
      const response = await fetchImpl(request);
      if (!response.ok) throw new Error(`R2 upload failed with ${response.status}`);
    },
    async get(key) {
      const response = await fetchImpl(await client.sign(objectUrl(key), { method: "GET" }));
      if (response.status === 404) return null;
      if (!response.ok) throw new Error(`R2 download failed with ${response.status}`);
      return {
        body: new Uint8Array(await response.arrayBuffer()),
        contentType: response.headers.get("content-type") ?? "application/octet-stream",
      };
    },
    publicUrl(key) {
      return `${config.publicUrl.replace(/\/$/, "")}/${key}`;
    },
  };
}
