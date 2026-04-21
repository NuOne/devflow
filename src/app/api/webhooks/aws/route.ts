import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  console.log("[aws pipeline]", body?.detail?.state, body?.detail?.pipeline);
  // TODO: update Release status based on pipeline stage
  return NextResponse.json({ ok: true });
}
