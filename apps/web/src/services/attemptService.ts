import "server-only";
import { z } from "zod";
import { HttpError } from "@/services/authService";
import { createAdmin, createClient } from "@/lib/supabase/server";
import { gradeAnswer, hasAnswer } from "@/utils/gradeAnswer";
import type { Keys, Reveal } from "@/features/quizzes/types";
import type { AnswerKey, QType, Response } from "@/utils/questions";

type KeyRow = { answer: AnswerKey; explanation: string | null };
export const keyOf = (row: unknown): KeyRow | undefined => (Array.isArray(row) ? row[0] : row) as KeyRow | undefined;

/** Every shape an answer can have. */
export const AnswerSchema = z.union([
  z.strictObject({ index: z.number().int().min(0).max(20) }),
  z.strictObject({ value: z.boolean() }),
  z.strictObject({ text: z.string().max(6000) }),
  z.strictObject({ items: z.array(z.string().max(300)).max(20) }),
  z.strictObject({ pairs: z.array(z.number().int().min(0).max(20).nullable()).max(20) }),
]);

/** The signed-in student's own unfinished try, or an error. The database only returns their own. */
export async function openAttempt(attemptId: string) {
  const supabase = await createClient();
  const { data: attempt } = await supabase
    .from("attempts")
    .select("id, quiz_id, status, counts, started_at")
    .eq("id", attemptId)
    .maybeSingle();
  if (!attempt) throw new HttpError(404, "Attempt not found.");
  if (attempt.status !== "in_progress") throw new HttpError(409, "This try is already finished.");
  return attempt;
}

/** Every right answer of a quiz. Only for practice: check that the try doesn't count first. */
export async function practiceKeys(quizId: string): Promise<Keys> {
  const { data } = await createAdmin().from("quiz_questions").select("id, quiz_answer_keys(answer, explanation)").eq("quiz_id", quizId);
  return Object.fromEntries((data ?? []).flatMap((q) => { const key = keyOf(q.quiz_answer_keys); return key ? [[q.id, key]] : []; }));
}

/** The answers given so far, with their keys. Keys of unanswered questions never leave the server. */
export async function revealedAnswers(attemptId: string): Promise<Record<string, Reveal>> {
  const { data } = await createAdmin()
    .from("attempt_answers")
    .select("question_id, response, quiz_questions(qtype, points, quiz_answer_keys(answer, explanation))")
    .eq("attempt_id", attemptId);
  const out: Record<string, Reveal> = {};
  for (const row of data ?? []) {
    const q = row.quiz_questions as unknown as { qtype: QType; points: number; quiz_answer_keys: unknown } | null;
    const key = keyOf(q?.quiz_answer_keys);
    if (!q || !key || !hasAnswer(row.response)) continue;
    const reveal = toReveal(q.qtype, key, row.response as Response, Number(q.points));
    if (reveal) out[row.question_id] = reveal;
  }
  return out;
}

export function toReveal(qtype: QType, key: KeyRow, response: Response, max: number): Reveal | null {
  const grade = gradeAnswer(qtype, key.answer, response, max);
  return grade && { response, ...grade, key: key.answer, explanation: key.explanation };
}
