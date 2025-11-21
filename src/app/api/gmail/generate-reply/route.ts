import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import OpenAI from "openai";
import { z } from "zod";

import { authOptions } from "@/lib/auth";
import { extractPlainTextPayload, getGmailClient, headersToRecord } from "@/lib/google";

const bodySchema = z.object({
  messageId: z.string(),
  tone: z.enum(["formal", "friendly", "concise"]).optional().default("friendly"),
  additionalContext: z.string().optional(),
});

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "Missing OpenAI API key" }, { status: 500 });
  }

  try {
    const raw = await request.json();
    const { messageId, tone, additionalContext } = bodySchema.parse(raw);

    const gmail = getGmailClient(session);

    const { data } = await gmail.users.messages.get({
      userId: "me",
      id: messageId,
      format: "full",
    });

    const headers = headersToRecord(data.payload?.headers);
    const plainText = extractPlainTextPayload(data.payload) || data.snippet || "";

    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    const roleDescription =
      tone === "formal"
        ? "a professional assistant who responds with a respectful and polished voice"
        : tone === "concise"
          ? "an assistant who responds with brief, efficient answers while keeping a warm tone"
          : "a friendly and helpful email assistant";

    const prompt = [
      `You are ${roleDescription}.`,
      "Craft an email reply based on the conversation below.",
      "Be accurate, avoid inventing facts, and include clear next steps when appropriate.",
      "Preserve proper email formatting with paragraphs and sign-off.",
    ];

    if (additionalContext) {
      prompt.push(`Additional context from the user: ${additionalContext}`);
    }

    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: prompt.join("\n"),
        },
        {
          role: "user",
          content: [
            `Original Subject: ${headers["subject"] ?? "(No subject)"}`,
            `From: ${headers["from"] ?? "Unknown sender"}`,
            "",
            plainText,
          ].join("\n"),
        },
      ],
      temperature: 0.3,
    });

    const reply = completion.choices[0]?.message?.content?.trim();

    if (!reply) {
      return NextResponse.json({ error: "Empty reply generated" }, { status: 500 });
    }

    const subject = headers["subject"]?.startsWith("Re:")
      ? headers["subject"]
      : `Re: ${headers["subject"] ?? ""}`.trim();

    return NextResponse.json({
      reply,
      subject,
      original: {
        subject: headers["subject"] ?? "",
        from: headers["from"] ?? "",
      },
    });
  } catch (error) {
    console.error(error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to generate reply" }, { status: 500 });
  }
}

