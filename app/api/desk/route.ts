import { command, Conflict, execute, loadDesk } from "../../../lib/service";
export const dynamic = "force-dynamic";
export async function GET() {
  return Response.json(await loadDesk(), {
    headers: { "Cache-Control": "no-store" },
  });
}
export async function POST(request: Request) {
  const parsed = command.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return Response.json(
      { error: "Check the submitted details." },
      { status: 400 },
    );
  try {
    await execute(parsed.data);
    return Response.json({ ok: true });
  } catch (error) {
    if (error instanceof Conflict)
      return Response.json({ error: error.message }, { status: 409 });
    throw error;
  }
}
