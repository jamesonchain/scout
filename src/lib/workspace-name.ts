/**
 * Default workspace name for a new user: "Jane's workspace" from the name,
 * or the email's local part when there is no usable name.
 */
export function defaultWorkspaceName(user: { name?: string | null; email: string }): string {
  const firstName = user.name?.trim().split(/\s+/)[0];
  const base = firstName || user.email.split("@")[0] || "My";
  const capitalized = base.charAt(0).toUpperCase() + base.slice(1);
  const possessive = /s$/i.test(capitalized) ? `${capitalized}'` : `${capitalized}'s`;
  return `${possessive} workspace`;
}
