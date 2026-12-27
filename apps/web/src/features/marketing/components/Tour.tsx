"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { BooksIcon, CalendarDotsIcon, ChartBarIcon, CheckIcon, CrownSimpleIcon, FilePdfIcon, HouseIcon } from "@phosphor-icons/react";

const STEPS = [
  ["One chapter, start to finish", "Follow four files from your laptop to the top of the ranking."],
  ["Add your class files", "Slides, handouts, lab manuals. Any PDF up to 50 MB, pictures included."],
  ["Get flashcards", "Choose how many and how hard. Swipe right if you know it."],
  ["Take the quiz on the bus", "Open it on your phone. Every answer comes with an explanation."],
  ["See who's ahead", "Your first try counts toward the group ranking."],
] as const;
/** Where each step starts, as a share of the scroll. The lid opens before the first one. */
const STARTS = [0, 0.18, 0.38, 0.57, 0.79];
const HEADS = ["Cell Biology", "Files", "Flashcards", "Quiz", "Group ranking"];
const FILES = ["Lecture 6, Cell division.pdf", "Slides, Mitosis.pdf", "Lab manual, week 3.pdf", "Notes from Bea.pdf"];
const PHASES = ["Prophase", "Metaphase", "Anaphase", "Telophase"];
/** name, score, place when the bars land, place once your score is in */
const RANKS = [["Bea", 10, 0, 1], ["Paolo", 9, 1, 2], ["You", 11, 3, 0], ["Carl", 7, 2, 3]] as const;
const RIGHT = 2;
const PAPER = ["#ffcc33", "#ffb9a8", "#c9b6ff", "#ffffff"];
const RAIL = [HouseIcon, BooksIcon, CalendarDotsIcon, ChartBarIcon];

const css = (vars: Record<string, string | number>) => vars as React.CSSProperties;

/**
 * The laptop opens as you scroll. The same four tiles are files, then cards,
 * then the choices on your phone, then the bars of the ranking.
 */
export default function Tour() {
  const track = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [won, setWon] = useState(false);

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let open = 0;
    let frame = 0;
    const tick = () => {
      frame = 0;
      const box = track.current!.getBoundingClientRect();
      const room = box.height - stage.current!.parentElement!.offsetHeight;
      const p = Math.min(1, Math.max(0, (64 - box.top) / room));
      const goal = still ? 1 : Math.min(1, p / 0.16);
      open += (goal - open) * 0.16; // follow the scroll a little behind, so a wheel click still looks smooth
      if (Math.abs(goal - open) < 0.002) open = goal;
      stage.current!.style.setProperty("--open", open.toFixed(4));
      setStep(open < 0.97 ? 0 : STARTS.findLastIndex((s) => p >= s));
      if (open !== goal) frame = requestAnimationFrame(tick);
    };
    const wake = () => { frame ||= requestAnimationFrame(tick); };
    wake();
    addEventListener("scroll", wake, { passive: true });
    addEventListener("resize", wake);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", wake);
      removeEventListener("resize", wake);
    };
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setWon(step === 4), step === 4 ? 1000 : 0);
    return () => clearTimeout(t);
  }, [step]);

  return (
    <section id="how" ref={track} className="tour mx-2 mt-2 scroll-mt-16 text-white sm:mx-3 sm:mt-3">
      <noscript><style>{".tour{height:auto!important}.tour-stick{position:static!important;height:auto!important}.tour-steps li{position:static!important;opacity:1!important;margin-bottom:2rem}.tour-stage{display:none}"}</style></noscript>
      <div className="tour-stick">
        <ol className="tour-steps">
          {STEPS.map(([title, text], i) => (
            <li key={title} data-on={i === step || undefined} data-past={i < step || undefined}>
              <h2 className="text-3xl sm:text-5xl">{title}</h2>
              <p className="mx-auto mt-2 max-w-[58ch] text-base sm:mt-3 sm:text-lg">{text}</p>
            </li>
          ))}
        </ol>

        <div ref={stage} className="tour-stage" data-step={step} data-won={won || undefined} aria-hidden>
          <div className="lap">
            <div className="lap-body">
              <div className="lap-shadow" />
              <div className="lap-deck">
                <svg viewBox="0 0 560 190" preserveAspectRatio="none"><defs><pattern id="keys" width="40" height="38" patternUnits="userSpaceOnUse"><rect x="3" y="3" width="34" height="31" rx="6" /></pattern></defs><rect width="560" height="152" fill="url(#keys)" /><g><rect x="3" y="155" width="114" height="31" rx="6" /><rect x="123" y="155" width="314" height="31" rx="6" /><rect x="443" y="155" width="114" height="31" rx="6" /></g></svg>
                <i className="lap-pad" /><i className="lap-lip" />
              </div>
              <div className="lap-lid">
                <div className="lap-shell"><Image src="/mascot/logo-icon.webp" alt="" width={128} height={128} unoptimized /></div>
                <div className="lap-screen">
                  <div className="lap-app">
                    <div className="lap-rail"><Image src="/mascot/logo-icon.webp" alt="" width={64} height={64} unoptimized />{RAIL.map((Icon, i) => <span key={i} data-on={i === 1 || undefined}><Icon weight="fill" /></span>)}</div>
                    {HEADS.map((h, i) => <p key={h} data-on={i === step || undefined}>{h}</p>)}
                    {FILES.map((f, i) => <i key={f} className="lap-slot" style={css({ "--i": i })} />)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="fon">
            <div className="fon-app">
              <div className="fon-view" data-on={step < 4 || undefined}>
                <span className="fon-count"><b>6</b> of 12</span>
                <span className="fon-bar"><i /></span>
                <strong>When do sister chromatids pull apart?</strong>
                <span className="fon-next">Next</span>
              </div>
              <div className="fon-view fon-score" data-on={step === 4 || undefined}>
                <span className="fon-tick"><CheckIcon weight="bold" /></span>
                <b>11</b>
                <span>out of 12</span>
              </div>
            </div>
          </div>

          {FILES.map((file, i) => {
            const [name, score, before, after] = RANKS[i];
            return (
              <div key={file} className="tile" data-right={i === RIGHT || undefined} style={css({ "--i": i, "--col": i % 2, "--row": i >> 1, "--tilt": `${[-1.6, 1.8, 1.4, -1.8][i]}deg`, "--place": won ? after : before, "--share": i === RIGHT && !won ? 0.3 : score / 11 })}>
                <span data-on={step === 1 || undefined}><FilePdfIcon weight="fill" className="tile-pdf" />{file}</span>
                <span data-on={step === 2 || step === 3 || undefined} className="tile-word">{PHASES[i]}{i === RIGHT && <CheckIcon weight="bold" className="tile-check" />}</span>
                <span data-on={step === 4 || undefined} className="tile-rank">{name}{i === RIGHT && <CrownSimpleIcon weight="fill" className="tile-crown" />}<b>{i === RIGHT && !won ? "" : score}</b></span>
              </div>
            );
          })}

          {won && (
            <div className="burst">
              {Array.from({ length: 34 }, (_, i) => {
                const turn = (i / 34) * Math.PI * 2;
                const reach = 15 + ((i * 7) % 11) * 1.7;
                return <i key={i} style={css({ "--x": `${(Math.cos(turn) * reach * 1.35).toFixed(1)}em`, "--y": `${(Math.sin(turn) * reach - 9).toFixed(1)}em`, "--r": `${(i % 2 ? 1 : -1) * (180 + i * 23)}deg`, "--d": `${(i % 5) * 0.03}s`, background: PAPER[i % 4] })} />;
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
