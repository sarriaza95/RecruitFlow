import postgres from "postgres";
export const local = "postgres://postgres:local@127.0.0.1:55432/recruitflow";
const globalDb = globalThis as typeof globalThis & {
  pool?: ReturnType<typeof postgres>;
};
export const sql = (globalDb.pool ??= postgres(
  process.env.DATABASE_URL || local,
  { prepare: false, max: 5, idle_timeout: 10, connect_timeout: 8 },
));
