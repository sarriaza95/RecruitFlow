import DeskView from "../../view";
import { loadDesk } from "../../../lib/service";
import { notFound } from "next/navigation";
export const dynamic = "force-dynamic";
export default async function Profile({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const initial = await loadDesk();
  if (!initial.candidates.some((p) => p.id === id)) notFound();
  return <DeskView initial={initial} id={id} />;
}
