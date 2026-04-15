"use client";

import { useRef, useEffect, useState } from "react";
import { motion, useScroll, useTransform, useSpring } from "framer-motion";

const MARQUEE_ITEMS = [
  "Rate limit protection",
  "Auth silent decay",
  "Duplicate webhooks",
  "Mutation safety",
  "HMAC validation",
  "ID translation",
  "Response filtering",
  "Normalized errors",
  "One API key",
  "Every commerce API",
];

function Marquee() {
  const items = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS];
  return (
    <div className="overflow-hidden w-full py-3 border-y border-zinc-800">
      <motion.div
        className="flex gap-8 whitespace-nowrap"
        animate={{ x: ["0%", "-50%"] }}
        transition={{ duration: 28, ease: "linear", repeat: Infinity }}
      >
        {items.map((item, i) => (
          <span key={i} className="flex items-center gap-8 text-xs font-mono text-zinc-600 uppercase tracking-widest shrink-0">
            {item}
            <span className="text-zinc-800">·</span>
          </span>
        ))}
      </motion.div>
    </div>
  );
}

function MagneticLink({ children, href }: { children: React.ReactNode; href: string }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const springX = useSpring(0, { stiffness: 200, damping: 20 });
  const springY = useSpring(0, { stiffness: 200, damping: 20 });

  useEffect(() => {
    springX.set(pos.x);
    springY.set(pos.y);
  }, [pos, springX, springY]);

  const handleMove = (e: React.MouseEvent) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    setPos({
      x: (e.clientX - cx) * 0.35,
      y: (e.clientY - cy) * 0.35,
    });
  };

  const handleLeave = () => setPos({ x: 0, y: 0 });

  return (
    <motion.a
      ref={ref}
      href={href}
      style={{ x: springX, y: springY }}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className="text-zinc-500 hover:text-zinc-200 text-sm transition-colors duration-200 cursor-pointer"
    >
      {children}
    </motion.a>
  );
}

export default function MotionFooter() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end end"],
  });

  // Slide up + fade in as user scrolls into footer
  const rawY = useTransform(scrollYProgress, [0, 0.6], [60, 0]);
  const rawOpacity = useTransform(scrollYProgress, [0, 0.4], [0, 1]);
  const y = useSpring(rawY, { stiffness: 60, damping: 20 });
  const opacity = useSpring(rawOpacity, { stiffness: 60, damping: 20 });

  // Giant background text scale + fade
  const bgScale = useTransform(scrollYProgress, [0, 1], [0.88, 1]);
  const bgOpacity = useTransform(scrollYProgress, [0.3, 1], [0, 0.07]);
  const smoothBgScale = useSpring(bgScale, { stiffness: 60, damping: 20 });

  return (
    <div ref={containerRef} className="relative">
      <Marquee />

      <motion.footer
        style={{ y, opacity }}
        className="relative bg-[#09090b] border-t border-zinc-800 overflow-hidden"
      >
        {/* Aurora glow */}
        <motion.div
          className="absolute inset-0 pointer-events-none"
          animate={{ opacity: [0.4, 0.7, 0.4] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        >
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[200px] bg-white/[0.02] rounded-full blur-3xl" />
        </motion.div>

        {/* Giant background text */}
        <motion.div
          style={{ scale: smoothBgScale, opacity: bgOpacity }}
          className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden"
        >
          <span className="text-[18vw] font-black text-white tracking-tighter leading-none whitespace-nowrap">
            MurtAPI
          </span>
        </motion.div>

        {/* Footer content */}
        <div className="relative z-10 max-w-6xl mx-auto px-6 py-16">
          <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-12">

            {/* Left — brand */}
            <div>
              <p className="text-2xl font-bold text-white tracking-tight mb-2">MurtAPI</p>
              <p className="text-zinc-500 text-sm max-w-xs leading-relaxed">
                The safety layer between AI agents and commerce APIs.
              </p>
            </div>

            {/* Center — links */}
            <div className="flex flex-col gap-3">
              <MagneticLink href="/openapi.yaml">OpenAPI Spec</MagneticLink>
              <MagneticLink href="/llms.txt">llms.txt</MagneticLink>
              <MagneticLink href="https://murtapi.com#bad-days">The 31 Bad Days</MagneticLink>
              <MagneticLink href="https://murtapi.com#waitlist">Join Waitlist</MagneticLink>
            </div>

            {/* Right — CTA */}
            <div className="flex flex-col items-start md:items-end gap-4">
              <motion.a
                href="#waitlist"
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.97 }}
                className="px-6 py-3 bg-white text-black rounded-full text-sm font-semibold hover:bg-zinc-200 transition-colors"
              >
                Get early access →
              </motion.a>
              <p className="text-zinc-700 text-xs font-mono">
                Free beta · Phase 1 live
              </p>
            </div>
          </div>

          {/* Bottom bar */}
          <div className="mt-16 pt-6 border-t border-zinc-900 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-zinc-700 text-xs font-mono">
              © 2026 MurtAPI. Built for agent builders.
            </p>
            <p className="text-zinc-800 text-xs font-mono">
              Phase 1 · murtapi.com
            </p>
          </div>
        </div>
      </motion.footer>
    </div>
  );
}
