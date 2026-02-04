# Context Injection Panel (A/B) — Design

## Goal
Provide a visual + interactive panel to inspect what context was injected into a model call:
- system prompt
- history messages selected
- memory/tool outputs injected
- final assembled prompt (if available)

Scope for this iteration:
- **A (Inspector):** browse runs + see a structured breakdown; filter/search; copy.
- **B (Replay/Export):** open a single run and export the exact payload(s) used for the call (JSON) and the assembled prompt text.

Not in scope (future C): editing knobs + dry-run / re-execute.

## Key Constraint
OpenClaw’s built-in Gateway Dashboard is not modified here. Instead we use an **observability surface that already exists in config**: `diagnostics.cacheTrace` (JSONL).

This avoids rebuilding the Gateway/UI while still giving us a faithful view of the actual inputs.

## Data Source
Enable `diagnostics.cacheTrace` in `~/.openclaw/openclaw.json`:
- `diagnostics.cacheTrace.enabled = true`
- optional `diagnostics.cacheTrace.filePath` (defaults to `$OPENCLAW_STATE_DIR/logs/cache-trace.jsonl`)
- keep `includePrompt/includeSystem/includeMessages` enabled for maximum fidelity

Example snippet:

```json
{
  "diagnostics": {
    "cacheTrace": {
      "enabled": true,
      "includeMessages": true,
      "includePrompt": true,
      "includeSystem": true
    }
  }
}
```

The panel reads the JSONL and groups entries into “runs”.

## UX
Single-page app (no framework):
- Left: run list (timestamp, model, sessionKey/agent, prompt bytes, message count)
- Right: detail view with tabs/sections:
  - Overview (model, provider, timestamps)
  - System prompt
  - Messages (role + preview; collapsible)
  - Tool/context blocks (as recorded)
  - Assembled prompt (raw text, if present)
  - Export buttons (JSON / prompt.txt)

## API / Implementation
Local server:
- `GET /` static UI
- `GET /api/runs?limit=&q=` list summaries
- `GET /api/runs/:id` full record
- `GET /api/runs/:id/export.json` raw JSON
- `GET /api/runs/:id/prompt.txt` assembled prompt text (if present)

Run identity:
- derived from JSONL offset + timestamp (stable enough for local inspection)

Performance:
- parse JSONL line-by-line
- keep an in-memory index (last N entries) with file mtime polling

Security:
- binds to `127.0.0.1` by default
- no tokens printed; no external calls

## How to Run
1) Enable `diagnostics.cacheTrace` (above) and restart the gateway.
2) Start the inspector:

```bash
npm run -s context:inspector
```

3) Open the printed URL in a browser.

## Success Criteria
- With `cacheTrace` enabled, you can open the panel and inspect a recent model call and see:
  - system prompt
  - which messages were included
  - any injected tool outputs
  - assembled prompt (when available)
  - export JSON for reproducibility

## Follow-ups (Future)
- C: per-session overrides + dry-run generation
- integrate into Gateway Control UI via plugin/ext (requires upstream changes)
