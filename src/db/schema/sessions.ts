import { pgTable, varchar, numeric, uuid } from "drizzle-orm/pg-core";
import { InferInsertModel, InferSelectModel } from "drizzle-orm";

export const sessions = pgTable('sessions', {
    id: uuid('id').primaryKey(),
    email: varchar('email').notNull(),
    token_hash: varchar("token_hash").notNull(),
    user_id: varchar("user_id").notNull(),
    expires_at: numeric("expires_at", { mode: "number" }),
});

export type SessionsSelect = InferSelectModel<typeof sessions>;
export type SessionsInsert = InferInsertModel<typeof sessions>;