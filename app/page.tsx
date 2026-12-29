import { requireUser } from "../lib/page-user";
import DeskView from "./view";
import { loadDesk } from "../lib/service";
export const dynamic = "force-dynamic";
export default async function Home() {
  const user = await requireUser();
  return <DeskView user={user} initial={await loadDesk()} />;
}
