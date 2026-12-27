"use client";
import { useState } from "react";
import { useNav } from "@/hooks/useNav";
import { saveUsername } from "../services/authClientService";

export default function UsernameForm({ current, next = "/home" }: { current: string; next?: string }) {
  const { go, pending } = useNav();
  const [name, setName] = useState(current);
  const [working, setBusy] = useState(false);
  const busy = working || pending;
  const [error, setError] = useState<string | null>(null);
  const valid = /^[A-Za-z0-9_]{3,20}$/.test(name);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    setError(null);
    try {
      await saveUsername(name);
      go(next, { replace: true, refresh: true, enterApp: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="auth-fields">
      <div>
        <label className="label" htmlFor="username">Username</label>
        <input id="username" className="input auth-input text-lg font-semibold" value={name} onChange={(e) => setName(e.target.value.trim())} maxLength={20} autoComplete="username" autoCapitalize="none" spellCheck={false} aria-describedby="username-hint" autoFocus />
        <p id="username-hint" className="hint mt-1.5">3 to 20 letters, numbers or underscores.</p>
      </div>
      {error && <p role="alert" className="notice notice-error">{error}</p>}
      <button className="btn btn-primary btn-lg auth-go" disabled={!valid || busy}>{busy && <span className="spinner" aria-hidden />} {current ? "Save username" : "Start studying"}</button>
    </form>
  );
}
