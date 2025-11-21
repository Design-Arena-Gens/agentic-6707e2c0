import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";
import { getGmailClient, headersToRecord } from "@/lib/google";

export async function GET() {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const gmail = getGmailClient(session);

    const list = await gmail.users.messages.list({
      userId: "me",
      labelIds: ["INBOX"],
      maxResults: 15,
      q: "is:unread OR newer_than:7d",
    });

    const messages = list.data.messages ?? [];

    const detailed = await Promise.all(
      messages.map(async (message) => {
        if (!message.id) return null;
        const data = await gmail.users.messages.get({
          userId: "me",
          id: message.id,
          format: "metadata",
          metadataHeaders: ["Subject", "From", "To", "Date"],
        });

        const meta = headersToRecord(data.data.payload?.headers);

        return {
          id: message.id,
          threadId: data.data.threadId,
          subject: meta["subject"] ?? "(No subject)",
          from: meta["from"] ?? "Unknown sender",
          snippet: data.data.snippet ?? "",
          internalDate: data.data.internalDate ?? "",
          date: meta["date"] ?? "",
        };
      }),
    );

    const sanitized = detailed.filter((item): item is NonNullable<typeof item> => item !== null);

    return NextResponse.json({ messages: sanitized });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to load messages" }, { status: 500 });
  }
}
