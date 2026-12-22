import { z } from "zod";
import type { BrandColor } from "@/db/schema";
import type { BrandData } from "./types";

const HEX = /^#[0-9a-f]{6}$/i;
const url = z.string().url().nullish().catch(null);
const image = z.object({ url }).nullish().catch(null);

const brandSchema = z.object({
  name: z.string().nullish(),
  description: z.string().nullish(),
  slogan: z.string().nullish(),
  logo: z.object({ light: image, dark: image }).nullish().catch(null),
  icon: z.object({ light: image, dark: image }).nullish().catch(null),
  favicon: image,
  colors: z
    .object({
      primary: z.string().nullish(),
      background: z.string().nullish(),
      text: z.string().nullish(),
      palette: z.array(z.object({ hex: z.string(), name: z.string().nullish() })).catch([]),
    })
    .nullish()
    .catch(null),
  fonts: z
    .array(z.object({ family: z.string(), used_for: z.array(z.string()).catch([]) }))
    .catch([]),
  socials: z.record(z.string(), z.string().nullish()).nullish().catch(null),
  address: z
    .object({
      street_address: z.string().nullish(),
      city: z.string().nullish(),
      region_code: z.string().nullish(),
      postal_code: z.string().nullish(),
    })
    .nullish()
    .catch(null),
  email: z.string().nullish(),
  phone: z.string().nullish(),
});

const responseSchema = z.object({ brand: brandSchema });

function colors(input: z.infer<typeof brandSchema>["colors"]): BrandColor[] {
  const out: BrandColor[] = [];
  const add = (hex: string | null | undefined, extra: Omit<BrandColor, "hex">) => {
    if (!hex || !HEX.test(hex)) return;
    const value = hex.toLowerCase();
    const existing = out.find((c) => c.hex === value);
    if (existing) {
      existing.role ??= extra.role;
      existing.name ??= extra.name;
    } else out.push({ hex: value, ...extra });
  };
  add(input?.primary, { role: "primary" });
  add(input?.background, { role: "background" });
  add(input?.text, { role: "text" });
  for (const swatch of input?.palette ?? []) add(swatch.hex, { name: swatch.name ?? undefined, role: "accent" });
  return out.slice(0, 8);
}

/** Reduces a Context.dev brand lookup to the brand kit Scout stores. Null when nothing useful came back. */
export function parseBrand(body: unknown): BrandData | null {
  const parsed = responseSchema.safeParse(body);
  if (!parsed.success) return null;
  const b = parsed.data.brand;
  const address = b.address?.street_address
    ? [b.address.street_address, b.address.city, [b.address.region_code, b.address.postal_code].filter(Boolean).join(" ")]
        .filter(Boolean)
        .join(", ")
    : null;
  const data: BrandData = {
    name: b.name?.trim() || null,
    description: b.description?.trim() || null,
    slogan: b.slogan?.trim() || null,
    logoUrl: b.logo?.light?.url ?? b.logo?.dark?.url ?? null,
    iconUrl: b.icon?.light?.url ?? b.icon?.dark?.url ?? b.favicon?.url ?? null,
    colors: colors(b.colors),
    fonts: b.fonts.slice(0, 4).map((f) => ({ name: f.family, usage: f.used_for.length ? f.used_for.join(", ") : undefined })),
    socials: Object.entries(b.socials ?? {})
      .filter((entry): entry is [string, string] => typeof entry[1] === "string" && /^https?:\/\//.test(entry[1]))
      .map(([type, value]) => ({ type, url: value })),
    email: b.email?.trim() || null,
    phone: b.phone?.trim() || null,
    address,
  };
  const empty = !data.name && !data.logoUrl && data.colors.length === 0;
  return empty ? null : data;
}
