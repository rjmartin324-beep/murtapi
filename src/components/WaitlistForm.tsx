"use client";

import { useState } from "react";

type State = "idle" | "loading" | "success" | "duplicate" | "error";

export default function WaitlistForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<State>("idle");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || state === "loading") return;

    setState("loading");

    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (!res.ok) {
        setState("error");
        return;
      }

      if (data.message === "already_registered") {
        setState("duplicate");
      } else {
        setState("success");
        setEmail("");
      }
    } catch {
      setState("error");
    }
  };

  if (state === "success") {
    return (
      <div className="bg-zinc-900 border border-zinc-700 rounded-xl p-8 text-center">
        <div className="text-3xl mb-3">✓</div>
        <p className="text-white font-semibold text-lg mb-1">You&apos;re on the list.</p>
        <p className="text-zinc-400 text-sm">We&apos;ll email you the moment beta opens. One email, no spam.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@company.com"
          required
          className="flex-1 bg-zinc-900 border border-zinc-700 rounded-full px-5 py-3 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-zinc-500 transition-colors"
        />
        <button
          type="submit"
          disabled={state === "loading"}
          className="bg-white text-black px-6 py-3 rounded-full font-semibold text-sm hover:bg-zinc-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
        >
          {state === "loading" ? "Joining..." : "Join Free Beta"}
        </button>
      </div>

      {state === "duplicate" && (
        <p className="text-zinc-400 text-xs text-center mt-3">
          You&apos;re already on the list — we&apos;ll be in touch.
        </p>
      )}
      {state === "error" && (
        <p className="text-red-400 text-xs text-center mt-3">
          Something went wrong. Try again or email us directly.
        </p>
      )}

      <p className="text-zinc-600 text-xs text-center mt-4">
        Free during beta. No credit card. No spam.
      </p>
    </form>
  );
}
