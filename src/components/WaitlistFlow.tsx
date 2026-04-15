"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

type Step = "email" | "confirm" | "success";

const variants = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -12 },
};

export default function WaitlistFlow() {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [step]);

  async function submitEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!email || loading) return;
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Something went wrong");
      setStep("confirm");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  function handleContinue() {
    setStep("success");
  }

  return (
    <div className="relative w-full max-w-sm mx-auto">
      <AnimatePresence mode="wait">

        {/* ── Step 1: Email ── */}
        {step === "email" && (
          <motion.div key="email" variants={variants} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.35, ease: "easeOut" }}>
            <form onSubmit={submitEmail} className="flex flex-col gap-3">
              <div className="relative">
                <input
                  ref={inputRef}
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  required
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-5 py-4 text-white placeholder-zinc-600 text-sm focus:outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-600 transition-all pr-14"
                />
                <button
                  type="submit"
                  disabled={loading || !email}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg bg-white text-black flex items-center justify-center disabled:opacity-30 hover:bg-zinc-200 transition-colors"
                  aria-label="Submit"
                >
                  {loading ? (
                    <span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14m-7-7 7 7-7 7" />
                    </svg>
                  )}
                </button>
              </div>
              {error && (
                <p className="text-red-400 text-xs text-center">{error}</p>
              )}
              <p className="text-zinc-600 text-xs text-center">
                No spam. One email when we launch.
              </p>
            </form>
          </motion.div>
        )}

        {/* ── Step 2: Confirm ── */}
        {step === "confirm" && (
          <motion.div key="confirm" variants={variants} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.35, ease: "easeOut" }} className="text-center">
            {/* Animated envelope icon */}
            <div className="mx-auto mb-6 w-16 h-16 rounded-2xl bg-zinc-800 border border-zinc-700 flex items-center justify-center">
              <motion.svg
                className="w-7 h-7 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.4, ease: "backOut" }}
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </motion.svg>
            </div>

            <h3 className="text-white text-xl font-semibold mb-2">You&apos;re on the list</h3>
            <p className="text-zinc-400 text-sm mb-2 leading-relaxed">
              We&apos;ve saved your spot for <span className="text-zinc-200 font-mono">{email}</span>
            </p>
            <p className="text-zinc-600 text-xs mb-8">
              We&apos;ll reach out when MurtAPI is ready.
            </p>

            {/* Dot indicator */}
            <div className="flex items-center justify-center gap-2 mb-8">
              {["email", "confirm", "success"].map((s, i) => (
                <div
                  key={s}
                  className={`rounded-full transition-all duration-300 ${
                    i === 1
                      ? "w-4 h-1.5 bg-white"
                      : "w-1.5 h-1.5 bg-zinc-700"
                  }`}
                />
              ))}
            </div>

            <button
              onClick={handleContinue}
              className="w-full bg-white text-black py-3 rounded-xl font-medium text-sm hover:bg-zinc-200 transition-colors"
            >
              Got it →
            </button>
          </motion.div>
        )}

        {/* ── Step 3: Success ── */}
        {step === "success" && (
          <motion.div key="success" variants={variants} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.35, ease: "easeOut" }} className="text-center">
            {/* Animated checkmark */}
            <div className="mx-auto mb-6 w-16 h-16 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center">
              <motion.svg
                className="w-7 h-7"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.5, ease: "easeOut", delay: 0.1 }}
              >
                <motion.path
                  d="M5 13l4 4L19 7"
                  stroke="white"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.5, ease: "easeOut", delay: 0.15 }}
                />
              </motion.svg>
            </div>

            <h3 className="text-white text-xl font-semibold mb-2">See you on the other side</h3>
            <p className="text-zinc-400 text-sm leading-relaxed mb-8">
              Building something with Shopify + AI agents?<br />
              <a
                href="https://murtapi.com"
                className="text-zinc-300 underline underline-offset-4 hover:text-white transition-colors"
              >
                We&apos;d love to hear about it.
              </a>
            </p>

            {/* Dot indicator */}
            <div className="flex items-center justify-center gap-2">
              {["email", "confirm", "success"].map((s, i) => (
                <div
                  key={s}
                  className={`rounded-full transition-all duration-300 ${
                    i === 2
                      ? "w-4 h-1.5 bg-white"
                      : "w-1.5 h-1.5 bg-zinc-700"
                  }`}
                />
              ))}
            </div>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}
