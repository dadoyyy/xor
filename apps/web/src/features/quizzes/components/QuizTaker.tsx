"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { noteChange } from "@/lib/copyAge";
import { play } from "@/utils/sound";
import CorgiLoader from "@/components/mascot/CorgiLoader";
import { useFeedback } from "@/components/ui/Feedback";
import { emitStreakUpdate } from "@/components/layout/StreakBadge";
import { gradeAnswer, hasAnswer, isOpenQuestion } from "@/utils/gradeAnswer";
import type { Response } from "@/utils/questions";
import { useMistakeReview } from "../hooks/useMistakeReview";
import { checkAnswer, clearAnswers, submitQuizAttempt, warmUp } from "../services/quizService";
import type { Keys, Reveal, TakeQuestion } from "../types";
import MistakeReview from "./MistakeReview";
import QuestionCard from "./QuestionCard";
import QuizBar from "./QuizBar";

type ById<T> = Record<string, T>;

/**
 * Answer a question and it shows right away if it was right. Everything is on one page,
 * with the progress, filters and tools staying at the top.
 *
 * On a ranked try an answer is final once given (the server keeps the first one).
 * Practice can also show all answers and start over. Mistakes can always be asked again.
 */
export default function QuizTaker(props: {
  roomId: string;
  quizId: string;
  attemptId: string;
  title: string;
  ranked: boolean;
  startedAt: string;
  serverNow: string;
  timeLimitMinutes: number | null;
  questions: TakeQuestion[];
  revealed: ById<Reveal>;
  /** Practice only. Null on a ranked try, where answers must not reach the browser early. */
  keys: Keys | null;
}) {
  const { roomId, quizId, attemptId, questions, timeLimitMinutes, ranked, keys } = props;
  const router = useRouter();
  const { confirm, toast } = useFeedback();
  const root = useRef<HTMLDivElement>(null);

  // ---- answers: given ones are on the server, unfinished typing stays on this device
  const [revealed, setRevealed] = useState(props.revealed);
  const [checking, setChecking] = useState<ById<Response>>({});
  const storageKey = `xor-attempt-${attemptId}`;
  const [drafts, setDrafts] = useState<ById<Response>>({});
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) setDrafts(JSON.parse(raw));
    } catch {}
  }, [storageKey]);
  const setDraft = useCallback(
    (id: string, r: Response | null) =>
      setDrafts(({ [id]: _, ...rest }) => {
        const next = r ? { ...rest, [id]: r } : rest;
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {}
        return next;
      }),
    [storageKey],
  );

  /** Saves in the background, so finishing and starting over can wait for them. */
  const saving = useRef(new Map<string, Promise<unknown>>());
  const settled = () => Promise.allSettled(saving.current.values());
  const give = useCallback(
    async (q: TakeQuestion, response: Response) => {
      if (saving.current.has(q.id) || !hasAnswer(response)) return;
      const show = (reveal: Reveal) => {
        play(reveal.right ? "success" : "error");
        setRevealed((all) => ({ ...all, [q.id]: reveal }));
      };
      // Practice has the answers here already. A ranked try has to ask the server.
      const key = keys?.[q.id];
      if (key) show({ response, ...gradeAnswer(q.qtype, key.answer, response, Number(q.points))!, key: key.answer, explanation: key.explanation });
      else setChecking((all) => ({ ...all, [q.id]: response }));
      const save = checkAnswer(attemptId, q.id, response);
      saving.current.set(q.id, save);
      try {
        const reveal = await save;
        if (!key) show(reveal);
        setDraft(q.id, null);
      } catch (e) {
        if (key) setRevealed(({ [q.id]: _, ...rest }) => rest);
        toast({ kind: "error", title: "That answer wasn't saved", body: e instanceof Error ? e.message : undefined });
      } finally {
        saving.current.delete(q.id);
        if (!key) setChecking(({ [q.id]: _, ...rest }) => rest);
      }
    },
    [attemptId, keys, setDraft, toast],
  );
  useEffect(() => warmUp(attemptId), [attemptId]);

  // ---- what is shown: a filter, a search and an order
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [order, setOrder] = useState<string[] | null>(null);
  const [showKeys, setShowKeys] = useState(false);
  const [working, setWorking] = useState(false);

  const numbers = useMemo(() => new Map(questions.map((q, k) => [q.id, k + 1])), [questions]);
  const review = useMistakeReview(attemptId, questions, revealed);
  const wrong = Object.values(revealed).filter((r) => !r.right).length;
  const right = Object.values(revealed).filter((r) => r.right).length;
  const isDone = useCallback((q: TakeQuestion) => !!revealed[q.id] || hasAnswer(drafts[q.id]), [drafts, revealed]);
  const answered = questions.filter(isDone).length;

  const shown = useMemo(() => {
    const byId = new Map(questions.map((q) => [q.id, q]));
    const words = search.trim().toLowerCase();
    return (order ? order.map((id) => byId.get(id)!) : questions).filter((q) => {
      if (filter !== "all" && filter !== "mistakes" && q.qtype !== filter) return false;
      if (!words) return true;
      const text = [q.prompt, ...(q.choices?.options ?? []), ...(q.choices?.left ?? []), ...(q.choices?.right ?? []), (filter !== "mistakes" && revealed[q.id]?.explanation) || ""];
      return text.some((t) => t.toLowerCase().includes(words)) || words === String(numbers.get(q.id));
    });
  }, [filter, numbers, order, questions, revealed, search]);

  const toTop = () => root.current?.closest("[data-scroll]")?.scrollTo({ top: 0 });
  const pickFilter = (id: string) => {
    setFilter(id);
    if (id === "mistakes") review.enter();
    // Only go back up when the list is already past its start.
    if ((root.current?.getBoundingClientRect().top ?? 0) < 0) toTop();
  };

  function shuffle() {
    if (order) return setOrder(null);
    const ids = questions.map((q) => q.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    }
    setOrder(ids);
    toTop();
  }

  const [startedAt, setStartedAt] = useState(props.startedAt);
  const startOver = async () => {
    if (!(await confirm({ title: "Start this practice over?", body: "All answers in this try are cleared.", confirmLabel: "Start over" }))) return;
    setWorking(true);
    try {
      await settled();
      setStartedAt((await clearAnswers(attemptId)).startedAt);
      setRevealed({});
      setDrafts({});
      review.reset();
      try {
        localStorage.removeItem(storageKey);
      } catch {}
      setShowKeys(false);
      setFilter("all");
      toTop();
    } catch (e) {
      toast({ kind: "error", title: "It couldn't start over", body: e instanceof Error ? e.message : undefined });
    } finally {
      setWorking(false);
    }
  };

  // ---- timer, corrected for the difference between this device's clock and the server's
  const [skew] = useState(() => Date.now() - new Date(props.serverNow).getTime());
  const deadline = timeLimitMinutes ? new Date(startedAt).getTime() + skew + timeLimitMinutes * 60_000 : null;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!deadline) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [deadline]);
  const remaining = deadline ? Math.max(0, deadline - now) : null;

  // a heads-up at 1 minute left, then a tick in each of the last 10 seconds
  const lastSec = useRef<number | null>(null);
  useEffect(() => {
    if (remaining == null) return;
    const sec = Math.ceil(remaining / 1000);
    if (lastSec.current === sec) return;
    const prev = lastSec.current;
    lastSec.current = sec;
    if (prev == null) return; // don't beep on page load
    if (sec === 60) play("warn");
    else if (sec <= 10 && sec > 0) play("tick");
  }, [remaining]);

  // ---- finish
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submittedRef = useRef(false);
  const goTo = useCallback((id: string) => {
    setFilter("all");
    setSearch("");
    requestAnimationFrame(() => {
      const card = root.current?.querySelector<HTMLElement>(`[data-question="${id}"]`);
      card?.scrollIntoView({ block: "start" });
      card?.focus({ preventScroll: true });
    });
  }, []);

  const finish = useCallback(
    async (auto = false) => {
      if (submittedRef.current) return;
      const open = questions.filter((q) => !isDone(q));
      if (!auto && open.length) {
        const ok = await confirm({
          title: `${open.length} question${open.length > 1 ? "s" : ""} unanswered`,
          body: ranked ? "They get 0 points, and this score goes on the ranking. You can't take it back." : "They get 0 points. Finish anyway?",
          confirmLabel: "Finish quiz",
          cancelLabel: "Keep answering",
        });
        if (!ok) return goTo(open[0]!.id);
      }
      submittedRef.current = true;
      play("submit");
      setSubmitting(true);
      setError(null);
      try {
        await settled();
        // Checked answers are on the server. Practice sends them too, in case one couldn't be saved.
        const given = keys ? Object.fromEntries(Object.entries(revealed).map(([id, a]) => [id, a.response as Response])) : {};
        const res = await submitQuizAttempt(attemptId, { ...drafts, ...given });
        if (res?.streak) emitStreakUpdate(res.streak);
        try {
          localStorage.removeItem(storageKey);
        } catch {}
        router.replace(`/subjects/${roomId}/quizzes/${quizId}/results/${attemptId}`);
        noteChange();
      } catch (e) {
        submittedRef.current = false;
        setSubmitting(false);
        setError(e instanceof Error ? e.message : "Couldn't finish the quiz.");
      }
    },
    [attemptId, confirm, drafts, goTo, isDone, keys, questions, quizId, ranked, revealed, roomId, router, storageKey],
  );
  useEffect(() => {
    if (remaining === 0) finish(true);
  }, [remaining, finish]);

  // Only what the AI still has to read takes time. Everything else already has its points.
  const needsAI = questions.some((q) => (revealed[q.id] ? !revealed[q.id]!.final : hasAnswer(drafts[q.id])));
  if (submitting && needsAI)
    return (
      <div className="flex min-h-[50dvh] flex-col items-center justify-center px-6 py-12 text-center">
        <CorgiLoader variant="grading" size={140} />
        <p className="mt-3 text-sm text-ink-soft">Written answers get AI feedback, so this can take a little while.</p>
      </div>
    );
  if (!questions.length) return <p>This quiz has no questions.</p>;

  return (
    <div ref={root} className="quiz-sheet">
      <header>
        <h1 className="text-2xl leading-tight sm:text-3xl">{props.title}</h1>
        <p className="mt-1.5 text-ink-soft">{ranked ? "This try counts on the ranking, so your first answer is final." : "Practice. Your rank stays the same, and you can try again."}</p>
      </header>

      <QuizBar
        questions={questions}
        answered={answered}
        right={right}
        wrong={wrong}
        mistakes={review.left}
        remaining={remaining}
        filter={filter}
        onFilter={pickFilter}
        search={search}
        onSearch={setSearch}
        shuffled={!!order}
        onShuffle={shuffle}
        practice={ranked ? null : { showing: showKeys, busy: working, onShow: () => setShowKeys(!showKeys), onReset: startOver }}
        finishing={submitting}
        onFinish={() => finish(false)}
      />

      {error && <p role="alert" className="notice notice-error mt-4">{error} Your answers are still here.</p>}

      {filter === "mistakes" ? (
        <MistakeReview review={review} questions={shown} numbers={numbers} reveals={revealed} showKeys={showKeys} onNext={toTop} onBack={() => pickFilter("all")} />
      ) : shown.length ? (
        <ol className="quiz-questions">
          {shown.map((q) => (
            <QuestionCard
              key={q.id}
              q={q}
              number={numbers.get(q.id)!}
              reveal={revealed[q.id]}
              checking={checking[q.id]}
              draft={drafts[q.id]}
              shownKey={showKeys ? keys?.[q.id] : undefined}
              onDraft={setDraft}
              onGive={give}
            />
          ))}
        </ol>
      ) : (
        <p className="panel mt-5 px-6 py-12 text-center text-ink-soft">
          No question matches your search.
        </p>
      )}

      {answered === questions.length && filter === "all" && !search && !isOpenEnded(questions, revealed) && (
        <div className="fade-in mt-6 flex flex-wrap items-center justify-between gap-4 rounded-sheet bg-sun p-5 sm:px-7">
          <p className="text-lg font-semibold">That was the last one. {right} of {questions.length} right.</p>
          <button type="button" className="btn btn-primary" disabled={submitting} onClick={() => finish(false)}>Finish quiz</button>
        </div>
      )}
    </div>
  );
}

/** Some answers are only graded at the end, so the count isn't known yet. */
const isOpenEnded = (questions: TakeQuestion[], revealed: ById<Reveal>) => questions.some((q) => isOpenQuestion(q.qtype) || !revealed[q.id]);
