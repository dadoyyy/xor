import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export default function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} transitionTypes={["nav-back"]} className="-ml-1.5 inline-flex min-h-11 items-center gap-1 rounded-lg pr-2 font-semibold text-ink-soft hover:text-primary">
      <ChevronLeft size={20} /> {children}
    </Link>
  );
}
