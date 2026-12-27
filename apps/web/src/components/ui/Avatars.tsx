const TONES = ["bg-primary text-white", "bg-sun text-ink", "bg-[#cbb8fb] text-ink", "bg-ink text-white", "bg-[#ffe08a] text-ink"];

export function toneFor(name: string): string {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return TONES[h % TONES.length];
}

/** A classmate's initial. The colour stays the same for the same person. */
export function Avatar({ name, size = 36, className = "" }: { name: string; size?: number; className?: string }) {
  return (
    <span
      title={name}
      aria-hidden
      className={`inline-grid shrink-0 place-items-center rounded-full font-bold ${toneFor(name)} ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

export function AvatarStack({ names, total, size = 28 }: { names: string[]; total: number; size?: number }) {
  const extra = total - names.length;
  return (
    <span className="flex items-center" role="img" aria-label={`${total} ${total === 1 ? "member" : "members"}`}>
      {names.map((n, i) => (
        <Avatar key={`${n}-${i}`} name={n} size={size} className={`ring-2 ring-surface ${i ? "-ml-2" : ""}`} />
      ))}
      {extra > 0 && <span className="tnum ml-1.5 text-sm font-semibold text-ink-soft">+{extra}</span>}
    </span>
  );
}
