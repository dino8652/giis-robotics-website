"use client";

import { useEffect, useRef } from "react";

// Section heading that wipes up from its baseline once it scrolls into view (.wipe in globals.css).
export function Wipe({ children, className, as: Tag = "h2", id }: { children: React.ReactNode; className?: string; as?: "h2" | "h3" | "p"; id?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.setAttribute("data-in", ""); io.disconnect(); } }, { rootMargin: "0px 0px -12% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <Tag ref={ref as never} id={id} className={`wipe ${className ?? ""}`}>{children}</Tag>;
}
