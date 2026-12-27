/** How many new things there are. Renders nothing at 0. */
export function CountBadge({ count, className = "" }: { count: number; className?: string }) {
  if (!count) return null;
  return (
    <span className={`tnum pop inline-grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-sun px-1.5 text-xs font-bold leading-none text-ink ${className}`} aria-label={`${count} new`}>
      {count > 9 ? "9+" : count}
    </span>
  );
}

/** Marks items added since you last looked. */
export function NewTag({ show }: { show: boolean }) {
  return show ? <span className="chip shrink-0 bg-sun text-ink">New</span> : null;
}
