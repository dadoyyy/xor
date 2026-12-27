"use client";
import Select from "@/components/ui/Select";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import Mascot from "@/components/ui/Mascot";
import { useFeedback } from "@/components/ui/Feedback";
import type { CalendarEvent } from "@/types/subject";
import { addDays, daysBetween, formatDay, formatTime, relativeDay } from "@/utils/dates";
import { KINDS, type SubjectOption } from "../types";
import EventModal from "./EventModal";

type View = "month" | "list" | "someday";
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function shiftMonth(month: string, by: number): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
}

/** Whole weeks, Monday first, that cover the month. */
function monthDays(month: string): string[] {
  const first = `${month}-01`;
  const start = addDays(first, -((new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7));
  const length = daysBetween(first, `${shiftMonth(month, 1)}-01`);
  const cells = Math.ceil((daysBetween(start, first) + length) / 7) * 7;
  return Array.from({ length: cells }, (_, i) => addDays(start, i));
}

export default function CalendarClient({ initialEvents, subjects, today, initialDay }: { initialEvents: CalendarEvent[]; subjects: SubjectOption[]; today: string; initialDay: string | null }) {
  const router = useRouter();
  const { toast, confirm } = useFeedback();
  const [events, setEvents] = useState(initialEvents);
  useEffect(() => setEvents(initialEvents), [initialEvents]);
  const [view, setView] = useState<View>("month");
  const [subject, setSubject] = useState("all");
  const [day, setDay] = useState(initialDay ?? today);
  const [month, setMonth] = useState((initialDay ?? today).slice(0, 7));
  const [form, setForm] = useState<{ event?: CalendarEvent; date?: string } | null>(null);

  const names = useMemo(() => new Map(subjects.map((s) => [s.id, s.name])), [subjects]);
  const shown = useMemo(
    () =>
      events
        .filter((e) => subject === "all" || e.subject_id === subject)
        .sort((a, b) => `${a.due_date ?? "9"}${a.due_time ?? "99"}`.localeCompare(`${b.due_date ?? "9"}${b.due_time ?? "99"}`)),
    [events, subject],
  );
  const byDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const e of shown) if (e.due_date) map.set(e.due_date, [...(map.get(e.due_date) ?? []), e]);
    return map;
  }, [shown]);
  const undated = shown.filter((e) => !e.due_date);

  async function toggle(event: CalendarEvent) {
    const status = event.status === "done" ? "todo" : "done";
    setEvents((all) => all.map((e) => (e.id === event.id ? { ...e, status } : e)));
    const res = await fetch(`/api/calendar/${event.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) }).catch(() => null);
    if (res?.ok) return router.refresh();
    setEvents((all) => all.map((e) => (e.id === event.id ? event : e)));
    toast({ kind: "error", title: "That change wasn't saved", body: "Check your connection and try again." });
  }

  async function remove(event: CalendarEvent) {
    if (!(await confirm({ title: `Delete "${event.title}"?`, body: "It's removed from your calendar. This can't be undone.", confirmLabel: "Delete", danger: true }))) return;
    setEvents((all) => all.filter((e) => e.id !== event.id));
    const res = await fetch(`/api/calendar/${event.id}`, { method: "DELETE" }).catch(() => null);
    if (res?.ok) {
      router.refresh();
      return toast({ title: "Deleted" });
    }
    setEvents((all) => [...all, event]);
    toast({ kind: "error", title: "It wasn't deleted", body: "Check your connection and try again." });
  }

  function pick(d: string) {
    setDay(d);
    setMonth(d.slice(0, 7));
  }
  const row = { onToggle: toggle, onEdit: (event: CalendarEvent) => setForm({ event }), onDelete: remove, names, today };

  return (
    <div className="page">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[2rem] sm:text-4xl">Calendar</h1>
        <button type="button" onClick={() => setForm({ date: view === "someday" ? "" : view === "month" ? day : today })} className="btn btn-primary"><Plus size={18} /> Add to calendar</button>
      </header>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="segmented" role="group" aria-label="View">
          {([["month", "Month"], ["list", "List"], ["someday", "Someday"]] as const).map(([id, label]) => (
            <button key={id} type="button" aria-pressed={view === id} className="segment" onClick={() => setView(id)}>
              {label} {id === "someday" && undated.length > 0 && <span className="tnum font-medium opacity-70">{undated.length}</span>}
            </button>
          ))}
        </div>
        <Select label="Show subject" className="w-full sm:!w-64" align="end" value={subject} onChange={setSubject} options={[{ value: "all", label: "All subjects" }, ...subjects.map((s) => ({ value: s.id, label: s.name }))]} />
      </div>

      {view === "month" && (
        <div className="fade-in mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <section className="card overflow-hidden" aria-label="Month">
            <div className="flex items-center justify-between gap-2 px-4 py-3">
              <h2 className="text-xl" aria-live="polite">{formatDay(`${month}-01`, { month: "long", year: "numeric" })}</h2>
              <div className="flex items-center">
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => pick(today)}>Today</button>
                <button type="button" className="icon-btn" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft size={20} /></button>
                <button type="button" className="icon-btn" aria-label="Next month" onClick={() => setMonth(shiftMonth(month, 1))}><ChevronRight size={20} /></button>
              </div>
            </div>
            <div className="grid grid-cols-7 border-y border-line bg-wash" aria-hidden>
              {WEEKDAYS.map((d) => <span key={d} className="py-2 text-center text-sm font-semibold text-ink-soft">{d}</span>)}
            </div>
            <div key={month} className="fade-in grid grid-cols-7 gap-px bg-line">
              {monthDays(month).map((d) => {
                const list = byDay.get(d) ?? [];
                const inMonth = d.startsWith(month);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => pick(d)}
                    aria-pressed={d === day}
                    aria-label={`${formatDay(d, { weekday: "long", month: "long", day: "numeric" })}, ${list.length ? `${list.length} due` : "nothing due"}`}
                    className={`flex min-h-16 min-w-0 flex-col items-stretch gap-1 p-1.5 text-left transition-colors sm:min-h-[6.75rem] sm:p-2 ${d === day ? "bg-primary-tint" : "bg-surface hover:bg-wash"}`}
                  >
                    <span className={`tnum grid size-7 place-items-center rounded-full text-sm font-bold max-sm:mx-auto ${d === today ? "bg-primary text-white" : inMonth ? "" : "font-medium text-ink-soft"}`}>{Number(d.slice(8))}</span>
                    <span className="flex justify-center gap-1 sm:hidden">
                      {list.slice(0, 3).map((e) => <span key={e.id} className={`size-1.5 rounded-full ${e.status === "done" ? "bg-line-strong" : KINDS[e.event_type].dot}`} />)}
                    </span>
                    {list.slice(0, 2).map((e) => (
                      <span key={e.id} className={`hidden truncate rounded-md px-1.5 py-0.5 text-[0.8125rem] font-semibold sm:block ${e.status === "done" ? "bg-wash text-ink-soft line-through" : KINDS[e.event_type].pill}`}>{e.title}</span>
                    ))}
                    {list.length > 2 && <span className="hidden px-1.5 text-[0.8125rem] text-ink-soft sm:block">{list.length - 2} more</span>}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-sheet bg-sun-tint p-5 lg:sticky lg:top-6" data-surface="cream" aria-live="polite">
            <h2 className="text-xl">{relativeDay(day, today)}</h2>
            <p className="text-ink-soft">{formatDay(day, { weekday: "long", month: "long", day: "numeric" })}</p>
            {byDay.get(day)?.length ? (
              <ul key={day} className="stagger mt-3 divide-y divide-sun/60">{byDay.get(day)!.map((e) => <EventRow key={e.id} event={e} {...row} hideDate />)}</ul>
            ) : (
              <div className="flex flex-col items-center py-6 text-center">
                <Mascot name="sleepy" size={76} alt="" />
                <p className="mt-4 font-bold">Nothing on this day</p>
              </div>
            )}
            <button type="button" className="btn btn-sun mt-3 w-full" onClick={() => setForm({ date: day })}><Plus size={18} /> Add to {formatDay(day)}</button>
          </section>
        </div>
      )}

      {view === "list" && <ListView events={shown.filter((e) => e.due_date)} today={today} row={row} onAdd={() => setForm({ date: today })} />}

      {view === "someday" &&
        (undated.length ? (
          <section className="fade-in mt-5">
            <p className="text-ink-soft">Work without a date. Edit one to put it on the calendar.</p>
            <ul className="card mt-3 divide-y divide-line px-4">{undated.map((e) => <EventRow key={e.id} event={e} {...row} />)}</ul>
          </section>
        ) : (
          <Empty mascot="proud" title="Nothing waiting" text="Keep topics to revise or ideas here until you know when to do them." action="Add something" onClick={() => setForm({ date: "" })} />
        ))}

      {form && (
        <EventModal
          event={form.event}
          initialDate={form.date}
          subjects={subjects}
          onClose={() => setForm(null)}
          onSave={(saved) => {
            setEvents((all) => (all.some((e) => e.id === saved.id) ? all.map((e) => (e.id === saved.id ? saved : e)) : [...all, saved]));
            if (saved.due_date) pick(saved.due_date);
            toast({ title: form.event ? "Saved" : "Added to your calendar" });
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

type RowProps = { onToggle: (e: CalendarEvent) => void; onEdit: (e: CalendarEvent) => void; onDelete: (e: CalendarEvent) => void; names: Map<string, string>; today: string };

function EventRow({ event: e, onToggle, onEdit, onDelete, names, today, hideDate = false }: RowProps & { event: CalendarEvent; hideDate?: boolean }) {
  const done = e.status === "done";
  const late = !done && !!e.due_date && e.due_date < today;
  const when = [!hideDate && e.due_date ? relativeDay(e.due_date, today) : "", formatTime(e.due_time)].filter(Boolean).join(", ");
  return (
    <li className="flex items-start gap-3 py-3">
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={`${e.title}, done`}
        onClick={() => onToggle(e)}
        className={`relative mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg border-2 transition-colors after:absolute after:-inset-2.5 ${done ? "border-primary bg-primary text-white" : "border-line-strong bg-surface hover:border-primary"}`}
      >
        {done && <Check size={16} strokeWidth={3} className="pop" />}
      </button>
      <div className="min-w-0 flex-1">
        <p className={`font-bold leading-snug [overflow-wrap:anywhere] ${done ? "text-ink-soft line-through" : ""}`}>{e.title}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-ink-soft">
          <span className="inline-flex items-center gap-1.5"><span className={`size-2 rounded-full ${KINDS[e.event_type].dot}`} />{KINDS[e.event_type].label}</span>
          {when && <span>{when}</span>}
          {late && <span className="font-bold text-coral">Overdue</span>}
          {e.priority === "high" && !done && <span className="font-bold text-ink">High priority</span>}
        </p>
        {e.subject_id && names.has(e.subject_id) && <p className="truncate text-sm text-ink-soft">{names.get(e.subject_id)}</p>}
        {e.description && <p className="mt-1 text-[0.9375rem] [overflow-wrap:anywhere]">{e.description}</p>}
      </div>
      <div className="-mr-2 flex shrink-0">
        <button type="button" className="icon-btn !w-9 !min-w-9" aria-label={`Edit ${e.title}`} onClick={() => onEdit(e)}><Pencil size={17} /></button>
        <button type="button" className="icon-btn !w-9 !min-w-9 hover:!text-coral" aria-label={`Delete ${e.title}`} onClick={() => onDelete(e)}><Trash2 size={17} /></button>
      </div>
    </li>
  );
}

function ListView({ events, today, row, onAdd }: { events: CalendarEvent[]; today: string; row: RowProps; onAdd: () => void }) {
  if (!events.length) return <Empty mascot="thinking" title="No dates yet" text="Add exams, projects and assignments and they line up here." action="Add to calendar" onClick={onAdd} />;
  const open = events.filter((e) => e.status !== "done");
  const groups = [
    { title: "Overdue", items: open.filter((e) => e.due_date! < today) },
    { title: "Next 7 days", items: open.filter((e) => e.due_date! >= today && daysBetween(today, e.due_date!) < 7) },
    { title: "Later", items: open.filter((e) => daysBetween(today, e.due_date!) >= 7) },
    { title: "Done", items: events.filter((e) => e.status === "done").reverse() },
  ].filter((g) => g.items.length);
  return (
    <div className="fade-in mt-5 grid gap-7">
      {groups.map((g) => (
        <section key={g.title}>
          <h2 className="text-xl">{g.title}</h2>
          <ul className="card mt-3 divide-y divide-line px-4">{g.items.map((e) => <EventRow key={e.id} event={e} {...row} />)}</ul>
        </section>
      ))}
    </div>
  );
}

function Empty({ mascot, title, text, action, onClick }: { mascot: "proud" | "thinking"; title: string; text: string; action: string; onClick: () => void }) {
  return (
    <div className="panel fade-in mt-5 flex flex-col items-center px-6 py-12 text-center" data-surface="neutral">
      <Mascot name={mascot} size={104} alt="" />
      <h2 className="mt-5 text-xl">{title}</h2>
      <p className="mt-1.5 max-w-sm text-ink-soft">{text}</p>
      <button type="button" className="btn btn-primary mt-5" onClick={onClick}>{action}</button>
    </div>
  );
}
