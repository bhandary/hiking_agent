# Example requests

An empty chat offers three requests. Choosing one sends it as the first message.

## Sub-features

- `starter-boulder` sends a Boulder Saturday day hike.
- `starter-yosemite` sends a Yosemite request for tomorrow.
- `starter-moab` sends an overnight request near Moab for next weekend.

## How to get to it (user POV)

- Open the chat UI with no `threadId`.
- Choose one of **Day hike near Boulder this Saturday**, **Hikes in Yosemite tomorrow**, or **Overnight near Moab next weekend**.

## Driving it with Playwright

Preconditions:

- Doctor prints `doctor: ok`.
- The page has no `threadId`, so the three buttons are visible.

- **Boulder example.** Choose **Day hike near Boulder this Saturday**. The button is `role=button` with that name. The reply contains `Boulder` and `Saturday`, and does not contain `Tell me a city or park name.`
- **Yosemite example.** Reload without `threadId`. Choose **Hikes in Yosemite tomorrow**. The reply contains `Yosemite` and `tomorrow`.
- **Moab example.** Reload without `threadId`. Choose **Overnight near Moab next weekend**. The reply contains `Moab` and `weekend`.
- **Proof.** Save a screenshot of the empty chat and of the Boulder reply under `/tmp/hike-planner-proof`. The helper does the Boulder path:

```bash
node .cursor/skills/verify-hike-planner/drive.mjs \
  --starter "Day hike near Boulder this Saturday"
```

## Gotchas

- The buttons submit immediately. Do not also press Send for the same request, or the thread gains a second copy.
- After the first reply, the example buttons are gone. Reload without `threadId` to reach them again.
- A reply that only repeats the button label is the human message. Wait until the reply contains `Hike plan for` when the OpenAI key is empty.
