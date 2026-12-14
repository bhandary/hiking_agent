---
name: verify-hike-planner
description: Drive the hike planner the way a hiker would, in the chat UI and the CLI. Use when a change touches the chat page, a hike request, a follow-up in the same thread, or the planner reply.
---

# Verify the hike planner

The primary surface is the chat UI at `http://127.0.0.1:3000`. It talks to the in-memory LangGraph server at `http://127.0.0.1:2024` (graph id `hike_planner`). The CLI (`python -m hike_agent`) is a second surface and does not use that server.

Threads live in the server process. A second browser on the same API shares that process. Do not drive an API or UI this run did not start. One UI port and one API port per run. To run two checks at once, pick two free port pairs and set `HIKE_UI_URL` and `HIKE_API_URL`.

`OPENAI_API_KEY` may be empty. The planner then prints a model-failure line and the factual brief, which still names the place, the date, the forecast, and the safety notes. That brief is a valid reply for verification. Do not invent a key. Set `WEATHER_MCP_ENABLED=false` in the gitignored `.env` for a local run so the first request does not wait on `npx`. Leave `NPS_API_KEY` empty. Parks then try the hosted NPS MCP and fall back to OpenStreetMap, labeled not verified by NPS.

This skill was proved on the local Next.js dev server and `langgraph dev`, with an empty OpenAI key and weather MCP turned off. A hosted Railway deploy, a live model rewrite, and `npx` weather MCP are not covered by that run.

## Launch

From the repo root, with `.venv` created and `ui/node_modules` installed:

```bash
test -f .env || cp .env.example .env
test -f ui/.env || cp ui/.env.example ui/.env
# Local verification only. .env is gitignored.
grep -q '^WEATHER_MCP_ENABLED=' .env || echo 'WEATHER_MCP_ENABLED=false' >> .env

mkdir -p /tmp/hike-planner-proof
: > /tmp/hike-planner-verify.pids

.venv/bin/langgraph dev --host 127.0.0.1 --port 2024 --no-browser --allow-blocking \
  > /tmp/hike-planner-api.log 2>&1 &
echo $! >> /tmp/hike-planner-verify.pids

(cd ui && pnpm dev --port 3000 --hostname 127.0.0.1) \
  > /tmp/hike-planner-ui.log 2>&1 &
echo $! >> /tmp/hike-planner-verify.pids
```

Ready means both of these, not only an open port:

- `GET http://127.0.0.1:2024/health` returns `{"status":"ok"}`.
- The UI returns HTTP 200, and a browser shows the heading **Hike planner**. The first HTML response is a client shell and does not contain that heading.

`POST http://127.0.0.1:2024/assistants/search` with `{"limit":20}` lists `"graph_id":"hike_planner"`. `GET /info` does not name the graph. Do not treat `/info` as proof of the graph id.

The UI dev command may stop once on a Next.js security-upgrade notice. Run the same `pnpm dev` command again. Do not upgrade Next as part of verification.

## Doctor

Run the read-only check before driving, and again when a click does nothing:

```bash
.cursor/skills/verify-hike-planner/doctor.sh
```

Override the ports with `HIKE_UI_URL` and `HIKE_API_URL`. Doctor checks the UI HTTP status, `/health`, and that assistant search lists `hike_planner`. It does not send a hike request.

## Drive

Use Playwright against Chrome (`channel: "chrome"`). Prefer accessible names.

- Heading: `Hike planner`
- Textbox: `Hike request` (placeholder `A city or park, and a day`)
- Submit: button `Send`
- Example requests, each a button that submits immediately: `Day hike near Boulder this Saturday`, `Hikes in Yosemite tomorrow`, `Overnight near Moab next weekend`
- GitHub link: `Hike planner on GitHub` (opens `https://github.com/bhandary/hiking_agent`)

The helper drives the Boulder Saturday example and, with `--follow-up`, a second message in that thread:

```bash
mkdir -p /tmp/hike-planner-proof
node .cursor/skills/verify-hike-planner/drive.mjs \
  --starter "Day hike near Boulder this Saturday" \
  --follow-up "what about tomorrow?"
```

A template reply contains `Hike plan for` and `When:`. The starter reply must mention Boulder and must not say `Tell me a city or park name.` The follow-up reply must still mention Boulder, must contain `When: tomorrow`, and must not ask for a city.

The CLI, from the repo root, with the same `.env`:

```bash
.venv/bin/python -m hike_agent "day hike near Boulder, CO this Saturday"
```

Exit code 0. Stdout contains the recommendation and a `Sources:` line. Stderr contains the trace.

Read `features/README.md` and the feature file before choosing a path. A proof that only clicks one example does not cover the other entry points in the map.

## Evidence

Write proof to `HIKE_PROOF_DIR` (default `/tmp/hike-planner-proof`). Capture the action and the resulting reply, not only the final screen.

- `01-landing.png` shows the heading, the three example buttons, and the hike request box before a request.
- `02-starter-reply.png` and `starter.txt` show the example click and the reply that names Boulder.
- `03-follow-up-reply.png` and `follow-up.txt` show the follow-up text and a reply that still names Boulder and says `When: tomorrow`.

Assert the visible reply. Do not call graph nodes or test-only endpoints. An empty OpenAI key is the existing planner fallback, not a fake UI. Confirm the reply by reading it. A screenshot of the loading spinner is not proof.

Side effects to check: the thread shows both the human request and the assistant reply. The CLI writes nothing to disk. Do not require a row in a database. Threads are in memory.

## Cleanup

```bash
.cursor/skills/verify-hike-planner/cleanup.sh
```

The script kills only the pids in `HIKE_VERIFY_PIDS` (default `/tmp/hike-planner-verify.pids`). It does not delete `HIKE_PROOF_DIR`. After cleanup, `01-landing.png` must still be in that directory.

Do not kill by process name. A `pnpm dev` parent may leave a child on port 3000. If doctor still sees the UI after cleanup, read `/tmp/hike-planner-ui.log`, stop the recorded child pid, and do not use `pkill`.

## Helpers

- `.cursor/skills/verify-hike-planner/doctor.sh` prints `doctor: ok` or exits non-zero.
- `.cursor/skills/verify-hike-planner/drive.mjs` takes `--starter` and optional `--follow-up`. Timeout is `--timeout-ms` (default 120000). It loads `playwright` from the real path of `ui/node_modules/@playwright/test` (pnpm does not hoist it) and launches Google Chrome (`channel: "chrome"`).
- `.cursor/skills/verify-hike-planner/cleanup.sh` stops recorded pids and leaves the proof directory.

Keep the map current with `/maintain-verification-skill` when routes, labels, or the reply text change.
