import { requireProfile } from "@/services/authService";
import { listLibrary } from "@/services/libraryService";
import { listUserCalendarEvents } from "@/services/calendarService";
import { CalendarClient } from "@/features/calendar";
import { dayIn } from "@/utils/dates";

export const metadata = { title: "xor" };

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const { user, profile } = await requireProfile();
  const [{ date }, subjects, events] = await Promise.all([searchParams, listLibrary(), listUserCalendarEvents(user.id)]);
  return (
    <CalendarClient
      initialEvents={events}
      subjects={subjects.map((s) => ({ id: s.id, name: s.name }))}
      today={dayIn(profile.timezone)}
      initialDay={/^\d{4}-\d{2}-\d{2}$/.test(date ?? "") ? date! : null}
    />
  );
}
