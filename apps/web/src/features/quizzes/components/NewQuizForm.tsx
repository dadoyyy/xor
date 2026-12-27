"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import MaterialPicker, { CheckRow, ChipGroup, type PickableMaterial } from "@/components/ui/MaterialPicker";
import CorgiLoader from "@/components/mascot/CorgiLoader";
import { QUESTION_TYPES, type QType } from "@/utils/questions";
import InstructionsField from "@/components/ui/InstructionsField";
import { createQuiz } from "../services/quizService";
import type { QuizDifficulty } from "../types";

export default function NewQuizForm({ roomId, materials }: { roomId: string; materials: PickableMaterial[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>(materials.slice(0, 1).map((m) => m.id));
  const [types, setTypes] = useState<QType[]>(["multiple_choice", "true_false", "identification"]);
  const [count, setCount] = useState(15);
  const [difficulty, setDifficulty] = useState<QuizDifficulty>("medium");
  const [timed, setTimed] = useState(false);
  const [minutes, setMinutes] = useState(20);
  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleType = (t: QType) => setTypes((ts) => (ts.includes(t) ? ts.filter((x) => x !== t) : [...ts, t]));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const body = await createQuiz(roomId, {
        materialIds: selected,
        types,
        count,
        difficulty,
        timeLimitMinutes: timed ? minutes : null,
        title: title || undefined,
        instructions: instructions.trim() || undefined,
      });
      router.push(`/subjects/${roomId}/quizzes/${body.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  }

  if (busy)
    return (
      <div className="flex min-h-[50dvh] flex-col items-center justify-center px-6 py-12 text-center">
        <CorgiLoader variant="reading" size={140} />
        <p className="mt-3 text-sm text-ink-soft">
          {count > 20 ? "Big quizzes are written in batches and can take 1–3 minutes." : "This usually takes under a minute."}{instructions.trim() ? " Your instructions are being applied first." : ""} Keep this page open.
        </p>
      </div>
    );

  return (
    <form onSubmit={submit}>
      <div className="mt-6 grid grid-cols-1 items-start gap-x-10 gap-y-8 lg:grid-cols-2">
        <div className="grid min-w-0 grid-cols-1 gap-8">
          <MaterialPicker materials={materials} selected={selected} onChange={setSelected} />
          <fieldset>
            <legend className="label">Question types</legend>
            <div className="grid grid-cols-2 gap-2">
              {QUESTION_TYPES.map((t) => (
                <CheckRow key={t.id} on={types.includes(t.id)} onClick={() => toggleType(t.id)} hint={t.hint} compact>{t.label}</CheckRow>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-8">
          <div>
            <label className="label" htmlFor="count">How many questions</label>
            <div className="flex items-center gap-4">
              <input id="count" type="range" min={5} max={50} step={5} value={count} onChange={(e) => setCount(+e.target.value)} className="h-11 min-w-0 flex-1 accent-[var(--primary)]" />
              <output htmlFor="count" className="tnum w-12 text-right text-3xl font-extrabold">{count}</output>
            </div>
          </div>
          <ChipGroup label="Level" value={difficulty} onChange={setDifficulty} options={[{ id: "easy", label: "Easy" }, { id: "medium", label: "Medium" }, { id: "hard", label: "Hard" }, { id: "mixed", label: "Mixed" }]} />
          <div>
            <label className="flex min-h-11 items-center gap-3 font-bold">
              <input type="checkbox" checked={timed} onChange={(e) => setTimed(e.target.checked)} className="size-5 accent-[var(--primary)]" /> Set a time limit
            </label>
            {timed && (
              <div className="fade-in mt-1 flex items-center gap-2.5">
                <input type="number" min={1} max={240} className="input tnum !w-24" value={minutes} onChange={(e) => setMinutes(Math.max(1, Math.min(240, +e.target.value || 1)))} aria-label="Minutes" /> minutes
              </div>
            )}
          </div>
          <div>
            <label className="label" htmlFor="title">Quiz name <span className="font-medium text-ink-soft">(optional)</span></label>
            <input id="title" className="input" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Midterm review" />
          </div>
          <InstructionsField value={instructions} onChange={setInstructions} />
        </div>
      </div>

      {error && <p role="alert" className="notice notice-error mt-6">{error}</p>}
      <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-line pt-5">
        <button className="btn btn-primary btn-lg max-sm:w-full" disabled={!selected.length || !types.length}>Make quiz</button>
        <p className="text-ink-soft">{!selected.length ? "Pick at least one file." : !types.length ? "Pick at least one question type." : `${count} questions from ${selected.length} ${selected.length === 1 ? "file" : "files"}`}</p>
      </div>
    </form>
  );
}
