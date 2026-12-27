"use client";

import { useEffect } from "react";
import Mascot from "@/components/ui/Mascot";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[xor:error boundary]", error);
  }, [error]);

  return (
    <main className="flex min-h-dvh w-full flex-col items-center bg-canvas justify-center px-4 text-center">
      <Mascot size={100} mood="think" />
      <h1 className="mt-4 text-3xl font-bold">Something broke</h1>
      <p className="mt-2 text-ink-soft">This page hit an error. Try again, and if it keeps happening, reload the app.</p>
      {process.env.NODE_ENV !== "production" && error?.message && (
        <pre className="mt-4 max-w-xl overflow-x-auto rounded-xl border border-line bg-surface p-3 text-left font-mono text-xs text-rose-600">
          {error.message}
          {error.digest ? `\nDigest: ${error.digest}` : ""}
        </pre>
      )}
      <button onClick={reset} className="btn btn-primary mt-6">
        Try again
      </button>
    </main>
  );
}

