# OpenClaw Game Hub (MVP)

A minimal “Hub + Worker” system:

- Hub (public website): auth + projects + tasks + artifacts
- Worker (community-run): pulls tasks, builds games locally, uploads preview artifacts

## Deploy

See `docs/hub/DEPLOY_VERCEL.md`.

## Local Dev

```bash
npm i

# Hub
npm run dev:hub

# Worker (in another terminal)
cd packages/worker
npm run build

export HUB_URL=http://localhost:3000
export WORKER_TOKEN=<token>
node dist/index.js
```
