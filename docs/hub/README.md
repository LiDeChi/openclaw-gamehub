# OpenClaw Game Hub (MVP)

A minimal “Hub + Worker” system:

- Hub (public website): auth + projects + tasks + artifacts
- Worker (community-run): pulls tasks, builds games locally, uploads preview artifacts

## What Works Today

- Hub:
  - Supabase Auth login (email magic link)
  - Create/list projects
  - Create/list workers (token shown once)
  - Queue `build_web` tasks
  - Worker APIs: poll/claim + report + R2 presign
- Worker:
  - Poll tasks, run `npm ci && npm run build`, zip `dist/|build/|out`, upload to R2

## Local Development

### Hub

```bash
cd apps/hub
cp .env.example .env.local
# fill in env vars
npm i
npm run dev
```

### Worker

```bash
cd packages/worker
npm i
npm run build

export HUB_URL=http://localhost:3000
export WORKER_TOKEN=<token>

node dist/index.js
```

## Supabase Setup

- Create a Supabase project
- Apply SQL in this order:
  - `apps/hub/supabase/schema.sql`
  - `apps/hub/supabase/rls.sql`
  - `apps/hub/supabase/claim_next_task.sql`

## Deployment

See `docs/hub/DEPLOY_VERCEL.md`.
