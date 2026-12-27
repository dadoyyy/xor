import { normalize, type AnswerKey, type QType, type Response } from "./questions";

/** Whether the student really gave an answer (an empty box doesn't count). */
export function hasAnswer(r: unknown): r is Response {
  if (!r || typeof r !== "object") return false;
  const a = r as Record<string, unknown>;
  if ("index" in a) return typeof a.index === "number";
  if ("value" in a) return typeof a.value === "boolean";
  if ("text" in a) return typeof a.text === "string" && a.text.trim().length > 0;
  if ("items" in a) return Array.isArray(a.items) && a.items.some((s) => String(s).trim());
  if ("pairs" in a) return Array.isArray(a.pairs) && a.pairs.some((p) => p != null);
  return false;
}

/** Essays and scenarios need the AI, so they are only graded at the end. */
export const isOpenQuestion = (qtype: string) => qtype === "essay" || qtype === "scenario";

export type Grade = {
  points: number;
  right: boolean;
  /** False when the AI should still look at it: a typed answer that isn't an exact match may be a synonym. */
  final: boolean;
};

/** Grades one answer without AI. Null for essays and scenarios. */
export function gradeAnswer(qtype: QType, key: AnswerKey, response: unknown, max: number): Grade | null {
  if (isOpenQuestion(qtype)) return null;
  const all = (right: boolean, final = true): Grade => ({ points: right ? max : 0, right, final });
  if (!hasAnswer(response)) return all(false);
  const r = response as Record<string, unknown>;

  if ("index" in key) return all(r.index === key.index);
  if ("value" in key) return all(r.value === key.value);
  if ("pairs" in key) {
    const got = Array.isArray(r.pairs) ? r.pairs : [];
    const hits = key.pairs.filter((want, i) => got[i] === want).length;
    return { points: Math.min(max, hits), right: hits === key.pairs.length, final: true };
  }
  if ("items" in key) {
    const left = new Set(key.items.map(normalize));
    const hits = (Array.isArray(r.items) ? r.items : []).filter((it) => left.delete(normalize(String(it)))).length;
    const right = hits === key.items.length;
    return { points: right ? max : Math.min(max, hits), right, final: right };
  }
  if ("accepted" in key) {
    const said = normalize(String(r.text ?? ""));
    const right = !!said && [key.text, ...key.accepted].some((a) => normalize(a) === said);
    return all(right, right);
  }
  return all(false);
}
