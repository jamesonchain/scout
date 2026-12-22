/** "Acme" → "Acme's", "Riley's Roofing & Exteriors" → "Riley's Roofing & Exteriors'". */
export function possessive(name: string): string {
  const trimmed = name.trim();
  return /s$/i.test(trimmed) ? `${trimmed}’` : `${trimmed}’s`;
}
