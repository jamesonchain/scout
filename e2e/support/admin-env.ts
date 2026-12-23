import { E2E_EMAIL_DOMAIN } from "./test-auth";

/** The one test user on the e2e server's admin list. */
export const E2E_ADMIN_EMAIL = `admin@${E2E_EMAIL_DOMAIN}`;

/** Admin settings for the e2e server: only the test admin, never a real address. */
export const E2E_ADMIN_ENV = { ADMIN_EMAILS: E2E_ADMIN_EMAIL };
