import { pgTable, varchar, numeric } from "drizzle-orm/pg-core";
import { InferInsertModel, InferSelectModel } from "drizzle-orm";
import { RegisteredApp } from "./registered";

export const SessionsTable = pgTable('sessions', {
    id: varchar('id').primaryKey()
        .references(() => RegisteredApp.id, { onDelete: 'cascade' })
        .notNull(),
    email: varchar('email').notNull(),
    token_hash: varchar("token_hash").notNull(),
    user_id: varchar("user_id").notNull(),
    expires_at: numeric("expires_at", { mode: "number" }),
});

export type SessionsSelect = InferSelectModel<typeof SessionsTable>;
export type SessionsInsert = InferInsertModel<typeof SessionsTable>;