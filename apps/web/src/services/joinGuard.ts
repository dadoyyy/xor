import "server-only";
import { createAdmin } from "@/lib/supabase/server";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_WRONG_KEYS = 8;

/** Wrong keys are counted with the admin client: the table has no RLS policies on purpose, so students can't read or clear it. */
export async function tooManyWrongKeys(userId: string) {
  const { count, error } = await createAdmin()
    .from("join_failures")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", new Date(Date.now() - WINDOW_MS).toISOString());
  if (error) throw new Error(`Failed to check join attempts: ${error.message}`);
  return (count ?? 0) >= MAX_WRONG_KEYS;
}

export async function recordWrongKey(userId: string) {
  const { error } = await createAdmin().from("join_failures").insert({ user_id: userId });
  if (error) console.error("join_failures insert failed:", error.message);
}
