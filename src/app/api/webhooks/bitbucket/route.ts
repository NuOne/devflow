import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const event = req.headers.get("x-event-key") || "unknown";
  const body = await req.json().catch(() => ({}));
  console.log("[bitbucket]", event, body?.repository?.name);
  // TODO: match branch name -> Task key, update status
  return NextResponse.json({ ok: true, event });
}
