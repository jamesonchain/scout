CREATE TYPE "public"."city_key_kind" AS ENUM('name', 'alternate');--> statement-breakpoint
CREATE TABLE "cities" (
	"id" integer PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"ascii_name" text NOT NULL,
	"alternate_names" text[] DEFAULT '{}' NOT NULL,
	"region" text,
	"country_name" text NOT NULL,
	"country_code" text NOT NULL,
	"latitude" double precision NOT NULL,
	"longitude" double precision NOT NULL,
	"population" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "city_names" (
	"city_id" integer NOT NULL,
	"key" text NOT NULL,
	"kind" "city_key_kind" NOT NULL,
	CONSTRAINT "city_names_city_id_key_pk" PRIMARY KEY("city_id","key")
);
--> statement-breakpoint
ALTER TABLE "searches" ADD COLUMN "place_id" integer;--> statement-breakpoint
ALTER TABLE "searches" ADD COLUMN "location_input" text;--> statement-breakpoint
ALTER TABLE "city_names" ADD CONSTRAINT "city_names_city_id_cities_id_fk" FOREIGN KEY ("city_id") REFERENCES "public"."cities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "cities_country_idx" ON "cities" USING btree ("country_code");--> statement-breakpoint
CREATE INDEX "city_names_key_prefix_idx" ON "city_names" USING btree ("key" text_pattern_ops);