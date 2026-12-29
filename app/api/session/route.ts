import { cookies } from "next/headers";
import { sql } from "../../../lib/db";
import { cookieName, createSession } from "../../../lib/session";
const redirect = (location: string) =>
  new Response(null, { status: 303, headers: { Location: location } });
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (
    origin &&
    new URL(request.url).host !== new URL(origin).host &&
    request.headers.get("host") !== new URL(origin).host
  )
    return new Response(null, { status: 403 });
  const form = await request.formData();
  const jar = await cookies();
  const old = jar.get(cookieName)?.value;
  if (old) await sql`delete from sessions where token=${old}`;
  jar.delete(cookieName);
  if (form.get("logout")) return redirect("/login");
  const name = String(form.get("username")).trim().toLowerCase();
  const password = form.get("password");
  const id =
    name === "dana" && password === "Dana123!"
      ? "r1"
      : name === "omar" && password === "Omar123!"
        ? "r2"
        : null;
  if (!id) return redirect("/login?error=1");
  jar.set(cookieName, await createSession(id), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 28800,
    secure: new URL(request.url).protocol === "https:",
  });
  return redirect("/");
}
