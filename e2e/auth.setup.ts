import { test as setup } from "@playwright/test";
import { createSignedInState } from "./support/signed-in-state";

export const STORAGE_STATE = "e2e/.auth/user.json";

/** Signs in the shared, read-only test user used by most app specs. */
setup("create signed in user", async () => {
  await createSignedInState(STORAGE_STATE);
});
