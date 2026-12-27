"use client";
import { useLinkStatus } from "next/link";

/** Put inside a <Link>: shows that the next page is on its way. */
export default function LinkSpinner({ className = "" }: { className?: string }) {
  const { pending } = useLinkStatus();
  return <span aria-hidden className={`spinner transition-opacity ${pending ? "opacity-100" : "opacity-0"} ${className}`} />;
}
