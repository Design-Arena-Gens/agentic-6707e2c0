import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";

import { authOptions } from "@/lib/auth";
import { getGmailClient, headersToRecord } from "@/lib/google";

const bodySchema = z.object({
  messageId: z.string(),
  body: z.string().min(10, "Reply is too short"),
  subject: z.string().optional(),
});

const encodeMessage = (message: string) =>
  Buffer.from(message)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const raw = await request.json();
    const { messageId, body, subject: subjectOverride } = bodySchema.parse(raw);

    const gmail = getGmailClient(session);

    const { data } = await gmail.users.messages.get({
      userId: "me",
      id: messageId,
      format: "metadata",
      metadataHeaders: ["Subject", "From", "To", "Message-ID"],
    });

    const headers = headersToRecord(data.payload?.headers);

    const subject = subjectOverride
      ? subjectOverride
      : headers["subject"]?.startsWith("Re:")
        ? headers["subject"]
        : `Re: ${headers["subject"] ?? ""}`.trim();

    const threadId = data.threadId;
    const messageIdHeader = headers["message-id"];
    const toHeader = headers["from"] ?? "";

    if (!toHeader) {
      return NextResponse.json({ error: "Missing recipient" }, { status: 400 });
    }

    const rawMessage = [
      `To: ${toHeader}`,
      `Subject: ${subject}`,
      messageIdHeader ? `In-Reply-To: ${messageIdHeader}` : "",
      messageIdHeader ? `References: ${messageIdHeader}` : "",
      "Content-Type: text/plain; charset=\"UTF-8\"",
      "",
      body,
    ]
      .filter(Boolean)
      .join("\r\n");

    await gmail.users.messages.send({
      userId: "me",
      requestBody: {
        raw: encodeMessage(rawMessage),
        threadId: threadId ?? undefined,
      },
    });

    return NextResponse.json({ status: "sent" });
  } catch (error) {
    console.error(error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to send reply" }, { status: 500 });
  }
}
