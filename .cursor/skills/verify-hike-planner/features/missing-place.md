# Missing place

A request that names no place asks for a city or a park. It does not geocode leftover words such as "hike" or "tomorrow".

## Sub-features

- `missing-relative` asks for a place when the message is only a day.
- `missing-invalid` stops on a date that is not a real day.

## How to get to it (user POV)

- Open a new chat with no `threadId`.
- Type in **Hike request** and choose **Send**.

## Driving it with Playwright

Preconditions:

- Doctor prints `doctor: ok`.
- The page has no `threadId`.

- **Day only.** Fill **Hike request** with `hike tomorrow` and choose **Send**. The reply is `Tell me a city or park name. I don't use this server's location.`
- **Impossible date.** Reload without `threadId`. Send `hike on February 30`. The reply contains `That date isn't a real day.`

## Gotchas

- This is the expected reply, not a failed lookup. Do not weaken it into a plan for a random town.
- In a thread that already has a place, `hike tomorrow` keeps that place. Use a new page for this recipe.
- `near me` without coordinates uses this same ask. The chat has no control that shares the browser location.
