"use client";
import { useEffect, useState } from "react";
import { KeyRound, Plus } from "lucide-react";
import Mascot, { type MascotName } from "@/components/ui/Mascot";
import CreateSubjectDialog from "./CreateSubjectDialog";
import JoinSubjectDialog from "./JoinSubjectDialog";
import SubjectCard from "./SubjectCard";
import type { LibrarySubjectItem } from "../types";

export type { LibrarySubjectItem } from "../types";
export type LibraryTab = "all" | "mine" | "shared" | "pinned";

const TABS: { id: LibraryTab; label: string; match: (s: LibrarySubjectItem) => boolean }[] = [
  { id: "all", label: "All", match: () => true },
  { id: "mine", label: "Mine", match: (s) => s.role === "owner" },
  { id: "shared", label: "Shared", match: (s) => s.role !== "owner" },
  { id: "pinned", label: "Pinned", match: (s) => s.pinned },
];

export default function LibraryClient({ subjects: initial, meId, initialSearch = "", initialTab = "all", missing = false }: { subjects: LibrarySubjectItem[]; meId: string; initialSearch?: string; initialTab?: LibraryTab; missing?: boolean }) {
  const [subjects, setSubjects] = useState(initial);
  const [tab, setTab] = useState<LibraryTab>(TABS.some((t) => t.id === initialTab) ? initialTab : "all");
  const [search, setSearch] = useState(initialSearch);
  const [dialog, setDialog] = useState<"create" | "join" | null>(null);
  useEffect(() => setSubjects(initial), [initial]);
  useEffect(() => setSearch(initialSearch), [initialSearch]);
  useEffect(() => {
    const on = (e: Event) => setSearch((e as CustomEvent<string>).detail ?? "");
    window.addEventListener("xor:global-search", on);
    return () => window.removeEventListener("xor:global-search", on);
  }, []);

  const q = search.trim().toLowerCase();
  const shown = subjects.filter((s) => TABS.find((t) => t.id === tab)!.match(s) && (!q || `${s.name} ${s.description ?? ""}`.toLowerCase().includes(q)));

  function clearSearch() {
    setSearch("");
    window.dispatchEvent(new CustomEvent("xor:global-search", { detail: "" }));
    window.history.replaceState(null, "", "/subjects");
  }
  function pin(id: string, pinned: boolean) {
    setSubjects((all) => all.map((s) => (s.id === id ? { ...s, pinned } : s)).sort((a, b) => Number(b.pinned) - Number(a.pinned)));
  }

  const empty: { mascot: MascotName; title: string; text: string; action: string; onClick: () => void } = q
    ? { mascot: "confused", title: `Nothing matches "${search.trim()}"`, text: "Try a shorter word or part of the subject's name.", action: "Clear search", onClick: clearSearch }
    : tab === "pinned"
      ? { mascot: "sleepy", title: "No pinned subjects", text: "Open the menu on a subject and choose Pin to keep it on top.", action: "Show all subjects", onClick: () => setTab("all") }
      : tab === "shared"
        ? { mascot: "winking", title: "Nothing shared with you yet", text: "Ask a classmate for the key to their subject.", action: "Join with a key", onClick: () => setDialog("join") }
        : { mascot: "excited", title: "Start your first subject", text: "Add your class files, then turn them into flashcards and quizzes for your group.", action: "New subject", onClick: () => setDialog("create") };

  return (
    <div className="page">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[2rem] sm:text-4xl">Subjects</h1>
        <div className="flex gap-2 max-sm:w-full max-sm:*:flex-1">
          <button type="button" onClick={() => setDialog("join")} className="btn btn-secondary"><KeyRound size={18} /> Join with a key</button>
          <button type="button" onClick={() => setDialog("create")} className="btn btn-primary"><Plus size={18} /> New subject</button>
        </div>
      </header>

      {missing && <p role="alert" className="notice mt-5 bg-sun-tint">That subject doesn't exist, or you're no longer in it. Ask for a new key if you need back in.</p>}

      <div className="mt-6">
        <div className="segmented max-sm:!grid max-sm:grid-cols-4 max-sm:*:!px-1" role="group" aria-label="Filter subjects">
          {TABS.map((t) => (
            <button key={t.id} type="button" aria-pressed={tab === t.id} className="segment" onClick={() => setTab(t.id)}>
              {t.label} <span className="tnum font-medium opacity-70">{subjects.filter(t.match).length}</span>
            </button>
          ))}
        </div>
      </div>

      {shown.length ? (
        <ul key={tab} className="stagger mt-6 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {shown.map((s, i) => <SubjectCard key={s.id} subject={s} meId={meId} onPin={pin} index={i} />)}
        </ul>
      ) : (
        <div className="panel mt-6 flex flex-col items-center px-6 py-12 text-center" data-surface="neutral">
          <Mascot name={empty.mascot} size={104} alt="" />
          <h2 className="mt-5 text-xl">{empty.title}</h2>
          <p className="mt-1.5 max-w-sm text-ink-soft">{empty.text}</p>
          <button type="button" onClick={empty.onClick} className="btn btn-primary mt-5">{empty.action}</button>
        </div>
      )}

      {dialog === "create" && <CreateSubjectDialog onClose={() => setDialog(null)} />}
      {dialog === "join" && <JoinSubjectDialog onClose={() => setDialog(null)} />}
    </div>
  );
}
