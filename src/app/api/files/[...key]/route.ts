import { getStorage } from "@/server/storage";
import { isValidStorageKey } from "@/server/storage/types";

/**
 * Serves files kept by the Postgres storage fallback. With R2 configured,
 * files have their own public URLs and this route redirects there.
 */
export async function GET(_request: Request, ctx: RouteContext<"/api/files/[...key]">) {
  const { key: parts } = await ctx.params;
  const key = parts.join("/");
  if (!isValidStorageKey(key)) return new Response("Not found", { status: 404 });

  const storage = getStorage();
  if (storage.name === "r2") return Response.redirect(storage.publicUrl(key), 308);

  const file = await storage.get(key);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(file.body as BodyInit, {
    headers: {
      "content-type": file.contentType,
      "content-length": String(file.body.byteLength),
      // Keys contain a random id and files never change once written.
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
    },
  });
}
