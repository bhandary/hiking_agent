import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { ChatApp } from "./chat-app";

export default async function DemoPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <ChatApp
      user={{
        name: session.user.name,
        email: session.user.email,
        image: session.user.image,
      }}
    />
  );
}
