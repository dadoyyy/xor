import { requireSubject } from "@/services/authService";
import { RoomShell } from "@/features/rooms";

export default async function SubjectLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, room, libraryEntry, role, isOwner, canEdit } = await requireSubject(id);

  const [members, key] = await Promise.all([
    supabase.from("library_entries").select("profiles(username)", { count: "exact" }).eq("subject_id", id).order("added_at", { ascending: true }).limit(4),
    canEdit ? supabase.rpc("get_subject_share_key", { p_subject: id }) : null,
  ]);
  if (members.error) throw new Error(`Failed to load members: ${members.error.message}`);
  if (key?.error) throw new Error(`Failed to load the share key: ${key.error.message}`);

  const names = ((members.data ?? []) as unknown as { profiles: { username: string | null } | null }[]).map((m) => m.profiles?.username ?? "student");
  return (
    <RoomShell
      roomId={room.id}
      name={room.name}
      description={room.description}
      cover={libraryEntry?.cover ?? room.cover ?? null}
      role={role}
      isOwner={isOwner}
      members={names}
      memberCount={members.count ?? names.length}
      shareKey={(key?.data as string | null) ?? null}
    >
      {children}
    </RoomShell>
  );
}
