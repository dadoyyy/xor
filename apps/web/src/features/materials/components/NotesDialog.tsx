"use client";
import Dialog from "@/components/ui/Dialog";
import Markdown from "@/components/ui/Markdown";

/** Reader for the notes made from a file. */
export default function NotesDialog({ title, content, onClose }: { title: string; content: string | null; onClose: () => void }) {
  return (
    <Dialog title={title} description="Flashcards and quizzes are made from these notes." onClose={onClose} wide>
      {content === null ? (
        <div className="grid gap-3" aria-label="Loading notes">
          {["w-2/3 h-7", "w-full h-4", "w-11/12 h-4", "w-4/5 h-4", "w-1/2 h-6 mt-3", "w-full h-4", "w-3/4 h-4"].map((c) => <div key={c} className={`skeleton ${c}`} />)}
        </div>
      ) : content.trim() ? (
        <div className="max-w-[70ch]"><Markdown text={content} /></div>
      ) : (
        <p className="text-ink-soft">No notes were saved for this file.</p>
      )}
    </Dialog>
  );
}
