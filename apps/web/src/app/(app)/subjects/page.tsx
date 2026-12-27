import { requireProfile } from "@/services/authService";
import { listLibrary } from "@/services/libraryService";
import LibraryClient, { type LibraryTab } from "@/features/rooms/components/LibraryClient";

export const metadata = { title: "xor" };

export default async function SubjectsPage({ searchParams }: { searchParams: Promise<{ search?: string; tab?: string; missing?: string }> }) {
  const [sp, { user }, subjects] = await Promise.all([searchParams, requireProfile(), listLibrary()]);
  return <LibraryClient subjects={subjects} meId={user.id} initialSearch={sp.search ?? ""} missing={!!sp.missing} initialTab={(sp.tab as LibraryTab) ?? "all"} />;
}
