import { getServerSession } from "next-auth";

import { Inbox } from "@/components/inbox";
import { LoginScreen } from "@/components/login-screen";
import { authOptions } from "@/lib/auth";

export default async function Home() {
  const session = await getServerSession(authOptions);

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950/95 bg-[radial-gradient(circle_at_top,_rgba(59,130,246,0.35),_rgba(2,6,23,0.95))] pb-20 pt-28">
      <div className="mx-auto w-full max-w-6xl px-6">
        <header className="mb-12 text-center text-white">
          <p className="text-sm uppercase tracking-[0.4em] text-blue-200/80">Agentic Workspace</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
            Let AI respond to your Gmail conversations
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-balance text-sm text-white/70 sm:text-base">
            Securely connect your inbox, pick a tone, and approve AI-crafted replies that are ready
            to send. Designed for founders, operators, and busy teams who need to stay responsive.
          </p>
        </header>
        {session ? <Inbox /> : <LoginScreen />}
      </div>
    </main>
  );
}
