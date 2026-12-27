"use client";
import { useState } from "react";
import { ArrowCounterClockwiseIcon, CheckIcon, EyeIcon, EyeSlashIcon, MagnifyingGlassIcon, ShuffleIcon, SlidersHorizontalIcon, TimerIcon, XIcon } from "@phosphor-icons/react";
import { qtypeLabel } from "@/utils/questions";
import type { TakeQuestion } from "../types";

/** Stays at the top while the questions scroll: progress, score, filters and tools. */
export default function QuizBar(p: {
  questions: TakeQuestion[];
  answered: number;
  right: number;
  wrong: number;
  /** Still to clear in the Mistakes tab. */
  mistakes: number;
  remaining: number | null;
  filter: string;
  onFilter: (id: string) => void;
  search: string;
  onSearch: (text: string) => void;
  shuffled: boolean;
  onShuffle: () => void;
  /** Null on a ranked try. */
  practice: { showing: boolean; busy: boolean; onShow: () => void; onReset: () => void } | null;
  finishing: boolean;
  onFinish: () => void;
}) {
  const [tools, setTools] = useState(false); // phones only; always open on wider screens
  const total = p.questions.length;
  const types = [...new Set(p.questions.map((q) => q.qtype))];
  const filters = [
    { id: "all", label: "All", n: total },
    { id: "mistakes", label: "Mistakes", n: p.mistakes },
    ...(types.length > 1 ? types.map((t) => ({ id: t, label: qtypeLabel(t), n: p.questions.filter((q) => q.qtype === t).length })) : []),
  ];
  const sec = p.remaining == null ? 0 : Math.floor(p.remaining / 1000);
  const last = p.remaining != null && p.remaining < 60_000;

  return (
    <div className="quiz-bar">
      <div className="flex items-center gap-2 max-sm:flex-wrap sm:gap-4">
        <p className="shrink-0 font-semibold max-sm:mr-auto"><span className="sr-only">Answered: </span>{p.answered}/{total}<span className="ml-1.5 font-medium text-ink-soft max-sm:hidden">{Math.round((p.answered / total) * 100)}%</span></p>
        <span className="quiz-progress" aria-hidden><span style={{ transform: `scaleX(${p.answered / total})` }} /></span>
        <span className="quiz-count bg-mint-tint text-mint"><CheckIcon size={15} weight="bold" aria-hidden /><span className="sr-only">Right: </span>{p.right}</span>
        <span className="quiz-count bg-coral-tint text-coral"><XIcon size={15} weight="bold" aria-hidden /><span className="sr-only">Wrong: </span>{p.wrong}</span>
        {p.remaining != null && (
          <span role="timer" aria-live={last ? "assertive" : "off"} className={`quiz-count tnum ${last ? "bg-coral text-white" : "bg-sun"}`}><TimerIcon size={16} weight="bold" aria-hidden className="max-sm:hidden" />{Math.floor(sec / 60)}:{String(sec % 60).padStart(2, "0")}</span>
        )}
        <button type="button" className="btn btn-primary btn-sm shrink-0" disabled={p.finishing} onClick={p.onFinish}><span>Finish<span className="max-sm:hidden"> quiz</span></span></button>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <div className="quiz-filters" role="group" aria-label="Show">
          {filters.map((f) => (
            <button key={f.id} type="button" className="quiz-filter" aria-pressed={p.filter === f.id} onClick={() => p.onFilter(f.id)}>{f.label} <span>{f.n}</span></button>
          ))}
        </div>
        <button type="button" className="quiz-tool md:hidden" aria-expanded={tools} aria-controls="quiz-tools" aria-label="Search and tools" onClick={() => setTools(!tools)}><SlidersHorizontalIcon size={20} weight="bold" aria-hidden /></button>
      </div>

      <div id="quiz-tools" className={`mt-3 items-center gap-2 max-md:flex-wrap md:flex ${tools ? "flex" : "hidden"}`}>
        <label className="quiz-search">
          <MagnifyingGlassIcon size={18} weight="bold" aria-hidden />
          <input type="search" value={p.search} onChange={(e) => p.onSearch(e.target.value)} placeholder="Search questions" aria-label="Search questions" />
        </label>
        <button type="button" className="quiz-tool" aria-pressed={p.shuffled} onClick={p.onShuffle}><ShuffleIcon size={18} weight="bold" aria-hidden /> {p.shuffled ? "Shuffled" : "Shuffle"}</button>
        {p.practice && (
          <>
            <button type="button" className="quiz-tool" aria-pressed={p.practice.showing} disabled={p.practice.busy} onClick={p.practice.onShow}>{p.practice.showing ? <EyeSlashIcon size={18} weight="bold" aria-hidden /> : <EyeIcon size={18} weight="bold" aria-hidden />} {p.practice.showing ? "Hide answers" : "Show answers"}</button>
            <button type="button" className="quiz-tool" disabled={p.practice.busy} onClick={p.practice.onReset}><ArrowCounterClockwiseIcon size={18} weight="bold" aria-hidden /> Start over</button>
          </>
        )}
      </div>
    </div>
  );
}
