# Plan a hike

Plan a hike lets a person name a place and a day in the chat box, or pass that request to the CLI, and read a recommendation that includes the place.

## Sub-features

- `plan-send` submits the textbox with Send.
- `plan-reply` shows a recommendation that names the place.
- `plan-cli` prints the same kind of recommendation from the terminal.

## How to get to it (user POV)

- Open the chat UI. The heading is **Hike planner**.
- Type in the box labeled **Hike request** and choose **Send**.
- From a terminal, run `python -m hike_agent` with the request as the argument.

## Driving it with Playwright

Preconditions:

- Doctor prints `doctor: ok`.
- The page has no `threadId` query parameter.

- **Open the chat.** Go to `http://127.0.0.1:3000/`. The heading **Hike planner** is visible, and the textbox **Hike request** is empty.
- **Enter a request.** Fill **Hike request** with `day hike near Boulder, CO this Saturday`. The **Send** button is enabled.
- **Send.** Choose **Send**. A reply appears that contains `Boulder` and does not contain `Tell me a city or park name.` With an empty `OPENAI_API_KEY`, the reply also contains `Hike plan for` and `When:`.
- **CLI entry.** Run `.venv/bin/python -m hike_agent "day hike near Boulder, CO this Saturday"`. Exit code is 0. Stdout contains `Boulder` and a line starting with `Sources:`.

## Gotchas

- The placeholder is not the accessible name. The name is **Hike request**.
- The first HTML payload does not include the heading. Wait for the heading in the browser.
- An empty OpenAI key adds a model-failure sentence before the brief. The brief is still the recommendation.
- `this Saturday` depends on the browser timezone. Assert the place and the word Saturday, not a fixed calendar date, unless the test injects today.
