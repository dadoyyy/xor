"use client";
import { createContext, useCallback, useContext, useRef, useState } from "react";
import { Check, Info, X } from "lucide-react";
import Dialog from "@/components/ui/Dialog";
import { play } from "@/utils/sound";

/* ------------------------------------------------------------------ */
/* Themed toasts + confirm dialogs (replace browser alert/confirm).    */
/* ------------------------------------------------------------------ */

type ToastKind = "success" | "error" | "info";
type Toast = { id: number; kind: ToastKind; title: string; body?: string };

type ConfirmOptions = {
  title: string;
  body?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  /** if set, the user must type this text exactly before confirming */
  typeToConfirm?: string;
};

type Ctx = {
  toast: (t: { kind?: ToastKind; title: string; body?: string }) => void;
  confirm: (o: ConfirmOptions) => Promise<boolean>;
};

const FeedbackContext = createContext<Ctx | null>(null);

export function useFeedback() {
  const ctx = useContext(FeedbackContext);
  if (!ctx) throw new Error("useFeedback must be used inside <FeedbackProvider>");
  return ctx;
}

const KIND: Record<ToastKind, { icon: typeof Info; cls: string }> = {
  success: { icon: Check, cls: "bg-sun text-ink" },
  error: { icon: X, cls: "bg-coral text-white" },
  info: { icon: Info, cls: "bg-white text-ink" },
};

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [dialog, setDialog] = useState<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(null);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setToasts((ts) => ts.filter((t) => t.id !== id)), []);

  const toast = useCallback<Ctx["toast"]>(
    ({ kind = "success", title, body }) => {
      const id = nextId.current++;
      if (kind !== "info") play(kind === "error" ? "error" : "success");
      setToasts((ts) => [...ts.slice(-3), { id, kind, title, body }]);
      setTimeout(() => dismiss(id), kind === "error" ? 6000 : 3500);
    },
    [dismiss],
  );

  const confirm = useCallback<Ctx["confirm"]>(
    (o) => new Promise<boolean>((resolve) => setDialog({ ...o, resolve })),
    [],
  );

  const close = (v: boolean) => {
    dialog?.resolve(v);
    setDialog(null);
  };

  return (
    <FeedbackContext.Provider value={{ toast, confirm }}>
      {children}

      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[4.5rem] z-[80] flex flex-col items-center gap-2 px-4 md:bottom-6 md:top-auto">
        {toasts.map((t) => {
          const { icon: Icon, cls } = KIND[t.kind];
          return (
            <div key={t.id} role={t.kind === "error" ? "alert" : "status"} className="pop pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl bg-ink py-3 pl-3.5 pr-2 text-white shadow-float">
              <span className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full ${cls}`}><Icon size={15} strokeWidth={3} /></span>
              <div className="min-w-0 flex-1">
                <p className="font-bold leading-snug">{t.title}</p>
                {t.body && <p className="mt-0.5 text-[0.9375rem] leading-snug text-white/85">{t.body}</p>}
              </div>
              <button type="button" className="grid size-8 shrink-0 place-items-center rounded-lg hover:bg-white/15" onClick={() => dismiss(t.id)} aria-label="Dismiss"><X size={17} /></button>
            </div>
          );
        })}
      </div>

      {dialog && <ConfirmDialog options={dialog} onClose={close} />}
    </FeedbackContext.Provider>
  );
}

function ConfirmDialog({ options, onClose }: { options: ConfirmOptions; onClose: (v: boolean) => void }) {
  const { title, body, confirmLabel = "Confirm", cancelLabel = "Cancel", danger, typeToConfirm } = options;
  const [typed, setTyped] = useState("");
  const ok = !typeToConfirm || typed.trim() === typeToConfirm.trim();
  return (
    <Dialog title={title} description={body} onClose={() => onClose(false)}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (ok) onClose(true);
        }}
      >
        {typeToConfirm && (
          <div className="mb-5">
            <label className="label" htmlFor="type-confirm">Type {typeToConfirm} to confirm</label>
            <input id="type-confirm" className="input" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
          </div>
        )}
        <div className="dialog-actions">
          <button type="button" className="btn btn-ghost" onClick={() => onClose(false)}>{cancelLabel}</button>
          <button className={`btn ${danger ? "btn-danger" : "btn-primary"}`} disabled={!ok}>{confirmLabel}</button>
        </div>
      </form>
    </Dialog>
  );
}
