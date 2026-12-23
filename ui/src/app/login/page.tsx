import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { LoginScreen } from "@/components/auth/login-screen";
import { isE2ETestAuthEnabled, missingAuthEnv } from "@/lib/auth-config";

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) redirect("/");

  return (
    <LoginScreen
      missingEnv={missingAuthEnv()}
      e2eEnabled={isE2ETestAuthEnabled()}
    />
  );
}
