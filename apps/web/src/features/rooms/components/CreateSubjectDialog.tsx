"use client";
import { useState } from "react";
import Dialog from "@/components/ui/Dialog";
import Mascot from "@/components/ui/Mascot";
import { useFeedback } from "@/components/ui/Feedback";
import { useNav } from "@/hooks/useNav";
import { createNewSubject } from "../services/roomService";

export default function CreateSubjectDialog({ onClose }: { onClose: () => void }) {
  const { go } = useNav();
  const { toast } = useFeedback();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const id = await createNewSubject(name.trim(), description.trim() || null);
      toast({ title: "Subject created" });
      go(`/subjects/${id}`, { refresh: true });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The subject wasn't created. Try again.");
      setBusy(false);
    }
  }

  return (
    <Dialog title="New subject" description="One place for a class: files, flashcards, quizzes and your group." onClose={onClose} art={<Mascot name="excited" size={46} alt="" />}>
      <form onSubmit={submit} className="grid gap-4">
        <div>
          <label className="label" htmlFor="sub-name">Name</label>
          <input id="sub-name" data-autofocus className="input" placeholder="Organic Chemistry" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required disabled={busy} />
        </div>
        <div>
          <label className="label" htmlFor="sub-desc">Description <span className="font-normal text-ink-soft">(optional)</span></label>
          <textarea id="sub-desc" className="input resize-none" rows={2} placeholder="Section, professor, or what the exam covers" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={280} disabled={busy} />
        </div>
        {error && <p role="alert" className="notice notice-error">{error}</p>}
        <div className="dialog-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={busy || !name.trim()}>
            {busy && <span className="spinner" aria-hidden />} {busy ? "Creating" : "Create subject"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
