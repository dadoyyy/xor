"use client";
import Select from "@/components/ui/Select";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, CopyPlus, Eye, EyeOff, Link2, LogOut, RefreshCw, Trash2, UserMinus } from "lucide-react";
import { useNav } from "@/hooks/useNav";
import { useFeedback } from "@/components/ui/Feedback";
import { Avatar } from "@/components/ui/Avatars";
import { NewTag } from "@/components/ui/Badges";
import type { MemberRow } from "../types";
import { formatJoinedDate } from "../utils";
import { deleteSubject, regenerateSubjectShareKey, removeLibraryMember, setMemberRole, setSubjectSharing, updateSubjectDetails } from "../services/memberService";
import TransferOwnershipDialog from "./TransferOwnershipDialog";

const ROLE = { owner: "Owner", editor: "Editor", viewer: "Viewer" } as const;
const ROLE_HELP = {
  owner: "You own this subject.",
  editor: "You can add files, flashcards and quizzes.",
  viewer: "You can study everything here. Ask the owner if you want to add files.",
} as const;

const ROLES = [
  { value: "editor" as const, label: "Editor", note: "Adds files and makes quizzes" },
  { value: "viewer" as const, label: "Viewer", note: "Studies and takes quizzes" },
];

export default function SharingClient(props: {
  subjectId: string;
  subjectName: string;
  subjectDescription: string | null;
  meId: string;
  isOwner: boolean;
  role: "owner" | "editor" | "viewer";
  shareKey: string | null;
  shareEnabled: boolean;
  allowFork: boolean;
  forkedFrom?: { id: string | null; name: string | null } | null;
  members: MemberRow[];
}) {
  const { subjectId, meId, isOwner, role, members, forkedFrom } = props;
  const router = useRouter();
  const { go } = useNav();
  const { confirm, toast } = useFeedback();
  const [shareKey, setShareKey] = useState(props.shareKey);
  const [showKey, setShowKey] = useState(false);
  const [copied, setCopied] = useState<"key" | "link" | null>(null);
  const [sharing, setSharing] = useState({ join: props.shareEnabled, copy: props.allowFork });
  const [working, setWorking] = useState<string | null>(null);
  const [name, setName] = useState(props.subjectName);
  const [desc, setDesc] = useState(props.subjectDescription ?? "");
  const [transfer, setTransfer] = useState(false);
  const changed = name.trim() !== props.subjectName || desc.trim() !== (props.subjectDescription ?? "");
  const others = members.filter((m) => m.userId !== meId);

  async function run(label: string, fn: () => Promise<void>) {
    setWorking(label);
    try {
      await fn();
    } catch (e) {
      toast({ kind: "error", title: "That didn't work", body: e instanceof Error ? e.message : "Check your connection and try again." });
    } finally {
      setWorking(null);
    }
  }

  async function copy(what: "key" | "link") {
    try {
      await navigator.clipboard.writeText(what === "key" ? shareKey! : `${window.location.origin}/join/${shareKey}`);
      setCopied(what);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      setShowKey(true);
      toast({ kind: "info", title: "Your browser blocked copying", body: "The key is shown now, so you can copy it by hand." });
    }
  }

  const newKey = () =>
    run("key", async () => {
      if (!(await confirm({ title: "Make a new key?", body: "The old key and link stop working right away. Everyone already here stays in.", confirmLabel: "Make new key" }))) return;
      setShareKey(await regenerateSubjectShareKey(subjectId));
      setShowKey(true);
      toast({ title: "New key made" });
      router.refresh();
    });

  function toggle(which: "join" | "copy") {
    const before = sharing;
    const next = { ...before, [which]: !before[which] };
    setSharing(next);
    return run(which, async () => {
      try {
        await setSubjectSharing(subjectId, next.join, next.copy);
      } catch (e) {
        setSharing(before);
        throw e;
      }
      router.refresh();
    });
  }

  const changeRole = (m: MemberRow, next: "editor" | "viewer") =>
    run(`role-${m.userId}`, async () => {
      await setMemberRole(subjectId, m.userId, next);
      toast({ title: `${m.username} is now ${next === "editor" ? "an editor" : "a viewer"}` });
      router.refresh();
    });

  const remove = (m: MemberRow) =>
    run(`rm-${m.userId}`, async () => {
      if (!(await confirm({ title: `Remove ${m.username}?`, body: "They will need the key to join again.", confirmLabel: "Remove", danger: true }))) return;
      await removeLibraryMember(subjectId, m.userId);
      toast({ title: `${m.username} removed` });
      router.refresh();
    });

  const leave = () =>
    run("leave", async () => {
      if (!(await confirm({ title: "Leave this subject?", body: "It goes away from your subjects. You can come back with the key.", confirmLabel: "Leave", danger: true }))) return;
      await removeLibraryMember(subjectId, meId);
      toast({ title: "You left the subject" });
      go("/subjects", { replace: true, refresh: true });
    });

  const destroy = () =>
    run("delete", async () => {
      const ok = await confirm({ title: `Delete ${props.subjectName}?`, body: "Its files, flashcards, quizzes and scores are deleted for everyone. This can't be undone.", confirmLabel: "Delete subject", danger: true, typeToConfirm: props.subjectName });
      if (!ok) return;
      await deleteSubject(subjectId);
      toast({ title: "Subject deleted" });
      go("/subjects", { replace: true, refresh: true });
    });

  const fork = () =>
    run("fork", async () => {
      if (!(await confirm({ title: "Make your own copy?", body: "You get a private copy of the files, flashcards and quizzes that you can change.", confirmLabel: "Make a copy" }))) return;
      const res = await fetch(`/api/subjects/${subjectId}/fork`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "The copy couldn't be made.");
      toast({ title: "Copy made", body: `${data.name} is in your subjects.` });
      go(`/subjects/${data.id}`, { refresh: true });
    });

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    return run("save", async () => {
      await updateSubjectDetails(subjectId, name.trim(), desc.trim());
      toast({ title: "Subject saved" });
      router.refresh();
    });
  };

  return (
    <div className="grid items-start gap-x-8 gap-y-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      {/* phones: key first, then people, switches, details */}
      <section className="max-lg:contents">
        <div className="max-lg:order-2">
        <h2 className="text-xl">People <span className="tnum font-medium text-ink-soft">{members.length}</span></h2>
        <p className="mt-1 text-ink-soft">{ROLE_HELP[role]}</p>
        <ul className="mt-3 divide-y divide-line border-y border-line">
          {members.map((m) => (
            <li key={m.userId} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
              <Avatar name={m.username} size={44} />
              <div className="min-w-0 flex-1 basis-36 leading-tight">
                <p className="flex items-center gap-2 font-bold"><span className="truncate">{m.username}{m.userId === meId && <span className="font-medium text-ink-soft"> (you)</span>}</span> <NewTag show={!!m.isNew} /></p>
                <p className="mt-0.5 text-sm text-ink-soft">Joined {formatJoinedDate(m.joinedAt)}</p>
              </div>
              {isOwner && m.role !== "owner" ? (
                <div className="flex items-center gap-1">
                  <Select label={`Role of ${m.username}`} className="input-sm !w-32 font-semibold" align="end" value={m.role as "editor" | "viewer"} onChange={(role) => changeRole(m, role)} disabled={!!working} options={ROLES} />
                  <button type="button" className="icon-btn hover:!text-coral" onClick={() => remove(m)} disabled={!!working} aria-label={`Remove ${m.username}`} title="Remove"><UserMinus size={19} /></button>
                </div>
              ) : (
                <span className={`chip ${m.role === "owner" ? "chip-sun" : ""}`}>{ROLE[m.role as keyof typeof ROLE] ?? m.role}</span>
              )}
            </li>
          ))}
        </ul>
        {isOwner && <p className="hint mt-2">Editors can add files and make quizzes. Viewers can study and take them.</p>}
        </div>

        {isOwner && (
          <form onSubmit={save} className="grid max-w-xl gap-4 max-lg:order-4 lg:mt-10">
            <h2 className="text-xl">Subject details</h2>
            <div>
              <label className="label" htmlFor="subject-name">Name</label>
              <input id="subject-name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required />
            </div>
            <div>
              <label className="label" htmlFor="subject-desc">Description <span className="font-medium text-ink-soft">(optional)</span></label>
              <textarea id="subject-desc" className="input min-h-24" value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={280} placeholder="Tuesday and Thursday class with Prof. Reyes" />
            </div>
            <button className="btn btn-primary justify-self-start" disabled={!changed || !name.trim() || !!working}>{working === "save" && <span className="spinner" aria-hidden />} Save</button>
          </form>
        )}
      </section>

      <aside className="grid gap-4 max-lg:contents">
        {isOwner && (
          <section className="rounded-sheet bg-primary p-5 text-white max-lg:order-1">
            <h2 className="text-xl">Invite classmates</h2>
            <p className="mt-1">Anyone with this key can join as a viewer.</p>
            <div className="mt-4 flex items-center gap-1 rounded-2xl bg-white py-1.5 pl-4 pr-1.5 text-ink">
              <span className="key-text min-w-0 flex-1 truncate text-lg" aria-label={showKey ? undefined : "Key hidden"}>{showKey ? shareKey : "XOR-••••-••••"}</span>
              <button type="button" className="icon-btn" onClick={() => setShowKey(!showKey)} aria-label={showKey ? "Hide key" : "Show key"}>{showKey ? <EyeOff size={19} /> : <Eye size={19} />}</button>
              <button type="button" className="icon-btn" onClick={() => copy("key")} disabled={!shareKey} aria-label="Copy key">{copied === "key" ? <Check size={19} /> : <Copy size={19} />}</button>
            </div>
            <button type="button" className="btn btn-sun mt-2.5 w-full" onClick={() => copy("link")} disabled={!shareKey || !sharing.join}>{copied === "link" ? <Check size={18} /> : <Link2 size={18} />} {copied === "link" ? "Link copied" : "Copy invite link"}</button>
            <button type="button" className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg font-semibold underline-offset-4 hover:underline" onClick={newKey} disabled={!!working}><RefreshCw size={17} className={working === "key" ? "animate-spin" : ""} /> Make a new key</button>
          </section>
        )}
        {isOwner && (
          <section className="panel divide-y divide-line px-5 max-lg:order-3">
            <Switch on={sharing.join} busy={!!working} onClick={() => toggle("join")} label="Joining with the key" help={sharing.join ? "New classmates can join." : "Paused. Nobody new can join."} />
            <Switch on={sharing.copy} busy={!!working} onClick={() => toggle("copy")} label="Making copies" help={sharing.copy ? "Members can copy this subject." : "Members can't copy this subject."} />
          </section>
        )}
        {!isOwner && sharing.copy && (
          <section className="panel p-5 max-lg:order-5">
            <h2 className="text-lg">Want your own version?</h2>
            <p className="mt-1 text-ink-soft">Make a private copy of the files, flashcards and quizzes.</p>
            <button type="button" className="btn btn-primary mt-4 w-full" onClick={fork} disabled={!!working}>{working === "fork" ? <span className="spinner" aria-hidden /> : <CopyPlus size={18} />} Make a copy</button>
          </section>
        )}
        {forkedFrom?.name && <p className="px-1 text-ink-soft max-lg:order-6">Copied from {forkedFrom.name}</p>}
        <div className="grid justify-items-start px-1 max-lg:order-7">
          {isOwner && others.length > 0 && <button type="button" className="btn btn-ghost" onClick={() => setTransfer(true)}>Change the owner</button>}
          {isOwner ? (
            <button type="button" className="btn btn-ghost !text-coral" onClick={destroy} disabled={!!working}><Trash2 size={18} /> Delete subject</button>
          ) : (
            <button type="button" className="btn btn-ghost !text-coral" onClick={leave} disabled={!!working}><LogOut size={18} /> Leave subject</button>
          )}
        </div>
      </aside>

      {transfer && <TransferOwnershipDialog subjectId={subjectId} subjectName={props.subjectName} candidates={others} onClose={() => setTransfer(false)} onTransferred={() => { setTransfer(false); router.refresh(); }} />}
    </div>
  );
}

function Switch({ on, busy, onClick, label, help }: { on: boolean; busy: boolean; onClick: () => void; label: string; help: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={onClick} disabled={busy} className="flex w-full items-center gap-4 py-3.5 text-left">
      <span className="min-w-0 flex-1 leading-tight"><span className="block font-bold">{label}</span><span className="mt-0.5 block text-[0.9375rem] text-ink-soft">{help}</span></span>
      <span aria-hidden className={`flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors ${on ? "bg-primary" : "bg-line-strong"}`}><span className={`size-5 rounded-full bg-white transition-transform duration-200 ease-[var(--ease-out)] ${on ? "translate-x-5" : ""}`} /></span>
    </button>
  );
}
