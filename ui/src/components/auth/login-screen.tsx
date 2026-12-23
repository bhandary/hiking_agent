"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";

function GoogleMark() {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 18 18"
    >
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z"
      />
      <path
        fill="#FBBC05"
        d="M3.964 10.706A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.706V4.962H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.038l3.007-2.332Z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.962L3.964 7.294C4.672 5.163 6.656 3.58 9 3.58Z"
      />
    </svg>
  );
}

function loginErrorMessage(error?: string): string | null {
  if (!error) return null;
  switch (error) {
    case "AccessDenied":
      return "This Google account cannot sign in. Use a verified Gmail account that is allowed for Hiking Trailhead.";
    case "OAuthCallbackError":
    case "OAuthSignInError":
    case "Callback":
      return "Google sign-in could not be completed. Try again.";
    case "Configuration":
      return "Sign-in is not configured correctly. Try again later.";
    case "Verification":
      return "The sign-in link is no longer valid. Start again from this page.";
    default:
      return "Sign-in failed. Try again.";
  }
}

export function LoginScreen({
  missingEnv,
  e2eEnabled,
  error,
}: {
  missingEnv: string[];
  e2eEnabled: boolean;
  error?: string;
}) {
  const configured = missingEnv.length === 0;
  const errorMessage = loginErrorMessage(error);
  const [pending, setPending] = useState<"google" | "e2e" | null>(null);

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#f3f5f2]">
      <div className="mx-auto flex min-h-screen w-full max-w-[430px] flex-col justify-center px-5 py-10">
        <p className="text-[11px] font-medium tracking-[0.16em] text-stone-400 uppercase">
          Trail planner
        </p>
        <h1 className="mt-3 font-serif text-[2.7rem] font-normal leading-none tracking-tight text-stone-900">
          Hiking Trailhead
        </h1>
        <p className="mt-4 text-sm leading-6 text-stone-600">
          Sign in with Google. Plan nearby hikes with park, trail, and weather
          guidance.
        </p>

        {errorMessage ? (
          <div
            role="alert"
            className="mt-5 rounded-xl bg-white px-3 py-3 text-sm text-stone-700 ring-1 ring-black/5"
          >
            {errorMessage}
          </div>
        ) : null}

        {configured ? (
          <button
            type="button"
            disabled={pending !== null}
            aria-busy={pending === "google"}
            className="mt-8 flex h-12 w-full items-center justify-center gap-3 rounded-full bg-white text-sm font-medium text-stone-800 shadow-sm ring-1 ring-black/10 transition-colors hover:bg-stone-50 hover:ring-black/15 focus-visible:ring-2 focus-visible:ring-stone-400 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            onClick={() => {
              setPending("google");
              void signIn("google", { redirectTo: "/" });
            }}
          >
            <GoogleMark />
            {pending === "google" ? "Continuing with Google…" : "Continue with Google"}
          </button>
        ) : (
          <div className="mt-8 rounded-2xl bg-white px-4 py-4 text-sm leading-6 text-stone-600 shadow-sm ring-1 ring-black/5">
            <p className="font-medium text-stone-800">Google sign-in is not configured.</p>
            <p className="mt-2">
              Missing environment {missingEnv.length === 1 ? "variable" : "variables"}:
            </p>
            <ul className="mt-2 list-disc pl-5 font-mono text-xs text-stone-800">
              {missingEnv.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          </div>
        )}

        {e2eEnabled ? (
          <button
            type="button"
            disabled={pending !== null}
            aria-busy={pending === "e2e"}
            className="mt-3 flex h-12 w-full items-center justify-center rounded-full bg-stone-900 text-sm font-medium text-white transition-colors hover:bg-stone-800 focus-visible:ring-2 focus-visible:ring-stone-400 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60"
            onClick={() => {
              setPending("e2e");
              void signIn("e2e", { email: "e2e@example.com", redirectTo: "/" });
            }}
          >
            {pending === "e2e" ? "Continuing…" : "Continue as test user"}
          </button>
        ) : null}

        <p className="mt-4 text-xs leading-5 text-stone-500">
          Google is asked only for OpenID, email, and profile. Hiking Trailhead does
          not read Gmail.
        </p>
      </div>
    </main>
  );
}
