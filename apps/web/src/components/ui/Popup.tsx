"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const GAP = 8;

/**
 * The floating panel under a field. It is drawn on top of everything, so a pop-up
 * never cuts it off, and it opens upward when there is no room below.
 */
export default function Popup({ anchor, onClose, width, align = "start", className = "", children, ...rest }: {
  anchor: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  /** "match" is at least as wide as the field. */
  width?: "match" | number;
  align?: "start" | "end";
} & Omit<React.HTMLAttributes<HTMLDivElement>, "onClose">) {
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<React.CSSProperties>({ visibility: "hidden", width: typeof width === "number" ? `min(${width}px, 100vw - ${2 * GAP}px)` : undefined });
  const close = useRef(onClose);
  close.current = onClose;

  useLayoutEffect(() => {
    const place = () => {
      const a = anchor.current?.getBoundingClientRect();
      const el = box.current;
      if (!a || !el) return;
      const w = Math.min(Math.max(el.offsetWidth, width === "match" ? a.width : 0), innerWidth - 2 * GAP);
      const h = el.scrollHeight + 2;
      const below = innerHeight - a.bottom - 2 * GAP;
      const above = a.top - 2 * GAP;
      const up = below < Math.min(h, 340) && above > below;
      const left = align === "end" ? a.right - w : a.left;
      setAt({
        left: Math.max(GAP, Math.min(left, innerWidth - w - GAP)),
        // A picker that fits neither side slides over its field, so none of it is cut off.
        ...(typeof width === "number" && h > Math.max(above, below) ? { top: Math.max(GAP, innerHeight - h - GAP) } : up ? { bottom: innerHeight - a.top + GAP } : { top: a.bottom + GAP }),
        minWidth: width === "match" ? a.width : undefined,
        width: typeof width === "number" ? Math.min(width, innerWidth - 2 * GAP) : undefined,
        maxHeight: typeof width === "number" ? innerHeight - 2 * GAP : Math.max(160, up ? above : below),
        transformOrigin: `${align === "end" ? "right" : "left"} ${up ? "bottom" : "top"}`,
      });
    };
    place();
    const outside = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!box.current?.contains(t) && !anchor.current?.contains(t)) close.current();
    };
    addEventListener("resize", place);
    addEventListener("scroll", place, true);
    addEventListener("pointerdown", outside, true);
    return () => {
      removeEventListener("resize", place);
      removeEventListener("scroll", place, true);
      removeEventListener("pointerdown", outside, true);
    };
  }, [anchor, width, align]);

  return createPortal(<div ref={box} className={`popup ${className}`} style={at} {...rest}>{children}</div>, document.body);
}
