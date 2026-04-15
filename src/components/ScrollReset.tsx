"use client";

import { useEffect } from "react";

export default function ScrollReset() {
  useEffect(() => {
    // Immediate reset
    window.scrollTo(0, 0);
    // Belt-and-suspenders: also fire after paint in case browser fights us
    const raf = requestAnimationFrame(() => window.scrollTo(0, 0));
    return () => cancelAnimationFrame(raf);
  }, []);

  return null;
}
