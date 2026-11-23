import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { registeredApp } from "@/src/db/schema/registered"
import { userBmr } from "./schema/userBmr";
import { statisticUserApp } from "./schema/statisticUser";
import { sessions } from "./schema/sessions";

const schema = {
    registeredApp,
    userBmr,
    statisticUserApp,
    sessions,
}

const pool = new Pool({
    host: process.env.SUPABASE_HOST!,
    port: 5432,
    user: process.env.SUPABASE_USER!,
    password: process.env.SUPABASE_DB_PASSWORD!,
    database: "postgres",
    ssl: { rejectUnauthorized: false },
    max: 1,
});

export const db = drizzle(pool, { schema });
