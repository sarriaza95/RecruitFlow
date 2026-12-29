# RecruitFlow

[Open the live demo](https://recruitflow-dots.vercel.app) · No registration required.

Search by name or role, open a profile, choose **Add to opening**, then **Add**. Drafts stay on the profile. Blocked roles show a reason and a next step before submission. Use the demo login **dana / Dana123!** or **omar / Omar123!**. Sign out in the header to switch accounts. Use a private window for a second simultaneous session. Sessions expire after eight hours and are cleared by db:reset. Credentials are public demo fixtures only.

## Run locally

Use Node 20.19+ with npm, in a writable folder as a regular user. Tested on Windows x64. No Docker or hosted account required. From the repository root in terminal one:

```sh
npm ci
npm run db:local
```

Wait for “Ready on 55433”. Leave this terminal open. In terminal two:

```sh
npm run db:setup
npm run dev
```

Open http://localhost:3000. On Windows use npm.cmd if PowerShell blocks npm.ps1. After restarting the computer, run db:local and dev again. Data lives under .data, outside Git. Local credentials are for loopback development only. Do not use real data.

## Commands

| Command | Purpose |
| --- | --- |
| npm run db:reset | Replace local demo records with the original sample. Destructive. |
| npm test | Run the eight API scenarios and an access-control test, including simultaneous writes. |
| npm run test:concurrency | Run case 8 alone. Starts its own HTTP listener. |
| npm run build | Compile and type-check the production app. |
| npm start | Serve the compiled app. |
| npm run test:e2e | After building, run Chrome against a temporary Next server on port 3229. |

Keep both databases running. Run test commands sequentially. Each suite resets the dedicated instance on port 55433, never the visible app on 55432. Browser tests require Google Chrome. To replay a manual case, reset the demo and refresh the browser first.

Case 8 sends two POSTs together with Promise.all to a loopback HTTP adapter around the same route handler. They target Peter’s two drafts with different recruiter IDs. The test checks HTTP 200 and 409, an actionable message, and one presented row plus one draft in PostgreSQL. It also checks that the saved opening and recruiter match the successful request and that the losing draft remains untouched. Either recruiter can win. This is an integration test, not a throughput benchmark.

## PostgreSQL migration

The local launcher runs actual PostgreSQL binaries. As an optional alternative, use **docker compose up -d --wait** instead of db:local. Both use the same ports. The Compose configuration has not been tested here.

For a fresh dedicated PostgreSQL database, set DATABASE_URL in the shell for both the setup command and the app. Run **npm run db:setup** once. It applies scripts/schema.sql transactionally and seeds scripts/sample.json if there are no candidates. To install only the initial schema, run **psql -d recruitflow -f scripts/schema.sql** against the intended server. The initial migration creates missing objects. It does not upgrade incompatible existing tables or move existing records. For a live dataset use pg_dump and pg_restore into a clean database instead of reseeding. Keep remote credentials out of Git. The reset CLI refuses non-default URLs.

## Public demo setup

For Vercel, connect a dedicated PostgreSQL database as DATABASE_URL before deploying. The build applies the initial schema and loads the six fictitious profiles only when the candidates table is empty. Deployments preserve existing applications. Do not point a preview at a production database. Use the demo credentials above without registering an account.

## Decisions and assumptions

- Next.js and TypeScript keep the pages and API in one repository. Plain CSS, native dialogs and Lucide icons keep the UI small. The postgres client exposes transaction boundaries directly. Zod validates commands.
- lib/rules.ts computes eligibility for the UI and server. lib/service.ts locks the candidate row before reading applications under READ COMMITTED. A waiting writer gets a new statement snapshot after the lock is released. Every mutation uses this path, including withdrawal and summary edits. A partial unique index separately protects active candidate/opening pairs. Direct SQL writers would need to follow the same reservation protocol.
- Drafts may coexist across clients. Presentation reserves a candidate until the last presentation for that client is withdrawn. A previous draft for a different client stays visible but blocked. A blank or whitespace-only summary prevents presentation. Editing a summary later does not undo a presentation. Withdrawal works even on closed openings. Openings and clients are read-only here.
- Presenting changes status only. There is no external delivery or client portal. Demo sessions use an HttpOnly cookie and server-side checks. Seed records have no invented author. Later changes store the last recruiter on applications. The UI refreshes on focus and after writes, including conflicts.
- For six people a full directory snapshot is simple. With more time I would add paginated queries, role-based access, audit events, live notifications and a repeatable contention benchmark. A public demo should be isolated from real customer data.

## How I used AI

I used OpenAI Codex for requirements analysis, scaffolding, TypeScript and SQL implementation, test generation, browser checks and documentation. The concurrency test checks persisted rows as well as responses, since a plausible UI alone cannot demonstrate the reservation guarantee.

Codex initially assumed that the installed Inter package exported a latin.css entry point. The production build rejected it. The import was changed to the supported package entry and the build was repeated. A mobile test also matched a hidden dialog heading and a button with the same text. Selecting the button by accessible role resolved that ambiguity.

## Another way

Start from a client’s vacancy and build a shortlist. Recruiters could review matching candidates side by side, see who is reserved and why, and create several drafts in a single review session. Before confirming, the server would recheck each candidate and return individual outcomes. A recruiter could fix a missing summary inline without losing the rest of the shortlist. I would compare time to first qualified presentation and failed attempts against the profile-first flow.
