import "server-only";
import { cache } from "react";
import { requireProfile } from "@/services/authService";
import type { LibrarySubjectItem } from "@/features/rooms/types";

type Row = {
  role: string | null;
  added_at: string;
  cover: string | null;
  pinned: boolean | null;
  subjects: { id: string; name: string; description: string | null; owner_id: string; cover: string | null } | null;
};

/** The signed-in student's subjects with member and "new since last visit" counts. */
export const listLibrary = cache(async function listLibrary(): Promise<LibrarySubjectItem[]> {
  const { supabase, user } = await requireProfile();
  const [mine, updates] = await Promise.all([
    supabase
      .from("library_entries")
      .select("role, added_at, cover, pinned, subjects(id, name, description, owner_id, cover)")
      .eq("user_id", user.id)
      .order("added_at", { ascending: false }),
    supabase.rpc("subjects_with_updates"),
  ]);
  if (mine.error) throw new Error(`Failed to load subjects: ${mine.error.message}`);

  const rows = ((mine.data ?? []) as unknown as Row[]).filter((r) => r.subjects);
  const ids = rows.map((r) => r.subjects!.id);
  const members = new Map<string, string[]>();
  if (ids.length) {
    const { data, error } = await supabase
      .from("library_entries")
      .select("subject_id, profiles(username)")
      .in("subject_id", ids)
      .order("added_at", { ascending: true });
    if (error) throw new Error(`Failed to load members: ${error.message}`);
    for (const r of (data ?? []) as unknown as { subject_id: string; profiles: { username: string | null } | null }[]) {
      members.set(r.subject_id, [...(members.get(r.subject_id) ?? []), r.profiles?.username ?? "student"]);
    }
  }
  const news = new Map<string, number>();
  for (const u of (Array.isArray(updates.data) ? updates.data : []) as { subject_id: string; total: number }[]) {
    news.set(u.subject_id, Number(u.total) || 0);
  }

  return rows
    .map((r) => ({
      id: r.subjects!.id,
      name: r.subjects!.name,
      description: r.subjects!.description,
      owner_id: r.subjects!.owner_id,
      role: (r.role as LibrarySubjectItem["role"]) ?? "viewer",
      cover: r.cover ?? r.subjects!.cover,
      pinned: Boolean(r.pinned),
      memberCount: members.get(r.subjects!.id)?.length ?? 1,
      memberNames: (members.get(r.subjects!.id) ?? []).slice(0, 4),
      newCount: news.get(r.subjects!.id) ?? 0,
      addedAt: r.added_at,
    }))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));
});
