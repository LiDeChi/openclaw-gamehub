# OpenClaw Dashboard 1-minute Demo (Playwright + Remotion) Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Generate a 60s/30fps demo video that shows basic OpenClaw Gateway Dashboard navigation (Overview → Cron Jobs → Nodes → Sessions) with subtitles timed to the UI actions.

**Architecture:** Use Playwright to (1) authenticate into the local Dashboard using the Gateway token, (2) drive deterministic clicks, and (3) record the page viewport as MP4. Emit timestamped “marks” during automation and convert them into subtitle segments. Use Remotion to compose the raw MP4 + optional intro card + burned-in captions, then render `final.mp4`.

**Tech Stack:** Node (ESM), Playwright, Remotion, ffmpeg/ffprobe (verification only).

---

## Constraints / decisions

- **Recording scope:** Page viewport only (Playwright `recordVideo`), not full desktop.
- **FPS:** 30.
- **Duration:** Exactly ~60s by padding with `page.waitForTimeout()` based on elapsed time.
- **Authentication:** Prefer `?token=` in URL for local dashboard. Token must come from env (`OPENCLAW_GATEWAY_TOKEN`) or by reading `~/.openclaw/openclaw.json` at runtime (do not hardcode tokens in repo).
- **Safety:** No actions that send messages externally; browsing only.

## File layout

- Create: `scripts/openclaw-demo/record.mjs` — Playwright automation + video capture + marks.json
- Create: `scripts/openclaw-demo/subtitles.mjs` — convert marks → subtitles.json + subtitles.srt
- Create: `scripts/openclaw-demo/run.mjs` — one-shot orchestration (record → generate subs → stage assets → remotion render)
- Create: `scripts/openclaw-demo/lib/time.mjs` — helpers (ms→SRT time, etc.)
- Create: `scripts/openclaw-demo/lib/token.mjs` — load token from env or config file

- Create: `video/openclaw-demo/src/index.ts`
- Create: `video/openclaw-demo/src/Root.tsx`
- Create: `video/openclaw-demo/src/Demo.tsx`
- Create: `video/openclaw-demo/public/.gitkeep` (assets staged here at runtime)

- Create: `tests/subtitles.test.mjs` — Node test runner unit tests for subtitle segmentation + SRT formatting

- Modify: `package.json` — add devDependencies + npm scripts

- Create output dirs:
  - `recordings/openclaw-demo/raw.mp4`
  - `recordings/openclaw-demo/marks.json`
  - `recordings/openclaw-demo/subtitles.json`
  - `recordings/openclaw-demo/subtitles.srt`
  - `recordings/openclaw-demo/final.mp4`

---

### Task 1: Add minimal tooling + npm scripts

**Files:**
- Modify: `package.json`

**Step 1: Add devDependencies**
- Add `remotion` and `@remotion/media-utils` as devDependencies (keep Playwright as dependency).

**Step 2: Add npm scripts**
- `demo:record`: `node scripts/openclaw-demo/record.mjs`
- `demo:subs`: `node scripts/openclaw-demo/subtitles.mjs`
- `demo:render`: `npx remotion render video/openclaw-demo/src/index.ts Demo recordings/openclaw-demo/final.mp4 --log=verbose`
- `demo:all`: `node scripts/openclaw-demo/run.mjs`

**Step 3: Install**
Run: `npm install`
Expected: install completes; `node -e "console.log('ok')"` works.

**Step 4: Commit**
```bash
git add package.json package-lock.json
git commit -m "chore: add remotion deps and demo scripts"
```

---

### Task 2: Implement subtitle timing library + tests (TDD)

**Files:**
- Create: `scripts/openclaw-demo/lib/time.mjs`
- Create: `scripts/openclaw-demo/subtitles.mjs`
- Create: `tests/subtitles.test.mjs`

**Step 1: Write failing tests**
Create `tests/subtitles.test.mjs` (Node built-in test runner):
- `msToSrtTime(0) === "00:00:00,000"`
- `msToSrtTime(61500) === "00:01:01,500"`
- `marksToSegments()` creates contiguous segments; last segment ends at `targetMs`.

Run: `node --test tests/subtitles.test.mjs`
Expected: FAIL (modules not found).

**Step 2: Minimal implementation**
Implement:
- `msToSrtTime(ms)`
- `marksToSegments(marks, targetMs)`
- `segmentsToSrt(segments)`

**Step 3: Re-run tests**
Run: `node --test tests/subtitles.test.mjs`
Expected: PASS.

**Step 4: Commit**
```bash
git add scripts/openclaw-demo/lib/time.mjs scripts/openclaw-demo/subtitles.mjs tests/subtitles.test.mjs
git commit -m "feat: generate subtitles from automation marks"
```

---

### Task 3: Implement token loader

**Files:**
- Create: `scripts/openclaw-demo/lib/token.mjs`

**Step 1: Implement `loadGatewayToken()`**
Priority:
1) `process.env.OPENCLAW_GATEWAY_TOKEN`
2) parse `~/.openclaw/openclaw.json` and read `gateway.auth.token`
If missing: throw with a clear message.

**Step 2: Quick manual check**
Run: `node -e "import('./scripts/openclaw-demo/lib/token.mjs').then(m=>m.loadGatewayToken().then(t=>console.log(t.length)))"`
Expected: prints a length > 10 (do not print token).

**Step 3: Commit**
```bash
git add scripts/openclaw-demo/lib/token.mjs
git commit -m "feat: load gateway token for dashboard automation"
```

---

### Task 4: Playwright recording script (60s, 30fps timeline marks)

**Files:**
- Create: `scripts/openclaw-demo/record.mjs`

**Step 1: Implement recorder**
Behavior:
- Launch Chromium via Playwright.
- `newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: 'recordings/openclaw-demo/_tmp', size: { width: 1280, height: 720 } } })`
- Open `http://127.0.0.1:18789/?token=${token}`.
- Wait for sidebar/nav visible.
- Drive deterministic navigation with `page.getByRole('link', { name: 'Overview' })` etc.
- After each major step, call `mark(text)` storing `{ tMs, text }`.
- Ensure total runtime ~60s: compute elapsed, sleep remaining.
- Close page/context; move recorded MP4 to `recordings/openclaw-demo/raw.mp4`.
- Write `recordings/openclaw-demo/marks.json`.

Subtitle texts (Chinese, concise):
1) “这是 OpenClaw 的 Gateway Dashboard（本地控制台）”
2) “Overview：整体状态与健康检查”
3) “Cron Jobs：定时任务（这里只做浏览）”
4) “Nodes：节点能力与录屏/相机等入口”
5) “Sessions：当前会话与上下文”
6) “结束：这就是一个最小可用的自操作演示流水线”

**Step 2: Run recording**
Run: `node scripts/openclaw-demo/record.mjs`
Expected:
- `recordings/openclaw-demo/raw.mp4` exists
- `recordings/openclaw-demo/marks.json` exists

**Step 3: Verify MP4**
Run:
- `ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 recordings/openclaw-demo/raw.mp4`
Expected: around `60` seconds.

**Step 4: Commit**
```bash
git add scripts/openclaw-demo/record.mjs
git commit -m "feat: record 1-minute dashboard demo with playwright"
```

---

### Task 5: Remotion composition that burns in captions

**Files:**
- Create: `video/openclaw-demo/src/index.ts`
- Create: `video/openclaw-demo/src/Root.tsx`
- Create: `video/openclaw-demo/src/Demo.tsx`
- Create: `video/openclaw-demo/public/.gitkeep`

**Step 1: Implement Remotion composition**
- Composition name: `Demo`
- `fps=30`, `width=1280`, `height=720`, `durationInFrames=1800`.
- Base layer: `<OffthreadVideo src={staticFile('raw.mp4')} />`
- Captions layer: load `subtitles.json` from `staticFile('subtitles.json')` and render current line based on `useCurrentFrame()`.
- Minimal styling: bottom-center, semi-opaque background, max width ~90%.
- Optional: 1s title overlay at start (simple fade).

**Step 2: Commit**
```bash
git add video/openclaw-demo
git commit -m "feat: remotion composition for demo video + captions"
```

---

### Task 6: Orchestrator (one command) + end-to-end verification

**Files:**
- Create: `scripts/openclaw-demo/run.mjs`

**Step 1: Implement `run.mjs`**
- Ensure dirs exist.
- Run record.
- Generate `subtitles.json` + `subtitles.srt` from `marks.json`.
- Copy `raw.mp4` + `subtitles.json` into `video/openclaw-demo/public/` (overwrite allowed).
- Run remotion render → `recordings/openclaw-demo/final.mp4`.

**Step 2: End-to-end run**
Run: `npm run demo:all`
Expected:
- `recordings/openclaw-demo/final.mp4` exists
- Plays with burned-in subtitles.

**Step 3: Commit**
```bash
git add scripts/openclaw-demo/run.mjs
git commit -m "feat: one-command dashboard demo pipeline"
```

---

## Done criteria
- `npm run demo:all` produces a ~60s `final.mp4` at 30fps, 1280×720.
- Subtitles are time-aligned with the navigation steps (within ~0.2s).
- No tokens are printed to stdout or written into repo.
