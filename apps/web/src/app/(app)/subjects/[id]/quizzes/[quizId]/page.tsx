import Link from "next/link";
import { redirect } from "next/navigation";
import { requireRoom } from "@/services/authService";
import Leaderboard from "@/components/ui/Leaderboard";
import { formatScore, QuizIntro } from "@/features/quizzes";
import { qtypeLabel } from "@/utils/questions";
import BackLink from "@/components/ui/BackLink";

export const metadata = { title: "xor" };

const MIX_COLORS = ["bg-primary", "bg-sun", "bg-[#cbb8fb]", "bg-ink"];

export default async function QuizPage({ params }: { params: Promise<{ id: string; quizId: string }> }) {
  const { id, quizId } = await params;
  const { supabase, user, room, profile, libraryEntry } = await requireRoom(id);

  const { data: quiz } = await supabase
    .from("quizzes")
    .select("id, title, question_types, difficulty, question_count, time_limit_minutes, max_score, created_at, profiles(username)")
    .eq("id", quizId)
    .eq("subject_id", id)
    .maybeSingle();
  if (!quiz) redirect(`/subjects/${id}/quizzes`);

  const [{ data: lb }, { data: attempts }, { data: questions }] = await Promise.all([
    supabase.rpc("quiz_leaderboard", { p_quiz: quizId }),
    supabase
      .from("attempts")
      .select("id, status, score, max_score, counts, epoch, started_at, submitted_at")
      .eq("quiz_id", quizId)
      .eq("user_id", user.id)
      .order("started_at", { ascending: false }),
    supabase.from("quiz_questions").select("qtype").eq("quiz_id", quizId),
  ]);

  const counted = (attempts ?? []).some((a) => a.counts && a.epoch === room.leaderboard_epoch);
  const inProgress = (attempts ?? []).find((a) => a.status === "in_progress");
  const author = (quiz.profiles as unknown as { username: string | null })?.username ?? "someone";

  type QRow = { user_id: string; username: string; score: number; max_score: number; rank: number };
  const rows = ((lb ?? []) as QRow[]).map((r) => ({
    userId: r.user_id,
    username: r.username,
    primary: `${formatScore(Number(r.score))}/${formatScore(Number(r.max_score))}`,
    secondary: `${Math.round((Number(r.score) / Math.max(1, Number(r.max_score))) * 100)}%`,
    rank: Number(r.rank),
  }));

  const graded = (attempts ?? []).filter((a) => a.status === "graded");
  const facts: [string, string][] = [
    ["Questions", String(quiz.question_count)],
    ["Points", formatScore(Number(quiz.max_score))],
    ["Time", quiz.time_limit_minutes ? `${quiz.time_limit_minutes} min` : "No limit"],
    ["Level", String(quiz.difficulty)],
  ];

  const mix = (quiz.question_types as string[])
    .map((type) => ({ type, n: (questions ?? []).filter((q) => q.qtype === type).length }))
    .filter((m) => m.n > 0);

  return (
    <div>
      <BackLink href={`/subjects/${id}/quizzes`}>All quizzes</BackLink>
      <div className="mt-2">
        <QuizIntro
          subject={{ id, name: room.name, cover: libraryEntry?.cover ?? room.cover ?? null }}
          quizId={quizId}
          title={quiz.title}
          author={author}
          facts={facts}
          action={inProgress ? "Continue quiz" : counted ? "Practice again" : "Start quiz"}
          note={
            inProgress
              ? "You have an unfinished try. Pick up where you left off."
              : counted
                ? "Your first score is on the ranking. Another try is for practice and won't change it."
                : "Your first try counts on the ranking. After that you can practice as often as you like."
          }
        />
      </div>
      <div className="mt-8 grid items-start gap-x-12 gap-y-8 lg:grid-cols-2">
        <div className="grid gap-8">
          {mix.length > 0 && (
            <section>
              <h3 className="text-xl">What&apos;s inside</h3>
              <div className="quiz-mix mt-4" aria-hidden>
                {mix.map((m, k) => <span key={m.type} className={MIX_COLORS[k % MIX_COLORS.length]} style={{ flex: m.n }} />)}
              </div>
              <ul className="mt-2">
                {mix.map((m, k) => (
                  <li key={m.type} className="flex min-h-11 items-center gap-3">
                    <span aria-hidden className={`size-3 rounded-full ${MIX_COLORS[k % MIX_COLORS.length]}`} />
                    <span className="flex-1">{qtypeLabel(m.type)}</span>
                    <span className="font-semibold">{m.n}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {graded.length > 0 && (
            <section>
              <h3 className="text-xl">Your tries</h3>
              <ul className="mt-2 divide-y divide-line border-y border-line">
                {graded.map((a) => (
                  <li key={a.id}>
                    <Link href={`/subjects/${id}/quizzes/${quizId}/results/${a.id}`} className="flex min-h-14 items-center justify-between gap-3 hover:text-primary">
                      <span className="flex flex-wrap items-center gap-2">
                        {new Date(a.submitted_at!).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: profile.timezone })}
                        {a.counts && a.epoch === room.leaderboard_epoch && <span className="chip chip-sun">Ranked</span>}
                      </span>
                      <span className="tnum font-bold">{formatScore(Number(a.score))}/{formatScore(Number(a.max_score))}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <section>
          <h3 className="mb-2 text-xl">Quiz ranking</h3>
          {rows.length ? (
            <Leaderboard rows={rows} meId={user.id} empty="" />
          ) : (
            <>
              <p className="text-ink-soft">Nobody has taken this quiz yet. Be the first.</p>
              <ol className="mt-2 divide-y divide-line">
                {["bg-sun", "bg-canvas-deep", "bg-primary-tint"].map((color, k) => (
                  <li key={color} className="quiz-open-place"><span className={color}>{k + 1}</span><p className="text-ink-soft">{k === 0 ? "This could be you" : "Open"}</p></li>
                ))}
              </ol>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
