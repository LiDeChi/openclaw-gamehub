# Deploy OpenClaw Game Hub (Vercel + Supabase + Cloudflare R2)

This is the MVP deployment runbook for the Hub.

## 0) Prereqs

- A GitHub repo containing this code
- A Supabase project
- A Cloudflare account with R2 enabled
- A Vercel account

## 1) Supabase

### 1.1 Create project

Create a new Supabase project and note:
- Project URL
- Anon key
- Service role key

### 1.2 Apply SQL

In Supabase SQL editor, run these files in order:

1) `apps/hub/supabase/schema.sql`
2) `apps/hub/supabase/rls.sql`
3) `apps/hub/supabase/claim_next_task.sql`

### 1.3 Auth redirect URLs

In Supabase Auth settings:
- Add Redirect URL: `https://<vercel-domain>/auth/callback`
- (Optional) Add local dev redirect: `http://localhost:3000/auth/callback`

## 2) Cloudflare R2

### 2.1 Create bucket

Create an R2 bucket, e.g. `openclaw-gamehub-artifacts`.

### 2.2 Create R2 credentials

Create an API token / access key with read/write to the bucket.

### 2.3 Public access for previews

The MVP assumes artifacts are reachable via a public URL base:
- Configure a custom domain for the bucket, or another public serving layer
- Set `R2_PUBLIC_BASE_URL` to that HTTPS base (no trailing slash)

Example:
- `R2_PUBLIC_BASE_URL=https://artifacts.example.com`

## 3) Vercel

### 3.1 Import project

Create a new Vercel project from your GitHub repo.

Set:
- Root Directory: `apps/hub`

### 3.2 Environment variables

Set the env vars from `apps/hub/.env.example`.

Minimum required:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `R2_ENDPOINT`
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`
- `R2_BUCKET`
- `R2_PUBLIC_BASE_URL`

### 3.3 Deploy

Deploy to get a public domain.

## 4) Validate End-to-End

1) Visit `https://<vercel-domain>/login` and sign in.
2) Go to `Workers` and create a worker token.
3) Run a worker on your machine:

```bash
cd packages/worker
npm i
npm run build

export HUB_URL=https://<vercel-domain>
export WORKER_TOKEN=<token>

node dist/index.js
```

4) In Hub, create a Project with a web-game repo URL.
5) Open the project and click `Queue Web Build`.
6) Worker should claim the task and upload `preview.zip`.

If `R2_PUBLIC_BASE_URL` is correct, the returned `publicUrl` should load.

## Notes

- Workers never accept inbound connections; they only make outbound HTTPS calls to the Hub.
- For production hardening, you will likely want:
  - Artifact upload separate from task finalization (two-phase commit)
  - More robust task claiming + retries
  - Per-project worker permissions / allowlists
