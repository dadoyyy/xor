"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";

/**
 * Navigate after an action (save, join, submit) without a dead moment:
 * `pending` stays true until the next page is actually on screen.
 */
export function useNav() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  function go(href: string, opts: { replace?: boolean; refresh?: boolean; enterApp?: boolean } = {}) {
    // "enter-app": the sign-in card turns into the dashboard (see "Entering the app" in globals.css).
    const how = opts.enterApp ? { transitionTypes: ["enter-app"] } : undefined;
    startTransition(() => {
      if (opts.replace) router.replace(href, how);
      else router.push(href, how);
      if (opts.refresh) router.refresh();
    });
  }
  return { go, pending, router };
}

