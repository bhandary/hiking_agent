export const AUTH_REQUIRED_ENV = [
  "AUTH_SECRET",
  "AUTH_GOOGLE_ID",
  "AUTH_GOOGLE_SECRET",
] as const;

export type GoogleSignInProfile = {
  email?: string | null;
  email_verified?: boolean | null;
};

export function parseAllowedEmails(raw?: string | null): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
}

export function isGoogleSignInAllowed(
  profile: GoogleSignInProfile | null | undefined,
  allowedEmailsRaw?: string | null,
): boolean {
  if (profile?.email_verified !== true) return false;
  const email = profile.email?.trim();
  if (!email) return false;

  if (allowedEmailsRaw?.trim()) {
    const allowed = parseAllowedEmails(allowedEmailsRaw);
    if (allowed.length === 0) return false;
    return allowed.includes(email.toLowerCase());
  }
  return true;
}

export function missingAuthEnv(
  env: Record<string, string | undefined> = process.env,
): string[] {
  return AUTH_REQUIRED_ENV.filter((name) => !env[name]?.trim());
}

export function isE2ETestAuthEnabled(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return env.NODE_ENV !== "production" && env.E2E_TEST_AUTH === "1";
}
