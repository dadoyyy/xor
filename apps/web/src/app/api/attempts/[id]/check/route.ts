import { z } from "zod";
import { errorResponse, HttpError } from "@/services/authService";
import { AnswerSchema, keyOf, openAttempt, toReveal } from "@/services/attemptService";
import { createAdmin } from "@/lib/supabase/server";
import { hasAnswer, isOpenQuestion } from "@/utils/gradeAnswer";
import type { QType, Response as Answer } from "@/utils/questions";

const Body = z.object({ questionId: z.uuid(), response: AnswerSchema });

/**
 * Answers one question: saves the answer first, then shows whether it was right.
 * A saved answer can't be replaced, so nobody can look and then change a ranked answer.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const parsed = Body.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success || !hasAnswer(parsed.data.response)) throw new HttpError(400, "Answer the question first.");
    const { questionId } = parsed.data;
    const admin = createAdmin();
    const [attempt, { data: q }] = await Promise.all([
      openAttempt((await params).id),
      admin
        .from("quiz_questions")
        .select("quiz_id, qtype, points, quiz_answer_keys(answer, explanation), quizzes(time_limit_minutes)")
        .eq("id", questionId)
        .maybeSingle(),
    ]);
    const key = keyOf(q?.quiz_answer_keys);
    if (!q || !key || q.quiz_id !== attempt.quiz_id) throw new HttpError(404, "Question not found.");
    if (isOpenQuestion(q.qtype)) throw new HttpError(400, "This answer is graded when you finish the quiz.");
    const limit = (q.quizzes as unknown as { time_limit_minutes: number | null } | null)?.time_limit_minutes;
    if (limit && Date.now() > new Date(attempt.started_at).getTime() + limit * 60_000 + 10_000) throw new HttpError(409, "Time is up. Finish the quiz to see your score.");

    const row = { attempt_id: attempt.id, question_id: questionId };
    const reveal = toReveal(q.qtype as QType, key, parsed.data.response as Answer, Number(q.points))!;
    const { error } = await admin.from("attempt_answers").insert({ ...row, response: reveal.response, is_correct: reveal.right, points: reveal.points, feedback: key.explanation });
    if (!error) return Response.json(reveal);
    if (error.code !== "23505") throw error;

    // Already answered, maybe in another tab: the first answer stands.
    const { data: first } = await admin.from("attempt_answers").select("response").match(row).single();
    return Response.json(toReveal(q.qtype as QType, key, first!.response as Answer, Number(q.points)));
  } catch (e) {
    return errorResponse(e);
  }
}

