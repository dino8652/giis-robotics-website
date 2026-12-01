"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { AnimateDigits } from "@/components/unlumen-ui/animate-digits";

// A number that rolls up (Unlumen AnimateDigits) when it scrolls into view.
// The real value is in the HTML, so it reads correctly without script.
export function Stat({ value, label, className }: { value: string; label: string; className?: string }) {
  const [shown, setShown] = useState(value);
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < innerHeight) return;
    setShown(value.replace(/[0-9]/g, "0"));
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setTimeout(() => setShown(value), 120); io.disconnect(); }
    }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, [value]);
  return (
    <div ref={ref} className={className}>
      <div className="font-numeral whitespace-nowrap text-[clamp(2.5rem,4.6vw,4.75rem)] font-extrabold leading-[0.9] tracking-[-0.035em]" aria-label={value}>
        <span aria-hidden="true"><AnimateDigits value={shown} /></span>
      </div>
      <p className="mt-3 text-base text-ink-2">{label}</p>
    </div>
  );
}
