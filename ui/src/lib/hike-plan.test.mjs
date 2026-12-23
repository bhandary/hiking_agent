import assert from "node:assert/strict";
import test from "node:test";

import { isIncompleteHikePlanJson, parseHikePlanBlock, toSafeHttpUrl } from "./hike-plan.ts";

test("toSafeHttpUrl keeps https URLs and drops everything else", () => {
  assert.equal(toSafeHttpUrl("https://www.nps.gov/romo/photo.jpg"), "https://www.nps.gov/romo/photo.jpg");
  assert.equal(toSafeHttpUrl("http://www.nps.gov/romo/photo.jpg"), null);
  assert.equal(toSafeHttpUrl("javascript:alert(1)"), null);
  assert.equal(toSafeHttpUrl("/relative.jpg"), null);
  assert.equal(toSafeHttpUrl(""), null);
});

test("parseHikePlanBlock returns a payload for complete hike-plan JSON", () => {
  const payload = parseHikePlanBlock(
    JSON.stringify({
      location: { label: "Boulder, Colorado", name: "Boulder" },
      weather: {
        summary: "Partly cloudy",
        risk: "low",
        temperatureC: 12,
        precipitationProbability: 10,
        description: "Partly cloudy",
        alerts: [],
        safetyNotes: ["Check locally."],
      },
      parks: [
        {
          name: "Rocky Mountain National Park",
          description: "Alpine lakes.",
          designation: "National Park",
          url: "https://www.nps.gov/romo/",
          imageUrl: "https://www.nps.gov/romo/photo.jpg",
          imageAlt: "Bear Lake",
          npsVerified: true,
          trails: [
            {
              name: "Bear Lake Trail",
              difficulty: null,
              distance: null,
              elevationGain: null,
              duration: "1 hour",
            },
          ],
        },
      ],
    }),
  );
  assert.ok(payload);
  assert.equal(payload.location.name, "Boulder");
  assert.equal(payload.weather?.risk, "low");
  assert.equal(payload.parks[0]?.imageUrl, "https://www.nps.gov/romo/photo.jpg");
  assert.equal(payload.parks[0]?.trails[0]?.duration, "1 hour");
  assert.equal(payload.parks[0]?.trails[0]?.difficulty, null);
});

test("parseHikePlanBlock drops non-https image and park URLs", () => {
  const payload = parseHikePlanBlock(
    JSON.stringify({
      location: { label: "Boulder", name: "Boulder" },
      weather: null,
      parks: [
        {
          name: "Rocky Mountain National Park",
          url: "http://www.nps.gov/romo/",
          imageUrl: "http://www.nps.gov/photo.jpg",
          trails: [],
        },
      ],
    }),
  );
  assert.ok(payload);
  assert.equal(payload.parks[0]?.url, "");
  assert.equal(payload.parks[0]?.imageUrl, "");
});

test("parseHikePlanBlock returns null for invalid JSON or empty plans", () => {
  assert.equal(parseHikePlanBlock("{"), null);
  assert.equal(parseHikePlanBlock("not json"), null);
  assert.equal(parseHikePlanBlock(JSON.stringify({ location: {}, weather: null, parks: [] })), null);
});

test("isIncompleteHikePlanJson detects truncated streaming JSON", () => {
  assert.equal(isIncompleteHikePlanJson('{"parks":['), true);
  assert.equal(isIncompleteHikePlanJson('{"parks":[]}'), false);
});
