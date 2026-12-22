CREATE TABLE "comment" (
	"id" uuid PRIMARY KEY,
	"post_id" uuid NOT NULL,
	"author_id" uuid NOT NULL,
	"body" varchar(1000) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "post" (
	"id" uuid PRIMARY KEY,
	"author_id" uuid NOT NULL,
	"title" varchar(120) NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_at" timestamp with time zone,
	"closed_at" timestamp with time zone,
	"last_commented_at" timestamp with time zone
);
--> statement-breakpoint
CREATE INDEX "comment_post_id_index" ON "comment" ("post_id");--> statement-breakpoint
CREATE INDEX "comment_author_id_index" ON "comment" ("author_id");--> statement-breakpoint
CREATE INDEX "post_author_id_index" ON "post" ("author_id");--> statement-breakpoint
CREATE INDEX "post_published_at_index" ON "post" ("published_at");--> statement-breakpoint
ALTER TABLE "comment" ADD CONSTRAINT "comment_post_id_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "post"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "comment" ADD CONSTRAINT "comment_author_id_user_id_fkey" FOREIGN KEY ("author_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "post" ADD CONSTRAINT "post_author_id_user_id_fkey" FOREIGN KEY ("author_id") REFERENCES "user"("id") ON DELETE CASCADE;