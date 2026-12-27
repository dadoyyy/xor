import EmptyState from "@/components/ui/EmptyState";
import { Avatar } from "@/components/ui/Avatars";

export type LbRow = { userId: string; username: string; primary: string; secondary?: string; rank: number };

const STEP = ["h-28 bg-sun", "h-20 bg-canvas-deep", "h-14 bg-primary-tint"];

export default function Leaderboard({ rows, meId, empty, podium = false }: { rows: LbRow[]; meId: string; empty: string; podium?: boolean }) {
  if (!rows.length) return <EmptyState mascot="sleepy" title={empty} />;
  const top = podium && rows.length >= 3 ? rows.slice(0, 3) : [];
  const rest = rows.slice(top.length);
  return (
    <div>
      {top.length > 0 && (
        <ol className="mb-5 grid grid-cols-3 items-end gap-2 sm:gap-3">
          {[1, 0, 2].map((place) => {
            const r = top[place];
            return (
              <li key={r.userId} className="flex min-w-0 flex-col items-center text-center" style={{ order: place === 0 ? 2 : place === 1 ? 1 : 3 }}>
                <Avatar name={r.username} size={r.rank === 1 ? 68 : 54} />
                <span className="mt-2 w-full truncate font-bold">{r.userId === meId ? "You" : r.username}</span>
                <span className="tnum text-sm text-ink-soft">{r.primary}</span>
                <span className={`grow-y mt-2 grid w-full place-items-center rounded-t-2xl text-3xl font-extrabold ${STEP[Math.min(r.rank, 3) - 1]}`}>{r.rank}</span>
              </li>
            );
          })}
        </ol>
      )}
      {rest.length > 0 && (
        <ol className="grid gap-1">
          {rest.map((r) => {
            const me = r.userId === meId;
            return (
              <li key={r.userId} className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ${me ? "bg-sun-tint" : ""}`}>
                <span className={`tnum w-7 text-center font-bold ${r.rank === 1 ? "rounded-full bg-sun leading-7" : ""}`}>{r.rank}</span>
                <Avatar name={r.username} size={40} />
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate font-bold">{r.username}{me && <span className="font-medium text-ink-soft"> (you)</span>}</span>
                  {r.secondary && <span className="text-sm text-ink-soft">{r.secondary}</span>}
                </span>
                <span className="tnum font-bold">{r.primary}</span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
