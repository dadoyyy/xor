import Link from "next/link";
import type { RecentAttemptItem } from "@/services/progressService";

export default function RecentAttemptsList({ attempts, timezone }: { attempts: RecentAttemptItem[]; timezone: string }) {
  return (
    <section aria-labelledby="recent">
      <h2 id="recent" className="text-2xl">Recent quizzes</h2>
      {attempts.length === 0 ? (
        <p className="mt-2 text-ink-soft">Quizzes you take show up here.</p>
      ) : (
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {attempts.map((a) => {
            const graded = a.status === "graded";
            return (
              <li key={a.id}>
                <Link href={`/subjects/${a.subjectId}/quizzes/${a.quizId}${graded ? `/results/${a.id}` : ""}`} className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 py-3 sm:grid-cols-[minmax(0,1fr)_10rem_4rem]">
                  <span className="min-w-0 leading-tight">
                    <span className="block truncate font-bold group-hover:text-primary">{a.quizTitle}</span>
                    <span className="mt-0.5 block truncate text-[0.9375rem] text-ink-soft">{a.subjectName} · {new Date(a.submittedAt || a.startedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: timezone })}</span>
                  </span>
                  <span aria-hidden className="h-2 overflow-hidden rounded-full bg-primary-tint max-sm:hidden"><span className="grow-x block h-full origin-left rounded-full bg-primary" style={{ width: `${a.percentage ?? 0}%` }} /></span>
                  <span className="tnum text-right font-bold">{a.percentage != null ? `${a.percentage}%` : graded ? "Done" : "Continue"}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
