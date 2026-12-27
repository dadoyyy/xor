"use client";
import { useEffect, useId, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { XIcon } from "@phosphor-icons/react";

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Every pop-up form uses this: it traps focus, closes on Escape and gives focus back.
 * A centred card on wide screens, a sheet from the bottom on phones. End the form with
 * a `dialog-actions` row.
 */
export default function Dialog({
  title,
  description,
  onClose,
  children,
  wide = false,
  art,
}: {
  title: string;
  description?: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
  art?: React.ReactNode;
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const el = box.current;
    if (el && !el.contains(document.activeElement)) (el.querySelector<HTMLElement>("[data-autofocus], input, textarea, select") ?? el).focus();
    const onKey = (e: KeyboardEvent) => {
      // Only the pop-up on top reacts.
      if ([...document.querySelectorAll('[role="dialog"]')].at(-1) !== el) return;
      if (e.key === "Escape") return close.current();
      if (e.key !== "Tab" || !el) return;
      const items = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.offsetParent);
      if (!items.length) return;
      const [first, last] = [items[0], items[items.length - 1]];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      before?.focus?.();
    };
  }, []);

  // However it closes, a lifeless copy plays the way out after the real one is gone.
  useLayoutEffect(() => {
    const el = root.current!;
    return () => {
      const ghost = el.cloneNode(true) as HTMLElement;
      queueMicrotask(() => {
        if (el.isConnected) return;
        ghost.inert = true;
        ghost.dataset.leaving = "";
        ghost.setAttribute("aria-hidden", "true");
        ghost.querySelectorAll("[id], [role], [name]").forEach((n) => ["id", "role", "name"].forEach((a) => n.removeAttribute(a)));
        document.body.append(ghost);
        setTimeout(() => ghost.remove(), 220);
      });
    };
  }, []);

  if (typeof document === "undefined") return null;
  return createPortal(
    <div ref={root} className="dialog">
      <div className="dialog-shade" onClick={onClose} aria-hidden />
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-t`}
        aria-describedby={description ? `${id}-d` : undefined}
        tabIndex={-1}
        className={`dialog-box ${wide ? "sm:max-w-3xl" : "sm:max-w-[30rem]"}`}
      >
        <header className="dialog-head">
          {art}
          <div className="min-w-0 flex-1 self-center">
            <h2 id={`${id}-t`} className="text-2xl font-semibold leading-tight">{title}</h2>
            {description && <p id={`${id}-d`} className="mt-1 text-[0.9375rem] text-ink-soft">{description}</p>}
          </div>
          <button type="button" className="dialog-close" onClick={onClose} aria-label="Close">
            <XIcon size={18} weight="bold" />
          </button>
        </header>
        <div className="dialog-body">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
