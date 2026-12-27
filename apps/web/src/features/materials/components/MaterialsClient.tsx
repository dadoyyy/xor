"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Mascot from "@/components/ui/Mascot";
import NotesDialog from "./NotesDialog";
import { ImportChoiceDialog } from "@/features/imports";
import { useFeedback } from "@/components/ui/Feedback";
import { NewTag } from "@/components/ui/Badges";
import type { MaterialRow } from "../types";
import {
  deleteMaterialById,
  fetchMaterialNotes,
  getMaterialSignedUrl,
  startMaterialProcessing,
  uploadMaterialFile,
} from "../services/materialService";
import { AlertTriangle, BookOpen, ExternalLink, FileText, FileUp, RotateCw, TextCursorInput, Trash2 } from "lucide-react";

const MAX_BYTES = 50 * 1024 * 1024;

function fmtSize(b: number | null) {
  if (!b) return "";
  return b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`;
}

export default function MaterialsClient({
  roomId,
  meId,
  isOwner,
  canEdit = true,
  materials,
  justCreated,
}: {
  roomId: string;
  meId: string;
  isOwner: boolean;
  canEdit?: boolean;
  materials: MaterialRow[];
  justCreated: boolean;
}) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<MaterialRow[]>(materials);
  const [uploading, setUploading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [notes, setNotes] = useState<{ title: string; content: string | null } | null>(null);
  const [showTextImport, setShowTextImport] = useState(false);
  const { confirm, toast } = useFeedback();

  useEffect(() => {
    setItems(materials);
  }, [materials]);

  // Poll only pending materials via lightweight status endpoint
  useEffect(() => {
    const pendingIds = items
      .filter((m) => m.status === "processing" || m.status === "uploaded")
      .map((m) => m.id);

    if (pendingIds.length === 0) return;

    let cancelled = false;
    const interval = setInterval(async () => {
      for (const id of pendingIds) {
        try {
          const res = await fetch(`/api/materials/${id}`);
          if (!res.ok) continue;
          const statusData = await res.json();
          if (cancelled) return;
          if (statusData && statusData.status !== "processing" && statusData.status !== "uploaded") {
            setItems((prev) =>
              prev.map((m) =>
                m.id === id
                  ? {
                      ...m,
                      status: statusData.status,
                      error: statusData.error ?? null,
                      pageCount: statusData.pageCount ?? m.pageCount,
                    }
                  : m
              )
            );
          }
        } catch {}
      }
    }, 3000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [items]);

  async function uploadFiles(files: FileList | File[]) {
    setError(null);
    for (const file of Array.from(files)) {
      if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
        setError(`${file.name} isn't a PDF. Only PDF files are supported.`);
        continue;
      }
      if (file.size > MAX_BYTES) {
        setError(`${file.name} is ${fmtSize(file.size)}. The limit is 50 MB.`);
        continue;
      }
      setUploading(file.name);
      try {
        const { id: newId, title } = await uploadMaterialFile(roomId, meId, file);
        toast({ title: "PDF uploaded", body: "It's being read now. Notes appear when it's done." });
        setItems((prev) => [
          {
            id: newId,
            title,
            filePath: null,
            fileSize: file.size,
            status: "processing",
            pageCount: null,
            error: null,
            uploadedBy: meId,
            uploader: "You",
            createdAt: new Date().toISOString(),
            processingStartedAt: new Date().toISOString(),
            isNew: false,
          },
          ...prev,
        ]);
        router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Upload failed.");
      } finally {
        setUploading(null);
      }
    }
  }

  async function retry(id: string) {
    setError(null);
    try {
      await startMaterialProcessing(id);
      setItems((prev) =>
        prev.map((m) => (m.id === id ? { ...m, status: "processing", error: null } : m))
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Retry failed.");
    }
  }

  async function remove(m: MaterialRow) {
    const ok = await confirm({
      title: `Delete "${m.title}"?`,
      body: "The PDF and its notes are removed. Quizzes and flashcards made from it stay.",
      confirmLabel: "Delete file",
      danger: true,
    });
    if (!ok) return;
    const res = await deleteMaterialById(m.id);
    if (!res.ok) {
      toast({ kind: "error", title: "Couldn't delete the file", body: res.error });
    } else {
      toast({ title: "File deleted" });
      setItems((prev) => prev.filter((it) => it.id !== m.id));
      router.refresh();
    }
  }

  async function openPdf(m: MaterialRow) {
    if (!m.filePath) return;
    try {
      const signedUrl = await getMaterialSignedUrl(m.filePath);
      window.open(signedUrl, "_blank", "noopener");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't open PDF.");
    }
  }

  async function viewNotes(m: MaterialRow) {
    setNotes({ title: m.title, content: null }); // open right away with a skeleton
    try {
      const content = await fetchMaterialNotes(m.id);
      setNotes((n) => (n && n.title === m.title ? { title: m.title, content } : n));
    } catch (e) {
      setNotes(null);
      setError(e instanceof Error ? e.message : "Couldn't load notes.");
    }
  }

  const closeNotes = useCallback(() => setNotes(null), []);

  const readyCount = items.filter((m) => m.status === "ready").length;

  const picker = <input ref={fileInput} type="file" accept="application/pdf,.pdf" multiple hidden onChange={(e) => { if (e.target.files) uploadFiles(e.target.files); e.target.value = ""; }} />;

  return (
    <div className="grid grid-cols-1 gap-5">
      {justCreated && (
        <div className="flex flex-wrap items-center gap-4 rounded-card bg-sun-tint p-4 sm:p-5" data-surface="cream">
          <Mascot size={56} name="cheering" alt="" />
          <div className="min-w-0 flex-1 basis-52">
            <p className="font-bold">Your subject is ready</p>
            <p className="text-ink-soft">Send your classmates the key so they can study with you.</p>
          </div>
          <Link href={`/subjects/${roomId}/sharing`} className="btn btn-sun">Get the key</Link>
        </div>
      )}

      {canEdit && (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); if (e.dataTransfer.files.length) uploadFiles(e.dataTransfer.files); }}
          className={`flex flex-wrap items-center gap-4 rounded-sheet border-2 border-dashed p-4 transition-colors sm:gap-5 sm:p-6 ${dragOver ? "border-primary bg-primary-tint" : "border-line-strong/60 bg-surface"}`}
          data-surface="white"
        >
          <Mascot name="upload-pdf" size={72} alt="" />
          <div className="min-w-0 flex-1 sm:basis-56">
            <h2 className="text-xl">{uploading ? "Uploading" : dragOver ? "Drop to add" : "Add class files"}</h2>
            <p className="mt-0.5 text-ink-soft">{uploading ?? "Drop PDFs here, up to 50 MB each. Slides with pictures work too."}</p>
          </div>
          {picker}
          <div className="flex gap-2 max-sm:w-full max-sm:*:flex-1">
            <button type="button" className="btn btn-secondary" onClick={() => setShowTextImport(true)} disabled={!!uploading}><TextCursorInput size={18} /> Import text</button>
            <button type="button" className="btn btn-primary" onClick={() => fileInput.current?.click()} disabled={!!uploading}>
              {uploading ? <span className="spinner" aria-hidden /> : <FileUp size={18} />} Choose PDFs
            </button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="notice notice-error"><AlertTriangle size={18} className="mt-0.5 shrink-0" /> {error}</p>}

      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl">Files {items.length > 0 && <span className="tnum font-medium text-ink-soft">{items.length}</span>}</h2>
          {canEdit && readyCount > 0 && (
            <div className="flex gap-2">
              <Link href={`/subjects/${roomId}/flashcards/new`} className="btn btn-soft btn-sm">Make flashcards</Link>
              <Link href={`/subjects/${roomId}/quizzes/new`} className="btn btn-soft btn-sm">Make a quiz</Link>
            </div>
          )}
        </div>
        {items.length === 0 ? (
          <div className="panel mt-3 flex flex-col items-center px-6 py-10 text-center" data-surface="neutral">
            <Mascot size={88} name="sleepy" alt="" />
            <p className="mt-4 text-lg font-bold">No files yet</p>
            <p className="mt-1 max-w-sm text-ink-soft">{canEdit ? "Add your first PDF and turn it into notes, flashcards and quizzes." : "Files appear here when the owner or an editor adds them."}</p>
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {items.map((m) => {
              const mine = canEdit && (m.uploadedBy === meId || isOwner);
              const reading = m.status === "processing" || m.status === "uploaded";
              const stale = m.status === "processing" && (!m.processingStartedAt || Date.now() - new Date(m.processingStartedAt).getTime() > 6 * 60 * 1000);
              return (
                <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4">
                  <span className={`grid h-14 w-11 shrink-0 place-items-center rounded-lg rounded-tr-2xl ${m.status === "failed" ? "bg-coral-tint text-coral" : "bg-primary-tint text-primary"}`}>
                    {reading && !stale ? <span className="spinner text-lg" aria-hidden /> : <FileText size={22} />}
                  </span>
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="flex items-center gap-2 font-bold leading-snug"><span className="[overflow-wrap:anywhere]">{m.title}</span> <NewTag show={!!m.isNew} /></p>
                    <p className="mt-0.5 text-[0.9375rem] text-ink-soft">
                      {m.status === "failed" ? <span className="text-coral">{m.error ?? "This file couldn't be read."}</span>
                        : stale ? "This is taking too long. Try again."
                        : reading ? "Being read now. You can leave this page."
                        : [m.uploadedBy === meId ? "You" : m.uploader, new Date(m.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }), m.pageCount ? `${m.pageCount} pages` : "", fmtSize(m.fileSize)].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 max-sm:ml-[3.75rem]">
                    {(m.status === "failed" || stale) && mine && <button className="btn btn-soft btn-sm" onClick={() => retry(m.id)}><RotateCw size={16} /> Try again</button>}
                    {m.status === "ready" && <button className="btn btn-soft btn-sm" onClick={() => viewNotes(m)}><BookOpen size={16} /> Notes</button>}
                    {m.filePath && <button className="btn btn-ghost btn-sm" onClick={() => openPdf(m)} aria-label={`Open the PDF of ${m.title}`}><ExternalLink size={16} /> PDF</button>}
                    {mine && <button className="icon-btn hover:!text-coral" onClick={() => remove(m)} aria-label={`Delete ${m.title}`}><Trash2 size={18} /></button>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {notes && <NotesDialog title={notes.title} content={notes.content} onClose={closeNotes} />}
      {showTextImport && <ImportChoiceDialog subjectId={roomId} onClose={() => setShowTextImport(false)} />}
    </div>
  );
}
