"use client";
import { useEffect, useRef } from "react";
import Image from "next/image";

const DIR = "/mascot/rig/peeking";

/**
 * Hides behind the edge it is placed on (its bottom is that edge) and looks at the pointer.
 * `shy` shows only the cap and eyes. Otherwise the paws come over the edge.
 */
export default function PeekingCorgi({ shy, className = "" }: { shy?: boolean; className?: string }) {
  const root = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) return;
    const look = (e: PointerEvent) => {
      const box = root.current!.getBoundingClientRect();
      if (box.bottom < 0 || box.top > innerHeight) return;
      const x = e.clientX - (box.left + box.width / 2);
      const y = e.clientY - (box.top + box.height * 0.55);
      const far = Math.max(1, Math.hypot(x, y) / 1.6);
      root.current!.style.setProperty("--look-x", (x / far).toFixed(2));
      root.current!.style.setProperty("--look-y", (y / far).toFixed(2));
    };
    addEventListener("pointermove", look, { passive: true });
    return () => removeEventListener("pointermove", look);
  }, []);
  const part = (name: string, height = 655) => <Image src={`${DIR}/${name}.webp`} alt="" width={650} height={height} unoptimized draggable={false} className={`pk-${name}`} />;
  return (
    <span ref={root} aria-hidden data-shy={shy || undefined} className={`pk ${className}`}>
      <span className="pk-top"><span className="pk-body">{part("head")}{part("eyes")}{part("lids")}</span></span>
      {!shy && <span className="pk-hold">{part("paws", 85)}</span>}
    </span>
  );
}
