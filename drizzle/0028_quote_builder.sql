CREATE TABLE "quote_services" (
	"id" text PRIMARY KEY NOT NULL,
	"workspace_id" text NOT NULL,
	"created_by_id" text,
	"title" text NOT NULL,
	"description" text,
	"hours" double precision DEFAULT 0 NOT NULL,
	"price_cents" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sender_profiles" ADD COLUMN "hourly_rate_cents" integer;--> statement-breakpoint
ALTER TABLE "sender_profiles" ADD COLUMN "currency" text;--> statement-breakpoint
ALTER TABLE "sender_profiles" ADD COLUMN "minimum_price_cents" integer;--> statement-breakpoint
ALTER TABLE "quote_services" ADD CONSTRAINT "quote_services_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quote_services" ADD CONSTRAINT "quote_services_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "quote_services_workspace_idx" ON "quote_services" USING btree ("workspace_id");