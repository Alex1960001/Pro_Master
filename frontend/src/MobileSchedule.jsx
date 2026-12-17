import { DateTime } from "luxon";
import { useTranslation } from "react-i18next";

const ZONE = "Europe/Prague";

const labels = {
  ru: {
    today: "Сегодня",
    add: "Добавить запись",
    empty: "На этот день записей нет",
    loading: "Загрузка…",
    date: "Выбрать дату",
    previous: "Предыдущий день",
    next: "Следующий день",
  },
  uk: {
    today: "Сьогодні",
    add: "Додати запис",
    empty: "На цей день записів немає",
    loading: "Завантаження…",
    date: "Обрати дату",
    previous: "Попередній день",
    next: "Наступний день",
  },
  cs: {
    today: "Dnes",
    add: "Přidat rezervaci",
    empty: "Na tento den nejsou žádné rezervace",
    loading: "Načítání…",
    date: "Vybrat datum",
    previous: "Předchozí den",
    next: "Následující den",
  },
  en: {
    today: "Today",
    add: "Add appointment",
    empty: "No appointments for this day",
    loading: "Loading…",
    date: "Choose date",
    previous: "Previous day",
    next: "Next day",
  },
};

export default function MobileSchedule({
  appointments,
  date,
  loading,
  disabled,
  selectedId,
  onDateChange,
  onCreate,
  onSelect,
  onRefresh,
  clientName,
  statusText,
}) {
  const { t, i18n } = useTranslation();
  const language = (i18n.resolvedLanguage || "ru").split("-")[0];
  const text = labels[language] || labels.en;

  const day = DateTime.fromISO(date, { zone: ZONE })
    .startOf("day")
    .setLocale(language);

  const nextDay = day.plus({ days: 1 });
  const today = DateTime.now().setZone(ZONE).toISODate();
  const weekStart = day.startOf("week");

  const days = Array.from({ length: 7 }, (_, index) =>
    weekStart.plus({ days: index }),
  );

  const events = appointments
    .map((appointment) => ({
      appointment,
      start: DateTime.fromISO(appointment.starts_at, { zone: ZONE }),
      end: DateTime.fromISO(appointment.ends_at, { zone: ZONE }),
    }))
    .filter(
      ({ start, end }) =>
        start.isValid &&
        end.isValid &&
        end > start &&
        start < nextDay &&
        end > day,
    )
    .sort((a, b) => a.start.toMillis() - b.start.toMillis());

  function move(amount) {
    onDateChange(day.plus({ days: amount }).toISODate());
  }

  return (
    <div className="mobile-schedule">
      <div className="ms-navigation">
        <button
          type="button"
          className="secondary"
          aria-label={text.previous}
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
          {text.today}
        </button>

        <button
          type="button"
          className="secondary"
          aria-label={text.next}
          disabled={disabled}
          onClick={() => move(1)}
        >
          ›
        </button>
      </div>

      <h2 className="ms-title" aria-live="polite">
        {day.toFormat("cccc, d LLLL")}
      </h2>

      <label className="ms-date">
        <span>{text.date}</span>
        <input
          type="date"
          value={day.toISODate()}
          disabled={disabled}
          onChange={(event) => {
            if (event.target.value) {
              onDateChange(event.target.value);
            }
          }}
        />
      </label>

      <div className="ms-week" role="group" aria-label={text.date}>
        {days.map((item) => {
          const iso = item.toISODate();

          return (
            <button
              key={iso}
              type="button"
              className={`secondary ms-day ${iso === today ? "is-today" : ""}`}
              aria-label={item.toFormat("cccc, dd LLLL yyyy")}
              aria-pressed={iso === day.toISODate()}
              disabled={disabled}
              onClick={() => onDateChange(iso)}
            >
              <span>{item.toFormat("ccc")}</span>
              <strong>{item.day}</strong>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className="ms-add"
        disabled={disabled}
        onClick={() => onCreate(`${day.toISODate()}T09:00`)}
      >
        + {text.add}
      </button>

      <div className="ms-list" aria-busy={loading}>
        {loading && <p className="muted">{text.loading}</p>}

        {!loading && events.length === 0 && (
          <div className="ms-empty">{text.empty}</div>
        )}

        {events.map(({ appointment, start, end }) => (
          <button
            key={appointment.id}
            type="button"
            className={`secondary ms-card ${appointment.status}`}
            disabled={disabled}
            aria-pressed={selectedId === appointment.id}
            onClick={() => onSelect(appointment)}
          >
            <span className="ms-time">
              <strong>
                {start.toFormat(start < day ? "dd.MM HH:mm" : "HH:mm")}
              </strong>
              <span>
                {end.toFormat(end >= nextDay ? "dd.MM HH:mm" : "HH:mm")}
              </span>
            </span>

            <span className="ms-details">
              <strong>{clientName(appointment)}</strong>

              <span>
                {(appointment.items || []).map((item) => item.name).join(", ")}
              </span>

              <span className="ms-status">{statusText(appointment)}</span>
            </span>

            <span className="ms-arrow" aria-hidden="true">
              ›
            </span>
          </button>
        ))}
      </div>

      <div className="ms-footer">
        <span className="muted">{t("app.timezone")}</span>
        <button
          type="button"
          className="secondary"
          disabled={disabled || loading}
          onClick={onRefresh}
        >
          {t("appointments.refresh")}
        </button>
      </div>
    </div>
  );
}
