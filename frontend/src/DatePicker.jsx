import { useId, useState } from "react";
import { DateTime } from "luxon";
import { useTranslation } from "react-i18next";

const ZONE = "Europe/Prague";

const texts = {
  ru: {
    choose: "Выберите дату",
    previous: "Предыдущий месяц",
    next: "Следующий месяц",
  },
  uk: {
    choose: "Виберіть дату",
    previous: "Попередній місяць",
    next: "Наступний місяць",
  },
  cs: {
    choose: "Vyberte datum",
    previous: "Předchozí měsíc",
    next: "Další měsíc",
  },
  en: {
    choose: "Choose a date",
    previous: "Previous month",
    next: "Next month",
  },
};

function parseDate(value) {
  const date = DateTime.fromISO(value || "", { zone: ZONE });
  return date.isValid ? date : null;
}

export default function DatePicker({
  label,
  value,
  onChange,
  disabled = false,
}) {
  const { i18n } = useTranslation();
  const id = useId();
  const language = (i18n.resolvedLanguage || "ru").split("-")[0];
  const text = texts[language] || texts.ru;

  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() =>
    (parseDate(value) || DateTime.now().setZone(ZONE))
      .startOf("month")
      .toISODate(),
  );

  const selected = parseDate(value);
  const visibleMonth = DateTime.fromISO(month, {
    zone: ZONE,
  }).setLocale(language);

  const firstDay = visibleMonth.startOf("week");
  const today = DateTime.now().setZone(ZONE).toISODate();

  const days = Array.from({ length: 42 }, (_, index) =>
    firstDay.plus({ days: index }),
  );

  function toggleCalendar() {
    if (!open) {
      setMonth(
        (selected || DateTime.now().setZone(ZONE)).startOf("month").toISODate(),
      );
    }

    setOpen((current) => !current);
  }

  return (
    <div
      className="date-picker"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setOpen(false);
        }
      }}
    >
      <span id={`${id}-label`}>{label}</span>

      <button
        type="button"
        className="secondary date-picker-trigger"
        aria-labelledby={`${id}-label ${id}-value`}
        aria-expanded={open && !disabled}
        aria-controls={`${id}-calendar`}
        disabled={disabled}
        onClick={toggleCalendar}
      >
        <span id={`${id}-value`}>
          {selected ? selected.toFormat("dd.MM.yyyy") : text.choose}
        </span>
        <span aria-hidden="true">▾</span>
      </button>

      {open && !disabled && (
        <div id={`${id}-calendar`} className="date-picker-calendar">
          <div className="appointment-picker-header">
            <button
              type="button"
              className="secondary"
              aria-label={text.previous}
              onClick={() =>
                setMonth(visibleMonth.minus({ months: 1 }).toISODate())
              }
            >
              ‹
            </button>

            <strong aria-live="polite">
              {visibleMonth.toFormat("LLLL yyyy")}
            </strong>

            <button
              type="button"
              className="secondary"
              aria-label={text.next}
              onClick={() =>
                setMonth(visibleMonth.plus({ months: 1 }).toISODate())
              }
            >
              ›
            </button>
          </div>

          <div className="appointment-picker-grid">
            {days.slice(0, 7).map((day) => (
              <span
                key={day.toISODate()}
                className="appointment-picker-weekday"
              >
                {day.toFormat("ccc")}
              </span>
            ))}

            {days.map((day) => {
              const date = day.toISODate();
              const isSelected = date === value;

              return (
                <button
                  key={date}
                  type="button"
                  className={[
                    "appointment-picker-day",
                    isSelected ? "is-selected" : "secondary",
                    day.month !== visibleMonth.month ? "is-outside" : "",
                    date === today ? "is-today" : "",
                  ].join(" ")}
                  aria-label={day.toFormat("dd.MM.yyyy")}
                  aria-pressed={isSelected}
                  aria-current={date === today ? "date" : undefined}
                  onClick={() => {
                    onChange(date);
                    setOpen(false);
                  }}
                >
                  {day.day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
