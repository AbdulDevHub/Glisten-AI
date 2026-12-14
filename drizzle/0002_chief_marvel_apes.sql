CREATE TABLE "generation" (
	"id" text PRIMARY KEY NOT NULL,
	"project_id" text NOT NULL,
	"user_id" text NOT NULL,
	"critique_id" text,
	"title" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "generation_version" (
	"id" text PRIMARY KEY NOT NULL,
	"generation_id" text NOT NULL,
	"number" integer NOT NULL,
	"base_number" integer,
	"prompt" text NOT NULL,
	"reply" text,
	"code" text,
	"status" text DEFAULT 'running' NOT NULL,
	"model" text NOT NULL,
	"error" text,
	"reference_pathname" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "generation" ADD CONSTRAINT "generation_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "generation" ADD CONSTRAINT "generation_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "generation" ADD CONSTRAINT "generation_critique_id_critique_id_fk" FOREIGN KEY ("critique_id") REFERENCES "public"."critique"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "generation_version" ADD CONSTRAINT "generation_version_generation_id_generation_id_fk" FOREIGN KEY ("generation_id") REFERENCES "public"."generation"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "generation_project_id_idx" ON "generation" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "generation_user_id_idx" ON "generation" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "generation_version_number_idx" ON "generation_version" USING btree ("generation_id","number");