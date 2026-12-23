"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CloudRain,
  ShieldCheck,
  Sun,
  Wind,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  toSafeHttpUrl,
  type HikePlanPark,
  type HikePlanPayload,
  type HikePlanTrail,
  type HikePlanWeather,
} from "@/lib/hike-plan";

const RISK_STYLES: Record<HikePlanWeather["risk"], string> = {
  low: "bg-emerald-100 text-emerald-900",
  moderate: "bg-amber-100 text-amber-950",
  high: "bg-rose-100 text-rose-950",
  unknown: "bg-slate-100 text-slate-800",
};

function WeatherIcon({ weather }: { weather: HikePlanWeather }) {
  const haystack = `${weather.description ?? ""} ${weather.summary}`.toLowerCase();
  if (weather.alerts.length > 0 || weather.risk === "high") {
    return <AlertTriangle className="size-5 shrink-0" aria-hidden="true" />;
  }
  if (haystack.includes("wind")) {
    return <Wind className="size-5 shrink-0" aria-hidden="true" />;
  }
  if (
    haystack.includes("rain") ||
    haystack.includes("shower") ||
    haystack.includes("storm") ||
    haystack.includes("snow")
  ) {
    return <CloudRain className="size-5 shrink-0" aria-hidden="true" />;
  }
  if (weather.risk === "low") {
    return <ShieldCheck className="size-5 shrink-0" aria-hidden="true" />;
  }
  return <Sun className="size-5 shrink-0" aria-hidden="true" />;
}

function WeatherBanner({ weather }: { weather: HikePlanWeather }) {
  const [alertsOpen, setAlertsOpen] = useState(false);
  const hasAlerts = weather.alerts.length > 0;

  return (
    <section
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
      data-testid="hike-plan-weather"
    >
      <div className="flex flex-wrap items-center gap-2">
        <WeatherIcon weather={weather} />
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-xs font-semibold tracking-wide uppercase",
            RISK_STYLES[weather.risk],
          )}
        >
          {weather.risk} risk
        </span>
        {weather.temperatureC !== null && (
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-800">
            {Math.round(weather.temperatureC)}°C
          </span>
        )}
        {weather.precipitationProbability !== null && (
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-800">
            {Math.round(weather.precipitationProbability)}% precip
          </span>
        )}
      </div>
      {weather.summary && (
        <p className="mt-3 text-sm leading-6 text-slate-700">{weather.summary}</p>
      )}
      {hasAlerts && (
        <div className="mt-3 overflow-hidden rounded-xl border border-amber-200 bg-amber-50">
          <button
            type="button"
            className="flex min-h-[44px] w-full items-center justify-between px-3 text-left text-sm font-medium text-amber-950"
            onClick={() => setAlertsOpen((open) => !open)}
            aria-expanded={alertsOpen}
          >
            <span className="flex items-center gap-2">
              <AlertTriangle className="size-4" aria-hidden="true" />
              {weather.alerts.length} active alert{weather.alerts.length === 1 ? "" : "s"}
            </span>
            <span>{alertsOpen ? "Hide" : "Show"}</span>
          </button>
          {alertsOpen && (
            <ul className="space-y-2 border-t border-amber-200 px-3 py-3 text-sm text-amber-950">
              {weather.alerts.map((alert) => (
                <li key={`${alert.event}-${alert.headline}`}>{alert.headline}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

function MountainFallback({ title }: { title: string }) {
  return (
    <svg
      viewBox="0 0 320 200"
      role="img"
      aria-label={`${title} topographic illustration`}
      className="h-full w-full"
      data-testid="hike-plan-fallback"
    >
      <rect width="320" height="200" fill="#0F2922" />
      <circle cx="248" cy="46" r="18" fill="#F59E0B" />
      <path d="M0 150 L70 78 L118 128 L168 62 L232 132 L320 88 L320 200 L0 200 Z" fill="#2D6A4F" />
      <path d="M0 168 L86 112 L140 156 L198 98 L268 150 L320 124 L320 200 L0 200 Z" fill="#1B4332" />
      <path
        d="M36 176 C78 150, 96 188, 138 162 C176 138, 198 176, 246 148"
        fill="none"
        stroke="#F59E0B"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ParkPhoto({ park }: { park: HikePlanPark }) {
  const src = toSafeHttpUrl(park.imageUrl);
  const [failed, setFailed] = useState(!src);

  return (
    <div className="aspect-[16/10] overflow-hidden bg-slate-100">
      {src && !failed ? (
        <img
          src={src}
          alt={park.imageAlt || park.name}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <MountainFallback title={park.name} />
      )}
    </div>
  );
}

function TrailChip({ trail }: { trail: HikePlanTrail }) {
  const stats = [
    trail.difficulty,
    trail.distance,
    trail.elevationGain,
    trail.duration,
  ].filter((value): value is string => Boolean(value));

  return (
    <li className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-800">
      <span className="font-medium">{trail.name}</span>
      {stats.length > 0 && (
        <span className="text-slate-600"> · {stats.join(" · ")}</span>
      )}
    </li>
  );
}

function ParkCard({ park }: { park: HikePlanPark }) {
  const parkUrl = toSafeHttpUrl(park.url);

  return (
    <article
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
      data-testid="hike-plan-park"
    >
      <ParkPhoto park={park} />
      <div className="flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="text-base font-semibold tracking-tight text-slate-900">
            {park.name}
          </h3>
          <span
            className={cn(
              "rounded-full px-2 py-1 text-[11px] font-semibold tracking-wide uppercase",
              park.npsVerified
                ? "bg-emerald-100 text-emerald-900"
                : "bg-slate-100 text-slate-700",
            )}
          >
            {park.npsVerified ? "NPS verified" : park.designation || "Unverified"}
          </span>
        </div>
        {park.description && (
          <p className="line-clamp-3 text-sm leading-6 text-slate-700">{park.description}</p>
        )}
        {park.trails.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {park.trails.map((trail) => (
              <TrailChip key={trail.name} trail={trail} />
            ))}
          </ul>
        )}
        {parkUrl && (
          <a
            href={parkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center text-sm font-medium text-emerald-800 underline underline-offset-4"
          >
            View park
          </a>
        )}
      </div>
    </article>
  );
}

export function HikePlanSkeleton() {
  return (
    <div
      className="space-y-3 rounded-2xl border border-slate-200 p-4"
      data-testid="hike-plan-skeleton"
    >
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-24 w-full" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Skeleton className="aspect-[16/10] w-full" />
        <Skeleton className="aspect-[16/10] w-full" />
      </div>
    </div>
  );
}

export function HikePlanView({ payload }: { payload: HikePlanPayload }) {
  return (
    <div className="my-4 space-y-4" data-testid="hike-plan-view">
      {payload.location.label && (
        <p className="text-sm font-medium text-slate-600">{payload.location.label}</p>
      )}
      {payload.weather && <WeatherBanner weather={payload.weather} />}
      {payload.parks.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {payload.parks.map((park) => (
            <ParkCard key={park.name} park={park} />
          ))}
        </div>
      )}
    </div>
  );
}
