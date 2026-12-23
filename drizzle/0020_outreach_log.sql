CREATE TYPE "public"."outreach_channel" AS ENUM('email', 'whatsapp', 'phone', 'instagram', 'facebook', 'linkedin', 'in_person', 'other');--> statement-breakpoint
CREATE TYPE "public"."outreach_status" AS ENUM('sent', 'replied', 'no_reply', 'bounced', 'not_interested', 'meeting_booked');--> statement-breakpoint
CREATE TABLE "outreach_log" (
	"id" text PRIMARY KEY NOT NULL,
	"workspace_id" text NOT NULL,
	"lead_id" text NOT NULL,
	"created_by_id" text,
	"channel" "outreach_channel" NOT NULL,
	"status" "outreach_status" DEFAULT 'sent' NOT NULL,
	"note" text,
	"follow_up_at" timestamp with time zone,
	"follow_up_reminded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "outreach_log" ADD CONSTRAINT "outreach_log_workspace_id_workspaces_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "outreach_log" ADD CONSTRAINT "outreach_log_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "outreach_log" ADD CONSTRAINT "outreach_log_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "outreach_log_lead_idx" ON "outreach_log" USING btree ("lead_id","created_at");--> statement-breakpoint
CREATE INDEX "outreach_log_follow_up_idx" ON "outreach_log" USING btree ("follow_up_at");