"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import MaterialPicker, { ChipGroup, type PickableMaterial } from "@/components/ui/MaterialPicker";
import CorgiLoader from "@/components/mascot/CorgiLoader";
import InstructionsField from "@/components/ui/InstructionsField";
import { createFlashcardDeck } from "../services/flashcardService";
import type { DeckDifficulty } from "../types";

export default function NewDeckForm({ roomId, materials }: { roomId: string; materials: PickableMaterial[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>(materials.slice(0, 1).map((m) => m.id));
  const [count, setCount] = useState(20);
  const [difficulty, setDifficulty] = useState<DeckDifficulty>("medium");
  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [busy, setBusy] = useState(false);
  const [jobStage, setJobStage] = useState<"reading" | "flashcards">("reading");
  const [progress, setProgress] = useState(12);
  const [error, setError] = useState<string | null>(null);

  // Advance job stages (reading PDF -> generating flashcards) while busy
  useEffect(() => {
    if (!busy) {
      setJobStage("reading");
      setProgress(12);
      return;
    }

    const stageTimer = setTimeout(() => {
      setJobStage("flashcards");
    }, 3200);

    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev < 45) return prev + 7;
        if (prev < 82) return prev + 4;
        if (prev < 94) return prev + 1;
        return prev;
      });
    }, 650);

    return () => {
      clearTimeout(stageTimer);
      clearInterval(progressInterval);
    };
  }, [busy]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setJobStage("reading");
    setProgress(12);
    setError(null);
    try {
      const body = await createFlashcardDeck(roomId, {
        materialIds: selected,
        count,
        difficulty,
        title: title || undefined,
        instructions: instructions.trim() || undefined,
      });
      setProgress(100);
      router.push(`/subjects/${roomId}/flashcards/${body.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  }

  if (busy)
    return (
      <div className="flex min-h-[50dvh] flex-col items-center justify-center px-6 py-12 text-center">
        <CorgiLoader
          variant={jobStage}
          progress={progress}
          size={140}
        />
        <p className="mt-4 text-ink-soft">{jobStage === "reading" ? "Reading your files." : `Writing ${count} cards.`} Keep this page open.</p>
      </div>
    );

  return (
    <form onSubmit={submit}>
      <div className="mt-6 grid grid-cols-1 items-start gap-x-10 gap-y-8 lg:grid-cols-2">
        <MaterialPicker materials={materials} selected={selected} onChange={setSelected} />
        <div className="grid min-w-0 grid-cols-1 gap-8">
          <div>
            <label className="label" htmlFor="count">How many cards</label>
            <div className="flex items-center gap-4">
              <input id="count" type="range" min={5} max={50} step={5} value={count} onChange={(e) => setCount(+e.target.value)} className="h-11 min-w-0 flex-1 accent-[var(--primary)]" />
              <output htmlFor="count" className="tnum w-12 text-right text-3xl font-extrabold">{count}</output>
            </div>
          </div>
          <ChipGroup label="Level" value={difficulty} onChange={setDifficulty} options={[{ id: "easy", label: "Easy" }, { id: "medium", label: "Medium" }, { id: "hard", label: "Hard" }]} />
          <div>
            <label className="label" htmlFor="title">Deck name <span className="font-medium text-ink-soft">(optional)</span></label>
            <input id="title" className="input" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Chapter 4 terms" />
          </div>
          <InstructionsField value={instructions} onChange={setInstructions} />
        </div>
      </div>
      {error && <p role="alert" className="notice notice-error mt-6">{error}</p>}
      <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-line pt-5">
        <button className="btn btn-primary btn-lg max-sm:w-full" disabled={!selected.length}>Make deck</button>
        <p className="text-ink-soft">{selected.length ? `${count} cards from ${selected.length} ${selected.length === 1 ? "file" : "files"}` : "Pick at least one file."}</p>
      </div>
    </form>
  );
}
