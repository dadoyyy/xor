import { z } from "zod";
import { errorResponse, HttpError } from "@/services/authService";
import { recordStudyActivity } from "@/services/activityService";
import { AnswerSchema, keyOf } from "@/services/attemptService";
import { createAdmin, createClient } from "@/lib/supabase/server";
import { useQuota } from "@/services/limitService";
import { gradeOpenAnswers, type GradeItem } from "@/lib/ai/gemini";
import { gradeAnswer, hasAnswer, isOpenQuestion } from "@/utils/gradeAnswer";
import type { QType, Response as Answer } from "@/utils/questions";

export const maxDuration = 120;

const Body = z.object({
  /** Only what wasn't checked yet: essays, scenarios and typing that was left open. */
  answers: z.record(z.string(), z.unknown()).default({}),
  /** Take over a try whose grading was cut off. */
  resume: z.boolean().default(false),
});

/** Longer than maxDuration, so whoever was grading is certainly gone. */
const CUT_OFF_MS = 150_000;
/** Time for the last answers to arrive after the timer runs out. */
const GRACE_MS = 120_000;

const SECOND_LOOK_MS = 8_000;

type Row = { attempt_id: string; question_id: string; response: Answer; is_correct: boolean | null; points: number; feedback: string | null };

/**
 * Finishes a try. Every checked answer already has its points, so this saves what is left, asks
 * the AI only about what it still has to judge, and adds up the score.
 *
 * Answers are saved before the AI is asked: when it is busy, nothing is lost and Finish works again.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: attemptId } = await params;
    const parsed = Body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) throw new HttpError(400, "Bad submission.");
    const { answers: sent, resume } = parsed.data;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new HttpError(401, "Sign in first.");

    const admin = createAdmin();

    // Lock the attempt: only one submit can move it to grading
    let lock = admin
      .from("attempts")
      .update({ status: "grading", submitted_at: new Date().toISOString() })
      .eq("id", attemptId)
      .eq("user_id", user.id);
    lock = resume ? lock.eq("status", "grading").lt("submitted_at", new Date(Date.now() - CUT_OFF_MS).toISOString()) : lock.eq("status", "in_progress");
    const { data: attempt, error: lockError } = await lock.select("id, quiz_id, subject_id, counts, started_at").maybeSingle();
    if (lockError) throw lockError;
    if (!attempt) {
      const { data: existing } = await admin.from("attempts").select("id, status, user_id").eq("id", attemptId).maybeSingle();
      if (!existing || existing.user_id !== user.id) throw new HttpError(404, "Attempt not found.");
      return Response.json({ id: attemptId, status: existing.status });
    }

    try {
      const [{ data: questions, error: questionsError }, { data: saved, error: savedError }] = await Promise.all([
        admin
          .from("quiz_questions")
          .select("id, qtype, prompt, points, quiz_answer_keys(answer, explanation), quizzes(time_limit_minutes)")
          .eq("quiz_id", attempt.quiz_id)
          .order("position"),
        admin.from("attempt_answers").select("attempt_id, question_id, response, is_correct, points, feedback").eq("attempt_id", attempt.id),
      ]);
      if (questionsError || savedError) throw questionsError ?? savedError;

      const list = questions ?? [];
      const limit = (list[0]?.quizzes as unknown as { time_limit_minutes: number | null } | null)?.time_limit_minutes;
      const late = attempt.counts && !!limit && Date.now() > new Date(attempt.started_at).getTime() + limit * 60_000 + GRACE_MS;

      const rows = new Map<string, Row>();
      for (const a of saved ?? []) if (hasAnswer(a.response)) rows.set(a.question_id, { ...a, response: a.response, points: Number(a.points) });

      const fresh: Row[] = [];
      const forAI: GradeItem[] = [];
      for (const q of list) {
        const key = keyOf(q.quiz_answer_keys);
        if (!key) continue;
        const qtype = q.qtype as QType;
        const max = Number(q.points);

        // A checked answer already showed its result, so it stays. An essay hasn't, so the latest text counts.
        if ((!rows.has(q.id) || isOpenQuestion(qtype)) && !late) {
          const given = AnswerSchema.safeParse(sent[q.id]);
          if (given.success && hasAnswer(given.data)) {
            const grade = gradeAnswer(qtype, key.answer, given.data, max);
            const row: Row = { attempt_id: attempt.id, question_id: q.id, response: given.data, is_correct: grade?.right ?? null, points: grade?.points ?? 0, feedback: grade && key.explanation };
            rows.set(q.id, row);
            fresh.push(row);
          }
        }

        const row = rows.get(q.id);
        if (row && !gradeAnswer(qtype, key.answer, row.response, max)?.final) {
          const said = "items" in row.response ? row.response.items.map((x, i) => `${i + 1}. ${x}`).join("\n") : "text" in row.response ? row.response.text : "";
          forAI.push({ id: q.id, qtype, prompt: q.prompt, max_points: max, expected: key.answer, response: said });
        }
      }
      if (fresh.length) {
        const { error } = await admin.from("attempt_answers").upsert(fresh);
        if (error) throw error;
      }

      if (forAI.length) {
        const essays = forAI.some((it) => isOpenQuestion(it.qtype));
        const results = await Promise.race([
          askAI(user.id, forAI, attempt.counts),
          // Typed answers have a result already, so don't make anyone wait long for a second look.
          ...(essays ? [] : [new Promise<null>((done) => setTimeout(done, SECOND_LOOK_MS, null))]),
        ]);
        // Typed answers keep the result they already have. A ranked essay has none, so it must wait.
        if (!results && essays && attempt.counts) {
          throw new HttpError(503, "The AI that grades written answers is busy right now. Your answers are saved. Wait a minute, then press Finish again.");
        }
        const judged = forAI.map((it) => {
          const row = rows.get(it.id)!;
          const r = results?.find((x) => x.id === it.id);
          if (!r) return isOpenQuestion(it.qtype) ? { ...row, feedback: "The AI was busy, so this answer wasn't graded. Compare it with the model answer." } : row;
          const points = Math.max(row.points, r.points); // a second look only helps
          return { ...row, points, is_correct: points >= it.max_points, feedback: r.feedback || row.feedback };
        });
        for (const row of judged) rows.set(row.question_id, row);
        const { error } = await admin.from("attempt_answers").upsert(judged);
        if (error) throw error;
      }

      const score = [...rows.values()].reduce((sum, r) => sum + r.points, 0);
      const maxScore = list.reduce((sum, q) => sum + Number(q.points), 0);
      const { error: scoreError } = await admin.from("attempts").update({ status: "graded", score, max_score: maxScore }).eq("id", attempt.id);
      if (scoreError) throw scoreError;

      // At least half of the questions must be answered to count for the streak
      const answeredCount = rows.size;
      const totalQuestions = list.length;
      const qualifiesForStreak = totalQuestions > 0 && (answeredCount / totalQuestions) >= 0.5;

      let streakSummary = null;
      if (qualifiesForStreak) {
        streakSummary = await recordStudyActivity(user.id, "quiz_completed", 1, score, attempt.id).catch((err) => {
          console.error("Failed to record quiz study activity", err);
          return null;
        });
      }

      return Response.json({ id: attempt.id, status: "graded", score, maxScore, streak: streakSummary });
    } catch (e) {
      // put it back so the student can finish again
      await admin.from("attempts").update({ status: "in_progress", submitted_at: null }).eq("id", attempt.id).eq("status", "grading");
      throw e;
    }
  } catch (e) {
    return errorResponse(e);
  }
}

/** Null when the AI can't grade now. A ranked try is graded even after the daily limit, to stay fair. */
async function askAI(userId: string, items: GradeItem[], ranked: boolean) {
  let refund: (() => Promise<void>) | null = null;
  try {
    refund = await useQuota(userId, "grade");
  } catch {
    if (!ranked) return null;
  }
  try {
    return await gradeOpenAnswers(items, "");
  } catch (e) {
    console.error("AI grading failed", e);
    await refund?.().catch(() => {});
    return null;
  }
}
