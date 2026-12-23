"use client";

import { LogOut } from "lucide-react";

import { signOutToLogin } from "@/app/actions/auth";

export type SignedInUser = {
  name?: string | null;
  email?: string | null;
  image?: string | null;
};

export function SignOutButton({ user }: { user: SignedInUser }) {
  const email = user.email?.trim() || user.name?.trim() || "Signed in";

  return (
    <form
      action={signOutToLogin}
      className="min-w-0"
    >
      <button
        type="submit"
        className="inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-full border border-[#D5E0DA] bg-white px-3 text-sm font-medium text-[#0F2922] shadow-sm sm:px-4"
      >
        <span className="hidden max-w-[10rem] truncate sm:inline">{email}</span>
        <LogOut className="size-4 shrink-0" />
        <span className="whitespace-nowrap">Sign out</span>
      </button>
    </form>
  );
}
