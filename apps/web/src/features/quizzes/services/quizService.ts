import type { QType, Response } from "@/types/questions";
import type { StreakSummary } from "@/types/subject";
import type { QuizDifficulty, Reveal } from "../types";

export async function createQuiz(
  subjectId: string,
  payload: {
    materialIds: string[];
    types: QType[];
    count: number;
    difficulty: QuizDifficulty;
    timeLimitMinutes: number | null;
    title?: string;
    instructions?: string;
  },
): Promise<{ id: string }> {
  const res = await fetch(`/api/subjects/${subjectId}/quizzes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error || "Couldn't make the quiz.");
  return { id: body.id as string };
}

export async function startQuizAttempt(quizId: string): Promise<{ id: string }> {
  const res = await fetch(`/api/quizzes/${quizId}/attempts`, { method: "POST" });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error || "Couldn't start the quiz.");
  return { id: body.id as string };
}

/** Saves one answer for good and says whether it was right. */
export async function checkAnswer(attemptId: string, questionId: string, response: Response): Promise<Reveal> {
  return call(`/api/attempts/${attemptId}/check`, "POST", { questionId, response });
}

/** Gets the server ready, so the first answer and Finish aren't slower than the rest. */
export function warmUp(attemptId: string) {
  for (const path of ["check", "submit"]) fetch(`/api/attempts/${attemptId}/${path}`, { method: "OPTIONS" }).catch(() => {});
}

/** Practice only: clears every answer and restarts the timer. */
export async function clearAnswers(attemptId: string): Promise<{ startedAt: string }> {
  return call(`/api/attempts/${attemptId}/answers`, "DELETE");
}

async function call(url: string, method: string, body?: unknown) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined }).catch(() => null);
  if (!res) throw new Error("Check your connection and try again.");
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error || "Try again in a moment.");
  return out;
}

/** Sends what wasn't checked yet and gets the final score. */
export async function submitQuizAttempt(attemptId: string, answers: Record<string, Response>): Promise<Finished> {
  return call(`/api/attempts/${attemptId}/submit`, "POST", { answers });
}

/** Takes over a try whose grading was cut off. Does nothing while it is still being graded. */
export async function resumeGrading(attemptId: string): Promise<Finished> {
  return call(`/api/attempts/${attemptId}/submit`, "POST", { resume: true });
}

type Finished = { id: string; status: string; score?: number; maxScore?: number; streak?: StreakSummary | null };
