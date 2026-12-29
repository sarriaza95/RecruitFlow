import { sql, local } from "../lib/db";
import data from "./sample.json";
import { readFileSync } from "node:fs";
export async function setup(reset = false) {
  await sql.begin(async (tx) => {
    await tx`set local client_min_messages to warning`;
    await tx.unsafe(readFileSync("scripts/schema.sql", "utf8"));
    if (reset)
      await tx`truncate sessions,applications,candidates,openings,clients,recruiters restart identity`;
    if ((await tx`select id from candidates limit 1`).length) return;
    for (const table of [
      "recruiters",
      "clients",
      "openings",
      "candidates",
      "applications",
    ] as const) {
      for (const row of data[table])
        await tx`insert into ${tx(table)} ${tx(row)}`;
    }
  });
}
if (process.argv[2] === "init" || process.argv[2] === "reset") {
  const reset = process.argv[2] === "reset";
  if (reset && process.env.DATABASE_URL && process.env.DATABASE_URL !== local)
    throw Error("Reset only allowed on local development DB");
  setup(reset).finally(() => sql.end());
}
