export type Candidate = {
  id: string;
  name: string;
  role: string;
  summary: string;
};
export type Opening = {
  id: string;
  title: string;
  clientId: string;
  company: string;
  status: "open" | "closed";
};
export type Application = {
  id: number;
  candidateId: string;
  openingId: string;
  status: "draft" | "presented" | "withdrawn";
};
export type Desk = {
  candidates: Candidate[];
  openings: Opening[];
  applications: Application[];
  recruiters: { id: string; name: string }[];
};
export function eligibility(
  data: Desk,
  person: Candidate,
  opening: Opening,
  present = false,
) {
  const apps = data.applications.filter((a) => a.candidateId === person.id);
  const active = apps.find(
    (a) => a.openingId === opening.id && a.status !== "withdrawn",
  );
  if (opening.status === "closed")
    return "Opening closed. Choose an open role.";
  if (!present && active)
    return active.status === "draft"
      ? "Draft already exists. View applications to present or withdraw it."
      : "Already presented. Withdraw the application before adding again.";
  const reservation = apps.find((a) => a.status === "presented");
  const client = data.openings.find((o) => o.id === reservation?.openingId);
  if (client && client.clientId !== opening.clientId)
    return (
      "Reserved for " +
      client.company +
      ". Withdraw all presented applications with this client first."
    );
  if (present && !person.summary.trim())
    return "Add a summary before presenting.";
  return null;
}
