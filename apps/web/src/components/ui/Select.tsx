"use client";
import { useEffect, useId, useRef, useState } from "react";
import { CaretDownIcon, CheckIcon } from "@phosphor-icons/react";
import Popup from "./Popup";

export type SelectOption<T extends string = string> = { value: T; label: string; note?: string };

/** xor's own dropdown. Arrow keys, Home, End, Enter, Escape and typing the first letters all work. */
export default function Select<T extends string>({ id, label, value, options, onChange, disabled, placeholder = "Choose", align, className = "" }: {
  id?: string;
  /** Read out with the chosen option. Give it even when a visible label exists. */
  label: string;
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
  placeholder?: string;
  align?: "start" | "end";
  className?: string;
}) {
  const uid = useId();
  const list = `${uid}-list`;
  const button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const now = options.findIndex((o) => o.value === value);
  const [at, setAt] = useState(now);
  const typed = useRef({ text: "", when: 0 });

  function show() {
    setAt(Math.max(now, 0));
    setOpen(true);
  }
  function choose(i: number) {
    const option = options[i];
    setOpen(false);
    if (option && option.value !== value) onChange(option.value);
  }
  useEffect(() => {
    if (open) document.getElementById(`${uid}-${at}`)?.scrollIntoView({ block: "nearest" });
  }, [open, at, uid]);

  function onKey(e: React.KeyboardEvent) {
    const last = options.length - 1;
    const move: Record<string, number> = { ArrowDown: Math.min(at + 1, last), ArrowUp: Math.max(at - 1, 0), Home: 0, End: last };
    if (e.key === "Escape" && open) {
      e.preventDefault();
      e.stopPropagation(); // the pop-up behind stays open
      return setOpen(false);
    }
    if (e.key in move) {
      e.preventDefault();
      return open ? setAt(move[e.key]) : show();
    }
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      return open ? choose(at) : show();
    }
    if (e.key === "Tab" && open) return choose(at);
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      const t = typed.current;
      t.text = Date.now() - t.when > 700 ? e.key : t.text + e.key;
      t.when = Date.now();
      const hit = options.findIndex((o) => o.label.toLowerCase().startsWith(t.text.toLowerCase()));
      if (hit < 0) return;
      setAt(hit);
      if (!open) setOpen(true);
    }
  }

  return (
    <>
      <button
        ref={button}
        id={id}
        type="button"
        role="combobox"
        disabled={disabled}
        aria-label={`${label}: ${options[now]?.label ?? placeholder}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? list : undefined}
        aria-activedescendant={open ? `${uid}-${at}` : undefined}
        className={`input picker ${className}`}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKey}
        onBlur={() => setOpen(false)}
      >
        <span className={`min-w-0 flex-1 truncate ${now < 0 ? "text-ink-soft" : ""}`}>{options[now]?.label ?? placeholder}</span>
        <CaretDownIcon size={16} weight="bold" aria-hidden className="picker-caret" />
      </button>
      {open && (
        <Popup anchor={button} onClose={() => setOpen(false)} width="match" align={align} id={list} role="listbox" aria-label={label} onMouseDown={(e) => e.preventDefault()}>
          {options.map((o, i) => (
            <div key={o.value} id={`${uid}-${i}`} role="option" aria-selected={i === now} data-at={i === at || undefined} className="popup-row" onPointerMove={() => at !== i && setAt(i)} onClick={() => choose(i)}>
              <span className="min-w-0 flex-1"><span className="block truncate">{o.label}</span>{o.note && <span className="block text-sm font-normal text-ink-soft">{o.note}</span>}</span>
              {i === now && <CheckIcon size={18} weight="bold" aria-hidden className="shrink-0 text-primary" />}
            </div>
          ))}
        </Popup>
      )}
    </>
  );
}
