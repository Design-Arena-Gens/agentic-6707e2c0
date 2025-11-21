"use client";

import { formatDistanceToNow } from "date-fns";
import { signOut, useSession } from "next-auth/react";
import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";

type GmailMessage = {
  id: string;
  threadId?: string | null;
  subject: string;
  from: string;
  snippet: string;
  date?: string;
  internalDate?: string;
};

type MessagesResponse = {
  messages: GmailMessage[];
};

const fetcher = async (input: RequestInfo) => {
  const response = await fetch(input);
  if (!response.ok) {
    throw new Error(await response.text());
  }
  return response.json();
};

const formatSender = (from: string) => {
  const match = from.match(/"?([^"]+)"?\s*<(.+)>/);
  if (match) {
    return {
      name: match[1],
      email: match[2],
    };
  }
  return {
    name: from,
    email: from,
  };
};

type Tone = "friendly" | "formal" | "concise";

const toneDescriptions: Record<Tone, string> = {
  friendly: "Warm and conversational reply",
  formal: "Professional, respectful tone",
  concise: "Short and action-focused",
};

export const Inbox = () => {
  const { data: session } = useSession();
  const { data, error, isLoading, mutate } = useSWR<MessagesResponse>("/api/gmail/messages", fetcher, {
    refreshInterval: 60_000,
  });
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);
  const [tone, setTone] = useState<Tone>("friendly");
  const [context, setContext] = useState("");
  const [reply, setReply] = useState("");
  const [replyMeta, setReplyMeta] = useState<{ subject: string; from: string } | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "sending" | "sent" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const messages = useMemo(() => data?.messages ?? [], [data?.messages]);

  const selectedMessage = useMemo(
    () => messages.find((message) => message.id === selectedMessageId) ?? null,
    [messages, selectedMessageId],
  );

  useEffect(() => {
    if (!selectedMessageId && messages.length > 0) {
      setSelectedMessageId(messages[0].id);
    }
  }, [messages, selectedMessageId]);

  const handleGenerate = async () => {
    if (!selectedMessage) return;
    setStatus("loading");
    setErrorMessage("");
    try {
      const response = await fetch("/api/gmail/generate-reply", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messageId: selectedMessage.id,
          tone,
          additionalContext: context || undefined,
        }),
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      const payload = await response.json();
      setReply(payload.reply);
      setReplyMeta(payload.original);
      setStatus("idle");
    } catch (err) {
      console.error(err);
      setStatus("error");
      setErrorMessage("Failed to generate reply. Please try again.");
    }
  };

  const handleSend = async () => {
    if (!selectedMessage || !reply.trim()) return;
    setStatus("sending");
    setErrorMessage("");
    try {
      const response = await fetch("/api/gmail/send-reply", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messageId: selectedMessage.id,
          body: reply,
          subject: replyMeta?.subject,
        }),
      });
      if (!response.ok) {
        throw new Error(await response.text());
      }
      setStatus("sent");
      setReply("");
      setContext("");
      setTimeout(() => {
        setStatus("idle");
      }, 2_000);
      mutate();
    } catch (err) {
      console.error(err);
      setStatus("error");
      setErrorMessage("Failed to send reply.");
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <header className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/5 px-6 py-5 text-white/80 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-blue-200/70">Connected</p>
          <h2 className="text-lg font-semibold text-white">
            {session?.user?.name ?? session?.user?.email ?? "Authenticated"}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-full border border-emerald-400/40 bg-emerald-500/10 px-3 py-1 text-xs font-medium uppercase tracking-wide text-emerald-200">
            Gmail synced
          </div>
          <button
            type="button"
            onClick={() => mutate()}
            className="rounded-full border border-white/20 px-4 py-2 text-sm text-white transition hover:border-white hover:bg-white/10"
          >
            Refresh inbox
          </button>
          <button
            type="button"
            onClick={() => signOut()}
            className="rounded-full bg-white px-4 py-2 text-sm font-medium text-slate-900 transition hover:bg-slate-200"
          >
            Sign out
          </button>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[320px,1fr]">
        <aside className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur">
          <div className="border-b border-white/10 px-5 py-4 text-sm font-medium uppercase tracking-[0.2em] text-white/60">
            Recent Threads
          </div>
          <div className="max-h-[540px] space-y-1 overflow-y-auto px-2 py-3">
            {isLoading && (
              <div className="px-3 py-2 text-sm text-white/70">Loading messages…</div>
            )}
            {error && <div className="px-3 py-2 text-sm text-red-300">Failed to load inbox.</div>}
            {!isLoading && messages.length === 0 && (
              <div className="px-3 py-2 text-sm text-white/60">No recent messages found.</div>
            )}
            {messages.map((message) => {
              const { name, email } = formatSender(message.from);
              const active = selectedMessageId === message.id;
              const timestamp = message.date
                ? formatDistanceToNow(new Date(message.date), { addSuffix: true })
                : "";
              return (
                <button
                  key={message.id}
                  type="button"
                  onClick={() => {
                    setSelectedMessageId(message.id);
                    setReply("");
                    setContext("");
                    setStatus("idle");
                    setErrorMessage("");
                    setReplyMeta(null);
                  }}
                  className={`w-full rounded-xl px-3 py-3 text-left transition ${
                    active ? "bg-blue-500/20 text-white" : "text-white/80 hover:bg-white/10"
                  }`}
                >
                  <p className="text-sm font-semibold">{name}</p>
                  <p className="truncate text-xs text-white/60">{email}</p>
                  <p className="mt-2 text-sm text-white/80">{message.subject}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-white/50">{message.snippet}</p>
                  {timestamp && <p className="mt-2 text-xs uppercase text-white/40">{timestamp}</p>}
                </button>
              );
            })}
          </div>
        </aside>

        <section className="flex min-h-[520px] flex-col gap-4 rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.08] to-blue-500/[0.15] p-6 text-white backdrop-blur">
          {!selectedMessage && (
            <div className="flex flex-1 flex-col items-center justify-center text-center text-white/70">
              <h3 className="mb-3 text-2xl font-semibold text-white">Select a thread</h3>
              <p className="max-w-md text-sm">
                Pick a conversation from the left pane to let the AI craft a tailored response. The AI
                understands the full email body and your additional guidance.
              </p>
            </div>
          )}

          {selectedMessage && (
            <>
              <div className="space-y-2 rounded-2xl border border-white/10 bg-white/10 p-5">
                <p className="text-xs uppercase tracking-[0.25em] text-white/50">Composing reply to</p>
                <h3 className="text-xl font-semibold text-white">{selectedMessage.subject}</h3>
                <p className="text-sm text-white/70">{selectedMessage.from}</p>
                <p className="text-sm text-white/80">{selectedMessage.snippet}</p>
              </div>

              <div className="grid gap-4 md:grid-cols-[260px,1fr]">
                <div className="space-y-4 rounded-2xl border border-white/10 bg-white/5 p-5">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-[0.2em] text-white/50">
                      Reply tone
                    </p>
                    <div className="mt-3 flex flex-col gap-2">
                      {(Object.keys(toneDescriptions) as Tone[]).map((option) => (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setTone(option)}
                          className={`rounded-xl border px-4 py-3 text-left text-sm transition ${
                            tone === option
                              ? "border-blue-300 bg-blue-500/20 text-white"
                              : "border-white/10 bg-white/5 text-white/70 hover:bg-white/10"
                          }`}
                        >
                          <p className="font-semibold capitalize text-white">{option}</p>
                          <p className="text-xs text-white/60">{toneDescriptions[option]}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-medium uppercase tracking-[0.2em] text-white/50">
                      Additional guidance
                    </p>
                    <textarea
                      value={context}
                      onChange={(event) => setContext(event.target.value)}
                      placeholder="Add notes for the AI (e.g. highlight priorities, share key facts)."
                      className="mt-2 min-h-[120px] w-full rounded-xl border border-white/10 bg-slate-950/40 p-3 text-sm text-white placeholder:text-white/40 focus:border-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-400/40"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleGenerate}
                    disabled={status === "loading"}
                    className="w-full rounded-full bg-gradient-to-r from-blue-400 via-indigo-400 to-cyan-400 px-4 py-3 text-sm font-semibold text-slate-900 transition hover:brightness-105 disabled:opacity-50"
                  >
                    {status === "loading" ? "Crafting reply…" : "Generate AI reply"}
                  </button>
                  {errorMessage && status === "error" && (
                    <p className="text-xs text-red-300">{errorMessage}</p>
                  )}
                </div>

                <div className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-slate-950/40">
                  <div className="border-b border-white/10 px-5 py-3">
                    <p className="text-xs uppercase tracking-[0.2em] text-white/50">Draft preview</p>
                  </div>
                  <textarea
                    value={reply}
                    onChange={(event) => setReply(event.target.value)}
                    placeholder="Generate a reply to populate this draft."
                    className="flex-1 resize-none bg-transparent px-5 py-4 text-sm leading-relaxed text-white placeholder:text-white/30 focus:outline-none"
                  />
                  <div className="flex items-center justify-between border-t border-white/5 bg-white/5 px-5 py-4">
                    <span className="text-xs text-white/40">
                      {status === "sent" ? "Reply sent ✅" : "Review and edit before sending."}
                    </span>
                    <button
                      type="button"
                      onClick={handleSend}
                      disabled={!reply || status === "sending" || status === "loading"}
                      className="rounded-full bg-emerald-400/90 px-5 py-2 text-sm font-semibold text-slate-900 transition hover:bg-emerald-300 disabled:opacity-50"
                    >
                      {status === "sending" ? "Sending…" : "Send reply"}
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
};
