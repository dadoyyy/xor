import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AuthShell, safeNext, UsernameForm } from "@/features/auth";

export const metadata = { title: "xor" };

export default async function Onboarding({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("username").eq("id", user.id).single();

  return (
    <AuthShell scene="door" title="One last step.">
      <h1 className="text-3xl">{profile?.username ? "Change your username" : "Pick a username"}</h1>
      <p className="mt-1.5 text-ink-soft">Your classmates see this name in rankings and member lists.</p>
      <UsernameForm current={profile?.username ?? ""} next={next} />
    </AuthShell>
  );
}
