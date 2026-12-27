"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CaretDownIcon, SignOutIcon, SpeakerHighIcon, SpeakerSlashIcon, UserGearIcon } from "@phosphor-icons/react";
import { Avatar } from "@/components/ui/Avatars";
import { useNav } from "@/hooks/useNav";
import { createClient } from "@/lib/supabase/client";
import { setSoundEnabled, SOUND_EVENT, soundEnabled } from "@/utils/sound";

const TZ_SYNC_KEY = "xor:synced_tz";

export default function UserMenu({ username }: { username: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { go, pending, router } = useNav();
  const [leaving, setLeaving] = useState(false);

  const [sound, setSound] = useState(true);
  useEffect(() => {
    const sync = () => setSound(soundEnabled());
    sync();
    window.addEventListener(SOUND_EVENT, sync);
    return () => window.removeEventListener(SOUND_EVENT, sync);
  }, []);

  // Automatically keep profiles.timezone synced with the user's browser IANA timezone
  useEffect(() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (!tz) return;
      if (sessionStorage.getItem(TZ_SYNC_KEY) === tz) return;
      sessionStorage.setItem(TZ_SYNC_KEY, tz);
      void fetch("/api/profile/timezone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ timezone: tz }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((r) => r?.updated && router.refresh()) // today and the greeting depend on it
        .catch(() => {});
    } catch {
      // ignore storage/Intl errors in restricted browsers
    }
  }, [router]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, []);

  async function logout() {
    setLeaving(true);
    await createClient().auth.signOut();
    go("/", { replace: true, refresh: true });
  }

  return (
    <div ref={ref} className="relative" onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <button
        type="button"
        className="flex h-11 items-center gap-2 rounded-full bg-surface pl-1 pr-1 font-semibold transition-colors hover:bg-primary-tint sm:pr-3"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Account menu for ${username}`}
      >
        <Avatar name={username} />
        <span className="hidden max-w-[9rem] truncate sm:inline">{username}</span>
        <CaretDownIcon size={16} weight="bold" className={`hidden text-ink-soft transition-transform duration-200 sm:block ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div role="menu" className="floating menu menu-in absolute right-0 z-50 mt-1.5 w-60">
          <p className="truncate px-3 pb-2 pt-1.5 text-sm text-ink-soft sm:hidden">{username}</p>
          <Link role="menuitem" href="/onboarding" className="menu-item" onClick={() => setOpen(false)}>
            <UserGearIcon size={20} weight="fill" /> Change username
          </Link>
          <button type="button" role="menuitemcheckbox" aria-checked={sound} onClick={() => setSoundEnabled(!sound)} className="menu-item">
            {sound ? <SpeakerHighIcon size={20} weight="fill" /> : <SpeakerSlashIcon size={20} weight="fill" />}
            <span className="flex-1">Sound effects</span>
            <span aria-hidden className={`relative h-5 w-9 rounded-full transition-colors ${sound ? "bg-primary" : "bg-line-strong"}`}>
              <span className={`absolute left-0.5 top-0.5 size-4 rounded-full bg-white transition-transform ${sound ? "translate-x-4" : ""}`} />
            </span>
          </button>
          <button role="menuitem" type="button" onClick={logout} disabled={leaving || pending} className="menu-item">
            {leaving || pending ? <span className="spinner" aria-hidden /> : <SignOutIcon size={20} weight="fill" />} {leaving || pending ? "Logging out" : "Log out"}
          </button>
        </div>
      )}
    </div>
  );
}
