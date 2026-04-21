import { db } from "@/lib/db";
import { Chat } from "@/components/Chat";
import { auth } from "@/auth";

export const dynamic = "force-dynamic";

export default async function ChatPage() {
  const session = await auth();
  const channels = await db.channel.findMany({ orderBy: { createdAt: "asc" } });
  const me = session?.user
    ? { id: (session.user as any).id, name: session.user.name! }
    : null;
  return (
    <div className="h-full">
      <Chat channels={channels as any} me={me as any} />
    </div>
  );
}
