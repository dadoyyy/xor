"use client";
import { useEffect, ViewTransition } from "react";
import TopBar from "./TopBar";
import GlobalSidebar from "./GlobalSidebar";
import FreshOnReturn from "./FreshOnReturn";
import type { StreakData } from "./StreakBadge";

/** The lilac frame: navigation on the left, search on top, and one white sheet that scrolls. */
export default function AppShell({ username, streak, children }: { username: string; streak?: StreakData | null; children: React.ReactNode }) {
  useEffect(() => {
    document.title = "xor";
  }, []);
  return (
    <ViewTransition enter={{ "enter-app": "app-frame", default: "none" }} default="none">
      <div className="flex h-dvh w-full flex-col overflow-hidden bg-canvas md:flex-row">
        <a href="#content" className="btn btn-primary fixed left-3 top-3 z-[80] -translate-y-24 focus:translate-y-0">
          Skip to content
        </a>
        <FreshOnReturn />
        <GlobalSidebar />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col md:pb-3 md:pr-3 lg:pb-4 lg:pr-4">
          <TopBar username={username} streak={streak} />
          {/* `relative` keeps hidden and floating parts inside, or they would stretch the whole page. */}
          <main id="content" data-scroll tabIndex={-1} className="relative min-h-0 flex-1 overflow-y-auto rounded-t-sheet bg-surface pb-24 outline-none [scrollbar-gutter:stable] md:rounded-sheet md:pb-0">
            {children}
          </main>
        </div>
      </div>
    </ViewTransition>
  );
}
