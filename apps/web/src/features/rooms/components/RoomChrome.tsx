"use client";
import { ViewTransition, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, Files, Layers, ListChecks, Trophy, UserPlus, Users } from "lucide-react";
import { AvatarStack } from "@/components/ui/Avatars";
import { CountBadge } from "@/components/ui/Badges";
import { useFeedback } from "@/components/ui/Feedback";
import { useRoomUpdates } from "@/hooks/useRoomUpdates";
import type { SubjectRole } from "@/types/subject";
import { cardLook } from "@/features/subjects/cardLook";

export type RoomChromeProps = {
  roomId: string;
  name: string;
  description: string | null;
  cover: string | null;
  role: SubjectRole;
  isOwner: boolean;
  members: string[];
  memberCount: number;
  shareKey: string | null;
  children: React.ReactNode;
};

const TABS = [
  { label: "Files", path: "", section: "materials", icon: Files },
  { label: "Flashcards", path: "/flashcards", section: "flashcards", icon: Layers },
  { label: "Quizzes", path: "/quizzes", section: "quizzes", icon: ListChecks },
  { label: "Ranking", path: "/leaderboard", section: "leaderboard", icon: Trophy },
  { label: "Members", path: "/sharing", section: "members", icon: Users },
] as const;

export default function RoomChrome({ roomId, name, description, cover, role, members, memberCount, shareKey, children }: RoomChromeProps) {
  const pathname = usePathname();
  const updates = useRoomUpdates(roomId);
  const { toast } = useFeedback();
  const [copied, setCopied] = useState(false);
  const [pressed, setPressed] = useState<string | null>(null);
  const { tone, Icon } = cardLook({ id: roomId, name, cover });
  const base = `/subjects/${roomId}`;
  const path = pressed ?? pathname;
  const active = TABS.findLastIndex((t) => (t.path ? path.startsWith(base + t.path) : true));
  // Answering a quiz gets the whole sheet.
  const focused = /\/quizzes\/[^/]+\/take\//.test(pathname);
  // One quiz, deck or form: the big subject header steps aside so the work starts at the top.
  const inside = /\/(quizzes|flashcards)\/[^/]+/.test(path);

  useEffect(() => setPressed(null), [pathname]);

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/join/${shareKey}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({ title: "Invite link copied", body: "Send it to your classmates." });
    } catch {
      toast({ kind: "info", title: `Key: ${shareKey}`, body: "Your browser blocked copying. Share this key instead." });
    }
  }

  if (focused) return <div className="page max-md:-mb-24 max-md:flex max-md:min-h-[calc(100dvh-4rem)] max-md:flex-col max-md:!pb-0 max-md:*:flex max-md:*:flex-1 max-md:*:flex-col">{children}</div>;
  return (
    <div className="page">
      {inside ? <p className="truncate text-lg font-bold max-sm:hidden">{name}</p> : <ViewTransition name={`cover-${roomId}`} share="morph" default="none">
        <header className="subject-head" data-tone={tone}>
          <span aria-hidden className="subject-card-art"><Icon weight="fill" /></span>
          <h1 className="max-sm:line-clamp-3">{name}</h1>
          {description && <p className="subject-head-text max-sm:hidden">{description}</p>}
          <div className="subject-head-foot">
            <Link href={`${base}/sharing`} className="rounded-full" aria-label={`${memberCount} members. You are ${role === "owner" ? "the owner" : role === "editor" ? "an editor" : "a viewer"}.`}>
              <span className="sm:hidden"><AvatarStack names={members.slice(0, 2)} total={memberCount} size={32} /></span>
              <span className="max-sm:hidden"><AvatarStack names={members} total={memberCount} size={36} /></span>
            </Link>
            {shareKey && (
              <button type="button" onClick={copyInvite} className="btn subject-head-invite">
                {copied ? <Check size={18} /> : <UserPlus size={18} />} <span>{copied ? "Copied" : <>Invite<span className="max-lg:hidden"> classmates</span></>}</span>
              </button>
            )}
          </div>
        </header>
      </ViewTransition>}

      <nav aria-label="Subject" className={`relative grid grid-cols-5 border-b border-line lg:flex ${inside ? "mt-1 max-sm:hidden" : "mt-2 sm:mt-3"}`}>
        {TABS.map(({ label, path: p, section, icon: Icon }, i) => (
          <Link
            key={label}
            href={base + p}
            onClick={() => setPressed(base + p)}
            aria-current={i === active ? "page" : undefined}
            className={`relative flex min-h-14 items-center justify-center gap-1 rounded-t-xl font-semibold transition-colors max-lg:flex-col max-lg:text-[0.8125rem] max-lg:leading-none sm:max-lg:text-sm lg:min-h-12 lg:gap-2 lg:px-4 ${i === active ? "text-primary" : "text-ink-soft hover:text-ink"}`}
          >
            <Icon size={20} className="lg:size-[18px]" /> {label}
            {i !== active && <span className="max-lg:absolute max-lg:left-1/2 max-lg:top-0.5 max-lg:ml-1"><CountBadge count={updates[section] ?? 0} /></span>}
            {i === active && (
              <ViewTransition name="subject-tab" share="slide" default="none">
                <span aria-hidden className="absolute inset-x-2 -bottom-px h-[3px] rounded-full bg-primary" />
              </ViewTransition>
            )}
          </Link>
        ))}
      </nav>
      <div className={inside ? "sm:mt-6" : "mt-6"}>{children}</div>
    </div>
  );
}
