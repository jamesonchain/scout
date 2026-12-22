import { test as teardown } from "@playwright/test";
import { deleteSeededBusinesses } from "./support/seed-searches";
import { E2E_EMAIL_DOMAIN, createTestAuth } from "./support/test-auth";

/** Deletes every e2e test user, the workspaces they own and seeded businesses. */
teardown("delete test users", async () => {
  const { pool } = createTestAuth();
  try {
    const pattern = `%@${E2E_EMAIL_DOMAIN}`;
    await pool.query(
      `delete from workspaces where owner_id in (select id from users where email like $1)`,
      [pattern],
    );
    await pool.query(`delete from users where email like $1`, [pattern]);
    // Leads went with their workspaces, so the seeded businesses are free to go.
    await deleteSeededBusinesses(pool);
  } finally {
    await pool.end();
  }
});
