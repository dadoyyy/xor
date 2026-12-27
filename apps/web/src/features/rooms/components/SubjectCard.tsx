"use client";
import { ViewTransition } from "react";
import Link from "next/link";
import { useLinkStatus } from "next/link";
import { PushPinIcon } from "@phosphor-icons/react";
import { AvatarStack } from "@/components/ui/Avatars";
import { cardLook } from "@/features/subjects/cardLook";
import RoomCardMenu from "./RoomCardMenu";
import type { LibrarySubjectItem } from "../types";

const ROLE = { owner: "Yours", editor: "Can edit", viewer: "View only" } as const;

function Pending() {
  const { pending } = useLinkStatus();
  return pending ? <span className="spinner" aria-label="Opening" /> : null;
}

/** One flat colour, the name, and an icon that fits the subject. Opening it grows the card into the subject's header. */
export default function SubjectCard({ subject: s, meId, onPin, index = 0 }: { subject: LibrarySubjectItem; meId: string; onPin?: (id: string, pinned: boolean) => void; index?: number }) {
  const { tone, Icon } = cardLook(s);
  return (
    <li className="group relative grid has-[[aria-expanded=true]]:z-20" style={{ "--i": index } as React.CSSProperties}>
      <ViewTransition name={`cover-${s.id}`} share="morph" default="none">
        <Link href={`/subjects/${s.id}`} transitionTypes={["nav-forward"]} className="subject-card" data-tone={tone}>
          <span aria-hidden className="subject-card-art"><Icon weight="fill" /></span>
          <span className="subject-card-top">
            {s.newCount > 0 && <span className="subject-card-new">{s.newCount > 9 ? "9+" : s.newCount} new</span>}
            {s.pinned && <PushPinIcon size={20} weight="fill" role="img" aria-label="Pinned" />}
            <Pending />
          </span>
          <h3 className="line-clamp-3">{s.name}</h3>
          <span className="subject-card-role">{ROLE[s.role]}</span>
          <span className="subject-card-foot"><AvatarStack names={s.memberNames.slice(0, 3)} total={s.memberCount} /></span>
        </Link>
      </ViewTransition>
      <div className="subject-card-menu" data-tone={tone}>
        <RoomCardMenu
          room={{ id: s.id, name: s.name, description: s.description, owner_id: s.owner_id, role: s.role, cover: s.cover }}
          meId={meId}
          coversEnabled
          pinned={s.pinned}
          onPin={(p) => onPin?.(s.id, p)}
        />
      </div>
    </li>
  );
}
