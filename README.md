# Task Manager

Projects and tasks with priorities, deadlines and subtasks. A task can ask Gemini to split it into subtasks. Each visitor of the demo gets a private copy of the sample data.

Live app: https://tasks.horokhov.dev/

## Try the demo

Open the live app and press **Try the demo** on the login page. It creates a fresh account with sample projects and tasks and signs you in. Nobody else sees your copy. Copies older than 24 hours are deleted the next time someone starts a demo.

## Screenshots

|                                                                                        |                                                                                   |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| ![The login page with the Try the demo button](docs/screenshots/login.png)             | ![The overview: overdue tasks and the next 7 days](docs/screenshots/overview.png) |
| **Login** with the demo button                                                         | **Overview:** what is overdue and what is due in the next 7 days                  |
| ![A project page with search, filters and the task list](docs/screenshots/project.png) | ![A task page with subtasks written by Gemini](docs/screenshots/task.png)         |
| **Project:** search, filters and tasks with priority and deadline                      | **Task:** subtasks from Break into subtasks                                       |

## Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, TanStack Query, framer-motion, Zod
- **Backend:** Node.js 22, Express 5, PostgreSQL 18, Prisma 7
- **Auth:** a short-lived JWT access token and a rotating refresh token, both in HttpOnly cookies, backed by a `Session` row per browser
- **Services:** Railway (hosting), Google Gemini (subtasks), Resend (password reset mail), Sentry (frontend errors), GitHub Actions (CI)
- **Tests:** `node --test` for the API, Vitest and Testing Library for components, Playwright end to end

## Architecture

```mermaid
flowchart LR
  B[Browser] -->|pages| W[Next.js app<br/>tasks.horokhov.dev]
  B -->|fetch with cookies| A[Express API<br/>tasks-api.horokhov.dev]
  A --> D[(PostgreSQL)]
  A -->|background job| G[Gemini]
  A --> R[Resend]
```

- The page and the API are two Railway services under one domain, so the auth cookies stay same-site.
- Every protected request checks the JWT signature and then that its `Session` row still exists. Logout, a password reset or a reused refresh token deletes the row, and the session ends at once.
- Generating subtasks answers `202` with a job id. The job runs after the response, and the page polls `GET /tasks/:taskId/jobs/:id` until it is done or failed.
- Lists are paged with a cursor of `(deadline, id)`. The overview's overdue and upcoming lists are filtered and limited in the query.

The reasons behind these choices are in [docs/technical-decisions.md](docs/technical-decisions.md).

## Routes

| URL                                   | Screen                                        |
| ------------------------------------- | --------------------------------------------- |
| `/`                                   | Overview: overdue, upcoming, project progress |
| `/projects`                           | Projects, create a project                    |
| `/projects/[id]`                      | One project: its tasks and the task form      |
| `/tasks`                              | All tasks with status filter and search       |
| `/tasks/[id]`                         | One task: fields, subtasks, Gemini subtasks   |
| `/login`, `/register`                 | Sign in, sign up, the demo button             |
| `/forgot-password`, `/reset-password` | Password reset by a one-time link             |

## Run locally

You need Node.js 22 and a running PostgreSQL.

1. Install and create the database:

   ```bash
   npm install
   createdb task_manager
   ```

2. Create `.env` in the project root:

   ```bash
   DATABASE_URL=postgresql://USER@localhost:5432/task_manager
   JWT_SECRET=any_long_random_string
   PORT=3001
   NEXT_PUBLIC_API_URL=http://localhost:3001
   CORS_ORIGIN=http://localhost:3000
   # Optional:
   GEMINI_API_KEY=        # without it, subtask generation fails
   RESEND_API_KEY=        # without it, reset mail is not sent
   NEXT_PUBLIC_SENTRY_DSN= # without it, no errors are reported
   ```

3. Apply the migrations:

   ```bash
   npx prisma generate
   npx prisma migrate deploy
   ```

4. Start the API and the app in two terminals:

   ```bash
   node --watch --env-file=.env server/app.ts
   npm run dev
   ```

Open http://localhost:3000.

## Tests

The API tests use a separate database, `task_manager_test`, never the one from `.env`, because they create and delete users.

```bash
createdb task_manager_test
export DATABASE_URL=postgresql://USER@localhost:5432/task_manager_test
export JWT_SECRET=secret_jwt_secret COOKIE_SECURE=false
npx prisma migrate deploy

npm test                  # API
npm run test:components   # components
npm run lint
npm run typecheck
```

End to end: Playwright starts the API on port 4100 and the built app on 3100, so the build has to point at that API:

```bash
export PORT=4100 CORS_ORIGIN=http://127.0.0.1:3100 NEXT_PUBLIC_API_URL=http://127.0.0.1:4100
npm run build
npx playwright install chromium
npx playwright test
```

CI runs the same steps on every push: [.github/workflows/ci.yml](.github/workflows/ci.yml).
