import { requireProfile } from "@/services/authService";
import { getStreakSummary, getUserActivityHeatmap } from "@/services/activityService";
import { listUserCalendarEvents } from "@/services/calendarService";
import { listLibrary } from "@/services/libraryService";
import { HomeClient } from "@/features/home";
import type { BoardRow, HomeScene, LastStudiedItem } from "@/features/home/types";
import { dayIn, hourIn } from "@/utils/dates";

export const metadata = { title: "xor" };

function sceneAt(hour: number): { scene: HomeScene; greeting: string } {
  if (hour >= 5 && hour < 12) return { scene: "morning", greeting: "Good morning" };
  if (hour >= 12 && hour < 18) return { scene: "afternoon", greeting: "Good afternoon" };
  return { scene: "night", greeting: "Good evening" };
}

type Attempt = { quizzes: { id: string; title: string; subject_id: string; subjects: { name: string } | null } | null };
type Deck = { id: string; title: string; subject_id: string; subjects: { name: string } | null };

export default async function HomePage() {
  const { supabase, user, profile } = await requireProfile();
  const today = dayIn(profile.timezone);

  const [subjects, streak, events, heatmap, lastAttempt] = await Promise.all([
    listLibrary(),
    getStreakSummary(user.id).catch(() => null),
    listUserCalendarEvents(user.id, { status: "todo" }).catch(() => []),
    getUserActivityHeatmap(user.id, 16, today),
    supabase
      .from("attempts")
      .select("quizzes(id, title, subject_id, subjects(name))")
      .eq("user_id", user.id)
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  // Where to pick up again: the last quiz, or else the newest deck.
  let last: LastStudiedItem | null = null;
  const quiz = (lastAttempt.data as unknown as Attempt | null)?.quizzes;
  if (quiz) {
    last = { kind: "quiz", id: quiz.id, title: quiz.title, subjectId: quiz.subject_id, subjectName: quiz.subjects?.name ?? "" };
  } else if (subjects.length) {
    const { data } = await supabase
      .from("decks")
      .select("id, title, subject_id, subjects(name)")
      .in("subject_id", subjects.map((s) => s.id))
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    const deck = data as unknown as Deck | null;
    if (deck) last = { kind: "deck", id: deck.id, title: deck.title, subjectId: deck.subject_id, subjectName: deck.subjects?.name ?? "" };
  }

  // The group ranking of the subject the student cares about most.
  const group = subjects.find((s) => s.memberCount > 1) ?? null;
  let board: BoardRow[] = [];
  if (group) {
    const { data } = await supabase.rpc("subject_leaderboard", { p_subject: group.id });
    board = ((data ?? []) as { user_id: string; username: string; total_points: number; rank: number }[])
      .filter((r) => Number(r.total_points) > 0)
      .map((r) => ({ userId: r.user_id, username: r.username, points: Number(r.total_points), rank: Number(r.rank) }));
  }

  const { scene, greeting } = sceneAt(hourIn(profile.timezone));

  return (
    <HomeClient
      meId={user.id}
      username={profile.username}
      today={today}
      scene={scene}
      greeting={greeting}
      streak={streak}
      subjects={subjects}
      last={last}
      events={events.filter((e) => e.due_date)}
      heatmap={heatmap}
      board={group ? { id: group.id, name: group.name, rows: board } : null}
    />
  );
}
