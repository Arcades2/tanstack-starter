import {
  index,
  snakeCase,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { generateId } from "@/platform/db/id";
import { user } from "./auth";
import { post } from "./posts";

export const commentBodyMaxLength = 1000;

export const comment = snakeCase.table(
  "comment",
  {
    id: uuid().primaryKey().$defaultFn(generateId),
    postId: uuid()
      .notNull()
      .references(() => post.id, { onDelete: "cascade" }),
    authorId: uuid()
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    body: varchar({ length: commentBodyMaxLength }).notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index().on(table.postId), index().on(table.authorId)],
);
