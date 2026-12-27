"use client";
import { useEffect, useRef, useState } from "react";
import { CalendarBlankIcon, CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { addDays, dayIn, daysBetween, formatDay, weekStart } from "@/utils/dates";
import Popup from "./Popup";
import { trapTab } from "./trapTab";

const shift = (month: string, n: number) => {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
};
const hereToday = () => dayIn(Intl.DateTimeFormat().resolvedOptions().timeZone);

/** Pick a day from a small month. `value` is YYYY-MM-DD, or "" for no date. */
export default function DateField({ id, value, onChange, disabled }: { id?: string; value: string; onChange: (value: string) => void; disabled?: boolean }) {
  const button = useRef<HTMLButtonElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [today, setToday] = useState("");
  const [focus, setFocus] = useState("");
  const move = useRef(false);

  function show() {
    const t = hereToday();
    setToday(t);
    setFocus(value || t);
    move.current = true;
    setOpen(true);
  }
  function close() {
    setOpen(false);
    button.current?.focus();
  }
  function choose(day: string) {
    onChange(day);
    close();
  }
  useEffect(() => {
    if (!open || !move.current) return;
    move.current = false;
    // The panel is placed first, so focusing never scrolls the page.
    const f = requestAnimationFrame(() => grid.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(f);
  }, [open, focus]);

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      e.stopPropagation();
      return close();
    }
    if (trapTab(e)) return;
    if (!grid.current?.contains(e.target as Node)) return;
    const month = (n: number) => {
      const to = shift(focus.slice(0, 7), n);
      const last = Number(addDays(`${shift(to, 1)}-01`, -1).slice(8));
      return `${to}-${String(Math.min(Number(focus.slice(8)), last)).padStart(2, "0")}`;
    };
    const to = { ArrowLeft: () => addDays(focus, -1), ArrowRight: () => addDays(focus, 1), ArrowUp: () => addDays(focus, -7), ArrowDown: () => addDays(focus, 7), PageUp: () => month(-1), PageDown: () => month(1), Home: () => weekStart(focus), End: () => addDays(weekStart(focus), 6) }[e.key];
    if (!to) return;
    e.preventDefault();
    move.current = true;
    setFocus(to());
  }

  const month = focus.slice(0, 7);
  const first = month && weekStart(`${month}-01`);
  const rows = month ? Math.ceil((daysBetween(first, `${shift(month, 1)}-01`)) / 7) : 0;
  const turn = (n: number) => setFocus(`${shift(month, n)}-01`);

  return (
    <>
      <button ref={button} id={id} type="button" disabled={disabled} aria-haspopup="dialog" aria-expanded={open} aria-label={`Date: ${value ? formatDay(value, { weekday: "long", month: "long", day: "numeric", year: "numeric" }) : "none"}`} className="input picker w-full" onClick={() => (open ? close() : show())}>
        <CalendarBlankIcon size={20} weight="bold" aria-hidden className="shrink-0 text-primary" />
        <span className={`min-w-0 flex-1 truncate ${value ? "" : "text-ink-soft"}`}>{value ? formatDay(value, { weekday: "short", month: "short", day: "numeric" }) : "Pick a day"}</span>
      </button>
      {open && (
        <Popup anchor={button} onClose={() => setOpen(false)} width={324} className="!p-4" role="dialog" aria-label="Pick a day" onKeyDown={onKey}>
          <div className="flex items-center justify-between">
            <p className="pl-2 font-display text-lg font-semibold" aria-live="polite">{formatDay(`${month}-01`, { month: "long", year: "numeric" })}</p>
            <span className="flex">
              <button type="button" className="icon-btn" aria-label="Previous month" onClick={() => turn(-1)}><CaretLeftIcon size={18} weight="bold" /></button>
              <button type="button" className="icon-btn" aria-label="Next month" onClick={() => turn(1)}><CaretRightIcon size={18} weight="bold" /></button>
            </span>
          </div>
          <div ref={grid} role="grid" aria-label={formatDay(`${month}-01`, { month: "long", year: "numeric" })} className="mt-2">
            <div role="row" className="grid grid-cols-7 text-center text-[0.8125rem] font-semibold text-ink-soft">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d} role="columnheader" aria-label={d} className="py-1.5">{d[0]}</span>)}
            </div>
            {Array.from({ length: rows }, (_, r) => (
              <div key={r} role="row" className="grid grid-cols-7 justify-items-center">
                {Array.from({ length: 7 }, (_, c) => {
                  const day = addDays(first, r * 7 + c);
                  return (
                    <button key={day} type="button" role="gridcell" tabIndex={day === focus ? 0 : -1} aria-selected={day === value} aria-current={day === today ? "date" : undefined} aria-label={formatDay(day, { weekday: "long", month: "long", day: "numeric" })} className="day tnum" data-out={day.slice(0, 7) !== month || undefined} onClick={() => choose(day)}>
                      {Number(day.slice(8))}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-1.5">
            <button type="button" className="btn btn-soft btn-sm flex-1" onClick={() => choose(today)}>Today</button>
            <button type="button" className="btn btn-soft btn-sm flex-1" onClick={() => choose(addDays(today, 1))}>Tomorrow</button>
            {value && <button type="button" className="btn btn-ghost btn-sm" onClick={() => choose("")}>No date</button>}
          </div>
        </Popup>
      )}
    </>
  );
}
