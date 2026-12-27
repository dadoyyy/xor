"use client";
import { ListChecksIcon } from "@phosphor-icons/react";
import { cardLook } from "@/features/subjects/cardLook";
import StartQuizButton from "./StartQuizButton";

/** The top of a quiz's page, in the colour of its subject. */
export default function QuizIntro({ subject, quizId, title, author, facts, note, action }: {
  subject: { id: string; name: string; cover: string | null };
  quizId: string;
  title: string;
  author: string;
  facts: (readonly [string, string])[];
  note: string;
  action: string;
}) {
  return (
    <section className="subject-head" data-tone={cardLook(subject).tone}>
      <span aria-hidden className="subject-card-art"><ListChecksIcon weight="bold" /></span>
      <h2>{title}</h2>
      <p className="mt-1.5">Made by {author}</p>
      <dl className="quiz-facts">
        {facts.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse justify-end"><dt>{label}</dt><dd className="tnum">{value}</dd></div>
        ))}
      </dl>
      <div className="mt-auto">
        <StartQuizButton quizId={quizId} roomId={subject.id} label={action} />
        <p className="subject-head-text !mt-3 max-sm:!max-w-[calc(100%-5rem)]">{note}</p>
      </div>
    </section>
  );
}
