"use client";

import { useEffect, useState } from "react";
import { FlameIcon } from "@phosphor-icons/react";
import Mascot from "@/components/ui/Mascot";

export type StreakData = {
  currentStreak: number;
  longestStreak: number;
  todayQualified: boolean;
  timezone: string;
};

export const STREAK_UPDATED_EVENT = "xor:streak-updated";

/** Updates the streak badge immediately across the shell without reloading or router.refresh() */
export function emitStreakUpdate(streak: Partial<StreakData>) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(STREAK_UPDATED_EVENT, { detail: streak }));
  }
}

export default function StreakBadge({ streak: initialStreak }: { streak?: StreakData | null }) {
  const [streak, setStreak] = useState<StreakData | null>(initialStreak ?? null);
  const [showTooltip, setShowTooltip] = useState(false);

  useEffect(() => {
    if (initialStreak) {
      setStreak(initialStreak);
    }
  }, [initialStreak]);

  useEffect(() => {
    const handleUpdate = (e: Event) => {
      const detail = (e as CustomEvent<Partial<StreakData>>).detail;
      if (detail) {
        setStreak((prev) => ({
          currentStreak: detail.currentStreak ?? prev?.currentStreak ?? 0,
          longestStreak: detail.longestStreak ?? prev?.longestStreak ?? 0,
          todayQualified: detail.todayQualified ?? prev?.todayQualified ?? true,
          timezone: detail.timezone ?? prev?.timezone ?? "UTC",
        }));
      }
    };
    window.addEventListener(STREAK_UPDATED_EVENT, handleUpdate);
    return () => window.removeEventListener(STREAK_UPDATED_EVENT, handleUpdate);
  }, []);

  const count = streak?.currentStreak ?? 0;
  const done = streak?.todayQualified ?? false;
  const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

  return (
    <div className="relative" onMouseLeave={() => setShowTooltip(false)}>
      <button
        type="button"
        onClick={() => setShowTooltip((o) => !o)}
        onMouseEnter={() => setShowTooltip(true)}
        onBlur={() => setShowTooltip(false)}
        aria-expanded={showTooltip}
        aria-label={`Study streak: ${days(count)}. ${done ? "Today is done." : "Not studied yet today."}`}
        className={`tnum flex h-11 items-center gap-1.5 rounded-full px-3.5 font-bold transition-colors ${done ? "bg-sun" : "bg-surface hover:bg-primary-tint"}`}
      >
        <FlameIcon size={20} weight="fill" className={done ? "" : "text-line-strong"} />
        {count}
      </button>
      {showTooltip && (
        <div role="tooltip" className="absolute right-0 top-full z-50 w-72 pt-2">
          <div className="floating menu-in p-4" data-surface="white">
            <div className="flex items-center gap-3">
              <Mascot name={done ? "proud" : "thinking"} size={42} alt="" />
              <div>
                <p className="font-bold leading-snug">{done ? "Today counts" : count > 0 ? "Keep it going today" : "Start a streak"}</p>
                <p className="text-sm text-ink-soft">{done ? "See you again tomorrow." : "Review 5 cards or finish a quiz."}</p>
              </div>
            </div>
            <dl className="tnum mt-4 grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-xl bg-wash px-3 py-2"><dt className="text-ink-soft">Now</dt><dd className="font-bold">{days(count)}</dd></div>
              <div className="rounded-xl bg-wash px-3 py-2"><dt className="text-ink-soft">Best</dt><dd className="font-bold">{days(streak?.longestStreak ?? count)}</dd></div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
