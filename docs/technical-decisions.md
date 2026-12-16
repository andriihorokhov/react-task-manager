# Technical decisions

Each decision has three parts: what was chosen, why, and what it costs. The first ten are the ones the project walkthrough defends. The rest are smaller choices that a reviewer will still see in the code.

## The ten that the walkthrough defends

### 1. The page and the API on one registrable domain

**Decision:** the page is `tasks.horokhov.dev`, the API is `tasks-api.horokhov.dev`. Both cookies are `HttpOnly`, `Secure` and `SameSite=Lax`.

**Why:** two hosts under one registrable domain are the same site for the browser, so the auth cookies count as first-party. On two default `*.up.railway.app` hosts they would be cross-site: the cookies would need `SameSite=None`, and browsers that block third-party cookies would drop them.

**Cost:** a domain to buy and keep. The two hosts are still different origins, so the API needs CORS with credentials, locked to `CORS_ORIGIN`, and the browser sends a preflight before JSON requests.

### 2. A private copy of the sample data for every demo visitor

**Decision:** **Try the demo** creates a fresh user `demo-<random>@example.com` with four sample projects, signs them in and starts a normal session. Demo users older than 24 hours are deleted the next time anyone starts a demo.

**Why:** a shared demo account would show one visitor's edits and deletions to the next one, and someone could empty it. A copy per visitor is safe to break.

**Cost:** every click writes a user, projects and tasks to the production database. The cleanup runs only when a demo starts, so old copies stay until then. `POST /demo` is limited to 5 a minute per IP to keep a script from filling the database.

### 3. Subtasks from Gemini as a job: 202, then polling

**Decision:** `POST /tasks/:id/subtasks` stores a `Job` row and answers `202` with its id at once. The model runs after the response. The page asks `GET /tasks/:id/jobs/:jobId` every 500 ms until the job is `completed` or `failed`, for at most 45 seconds.

**Why:** the model takes several seconds and can time out. Holding the HTTP request open that long breaks on proxy timeouts and leaves the user with nothing to show. A `Job` row also gives a place for the status and the error, and lets the server refuse a second breakdown while one is running (`409`).

**Cost:** polling sends up to 90 small requests per breakdown. The job runs inside the API process (`setImmediate`), not in a separate worker: if the process restarts mid-job, the row stays `running` and that task answers `409` until the row is cleared. A real queue or a sweep of stale jobs would fix it. The model call has a 20-second timeout and one retry; a daily limit (`429` from Gemini) fails the job at once. One user can start 5 jobs a minute.

### 4. Short access token plus a revocable session

**Decision:** the access token is a JWT that lives 15 minutes in the `token` cookie. The refresh token is a random string in the `refresh` cookie for 7 days, sent only to the path `/refresh`. The `Session` table stores only its SHA-256 hash. The auth middleware checks the JWT signature **and** that its `Session` row still exists.

**Why:** a JWT on its own cannot be revoked. It is valid until `exp`, whatever happens on the server. With the `Session` check, logout and a password reset take effect on the next request, not 15 minutes later. Hashing means a leaked database does not hand out working refresh tokens.

**Cost:** every authenticated request reads the database, so the main selling point of a JWT, no lookup, is gone. The JWT still carries the user id and expiry without a second query.

### 5. Refresh token rotation with reuse detection

**Decision:** every `/refresh` issues a new refresh token and moves the old hash to `previousHash`. If a token arrives that is not in `tokenHash` but is in `previousHash`, two holders share the session, and the server deletes that session. Other sessions of the user stay.

**Why:** with plain rotation, a thief who refreshes first keeps the session and the real user is silently logged out. With reuse detection, the real user's next refresh ends the thief's session too.

**Cost:** it only works if the real user comes back, and it sees only one rotation back: after two rotations by the thief, the user's old token matches nothing and gets a plain `401`, while the thief stays. Two tabs refreshing at the same moment look like theft and log the browser out. The client mitigates this with one shared refresh promise (`refreshInFlight`). The full fix is a table of every used hash per session.

### 6. Cursor pagination on `(deadline, id)`

**Decision:** the task list comes in pages of 20, sorted by `deadline` ascending, tasks without a deadline last, then `id`. The cursor is the last row's deadline and id. The next page starts with `deadline > X OR (deadline = X AND id > Y)`. The response carries `total` and `nextCursor`.

**Why:** with an offset, a task created or deleted above the current page shifts every row, so the next page repeats or skips one. A cursor starts after a known row. `id` is in the cursor because deadlines repeat, and only `(deadline, id)` points at exactly one row.

**Cost:** no jumping to page 7, only "next". The sort order is fixed by the cursor; a new sort needs a new cursor shape. `NULL` deadlines need their own branch in the condition.

### 7. The overview reads filtered lists from the database

**Decision:** `GET /overview` returns up to five overdue tasks, up to five due in the next seven days, and per-project progress. The two lists are filtered, sorted and limited in the query. The client sends its own date as `today`, so "overdue" follows the user's day, not the server's time zone.

**Why:** the page needs a handful of rows, not the whole task table, and the database does that filtering better than JavaScript.

**Cost, and what is not done yet:** the per-project numbers (`done`, `total`, `overdue`) are counted in JavaScript after loading every task of every project. That is fine for a demo and grows with the data. The fix is a filtered relation count in the query (`_count` with `where`), so the database returns three numbers per project instead of all rows.

### 8. The password reset token: hashed, single-use, one hour

**Decision:** the reset link carries a random token. `PasswordReset` stores only its SHA-256 and `expiresAt`, one hour ahead. A new request for the same email deletes the previous row. A successful reset changes the password, deletes the row and deletes every session of the user. The answer to "send me a link" is the same whether the account exists or not, and it is sent before the lookup and the email, so its timing does not tell either.

**Why:** hashed, so a leaked database gives no working links. Single-use, because the link sits in a mailbox for years. One hour, because a short window limits what a forwarded or intercepted email can do. Ending every session means whoever knew the old password is out.

**Cost:** a user who opens the email late has to ask again. The mail goes through Resend from `noreply@horokhov.dev`, a paid dependency. Requests are limited to 5 an hour per IP, separately from login.

### 9. Registration has its own limit

**Decision:** `POST /register` allows 10 accounts an hour per IP, with its own counter. Login has another: 5 attempts a minute.

**Why:** the login limit stops password guessing. The registration limit stops someone creating accounts in bulk, which matters because every account can spend the shared Gemini quota. A shared counter would lock registration after five failed logins from the same address.

**Cost:** everyone behind one NAT, an office for example, shares the hour. That is acceptable for this app. Tests send `x-register-bucket` to get their own counter; outside tests the header is ignored.

### 10. A separate Express API instead of Next route handlers

**Decision:** the API is its own Express process in `server/`, next to the Next.js app in `src/`. Both are deployed as separate Railway services from one repository.

**Why:** the goal was to learn Node and Express properly: middleware, error handling, rate limits, a process with its own health check. A standalone API can also serve another client.

**Cost:** two services, two deploys, CORS, and the cookie setup in decision 1. For this app, Next route handlers would have been enough.

## Smaller decisions

### Frontend

- **Tailwind CSS 4, not CSS Modules.** Utility classes are what React and Next codebases and generated UI use. Tailwind loads through `@tailwindcss/postcss`; the theme lives in `src/index.css`.
- **Next.js App Router.** Routes are files in `src/app`. `(app)` holds the signed-in pages behind `Layout`, which checks `/me`; `(auth)` holds login, register and the reset pages.
- **TanStack Query owns server data.** Lists and details come from `useQuery`, changes go through `useMutation`, and pages that need the same data share one cache entry. No fetching in server components and no server actions, because the cookies belong to the API host.
- **`'use client'` only where hooks are needed.** `page.tsx` files stay server components and export `metadata`; client pages that cannot export it get a small `layout.tsx` that only sets the title.
- **The page animates in, not out.** `AnimatePresence mode="wait"` with `key={pathname}` mounted the new page twice in the App Router: the exiting element already rendered the new children. End-to-end tests caught duplicated elements. The exit animation was dropped.
- **Focus after delete.** Deleting a row moves focus to the next row, the previous one, or the empty state, so keyboard and screen reader users do not lose their place.

### API and operations

- **A second "Break into subtasks" is refused, not merged.** Replacing the list would erase rows the user edited after the model. While a task has subtasks or a breakdown is running, the server answers `409`.
- **Error codes:** an invalid body is `400`, a taken email `409`, someone else's task `404`, not `403`, because `403` would confirm that the id exists, a server failure `500` with a generic message.
- **Passwords use `scrypt`** through the async API, so hashing does not block the event loop, and compare with `timingSafeEqual`.
- **The server refuses to start without `PORT` or `JWT_SECRET`,** so a broken deploy fails at once, not at the first login.
- **`trust proxy` is 2.** Railway's proxy and the CDN in front of it are two hops; with one, `req.ip` was the CDN and the login limit counted the wrong address. `true` is not used, because the client controls the leftmost `X-Forwarded-For`.
- **`GET /health`** answers `200` only when the process runs and PostgreSQL answers `SELECT 1`, otherwise `503`. Railway switches traffic to a new deploy after it.
- **Helmet on the API,** with CSP off because the answers are JSON, and `Cross-Origin-Resource-Policy: cross-origin` because the page reads them from another host. HSTS is off when `COOKIE_SECURE=false`, so local HTTP does not stick to HTTPS.
- **Logs** are one JSON line per request with a level, a request id and the status, without the query string, because a reset token could be in it.
- **Sentry is on the Next app only,** and only when `NEXT_PUBLIC_SENTRY_DSN` is set, so local runs and CI send nothing. Traces and replay are off.
- **Docker Compose runs the API and PostgreSQL locally.** The Dockerfile is `docker/api.Dockerfile`, not in the root: Railway builds every service of a repository with a root `Dockerfile`, and the page service broke when it did. Production is built by Railway from `package.json`.
