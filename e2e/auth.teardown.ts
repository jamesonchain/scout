import { test as teardown } from "@playwright/test";
import { E2E_EMAIL_DOMAIN, createTestAuth } from "./support/test-auth";

/** Deletes every e2e test user and the workspaces they own. */
teardown("delete test users", async () => {
  const { pool } = createTestAuth();
  try {
    const pattern = `%@${E2E_EMAIL_DOMAIN}`;
    await pool.query(
      `delete from workspaces where owner_id in (select id from users where email like $1)`,
      [pattern],
    );
    await pool.query(`delete from users where email like $1`, [pattern]);
  } finally {
    await pool.end();
  }
});
