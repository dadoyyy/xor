import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { recordWrongKey, tooManyWrongKeys } from "@/services/joinGuard";
import Mascot, { Logo, type MascotName } from "@/components/ui/Mascot";
import { AuthShell } from "@/features/auth";
import JoinConfirmationClient from "@/features/rooms/components/JoinConfirmationClient";

export const metadata = { title: "xor" };

export default async function JoinKeyPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const cleanKey = (key ?? "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (user && (await tooManyWrongKeys(user.id)))
    return <Problem mascot="sleepy" title="Too many wrong keys" signedIn>Wait 10 minutes, then try the link again.</Problem>;

  const { data, error } = await supabase.rpc("preview_subject_by_key", { p_key: cleanKey });
  if (error) {
    console.error("[join] preview failed:", error.code, error.message);
    return <Problem mascot="confused" title="Couldn't open this invite" signedIn={!!user}>Something went wrong on our side. Your link may still be fine, so try it again in a moment.</Problem>;
  }
  const preview = Array.isArray(data) ? data[0] : null;

  if (!preview) {
    if (user) await recordWrongKey(user.id);
    return <Problem mascot="confused" title="This link doesn't work" signedIn={!!user}>The key may have been replaced. Ask your classmate for a new link.</Problem>;
  }
  // Paused: don't show what the subject is.
  if (!preview.share_enabled)
    return <Problem mascot="sleepy" title="Joining is paused" signedIn={!!user}>The owner isn&apos;t letting new people in right now. Ask them to turn it back on.</Problem>;

  return (
    <AuthShell scene="door" title="Study from the same files as your group." home={user ? "/home" : "/"}>
      <JoinConfirmationClient
        subjectId={preview.id}
        name={preview.name}
        description={preview.description}
        ownerUsername={preview.owner_username}
        memberCount={Number(preview.member_count || 1)}
        cleanKey={cleanKey}
        signedIn={!!user}
      />
    </AuthShell>
  );
}

function Frame({ children, signedIn }: { children: React.ReactNode; signedIn: boolean }) {
  return (
    <main className="flex min-h-dvh flex-col items-center bg-canvas-deep px-4 py-8">
      <Link href={signedIn ? "/home" : "/"} aria-label="xor home"><Logo size={40} /></Link>
      <div className="my-auto w-full max-w-md py-8">{children}</div>
    </main>
  );
}

function Problem({ mascot, title, children, signedIn }: { mascot: MascotName; title: string; children: React.ReactNode; signedIn: boolean }) {
  return (
    <Frame signedIn={signedIn}>
      <div className="flex flex-col items-center rounded-sheet bg-surface p-8 text-center" data-surface="white">
        <Mascot name={mascot} size={110} alt="" />
        <h1 className="mt-5 text-2xl">{title}</h1>
        <p className="mt-2 text-ink-soft">{children}</p>
        <Link href={signedIn ? "/subjects" : "/"} className="btn btn-primary mt-6">{signedIn ? "Go to your subjects" : "Go to the home page"}</Link>
      </div>
    </Frame>
  );
}
