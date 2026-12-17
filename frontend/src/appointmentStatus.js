import { DateTime } from "luxon";

export function isUnfinishedAppointment(appointment, now = Date.now()) {
  if (appointment?.status !== "scheduled" || !appointment.ends_at) {
    return false;
  }

  const end = DateTime.fromISO(appointment.ends_at, {
    zone: "Europe/Prague",
  });

  return end.isValid && end.toMillis() <= now;
}
