import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./db/schema";

const shared = globalThis as unknown as { dashboardPool?: Pool };
const pool = shared.dashboardPool ?? new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 3,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 20000,
    statement_timeout: 10000,
});
if (process.env.NODE_ENV !== "production") shared.dashboardPool = pool;
export const db = drizzle(pool, { schema });
