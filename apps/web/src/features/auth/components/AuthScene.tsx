"use client";
import { useEffect, useRef } from "react";
import Image from "next/image";

export type AuthSceneName = "den" | "door";

/** Each scene is a stack of parts on one square canvas, back to front. Cut by scripts/cut-auth-scenes.py. */
const PARTS: Record<AuthSceneName, string[]> = {
  den: ["base", "eyes", "lids"],
  door: ["left", "right", "base", "eyes", "lids"],
};
/** Loose pieces around the scene: file, then place and size as a share of the scene. */
const PROPS: Record<AuthSceneName, [name: string, left: number, top: number, width: number, tilt: number][]> = {
  den: [["clock", -7, 15, 13, -10], ["bulb", 74, 3, 14, 8], ["bubble", -9, 39, 15, -6], ["plane", 92, 34, 15, 4], ["trophy", 94, 61, 14, 8]],
  door: [["plane", -7, 15, 15, -4], ["clock", 85, 5, 13, 10], ["card", -9, 53, 16, -8], ["diploma", 93, 40, 14, 6], ["bulb", 95, 22, 12, 8]],
};

/**
 * The cartoon side of the sign-in pages. The corgi watches the pointer, reads
 * along as you type and shuts its eyes for a hidden password, while the friends
 * at the door hide. Only parts move, and nothing loops except blinking.
 */
export default function AuthScene({ scene, blob }: { scene: AuthSceneName; blob: string }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const look = (x: number, y: number) => {
      el.style.setProperty("--look-x", x.toFixed(2));
      el.style.setProperty("--look-y", y.toFixed(2));
    };
    const field = () => {
      const f = document.activeElement;
      return f instanceof HTMLInputElement ? f : null;
    };
    const read = () => {
      const f = field();
      const shut = f?.type === "password";
      el.toggleAttribute("data-shut", shut);
      if (shut || !f) look(0, 0);
      else look(0.3 + Math.min(f.value.length / 26, 1) * 0.7, 0.6);
    };
    // Focus and the show-password button settle just after the event.
    const soon = () => requestAnimationFrame(read);
    const follow = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || field()) return;
      const box = el.getBoundingClientRect();
      const reach = (d: number) => Math.max(-1, Math.min(1, d / 360));
      look(reach(e.clientX - box.left - box.width * 0.45), reach(e.clientY - box.top - box.height * 0.4));
    };
    read();
    document.addEventListener("focusin", soon);
    document.addEventListener("focusout", soon);
    document.addEventListener("input", read);
    document.addEventListener("click", soon);
    window.addEventListener("pointermove", follow, { passive: true });
    return () => {
      document.removeEventListener("focusin", soon);
      document.removeEventListener("focusout", soon);
      document.removeEventListener("input", read);
      document.removeEventListener("click", soon);
      window.removeEventListener("pointermove", follow);
    };
  }, []);

  return (
    <div ref={root} aria-hidden className="scene">
      <svg viewBox="0 0 400 400" preserveAspectRatio="none" className={`scene-blob ${blob}`}><path d="M74 88C118 30 178 62 236 38s118 18 138 82-10 98-6 146-50 98-116 92-92 14-150-2S14 290 22 226 38 136 74 88Z" /></svg>
      {(Object.keys(PARTS) as AuthSceneName[]).map((name) => (
        // Both stay loaded, so switching between login and sign up never shows a gap.
        <div key={name} hidden={name !== scene} className="scene-one">
          <div className="scene-pop">
            {PARTS[name].map((part) => (
              <Image key={part} src={`/mascot/auth/${name}-${part}.webp`} alt="" width={1100} height={1100} priority unoptimized draggable={false} className={`scene-part scene-${part}`} />
            ))}
          </div>
          {PROPS[name].map(([prop, left, top, width, tilt], i) => (
            <span key={prop} className="scene-prop" style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, rotate: `${tilt}deg`, animationDelay: `${0.35 + i * 0.07}s` }}>
              <Image src={`/mascot/auth/prop-${prop}.webp`} alt="" width={260} height={260} priority unoptimized draggable={false} />
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
