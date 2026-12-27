"use client";
import { useState } from "react";
import DateField from "@/components/ui/DateField";
import Dialog from "@/components/ui/Dialog";
import Select, { type SelectOption } from "@/components/ui/Select";
import TimeField from "@/components/ui/TimeField";
import type { CalendarEvent, CalendarEventPriority, CalendarEventType } from "@/types/subject";
import { KINDS, type SubjectOption } from "../types";

const PRIORITIES: SelectOption<CalendarEventPriority>[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Normal" },
  { value: "high", label: "High" },
];

export default function EventModal({ event, initialDate, subjects, onClose, onSave }: { event?: CalendarEvent; initialDate?: string; subjects: SubjectOption[]; onClose: () => void; onSave: (saved: CalendarEvent) => void }) {
  const [title, setTitle] = useState(event?.title ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [kind, setKind] = useState<CalendarEventType>(event?.event_type ?? (initialDate === "" ? "backlog" : "assignment"));
  const [priority, setPriority] = useState<CalendarEventPriority>(event?.priority ?? "medium");
  const [subjectId, setSubjectId] = useState(event?.subject_id ?? "");
  const [date, setDate] = useState(event ? (event.due_date ?? "") : (initialDate ?? ""));
  const [time, setTime] = useState(event?.due_time?.slice(0, 5) ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(event ? `/api/calendar/${event.id}` : "/api/calendar", {
        method: event ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), description: description.trim() || null, event_type: kind, priority, subject_id: subjectId || null, due_date: date || null, due_time: (date && time) || null }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "It wasn't saved. Try again.");
      onSave(data.event);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "It wasn't saved. Try again.");
      setBusy(false);
    }
  }

  return (
    <Dialog title={event ? "Edit" : "Add to calendar"} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-4">
        <div>
          <label className="label" htmlFor="ev-title">What is it?</label>
          <input id="ev-title" data-autofocus className="input" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Biology lab report" />
        </div>
        <fieldset>
          <legend className="label">Kind</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-[repeat(4,auto)]">
            {(Object.keys(KINDS) as CalendarEventType[]).map((k) => (
              <label key={k} className="flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border-2 border-transparent bg-wash px-1 text-sm font-semibold hover:bg-primary-tint transition-colors has-[:checked]:border-primary has-[:checked]:bg-primary-tint has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary">
                <input type="radio" name="kind" className="sr-only" checked={kind === k} onChange={() => setKind(k)} />
                <span className={`size-2 rounded-full ${KINDS[k].dot}`} /> {KINDS[k].label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label" htmlFor="ev-date">Date</label><DateField id="ev-date" value={date} onChange={setDate} /></div>
          <div><label className="label" htmlFor="ev-time">Time</label><TimeField id="ev-time" value={time} disabled={!date} onChange={setTime} /></div>
          <p className="hint col-span-2 -mt-1.5">No date yet? Leave it empty and it goes to Someday.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-[1.6fr_1fr]">
          <div>
            <label className="label" htmlFor="ev-subject">Subject</label>
            <Select id="ev-subject" label="Subject" className="w-full" value={subjectId} onChange={setSubjectId} options={[{ value: "", label: "None" }, ...subjects.map((s) => ({ value: s.id, label: s.name }))]} />
          </div>
          <div>
            <label className="label" htmlFor="ev-priority">Priority</label>
            <Select id="ev-priority" label="Priority" className="w-full" align="end" value={priority} onChange={setPriority} options={PRIORITIES} />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="ev-notes">Notes <span className="font-normal text-ink-soft">(optional)</span></label>
          <textarea id="ev-notes" className="input" rows={2} maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        {error && <p role="alert" className="notice notice-error">{error}</p>}
        <div className="dialog-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={busy || !title.trim()}>{busy && <span className="spinner" aria-hidden />}{busy ? "Saving" : event ? "Save" : "Add"}</button>
        </div>
      </form>
    </Dialog>
  );
}
