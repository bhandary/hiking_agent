# Follow-up

A later message in the same thread keeps the earlier place when it names none. A new date on that message replaces the old date.

## Sub-features

- `follow-date` replaces the day and keeps the place.
- `follow-question` keeps the place and the day when the message has no date.
- `follow-new-place` uses the new place and drops the old date.

## How to get to it (user POV)

- Send a request that names a place.
- In that same thread, type a follow-up in **Hike request** and choose **Send**.
- Do not reload and do not clear `threadId`.

## Driving it with Playwright

Preconditions:

- Doctor prints `doctor: ok`.
- The thread already shows a Boulder plan from **Day hike near Boulder this Saturday**.

- **Change the day.** Fill **Hike request** with `what about tomorrow?` and choose **Send**. The new reply contains `Boulder` and `When: tomorrow`. It does not contain `Tell me a city or park name.`
- **Ask without a date.** In a thread whose plan is a Boulder Saturday day hike, send `is the trail icy?`. The new reply still contains `Boulder` and `Saturday`, and `Trip length: day hike` when the OpenAI key is empty.
- **Name a new place.** After a Boulder plan, send `Yosemite Valley`. The new reply contains `Yosemite` and does not keep Saturday as the requested day.
- **Proof.** The helper drives the tomorrow follow-up after the Boulder example:

```bash
node .cursor/skills/verify-hike-planner/drive.mjs \
  --starter "Day hike near Boulder this Saturday" \
  --follow-up "what about tomorrow?"
```

## Gotchas

- `what about tomorrow?` used to be geocoded as a place. A reply that asks for a city, or that does not mention Boulder, means the follow-up lost the place.
- The first reply stays on screen. Wait for a new `When: tomorrow` line. Do not treat the Saturday plan as the follow-up result.
- A new browser page starts a new thread and has no place to keep.
