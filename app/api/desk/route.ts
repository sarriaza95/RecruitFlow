import { requestUser } from "../../../lib/session";
import { command, Conflict, execute, loadDesk } from "../../../lib/service";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const user = await requestUser(request);
  if (!user) return Response.json({ error: "Sign in again." }, { status: 401 });
  return Response.json(await loadDesk(), {
    headers: { "X-Recruiter": user, "Cache-Control": "no-store" },
  });
}
export async function POST(request: Request) {
  const user = await requestUser(request);
  if (!user) return Response.json({ error: "Sign in again." }, { status: 401 });
  const parsed = command.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return Response.json(
      { error: "Check the submitted details." },
      { status: 400 },
    );
  try {
    if (parsed.data.recruiter !== user)
      throw new Conflict("Session changed. Review the current recruiter.");
    await execute({ ...parsed.data, recruiter: user });
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof Conflict)
      return Response.json({ error: error.message }, { status: 409 });
    throw error;
  }
}
