"use client";
import { useEffect, useRef, useState } from "react";

/** Holds the animations inside until this block scrolls into view. Content is always readable without it. */
export default function InView({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"idle" | "wait" | "in">("idle");
  useEffect(() => {
    const el = ref.current!;
    if (el.getBoundingClientRect().top < window.innerHeight || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setState("wait");
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setState("in");
      io.disconnect();
    }, { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  // "in" remounts the block so its animations start from the beginning
  return <div ref={ref} data-wait={state === "wait" || undefined} className={className}><div key={state === "in" ? "in" : "idle"} className="h-full">{children}</div></div>;
}
