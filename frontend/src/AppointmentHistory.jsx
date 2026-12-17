import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import formatApiError from "./formatApiError";
import AppointmentMonthSummary from "./AppointmentMonthSummary";
import financialLabels from "./financialLabels";
import DatePicker from "./DatePicker";
import "./AppointmentHistory.css";
const texts = {
  ru: {
    title: "История процедур",
    from: "С даты",
    to: "По дату",
    show: "Показать",
    client: "Имя клиента",
    service: "Название услуги",
    loading: "Загружаем историю…",
    empty: "За выбранный период завершённых процедур нет.",
    noResults: "По этим фильтрам ничего не найдено.",
    services: "Услуги",
    serviceTotal: "Стоимость услуг",
    materials: "Использованные материалы",
    noMaterials: "Расход материалов не записан.",
    materialTotal: "Себестоимость материалов",
    afterMaterials: "После вычета материалов",
    notice:
      "Период определяется по дате начала записи. Стоимость услуг не подтверждает получение оплаты. Сумма после материалов — не чистая прибыль.",
    invalidRange: "Начальная дата не должна быть позже конечной.",
    requestFailed: "Не удалось загрузить историю.",
    sessionExpired: "Сессия истекла. Войдите заново.",
    invalidResponse: "Сервер вернул некорректные данные.",
    appointment: "Запись",
  },
  uk: {
    title: "Історія процедур",
    from: "З дати",
    to: "До дати",
    show: "Показати",
    client: "Ім’я клієнта",
    service: "Назва послуги",
    loading: "Завантажуємо історію…",
    empty: "За вибраний період завершених процедур немає.",
    noResults: "За цими фільтрами нічого не знайдено.",
    services: "Послуги",
    serviceTotal: "Вартість послуг",
    materials: "Використані матеріали",
    noMaterials: "Витрату матеріалів не записано.",
    materialTotal: "Собівартість матеріалів",
    afterMaterials: "Після вирахування матеріалів",
    notice:
      "Період визначається за датою початку запису. Вартість послуг не підтверджує отримання оплати. Сума після матеріалів — не чистий прибуток.",
    invalidRange: "Початкова дата не може бути пізніше кінцевої.",
    requestFailed: "Не вдалося завантажити історію.",
    sessionExpired: "Сесія закінчилася. Увійдіть знову.",
    invalidResponse: "Сервер повернув некоректні дані.",
    appointment: "Запис",
  },
  cs: {
    title: "Historie procedur",
    from: "Od",
    to: "Do",
    show: "Zobrazit",
    client: "Jméno klienta",
    service: "Název služby",
    loading: "Načítání historie…",
    empty: "Ve vybraném období nejsou dokončené procedury.",
    noResults: "Pro tyto filtry nebyly nalezeny žádné výsledky.",
    services: "Služby",
    serviceTotal: "Cena služeb",
    materials: "Použité materiály",
    noMaterials: "Spotřeba materiálů nebyla zaznamenána.",
    materialTotal: "Náklady na materiály",
    afterMaterials: "Po odečtení materiálů",
    notice:
      "Období se řídí datem začátku termínu. Cena služeb nepotvrzuje přijetí platby. Částka po odečtení materiálů není čistý zisk.",
    invalidRange: "Počáteční datum nesmí být pozdější než koncové.",
    requestFailed: "Historii se nepodařilo načíst.",
    sessionExpired: "Relace vypršela. Přihlaste se znovu.",
    invalidResponse: "Server vrátil neplatná data.",
    appointment: "Termín",
  },
  en: {
    title: "Appointment history",
    from: "From",
    to: "To",
    show: "Show",
    client: "Client name",
    service: "Service name",
    loading: "Loading history…",
    empty: "No completed appointments in this period.",
    noResults: "No results match these filters.",
    services: "Services",
    serviceTotal: "Service total",
    materials: "Materials used",
    noMaterials: "No material usage recorded.",
    materialTotal: "Material costs",
    afterMaterials: "After materials",
    notice:
      "The period is based on the appointment start date. Service totals do not confirm payment received. The amount after materials is not net profit.",
    invalidRange: "The start date must not be after the end date.",
    requestFailed: "Could not load history.",
    sessionExpired: "Your session has expired. Please sign in again.",
    invalidResponse: "The server returned invalid data.",
    appointment: "Appointment",
  },
};
const financeTitles = {
  ru: "Финансы",
  uk: "Фінанси",
  cs: "Finance",
  en: "Finances",
};

const historyNotices = {
  ru: "Период определяется по дате начала записи.",
  uk: "Період визначається за датою початку запису.",
  cs: "Období se řídí datem začátku termínu.",
  en: "The period is based on the appointment start date.",
};
function initialPeriod() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Prague",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === "year").value;
  const month = parts.find((part) => part.type === "month").value;

  const lastDay = new Date(
    Date.UTC(Number(year), Number(month), 0),
  ).getUTCDate();

  return {
    from: `${year}-${month}-01`,
    to: `${year}-${month}-${lastDay}`,
  };
}

export default function AppointmentHistory({ token, financial = false }) {
  const { t, i18n } = useTranslation();

  const language = (i18n.resolvedLanguage || "ru").split("-")[0];
  const labels = texts[language] || texts.ru;
  const finance = financialLabels(language);

  const locale =
    {
      ru: "ru-RU",
      uk: "uk-UA",
      cs: "cs-CZ",
      en: "en-GB",
    }[language] || "ru-RU";

  const [draft, setDraft] = useState(initialPeriod);
  const [period, setPeriod] = useState(initialPeriod);
  const [refresh, setRefresh] = useState(0);

  const [appointments, setAppointments] = useState([]);
  const [clientSearch, setClientSearch] = useState("");
  const [serviceSearch, setServiceSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Ошибки загрузки переводим без повторного запроса
  // при переключении языка.
  const [errorKind, setErrorKind] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadHistory() {
      setLoading(true);
      setError("");
      setErrorKind("");
      setAppointments([]);

      try {
        const params = new URLSearchParams({
          status: "completed",
          date_from: period.from,
          date_to: period.to,
        });

        let url = `/api/appointments/?${params}`;
        const all = [];

        while (url) {
          const response = await fetch(url, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
          });

          if (response.status === 401) {
            setErrorKind("sessionExpired");
            return;
          }

          const text = await response.text();
          let data = null;

          if (text) {
            try {
              data = JSON.parse(text);
            } catch {
              setErrorKind("invalidResponse");
              return;
            }
          }

          if (!response.ok) {
            throw new Error(formatApiError(data, response.status));
          }

          const items = Array.isArray(data) ? data : data?.results;

          if (!Array.isArray(items)) {
            setErrorKind("invalidResponse");
            return;
          }

          all.push(...items);

          if (!Array.isArray(data) && data.next) {
            const next = new URL(data.next, window.location.origin);
            url = next.pathname + next.search;
          } else {
            url = null;
          }
        }

        all.sort(
          (a, b) =>
            new Date(b.starts_at) - new Date(a.starts_at) || b.id - a.id,
        );

        if (!controller.signal.aborted) {
          setAppointments(
            all.filter((appointment) => appointment.status === "completed"),
          );
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          if (err.message) {
            setError(err.message);
          } else {
            setErrorKind("requestFailed");
          }
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadHistory();

    return () => controller.abort();
  }, [token, period.from, period.to, refresh]);

  const filtered = useMemo(() => {
    const clientQuery = clientSearch.trim().toLocaleLowerCase();
    const serviceQuery = serviceSearch.trim().toLocaleLowerCase();

    return appointments.filter((appointment) => {
      const matchesClient = String(appointment.client_name || "")
        .toLocaleLowerCase()
        .includes(clientQuery);

      const matchesService =
        !serviceQuery ||
        (appointment.items || []).some((item) =>
          String(item.name || "")
            .toLocaleLowerCase()
            .includes(serviceQuery),
        );

      return matchesClient && matchesService;
    });
  }, [appointments, clientSearch, serviceSearch]);

  function showPeriod(event) {
    event.preventDefault();

    if (loading || !draft.from || !draft.to || draft.from > draft.to) {
      return;
    }

    setPeriod({ ...draft });
    setRefresh((value) => value + 1);
  }

  function money(value) {
    return Number(value ?? 0).toLocaleString(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  function quantity(value) {
    return Number(value).toLocaleString(locale, {
      maximumFractionDigits: 3,
    });
  }

  function dateTime(value) {
    return new Intl.DateTimeFormat(locale, {
      timeZone: "Europe/Prague",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(new Date(value));
  }

  const invalidRange = draft.from > draft.to;
  const displayedError = error || (errorKind ? labels[errorKind] : "");

  return (
    <section
      className={`appointment-history ${financial ? "is-financial" : ""}`}
    >
      <h2>
        {financial ? financeTitles[language] || financeTitles.ru : labels.title}
      </h2>

      <form className="panel history-filters" onSubmit={showPeriod}>
        <DatePicker
          label={labels.from}
          value={draft.from}
          onChange={(value) =>
            setDraft((current) => ({
              ...current,
              from: value,
            }))
          }
        />

        <DatePicker
          label={labels.to}
          value={draft.to}
          onChange={(value) =>
            setDraft((current) => ({
              ...current,
              to: value,
            }))
          }
        />

        <button
          type="submit"
          disabled={loading || invalidRange || !draft.from || !draft.to}
        >
          {labels.show}
        </button>

        {invalidRange && (
          <p className="error" role="alert">
            {labels.invalidRange}
          </p>
        )}
      </form>

      <div className="panel history-search">
        <label>
          {labels.client}
          <input
            type="search"
            value={clientSearch}
            onChange={(event) => setClientSearch(event.target.value)}
          />
        </label>

        <label>
          {labels.service}
          <input
            type="search"
            value={serviceSearch}
            onChange={(event) => setServiceSearch(event.target.value)}
          />
        </label>
      </div>

      <p className="muted appointment-history-notice">
        {financial
          ? labels.notice
          : historyNotices[language] || historyNotices.ru}
      </p>

      {loading && (
        <p className="muted" role="status">
          {labels.loading}
        </p>
      )}

      {!loading && displayedError && (
        <p className="error" role="alert">
          {displayedError}
        </p>
      )}

      {!loading && !displayedError && filtered.length === 0 && (
        <div className="panel empty">
          {appointments.length === 0 ? labels.empty : labels.noResults}
        </div>
      )}
      {financial && !loading && !displayedError && (
        <AppointmentMonthSummary appointments={filtered} locale={locale} />
      )}
      {!loading && !displayedError && (
        <div className="procedure-history-list">
          {filtered.map((appointment) => (
            <article className="panel procedure-card" key={appointment.id}>
              <div className="toolbar">
                <h2>{appointment.client_name || `#${appointment.client}`}</h2>

                <span className="muted">
                  {labels.appointment} №{appointment.id}
                </span>
              </div>

              <p className="time">{dateTime(appointment.starts_at)}</p>

              <h3>{labels.services}</h3>

              <ul>
                {(appointment.items || []).map((item) => (
                  <li key={item.id}>
                    {item.name}

                    {financial && (
                      <>
                        {" — "}
                        {money(item.price)}
                      </>
                    )}
                  </li>
                ))}
              </ul>

              {financial && (
                <p>
                  {labels.serviceTotal}:{" "}
                  <strong>{money(appointment.total_price)}</strong>
                </p>
              )}
              {financial && (
                <div>
                  <p>
                    {finance.adjustment}:{" "}
                    <strong>{money(appointment.adjustment_amount)}</strong>
                  </p>

                  {appointment.adjustment_note && (
                    <p className="muted">
                      {finance.note}: {appointment.adjustment_note}
                    </p>
                  )}

                  <p>
                    {finance.finalPrice}:{" "}
                    <strong>
                      {money(
                        appointment.final_price ?? appointment.total_price,
                      )}
                    </strong>
                  </p>
                </div>
              )}

              <div className="history-materials">
                <h3>{labels.materials}</h3>

                {appointment.material_usages?.length > 0 ? (
                  <ul>
                    {appointment.material_usages.map((usage) => (
                      <li key={usage.id}>
                        {usage.name}
                        {" — "}
                        {quantity(usage.quantity)}{" "}
                        {t(`materials.units.${usage.unit}`)}
                        {financial && (
                          <>
                            {" — "}
                            <strong>{money(usage.total_cost)}</strong>
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="muted">{labels.noMaterials}</p>
                )}

                {financial && (
                  <>
                    <p>
                      {labels.materialTotal}:{" "}
                      <strong>{money(appointment.materials_cost)}</strong>
                    </p>

                    <p>
                      {labels.afterMaterials}:{" "}
                      <strong>
                        {money(appointment.amount_after_materials)}
                      </strong>
                    </p>
                  </>
                )}
              </div>

              {appointment.notes && (
                <p className="notes">{appointment.notes}</p>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
