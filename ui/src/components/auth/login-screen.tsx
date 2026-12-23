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
      return "This Google account cannot sign in. Use a verified Gmail account that is allowed for Hiking Agent.";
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
    <main className="flex min-h-screen w-full items-center justify-center overflow-x-hidden bg-[#F4F7F5] px-4 py-8">
      <div className="flex w-full max-w-[430px] flex-col items-center text-center">
        <img
          src="/icons/icon.svg"
          alt=""
          width={56}
          height={56}
          className="h-14 w-14 rounded-2xl"
        />
        <p className="mt-5 text-sm font-medium tracking-wide text-[#2D6A4F]">
          Trail and weather planner
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#0F2922]">
          Hiking Agent
        </h1>
        <p className="mt-3 max-w-[22rem] text-sm leading-6 text-[#3D5A50]">
          Sign in with Google to plan nearby hikes with park, trail, and weather
          guidance.
        </p>

        {errorMessage ? (
          <div
            role="alert"
            className="mt-6 w-full rounded-2xl border border-[#E7C8C4] bg-[#FDF6F5] px-4 py-3 text-left text-sm text-[#7A2E2A]"
          >
            {errorMessage}
          </div>
        ) : null}

        {configured ? (
          <button
            type="button"
            disabled={pending !== null}
            aria-busy={pending === "google"}
            className="mt-8 inline-flex min-h-[44px] w-full items-center justify-center gap-3 rounded-full border border-[#D5E0DA] bg-white px-5 text-sm font-medium text-[#0F2922] shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
            onClick={() => {
              setPending("google");
              void signIn("google", { redirectTo: "/" });
            }}
          >
            <GoogleMark />
            {pending === "google" ? "Continuing with Google…" : "Continue with Google"}
          </button>
        ) : (
          <div className="mt-8 w-full rounded-2xl border border-[#D5E0DA] bg-white px-4 py-4 text-left text-sm text-[#0F2922]">
            <p className="font-medium">Google sign-in is not configured.</p>
            <p className="mt-2 text-[#3D5A50]">
              Missing environment {missingEnv.length === 1 ? "variable" : "variables"}:
            </p>
            <ul className="mt-2 list-disc pl-5 font-mono text-xs text-[#0F2922]">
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
            className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center rounded-full border border-[#2D6A4F] bg-[#2D6A4F] px-5 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
            onClick={() => {
              setPending("e2e");
              void signIn("e2e", { email: "e2e@example.com", redirectTo: "/" });
            }}
          >
            {pending === "e2e" ? "Continuing…" : "Continue as test user"}
          </button>
        ) : null}

        <p className="mt-8 text-xs leading-5 text-[#5B746A]">
          Uses Google OpenID, name, and email only. Never accesses Gmail.
        </p>
      </div>
    </main>
  );
}
