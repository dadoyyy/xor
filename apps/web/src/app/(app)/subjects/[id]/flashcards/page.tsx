import Link from "next/link";
import { requireRoom } from "@/services/authService";
import EmptyState from "@/components/ui/EmptyState";
import DeleteButton from "@/components/ui/DeleteButton";
import { Plus } from "lucide-react";
import MarkSeen from "@/components/ui/MarkSeen";
import { NewTag } from "@/components/ui/Badges";
import { getSeenAt, isNew } from "@/services/seenService";

export const metadata = { title: "xor" };

export default async function Flashcards({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user, isOwner, canEdit } = await requireRoom(id);

  // Parallelize seenAt and decks query
  const [seenAt, deckRes] = await Promise.all([
    getSeenAt(supabase, id, user.id, "flashcards"),
    supabase
      .from("decks")
      .select("id, title, difficulty, created_at, created_by, profiles(username), cards(count)")
      .eq("subject_id", id)
      .order("created_at", { ascending: false }),
  ]);

  if (deckRes.error) throw new Error(`Failed to load decks: ${deckRes.error.message}`);
  const decks = deckRes.data;

  return (
    <div>
      <MarkSeen roomId={id} section="flashcards" />
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl">Decks {!!decks?.length && <span className="tnum font-medium text-ink-soft">{decks.length}</span>}</h2>
        {canEdit && <Link href={`/subjects/${id}/flashcards/new`} className="btn btn-primary"><Plus size={18} /> New deck</Link>}
      </div>

      {!decks?.length ? (
        <div className="mt-4"><EmptyState mascot="flashcards" title="No decks yet">{canEdit ? "Make one from your files, or paste text from any AI." : "The owner or an editor can make one from the files."}</EmptyState></div>
      ) : (
        <ul className="stagger mt-5 grid gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
          {decks.map((d, i) => {
            const count = (d.cards as unknown as { count: number }[])?.[0]?.count ?? 0;
            const author = (d.profiles as unknown as { username: string | null })?.username ?? "someone";
            return (
              <li key={d.id} className="group relative" style={{ "--i": i } as React.CSSProperties}>
                {/* a small pile of index cards */}
                <span aria-hidden className="absolute inset-x-3 -bottom-2 top-3 rounded-card bg-primary transition-transform duration-300 group-hover:translate-y-1 group-hover:rotate-1" />
                <span aria-hidden className="absolute inset-x-1.5 -bottom-1 top-2 rounded-card bg-sun transition-transform duration-300 group-hover:-rotate-1" />
                <div className="card relative flex min-h-44 flex-col p-5">
                  <div className="flex items-start gap-2">
                    <h3 className="min-w-0 flex-1 text-lg leading-snug">
                      <Link href={`/subjects/${id}/flashcards/${d.id}`} className="line-clamp-3 after:absolute after:inset-0 after:rounded-card">{d.title}</Link>
                    </h3>
                    <NewTag show={isNew(d.created_at, d.created_by, seenAt, user.id)} />
                  </div>
                  <div className="mt-auto flex items-end justify-between gap-2 pt-5">
                    <p className="text-[0.9375rem] text-ink-soft">
                      <span className="tnum block font-bold text-ink">{count} {count === 1 ? "card" : "cards"}</span>
                      by {d.created_by === user.id ? "you" : author}
                    </p>
                    {(d.created_by === user.id || isOwner) && <span className="relative z-10 -mb-2 -mr-2"><DeleteButton table="decks" id={d.id} label={`Delete deck ${d.title}`} confirmText="Delete this deck?" /></span>}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
