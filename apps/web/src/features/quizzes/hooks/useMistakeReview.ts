"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { gradeAnswer, isOpenQuestion } from "@/utils/gradeAnswer";
import type { Response } from "@/utils/questions";
import type { Reveal, TakeQuestion } from "../types";

type ById<T> = Record<string, T>;
type Round = { n: number; ids: string[]; answers: ById<Reveal> };
type Saved = { round: Round | null; cleared: string[] };
const EMPTY: Saved = { round: null, cleared: [] };

/**
 * The missed questions as a small quiz of their own, in rounds: each round asks what is still
 * wrong, until everything is cleared. It runs on this device only and never changes the score.
 * The student has already seen these answers, so checking them needs no server.
 */
export function useMistakeReview(reviewId: string, questions: TakeQuestion[], reveals: ById<Reveal>) {
  const storageKey = `xor-review-${reviewId}`;
  const [saved, setSaved] = useState<Saved>(EMPTY);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) setSaved(JSON.parse(raw));
    } catch {}
  }, [storageKey]);
  const update = useCallback(
    (change: (s: Saved) => Saved) =>
      setSaved((s) => {
        const next = change(s);
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {}
        return next;
      }),
    [storageKey],
  );

  // Essays and scenarios need the AI to grade them, so they can't be asked again here.
  const mistakes = useMemo(() => questions.filter((q) => reveals[q.id] && !reveals[q.id]!.right && !isOpenQuestion(q.qtype)).map((q) => q.id), [questions, reveals]);
  const left = useMemo(() => mistakes.filter((id) => !saved.cleared.includes(id)), [mistakes, saved.cleared]);

  /** Goes on with the round, plus anything missed since. A finished round makes way for the next one. */
  const enter = useCallback(
    () =>
      update((s) => {
        const open = mistakes.filter((id) => !s.cleared.includes(id));
        if (s.round?.ids.some((id) => !s.round!.answers[id])) return { ...s, round: { ...s.round, ids: [...new Set([...s.round.ids, ...open])] } };
        return open.length ? { ...s, round: { n: (s.round?.n ?? 0) + 1, ids: open, answers: {} } } : s;
      }),
    [mistakes, update],
  );
  const startAgain = useCallback(() => update(() => ({ cleared: [], round: { n: 1, ids: mistakes, answers: {} } })), [mistakes, update]);
  const reset = useCallback(() => update(() => EMPTY), [update]);

  const answer = useCallback(
    (q: TakeQuestion, response: Response): boolean => {
      const first = reveals[q.id]!;
      const grade = gradeAnswer(q.qtype, first.key, response, Number(q.points))!;
      const reveal: Reveal = { ...first, ...grade, final: true, response };
      update((s) => (s.round ? { cleared: grade.right ? [...s.cleared, q.id] : s.cleared, round: { ...s.round, answers: { ...s.round.answers, [q.id]: reveal } } } : s));
      return grade.right;
    },
    [reveals, update],
  );

  return { round: saved.round, total: mistakes.length, left: left.length, enter, startAgain, reset, answer };
}

export type MistakeReviewState = ReturnType<typeof useMistakeReview>;
