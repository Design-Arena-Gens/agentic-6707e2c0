"use client";

import { signIn } from "next-auth/react";

export const LoginScreen = () => {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-white/10 bg-white/5 px-12 py-16 text-center shadow-2xl shadow-blue-500/10 backdrop-blur">
      <h1 className="mb-4 text-3xl font-semibold tracking-tight text-white">
        Gmail AI Responder
      </h1>
      <p className="mb-10 max-w-md text-balance text-sm text-white/70">
        Connect your Google account so the AI can draft and send thoughtful replies on your behalf.
        Permissions are limited to reading and responding to recent conversations.
      </p>
      <button
        type="button"
        onClick={() => signIn("google")}
        className="inline-flex items-center gap-3 rounded-full bg-white px-6 py-3 font-medium text-slate-900 transition hover:bg-slate-200"
      >
        <svg
          className="h-5 w-5"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 48 48"
        >
          <path
            fill="#fbc02d"
            d="M43.611 20.083H42V20H24v8h11.303C33.621 32.59 29.249 36 24 36c-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C33.641 6.053 29.084 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
          />
          <path
            fill="#e53935"
            d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C33.641 6.053 29.084 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
          />
          <path
            fill="#4caf50"
            d="M24 44c5.166 0 9.86-1.977 13.409-5.191L31.32 33.64C29.211 35.231 26.715 36 24 36c-5.22 0-9.574-3.391-11.236-8.086l-6.443 4.966C9.643 38.946 16.24 44 24 44z"
          />
          <path
            fill="#1565c0"
            d="M43.611 20.083H42V20H24v8h11.303c-.904 2.59-2.692 4.79-4.983 6.23l7.089 5.169C39.025 36.79 40 32.592 40 28c0-1.341-.138-2.65-.389-3.917z"
          />
        </svg>
        Continue with Google
      </button>
    </div>
  );
};

