"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, MoreHorizontal, Palette, Pencil, Pin, PinOff, Trash2 } from "lucide-react";
import { useFeedback } from "@/components/ui/Feedback";
import { deleteRoomById, leaveRoomById, setSubjectPinned } from "../services/roomService";
import type { RoomSummary } from "../types";
import EditSubjectModal from "@/features/subjects/components/EditSubjectModal";

/** ⋯ button on a room card. Everyone can change their own card design; owners can also edit/delete, members can leave. */
export default function RoomCardMenu({
  room,
  meId,
  coversEnabled,
  className = "relative",
  pinned = false,
  onPin,
}: {
  room: RoomSummary;
  meId: string;
  coversEnabled: boolean;
  className?: string;
  pinned?: boolean;
  onPin?: (pinned: boolean) => void;
}) {
  const router = useRouter();
  const { confirm, toast } = useFeedback();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const isOwner = room.role === "owner";

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function del() {
    setOpen(false);
    const ok = await confirm({
      title: `Delete "${room.name}"?`,
      body: "This deletes its files, flashcards, quizzes and leaderboard for everyone. It can't be undone.",
      confirmLabel: "Delete subject",
      danger: true,
      typeToConfirm: room.name,
    });
    if (!ok) return;
    try {
      await deleteRoomById(room.id);
      toast({ title: "Subject deleted" });
      router.refresh();
    } catch (err) {
      toast({ kind: "error", title: "Couldn't delete the subject", body: err instanceof Error ? err.message : undefined });
    }
  }

  async function leave() {
    setOpen(false);
    const ok = await confirm({
      title: `Leave "${room.name}"?`,
      body: "You'll need the key to come back. Your scores stay on the leaderboard.",
      confirmLabel: "Leave subject",
      danger: true,
    });
    if (!ok) return;
    try {
      await leaveRoomById(room.id, meId);
      toast({ title: "You left the subject" });
      router.refresh();
    } catch (err) {
      toast({ kind: "error", title: "Couldn't leave the subject", body: err instanceof Error ? err.message : undefined });
    }
  }

  async function togglePin() {
    setOpen(false);
    onPin?.(!pinned);
    try {
      await setSubjectPinned(room.id, !pinned);
      router.refresh();
    } catch (err) {
      onPin?.(pinned);
      toast({ kind: "error", title: pinned ? "Couldn't unpin the subject" : "Couldn't pin the subject", body: err instanceof Error ? err.message : undefined });
    }
  }

  return (
    <div ref={ref} className={className} style={{ zIndex: open ? 30 : 5 }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Options for ${room.name}`}
        className="icon-btn !size-9 !min-h-9 !min-w-9 bg-surface text-ink hover:!bg-primary-tint"
      >
        <MoreHorizontal size={20} />
      </button>

      {open && (
        <div role="menu" className="floating menu menu-in absolute right-0 mt-1.5">
          <button role="menuitem" className="menu-item" onClick={togglePin}>
            {pinned ? <PinOff size={18} /> : <Pin size={18} />} {pinned ? "Unpin" : "Pin to the top"}
          </button>
          <button
            role="menuitem"
            className="menu-item"
            onClick={() => {
              setOpen(false);
              setEditing(true);
            }}
          >
            {isOwner ? <Pencil size={18} /> : <Palette size={18} />} {isOwner ? "Edit subject" : "Change cover"}
          </button>
          <button role="menuitem" className="menu-item menu-item-danger" onClick={isOwner ? del : leave}>
            {isOwner ? <Trash2 size={18} /> : <LogOut size={18} />} {isOwner ? "Delete subject" : "Leave subject"}
          </button>
        </div>
      )}

      {editing && <EditSubjectModal room={room} coversEnabled={coversEnabled} onClose={() => setEditing(false)} />}
    </div>
  );
}
