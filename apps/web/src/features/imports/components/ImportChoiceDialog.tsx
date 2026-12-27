"use client";
import Link from "next/link";
import { CardsThreeIcon, ListChecksIcon } from "@phosphor-icons/react";
import Dialog from "@/components/ui/Dialog";

/** From Files: what should the pasted text become? */
export default function ImportChoiceDialog({ subjectId, onClose }: { subjectId: string; onClose: () => void }) {
  return (
    <Dialog title="Import text" description="Use our prompt in any AI, then paste its answer." onClose={onClose}>
      <div className="grid gap-3 pb-1 sm:grid-cols-2">
        <Link data-autofocus href={`/subjects/${subjectId}/flashcards/new?from=text`} className="btn btn-primary btn-lg"><CardsThreeIcon size={22} weight="fill" aria-hidden /> Flashcards</Link>
        <Link href={`/subjects/${subjectId}/quizzes/new?from=text`} className="btn btn-sun btn-lg"><ListChecksIcon size={22} weight="bold" aria-hidden /> Quiz</Link>
      </div>
    </Dialog>
  );
}
