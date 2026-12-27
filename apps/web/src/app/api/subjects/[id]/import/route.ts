import { z } from "zod";
import { apiSubjectMember, errorResponse, HttpError } from "@/services/authService";
import { useQuota } from "@/services/limitService";
import { recordStudyActivity } from "@/services/activityService";
import { createAdmin } from "@/lib/supabase/server";
import {
  parseStructuredImportText,
  type ParsedFlashcardItem,
  type ParsedQuizQuestionItem,
} from "@xor/shared-utils";

const Body = z.object({
  text: z.string().min(1).max(250_000),
  title: z.string().trim().max(80).optional(),
  action: z.enum(["preview", "commit"]).default("preview"),
  target: z.enum(["flashcards", "quiz"]),
  difficulty: z.enum(["easy", "medium", "hard", "mixed"]).default("medium"),
  timeLimitMinutes: z.number().int().min(1).max(240).nullable().default(null),
  /** Save what could be read and leave the rest out. The student was shown what that is. */
  skipErrors: z.boolean().default(false),
});

/** Makes a deck or a quiz from pasted text. No AI is called here; the text is only read. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const undo: (() => PromiseLike<unknown>)[] = [];
  try {
    const { id: subjectId } = await params;
    const parsed = Body.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) throw new HttpError(400, "This text can't be used. It may be empty or too long.");
    const { text, title, action, target, difficulty, timeLimitMinutes, skipErrors } = parsed.data;

    // Any member may preview; saving needs an editor or the owner.
    const { user } = await apiSubjectMember(subjectId, {
      requireEdit: action === "commit",
    });

    const result = parseStructuredImportText(text, { target });
    if (action === "preview") return Response.json(result);

    if (!result.items.length || (!result.ok && !skipErrors)) {
      return Response.json({ error: "Some of this text couldn't be read. Fix it, then save again.", errors: result.errors }, { status: 422 });
    }

    undo.push(await useQuota(user.id, "import"));
    const admin = createAdmin();
    const name = title || result.title || (target === "quiz" ? "Imported quiz" : "Imported cards");

    // The pasted text itself is not kept: everyone in the subject can open its files,
    // and a pasted quiz has all the answers in it.
    let id: string;
    if (target === "flashcards") {
      const cards = result.items as ParsedFlashcardItem[];
      const { data: deck, error } = await admin
        .from("decks")
        .insert({ subject_id: subjectId, created_by: user.id, title: name, difficulty: difficulty === "mixed" ? "medium" : difficulty, source_type: "import" })
        .select("id")
        .single();
      if (error) throw error;
      id = deck.id;
      undo.push(() => admin.from("decks").delete().eq("id", id));
      const { error: cardError } = await admin.from("cards").insert(cards.map((c, position) => ({ deck_id: id, position, front: c.front, back: c.back })));
      if (cardError) throw cardError;
    } else {
      const questions = result.items as ParsedQuizQuestionItem[];
      const { data: quiz, error } = await admin
        .from("quizzes")
        .insert({
          subject_id: subjectId,
          created_by: user.id,
          title: name,
          source_type: "import",
          question_types: [...new Set(questions.map((q) => q.qtype))],
          difficulty,
          question_count: questions.length,
          time_limit_minutes: timeLimitMinutes,
          max_score: questions.reduce((sum, q) => sum + q.points, 0),
        })
        .select("id")
        .single();
      if (error) throw error;
      id = quiz.id;
      undo.push(() => admin.from("quizzes").delete().eq("id", id));
      const { data: rows, error: questionError } = await admin
        .from("quiz_questions")
        .insert(questions.map((q, position) => ({ quiz_id: id, position, qtype: q.qtype, prompt: q.prompt, choices: q.choices, points: q.points })))
        .select("id, position");
      if (questionError) throw questionError;
      const { error: keyError } = await admin
        .from("quiz_answer_keys")
        .insert(rows.map((r) => ({ question_id: r.id, answer: questions[r.position]!.answerKey, explanation: questions[r.position]!.explanation ?? null })));
      if (keyError) throw keyError;
    }

    undo.length = 0;
    await recordStudyActivity(user.id, "material_added", 1, 0, id).catch(() => {});
    return Response.json({ id, saved: result.items.length });
  } catch (e) {
    // Never leave half a quiz behind, and don't count a failed try.
    for (const back of undo.reverse()) await Promise.resolve(back()).catch(() => {});
    return errorResponse(e);
  }
}
