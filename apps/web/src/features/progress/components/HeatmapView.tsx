"use client";
import { useEffect, useRef, useState } from "react";
import type { HeatmapCell } from "@/services/progressService";
import { formatDay, weekStart } from "@/utils/dates";

const LEVEL = ["bg-primary-tint", "bg-[color-mix(in_oklab,var(--primary)_35%,white)]", "bg-[color-mix(in_oklab,var(--primary)_68%,white)]", "bg-primary-deep"];
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** A year of study days in week columns. Pick a day to see what you did. */
export default function HeatmapView({ cells }: { cells: HeatmapCell[] }) {
  // start on a Monday so every row is one weekday
  const start = cells.findIndex((c) => weekStart(c.date) === c.date);
  const days = cells.slice(Math.max(0, start));
  const weeks = Array.from({ length: Math.ceil(days.length / 7) }, (_, i) => days.slice(i * 7, i * 7 + 7));
  const [picked, setPicked] = useState(days[days.length - 1]);
  const [today] = useState(days[days.length - 1].date);
  const scroller = useRef<HTMLDivElement>(null);
  const studied = days.filter((d) => d.count > 0).length;

  useEffect(() => {
    scroller.current?.scrollTo({ left: scroller.current.scrollWidth });
  }, []);

  const did = [picked.quizzes && plural(picked.quizzes, "quiz", "quizzes"), picked.cards && plural(picked.cards, "card"), picked.materials && `${plural(picked.materials, "file")} added`].filter(Boolean);
  const month = (w: HeatmapCell[]) => new Date(`${w[0].date}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });

  return (
    <section className="card p-5 sm:p-6" aria-labelledby="year">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 id="year" className="text-xl">Your year</h2>
        <p className="tnum text-ink-soft">{plural(studied, "day")} studied</p>
      </div>
      <div ref={scroller} className="no-scrollbar -mx-1 mt-4 overflow-x-auto px-1 pb-1">
        <div className="flex min-w-max gap-[3px] sm:gap-1 xl:min-w-0">
          {weeks.map((w, i) => (
            <div key={w[0].date} className="grid flex-1 content-start gap-[3px] sm:gap-1">
              <span aria-hidden className="h-5 w-0 whitespace-nowrap text-sm text-ink-soft">{(i === 0 ? weeks[1] && month(w) === month(weeks[1]) : month(w) !== month(weeks[i - 1])) && i < weeks.length - 1 ? month(w) : ""}</span>
              {w.map((d) => (
                <button
                  key={d.date}
                  type="button"
                  tabIndex={d.date === picked.date ? 0 : -1}
                  onClick={() => setPicked(d)}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setPicked(d)}
                  onKeyDown={(e) => {
                    const step = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }[e.key];
                    const next = step && days[days.indexOf(d) + step];
                    if (!next) return;
                    e.preventDefault();
                    setPicked(next);
                    scroller.current?.querySelector<HTMLElement>(`[data-day="${next.date}"]`)?.focus();
                  }}
                  data-day={d.date}
                  aria-label={`${formatDay(d.date)}, ${d.count ? `${d.count} things studied` : "no studying"}`}
                  className={`aspect-square w-3.5 rounded-[4px] xl:w-full ${LEVEL[d.level]} ${d.date === picked.date ? "outline-2 outline-offset-1 outline-ink" : ""}`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line pt-3.5">
        <p aria-live="polite"><span className="font-bold">{picked.date === today ? "Today" : formatDay(picked.date)}</span> <span className="text-ink-soft">{did.length ? did.join(", ") : "No studying"}</span></p>
        <p className="flex items-center gap-1.5 text-sm text-ink-soft" aria-hidden>Less {LEVEL.map((c) => <span key={c} className={`size-3.5 rounded-[4px] ${c}`} />)} More</p>
      </div>
    </section>
  );
}
