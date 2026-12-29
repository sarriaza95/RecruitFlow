"use client";
import { useState, useEffect, useRef } from "react";
import {
  UsersRound,
  BriefcaseBusiness,
  ChevronRight,
  ChevronDown,
  Plus,
  Search,
  ArrowLeft,
  PenLine,
  Send,
  LockKeyhole,
  X,
  FileText,
  Building2,
  ArrowUpRight,
  CheckCircle2,
} from "lucide-react";
import { eligibility, type Desk, type Candidate } from "../lib/rules";

function Avatar({ p }: { p: Candidate }) {
  return (
    <span className={"avatar " + p.id}>
      {p.name.split(" ").map((s) => s[0])}
    </span>
  );
}
function Art() {
  return (
    <svg className="art" viewBox="0 0 420 170" aria-hidden="true">
      <path
        d="M0 165 C100 65 190 215 224 105 C244 35 131 61 169 104 Q196 132 300 58"
        fill="none"
        stroke="#9880ed"
        strokeWidth="2"
        strokeDasharray="6 7"
      />
      <g transform="translate(242 18) rotate(-9 68 56)">
        <path fill="#8f79ff" d="M0 42L144 0 64 72Z" />
        <path fill="#4930b2" d="M144 0L48 64 51 107 79 77Z" />
        <path fill="#b9aaff" d="M51 107L64 72 144 0Z" />
        <path fill="#6b4bed" d="M64 72L144 0 115 108Z" />
      </g>
      {[
        [215, 34, 1],
        [381, 123, 0.7],
        [123, 110, 0.6],
      ].map(([x, y, s]) => (
        <path
          key={x}
          transform={"translate(" + x + " " + y + ") scale(" + s + ")"}
          fill="#9879fe"
          d="M0 -12Q1 -1 11 0Q1 1 0 12Q-1 1 -11 0Q-1 -1 0 -12"
        />
      ))}
    </svg>
  );
}
export default function DeskView({
  initial,
  id,
}: {
  initial: Desk;
  id?: string;
}) {
  const [data, set] = useState(initial),
    [user, choose] = useState("r1"),
    [query, search] = useState(""),
    [filter, change] = useState("All statuses"),
    [roles, find] = useState(""),
    [busy, wait] = useState(false),
    [message, notify] = useState(""),
    [error, warn] = useState("");
  const drawer = useRef<HTMLDialogElement>(null),
    editor = useRef<HTMLDialogElement>(null);
  const [summary, edit] = useState("");
  const apps = (k: string) =>
    data.applications.filter((a) => a.candidateId === k);
  const opening = (key: string) => data.openings.find((o) => o.id === key)!;
  const reserved = (key: string) =>
    apps(key).find((a) => a.status === "presented");
  const status = (key: string) => (reserved(key) ? "Reserved" : "Available");
  const person = data.candidates.find((p) => p.id === id);
  async function refresh() {
    const res = await fetch("/api/desk", { cache: "no-store" });
    if (!res.ok) throw Error();
    set(await res.json());
  }
  useEffect(() => {
    choose(sessionStorage.getItem("recruiter") || "r1");
    const sync = () =>
      refresh().catch(() => warn("Could not refresh. Check your connection."));
    window.addEventListener("focus", sync);
    return () => window.removeEventListener("focus", sync);
  }, []);
  useEffect(() => {
    if (message) {
      const t = setTimeout(() => notify(""), 3600);
      return () => clearTimeout(t);
    }
  }, [message]);
  async function run(action: string, fields: object, success: string) {
    if (busy) return;
    wait(true);
    warn("");
    notify("");
    try {
      const res = await fetch("/api/desk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          candidateId: id,
          recruiter: user,
          ...fields,
        }),
      });
      const result = await res.json();
      drawer.current?.close();
      editor.current?.close();
      if (!res.ok) warn(result.error || "Unable to save changes.");
      else notify(success);
      await refresh();
    } catch {
      drawer.current?.close();
      editor.current?.close();
      warn("Unable to confirm changes. Refresh before retrying.");
    } finally {
      wait(false);
    }
  }
  function showEditor() {
    edit(person!.summary);
    editor.current?.showModal();
  }
  const matches = (s: string, q: string) =>
    s.toLowerCase().includes(q.trim().toLowerCase());
  const rows = data.candidates.filter(
    (p) =>
      matches(p.name + " " + p.role, query) &&
      (filter === "All statuses" || status(p.id) === filter),
  );
  const openings = data.openings.filter((o) =>
    matches(o.title + " " + o.company, roles),
  );
  return (
    <>
      <header>
        <nav>
          <a className="brand" href="/">
            <i>
              <Send size={21} />
            </i>
            RecruitFlow
          </a>
          <a className="tab" href="/">
            <UsersRound />
            Candidates
          </a>
          <label className="user">
            <b>{user === "r1" ? "D" : "O"}</b>
            <span>
              <small>Recruiter</small>
              {data.recruiters.find((r) => r.id === user)?.name}
            </span>
            <ChevronDown />
            <select
              aria-label="Recruiter"
              value={user}
              onChange={(e) => {
                choose(e.target.value);
                sessionStorage.setItem("recruiter", e.target.value);
              }}
            >
              {data.recruiters.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
        </nav>
      </header>
      <main>
        {error && (
          <div role="alert">
            {error}
            <button onClick={() => warn("")} aria-label="Dismiss">
              <X />
            </button>
          </div>
        )}
        {!person ? (
          <>
            <section className="hero">
              <Art />
              <div className="eyebrow">Talent workspace</div>
              <h1>Candidates</h1>
              <p>
                Find a candidate, review their profile and add them to an
                opening.
              </p>
            </section>
            <section className="card">
              <div className="toolbar">
                <h2>
                  All candidates <em>{rows.length}</em>
                </h2>
                <label className="search">
                  <Search />
                  <input
                    type="search"
                    placeholder="Search by name or role"
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                </label>
                <select
                  aria-label="Filter by status"
                  value={filter}
                  onChange={(e) => change(e.target.value)}
                >
                  {["All statuses", "Available", "Reserved"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="grid head">
                <span>Candidate</span>
                <span>Availability</span>
                <span>Applications</span>
                <span>Summary</span>
              </div>
              {rows.map((p) => {
                const active = apps(p.id).filter(
                  (a) => a.status !== "withdrawn",
                );
                return (
                  <a
                    className="grid row"
                    key={p.id}
                    href={"/candidates/" + p.id}
                  >
                    <div className="name">
                      <Avatar p={p} />
                      <div>
                        <strong>{p.name}</strong>
                        <small>{p.role}</small>
                      </div>
                    </div>
                    <div>
                      <span className={"pill " + status(p.id)}>
                        {status(p.id)}
                      </span>
                    </div>
                    <span className="count">
                      {active.length
                        ? ["draft", "presented"]
                            .map((s) => {
                              const n = active.filter(
                                (a) => a.status === s,
                              ).length;
                              return n
                                ? n +
                                    " " +
                                    s +
                                    (s === "draft" && n > 1 ? "s" : "")
                                : "";
                            })
                            .filter(Boolean)
                            .join(" · ")
                        : "—"}
                    </span>
                    <span
                      className={"summary " + (!p.summary ? "missing" : "")}
                    >
                      {p.summary ? <CheckCircle2 /> : <PenLine />}
                      {p.summary ? "Added" : "Missing"}
                    </span>
                    <ChevronRight />
                  </a>
                );
              })}
              {!rows.length && (
                <div className="empty">
                  No matches.{" "}
                  <button
                    onClick={() => {
                      search("");
                      change("All statuses");
                    }}
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </section>
          </>
        ) : (
          <>
            <a className="back" href="/">
              <ArrowLeft />
              All candidates
            </a>
            <section className="card profile">
              <div className="name">
                <Avatar p={person} />
                <div>
                  <h1>{person.name}</h1>
                  <p>{person.role}</p>
                </div>
                <span className={"pill " + status(person.id)}>
                  {status(person.id)}
                </span>
                <button
                  className="primary"
                  onClick={() => {
                    find("");
                    drawer.current?.showModal();
                  }}
                >
                  <Plus />
                  Add to opening
                </button>
              </div>
              {reserved(person.id) && (
                <p className="notice">
                  Reserved for {opening(reserved(person.id)!.openingId).company}
                  . Withdraw all presented applications to release this
                  candidate.
                </p>
              )}
              <div className="line">
                <h2>
                  <FileText />
                  Professional summary
                </h2>
                <button onClick={showEditor}>
                  <PenLine />
                  Edit
                </button>
              </div>
              <p className="copy">
                {person.summary ||
                  "Add a summary before presenting this candidate to a client."}
              </p>
            </section>
            <section id="applications" className="card">
              <div className="toolbar">
                <h2>
                  <BriefcaseBusiness />
                  Applications <em>{apps(person.id).length}</em>
                </h2>
              </div>
              {!apps(person.id).length && (
                <div className="empty">
                  No applications yet. Add to an opening to create a draft.
                </div>
              )}
              {apps(person.id).map((a) => {
                const o = opening(a.openingId),
                  reason = eligibility(data, person, o, true);
                return (
                  <article key={a.id}>
                    <div className="line">
                      <div>
                        <strong>{o.title}</strong>
                        <small>{o.company}</small>
                      </div>
                      <span className={"pill " + a.status}>{a.status}</span>
                      <div className="actions">
                        {a.status === "draft" && (
                          <button
                            disabled={!!reason || busy}
                            className="primary"
                            onClick={() =>
                              run(
                                "present",
                                { id: a.id },
                                "Presented to " + o.company,
                              )
                            }
                          >
                            <ArrowUpRight />
                            Present
                          </button>
                        )}
                        {a.status !== "withdrawn" && (
                          <button
                            disabled={busy}
                            onClick={() =>
                              run(
                                "withdraw",
                                { id: a.id },
                                "Application withdrawn",
                              )
                            }
                          >
                            Withdraw
                          </button>
                        )}
                      </div>
                    </div>
                    {a.status === "draft" && reason && (
                      <div className="notice">
                        {reason}{" "}
                        {reason.includes("summary") && (
                          <button onClick={showEditor}>Add summary</button>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </section>
            <dialog ref={drawer} aria-label="Add to opening">
              <div className="line">
                <h2>Add to opening</h2>
                <button
                  aria-label="Close"
                  onClick={() => drawer.current?.close()}
                >
                  <X />
                </button>
              </div>
              <p>{person.name} · Select a role to create a draft.</p>
              <label className="search">
                <Search />
                <input
                  type="search"
                  placeholder="Search openings or clients"
                  value={roles}
                  onChange={(e) => find(e.target.value)}
                />
              </label>
              {!openings.length && <p>No matching openings.</p>}
              {openings.map((o) => {
                const reason = eligibility(data, person, o);
                return (
                  <article key={o.id}>
                    <div className="line">
                      <Building2 />
                      <div>
                        <strong>{o.title}</strong>
                        <small>{o.company}</small>
                      </div>
                      {reason ? (
                        <LockKeyhole className="end" />
                      ) : (
                        <button
                          disabled={busy}
                          className="primary end"
                          onClick={() =>
                            run(
                              "add",
                              { openingId: o.id },
                              "Draft added · " + o.title,
                            )
                          }
                        >
                          <Plus />
                          Add
                        </button>
                      )}
                    </div>
                    {reason && (
                      <div className="notice">
                        {reason}{" "}
                        {o.status === "open" && (
                          <a
                            href="#applications"
                            onClick={() => drawer.current?.close()}
                          >
                            View applications
                          </a>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </dialog>
            <dialog ref={editor} aria-label="Edit summary">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  run("summary", { summary }, "Summary saved");
                }}
              >
                <h2>Professional summary</h2>
                <textarea
                  aria-label="Summary"
                  maxLength={2000}
                  rows={6}
                  value={summary}
                  onChange={(e) => edit(e.target.value)}
                />
                <div className="actions">
                  <button type="button" onClick={() => editor.current?.close()}>
                    Cancel
                  </button>
                  <button disabled={busy} className="primary">
                    Save summary
                  </button>
                </div>
              </form>
            </dialog>
          </>
        )}
        {message && (
          <div role="status">
            <CheckCircle2 />
            {message}
          </div>
        )}
      </main>
    </>
  );
}
