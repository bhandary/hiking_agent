# CLI

The CLI plans one hike from a terminal and can print the graph state as JSON.

## Sub-features

- `cli-plan` prints a recommendation for a place.
- `cli-missing` asks for a place when the argument names none.
- `cli-sources` prints which tools answered.

## How to get to it (user POV)

- From the repo root, run `python -m hike_agent` with the request as the argument.
- Add `--json` to print the graph state.
- Add `--tz America/Denver` when the date must follow that timezone.

## Driving it with the CLI

Preconditions:

- `.venv` exists and `pip install -r requirements-dev.txt` has been run.
- `.env` exists. `OPENAI_API_KEY` may be empty.
- The CLI does not need the chat UI or `langgraph dev`.

- **Plan.** Run `.venv/bin/python -m hike_agent "Boulder, Colorado"`. Exit code is 0. Stdout contains `Boulder` and a `Sources:` line. The location source in that line is not `none`.
- **Missing place.** Run `.venv/bin/python -m hike_agent "hike tomorrow"`. Exit code is 0. Stdout contains `Tell me a city or park name.`
- **JSON.** Run `.venv/bin/python -m hike_agent "Boulder, Colorado" --json`. Stdout is JSON and `place.label` contains `Boulder`.

## Gotchas

- The harness name in this heading is the chat harness. This feature is terminal only. Do not open the browser for it.
- `--lat` without `--lon` exits 2 and prints `Provide both --lat and --lon.`
- Network access is required for a real geocode. A failure that prints `Geocoding failed` means the lookup did not run, not that the place is unknown.
