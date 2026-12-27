"use client";
import { noteChange } from "@/lib/copyAge";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { startQuizAttempt } from "../services/quizService";

export default function StartQuizButton({ quizId, roomId, label, className = "btn-lg subject-head-invite mt-6 w-full sm:w-auto" }: { quizId: string; roomId: string; label: string; className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setBusy(true);
    setError(null);
    try {
      const body = await startQuizAttempt(quizId);
      noteChange();
      router.push(`/subjects/${roomId}/quizzes/${quizId}/take/${body.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't start the quiz.");
      setBusy(false);
    }
  }

  return (
    <>
      <button className={`btn ${className}`} onClick={start} disabled={busy}>
        {busy && <span className="spinner" aria-hidden />}
        {label}
      </button>
      {error && <p role="alert" className="notice notice-error mt-3">{error}</p>}
    </>
  );
}

