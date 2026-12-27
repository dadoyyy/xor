"use client";
import Select from "@/components/ui/Select";
import { useState } from "react";
import Dialog from "@/components/ui/Dialog";
import { useFeedback } from "@/components/ui/Feedback";
import { transferSubjectOwnership } from "../services/memberService";

export default function TransferOwnershipDialog({ subjectId, subjectName, candidates, onClose, onTransferred }: {
  subjectId: string;
  subjectName: string;
  candidates: { userId: string; username: string }[];
  onClose: () => void;
  onTransferred: () => void;
}) {
  const [userId, setUserId] = useState(candidates[0]?.userId ?? "");
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useFeedback();
  const next = candidates.find((c) => c.userId === userId);
  const matches = typed.trim().toLowerCase() === subjectName.trim().toLowerCase();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!next || !matches) return;
    setBusy(true);
    setError(null);
    try {
      await transferSubjectOwnership(subjectId, userId);
      toast({ title: `${next.username} is the new owner`, body: "You are now an editor." });
      onTransferred();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The owner couldn't be changed.");
      setBusy(false);
    }
  }

  return (
    <Dialog title="Change the owner" description="You become an editor and can no longer manage people or delete the subject." onClose={() => !busy && onClose()}>
      <form onSubmit={submit} className="grid gap-4">
        <div>
          <label className="label" htmlFor="new-owner">New owner</label>
          <Select id="new-owner" label="New owner" className="w-full" value={userId} onChange={setUserId} disabled={busy} options={candidates.map((c) => ({ value: c.userId, label: c.username }))} />
        </div>
        <div>
          <label className="label" htmlFor="confirm-name">Type {subjectName} to confirm</label>
          <input id="confirm-name" className="input" value={typed} onChange={(e) => setTyped(e.target.value)} disabled={busy} autoComplete="off" />
        </div>
        {error && <p role="alert" className="notice notice-error">{error}</p>}
        <div className="dialog-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button className="btn btn-danger" disabled={!matches || busy}>{busy && <span className="spinner" aria-hidden />} Change owner</button>
        </div>
      </form>
    </Dialog>
  );
}
