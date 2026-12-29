import { before, beforeEach, after, test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import type { Desk } from "../lib/rules";

process.env.DATABASE_URL =
  "postgres://postgres:local@127.0.0.1:55433/recruitflow";
let db: typeof import("../lib/db").sql;
let api: typeof import("../app/api/desk/route");
let url: string;
const sessions: Record<string, string> = {};
const server = createServer(async (req, res) => {
  try {
    let body = "";
    for await (const chunk of req) body += chunk;
    const reply = await api.POST(
      new Request(url, {
        method: "POST",
        headers: { cookie: req.headers.cookie || "" },
        body,
      }),
    );
    res.writeHead(reply.status).end(await reply.text());
  } catch (error) {
    console.error(error);
    res.writeHead(500).end("{}");
  }
});
before(async () => {
  db = (await import("../lib/db")).sql;
  api = await import("../app/api/desk/route");
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  url =
    "http://127.0.0.1:" + (server.address() as AddressInfo).port + "/api/desk";
});
beforeEach(async () => {
  await (await import("../scripts/setup")).setup(true);
  const { createSession } = await import("../lib/session");
  for (const id of ["r1", "r2"])
    sessions[id] = "rf_session=" + (await createSession(id));
});
after(async () => {
  server.close();
  await db.end();
});
async function send(
  candidateId: string,
  action: string,
  fields: object = {},
  recruiter = "r1",
) {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      cookie: sessions[recruiter],
      "content-type": "application/json",
    },
    body: JSON.stringify({ candidateId, recruiter, action, ...fields }),
  });
  return { status: res.status, ...((await res.json()) as { error?: string }) };
}
const add = (k: string, openingId: string) => send(k, "add", { openingId });
const apps = async (k: string) =>
  (
    (await (
      await api.GET(new Request(url, { headers: { cookie: sessions.r1 } }))
    ).json()) as Desk
  ).applications.filter((a) => a.candidateId === k);
test("1 Lucia gets one draft even on double submission", async () => {
  assert.deepEqual(
    (await Promise.all([add("k1", "o1"), add("k1", "o1")]))
      .map((x) => x.status)
      .sort(),
    [200, 409],
  );
  assert.equal((await apps("k1"))[0].status, "draft");
});
test("2 reservation spans clients but allows the same client", async () => {
  assert.match((await add("k2", "o3")).error!, /Example Dental/);
  assert.equal((await add("k2", "o2")).status, 200);
  const { id } = (await apps("k2"))[0];
  assert.equal((await send("k2", "present", { id })).status, 200);
  await send("k2", "withdraw", { id: 1 });
  assert.equal((await add("k2", "o3")).status, 409);
});
test("3 last withdrawal releases immediately", async () => {
  assert.equal((await send("k2", "withdraw", { id: 1 })).status, 200);
  assert.equal((await add("k2", "o3")).status, 200);
});
test("4 summary required only at presentation", async () => {
  assert.equal((await add("k3", "o4")).status, 200);
  const { id } = (await apps("k3"))[0];
  await send("k3", "summary", { summary: "  " });
  assert.match((await send("k3", "present", { id })).error!, /summary/);
  await send("k3", "summary", { summary: "Builds software." });
  assert.equal((await send("k3", "present", { id })).status, 200);
});
test("5 Ivan already has a draft", async () =>
  assert.match((await add("k4", "o3")).error!, /Draft/));
test("6 Carla keeps history", async () => {
  await add("k5", "o4");
  assert.deepEqual(
    (await apps("k5")).map((a) => a.status),
    ["draft", "withdrawn"],
  );
});
test("7 closed openings reject additions and presentations", async () => {
  assert.match((await add("k1", "o5")).error!, /closed/);
  await db`update openings set status='closed' where id='o1'`;
  assert.match((await send("k6", "present", { id: 4 })).error!, /closed/);
});
test("8 simultaneous presentations for different clients", async () => {
  const results = await Promise.all([
    send("k6", "present", { id: 4 }),
    send("k6", "present", { id: 5 }, "r2"),
  ]);
  const saved =
    await db`select status,"openingId","updatedBy" from applications where "candidateId"='k6'`;
  console.log(results, Array.from(saved));
  const winner = results.findIndex((r) => r.status === 200);
  const presented = saved.find((row) => row.status === "presented");
  assert.equal(presented?.openingId, ["o1", "o3"][winner]);
  assert.equal(presented?.updatedBy, ["r1", "r2"][winner]);
  assert.equal(saved.find((row) => row.status === "draft")?.updatedBy, null);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  assert.match(
    results.find((r) => r.status === 409)!.error!,
    /Reserved.*Withdraw/,
  );
  assert.deepEqual(saved.map((a) => a.status).sort(), ["draft", "presented"]);
});

test("Reject anonymous access and impersonation", async () => {
  assert.equal((await api.GET(new Request(url))).status, 401);
  assert.equal((await fetch(url, { method: "POST" })).status, 401);
  assert.equal(
    (await send("k1", "add", { openingId: "o1", recruiter: "r2" })).status,
    409,
  );
  assert.equal((await apps("k1")).length, 0);
});
