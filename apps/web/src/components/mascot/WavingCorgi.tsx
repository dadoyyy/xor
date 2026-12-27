"use client";
import { useEffect, useState } from "react";
import Image from "next/image";

/**
 * The sitting corgi as a paper puppet: five pictures on the same canvas, cut by
 * scripts/rig-corgi.py. Only the arm, tail and eyelids move, never the whole
 * picture. It waves hello, then waits. Point at it or tap it for another wave.
 */
const PARTS = ["tail", "body", "arm", "front", "lids"] as const;

export default function WavingCorgi({ className = "", hello = true }: { className?: string; hello?: boolean }) {
  const [wave, setWave] = useState(hello ? 1 : 0);
  const [busy, setBusy] = useState(hello);
  useEffect(() => {
    if (!busy) return;
    const t = setTimeout(() => setBusy(false), 2300);
    return () => clearTimeout(t);
  }, [busy, wave]);

  function again() {
    if (busy) return;
    setWave((n) => n + 1);
    setBusy(true);
  }

  return (
    <div aria-hidden className={`puppet ${className}`} data-waving={busy || undefined} onPointerEnter={again} onPointerDown={again}>
      {PARTS.map((part) => (
        <Image key={part} src={`/mascot/rig/sitting/${part}.webp`} alt="" width={597} height={900} priority unoptimized draggable={false} className={`puppet-${part}`} />
      ))}
    </div>
  );
}
