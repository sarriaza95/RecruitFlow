-- Initial migration. Tables are created in foreign-key order.
CREATE TABLE IF NOT EXISTS recruiters (
    id text PRIMARY KEY,
    name text NOT NULL
);

CREATE TABLE IF NOT EXISTS clients (
    id text PRIMARY KEY,
    name text NOT NULL
);

CREATE TABLE IF NOT EXISTS openings (
    id text PRIMARY KEY,
    "clientId" text NOT NULL REFERENCES clients,
    title text NOT NULL,
    status text NOT NULL CHECK (status IN ('open', 'closed'))
);

CREATE TABLE IF NOT EXISTS candidates (
    id text PRIMARY KEY,
    name text NOT NULL,
    role text NOT NULL,
    summary text NOT NULL
);

CREATE TABLE IF NOT EXISTS applications (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    "candidateId" text NOT NULL REFERENCES candidates,
    "openingId" text NOT NULL REFERENCES openings,
    status text NOT NULL CHECK (status IN ('draft', 'presented', 'withdrawn')),
    "updatedBy" text REFERENCES recruiters
);

-- Keep withdrawn records without blocking a later application.
CREATE UNIQUE INDEX IF NOT EXISTS one_active
    ON applications ("candidateId", "openingId")
    WHERE status <> 'withdrawn';
CREATE TABLE IF NOT EXISTS sessions (
    token text PRIMARY KEY,
    recruiter text NOT NULL REFERENCES recruiters,
    expires timestamptz NOT NULL
);
