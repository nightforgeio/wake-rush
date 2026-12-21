import { pgTable, uuid, integer, varchar } from "drizzle-orm/pg-core";
export const scores = pgTable("wake_scores", {
  id: uuid().primaryKey(),
  name: varchar({ length: 16 }).notNull(),
  level: integer().notNull(),
  stars: integer().notNull(),
});
