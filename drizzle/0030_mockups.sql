CREATE TYPE "public"."mockup_kind" AS ENUM('redesign', 'example');--> statement-breakpoint
CREATE TABLE "mockups" (
	"id" text PRIMARY KEY NOT NULL,
	"workspace_id" text NOT NULL,
	"lead_id" text NOT NULL,
	"created_by_id" text,
	"slug" text NOT NULL,
	"kind" "mockup_kind" NOT NULL,
	"content" jsonb NOT NULL,
	"facts" jsonb NOT NULL,
	"shared_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "mockups" ADD CONSTRAINT "mockups_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mockups" ADD CONSTRAINT "mockups_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mockups" ADD CONSTRAINT "mockups_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "mockups_lead_idx" ON "mockups" USING btree ("lead_id");--> statement-breakpoint
CREATE UNIQUE INDEX "mockups_slug_idx" ON "mockups" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "mockups_workspace_idx" ON "mockups" USING btree ("workspace_id");