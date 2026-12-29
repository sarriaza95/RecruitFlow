import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cookieName, identity } from "./session";
export async function requireUser() {
  const id = await identity((await cookies()).get(cookieName)?.value);
  if (!id) redirect("/login");
  return id;
}
