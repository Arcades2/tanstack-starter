import {
  index,
  snakeCase,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { generateId } from "@/platform/db/id";
import { user } from "./auth";

// The longest title a post takes: the column's length, which the forms and
// the server functions' schemas check first.
export const postTitleMaxLength = 120;

// The Example's blog. A post is a draft until `publishedAt` is set; only its
// author sees a draft. Deleting the author deletes their posts.
export const post = snakeCase.table(
  "post",
  {
    id: uuid().primaryKey().$defaultFn(generateId),
    authorId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: varchar({ length: postTitleMaxLength }).notNull(),
    body: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    publishedAt: timestamp({ withTimezone: true }),
  },
  (table) => [index().on(table.authorId), index().on(table.publishedAt)],
);
