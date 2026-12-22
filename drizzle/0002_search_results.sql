CREATE TABLE "search_results" (
	"search_id" text NOT NULL,
	"lead_id" text NOT NULL,
	"rank" integer NOT NULL,
	"distance_km" real,
	"via" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "search_results_search_id_lead_id_pk" PRIMARY KEY("search_id","lead_id")
);
--> statement-breakpoint
ALTER TABLE "search_results" ADD CONSTRAINT "search_results_search_id_searches_id_fk" FOREIGN KEY ("search_id") REFERENCES "public"."searches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "search_results" ADD CONSTRAINT "search_results_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "search_results_lead_idx" ON "search_results" USING btree ("lead_id");