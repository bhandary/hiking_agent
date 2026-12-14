# Hike planner verification map

This directory is the maintained source for verifying the hike planner. Read this index, then use the matching feature file.

## Baseline preconditions

- Start the UI and the LangGraph server with the Launch steps in `../SKILL.md`.
- Record their pids in `/tmp/hike-planner-verify.pids`.
- Run `.cursor/skills/verify-hike-planner/doctor.sh` and require `doctor: ok`.
- Leave `OPENAI_API_KEY` empty unless the run under test has its own key. An empty key still returns the factual brief.
- Set `WEATHER_MCP_ENABLED=false` in the gitignored `.env` for a local run.
- Do not drive a server this run did not start.

## Driving conventions

- Start each recipe from a new browser page with no `threadId` query parameter, unless the recipe says to stay in the thread.
- Prefer the accessible names in each feature file.
- The chat page is client-rendered. A curl of `/` returning 200 is not proof that the heading is visible.
- Example buttons submit immediately. They do not fill the textbox first.
- Keep proof files in `/tmp/hike-planner-proof`. Cleanup must not delete them.

## Proof and skip reporting

- Capture the request and the reply text, not only the last screenshot.
- A reply that asks for a city is a failure when the recipe named a place.
- Report an entry point you did not drive. Do not mark it verified because another entry point passed.

## Features

- [Plan a hike](./plan-a-hike.md) covers the textbox, Send, and the CLI.
- [Example requests](./starter-prompts.md) covers the three buttons on an empty chat.
- [Follow-up](./follow-up.md) covers a later message that does not name a place.
- [Missing place](./missing-place.md) covers a request that names no place.
- [CLI](./cli.md) covers one terminal plan.
