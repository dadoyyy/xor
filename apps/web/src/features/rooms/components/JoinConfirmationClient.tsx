"use client";
import { useState } from "react";
import Link from "next/link";
import { useNav } from "@/hooks/useNav";

export default function JoinConfirmationClient({ subjectId, name, description, ownerUsername, memberCount, cleanKey, signedIn }: {
  subjectId: string;
  name: string;
  description: string | null;
  ownerUsername: string | null;
  memberCount: number;
  cleanKey: string;
  signedIn: boolean;
}) {
  const { go, pending } = useNav();
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = working || pending;
  const next = encodeURIComponent(`/join/${cleanKey}`);

  async function join() {
    setWorking(true);
    setError(null);
    try {
      const res = await fetch("/api/subjects/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: cleanKey }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "You couldn't be added. Try again.");
      go(`/subjects/${data.subjectId || subjectId}`, { replace: true, refresh: true, enterApp: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "You couldn't be added. Try again.");
    }
    setWorking(false);
  }

  return (
    <>
      <p className="text-ink-soft">{ownerUsername ? `${ownerUsername} invited you to` : "You're invited to"}</p>
      <h1 className="mt-1 text-3xl [overflow-wrap:anywhere]">{name}</h1>
      {description && <p className="mt-2 text-ink-soft">{description}</p>}
      <p className="mt-3 font-semibold">{memberCount} {memberCount === 1 ? "person is" : "people are"} in this subject</p>
      {error && <p role="alert" className="notice notice-error mt-4 text-left">{error}</p>}
      <div className="mt-6 grid gap-2">
        {signedIn ? (
          <>
            <button type="button" onClick={join} disabled={busy} className="btn btn-primary btn-lg auth-go">{busy && <span className="spinner" aria-hidden />} Join subject</button>
            <Link href="/subjects" className="btn btn-ghost">Not now</Link>
          </>
        ) : (
          <>
            <Link href={`/signup?next=${next}`} className="btn btn-primary btn-lg auth-go">Create an account to join</Link>
            <Link href={`/login?next=${next}`} className="btn btn-ghost">I already have an account</Link>
          </>
        )}
      </div>
    </>
  );
}
