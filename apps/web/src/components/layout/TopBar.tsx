"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { CaretLeftIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import UserMenu from "@/components/layout/UserMenu";
import { CORGI_ASSETS } from "@/lib/mascot/assets";
import StreakBadge, { type StreakData } from "./StreakBadge";

export default function TopBar({ username, streak }: { username: string; streak?: StreakData | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const inSubject = /^\/subjects\/[^/]+/.test(pathname);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key !== "/" || e.ctrlKey || e.metaKey || t?.closest("input, textarea, select, [contenteditable=true], [role=dialog]")) return;
      e.preventDefault();
      input.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // The Subjects page owns the query while it is open; clearing it there clears it here.
  useEffect(() => {
    setQuery(pathname === "/subjects" ? new URLSearchParams(window.location.search).get("search") ?? "" : "");
    const sync = (e: Event) => setQuery((e as CustomEvent<string>).detail ?? "");
    window.addEventListener("xor:global-search", sync);
    return () => window.removeEventListener("xor:global-search", sync);
  }, [pathname]);

  function change(value: string) {
    setQuery(value);
    if (pathname !== "/subjects") return;
    window.dispatchEvent(new CustomEvent("xor:global-search", { detail: value }));
    window.history.replaceState(null, "", value ? `/subjects?search=${encodeURIComponent(value)}` : "/subjects");
  }

  return (
    <header className="relative z-20 flex h-16 shrink-0 items-center gap-2 px-3 sm:gap-3 md:h-[72px] md:px-1" style={{ viewTransitionName: "app-topbar" }}>
      {inSubject ? (
        <Link href="/subjects" transitionTypes={["nav-back"]} className="btn btn-ghost -ml-1 px-3 hover:!bg-canvas-deep">
          <CaretLeftIcon size={20} weight="bold" /> <span className="max-sm:sr-only">All subjects</span>
        </Link>
      ) : (
        <Link href="/home" aria-label="xor home" className="shrink-0 md:hidden">
          <Image src={CORGI_ASSETS["logo-icon"].src} alt="" width={40} height={40} unoptimized className="app-logo size-10" />
        </Link>
      )}
      <form
        role="search"
        className="relative min-w-0 flex-1 md:max-w-sm"
        onSubmit={(e) => {
          e.preventDefault();
          if (pathname !== "/subjects") router.push(query.trim() ? `/subjects?search=${encodeURIComponent(query.trim())}` : "/subjects");
        }}
      >
        <MagnifyingGlassIcon size={20} weight="bold" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-soft" />
        <input
          ref={input}
          type="search"
          value={query}
          onChange={(e) => change(e.target.value)}
          aria-label="Search your subjects"
          placeholder="Search subjects"
          className="h-11 w-full rounded-full border border-transparent bg-surface pl-10 pr-3 text-base sm:pl-11 text-ellipsis outline-none placeholder:text-ink-soft focus:border-primary"
        />
      </form>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        <StreakBadge streak={streak} />
        <UserMenu username={username} />
      </div>
    </header>
  );
}
