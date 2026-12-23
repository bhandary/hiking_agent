export type HikePlanRisk = "low" | "moderate" | "high" | "unknown";

export type HikePlanTrail = {
  name: string;
  difficulty: string | null;
  distance: string | null;
  elevationGain: string | null;
  duration: string | null;
};

export type HikePlanPark = {
  name: string;
  description: string;
  designation: string;
  url: string;
  imageUrl: string;
  imageAlt: string;
  npsVerified: boolean;
  trails: HikePlanTrail[];
};

export type HikePlanAlert = {
  event: string;
  severity: string;
  headline: string;
};

export type HikePlanWeather = {
  summary: string;
  risk: HikePlanRisk;
  temperatureC: number | null;
  precipitationProbability: number | null;
  description: string | null;
  alerts: HikePlanAlert[];
  safetyNotes: string[];
};

export type HikePlanPayload = {
  location: {
    label: string;
    name: string;
  };
  weather: HikePlanWeather | null;
  parks: HikePlanPark[];
};

export function toSafeHttpUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed.startsWith("https://")) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asNullableString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function asNullableNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function asRisk(value: unknown): HikePlanRisk {
  if (value === "low" || value === "moderate" || value === "high" || value === "unknown") {
    return value;
  }
  return "unknown";
}

function parseTrail(value: unknown): HikePlanTrail | null {
  if (!value || typeof value !== "object") return null;
  const trail = value as Record<string, unknown>;
  const name = asString(trail.name).trim();
  if (!name) return null;
  return {
    name,
    difficulty: asNullableString(trail.difficulty),
    distance: asNullableString(trail.distance),
    elevationGain: asNullableString(trail.elevationGain),
    duration: asNullableString(trail.duration),
  };
}

function parsePark(value: unknown): HikePlanPark | null {
  if (!value || typeof value !== "object") return null;
  const park = value as Record<string, unknown>;
  const name = asString(park.name).trim();
  if (!name) return null;
  const trails = Array.isArray(park.trails)
    ? park.trails.map(parseTrail).filter((trail): trail is HikePlanTrail => trail !== null)
    : [];
  return {
    name,
    description: asString(park.description),
    designation: asString(park.designation),
    url: toSafeHttpUrl(park.url) ?? "",
    imageUrl: toSafeHttpUrl(park.imageUrl) ?? "",
    imageAlt: asString(park.imageAlt) || name,
    npsVerified: park.npsVerified === true,
    trails,
  };
}

function parseAlert(value: unknown): HikePlanAlert | null {
  if (typeof value === "string" && value.trim()) {
    return { event: "", severity: "", headline: value.trim() };
  }
  if (!value || typeof value !== "object") return null;
  const alert = value as Record<string, unknown>;
  const headline = asString(alert.headline).trim() || asString(alert.event).trim();
  if (!headline) return null;
  return {
    event: asString(alert.event),
    severity: asString(alert.severity),
    headline,
  };
}

function parseWeather(value: unknown): HikePlanWeather | null {
  if (value == null) return null;
  if (typeof value !== "object") return null;
  const weather = value as Record<string, unknown>;
  const alerts = Array.isArray(weather.alerts)
    ? weather.alerts.map(parseAlert).filter((alert): alert is HikePlanAlert => alert !== null)
    : [];
  const safetyNotes = Array.isArray(weather.safetyNotes)
    ? weather.safetyNotes.filter((note): note is string => typeof note === "string" && note.trim().length > 0)
    : [];
  return {
    summary: asString(weather.summary),
    risk: asRisk(weather.risk),
    temperatureC: asNullableNumber(weather.temperatureC),
    precipitationProbability: asNullableNumber(weather.precipitationProbability),
    description: asNullableString(weather.description),
    alerts,
    safetyNotes,
  };
}

export function parseHikePlanBlock(raw: string): HikePlanPayload | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;
  const payload = parsed as Record<string, unknown>;
  const locationValue =
    payload.location && typeof payload.location === "object"
      ? (payload.location as Record<string, unknown>)
      : {};
  const parks = Array.isArray(payload.parks)
    ? payload.parks.map(parsePark).filter((park): park is HikePlanPark => park !== null)
    : [];
  const weather = parseWeather(payload.weather);
  if (!parks.length && !weather) return null;
  return {
    location: {
      label: asString(locationValue.label),
      name: asString(locationValue.name),
    },
    weather,
    parks,
  };
}

export function isIncompleteHikePlanJson(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  try {
    JSON.parse(trimmed);
    return false;
  } catch {
    return true;
  }
}
