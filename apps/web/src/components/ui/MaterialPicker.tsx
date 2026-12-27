"use client";
import { Check } from "lucide-react";

export type PickableMaterial = { id: string; title: string; pageCount: number | null };

export function CheckRow({ on, onClick, hint, compact, children }: { on: boolean; onClick: () => void; hint?: string | null; /** two per row on phones: no hint there */ compact?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      onClick={onClick}
      className={`flex min-h-14 w-full items-center rounded-2xl border-2 py-2 ${compact ? "gap-2 px-2.5 sm:gap-3 sm:px-3.5" : "gap-3 px-3.5"} text-left transition-colors ${on ? "border-primary bg-primary-tint" : "border-line bg-surface hover:border-line-strong"}`}
    >
      <span className={`grid size-6 shrink-0 place-items-center rounded-lg border-2 ${on ? "border-primary bg-primary text-white" : "border-line-strong"}`}>{on && <Check size={15} strokeWidth={3.5} className="pop" />}</span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block font-bold [overflow-wrap:anywhere]">{children}</span>
        {hint && <span className={`mt-0.5 block text-sm text-ink-soft ${compact ? "max-sm:hidden" : ""}`}>{hint}</span>}
      </span>
    </button>
  );
}

export default function MaterialPicker({ materials, selected, onChange }: { materials: PickableMaterial[]; selected: string[]; onChange: (ids: string[]) => void }) {
  const toggle = (id: string) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id].slice(0, 10));
  return (
    <fieldset>
      <legend className="label">Files to use</legend>
      <div className="grid grid-cols-1 gap-2">
        {materials.map((m) => <CheckRow key={m.id} on={selected.includes(m.id)} onClick={() => toggle(m.id)} hint={m.pageCount ? `${m.pageCount} pages` : null}>{m.title}</CheckRow>)}
      </div>
      {materials.length > 10 && <p className="hint mt-2">Pick up to 10.</p>}
    </fieldset>
  );
}

export function ChipGroup<T extends string>({ label, options, value, onChange }: { label: string; options: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="segmented" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button key={o.id} type="button" role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)} className="segment">{o.label}</button>
        ))}
      </div>
    </fieldset>
  );
}
