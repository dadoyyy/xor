"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { BooksIcon, CalendarDotsIcon, ChartBarIcon, HouseIcon } from "@phosphor-icons/react";
import { noteCopy } from "@/lib/copyAge";
import { CORGI_ASSETS } from "@/lib/mascot/assets";

const ITEMS = [
  { label: "Home", href: "/home", icon: HouseIcon },
  { label: "Subjects", href: "/subjects", icon: BooksIcon },
  { label: "Calendar", href: "/calendar", icon: CalendarDotsIcon },
  { label: "Progress", href: "/progress", icon: ChartBarIcon },
];

export default function GlobalSidebar() {
  const pathname = usePathname();
  // Highlight the pressed item at once, before the page has loaded.
  const [pressed, setPressed] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);
  // Every tab is fetched ahead, shortly after arriving or as soon as one is pointed at.
  const [warm, setWarm] = useState<string[]>([]);
  const warmUp = (href: string) => {
    setWarm((w) => (w.includes(href) ? w : [...w, href]));
    if (href !== pathname) noteCopy(href);
  };
  useEffect(() => {
    setPressed(null);
    document.title = "xor";
  }, [pathname]);
  useEffect(() => {
    if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const timer = setTimeout(() => {
      ITEMS.forEach((i) => noteCopy(i.href));
      setWarm(ITEMS.map((i) => i.href));
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const on = (e: FocusEvent) => setTyping((e.target as HTMLElement | null)?.matches?.("input:not([type=checkbox]):not([type=radio]), textarea, [contenteditable=true]") ?? false);
    const off = () => setTyping(false);
    window.addEventListener("focusin", on);
    window.addEventListener("focusout", off);
    return () => {
      window.removeEventListener("focusin", on);
      window.removeEventListener("focusout", off);
    };
  }, []);

  const path = pressed ?? pathname;
  const active = ITEMS.findIndex((i) => path === i.href || path.startsWith(`${i.href}/`));

  // While answering a quiz, phones show Back and Next where the tab bar was.
  const hidden = typing || /\/quizzes\/[^/]+\/take\//.test(pathname);

  return (
    <>
      {/* A violet panel in the style of the Home banner: one flat colour and one flat circle.
          Below 1280px it is slim, with the label under the icon. */}
      <aside className="nav-panel relative hidden w-[92px] shrink-0 flex-col overflow-clip rounded-sheet bg-primary px-2.5 py-5 text-white md:my-3 md:ml-3 md:mr-3 md:flex lg:my-4 lg:ml-4 lg:mr-4 xl:w-[224px] xl:px-4 xl:py-6 [@media(max-height:480px)]:py-3" style={{ viewTransitionName: "app-sidebar" }}>
        <span aria-hidden className="absolute -bottom-24 left-1/2 size-48 -translate-x-1/2 rounded-full bg-[#8155ef] xl:-bottom-36 xl:left-auto xl:-right-20 xl:size-80 xl:translate-x-0 [@media(max-height:560px)]:hidden" />
        <Link href="/home" aria-label="xor home" className="relative flex min-h-12 items-center justify-center gap-3 rounded-full xl:justify-start xl:pl-2">
          <Image src={CORGI_ASSETS["logo-icon"].src} alt="" width={48} height={48} priority unoptimized className="app-logo size-12 rounded-[23%] ring-2 ring-white" />
          <span className="hidden font-display text-[1.875rem] font-bold leading-none tracking-tight xl:block">xor</span>
        </Link>
        <nav aria-label="Main" className="relative mt-8 grid gap-[var(--nav-gap)] [--nav-gap:8px] [@media(max-height:480px)]:mt-3 [@media(max-height:480px)]:[--nav-gap:2px]">
          {/* One white pill slides to the page you are on. */}
          <span
            data-indicator="desktop"
            aria-hidden
            className="absolute inset-x-0 top-0 h-[64px] rounded-[22px] bg-surface transition-[transform,opacity] duration-300 ease-[var(--ease-spring)] xl:h-[52px] xl:rounded-full"
            style={{ transform: `translateY(calc(${Math.max(active, 0)} * (100% + var(--nav-gap))))`, opacity: active < 0 ? 0 : 1 }}
          />
          {ITEMS.map(({ label, href, icon: Icon }, i) => (
            <Link
              key={href}
              href={href}
              prefetch={warm.includes(href) ? true : null}
              onPointerEnter={() => warmUp(href)}
              onFocus={() => warmUp(href)}
              onClick={() => setPressed(href)}
              aria-current={i === active ? "page" : undefined}
              className={`relative flex h-[64px] flex-col items-center justify-center gap-1.5 rounded-[22px] font-display text-[0.8125rem] font-semibold leading-none transition-colors duration-200 xl:h-[52px] xl:flex-row xl:justify-start xl:gap-3.5 xl:rounded-full xl:px-5 xl:text-[1.0625rem] ${i === active ? "text-primary-deep" : "text-[#ece4ff] hover:bg-white/15 hover:text-white"}`}
            >
              <Icon size={24} weight="fill" className="shrink-0" />
              {label}
            </Link>
          ))}
        </nav>
      </aside>

      <nav
        aria-label="Main"
        inert={hidden}
        className={`nav-capsule fixed inset-x-3 z-40 mx-auto grid h-[64px] max-w-md grid-cols-4 gap-1 p-1.5 transition duration-200 md:hidden ${hidden ? "pointer-events-none translate-y-28 opacity-0" : ""}`}
        style={{ bottom: "calc(10px + env(safe-area-inset-bottom, 0px))", viewTransitionName: "app-tabbar", boxShadow: "var(--shadow-float)" }}
      >
        {ITEMS.map(({ label, href, icon: Icon }, i) => (
          <Link
            key={href}
            href={href}
            prefetch={warm.includes(href) ? true : null}
            onPointerDown={() => warmUp(href)}
            onClick={() => setPressed(href)}
            aria-current={i === active ? "page" : undefined}
            className={`nav-item-mobile flex flex-col items-center justify-center gap-1 rounded-[20px] text-xs font-semibold leading-none transition-colors duration-200 ${i === active ? "bg-[var(--nav-active-bg)] text-white" : "text-[var(--nav-inactive)]"}`}
          >
            <Icon size={24} weight="fill" />
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}
