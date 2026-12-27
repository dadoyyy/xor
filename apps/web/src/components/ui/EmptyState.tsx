import Mascot, { type MascotName } from "@/components/ui/Mascot";

export default function EmptyState({ mascot, title, children, action }: { mascot: MascotName; title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="panel flex flex-col items-center px-6 py-12 text-center" data-surface="neutral">
      <Mascot name={mascot} size={104} alt="" />
      <h3 className="mt-5 text-xl">{title}</h3>
      {children && <p className="mt-1.5 max-w-sm text-ink-soft">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
