import { useEffect, useMemo, useRef, useState } from "react";
import { DateTime } from "luxon";
import { useTranslation } from "react-i18next";
import { loadAll } from "./AppointmentForm";
import { isUnfinishedAppointment } from "./appointmentStatus";
import "./AppointmentCalendar.css";
import MobileSchedule from "./MobileSchedule";

const ZONE = "Europe/Prague";
const SLOT_HEIGHT = 36;
const DAY_HEIGHT = SLOT_HEIGHT * 48;

function readDate(value) {
  return DateTime.fromISO(value, { zone: ZONE }).startOf("day");
}

function readTime(value) {
  return DateTime.fromISO(value, { zone: ZONE });
}

export function getCalendarRange(date, view) {
  const anchor = readDate(date);
  let start = anchor;
  let end = anchor;

  if (view === "week") {
    start = anchor.startOf("week");
    end = start.plus({ days: 6 });
  }

  if (view === "month") {
    start = anchor.startOf("month").startOf("week");
    end = anchor.endOf("month").endOf("week").startOf("day");
  }

  return { from: start.toISODate(), to: end.toISODate() };
}

// Размещаем пересекающиеся записи рядом.
function layoutAppointments(appointments, day) {
  const nextDay = day.plus({ days: 1 });
  const events = appointments.flatMap((appointment) => {
    const start = readTime(appointment.starts_at);
    const end = readTime(appointment.ends_at);

    if (
      !start.isValid ||
      !end.isValid ||
      end <= start ||
      start >= nextDay ||
      end <= day
    ) {
      return [];
    }

    const startMinute = start < day ? 0 : start.hour * 60 + start.minute;
    const endMinute = end >= nextDay ? 1440 : end.hour * 60 + end.minute;
    const top = (startMinute / 30) * SLOT_HEIGHT;
    const height = Math.min(
      DAY_HEIGHT - top,
      Math.max(
        24,
        ((Math.max(startMinute + 1, endMinute) - startMinute) / 30) *
          SLOT_HEIGHT,
      ),
    );

    return [
      {
        appointment,
        top,
        height,
        bottom: top + height,
        lane: 0,
        lanes: 1,
      },
    ];
  });

  events.sort((a, b) => a.top - b.top || b.height - a.height);

  let group = [];
  let groupBottom = -1;
  let laneEnds = [];

  function finishGroup() {
    const count = Math.max(1, laneEnds.length);
    group.forEach((event) => {
      event.lanes = count;
    });
  }

  for (const event of events) {
    if (event.top >= groupBottom) {
      finishGroup();
      group = [];
      laneEnds = [];
      groupBottom = -1;
    }

    let lane = laneEnds.findIndex((end) => end <= event.top);
    if (lane === -1) lane = laneEnds.length;

    event.lane = lane;
    laneEnds[lane] = event.bottom;
    group.push(event);
    groupBottom = Math.max(groupBottom, event.bottom);
  }

  finishGroup();
  return events;
}

export default function AppointmentCalendar({
  token,
  appointments,
  date,
  view,
  loading,
  disabled,
  selectedId,
  onDateChange,
  onViewChange,
  onCreate,
  onSelect,
  onRefresh,
  onComplete,
  appointmentsRevision,
  currentTime,
}) {
  const { t, i18n } = useTranslation();
  const scrollRef = useRef(null);
  const [clients, setClients] = useState([]);
  const [clientsError, setClientsError] = useState(false);
  const [reminderAppointments, setReminderAppointments] = useState([]);
  const [remindersOpen, setRemindersOpen] = useState(false);
  const [remindersError, setRemindersError] = useState(false);
  const [remindersLoading, setRemindersLoading] = useState(true);

  const language = (i18n.resolvedLanguage || "ru").split("-")[0];
  const anchor = readDate(date).setLocale(language);
  const today = DateTime.now().setZone(ZONE).toISODate();
  const range = getCalendarRange(date, view);
  const firstDay = readDate(range.from).setLocale(language);
  const lastDay = readDate(range.to);
  const days = [];

  for (
    let day = firstDay;
    day.toMillis() <= lastDay.toMillis();
    day = day.plus({ days: 1 })
  ) {
    days.push(day);
  }

  useEffect(() => {
    const controller = new AbortController();

    loadAll("/api/clients/", token, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setClients(data);
        setClientsError(false);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setClients([]);
        setClientsError(true);
      });

    return () => controller.abort();
  }, [token]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadReminders() {
      setRemindersLoading(true);
      setRemindersError(false);

      try {
        // Без дат: напоминания не зависят от открытого периода календаря.
        const data = await loadAll(
          "/api/appointments/",
          token,
          controller.signal,
        );

        if (controller.signal.aborted) return;

        if (!Array.isArray(data)) {
          throw new Error("Ожидался список записей");
        }

        setReminderAppointments(data);
      } catch {
        if (!controller.signal.aborted) setRemindersError(true);
      } finally {
        if (!controller.signal.aborted) setRemindersLoading(false);
      }
    }

    loadReminders();
    return () => controller.abort();
  }, [token, appointmentsRevision]);

  useEffect(() => {
    if (view !== "month" && scrollRef.current) {
      scrollRef.current.scrollTop = SLOT_HEIGHT * 16;
    }
  }, [date, view]);

  // Разбираем даты только при загрузке данных, а не на каждом тике часов.
  const scheduledReminders = useMemo(
    () =>
      reminderAppointments
        .filter((appointment) => isUnfinishedAppointment(appointment, Infinity))
        .map((appointment) => ({
          appointment,
          endMs: readTime(appointment.ends_at).toMillis(),
        }))
        .sort((a, b) => a.endMs - b.endMs),
    [reminderAppointments],
  );

  const unfinishedAppointments = scheduledReminders.filter(
    ({ endMs }) => endMs <= currentTime,
  );

  const clientNames = new Map(
    clients.map((client) => [String(client.id), client.name]),
  );

  function clientName(appointment) {
    return (
      clientNames.get(String(appointment.client)) ||
      t("appointments.client", { id: appointment.client })
    );
  }

  function statusText(appointment) {
    return t(`appointments.statuses.${appointment.status}`, {
      defaultValue: appointment.status,
    });
  }

  function eventDescription(appointment) {
    return [
      `${readTime(appointment.starts_at).toFormat("dd-MM-yyyy HH:mm")} — ${readTime(appointment.ends_at).toFormat("HH:mm")}`,
      clientName(appointment),
      (appointment.items || []).map((item) => item.name).join(", "),
      statusText(appointment),
    ]
      .filter(Boolean)
      .join("\n");
  }

  function move(direction) {
    const unit =
      view === "month" ? "months" : view === "week" ? "weeks" : "days";
    onDateChange(anchor.plus({ [unit]: direction }).toISODate());
  }

  const title =
    view === "month"
      ? anchor.toFormat("LLLL yyyy")
      : view === "week"
        ? `${firstDay.toFormat("dd-MM-yyyy")} — ${lastDay.toFormat("dd-MM-yyyy")}`
        : anchor.toFormat("dd-MM-yyyy");

  const validAppointments = useMemo(
    () =>
      appointments.filter(
        (appointment) =>
          readTime(appointment.starts_at).isValid &&
          readTime(appointment.ends_at).isValid,
      ),
    [appointments],
  );

  return (
    <section className="appointment-calendar" aria-busy={loading}>
      {remindersError ? (
        <p className="error" role="alert">
          {t("clientHistory.remindersLoadError", {
            defaultValue: "Не удалось загрузить незавершённые записи.",
          })}{" "}
          <button
            type="button"
            className="secondary"
            disabled={disabled}
            onClick={onRefresh}
          >
            {t("appointments.refresh")}
          </button>
        </p>
      ) : unfinishedAppointments.length > 0 ? (
        <div className="panel cal-reminders" aria-busy={remindersLoading}>
          <button
            type="button"
            className="secondary"
            aria-expanded={remindersOpen}
            onClick={() => setRemindersOpen((open) => !open)}
          >
            {t("clientHistory.unfinishedCount", {
              defaultValue: "Незавершённые записи: {{count}}",
              count: unfinishedAppointments.length,
            })}
          </button>

          {remindersOpen && (
            <ul>
              {unfinishedAppointments.map(({ appointment }) => (
                <li key={appointment.id}>
                  <span>
                    {readTime(appointment.starts_at).toFormat(
                      "dd-MM-yyyy HH:mm",
                    )}
                    {" — "}
                    {clientName(appointment)}
                  </span>{" "}
                  <button
                    type="button"
                    className="secondary"
                    disabled={disabled || remindersLoading}
                    onClick={() => onComplete(appointment)}
                  >
                    {t("completion.submit")}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      <MobileSchedule
        appointments={appointments}
        date={date}
        loading={loading}
        disabled={disabled}
        selectedId={selectedId}
        onDateChange={onDateChange}
        onCreate={onCreate}
        onSelect={onSelect}
        onRefresh={onRefresh}
        clientName={clientName}
        statusText={statusText}
      />

      <div className="cal-desktop-content">
        <div className="cal-toolbar">
          <div className="cal-navigation">
            <button
              type="button"
              className="secondary"
              aria-label={t("calendar.previous")}
              disabled={disabled}
              onClick={() => move(-1)}
            >
              ‹
            </button>

            <button
              type="button"
              className="secondary"
              disabled={disabled}
              onClick={() => onDateChange(today)}
            >
              {t("calendar.today")}
            </button>

            <button
              type="button"
              className="secondary"
              aria-label={t("calendar.next")}
              disabled={disabled}
              onClick={() => move(1)}
            >
              ›
            </button>
          </div>

          <h2 className="cal-title" aria-live="polite">
            {title}
          </h2>

          <div className="cal-view-buttons">
            {["day", "week", "month"].map((value) => (
              <button
                key={value}
                type="button"
                className={view === value ? "" : "secondary"}
                aria-pressed={view === value}
                disabled={disabled}
                onClick={() => onViewChange(value)}
              >
                {t(`calendar.${value}`)}
              </button>
            ))}
          </div>
        </div>

        <div className="cal-caption">
          <p className="muted">
            {t(view === "month" ? "calendar.monthHint" : "calendar.hint")}{" "}
            {t("app.timezone")}
          </p>
          <button
            type="button"
            className="secondary"
            disabled={disabled}
            onClick={onRefresh}
          >
            {t("appointments.refresh")}
          </button>
        </div>

        {clientsError && <p className="muted">{t("calendar.clientsError")}</p>}

        {view === "month" ? (
          <div className="cal-month-scroll">
            <div className="cal-month">
              {days.slice(0, 7).map((day) => (
                <div className="cal-weekday" key={day.toISODate()}>
                  {day.toFormat("ccc")}
                </div>
              ))}

              {days.map((day) => {
                const dayISO = day.toISODate();
                const nextDay = day.plus({ days: 1 });
                const events = validAppointments.filter(
                  (appointment) =>
                    readTime(appointment.starts_at) < nextDay &&
                    readTime(appointment.ends_at) > day,
                );

                return (
                  <div
                    key={dayISO}
                    className={[
                      "cal-month-cell",
                      day.month !== anchor.month ? "is-outside" : "",
                      dayISO === today ? "is-today" : "",
                    ].join(" ")}
                  >
                    <button
                      type="button"
                      className="cal-date-button secondary"
                      disabled={disabled}
                      aria-label={day.toFormat("dd-MM-yyyy")}
                      onClick={() => {
                        onDateChange(dayISO);
                        onViewChange("day");
                      }}
                    >
                      {day.toFormat("dd")}
                    </button>

                    <div className="cal-month-events">
                      {events.map((appointment) => (
                        <button
                          key={appointment.id}
                          type="button"
                          className={`cal-month-event secondary ${appointment.status}`}
                          disabled={disabled}
                          title={eventDescription(appointment)}
                          aria-label={eventDescription(appointment)}
                          aria-pressed={selectedId === appointment.id}
                          onClick={() => onSelect(appointment)}
                        >
                          <strong>
                            {readTime(appointment.starts_at).toFormat("HH:mm")}{" "}
                            {clientName(appointment)}
                          </strong>
                          <span>{statusText(appointment)}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div
            className="cal-time-scroll"
            ref={scrollRef}
            tabIndex={0}
            aria-label={title}
          >
            <div
              className={`cal-time-grid ${view === "day" ? "is-day" : ""}`}
              style={{ "--cal-days": days.length }}
            >
              <div className="cal-corner">24h</div>

              {days.map((day) => (
                <button
                  key={day.toISODate()}
                  type="button"
                  className={`cal-day-heading secondary ${day.toISODate() === today ? "is-today" : ""}`}
                  disabled={disabled}
                  onClick={() => {
                    onDateChange(day.toISODate());
                    onViewChange("day");
                  }}
                >
                  <span>{day.toFormat("ccc")}</span>
                  <strong>{day.toFormat("dd-MM-yyyy")}</strong>
                </button>
              ))}

              <div className="cal-hours" style={{ height: DAY_HEIGHT }}>
                {Array.from({ length: 24 }, (_, hour) => (
                  <span key={hour} style={{ top: hour * SLOT_HEIGHT * 2 }}>
                    {String(hour).padStart(2, "0")}:00
                  </span>
                ))}
              </div>

              {days.map((day) => (
                <div
                  key={day.toISODate()}
                  className="cal-day-column"
                  style={{ height: DAY_HEIGHT }}
                >
                  {Array.from({ length: 48 }, (_, index) => {
                    const hour = Math.floor(index / 2);
                    const minute = index % 2 === 0 ? 0 : 30;
                    const slot = day.set({
                      hour,
                      minute,
                      second: 0,
                      millisecond: 0,
                    });

                    // Не даём выбрать несуществующее время при смене часов.
                    const validSlot =
                      slot.hour === hour && slot.minute === minute;
                    const busy = validAppointments.some(
                      (appointment) =>
                        appointment.status !== "cancelled" &&
                        readTime(appointment.starts_at) <
                          slot.plus({ minutes: 30 }) &&
                        readTime(appointment.ends_at) > slot,
                    );

                    return (
                      <button
                        key={index}
                        type="button"
                        className={`cal-slot secondary ${busy ? "is-busy" : ""}`}
                        style={{ height: SLOT_HEIGHT }}
                        disabled={disabled || busy || !validSlot}
                        aria-label={t("calendar.createAt", {
                          date: day.toFormat("dd-MM-yyyy"),
                          time: `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`,
                        })}
                        onClick={() =>
                          onCreate(slot.toFormat("yyyy-MM-dd'T'HH:mm"))
                        }
                      />
                    );
                  })}

                  {layoutAppointments(validAppointments, day).map((event) => {
                    const appointment = event.appointment;

                    return (
                      <button
                        key={appointment.id}
                        type="button"
                        className={`cal-event secondary ${appointment.status}`}
                        style={{
                          top: event.top,
                          height: event.height,
                          left: `calc(${(event.lane / event.lanes) * 100}% + 3px)`,
                          width: `calc(${100 / event.lanes}% - 6px)`,
                        }}
                        disabled={disabled}
                        title={eventDescription(appointment)}
                        aria-label={eventDescription(appointment)}
                        aria-pressed={selectedId === appointment.id}
                        onClick={() => onSelect(appointment)}
                      >
                        <strong>
                          {readTime(appointment.starts_at).toFormat("HH:mm")}
                          {"–"}
                          {readTime(appointment.ends_at).toFormat("HH:mm")}
                        </strong>
                        <span className="cal-client">
                          {clientName(appointment)}
                        </span>
                        <span>
                          {(appointment.items || [])
                            .map((item) => item.name)
                            .join(", ")}
                        </span>
                        <span className="cal-event-status">
                          {statusText(appointment)}
                        </span>

                        {appointment.total_price != null && (
                          <span>
                            {t("appointments.cost")}
                            {": "}
                            {Number(appointment.total_price).toLocaleString(
                              language,
                            )}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}

        {!loading && appointments.length === 0 && (
          <p className="cal-empty">{t("calendar.empty")}</p>
        )}
      </div>
    </section>
  );
}
