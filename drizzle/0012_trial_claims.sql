CREATE TABLE "trial_claims" (
	"normalized_email" text PRIMARY KEY NOT NULL,
	"user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "trial_claims" ADD CONSTRAINT "trial_claims_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
-- Existing accounts already had their trial: record a claim for each inbox,
-- normalized the same way as src/lib/abuse/email.ts (no +tag, lowercase,
-- Gmail dots ignored and googlemail.com folded into gmail.com).
INSERT INTO "trial_claims" ("normalized_email", "user_id")
SELECT DISTINCT ON (n.normalized_email) n.normalized_email, n.id
FROM (
  SELECT
    u.id,
    u.created_at,
    CASE
      WHEN lower(split_part(u.email, '@', 2)) IN ('gmail.com', 'googlemail.com')
        THEN replace(regexp_replace(lower(split_part(u.email, '@', 1)), '\+.*$', ''), '.', '') || '@gmail.com'
      ELSE regexp_replace(lower(split_part(u.email, '@', 1)), '\+.*$', '') || '@' || lower(split_part(u.email, '@', 2))
    END AS normalized_email
  FROM "users" u
) n
ORDER BY n.normalized_email, n.created_at
ON CONFLICT DO NOTHING;
