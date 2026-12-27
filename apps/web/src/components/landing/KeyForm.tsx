"use client";
import { useState } from "react";
import { useNav } from "@/hooks/useNav";

/** Got a key from a classmate? Go straight to its invite page. */
export default function KeyForm({ className = "" }: { className?: string }) {
  const { go, pending } = useNav();
  const [key, setKey] = useState("");
  const [error, setError] = useState(false);
  const clean = key.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return (
    <form
      noValidate
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        if (clean.length !== 11) return setError(true);
        go(`/join/${clean}`);
      }}
    >
      <div className={`flex items-center rounded-full bg-surface p-1 pl-5 outline-2 ${error ? "outline-coral" : "outline-transparent focus-within:outline-primary"}`}>
        <label htmlFor="landing-key" className="sr-only">Key from a classmate</label>
        <input id="landing-key" value={key} onChange={(e) => { setKey(e.target.value); setError(false); }} placeholder="XOR-ABCD-1234" autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-invalid={error} aria-describedby={error ? "landing-key-error" : undefined} className="h-11 w-[10.5rem] min-w-0 flex-1 bg-transparent font-semibold uppercase outline-none placeholder:font-normal placeholder:text-ink-soft" />
        <button className="btn btn-sun" disabled={pending}>{pending && <span className="spinner" aria-hidden />} Join</button>
      </div>
      {error && <p id="landing-key-error" role="alert" className="mt-1.5 w-fit rounded-full bg-surface px-3 text-left text-sm font-semibold text-coral">Keys look like XOR-ABCD-1234.</p>}
    </form>
  );
}
