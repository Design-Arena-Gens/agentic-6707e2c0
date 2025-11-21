import { google, type gmail_v1 } from "googleapis";
import type { Session } from "next-auth";

export const getGmailClient = (session: Session) => {
  if (!session.accessToken) {
    throw new Error("Missing access token");
  }

  const auth = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
  );

  auth.setCredentials({
    access_token: session.accessToken,
    refresh_token: session.refreshToken,
  });

  return google.gmail({ version: "v1", auth });
};

export const decodeBase64Url = (data: string | undefined) => {
  if (!data) return "";
  const buff = Buffer.from(data.replace(/-/g, "+").replace(/_/g, "/"), "base64");
  return buff.toString("utf-8");
};

export const extractPlainTextPayload = (payload?: gmail_v1.Schema$MessagePart | null): string => {
  if (!payload) return "";

  if (payload.mimeType === "text/plain" && payload.body?.data) {
    return decodeBase64Url(payload.body.data);
  }

  if (payload.mimeType === "text/html" && payload.body?.data) {
    return decodeBase64Url(payload.body.data)
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<[^>]+>/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  if (payload.parts && Array.isArray(payload.parts)) {
    for (const part of payload.parts) {
      const text = extractPlainTextPayload(part);
      if (text) return text;
    }
  }

  return "";
};

export const headersToRecord = (headers: gmail_v1.Schema$MessagePartHeader[] = []) =>
  headers.reduce<Record<string, string>>((acc, header) => {
    if (header?.name) {
      acc[header.name.toLowerCase()] = header.value ?? "";
    }
    return acc;
  }, {});
