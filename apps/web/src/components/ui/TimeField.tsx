"use client";
import { useEffect, useRef, useState } from "react";
import { ClockIcon } from "@phosphor-icons/react";
import { formatTime } from "@/utils/dates";
import Popup from "./Popup";
import { trapTab } from "./trapTab";

const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);
/** The times schoolwork is usually due. */
const USUAL = ["08:00", "12:00", "17:00", "23:59"];
const two = (n: number) => String(n).padStart(2, "0");

/** Pick a time by pressing an hour and the minutes. `value` is HH:MM in 24 hours, or "". */
export default function TimeField({ id, value, onChange, disabled }: { id?: string; value: string; onChange: (value: string) => void; disabled?: boolean }) {
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [h, m] = value ? value.split(":").map(Number) : [null, null];
  const pm = h !== null && h >= 12;

  useEffect(() => {
    if (!open) return;
    const f = requestAnimationFrame(() => (panel.current?.querySelector<HTMLElement>('[aria-pressed="true"]') ?? panel.current?.querySelector("button"))?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(f);
  }, [open]);

  function close() {
    setOpen(false);
    button.current?.focus();
  }
  function hour(n: number) {
    // With no time yet, guess the half of the day when classes happen.
    const late = h === null ? n === 12 || n < 7 : pm;
    onChange(`${two((n % 12) + (late ? 12 : 0))}:${two(m ?? 0)}`);
  }
  const half = (late: boolean) => onChange(`${two(((h ?? 8) % 12) + (late ? 12 : 0))}:${two(m ?? 0)}`);

  const pill = (text: string, on: boolean, act: () => void, name?: string) => (
    <button key={text} type="button" aria-pressed={on} aria-label={name} className="time tnum" onClick={act}>{text}</button>
  );

  return (
    <>
      <button ref={button} id={id} type="button" disabled={disabled} aria-haspopup="dialog" aria-expanded={open} aria-label={`Time: ${formatTime(value) || "none"}`} className="input picker w-full" onClick={() => (open ? close() : setOpen(true))}>
        <ClockIcon size={20} weight="bold" aria-hidden className="shrink-0 text-primary" />
        <span className={`tnum min-w-0 flex-1 truncate ${value ? "" : "text-ink-soft"}`}>{formatTime(value) || "Any time"}</span>
      </button>
      {open && (
        <Popup anchor={button} onClose={() => setOpen(false)} align="end" width={324} className="!p-4" role="dialog" aria-label="Pick a time" onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); close(); } else trapTab(e); }}>
          <div ref={panel}>
            <div className="flex items-center justify-between gap-3">
              <p className="tnum pl-2 font-display text-2xl font-semibold" aria-live="polite">{formatTime(value) || "Any time"}</p>
              <div className="segmented" role="group" aria-label="Half of the day">
                <button type="button" className="segment" aria-pressed={h !== null && !pm} onClick={() => half(false)}>AM</button>
                <button type="button" className="segment" aria-pressed={pm} onClick={() => half(true)}>PM</button>
              </div>
            </div>
            <p className="mt-3 pl-2 text-sm font-semibold text-ink-soft">Hour</p>
            <div className="mt-1 grid grid-cols-6 gap-1">{HOURS.map((n) => pill(String(n), h !== null && h % 12 === n % 12, () => hour(n), `${n} o'clock`))}</div>
            <p className="mt-3 pl-2 text-sm font-semibold text-ink-soft">Minutes</p>
            <div className="mt-1 grid grid-cols-6 gap-1">{MINUTES.map((n) => pill(two(n), m === n, () => onChange(`${two(h ?? 8)}:${two(n)}`), `${n} minutes`))}</div>
            <p className="mt-3 pl-2 text-sm font-semibold text-ink-soft">Often due at</p>
            <div className="mt-1 grid grid-cols-2 gap-1.5">{USUAL.map((t) => <button key={t} type="button" className="btn btn-soft btn-sm tnum" onClick={() => { onChange(t); close(); }}>{formatTime(t)}</button>)}</div>
            <div className="mt-3 flex justify-end gap-1.5">
              {value && <button type="button" className="btn btn-ghost btn-sm" onClick={() => { onChange(""); close(); }}>No time</button>}
              <button type="button" className="btn btn-primary btn-sm" onClick={close}>Done</button>
            </div>
          </div>
        </Popup>
      )}
    </>
  );
}
