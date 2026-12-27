"use client";
import { useCallback, useState } from "react";
import { play } from "@/utils/sound";
import type { Response } from "@/utils/questions";
import type { MistakeReviewState } from "../hooks/useMistakeReview";
import type { Reveal, TakeQuestion } from "../types";
import QuestionCard from "./QuestionCard";

/** What was missed, asked again with the old answers hidden. */
export default function MistakeReview({ review, questions, numbers, reveals, showKeys, onNext, onBack }: {
  review: MistakeReviewState;
  /** In the order to show, after any search. */
  questions: TakeQuestion[];
  numbers: Map<string, number>;
  reveals: Record<string, Reveal>;
  showKeys?: boolean;
  /** After moving to another round, to scroll back up. */
  onNext: () => void;
  onBack: () => void;
}) {
  const { round, answer } = review;
  const [drafts, setDrafts] = useState<Record<string, Response>>({});
  const setDraft = useCallback((id: string, r: Response) => setDrafts((all) => ({ ...all, [id]: r })), []);
  const give = useCallback(
    (q: TakeQuestion, r: Response) => {
      play(answer(q, r) ? "success" : "error");
      setDrafts(({ [q.id]: _, ...rest }) => rest);
    },
    [answer],
  );
  if (!round) return <p className="panel mt-5 px-6 py-12 text-center text-ink-soft">No mistakes so far. Anything you miss will be asked again here.</p>;

  const given = round.ids.filter((id) => round.answers[id]);
  const cleared = given.filter((id) => round.answers[id]!.right).length;
  const missed = given.length - cleared;
  const shown = questions.filter((q) => round.ids.includes(q.id));
  const next = (go: () => void) => {
    setDrafts({});
    go();
    onNext();
  };
  return (
    <>
      <div className="mt-5 rounded-sheet bg-primary-tint px-5 py-4 sm:px-7 sm:py-5">
        <h2 className="text-xl">Mistakes, round {round.n}</h2>
        <p className="mt-1" aria-live="polite">{given.length} of {round.ids.length} answered, {cleared} cleared, {missed} missed again.</p>
        <p className="text-ink-soft">Your old answers are hidden. This doesn&apos;t change your score.</p>
      </div>
      {shown.length ? (
        <ol className="quiz-questions">
          {shown.map((q) => (
            <QuestionCard key={`${round.n}-${q.id}`} q={q} number={numbers.get(q.id)!} reveal={round.answers[q.id]} draft={drafts[q.id]} shownKey={showKeys && reveals[q.id] ? { answer: reveals[q.id]!.key, explanation: reveals[q.id]!.explanation } : undefined} onDraft={setDraft} onGive={give} />
          ))}
        </ol>
      ) : (
        <p className="panel mt-5 px-6 py-12 text-center text-ink-soft">No question matches your search.</p>
      )}
      {given.length === round.ids.length && (
        <div className="fade-in mt-6 flex flex-wrap items-center justify-between gap-4 rounded-sheet bg-sun p-5 sm:px-7">
          <p className="text-lg font-semibold">{missed ? `Round ${round.n} done. ${cleared} cleared, ${missed} to go.` : `All ${review.total} cleared.`}</p>
          <div className="flex flex-wrap gap-2">
            {missed ? (
              <button type="button" className="btn btn-primary" onClick={() => next(review.enter)}>Start round {round.n + 1}</button>
            ) : (
              <>
                <button type="button" className="btn btn-secondary" onClick={() => next(review.startAgain)}>Review again</button>
                <button type="button" className="btn btn-primary" onClick={onBack}>Back to all questions</button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
