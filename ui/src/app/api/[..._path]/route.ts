import { NextRequest, NextResponse } from "next/server";
import { initApiPassthrough } from "langgraph-nextjs-api-passthrough";

import { auth } from "@/auth";

// This file acts as a proxy for requests to the LangGraph server.
// LANGGRAPH_API_URL stays server-only; the browser talks to same-origin /api.

export const runtime = "nodejs";

const passthrough = initApiPassthrough({
  apiUrl: process.env.LANGGRAPH_API_URL ?? "http://localhost:2024",
  apiKey: process.env.LANGSMITH_API_KEY ?? "",
  runtime: "nodejs",
  disableWarningLog: true,
});

function unauthorized() {
  return NextResponse.json(
    { error: "Unauthorized" },
    { status: 401, headers: { "Cache-Control": "no-store" } },
  );
}

async function isAuthenticated() {
  const session = await auth();
  return Boolean(session?.user);
}

export async function GET(req: NextRequest) {
  if (!(await isAuthenticated())) return unauthorized();
  return passthrough.GET(req);
}

export async function POST(req: NextRequest) {
  if (!(await isAuthenticated())) return unauthorized();
  return passthrough.POST(req);
}

export async function PUT(req: NextRequest) {
  if (!(await isAuthenticated())) return unauthorized();
  return passthrough.PUT(req);
}

export async function PATCH(req: NextRequest) {
  if (!(await isAuthenticated())) return unauthorized();
  return passthrough.PATCH(req);
}

export async function DELETE(req: NextRequest) {
  if (!(await isAuthenticated())) return unauthorized();
  return passthrough.DELETE(req);
}

export async function OPTIONS() {
  if (!(await isAuthenticated())) return unauthorized();
  return passthrough.OPTIONS();
}
