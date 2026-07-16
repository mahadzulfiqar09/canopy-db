# Canopy DB

**DecodeLabs Full Stack Development Internship — Batch 2026**
Milestone: Project 3, *Database Integration*

Canopy DB gives the Canopy task dashboard permanent storage. It's the same
task/bed API shape as Project 2, now backed by a real relational database
(SQLite) with a proper schema, foreign keys, constraints, and every query
parameterized against SQL injection — no in-memory array, no ORM, just a
native driver and hand-written SQL, per the brief's "master the fundamentals
first" mandate.

A full write-up of the schema design and integration approach is in
**`Project_3_Report.docx`**, included alongside this README.

---

## 1. Overview

| | |
|---|---|
| **Goal** | Connect the backend to a database to store and retrieve data permanently |
| **Stack** | Node.js · Express · SQLite (via `better-sqlite3`, a native driver — no ORM) |
| **Schema** | Two tables, one relationship: `beds` (1) → `tasks` (many) |
| **Auth** | API-key gate (`x-api-key`) on write operations only |
| **Security** | Every query is parameterized; no string-built SQL anywhere |

## 2. Project structure

```
canopy-db/
├── src/
│   ├── server.js                  Boots the DB, then the HTTP server
│   ├── app.js                     Express app: middleware, routes, error handling
│   ├── db/
│   │   ├── schema.sql              Table definitions, constraints, indexes
│   │   ├── paths.js                Resolves the DB file path (no side effects)
│   │   ├── connection.js           Opens the shared SQLite connection
│   │   ├── migrate.js              Applies schema.sql (idempotent)
│   │   ├── seed.js                 Inserts default beds + sample tasks
│   │   └── reset.js                Deletes the DB file and rebuilds it
│   ├── routes/
│   │   ├── tasks.routes.js
│   │   ├── beds.routes.js
│   │   └── health.routes.js
│   ├── controllers/
│   │   ├── tasks.controller.js
│   │   └── beds.controller.js
│   ├── repositories/
│   │   ├── tasks.repository.js     All SQL for tasks — parameterized queries only
│   │   └── beds.repository.js      All SQL for beds
│   ├── middleware/
│   │   ├── validateTask.js         Request validation, incl. bed existence
│   │   ├── apiKeyAuth.js
│   │   └── errorHandler.js         404 handler + SQLite constraint translation
│   └── utils/
│       └── ApiError.js
├── data/                          SQLite file lives here at runtime (git-ignored)
├── package.json
├── .env.example
├── .gitignore
├── README.md
└── Project_3_Report.docx
```

## 3. Getting started

**Requirements:** Node.js 18+ and npm.

```bash
cd canopy-db
npm install
cp .env.example .env
npm start
```

`npm start` automatically applies the schema and seeds default data on
first run (both steps are idempotent — safe to run on every boot). The
server listens on `http://localhost:4000` by default.

```bash
curl http://localhost:4000/api/health
```

Useful scripts:

| Command | What it does |
|---|---|
| `npm start` | Boots the DB (migrate + seed) and starts the server |
| `npm run dev` | Same, but restarts automatically on file changes |
| `npm run db:migrate` | Applies `schema.sql` on its own |
| `npm run db:seed` | Inserts default beds/tasks if the tables are empty |
| `npm run db:reset` | **Deletes** the SQLite file and rebuilds it from scratch |

## 4. Configuration

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `4000` | Port the server listens on |
| `API_KEY` | `canopy-dev-key` | Required in `x-api-key` for POST/PUT/DELETE |
| `CORS_ORIGIN` | `*` | Allowed browser origin(s) |
| `DB_PATH` | `./data/canopy.db` | Where the SQLite file lives |

## 5. Database schema

Two tables, connected by a one-to-many relationship (one bed has many tasks):

```sql
CREATE TABLE beds (
  id    INTEGER PRIMARY KEY AUTOINCREMENT,
  slug  TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL
);

CREATE TABLE tasks (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  title      TEXT NOT NULL CHECK (length(trim(title)) > 0 AND length(title) <= 140),
  bed_id     INTEGER NOT NULL,
  done       INTEGER NOT NULL DEFAULT 0 CHECK (done IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (bed_id) REFERENCES beds(id) ON DELETE RESTRICT ON UPDATE CASCADE
);
```

- **Primary keys** (`id`) uniquely identify every row.
- **Foreign key** (`tasks.bed_id → beds.id`) enforces that a task can never
  point at a bed that doesn't exist, and `ON DELETE RESTRICT` stops a bed
  from being deleted while tasks still reference it.
- **`UNIQUE`** on `beds.slug` prevents duplicate categories.
- **`NOT NULL`** and **`CHECK`** constraints enforce required fields and
  valid value ranges at the database level — not just in application code.

See `src/db/schema.sql` for the full definition, including indexes.

## 6. API reference

Base URL: `http://localhost:4000/api`

### Health
| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Liveness check, including a live database ping |

### Beds (read-only reference data)
| Method | Path | Description |
|---|---|---|
| `GET` | `/beds` | List all beds, with a task count per bed |
| `GET` | `/beds/:slug` | Get a single bed by slug |

### Tasks
| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/tasks` | — | List tasks. Supports `?bed=deep-work` and `?done=true` |
| `GET` | `/tasks/:id` | — | Get a single task |
| `POST` | `/tasks` | ✅ | Create a task |
| `PUT` | `/tasks/:id` | ✅ | Update a task (`title`, `bed`, and/or `done`) |
| `DELETE` | `/tasks/:id` | ✅ | Delete a task |

**Task shape**
```json
{
  "id": 7,
  "title": "Deploy to production",
  "bed": "admin",
  "bedLabel": "Admin",
  "done": false,
  "createdAt": "2026-07-16 07:22:55"
}
```

### Executable examples

```bash
# List beds, with task counts
curl http://localhost:4000/api/beds

# List tasks in a specific bed
curl "http://localhost:4000/api/tasks?bed=admin"

# Create a task
curl -X POST http://localhost:4000/api/tasks \
  -H "Content-Type: application/json" \
  -H "x-api-key: canopy-dev-key" \
  -d '{"title": "Deploy to production", "bed": "admin"}'

# Mark it done
curl -X PUT http://localhost:4000/api/tasks/7 \
  -H "Content-Type: application/json" \
  -H "x-api-key: canopy-dev-key" \
  -d '{"done": true}'

# Delete it
curl -X DELETE http://localhost:4000/api/tasks/7 \
  -H "x-api-key: canopy-dev-key"
```

## 7. Status codes

| Code | Meaning | When |
|---|---|---|
| `200` | OK | Successful `GET` / `PUT` |
| `201` | Created | Successful `POST` |
| `204` | No Content | Successful `DELETE` |
| `400` | Bad Request | Validation fails, or a request references a bed that doesn't exist |
| `401` | Unauthorized | Missing/incorrect `x-api-key` on a write request |
| `404` | Not Found | Unknown task id, unknown bed slug, or an unmatched route |
| `409` | Conflict | A unique constraint was violated |
| `429` | Too Many Requests | Rate limit exceeded (120 requests/minute/IP) |
| `500` | Internal Server Error | Unexpected server-side failure |

## 8. Security notes

- **SQL injection.** Every query in `src/repositories/` uses `?`
  placeholders with bound parameters — user input is always passed as
  data, never concatenated into a SQL string. A title of
  `'; DROP TABLE tasks; --` is stored as a literal string, not executed;
  this was verified directly against a running instance during development.
- **Defense in depth.** `bed` values are validated twice: once in
  `validateTask.js` (a friendly 400 before touching the database) and
  again by the database's own `FOREIGN KEY` constraint (a safety net if
  that middleware is ever bypassed or a race condition slips through).
- **Auth.** Write endpoints require a shared `x-api-key`; reads stay open.

## 9. Design decisions

- **Native driver over an ORM.** `better-sqlite3` was chosen over an ORM
  (Prisma, Sequelize, etc.) to keep the SQL visible and explicit while
  still learning the fundamentals — matching the brief's stated mandate.
  Its synchronous API also removes a whole class of async bugs for a
  project this size.
- **Repository pattern.** All SQL lives in `src/repositories/`. Controllers
  never see a query string — they call plain functions
  (`tasksRepo.create(...)`, `bedsRepo.getBySlug(...)`). This is the same
  seam Project 2 already had for its in-memory store, so the migration
  from array to database didn't touch a single route or controller file.
- **SQLite, not a client-server database.** SQLite stores the entire
  database in one file and needs no separate server process — appropriate
  for "before you scale into complex databases," and it upgrades cleanly
  to Postgres/MySQL later via the same repository interface.

## 10. Where this goes next

Project 3 is the persistence phase. Later milestones typically add:

- User accounts and per-user data, once real authentication exists (the
  `beds`/`tasks` schema is ready to add a `user_id` foreign key to either
  table).
- A move to a client-server database (PostgreSQL, MySQL) for multi-instance
  deployments — the repository functions are the only place that would
  need to change.
- Automated tests (`supertest` + `jest`) against a temporary SQLite file
  per test run, since `app.js` exports a plain Express app.

## 11. Credits

Built for the DecodeLabs Full Stack Development Internship, Batch 2026.
📍 Greater Lucknow, India · 🌎 www.decodelabs.tech · ✉ decodelabs.tech@gmail.com
