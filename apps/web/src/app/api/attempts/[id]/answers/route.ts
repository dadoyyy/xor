import { errorResponse, HttpError } from "@/services/authService";
import { openAttempt } from "@/services/attemptService";
import { createAdmin } from "@/lib/supabase/server";

/** Start over, in practice only: clears the answers and restarts the timer. */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const attempt = await openAttempt((await params).id);
    if (attempt.counts) throw new HttpError(403, "This try counts on the ranking, so it can't start over.");
    const admin = createAdmin();
    const { error } = await admin.from("attempt_answers").delete().eq("attempt_id", attempt.id);
    if (error) throw error;
    const startedAt = new Date().toISOString();
    const { error: timeError } = await admin.from("attempts").update({ started_at: startedAt }).eq("id", attempt.id);
    if (timeError) throw timeError;
    return Response.json({ startedAt });
  } catch (e) {
    return errorResponse(e);
  }
}
