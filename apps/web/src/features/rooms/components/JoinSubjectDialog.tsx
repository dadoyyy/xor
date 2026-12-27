"use client";
import { useState } from "react";
import Dialog from "@/components/ui/Dialog";
import Mascot from "@/components/ui/Mascot";
import { useFeedback } from "@/components/ui/Feedback";
import { useNav } from "@/hooks/useNav";
import { addSharedSubjectByKey } from "../services/roomService";

/** Accepts a bare key or a pasted invite link. */
function cleanKey(value: string): string {
  const fromLink = value.match(/\/join\/([^/?#\s]+)/i);
  return (fromLink ? decodeURIComponent(fromLink[1]) : value).trim().toUpperCase();
}

export default function JoinSubjectDialog({ onClose }: { onClose: () => void }) {
  const { go } = useNav();
  const { toast } = useFeedback();
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!key.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const id = await addSharedSubjectByKey(cleanKey(key));
      toast({ title: "You joined the subject" });
      go(`/subjects/${id}`, { refresh: true });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "That key didn't work. Check it with your classmate.");
      setBusy(false);
    }
  }

  return (
    <Dialog title="Join with a key" description="Ask a classmate for the key or the invite link of their subject." onClose={onClose} art={<Mascot name="winking" size={46} alt="" />}>
      <form onSubmit={submit} className="grid gap-4">
        <div>
          <label className="label" htmlFor="share-key-input">Key or invite link</label>
          <input
            id="share-key-input"
            data-autofocus
            className="input key-text"
            placeholder="XOR-7KQ2-M9DP"
            value={key}
            onChange={(e) => setKey(/\/join\//i.test(e.target.value) ? cleanKey(e.target.value) : e.target.value.toUpperCase())}
            maxLength={200}
            autoComplete="off"
            spellCheck={false}
            required
            disabled={busy}
          />
          <p className="hint mt-2">You join as a viewer: you can study, take quizzes and rank. The owner can make you an editor.</p>
        </div>
        {error && <p role="alert" className="notice notice-error">{error}</p>}
        <div className="dialog-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={busy || !key.trim()}>
            {busy && <span className="spinner" aria-hidden />} {busy ? "Joining" : "Join subject"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
