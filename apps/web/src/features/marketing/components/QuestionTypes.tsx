"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowRightIcon, CheckIcon } from "@phosphor-icons/react";
import PeekingCorgi from "./PeekingCorgi";

type Sample = { name: string; ask: string; tone: string; choices?: string[]; right?: number; lines?: string[]; pairs?: [string, string][]; feedback?: string };

const TYPES: Sample[] = [
  { name: "Multiple choice", tone: "bg-sun", ask: "Which gas do plants take in?", choices: ["Oxygen", "Carbon dioxide", "Nitrogen"], right: 1 },
  { name: "True or false", tone: "bg-[#c9b6ff]", ask: "Red blood cells carry oxygen.", choices: ["True", "False"], right: 0 },
  { name: "Identification", tone: "bg-[#ffb9a8]", ask: "He wrote El Filibusterismo.", lines: ["José Rizal"] },
  { name: "Fill in the blank", tone: "bg-primary", ask: "At sea level, water boils at ____ °C.", lines: ["100"] },
  { name: "Enumeration", tone: "bg-sun", ask: "Name the three branches of government.", lines: ["Executive", "Legislative", "Judicial"] },
  { name: "Matching", tone: "bg-[#c9b6ff]", ask: "Match each symbol to its element.", pairs: [["Na", "Sodium"], ["K", "Potassium"], ["Fe", "Iron"]] },
  { name: "Scenario", tone: "bg-[#ffb9a8]", ask: "Your survey only asked your own friends. What's wrong with the sample?", lines: ["It's biased. Friends often think alike."], feedback: "Correct. Add how you would choose people instead." },
  { name: "Essay", tone: "bg-primary", ask: "Why did the galleon trade end?", lines: ["Mexico's war for independence cut the route."], feedback: "8 out of 10. Good cause. Add the year it ended, 1815." },
];
const order = (i: number) => ({ "--i": i }) as React.CSSProperties;

function Paper({ ask, choices, right, lines, pairs, feedback }: Sample) {
  return (
    <>
      <p className="font-display text-xl font-semibold leading-snug sm:text-2xl">{ask}</p>
      <ul className="mt-5 grid gap-2.5 text-lg">
        {choices?.map((c, i) => (
          <li key={c} className={`flex min-h-12 items-center justify-between rounded-control border px-4 ${i === right ? "qt-right border-primary bg-primary font-semibold text-white" : "border-line"}`}>{c}{i === right && <CheckIcon size={20} weight="bold" />}</li>
        ))}
        {lines?.map((l, i) => <li key={l} className="border-b-2 border-line pb-2 font-medium text-primary-deep"><span className="qt-write inline-block" style={order(i)}>{l}</span></li>)}
        {pairs?.map(([a, b], i) => (
          <li key={a} className="grid grid-cols-[4rem_2rem_1fr] items-center gap-2"><span className="grid h-12 place-items-center rounded-control bg-sun font-semibold">{a}</span><ArrowRightIcon size={24} weight="bold" className="qt-link" style={order(i)} /><span className="qt-match flex h-12 items-center rounded-control bg-primary-tint px-4 font-semibold" style={order(i)}>{b}</span></li>
        ))}
      </ul>
      {feedback && <p className="pop mt-5 rounded-control bg-sun-tint px-4 py-3" style={{ animationDelay: "1.2s" }}>{feedback}</p>}
    </>
  );
}

/** Shows each kind once when it scrolls in, then stays put. Touching anything hands over control. */
export default function QuestionTypes({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [{ on, last }, setPage] = useState<{ on: number; last: number | null }>({ on: 0, last: null });
  const [play, setPlay] = useState<"wait" | "run" | "done">("wait");
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => {
      setSeen(e.isIntersecting);
      if (e.isIntersecting) setPlay((p) => (p === "wait" ? "run" : p));
    }, { threshold: 0.45 });
    io.observe(root.current!);
    return () => io.disconnect();
  }, []);

  const show = (i: number) => setPage((p) => (p.on === i ? p : { on: i, last: p.on }));

  return (
    <div ref={root} className="qt grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-center lg:gap-14" data-paused={!seen || undefined}>
      <div>
        {children}
        <div className="mt-8 flex flex-wrap content-start gap-2 lg:gap-2.5" role="group" aria-label="Kinds of questions">
          {TYPES.map((t, i) => (
            <button key={t.name} type="button" aria-pressed={i === on} onClick={() => { setPlay("done"); show(i); }} className={`btn btn-lg !px-5 ${i === on ? "btn-primary" : "btn-soft !text-ink"}`}>
              {t.name}
              {i === on && play === "run" && <span aria-hidden className="qt-time" onAnimationEnd={() => (on === TYPES.length - 1 ? setPlay("done") : show(on + 1))} />}
            </button>
          ))}
        </div>
      </div>
      <div className={`qt-desk relative flex min-h-[29rem] items-center overflow-hidden rounded-sheet px-4 pb-8 pt-28 sm:px-12 ${TYPES[last ?? on].tone}`} aria-live={play === "run" ? "off" : "polite"}>
        <span key={`tone-${on}`} aria-hidden className={`absolute inset-0 ${last === null ? "" : "qt-wash"} ${TYPES[on].tone}`} />
        <div className="relative w-full">
          <span aria-hidden className="qt-sheet rotate-[4deg]" /><span aria-hidden className="qt-sheet rotate-[-2.5deg]" />
          <PeekingCorgi key={`corgi-${on}`} shy className={`right-[8%] w-28 sm:w-36 ${last === null ? "" : "pk-again"}`} />
          <div key={on} className={`relative z-10 rounded-card bg-surface p-5 sm:p-7 ${last === null ? "" : "qt-in"}`}><Paper {...TYPES[on]} /></div>
          {last !== null && <div key={`last-${on}`} aria-hidden className="qt-out rounded-card bg-surface p-5 sm:p-7"><Paper {...TYPES[last]} /></div>}
        </div>
      </div>
    </div>
  );
}
