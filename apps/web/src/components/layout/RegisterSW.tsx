"use client";
import { useEffect } from "react";

export default function RegisterSW() {
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    } else if ("serviceWorker" in navigator) {
      // A production run on this address leaves its worker behind, and it would keep serving old code.
      navigator.serviceWorker.getRegistrations().then((all) => all.forEach((r) => r.unregister())).catch(() => {});
      caches.keys().then((keys) => keys.filter((k) => k.startsWith("xor-")).forEach((k) => caches.delete(k))).catch(() => {});
    }
  }, []);
  return null;
}

