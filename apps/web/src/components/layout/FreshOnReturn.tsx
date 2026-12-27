"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { isOldCopy, noteCopy, noteRefresh } from "@/lib/copyAge";

const AWAY_MS = 30_000;

/**
 * Tabs, the Back button and a browser tab left open all show the copy they
 * already have, at once. If that copy is old, fresh data is fetched here. The old
 * screen stays up until the new data arrives, and typed text is kept.
 */
export default function FreshOnReturn() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Never change the questions under someone who is answering.
    if (/\/take\//.test(pathname)) return;
    if (!isOldCopy(pathname)) return noteCopy(pathname);
    noteRefresh();
    // After the page change has settled, so the two never fight.
    const timer = setTimeout(() => router.refresh(), 400);
    return () => clearTimeout(timer);
  }, [pathname, router]);

  useEffect(() => {
    let left = 0;
    // Wait until the router has put the old screen back, or it drops the refresh.
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      noteRefresh();
      router.refresh();
    };
    const back = () => {
      clearTimeout(timer);
      timer = setTimeout(refresh, 150);
    };
    const visible = () => {
      if (document.hidden) left = Date.now();
      else if (left && Date.now() - left > AWAY_MS) refresh();
    };
    window.addEventListener("popstate", back);
    document.addEventListener("visibilitychange", visible);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("popstate", back);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [router]);

  return null;
}
