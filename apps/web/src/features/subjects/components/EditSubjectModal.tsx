"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Check, Dices } from "lucide-react";
import Dialog from "@/components/ui/Dialog";
import { cardLook } from "../cardLook";
import { useFeedback } from "@/components/ui/Feedback";
import {
  COVERS,
  CORGI_COVERS,
  PATTERN_COVERS,
  getCover,
  getRandomCover,
  hasCoverAsset,
  coverStyle,
  type CoverDefinition,
} from "../covers";
import { updateRoomInfo, setMyRoomCover } from "@/features/rooms/services/roomService";
import type { RoomSummary } from "@/features/rooms/types";

export interface EditSubjectModalProps {
  room: RoomSummary;
  coversEnabled?: boolean;
  onClose: () => void;
  onSuccess?: (updatedCover: string, name?: string, desc?: string) => void;
}

type TabType = "all" | "corgi" | "pattern";

export default function EditSubjectModal({
  room,
  coversEnabled = true,
  onClose,
  onSuccess,
}: EditSubjectModalProps) {
  const router = useRouter();
  const { confirm, toast } = useFeedback();

  const isOwner = room.role === "owner";
  const startCover = getCover(room.cover, room.id).id;

  const [name, setName] = useState(room.name);
  const [desc, setDesc] = useState(room.description ?? "");
  const [cover, setCover] = useState(startCover);
  const [activeTab, setActiveTab] = useState<TabType>("all");
  const [busy, setBusy] = useState(false);

  const radioRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  // The card as it will look, while typing the name or trying covers.
  const look = cardLook({ id: room.id, name, cover: cover === startCover ? room.cover : cover });

  const hasChanges =
    cover !== startCover ||
    (isOwner && (name !== room.name || desc !== (room.description ?? "")));

  // Filter covers by category tab
  const displayedCovers: CoverDefinition[] =
    activeTab === "all"
      ? COVERS
      : activeTab === "corgi"
        ? CORGI_COVERS
        : PATTERN_COVERS;

  // Safe dismiss with unsaved changes confirmation
  const handleRequestClose = async () => {
    if (busy) return;
    if (hasChanges) {
      const ok = await confirm({
        title: "Leave without saving?",
        body: "Your changes to this subject will be lost.",
        confirmLabel: "Leave",
        danger: true,
      });
      if (!ok) return;
    }
    onClose();
  };

  // Arrow key navigation across 3-column radiogroup
  const handleKeyDownRadiogroup = (
    e: React.KeyboardEvent,
    currentIndex: number
  ) => {
    const count = displayedCovers.length;
    let nextIndex = -1;

    if (e.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % count;
    } else if (e.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + count) % count;
    } else if (e.key === "ArrowDown") {
      nextIndex = currentIndex + 3 < count ? currentIndex + 3 : currentIndex;
    } else if (e.key === "ArrowUp") {
      nextIndex = currentIndex - 3 >= 0 ? currentIndex - 3 : currentIndex;
    } else if (e.key === "Home") {
      nextIndex = 0;
    } else if (e.key === "End") {
      nextIndex = count - 1;
    }

    if (nextIndex !== -1 && nextIndex !== currentIndex) {
      e.preventDefault();
      const target = displayedCovers[nextIndex];
      setCover(target.id);
      radioRefs.current.get(target.id)?.focus();
    }
  };

  // Surprise me randomizer
  const handleSurpriseMe = () => {
    const random = getRandomCover(cover);
    setCover(random.id);
    // Switch to category if not visible in current tab
    if (activeTab === "corgi" && random.category !== "corgi") {
      setActiveTab("all");
    } else if (activeTab === "pattern" && random.category !== "pattern") {
      setActiveTab("all");
    }
    radioRefs.current.get(random.id)?.focus();
  };

  // Save changes
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);

    try {
      if (isOwner && (name !== room.name || desc !== (room.description ?? ""))) {
        await updateRoomInfo(room.id, name.trim(), desc.trim());
      }
      if (coversEnabled && cover !== startCover) {
        await setMyRoomCover(room.id, cover);
      }

      // Optimistic update callback
      onSuccess?.(cover, name, desc);

      toast({
        title: isOwner ? "Subject saved" : "Cover saved",
        body:
          coversEnabled && cover !== startCover
            ? "Your card has its new color."
            : undefined,
      });

      onClose();
      router.refresh();
    } catch (err) {
      toast({
        kind: "error",
        title: "Couldn't save changes",
        body: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog title={isOwner ? "Edit subject" : "Change the cover"} description="The cover sets the card's color and the small picture on Home. Only you see it." onClose={handleRequestClose} wide>
      <form onSubmit={handleSave}>
        <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <div className="grid content-start gap-4">
            <div aria-hidden className="subject-card pointer-events-none !min-h-36" data-tone={look.tone}>
              <span className="subject-card-art"><look.Icon weight="fill" /></span>
              <h3 className="line-clamp-3">{name || "Subject name"}</h3>
            </div>
            {isOwner && (
              <>
                <div>
                  <label className="label" htmlFor="er-name">Name</label>
                  <input id="er-name" className="input" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div>
                  <label className="label" htmlFor="er-desc">Description <span className="font-medium text-ink-soft">(optional)</span></label>
                  <textarea id="er-desc" className="input min-h-20" maxLength={280} value={desc} onChange={(e) => setDesc(e.target.value)} />
                </div>
              </>
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="segmented" role="tablist" aria-label="Covers">
                {([["all", "All"], ["corgi", "Corgi"], ["pattern", "Patterns"]] as const).map(([id, label]) => (
                  <button key={id} type="button" role="tab" aria-selected={activeTab === id} onClick={() => setActiveTab(id)} className="segment">{label}</button>
                ))}
              </div>
              <button type="button" onClick={handleSurpriseMe} className="btn btn-ghost btn-sm"><Dices size={18} /> Surprise me</button>
            </div>
            <div role="radiogroup" aria-label="Cover" className="mt-3 grid max-h-[22rem] grid-cols-2 gap-2.5 overflow-y-auto p-1 sm:grid-cols-3">
              {displayedCovers.map((c, index) => {
                const on = c.id === cover;
                return (
                  <button
                    key={c.id}
                    ref={(el) => {
                      if (el) radioRefs.current.set(c.id, el);
                      else radioRefs.current.delete(c.id);
                    }}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-label={c.label}
                    title={c.label}
                    tabIndex={on || (index === 0 && !displayedCovers.some((d) => d.id === cover)) ? 0 : -1}
                    onClick={() => setCover(c.id)}
                    onKeyDown={(e) => handleKeyDownRadiogroup(e, index)}
                    className={`relative aspect-[8/4] overflow-hidden rounded-xl outline-offset-2 ${on ? "outline-3 outline-primary" : "hover:outline-2 hover:outline-line-strong"}`}
                    style={c.kind === "pattern" ? coverStyle(c) : undefined}
                  >
                    {c.kind === "image" && (hasCoverAsset(c.id) ? <Image src={c.thumb!} alt="" fill sizes="160px" className="object-cover" loading="lazy" unoptimized /> : <span className="grid h-full place-items-center bg-primary-tint text-sm font-semibold">{c.label}</span>)}
                    {on && <span className="pop absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-primary text-white"><Check size={15} strokeWidth={3.5} /></span>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <div className="dialog-actions">
          <button type="button" className="btn btn-ghost" onClick={handleRequestClose} disabled={busy}>Cancel</button>
          <button className="btn btn-primary" disabled={busy || !hasChanges || (isOwner && !name.trim())}>{busy && <span className="spinner" aria-hidden />} Save</button>
        </div>
      </form>
    </Dialog>
  );
}
