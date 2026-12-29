import { z } from "zod";
import { sql } from "./db";
import { eligibility, type Desk } from "./rules";
import type { TransactionSql } from "postgres";
const base = z.object({
  candidateId: z.string().min(1),
  recruiter: z.string().min(1),
});
export const command = z.discriminatedUnion("action", [
  base.extend({ action: z.literal("add"), openingId: z.string() }),
  base.extend({
    action: z.literal("summary"),
    summary: z.string().trim().max(2000),
  }),
  base.extend({
    action: z.enum(["present", "withdraw"]),
    id: z.number().int().positive(),
  }),
]);
export class Conflict extends Error {}
async function read(tx: TransactionSql, candidateId?: string): Promise<Desk> {
  const candidates = await tx<
    Desk["candidates"]
  >`select * from candidates where ${candidateId ? tx`id=${candidateId}` : tx`true`} order by id`;
  const openings = await tx<
    Desk["openings"]
  >`select o.*,c.name as company from openings o join clients c on c.id=o."clientId" order by o.id`;
  const applications = await tx<
    Desk["applications"]
  >`select * from applications where ${candidateId ? tx`"candidateId"=${candidateId}` : tx`true`} order by id desc`;
  const recruiters = await tx<
    Desk["recruiters"]
  >`select * from recruiters order by id`;
  return { candidates, openings, applications, recruiters };
}
export function loadDesk() {
  return sql.begin("isolation level repeatable read read only", (tx) =>
    read(tx),
  );
}
export function execute(input: z.infer<typeof command>) {
  const { candidateId, recruiter, action } = input;
  return sql.begin("isolation level read committed", async (tx) => {
    // Serialize all writers for this person. Subsequent statements see the previous winner.
    await tx`select id from candidates where id=${candidateId} for update`;
    const data = await read(tx, candidateId);
    const person = data.candidates[0];
    if (!person || !data.recruiters.some((r) => r.id === recruiter))
      throw new Conflict("Unknown candidate or recruiter. Refresh the page.");
    if (action === "summary") {
      await tx`update candidates set summary=${input.summary} where id=${candidateId}`;
      return;
    }
    const app =
      action === "add"
        ? undefined
        : data.applications.find((a) => a.id === input.id);
    if (
      action !== "add" &&
      (!app ||
        app.status === "withdrawn" ||
        (action === "present" && app.status !== "draft"))
    )
      throw new Conflict("Application changed. Review the updated profile.");
    if (action === "withdraw") {
      await tx`update applications set status='withdrawn',"updatedBy"=${recruiter} where id=${input.id}`;
      return;
    }
    const opening = data.openings.find(
      (o) =>
        o.id === (input.action === "add" ? input.openingId : app?.openingId),
    );
    if (!opening) throw new Conflict("Unknown opening. Refresh the page.");
    const reason = eligibility(data, person, opening, action === "present");
    if (reason) throw new Conflict(reason);
    if (action === "add")
      await tx`insert into applications ("candidateId","openingId",status,"updatedBy") values (${candidateId},${opening.id},'draft',${recruiter})`;
    else
      await tx`update applications set status='presented',"updatedBy"=${input.recruiter} where id=${input.id}`;
  });
}
