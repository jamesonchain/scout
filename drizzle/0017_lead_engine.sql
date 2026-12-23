CREATE TYPE "public"."contact_confidence" AS ENUM('high', 'medium', 'low');--> statement-breakpoint
CREATE TYPE "public"."contact_kind" AS ENUM('email', 'phone', 'whatsapp', 'form', 'social', 'person');--> statement-breakpoint
CREATE TYPE "public"."contact_source" AS ENUM('website', 'listing');--> statement-breakpoint
CREATE TABLE "business_contacts" (
	"id" text PRIMARY KEY NOT NULL,
	"business_id" text NOT NULL,
	"kind" "contact_kind" NOT NULL,
	"value" text NOT NULL,
	"label" text,
	"source" "contact_source" NOT NULL,
	"source_url" text,
	"confidence" "contact_confidence" NOT NULL,
	"email_kind" text,
	"mx_valid" boolean,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "searches" ADD COLUMN "country_code" text;--> statement-breakpoint
ALTER TABLE "searches" ADD COLUMN "area" jsonb;--> statement-breakpoint
ALTER TABLE "searches" ADD COLUMN "tile_km" real;--> statement-breakpoint
ALTER TABLE "searches" ADD COLUMN "tiles_total" integer;--> statement-breakpoint
ALTER TABLE "searches" ADD COLUMN "tiles_done" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "fingerprint" text;--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "country_code" text;--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "socials" jsonb;--> statement-breakpoint
ALTER TABLE "businesses" ADD COLUMN "enriched_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "business_contacts" ADD CONSTRAINT "business_contacts_business_id_businesses_id_fk" FOREIGN KEY ("business_id") REFERENCES "public"."businesses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "business_contacts_unique_idx" ON "business_contacts" USING btree ("business_id","kind","value");--> statement-breakpoint
CREATE INDEX "business_contacts_business_idx" ON "business_contacts" USING btree ("business_id");--> statement-breakpoint
CREATE UNIQUE INDEX "businesses_fingerprint_idx" ON "businesses" USING btree ("fingerprint");--> statement-breakpoint
CREATE INDEX "businesses_country_idx" ON "businesses" USING btree ("country_code");