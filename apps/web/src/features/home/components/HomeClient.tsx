"use client";
import { useEffect, useState, ViewTransition } from "react";
import Link from "next/link";
import { CalendarPlusIcon, CaretRightIcon, CheckIcon, KeyIcon, PlayIcon, PlusIcon, TrophyIcon, CalendarCheckIcon, CardsThreeIcon } from "@phosphor-icons/react";
import Mascot from "@/components/ui/Mascot";
import { Avatar, AvatarStack } from "@/components/ui/Avatars";
import WavingCorgi from "@/components/mascot/WavingCorgi";
import CreateSubjectDialog from "@/features/rooms/components/CreateSubjectDialog";
import JoinSubjectDialog from "@/features/rooms/components/JoinSubjectDialog";
import RoomCover from "@/features/rooms/components/RoomCover";
import type { LibrarySubjectItem } from "@/features/rooms/types";
import type { CalendarEvent, StreakSummary } from "@/types/subject";
import { addDays, formatDay, formatTime, relativeDay, weekStart } from "@/utils/dates";
import type { BoardRow, HeatmapItem, HomeScene, LastStudiedItem } from "../types";

/** The banner is one flat colour with one flat circle. Only the colours change with the time of day. */
const BANNER: Record<HomeScene, { ground: string; circle: string; tile: string; tab: string }> = {
  morning: { ground: "bg-sun text-ink", circle: "bg-[#ffdd78]", tile: "bg-white/55", tab: "bg-primary text-white hover:bg-primary-deep" },
  afternoon: { ground: "bg-canvas-deep text-ink", circle: "bg-[#ece4ff]", tile: "bg-white/70", tab: "bg-sun text-ink hover:bg-[#ffd75c]" },
  night: { ground: "bg-primary text-white", circle: "bg-[#8155ef]", tile: "bg-white/20", tab: "bg-sun text-ink hover:bg-[#ffd75c]" },
};

let introPlayed = false;

export default function HomeClient({
  meId, username, today, scene, greeting, streak, subjects, last, events, heatmap, board,
}: {
  meId: string;
  username: string;
  today: string;
  scene: HomeScene;
  greeting: string;
  streak: StreakSummary | null;
  subjects: LibrarySubjectItem[];
  last: LastStudiedItem | null;
  events: CalendarEvent[];
  heatmap: HeatmapItem[];
  board: { id: string; name: string; rows: BoardRow[] } | null;
}) {
  const [dialog, setDialog] = useState<"create" | "join" | null>(null);
  const [intro] = useState(!introPlayed);
  useEffect(() => {
    introPlayed = true;
  }, []);

  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart(today), i));
  const counts = week.map((d) => heatmap.find((h) => h.date === d)?.count ?? 0);
  const lastHref = last ? `/subjects/${last.subjectId}/${last.kind === "quiz" ? "quizzes" : "flashcards"}/${last.id}` : "/subjects";
  const dueSoon = events.filter((e) => e.due_date! >= today && e.due_date! <= addDays(today, 7)).length;

  return (
    <div className="page" data-intro={intro ? "on" : "off"}>
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-[minmax(0,1.9fr)_minmax(18rem,1fr)]">
        <Hero {...{ username, scene, greeting, streak, last, lastHref, dueSoon, intro }} hasSubjects={subjects.length > 0} onCreate={() => setDialog("create")} onJoin={() => setDialog("join")} />
        <Goal studied={counts.filter(Boolean).length} done={!!streak?.todayQualified} href={lastHref} hasSubjects={subjects.length > 0} />
      </div>

      <div className="mt-9 grid grid-cols-1 gap-x-7 gap-y-9 md:grid-cols-2 lg:grid-cols-3">
        <Activity week={week} counts={counts} today={today} />
        <Board board={board} meId={meId} />
        <ComingUp events={events} subjects={subjects} today={today} />
      </div>

      <Subjects subjects={subjects} onCreate={() => setDialog("create")} onJoin={() => setDialog("join")} />

      {dialog === "create" && <CreateSubjectDialog onClose={() => setDialog(null)} />}
      {dialog === "join" && <JoinSubjectDialog onClose={() => setDialog(null)} />}
    </div>
  );
}

function Hero({ username, scene, greeting, streak, last, lastHref, dueSoon, intro, hasSubjects, onCreate, onJoin }: {
  username: string; scene: HomeScene; greeting: string; streak: StreakSummary | null; last: LastStudiedItem | null; lastHref: string; dueSoon: number; intro: boolean; hasSubjects: boolean; onCreate: () => void; onJoin: () => void;
}) {
  const look = BANNER[scene];
  const days = streak?.currentStreak ?? 0;
  const small = [
    { icon: TrophyIcon, label: "Best run", value: `${Math.max(streak?.longestStreak ?? 0, days)} days` },
    { icon: CalendarCheckIcon, label: "Due in 7 days", value: dueSoon ? `${dueSoon} ${dueSoon === 1 ? "deadline" : "deadlines"}` : "Nothing" },
  ];
  return (
    <section className="relative">
      <div className={`home-banner relative flex h-full min-h-[23rem] flex-col overflow-hidden rounded-sheet p-6 sm:min-h-[21.5rem] sm:p-9 ${look.ground}`}>
        <span aria-hidden className={`absolute -right-16 top-10 size-72 rounded-full sm:-right-6 sm:top-6 sm:size-[21rem] xl:right-14 ${look.circle}`} />
        <h1 className="relative text-xl font-semibold">{greeting},<span className="block truncate sm:max-w-[45%]">{username}</span></h1>
        <p className="relative mt-3 flex items-end gap-3 font-display">
          <span className="sr-only">{days}</span>
          <span aria-hidden className="count text-8xl font-semibold leading-[0.78] sm:text-[7rem]" style={{ "--to": days } as React.CSSProperties} />
          <span className="text-lg font-semibold leading-[1.1]">{days === 1 ? "day" : "days"}<br />in a row</span>
        </p>
        {hasSubjects ? (
          <dl className="relative mt-auto grid gap-3 pt-7 max-sm:pb-16">
            {small.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-3">
                <span aria-hidden className={`grid size-10 place-items-center rounded-xl ${look.tile}`}><Icon size={20} weight="fill" /></span>
                <div className="leading-tight"><dt className="text-sm">{label}</dt><dd className="font-display text-lg font-semibold">{value}</dd></div>
              </div>
            ))}
          </dl>
        ) : (
          <div className="relative mt-auto flex flex-wrap gap-2 pt-6">
            <button type="button" className="btn btn-ink btn-lg" onClick={onCreate}><PlusIcon size={20} weight="bold" /> New subject</button>
            <button type="button" className="btn btn-secondary btn-lg !text-ink" onClick={onJoin}><KeyIcon size={20} weight="fill" /> Join with a key</button>
          </div>
        )}
      </div>
      {hasSubjects && (
        <Link
          href={lastHref}
          className={`home-start group absolute -bottom-3 right-0 flex min-h-[4.5rem] max-w-[calc(100%-1rem)] items-center gap-5 rounded-br-sheet rounded-tl-sheet py-3 pl-7 pr-6 outline-8 outline-surface transition-colors sm:-right-3 sm:max-w-sm ${look.tab}`}
        >
          <span className="min-w-0 leading-tight">
            <span className="block truncate font-display text-lg font-bold">{last ? "Keep studying" : "Pick a subject"}</span>
            {last && <span className="block truncate text-[0.9375rem]">{last.title}</span>}
          </span>
          <CaretRightIcon size={20} weight="bold" className="shrink-0 transition-transform group-hover:translate-x-1" />
        </Link>
      )}
      <WavingCorgi hello={intro} className={hasSubjects ? "home-corgi bottom-[3.35rem] right-3 h-[13.5rem] sm:right-10 sm:h-[17.5rem] xl:right-[7.5rem]" : "home-corgi bottom-0 right-6 h-64 max-sm:hidden"} />
    </section>
  );
}

function Goal({ studied, done, href, hasSubjects }: { studied: number; done: boolean; href: string; hasSubjects: boolean }) {
  const pct = (studied / 7) * 100;
  return (
    <section className="home-goal flex flex-col rounded-sheet bg-sun-tint p-3 pt-6 sm:pt-7" aria-labelledby="home-goal">
      <div className="px-3 sm:px-4">
        <h2 id="home-goal" className="text-xl font-semibold">This week</h2>
        <div className="mt-3 flex items-end justify-between gap-4">
          <p className="font-display leading-none">
            <span className="sr-only">{studied} of 7 days</span>
            <span aria-hidden className="count block text-7xl font-semibold leading-[0.8]" style={{ "--to": studied } as React.CSSProperties} />
            <span aria-hidden className="mt-3 block whitespace-nowrap text-lg font-semibold">of 7 days</span>
          </p>
          <svg viewBox="0 0 200 116" className="w-full max-w-[9.5rem]" aria-hidden>
            <path d="M16 100a84 84 0 0 1 168 0" pathLength={100} fill="none" stroke="#fff" strokeWidth={16} strokeLinecap="round" />
            {studied > 0 && <path className="gauge-fill" d="M16 100a84 84 0 0 1 168 0" pathLength={100} fill="none" stroke="var(--primary)" strokeWidth={16} strokeLinecap="round" strokeDasharray="100 200" strokeDashoffset={100 - pct} />}
            <g className="gauge-needle" style={{ transform: `rotate(${-90 + pct * 1.8}deg)` }}><path d="M95 100 100 46l5 54Z" fill="var(--ink)" /></g>
            <circle cx={100} cy={100} r={11} fill="var(--ink)" /><circle cx={100} cy={100} r={4} fill="var(--sun-tint)" />
          </svg>
        </div>
        <p className="mt-5">{studied === 7 ? "Every day this week. Well done." : done ? `Today counts. ${7 - studied} more for a full week.` : studied ? `Study today to make it ${studied + 1}.` : "Study today to start your week."}</p>
      </div>
      <div className="mt-auto pt-5">
        {done || !hasSubjects ? (
          <p className="flex min-h-[4.25rem] items-center gap-3.5 rounded-card bg-surface px-4 py-3 font-medium leading-snug">
            <span aria-hidden className={`grid size-10 shrink-0 place-items-center rounded-full ${done ? "bg-primary text-white" : "bg-primary-tint text-primary"}`}>{done ? <CheckIcon size={20} weight="bold" /> : <CardsThreeIcon size={20} weight="fill" />}</span>
            {done ? "Done for today. See you tomorrow." : "Add a subject to start your week."}
          </p>
        ) : (
          <Link href={href} className="group flex min-h-[4.25rem] items-center justify-between gap-3.5 rounded-card bg-surface px-4 py-3 font-medium leading-snug">
            <span>Finish a quiz or review 5&nbsp;cards today</span>
            <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-white transition-transform group-hover:scale-110"><PlayIcon size={16} weight="fill" /></span>
          </Link>
        )}
      </div>
    </section>
  );
}

function Head({ id, title, href, link }: { id: string; title: string; href?: string; link?: string }) {
  return (
    <div className="mb-3.5 flex items-baseline justify-between gap-3">
      <h2 id={id} className="text-xl font-semibold">{title}</h2>
      {href && <Link href={href} className="link text-[0.9375rem]">{link}</Link>}
    </div>
  );
}

function Activity({ week, counts, today }: { week: string[]; counts: number[]; today: string }) {
  const total = counts.reduce((a, b) => a + b, 0);
  const max = Math.max(...counts, 1);
  return (
    <section aria-labelledby="home-activity" className="flex flex-col">
      <Head id="home-activity" title="What you studied" href="/progress" link="Progress" />
      <div className="flex flex-1 flex-col rounded-sheet bg-wash p-5">
        <div className="flex items-center gap-3.5">
          <span aria-hidden className="grid size-11 place-items-center rounded-xl bg-primary text-white"><CardsThreeIcon size={20} weight="fill" /></span>
          <p className="leading-tight"><span className="block font-display text-2xl font-semibold leading-none">{total}</span><span className="text-sm text-ink-soft">cards, quizzes and files</span></p>
        </div>
        <ol className="mt-5 grid flex-1 grid-cols-7">
          {week.map((d, i) => (
            <li key={d} className="flex flex-col items-center gap-2" aria-label={`${formatDay(d, { weekday: "long" })}: ${counts[i]}`}>
              <span aria-hidden className="flex min-h-28 w-2 flex-1 items-end overflow-hidden rounded-full bg-canvas">
                <span className={`grow-y w-full rounded-full ${d === today ? "bg-sun" : "bg-primary"}`} style={{ height: `${counts[i] ? Math.max(12, (counts[i] / max) * 100) : 0}%`, animationDelay: `${i * 50}ms` }} />
              </span>
              <span aria-hidden className={`text-[0.8125rem] ${d === today ? "font-bold" : "text-ink-soft"}`}>{formatDay(d, { weekday: "short" })}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Board({ board, meId }: { board: { id: string; name: string; rows: BoardRow[] } | null; meId: string }) {
  if (!board?.rows.length)
    return (
      <section aria-labelledby="home-board" className="home-board flex flex-col">
        <Head id="home-board" title="Top scores" />
        <p className="flex flex-1 items-center rounded-sheet bg-wash p-6 text-ink-soft">{board ? `No scores in ${board.name} yet. Take the first quiz.` : "Share a subject key with classmates to rank against each other."}</p>
      </section>
    );
  const me = board.rows.find((r) => r.userId === meId);
  const top = board.rows.slice(0, 3);
  const rows = me && !top.includes(me) ? [...top.slice(0, 2), me] : top;
  return (
    <section aria-labelledby="home-board" className="home-board">
      <Head id="home-board" title="Top scores" href={`/subjects/${board.id}/leaderboard`} link="Ranking" />
      <p className="truncate text-sm text-ink-soft">{board.name}</p>
      <ol className="divide-y divide-line">
        {rows.map((r) => (
          <li key={r.userId} className="flex items-center gap-3.5 py-3.5">
            <Avatar name={r.username} size={46} />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate font-semibold">{r.userId === meId ? "You" : r.username}</span>
              <span className="text-sm text-ink-soft">{["First", "Second", "Third"][r.rank - 1] ?? `${r.rank}th`} place</span>
            </span>
            <span className={`grid h-11 min-w-12 place-items-center rounded-xl px-2 font-display text-lg font-semibold ${r.rank === 1 ? "bg-sun" : r.userId === meId ? "bg-sun-tint" : "bg-primary-tint text-primary-deep"}`} aria-label={`${Math.round(r.points)} points`}>{Math.round(r.points)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function ComingUp({ events, subjects, today }: { events: CalendarEvent[]; subjects: LibrarySubjectItem[]; today: string }) {
  const next = events.slice(0, 3);
  return (
    <section aria-labelledby="home-due" className="flex flex-col md:max-lg:col-span-2">
      <Head id="home-due" title="Coming up" href="/calendar" link={events.length > next.length ? `${events.length - next.length} more` : "Calendar"} />
      {next.length ? (
        <ul className="flex flex-1 flex-col justify-around divide-y divide-line rounded-sheet bg-wash px-5 py-1.5">
          {next.map((e) => {
            const late = e.due_date! < today;
            const subject = subjects.find((s) => s.id === e.subject_id)?.name;
            return (
              <li key={e.id}>
                <Link href={`/calendar?date=${e.due_date}`} className="group flex items-center gap-3.5 py-3">
                  <time dateTime={e.due_date!} className={`w-12 shrink-0 rounded-xl py-1.5 text-center font-display leading-none ${late ? "bg-coral text-white" : e.due_date === today ? "bg-primary text-white" : "bg-surface"}`}>
                    <span className="block text-xs">{formatDay(e.due_date!, { month: "short" })}</span>
                    <span className="mt-0.5 block text-xl font-semibold">{Number(e.due_date!.slice(8))}</span>
                  </time>
                  <span className="min-w-0 leading-snug">
                    <span className="block truncate font-semibold group-hover:underline">{e.title}</span>
                    <span className="block truncate text-sm text-ink-soft">{late ? "Overdue" : relativeDay(e.due_date!, today)}{e.due_time ? `, ${formatTime(e.due_time)}` : ""}</span>
                    {subject && <span className="block truncate text-sm text-ink-soft">{subject}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="flex flex-1 flex-col items-start justify-center gap-4 rounded-sheet bg-wash p-6">
          <p className="text-ink-soft">Nothing due. Add exams and projects so they don&apos;t surprise you.</p>
          <Link href="/calendar" className="btn btn-soft"><CalendarPlusIcon size={20} weight="fill" /> Add a deadline</Link>
        </div>
      )}
    </section>
  );
}

function Subjects({ subjects, onCreate, onJoin }: { subjects: LibrarySubjectItem[]; onCreate: () => void; onJoin: () => void }) {
  const shown = subjects.slice(0, 6);
  return (
    <section className="mt-10" aria-labelledby="home-subjects">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 id="home-subjects" className="text-xl font-semibold">Your subjects</h2>
        <div className="flex gap-2">
          <button type="button" className="btn btn-ghost max-sm:hidden" onClick={onJoin}><KeyIcon size={20} weight="fill" /> Join with a key</button>
          <button type="button" className="btn btn-soft" onClick={onCreate}><PlusIcon size={20} weight="bold" /> New subject</button>
        </div>
      </div>
      {shown.length ? (
        <ul className="mt-3 grid gap-x-7 border-t border-line lg:grid-cols-2">
          {shown.map((s) => (
            <li key={s.id} className="border-b border-line">
              <Link href={`/subjects/${s.id}`} transitionTypes={["nav-forward"]} className="group flex items-center gap-4 py-3">
                <ViewTransition name={`cover-${s.id}`} share="morph" default="none">
                  <div className="w-[4.75rem] shrink-0 overflow-hidden rounded-xl"><RoomCover cover={s.cover} roomId={s.id} name={s.name} className="aspect-[4/3] w-full" /></div>
                </ViewTransition>
                <div className="min-w-0 flex-1">
                  <h3 className="line-clamp-2 text-lg font-semibold leading-snug group-hover:underline">{s.name}</h3>
                  <div className="mt-1.5"><AvatarStack names={s.memberNames} total={s.memberCount} size={24} /></div>
                </div>
                {s.newCount > 0 && <span className="chip chip-sun shrink-0">{s.newCount > 9 ? "9+" : s.newCount} new</span>}
                <CaretRightIcon size={16} weight="bold" aria-hidden className="shrink-0 text-ink-soft transition-transform group-hover:translate-x-1" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="panel mt-4 flex flex-wrap items-center gap-5 p-6" data-surface="neutral">
          <Mascot name="flashcards" size={84} alt="" />
          <div className="min-w-0 flex-1 basis-60">
            <h3 className="text-lg">No subjects yet</h3>
            <p className="mt-1 text-ink-soft">Create one for a class, or join a classmate&apos;s with their key.</p>
          </div>
        </div>
      )}
      {subjects.length > shown.length && <Link href="/subjects" className="link mt-4 inline-flex min-h-11 items-center">See all {subjects.length} subjects</Link>}
    </section>
  );
}
