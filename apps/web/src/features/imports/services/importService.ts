import type { PromptLevel } from "@xor/shared-utils";

export async function importText(
  subjectId: string,
  payload: { target: "flashcards" | "quiz"; text: string; title?: string; difficulty: PromptLevel; timeLimitMinutes: number | null; skipErrors: boolean },
): Promise<{ id: string; saved: number }> {
  const res = await fetch(`/api/subjects/${subjectId}/import`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, action: "commit" }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || "It couldn't be saved. Try again.");
  return body;
}
