export const DEFAULT_API_URL = "/api";

function absolutizeApiUrl(apiUrl: string): string {
  if (/^https?:\/\//i.test(apiUrl)) return apiUrl;
  const path = apiUrl.startsWith("/") ? apiUrl : `/${apiUrl}`;
  if (typeof window !== "undefined" && window.location?.origin) {
    return `${window.location.origin}${path}`;
  }
  // LangGraph Client requires an absolute URL (`new URL(...)`).
  return `http://localhost:3000${path}`;
}

export function resolveApiUrl(queryApiUrl: string, envApiUrl?: string): string {
  return absolutizeApiUrl(envApiUrl || queryApiUrl || DEFAULT_API_URL);
}
