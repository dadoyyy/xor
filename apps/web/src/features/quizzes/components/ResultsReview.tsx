"use client";
import { useMemo, useState } from "react";
import { useMistakeReview } from "../hooks/useMistakeReview";
import type { Reveal, TakeQuestion } from "../types";
import MistakeReview from "./MistakeReview";

/** After a quiz: every answer to read, or only the mistakes to answer again. */
export default function ResultsReview({ attemptId, questions, reveals, children }: { attemptId: string; questions: TakeQuestion[]; reveals: Record<string, Reveal>; children: React.ReactNode }) {
  const review = useMistakeReview(`${attemptId}-results`, questions, reveals);
  const [tab, setTab] = useState<"all" | "mistakes">("all");
  const numbers = useMemo(() => new Map(questions.map((q, k) => [q.id, k + 1])), [questions]);
  const open = (to: "all" | "mistakes") => {
    if (to === "mistakes") review.enter();
    setTab(to);
  };
  const toTop = () => document.getElementById("answers")?.scrollIntoView({ block: "start" });
  return (
    <section id="answers" className="mt-8 scroll-mt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl">{tab === "all" ? "Go over your answers" : "Try your mistakes again"}</h2>
        {review.total > 0 && (
          <div className="flex gap-1.5" role="group" aria-label="Show">
            <button type="button" className="quiz-filter" aria-pressed={tab === "all"} onClick={() => open("all")}>All <span>{questions.length}</span></button>
            <button type="button" className="quiz-filter" aria-pressed={tab === "mistakes"} onClick={() => open("mistakes")}>Mistakes <span>{review.left}</span></button>
          </div>
        )}
      </div>
      {tab === "all" ? children : <MistakeReview review={review} questions={questions} numbers={numbers} reveals={reveals} onNext={toTop} onBack={() => { setTab("all"); toTop(); }} />}
    </section>
  );
}
