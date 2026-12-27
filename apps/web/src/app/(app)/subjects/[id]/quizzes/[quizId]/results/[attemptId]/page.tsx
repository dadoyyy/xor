import {
  formatScore,
  GradingWatch,
  ResultsReview,
  ResultSound,
  showKey,
  showResponse,
  StartQuizButton,
  type Choices,
  type Resp,
  type Reveal,
  type TakeQuestion,
} from "@/features/quizzes";
import Link from "next/link";
import { redirect } from "next/navigation";
import { keyOf } from "@/services/attemptService";
import { requireRoom } from "@/services/authService";
import { createAdmin } from "@/lib/supabase/server";
import Image from "next/image";
import BackLink from "@/components/ui/BackLink";
import { hasAnswer } from "@/utils/gradeAnswer";
import { qtypeLabel, type AnswerKey } from "@/utils/questions";
import { Check, CircleDashed, Minus, X } from "lucide-react";

export const metadata = { title: "xor" };

export default async function Results({ params }: { params: Promise<{ id: string; quizId: string; attemptId: string }> }) {
  const { id, quizId, attemptId } = await params;
  const { supabase, user, room } = await requireRoom(id);

  const { data: attempt } = await supabase
    .from("attempts")
    .select("id, status, score, max_score, counts, epoch, quiz_id, submitted_at")
    .eq("id", attemptId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!attempt || attempt.quiz_id !== quizId) redirect(`/subjects/${id}/quizzes/${quizId}`);
  if (attempt.status === "in_progress") redirect(`/subjects/${id}/quizzes/${quizId}/take/${attemptId}`);

  // Answer keys are only revealed to someone who has finished this quiz (server-side read).
  const admin = createAdmin();
  const [{ data: quiz }, { data: questions }, { data: answers }] = await Promise.all([
    supabase.from("quizzes").select("title").eq("id", quizId).single(),
    admin
      .from("quiz_questions")
      .select("id, position, qtype, prompt, choices, points, quiz_answer_keys(answer, explanation)")
      .eq("quiz_id", quizId)
      .order("position"),
    supabase.from("attempt_answers").select("question_id, response, is_correct, points, feedback").eq("attempt_id", attemptId),
  ]);
  const byQ = new Map((answers ?? []).map((a) => [a.question_id, a]));

  const score = Number(attempt.score ?? 0);
  const max = Number(attempt.max_score ?? 0);
  const pct = max ? Math.round((score / max) * 100) : 0;
  const ranked = attempt.counts && attempt.epoch === room.leaderboard_epoch;

  const list = questions ?? [];
  const right = list.filter((q) => Number(byQ.get(q.id)?.points ?? 0) >= Number(q.points)).length;
  // Left blank is not a mistake: it still costs points, but there is nothing to correct.
  const skipped = list.filter((q) => !hasAnswer(byQ.get(q.id)?.response)).length;
  const missed = list.length - right - skipped;
  // For asking the mistakes again. The answers are shown on this page anyway.
  const takeable: TakeQuestion[] = list.map(({ quiz_answer_keys: _, ...q }) => q as TakeQuestion);
  const reveals: Record<string, Reveal> = {};
  for (const q of attempt.status === "graded" ? list : []) {
    const key = keyOf(q.quiz_answer_keys);
    const points = Number(byQ.get(q.id)?.points ?? 0);
    if (key && hasAnswer(byQ.get(q.id)?.response)) reveals[q.id] = { response: null, points, right: points >= Number(q.points), final: true, key: key.answer, explanation: key.explanation };
  }
  const grading = attempt.status === "grading";
  const headline = pct >= 90 ? "You really know this" : pct >= 75 ? "Strong work" : pct > 50 ? "More than half right" : pct === 50 ? "Half right" : "A good place to start";

  return (
    <div>
      {attempt.status === "graded" && <ResultSound attemptId={attempt.id} pct={pct} submittedAt={attempt.submitted_at} />}
      {grading && <GradingWatch attemptId={attempt.id} />}
      <BackLink href={`/subjects/${id}/quizzes/${quizId}`}>Back to the quiz</BackLink>

      <section className={`relative mt-2 overflow-hidden rounded-sheet ${pct >= 50 ? "bg-sun-tint" : "bg-primary-tint"}`}>
        <div className="relative z-10 max-w-md p-5 sm:p-8">
          <p className="text-ink-soft">{quiz?.title}</p>
          <h1 className="mt-1 max-w-[11ch] text-2xl sm:max-w-none sm:text-3xl">{grading ? "Still being graded" : headline}</h1>
          <p className="tnum mt-3 text-6xl font-extrabold leading-none sm:text-7xl">{formatScore(score)}<span className="text-3xl font-bold text-ink-soft"> / {formatScore(max)}</span></p>
          <p className="mt-3">{grading ? "Your score shows here as soon as it's ready." : `${[`${right} right`, missed > 0 && `${missed} missed`, skipped > 0 && `${skipped} not answered`].filter(Boolean).join(", ")}.`} {ranked ? "This score is on the ranking." : "This was practice, so your rank stays the same."}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href={`/subjects/${id}/quizzes/${quizId}`} className="btn btn-primary">See the ranking</Link>
            {!grading && <StartQuizButton quizId={quizId} roomId={id} label="Practice again" className="btn-secondary" />}
            <Link href={`/subjects/${id}/flashcards`} className="btn btn-secondary">Study flashcards</Link>
          </div>
        </div>
        <Image src={`/mascot/poses/${pct >= 50 ? "jumping" : "running"}.webp`} alt="" width={260} height={300} unoptimized className="pop pointer-events-none absolute right-3 top-4 h-36 w-auto sm:bottom-3 sm:right-12 sm:top-auto sm:h-64" />
      </section>

      <ResultsReview attemptId={attempt.id} questions={takeable} reveals={reveals}>
      <ol className="mt-2 divide-y divide-line border-y border-line">
        {list.map((q, k) => {
          const a = byQ.get(q.id);
          const keyRow = (Array.isArray(q.quiz_answer_keys) ? q.quiz_answer_keys[0] : q.quiz_answer_keys) as { answer: AnswerKey; explanation: string | null } | undefined;
          const pts = Number(a?.points ?? 0);
          const maxPts = Number(q.points);
          const state = pts >= maxPts ? "right" : pts > 0 ? "partial" : hasAnswer(a?.response) ? "wrong" : "skipped";
          const Icon = state === "right" ? Check : state === "partial" ? CircleDashed : state === "skipped" ? Minus : X;
          const open = q.qtype === "essay" || q.qtype === "scenario";
          return (
            <li key={q.id} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 py-5 sm:gap-x-4">
              <span className={`grid size-10 place-items-center rounded-xl ${state === "right" ? "bg-mint-tint text-mint" : state === "partial" ? "bg-sun-tint text-sun-deep" : state === "skipped" ? "bg-wash text-ink-soft" : "bg-coral-tint text-coral"}`}>
                <Icon size={20} strokeWidth={2.75} aria-label={state === "right" ? "Correct" : state === "partial" ? "Partly correct" : state === "skipped" ? "Not answered" : "Wrong"} />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-start justify-between gap-x-4">
                  <h3 className="min-w-0 flex-1 basis-60 whitespace-pre-line text-lg leading-snug [overflow-wrap:anywhere]">{k + 1}. {q.prompt}</h3>
                  <span className="tnum text-[0.9375rem] text-ink-soft">{formatScore(pts)} of {formatScore(maxPts)}</span>
                </div>
                <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <dt className="text-sm text-ink-soft">Your answer</dt>
                    <dd className="whitespace-pre-line font-semibold [overflow-wrap:anywhere]">{showResponse(q.qtype, q.choices as Choices, (a?.response as Resp) ?? null)}</dd>
                  </div>
                  {keyRow && state !== "right" && (
                    <div>
                      <dt className="text-sm text-ink-soft">{open ? "Model answer" : "Correct answer"}</dt>
                      <dd className="whitespace-pre-line font-semibold [overflow-wrap:anywhere]">{showKey(q.qtype, q.choices as Choices, keyRow.answer)}</dd>
                    </div>
                  )}
                </dl>
                {(a?.feedback || keyRow?.explanation) && <p className="mt-3 rounded-2xl bg-wash px-4 py-3">{a?.feedback || keyRow?.explanation}</p>}
              </div>
            </li>
          );
        })}
      </ol>
      </ResultsReview>
    </div>
  );
}
