CREATE TABLE "manual_costs" (
	"id" text PRIMARY KEY NOT NULL,
	"incurred_on" date NOT NULL,
	"category" text NOT NULL,
	"description" text NOT NULL,
	"currency" text DEFAULT 'usd' NOT NULL,
	"amount_cents" integer NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "manual_costs" ADD CONSTRAINT "manual_costs_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "manual_costs_incurred_idx" ON "manual_costs" USING btree ("incurred_on");