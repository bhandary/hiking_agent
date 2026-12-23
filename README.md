# Hike agent

Multi-agent hike planner. You give it a place. A LangGraph runs a location agent, then a parks agent and a weather agent together, then a planner that writes a short recommendation and keeps the safety notes.

The planner calls the OpenAI API. `OPENAI_API_KEY` is required. The model defaults to `gpt-4.1-mini` (`MODEL_NAME`). Set `OPENAI_BASE_URL` only for another OpenAI-compatible host. If that call fails, the process logs a warning and the factual brief is the recommendation.

## Why a graph, not a routing model

The hike workflow does not need a model to decide what to do next. Coordinates have to exist before parks or weather can be looked up. Parks and weather do not depend on each other. The recommendation has to see both, including alerts.

A supervisor model that picks the next agent can skip the weather call or name a park that was never returned. This graph is the supervisor, and that choice is settled: location, then parks and weather together, then the planner. A language model does not choose which agent runs. The planner is the only model call, and it is told to use the reports it was given. If that model is down, the factual brief is printed anyway, so the safety notes are not lost.

```mermaid
flowchart TD
  user["CLI query or chat message"] --> extract["Place and date"]
  extract --> location["Location agent"]
  location --> parks["Parks and trails agent"]
  location --> weather["Weather agent"]
  parks --> planner["Planner agent"]
  weather --> planner
  planner --> answer["Recommendation and safety notes"]
```

Each specialist tries an MCP server first and falls back to a direct API if that server is missing, slow, or returns an error.

## Data sources

Parks, in order:

1. **Local National Park Service MCP**, when `NPS_API_KEY` is set. The same [cyanheads/national-parks-mcp-server](https://github.com/cyanheads/national-parks-mcp-server) package, started with `npx` on this machine so the request uses our network and our key. Tools: `nps_find_parks`, `nps_get_activities`, `nps_get_alerts`.
2. **Hosted NPS MCP** at `https://national-parks.caseyjhand.com/mcp`. No client key. Used when the local server is unavailable, and also when no key is set.
3. **NPS REST API**, the same `/parks` and `/thingstodo` calls the original script made, plus `/alerts`. Requires `NPS_API_KEY` (free from the [NPS developer portal](https://www.nps.gov/subjects/developer/get-started.htm)).
4. **OpenStreetMap** (Nominatim, then Overpass) when every NPS path fails. Each of those places has `source: openstreetmap` and `nps_verified: false`. The plan prints `not verified by NPS` on the option and again in the notes.

Weather, in order:

1. **[@dangahagan/weather-mcp](https://github.com/weather-mcp/weather-mcp)** via `npx`. Keyless. NOAA for US points, Open-Meteo elsewhere, plus alerts (`get_forecast`, `get_alerts`).
2. **Open-Meteo hourly forecast** and **api.weather.gov alerts**. The daylight summary (08:00–17:00, average temperature, common conditions, highest precipitation chance) matches the original script. NWS alerts can mark the day unsafe even when the sky looks clear.

Location uses the Open-Meteo geocoding API. It is keyless and does not start a subprocess. `me` and `near me` do not use this server's IP address. Say a city or park name, or pass coordinates (`--lat` and `--lon` on the CLI, or `coordinates` on the graph input). An unknown place stops with a short message instead of a hike plan.

Other MCP servers that were considered, and why they are not the default:

| Source | Decision |
| --- | --- |
| Pipeworx NPS gateway (`gateway.pipeworx.io/nps/mcp`) | Same NPS data, a small free tier, and a large unrelated tool list on the same connection. |
| StackOne NPS connector | Needs an account token. |
| `AniruddhaShukla/nps-mcp` | Local server that still needs an NPS key, with less trip-planning structure. |
| Unscoped npm package `weather-mcp` | A different project from the maintained weather server. |
| NWS-only MCP servers | Covered by `@dangahagan/weather-mcp`, which also works outside the US. |

`langchain-mcp-adapters` is not installed. From LangChain 1.4, that package is unmaintained and its client moved to `langchain.mcp.MCPAdapter`. This app uses that adapter (`langchain[mcp]`).

## Setup

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Put an OpenAI key in `.env` as `OPENAI_API_KEY`. The planner does not run a local model.

Weather MCP needs Node.js on `PATH` when `WEATHER_MCP_ENABLED` is true. The parks MCP URL is hosted HTTP and does not need Node. The first `npx` launch downloads the weather server; if that exceeds `WEATHER_MCP_TIMEOUT_SECONDS`, the Open-Meteo fallback runs.

```bash
python -m hike_agent "Boulder, Colorado"
python main.py "Yosemite Valley"
python -m hike_agent me --lat 40.015 --lon -105.271
```

`--chat` asks follow-up questions after the recommendation. That loop needs a reachable model. `--json` prints the graph state.

A sentence is accepted as well as a bare place. `hikes near Boulder this weekend` is read as Boulder plus the coming Saturday and Sunday. `day hike near Boulder, CO this Saturday` is Boulder, CO, that Saturday, and a day hike. `Boulder, Colorado` is still just a place.

## Chat UI

The `ui/` directory is a vendored copy of [agent-chat-ui](https://github.com/langchain-ai/agent-chat-ui) (MIT, Copyright (c) 2025 Brace Sproul). It is a directory, not a submodule, so the Docker build does not clone a second repository. `ui/VENDORED.md` records the upstream commit.

The UI talks to a LangGraph server. `langgraph.json` exposes the graph id `hike_planner`. That graph reads the thread, extracts the place and date, and runs the same fixed flow as the CLI. A follow-up that does not name a place keeps the place from the earlier message, and a new date on that follow-up replaces the old one. The UI sends the browser's IANA timezone with each message, so "today" and "tomorrow" use the hiker's calendar. The empty chat offers three example requests, and each one submits immediately. The planner text comes back as one assistant message on the `messages` channel.

`langgraph dev` is the server. It is the in-memory Agent Server from `langgraph-cli[inmem]`. It implements the threads and runs API the UI uses, and it does not need a LangSmith key. `langgraph up` is the licensed production server, so this project does not use it.

```bash
pip install -r requirements.txt
cd ui && pnpm install && cd ..
cp .env.example .env
cp ui/.env.example ui/.env
make dev
```

`make dev` starts the API at `http://127.0.0.1:2024` and the UI at `http://127.0.0.1:3000`. The UI defaults are `NEXT_PUBLIC_API_URL=/api` and `NEXT_PUBLIC_ASSISTANT_ID=hike_planner`. The browser talks to the same-origin `/api` proxy, which forwards to `LANGGRAPH_API_URL` (local default `http://localhost:2024`). `make server` and `make ui` start them separately. Local Google sign-in needs `AUTH_SECRET`, `AUTH_GOOGLE_ID`, and `AUTH_GOOGLE_SECRET` in `ui/.env`.

## Tests

```bash
pip install -r requirements-dev.txt
pytest
```

Each agent's tools are tested with fake HTTP and MCP responses. One test compiles the LangGraph and checks that a place flows through parks and weather into the planner.

## Environment

Copy `.env.example`. Do not commit a filled-in `.env`.

| Variable | Purpose |
| --- | --- |
| `OPENAI_API_KEY` | Required. The planner calls the OpenAI API |
| `MODEL_NAME` | Default `gpt-4.1-mini` |
| `OPENAI_BASE_URL` | Optional base URL for an OpenAI-compatible server |
| `OPENAI_TIMEOUT_SECONDS` | Timeout for each OpenAI request. Default 30 |
| `OPENAI_MAX_RETRIES` | Extra attempts after the first OpenAI request. Default 2 |
| `NPS_API_KEY` | Starts the local NPS MCP server and, if that fails, calls the NPS REST API |
| `NPS_MCP_COMMAND`, `NPS_MCP_ARGS` | How the local NPS MCP process is started. Ignored when `NPS_API_KEY` is empty |
| `NPS_MCP_URL` | Hosted parks MCP server, used after the local server |
| `NPS_MCP_ENABLED` | `false` skips both NPS MCP servers |
| `NPS_MCP_TIMEOUT_SECONDS` | How long to wait on each NPS MCP server before the next source |
| `WEATHER_MCP_ENABLED` | `false` uses Open-Meteo and NWS only |
| `WEATHER_MCP_COMMAND`, `WEATHER_MCP_ARGS` | How the weather MCP process is started |
| `WEATHER_MCP_TIMEOUT_SECONDS` | How long to wait before the weather fallback |
| `HTTP_TIMEOUT_SECONDS` | Timeout for direct API calls |
| `HIKE_USER_AGENT` | Sent to NWS, Nominatim, and Overpass |
| `PORT` | Port for `langgraph dev`. Railway sets this. Local default is 2024 |
| `CORS_ALLOW_ORIGINS` | Browser origins allowed to call the API. Default `*` |
| `NEXT_PUBLIC_API_URL` | UI build-time browser API URL. Default `/api` so requests stay on the Next.js origin and pass the session gate |
| `NEXT_PUBLIC_ASSISTANT_ID` | Graph id. This repo uses `hike_planner` |
| `NEXT_PUBLIC_AUTH_SCHEME` | Leave empty. Not used for the in-memory server |
| `LANGGRAPH_API_URL` | Server-only LangGraph proxy target. Local default `http://localhost:2024`. Required on the UI service in production |
| `LANGSMITH_API_KEY` | Not required. Leave empty |
| `AUTH_SECRET` | Auth.js secret used to encrypt the session cookie |
| `AUTH_GOOGLE_ID` | Google OAuth client ID |
| `AUTH_GOOGLE_SECRET` | Google OAuth client secret |
| `AUTH_ALLOWED_EMAILS` | Optional comma-separated allowlist. Empty allows any verified Google account. A non-empty value that parses to no emails denies everyone |
| `AUTH_TRUST_HOST` | Set `true` behind a reverse proxy such as Railway |

## Layout

```
hike_agent/
  cli.py            command line
  graph.py          LangGraph supervisor
  chat_graph.py     messages graph for the chat UI
  http_app.py       GET /health for the LangGraph server
  extract.py        place and date from a chat message
  model.py          OpenAI chat model
  mcp_bridge.py     MCPAdapter tool calls
  agents/           location, parks, weather, planner
  services/         direct HTTP clients
langgraph.json      graph id hike_planner and the health app
ui/                 vendored agent-chat-ui
Dockerfile          backend image (Python, Node, langgraph dev)
railway.toml        backend Railway service
tests/              tool tests and graph tests
main.py             same entrypoint as python -m hike_agent
```

## Deploy to Railway

Two services from this repo. Do not use `langgraph up`. That command builds the licensed Agent Server and, in production, requires `LANGGRAPH_CLOUD_LICENSE_KEY`. The image here runs `langgraph dev` from `langgraph-cli[inmem]` instead:

- It serves the same HTTP API the chat UI calls (`/info`, threads, streamed runs).
- Threads live in memory. A restart clears them. That is enough for this planner.
- `GET /health` comes from `hike_agent/http_app.py`, mounted in `langgraph.json`, so Railway can healthcheck the process.
- The process binds `0.0.0.0` and `$PORT`.

The backend image also installs Node 22. The weather MCP server, and the local NPS MCP server when `NPS_API_KEY` is set, start with `npx`. If that process fails, the agents fall back to Open-Meteo, `api.weather.gov`, the NPS REST API, and OpenStreetMap.

The planner uses OpenAI. `MODEL_NAME` defaults to `gpt-4.1-mini` in code and in the backend image. `OPENAI_API_KEY` is required on the Railway backend service and is not baked into the image. Each request times out after `OPENAI_TIMEOUT_SECONDS` (default 30) and is retried `OPENAI_MAX_RETRIES` times (default 2). If it still fails, the user sees that error and the factual brief. A model draft that drops the forecast or names a park the tools did not return is corrected from the tool results.

**Backend service**

- Name it `hike-api`. The frontend reference below uses that name.
- Root directory: repository root.
- Builder: Dockerfile (`railway.toml` sets the healthcheck to `/health`).
- Variables: `OPENAI_API_KEY` (required), and `NPS_API_KEY` if you want National Park Service data. `MODEL_NAME=gpt-4.1-mini` is already in the image.

**Frontend service**

- Root directory: `ui`.
- Builder: Dockerfile (`ui/railway.toml` healthchecks `/health`).
- `NEXT_PUBLIC_*` is inlined when Next.js builds. Set these before the build:

```
NEXT_PUBLIC_API_URL=/api
NEXT_PUBLIC_ASSISTANT_ID=hike_planner
```

- Runtime variables on the UI service:

```
LANGGRAPH_API_URL=https://${{hike-api.RAILWAY_PUBLIC_DOMAIN}}
AUTH_SECRET=<long random string>
AUTH_GOOGLE_ID=<google oauth client id>
AUTH_GOOGLE_SECRET=<google oauth client secret>
AUTH_TRUST_HOST=true
```

Optional: `AUTH_ALLOWED_EMAILS` as a comma-separated allowlist. Leave it unset to allow any verified Google account.

In the Google Cloud OAuth client, add this authorized redirect URI:

```
https://<ui-host>/api/auth/callback/google
```

Changing `NEXT_PUBLIC_API_URL` requires a new frontend build. The UI container listens on `0.0.0.0` and `$PORT`.

The browser calls same-origin `/api`. The Next.js server checks the Auth.js session, then proxies to `LANGGRAPH_API_URL`. No LangSmith key is required on either service.

## Safety

The recommendation is not a permit and not a forecast office. An empty alert list is not an all-clear. Thunderstorms, heavy precipitation, extreme or severe NWS alerts, and dangerous temperatures are marked unsafe, and the planner is told not to send you out that day. Check the park's own alerts before you leave the trailhead.
