import Pg from "embedded-postgres";
import { existsSync } from "node:fs";
for (const port of [55432, 55433]) {
  const databaseDir = ".data/db" + port;
  const db = new Pg({
    databaseDir,
    user: "postgres",
    password: "local",
    port,
    persistent: true,
    initdbFlags: ["--encoding=UTF8"],
  });
  const fresh = !existsSync(databaseDir + "/PG_VERSION");
  if (fresh) await db.initialise();
  await db.start();
  if (fresh) await db.createDatabase("recruitflow");
  console.log("Ready on", port);
}
