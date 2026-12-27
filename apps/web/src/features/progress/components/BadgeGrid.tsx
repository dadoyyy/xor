import Image from "next/image";
import type { BadgeDefinition } from "@/features/progress/lib/badges";

export default function BadgeGrid({ badges }: { badges: BadgeDefinition[] }) {
  const sorted = [...badges].sort((a, b) => Number(b.unlocked) - Number(a.unlocked));
  return (
    <section aria-labelledby="badges">
      <h2 id="badges" className="text-2xl">Badges <span className="tnum text-lg font-medium text-ink-soft">{badges.filter((b) => b.unlocked).length} of {badges.length}</span></h2>
      <ul className="stagger mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 max-sm:[&>:last-child:nth-child(odd)]:col-span-2">
        {sorted.map((b, i) => (
          <li key={b.id} style={{ "--i": i } as React.CSSProperties} className={`flex flex-col items-center rounded-card px-3 pb-5 pt-4 text-center ${b.unlocked ? "bg-sun-tint" : "bg-wash"}`}>
            <Image src={b.icon} alt="" width={96} height={96} className={`h-24 w-auto object-contain ${b.unlocked ? "" : "opacity-45 grayscale"}`} />
            <h3 className="mt-2 text-base leading-tight">{b.name}</h3>
            <p className="mt-1 text-sm leading-snug text-ink-soft">{b.description}</p>
            {!b.unlocked && <p className="tnum mt-2 text-sm font-semibold">{b.progressText}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
