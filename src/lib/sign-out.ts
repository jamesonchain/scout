import { routes } from "@/config/routes";
import { resetAnalytics } from "@/lib/analytics";

/**
 * Signs out at once: posts a form to /sign-out, which ends the session and
 * answers with /login, so the browser starts moving on the click itself.
 * `next` is where to come back to after signing in again.
 */
export function signOutNow(next?: string) {
  resetAnalytics();
  const form = document.createElement("form");
  form.method = "post";
  form.action = routes.signOut;
  form.hidden = true;
  if (next) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = "next";
    input.value = next;
    form.append(input);
  }
  document.body.append(form);
  form.submit();
}
