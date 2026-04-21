import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { tryAiResolve } from "@/lib/ai-pr";

/**
 * POST /api/tickets/:id/ai-resolve
 *
 * Triggers the Claude → GitHub PR pipeline for a single ticket.
 * Only runs for low/medium priority tickets. Caller must be signed in.
 */
export async function POST(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Pre-check priority so we can return a clean 400 before kicking off any work.
  const ticket = await db.ticket.findUnique({
    where: { id: params.id },
    select: { id: true, priority: true, aiStatus: true },
  });
  if (!ticket) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }
  if (!["low", "medium"].includes(ticket.priority)) {
    return NextResponse.json(
      {
        error:
          "AI auto-resolve only runs for low/medium tickets. " +
          "High/urgent tickets need a human.",
      },
      { status: 400 }
    );
  }
  if (ticket.aiStatus === "running") {
    return NextResponse.json(
      { error: "An AI run is already in progress for this ticket." },
      { status: 409 }
    );
  }

  const result = await tryAiResolve(params.id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }
  return NextResponse.json({
    pullRequestUrl: result.pr.url,
    pullRequestNum: result.pr.number,
    branch: result.pr.branch,
  });
}
