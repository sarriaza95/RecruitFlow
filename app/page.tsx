import DeskView from "./view";
import { loadDesk } from "../lib/service";
export const dynamic = "force-dynamic";
export default async function Home() {
  return <DeskView initial={await loadDesk()} />;
}
