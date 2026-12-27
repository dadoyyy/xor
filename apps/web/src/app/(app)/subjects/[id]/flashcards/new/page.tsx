import { redirect } from "next/navigation";
import { requireRoom } from "@/services/authService";
import { NewDeckForm } from "@/features/flashcards";
import NoMaterials from "@/components/ui/NoMaterials";
import { MakeFrom, TextImportForm } from "@/features/imports";

export const metadata = { title: "xor" };

export default async function NewDeck({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string }> }) {
  const [{ id }, { from }] = await Promise.all([params, searchParams]);
  const { supabase, canEdit } = await requireRoom(id);
  if (!canEdit) redirect(`/subjects/${id}/flashcards`); // view-only: they can study these, not add to them
  const { data } = await supabase
    .from("materials")
    .select("id, title, page_count")
    .eq("subject_id", id)
    .eq("status", "ready")
    .order("created_at", { ascending: false });

  const materials = (data ?? []).map((m) => ({ id: m.id, title: m.title, pageCount: m.page_count }));
  return (
    <MakeFrom
      title="New deck"
      back={{ href: `/subjects/${id}/flashcards`, label: "All decks" }}
      start={from === "text" ? "text" : "files"}
      files={materials.length ? <NewDeckForm roomId={id} materials={materials} /> : <div className="mt-6"><NoMaterials roomId={id} /></div>}
      text={<TextImportForm kind="flashcards" subjectId={id} />}
    />
  );
}

