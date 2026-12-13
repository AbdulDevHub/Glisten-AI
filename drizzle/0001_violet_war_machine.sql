CREATE TABLE "critique" (
	"id" text PRIMARY KEY NOT NULL,
	"project_id" text NOT NULL,
	"user_id" text NOT NULL,
	"source" text NOT NULL,
	"source_url" text,
	"status" text DEFAULT 'running' NOT NULL,
	"model" text NOT NULL,
	"score" integer,
	"summary" text,
	"issues" jsonb,
	"error" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "critique_image" (
	"id" text PRIMARY KEY NOT NULL,
	"critique_id" text NOT NULL,
	"viewport" text NOT NULL,
	"blob_pathname" text NOT NULL,
	"content_type" text NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"position" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "project" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "critique" ADD CONSTRAINT "critique_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "critique" ADD CONSTRAINT "critique_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "critique_image" ADD CONSTRAINT "critique_image_critique_id_critique_id_fk" FOREIGN KEY ("critique_id") REFERENCES "public"."critique"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project" ADD CONSTRAINT "project_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "critique_project_id_idx" ON "critique" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "critique_user_id_idx" ON "critique" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "critique_image_critique_id_idx" ON "critique_image" USING btree ("critique_id");--> statement-breakpoint
CREATE INDEX "project_user_id_idx" ON "project" USING btree ("user_id");