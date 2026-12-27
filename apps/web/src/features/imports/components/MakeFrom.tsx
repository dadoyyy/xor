"use client";
import { useState } from "react";
import { ClipboardTextIcon, FilePdfIcon } from "@phosphor-icons/react";
import BackLink from "@/components/ui/BackLink";

type From = "files" | "text";

/** The New deck and New quiz pages: from this subject's files, or from text the student pastes. */
export default function MakeFrom({ title, back, start, files, text }: {
  title: string;
  back: { href: string; label: string };
  start: From;
  files: React.ReactNode;
  text: React.ReactNode;
}) {
  const [from, setFrom] = useState<From>(start);
  return (
    <div>
      <BackLink href={back.href}>{back.label}</BackLink>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2 className="text-2xl sm:text-3xl">{title}</h2>
        <div className="segmented" role="group" aria-label="Make it from">
          {([["files", "Your files", FilePdfIcon], ["text", "Pasted text", ClipboardTextIcon]] as const).map(([id, label, Icon]) => (
            <button key={id} type="button" className="segment" aria-pressed={from === id} onClick={() => setFrom(id)}>
              <Icon size={18} weight={from === id ? "fill" : "regular"} aria-hidden /> {label}
            </button>
          ))}
        </div>
      </div>
      {/* Both stay in place, so switching never loses what was typed or stops a deck being made. */}
      <div hidden={from !== "files"}>{files}</div>
      <div hidden={from !== "text"}>{text}</div>
    </div>
  );
}
