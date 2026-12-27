import type { CalendarEventType } from "@/types/subject";

export type SubjectOption = { id: string; name: string };

/** One colour per kind of work, always shown next to its name. */
export const KINDS: Record<CalendarEventType, { label: string; dot: string; pill: string }> = {
  assignment: { label: "Assignment", dot: "bg-primary", pill: "bg-primary-tint text-primary-deep" },
  project: { label: "Project", dot: "bg-ink", pill: "bg-canvas-deep text-ink" },
  exam: { label: "Exam", dot: "bg-coral", pill: "bg-coral-tint text-coral" },
  backlog: { label: "Someday", dot: "bg-sun", pill: "bg-sun-tint text-sun-deep" },
};
