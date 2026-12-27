import Image from "next/image";
import Link from "next/link";
import type { ProgressData } from "@/services/progressService";
import HeatmapView from "./HeatmapView";
import BadgeGrid from "./BadgeGrid";
import RecentAttemptsList from "./RecentAttemptsList";

export default function ProgressClient({ data }: { data: ProgressData }) {
  const { currentStreak: now, longestStreak: best } = data;
  if (!data.hasAnyData)
    return (
      <div className="page">
        <h1 className="text-3xl sm:text-4xl">Progress</h1>
        <section className="mt-5 flex flex-col items-center rounded-sheet bg-sun-tint px-6 py-12 text-center">
          <Image src="/mascot/poses/running.webp" alt="" width={250} height={240} priority unoptimized className="corgi-float h-56 w-auto" />
          <h2 className="mt-6 text-2xl">Your first study day starts here</h2>
          <p className="mt-1.5 max-w-sm text-ink-soft">Review some flashcards or take a quiz, and your streak begins.</p>
          <Link href="/subjects" className="btn btn-primary btn-lg mt-6">Pick a subject</Link>
        </section>
      </div>
    );

  const next = [3, 7, 14, 30, 50, 100, 200, 365].find((n) => n > now) ?? now + 100;
  const stats = [
    [data.thisWeekActiveDays, "of the last 7 days studied"],
    [data.totalQuizzesCompleted, data.totalQuizzesCompleted === 1 ? "quiz finished" : "quizzes finished"],
    [data.totalCardsReviewed, data.totalCardsReviewed === 1 ? "card reviewed" : "cards reviewed"],
  ] as const;

  return (
    <div className="page grid grid-cols-1 gap-8">
      <div>
        <h1 className="text-3xl sm:text-4xl">Progress</h1>
        <section className="relative mt-5 overflow-hidden rounded-sheet bg-sun p-5 sm:p-8" aria-label="Streak">
          <div className="relative z-10 sm:max-w-[60%]">
            <p className="flex items-end gap-3">
              <span className="tnum text-8xl font-extrabold leading-[0.8] tracking-tight sm:text-9xl">{now}</span>
              <span className="font-bold leading-tight sm:text-xl">{now === 1 ? "day" : "days"}<br />in a row</span>
            </p>
            <div className="mt-7 h-3 max-w-md overflow-hidden rounded-full bg-white/60"><div className="grow-x h-full origin-left rounded-full bg-ink" style={{ width: `${Math.max(3, (now / next) * 100)}%` }} /></div>
            <p className="mt-2">{next - now} more {next - now === 1 ? "day" : "days"} to reach {next}. {best > now ? `Your best is ${best}.` : now > 1 ? "This is your best run yet." : ""}</p>
          </div>
          <Image src="/mascot/poses/running.webp" alt="" width={330} height={318} priority unoptimized className="corgi-float absolute right-3 top-3 h-28 w-auto sm:top-auto sm:bottom-2 sm:right-8 sm:h-52" />
        </section>
        <dl className="mt-4 grid grid-cols-3 divide-x divide-line">
          {stats.map(([n, label], i) => (
            <div key={label} className={`flex flex-col-reverse justify-end ${i ? "pl-4 sm:pl-6" : ""} pr-2`}>
              <dt className="text-[0.9375rem] leading-snug text-ink-soft">{label}</dt>
              <dd className="tnum text-3xl font-extrabold sm:text-4xl">{n.toLocaleString("en-US")}</dd>
            </div>
          ))}
        </dl>
      </div>
      <HeatmapView cells={data.yearlyHeatmap} />
      <BadgeGrid badges={data.badges} />
      <RecentAttemptsList attempts={data.recentAttempts} timezone={data.timezone} />
    </div>
  );
}
