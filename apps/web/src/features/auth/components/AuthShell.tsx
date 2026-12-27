import { ViewTransition } from "react";
import Link from "next/link";
import { Logo } from "@/components/ui/Mascot";
import AuthPreview, { type AuthSceneName } from "./AuthPreview";

/** Coming back is violet. Joining is yellow. */
const LOOK = {
  den: { page: "bg-canvas", panel: "text-primary", title: "text-white" },
  door: { page: "bg-sun-tint", panel: "text-sun", title: "text-ink" },
};

/**
 * Sign-in pages: one card, with what xor does on one side and the form on the other. Never scrolls.
 * Without a title it is the empty card, shown for the moment before the form is ready.
 */
export default function AuthShell({ children, scene = "den", title, home = "/" }: { children?: React.ReactNode; scene?: AuthSceneName; title?: string; home?: string }) {
  const c = LOOK[scene];
  const ease = "transition-colors duration-500";
  return (
    <div className={`auth relative grid h-dvh place-items-center overflow-hidden ${ease} ${c.page}`}>
      <div className="auth-card relative flex size-full flex-col overflow-hidden bg-surface [--gap:2.5rem] [@media(max-height:480px)]:[--gap:1rem] side:h-[min(100dvh-var(--gap),46rem)] side:w-[min(100%-2.5rem,76rem)] side:flex-row side:rounded-sheet">
        <div className="relative min-h-0 flex-1 side:w-[58%] side:flex-none">
          {/* One calm curve: along the bottom on tall screens, down the side on wide ones. */}
          <ViewTransition name="welcome-panel" share="morph" default="none">
            <div className="auth-panel absolute inset-0">
              <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className={`absolute inset-0 size-full fill-current side:hidden ${ease} ${c.panel}`}><path d="M0 0H100V93Q50 106 0 93Z" /></svg>
              <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className={`absolute inset-0 hidden size-full fill-current side:block ${ease} ${c.panel}`}><path d="M0 0H91Q106 50 91 100H0Z" /></svg>
            </div>
          </ViewTransition>

          <div className="over-panel relative flex h-full flex-col side:pr-[6%]">
            <div className="flex items-center gap-4 px-4 pt-3 side:px-9 side:pt-7">
              <Link href={home} aria-label="xor home" className={`auth-logo flex min-h-11 items-center rounded-xl [&_img]:rounded-[23%] [&_img]:ring-2 [&_img]:ring-white ${ease} ${c.title}`}><Logo size={34} /></Link>
            </div>
            <p className={`auth-title hidden max-w-[27ch] text-balance px-9 pt-3 font-display text-3xl font-semibold leading-[1.12] tracking-tight side:block lg:text-[2.375rem] ${ease} ${c.title}`}>{title}</p>
            <div className="preview-room relative min-h-0 flex-1">{title && <AuthPreview scene={scene} />}</div>
          </div>
        </div>

        <main className="auth-form relative flex shrink-0 flex-col overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2 side:min-w-0 side:flex-1 side:px-7 side:py-6 lg:pl-6 lg:pr-14">
          <div className="mx-auto my-auto w-full max-w-sm">{children}</div>
        </main>
      </div>
    </div>
  );
}
