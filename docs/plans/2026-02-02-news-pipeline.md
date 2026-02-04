# News Pipeline (RSS→Raw→30min Summaries→6h Insights) Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 每分钟低负载采集 3 个来源的新闻条目写入“原始文件”，每 30 分钟生成一次摘要并发出，每 6 小时对摘要做洞见总结并写入每日“总结文件”。

**Architecture:**
- **Ingest（代码/无模型）**：一个本地脚本每分钟跑一次，只做 RSS/Atom 拉取与去重，把条目（标题/链接/时间/摘要片段）追加到 JSONL「原始文件」。
- **Summarize（模型/低频）**：OpenClaw cron 每 30 分钟读取原始文件新增部分，按 AI/科技/经济/数学优先级做摘要，追加到「摘要文件」，并发到 Telegram。
- **Insights（模型/更低频）**：每 6 小时读取当日摘要文件新增部分，做更高层次归纳+观点，写入当日「总结文件」，并发到 Telegram。
- **Retention**：保留每日总结文件；原始文件与摘要文件次日清理。

**Tech Stack:**
- Node.js（或 Python）本地脚本 + JSONL/Markdown 文件
- OpenClaw `cron`（30min/6h/cleanup）+ `message` 推送

---

## Assumptions / Policy
- 采集阶段**不尝试绕过付费墙**；只记录 RSS/Atom 可得的公开信息（标题/链接/摘要/时间）。
- 摘要阶段如果要“浏览器读全文”，仅限**你已合法登录/订阅可见**的内容；不使用任何规避/破解付费墙的方式。

---

## File Layout
**Create (under workspace):**
- `memory/news-pipeline/state.json` — 游标、轮询指针、去重集合（按天滚动）
- `memory/news-pipeline/raw/YYYY-MM-DD.jsonl` — **原始文件**（JSONL，append-only）
- `memory/news-pipeline/summaries/YYYY-MM-DD.md` — **摘要文件**（append-only）
- `memory/news-pipeline/insights/YYYY-MM-DD.md` — **总结文件**（每日保留）
- `scripts/news-pipeline/ingest.mjs` — 每分钟采集脚本
- `scripts/news-pipeline/lib.mjs` — 解析/去重/路径工具
- `scripts/news-pipeline/launchd.plist` — 可选：macOS LaunchAgent

---

## Task 1: Create directories + skeleton scripts

**Files:**
- Create: `scripts/news-pipeline/lib.mjs`
- Create: `scripts/news-pipeline/ingest.mjs`
- Create: `memory/news-pipeline/.gitkeep` (optional)

**Step 1: Create directories**
Run:
```bash
mkdir -p memory/news-pipeline/{raw,summaries,insights} scripts/news-pipeline
```
Expected: dirs exist.

**Step 2: Create minimal lib helpers**
Implement helpers:
- `todayShanghai()`
- `pathsForDay(day)`
- `loadState()/saveState()`

**Step 3: Create minimal ingest script (dry-run)**
- Reads `state.json` (create if missing)
- Prints “OK” and exits

**Step 4: Manual run**
Run:
```bash
node scripts/news-pipeline/ingest.mjs --dry-run
```
Expected: exit 0.

**Step 5: Commit**
```bash
git add memory/news-pipeline scripts/news-pipeline
git commit -m "feat: scaffold news pipeline files"
```

---

## Task 2: Define source list (initial = existing blogwatcher sources)

**Files:**
- Create: `memory/news-pipeline/sources.json`

**Step 1: Write sources.json**
Start with existing AI/tech sources already stable in this environment:
- Google Research Blog (rss)
- Hugging Face Blog (rss)
- MIT Tech Review AI (rss)
- arXiv cs.AI (rss)
- arXiv cs.LG (rss)
- Anthropic News (html selector)
- OpenAI SDK releases/commits feeds

Format example:
```json
{
  "cursor": 0,
  "sources": [
    {"name":"Google Research Blog","feed":"https://research.google/blog/rss/","tags":["ai","tech"]},
    {"name":"arXiv cs.LG","feed":"https://export.arxiv.org/rss/cs.LG","tags":["ai","math"]}
  ]
}
```

**Step 2: Commit**
```bash
git add memory/news-pipeline/sources.json
git commit -m "feat: add initial news sources"
```

---

## Task 3: Implement 1-minute ingest loop (3 sources per tick)

**Files:**
- Modify: `scripts/news-pipeline/ingest.mjs`
- Modify: `scripts/news-pipeline/lib.mjs`
- Modify: `memory/news-pipeline/state.json`

**Step 1: Implement round-robin selection**
- Read `sources.json`
- Maintain `state.cursor` (0..N-1)
- Each run selects next 3 sources, wraps around.

**Step 2: Fetch RSS/Atom and parse minimal fields**
Option A (recommended): use a tiny dependency-free parser? If too painful:
Option B: use `python -m venv` + `feedparser` OR Node + `fast-xml-parser`.

For each entry, append JSONL record:
```json
{"ts":"...","source":"...","title":"...","url":"...","published":"...","snippet":"...","tags":["ai","tech"]}
```

**Step 3: De-dup**
- Keep a per-day `seenUrls` set in `state.json` (cap e.g. 5000; drop oldest)

**Step 4: Manual run + verify raw file grows**
Run twice:
```bash
node scripts/news-pipeline/ingest.mjs
sleep 2
node scripts/news-pipeline/ingest.mjs
```
Expected:
- `memory/news-pipeline/raw/YYYY-MM-DD.jsonl` exists
- second run does not duplicate same URLs

**Step 5: Commit**
```bash
git add scripts/news-pipeline memory/news-pipeline/state.json
git commit -m "feat: implement low-load rss ingest to daily raw jsonl"
```

---

## Task 4: Schedule ingest every minute (macOS LaunchAgent)

**Files:**
- Create: `scripts/news-pipeline/launchd.plist`

**Step 1: Write LaunchAgent**
- Label: `ai.openclaw.news-ingest`
- `StartInterval`: 60
- `ProgramArguments`: `/usr/bin/env`, `node`, `<workspace>/scripts/news-pipeline/ingest.mjs`
- `WorkingDirectory`: `<workspace>`
- `StandardOutPath/StandardErrorPath`: `memory/news-pipeline/ingest.log`

**Step 2: Install + load**
Run:
```bash
cp scripts/news-pipeline/launchd.plist ~/Library/LaunchAgents/ai.openclaw.news-ingest.plist
launchctl unload -w ~/Library/LaunchAgents/ai.openclaw.news-ingest.plist 2>/dev/null || true
launchctl load -w ~/Library/LaunchAgents/ai.openclaw.news-ingest.plist
```

**Step 3: Verify**
- Wait 2–3 minutes
- Confirm raw file + log updated.

**Step 4: Commit**
```bash
git add scripts/news-pipeline/launchd.plist
git commit -m "chore: add launchd agent for 1-minute ingest"
```

---

## Task 5: 30-minute summarizer cron (OpenClaw)

**Files:**
- Create: `scripts/news-pipeline/summarize-prompt.md` (prompt template)
- Modify: `memory/news-pipeline/state.json` (track last summarized byte offset or last line count)

**Step 1: Define summarization algorithm**
- Read raw JSONL lines since `state.lastSummaryLine`
- Filter/weight by tags/keywords: AI/科技/经济/数学
- Produce a concise markdown section with bullet points + links
- Append to `summaries/YYYY-MM-DD.md`

**Step 2: Create cron job (30 min)**
- Use `cron.add` (isolated session)
- Payload `agentTurn`:
  - Load new raw lines
  - Summarize
  - Send to Telegram (current group/topic)
  - Update `state.lastSummaryLine`

**Step 3: Manual trigger once**
- Run cron immediately to validate.

**Step 4: Commit**
```bash
git add scripts/news-pipeline memory/news-pipeline/state.json
git commit -m "feat: add 30min summarizer cron + persistent summary file"
```

---

## Task 6: 6-hour insights cron + daily insight file

**Files:**
- Modify: `memory/news-pipeline/state.json` (track last insights position)

**Steps:**
- Every 6h read新增摘要
- 写“洞见/趋势/相关性/下一步关注点”
- Append to `insights/YYYY-MM-DD.md`
- Send to Telegram

**Commit:**
```bash
git commit -m "feat: add 6h insights cron + daily insights file"
```

---

## Task 7: Daily cleanup

**Goal:** 次日删除昨日 raw + summaries，只保留 insights。

**Steps:**
- Cron at 00:30 Asia/Shanghai
- Remove `raw/<yesterday>.jsonl` and `summaries/<yesterday>.md`
- Keep `insights/<yesterday>.md`

---

## Verification Checklist
- Ingest: raw file grows ~every minute; CPU low; network requests small.
- Summaries: every 30min message appears; summary file appends.
- Insights: every 6h message appears; insights file appends.
- Cleanup: yesterday raw/summary removed; insights retained.

---

## Open Questions (need confirmation)
1) Telegram 推送目标：继续发当前 topic 还是新建“新闻”topic？（需要 threadId）
2) Sources 扩展：是否要把你发的 933 站点清单里 **Tech/Science + Business** 批量导入为 sources（会有不少 RSS 自动发现失败，需要容错/跳过）？
