import Link from "next/link";
import { requireRoom } from "@/services/authService";
import EmptyState from "@/components/ui/EmptyState";
import DeleteButton from "@/components/ui/DeleteButton";
import { qtypeLabel } from "@/utils/questions";
import { ListChecks, Plus } from "lucide-react";
import LinkSpinner from "@/components/ui/LinkSpinner";
import MarkSeen from "@/components/ui/MarkSeen";
import { NewTag } from "@/components/ui/Badges";
import { getSeenAt, isNew } from "@/services/seenService";

export const metadata = { title: "xor" };

export default async function Quizzes({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user, isOwner, canEdit, room } = await requireRoom(id);

  // Parallelize seenAt, quizzes and attempts queries
  const [seenAt, { data: quizzes, error: qErr }, { data: mine, error: attErr }] = await Promise.all([
    getSeenAt(supabase, id, user.id, "quizzes"),
    supabase
      .from("quizzes")
      .select("id, title, question_types, difficulty, question_count, time_limit_minutes, max_score, created_by, created_at, profiles(username)")
      .eq("subject_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("attempts")
      .select("quiz_id, score, max_score, counts, epoch, status")
      .eq("subject_id", id)
      .eq("user_id", user.id)
      .eq("status", "graded"),
  ]);

  if (qErr || attErr) throw new Error(`Failed to load quizzes: ${(qErr ?? attErr)!.message}`);

  const firstScore = new Map<string, { score: number; max: number }>();
  for (const a of mine ?? []) {
    if (a.counts && a.epoch === room.leaderboard_epoch) firstScore.set(a.quiz_id, { score: Number(a.score), max: Number(a.max_score) });
  }

  return (
    <div>
      <MarkSeen roomId={id} section="quizzes" />
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl">Quizzes {!!quizzes?.length && <span className="tnum font-medium text-ink-soft">{quizzes.length}</span>}</h2>
        {canEdit && <Link href={`/subjects/${id}/quizzes/new`} className="btn btn-primary"><Plus size={18} /> New quiz</Link>}
      </div>

      {!quizzes?.length ? (
        <div className="mt-4"><EmptyState mascot="quiz-time" title="No quizzes yet">{canEdit ? "Make one from your files, or paste text from any AI. Everyone in this subject can take it." : "The owner or an editor can make one from the files."}</EmptyState></div>
      ) : (
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {quizzes.map((q) => {
            const score = firstScore.get(q.id);
            const pct = score ? Math.round((score.score / Math.max(1, score.max)) * 100) : null;
            const author = (q.profiles as unknown as { username: string | null })?.username ?? "someone";
            return (
              <li key={q.id} className="flex items-center gap-3 sm:gap-4">
                <Link href={`/subjects/${id}/quizzes/${q.id}`} className="group flex min-w-0 flex-1 items-center gap-4 rounded-xl py-4">
                  <span className={`tnum grid size-14 shrink-0 place-items-center rounded-2xl font-extrabold ${pct === null ? "bg-primary-tint text-primary" : "bg-primary text-white"}`}>
                    {pct === null ? <ListChecks size={24} /> : `${pct}%`}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 font-bold leading-snug group-hover:text-primary">
                      <span className="line-clamp-2">{q.title}</span> <NewTag show={isNew(q.created_at, q.created_by, seenAt, user.id)} /> <LinkSpinner />
                    </span>
                    <span className="mt-0.5 block text-[0.9375rem] text-ink-soft">
                      {q.question_count} questions, <span className="capitalize">{q.difficulty}</span>
                      {q.time_limit_minutes ? `, ${q.time_limit_minutes} min` : ""} · by {author === "someone" ? author : q.created_by === user.id ? "you" : author}
                    </span>
                    <span className="block truncate text-sm text-ink-soft">{(q.question_types as string[]).map(qtypeLabel).join(", ")}</span>
                  </span>
                  <span className={`btn btn-sm max-sm:hidden ${pct === null ? "btn-sun" : "btn-soft"}`}>{pct === null ? "Take quiz" : "Practice"}</span>
                </Link>
                {(q.created_by === user.id || isOwner) && <DeleteButton table="quizzes" id={q.id} label={`Delete quiz ${q.title}`} confirmText="Delete this quiz and its ranking?" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
