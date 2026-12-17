import { useState } from "react";
import { DateTime } from "luxon";
import { useTranslation } from "react-i18next";
import "./AppointmentDateTimePicker.css";

const ZONE = "Europe/Prague";

const translations = {
  ru: {
    date: "Дата",
    time: "Время",
    previous: "Предыдущий месяц",
    next: "Следующий месяц",
    choose: "Выберите дату",
    hour: "Часы",
    minute: "Минуты",
  },
  uk: {
    date: "Дата",
    time: "Час",
    previous: "Попередній місяць",
    next: "Наступний місяць",
    choose: "Виберіть дату",
    hour: "Години",
    minute: "Хвилини",
  },
  cs: {
    date: "Datum",
    time: "Čas",
    previous: "Předchozí měsíc",
    next: "Další měsíc",
    choose: "Vyberte datum",
    hour: "Hodiny",
    minute: "Minuty",
  },
  en: {
    date: "Date",
    time: "Time",
    previous: "Previous month",
    next: "Next month",
    choose: "Choose a date",
    hour: "Hours",
    minute: "Minutes",
  },
};

function parseValue(value) {
  if (!value) return null;

  const parsed = DateTime.fromISO(value, { zone: ZONE });
  return parsed.isValid ? parsed : null;
}

export default function AppointmentDateTimePicker({
  value,
  onChange,
  disabled = false,
}) {
  const { i18n } = useTranslation();
  const language = (i18n.resolvedLanguage || "ru").split("-")[0];
  const text = translations[language] || translations.ru;

  const selected = parseValue(value);
  const today = DateTime.now().setZone(ZONE);

  const [month, setMonth] = useState(() =>
    (parseValue(value) || DateTime.now().setZone(ZONE))
      .startOf("month")
      .toISODate(),
  );

  const [draftHour, setDraftHour] = useState("09");
  const [draftMinute, setDraftMinute] = useState("00");

  const visibleMonth = DateTime.fromISO(month, {
    zone: ZONE,
  }).setLocale(language);

  const firstDay = visibleMonth.startOf("week");

  const hour = selected ? selected.toFormat("HH") : draftHour;
  const minute = selected ? selected.toFormat("mm") : draftMinute;

  function chooseDate(day) {
    onChange(`${day.toISODate()}T${hour}:${minute}`);
  }

  function changeTime(nextHour, nextMinute) {
    setDraftHour(nextHour);
    setDraftMinute(nextMinute);

    if (selected) {
      onChange(`${selected.toISODate()}T${nextHour}:${nextMinute}`);
    }
  }

  const days = Array.from({ length: 42 }, (_, index) =>
    firstDay.plus({ days: index }),
  );

  return (
    <fieldset className="appointment-picker" disabled={disabled}>
      <legend>{text.date}</legend>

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

        <strong aria-live="polite">{visibleMonth.toFormat("LLLL yyyy")}</strong>

        <button
          type="button"
          className="secondary"
          aria-label={text.next}
          onClick={() => setMonth(visibleMonth.plus({ months: 1 }).toISODate())}
        >
          ›
        </button>
      </div>

      <div className="appointment-picker-grid">
        {days.slice(0, 7).map((day) => (
          <span className="appointment-picker-weekday" key={day.toISODate()}>
            {day.toFormat("ccc")}
          </span>
        ))}

        {days.map((day) => {
          const date = day.toISODate();
          const isSelected = selected?.toISODate() === date;
          const isToday = today.toISODate() === date;

          return (
            <button
              key={date}
              type="button"
              className={[
                "appointment-picker-day",
                isSelected ? "is-selected" : "secondary",
                day.month !== visibleMonth.month ? "is-outside" : "",
                isToday ? "is-today" : "",
              ].join(" ")}
              aria-label={day.toFormat("dd LLLL yyyy")}
              aria-pressed={isSelected}
              aria-current={isToday ? "date" : undefined}
              onClick={() => chooseDate(day)}
            >
              {day.day}
            </button>
          );
        })}
      </div>

      <p className="muted" aria-live="polite">
        {selected
          ? selected.setLocale(language).toFormat("dd LLLL yyyy")
          : text.choose}
      </p>

      <div className="appointment-picker-time">
        <span>{text.time}</span>

        <select
          aria-label={text.hour}
          value={hour}
          onChange={(event) => changeTime(event.target.value, minute)}
        >
          {Array.from({ length: 24 }, (_, index) => {
            const number = String(index).padStart(2, "0");

            return (
              <option key={number} value={number}>
                {number}
              </option>
            );
          })}
        </select>

        <span>:</span>

        <select
          aria-label={text.minute}
          value={minute}
          onChange={(event) => changeTime(hour, event.target.value)}
        >
          {Array.from({ length: 60 }, (_, index) => {
            const number = String(index).padStart(2, "0");

            return (
              <option key={number} value={number}>
                {number}
              </option>
            );
          })}
        </select>
      </div>
    </fieldset>
  );
}
