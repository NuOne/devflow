import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  console.log("[azure pipeline]", body?.eventType, body?.resource?.status);
  // TODO: update Release status based on pipeline run result
  return NextResponse.json({ ok: true });
}
