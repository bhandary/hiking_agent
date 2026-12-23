import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { LoginScreen } from "@/components/auth/login-screen";
import { isE2ETestAuthEnabled, missingAuthEnv } from "@/lib/auth-config";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const session = await auth();
  if (session?.user) redirect("/");

  const params = await searchParams;
  const error = Array.isArray(params.error) ? params.error[0] : params.error;

  return (
    <LoginScreen
      missingEnv={missingAuthEnv()}
      e2eEnabled={isE2ETestAuthEnabled()}
      error={error}
    />
  );
}
