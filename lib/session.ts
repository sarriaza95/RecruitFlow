import { randomBytes } from "node:crypto";
import { sql } from "./db";
export const cookieName = "rf_session";
export async function createSession(id: string) {
  const token = randomBytes(32).toString("hex");
  await sql`delete from sessions where expires <= now()`;
  await sql`insert into sessions(token,recruiter,expires) values(${token},${id},now()+interval '8 hours')`;
  return token;
}
export async function identity(token?: string): Promise<string | null> {
  if (!token) return null;
  const [row] =
    await sql`select recruiter from sessions where token=${token} and expires>now()`;
  return row?.recruiter ?? null;
}
export function requestUser(request: Request) {
  return identity(
    request.headers
      .get("cookie")
      ?.split(";")
      .map((c) => c.trim())
      .find((c) => c.startsWith(cookieName + "="))
      ?.slice(cookieName.length + 1),
  );
}
