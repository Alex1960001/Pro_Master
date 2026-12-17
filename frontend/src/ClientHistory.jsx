import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import formatApiError from "./formatApiError";
import { isUnfinishedAppointment } from "./appointmentStatus";
import "./ClientHistory.css";

async function request(url, token, signal) {
  const response = await fetch(url, {
    signal,
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const text = await response.text();
  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      if (response.ok) {
        throw new Error("Сервер вернул некорректный ответ");
      }
    }
  }

  if (!response.ok) {
    throw new Error(formatApiError(data, response.status));
  }

  return data;
}

export default function ClientHistory({
  clientId,
  token,
  now = Date.now(),
  onComplete,
  appointmentsRevision = 0,
  completionOpen = false,
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage || "ru";

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadHistory() {
      setLoading(true);
      setError("");
      setAppointments([]);

      try {
        const params = new URLSearchParams({ client: String(clientId) });
        let url = `/api/appointments/?${params}`;
        const result = [];

        while (url) {
          const data = await request(url, token, controller.signal);
          if (controller.signal.aborted) return;

          if (Array.isArray(data)) {
            result.push(...data);
            break;
          }

          if (!Array.isArray(data?.results)) {
            throw new Error(
              t("apiErrors.invalidList", {
                defaultValue: "Не удалось прочитать список записей",
              }),
            );
          }

          result.push(...data.results);

          if (data.next) {
            const next = new URL(data.next, window.location.origin);
            url = next.pathname + next.search;
          } else {
            url = null;
          }
        }

        result.sort(
          (a, b) =>
            new Date(b.starts_at) - new Date(a.starts_at) || b.id - a.id,
        );

        if (!controller.signal.aborted) {
          setAppointments(result);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadHistory();

    return () => controller.abort();
  }, [clientId, token, appointmentsRevision, t]);

  const completedCount = appointments.filter(
    (appointment) => appointment.status === "completed",
  ).length;

  const statusLabels = {
    scheduled: t("clientHistory.scheduled", {
      defaultValue: "Запланирована",
    }),
    completed: t("clientHistory.completed", {
      defaultValue: "Завершена",
    }),
    cancelled: t("clientHistory.cancelled", {
      defaultValue: "Отменена",
    }),
  };

  return (
    <section className="client-history" aria-busy={loading}>
      <div className="toolbar">
        <h3>
          {t("clientHistory.title", {
            defaultValue: "История записей",
          })}
        </h3>

        {!loading && !error && (
          <span className="history-count">
            {t("clientHistory.completedCount", {
              defaultValue: "Завершено: {{count}}",
              count: completedCount,
            })}
          </span>
        )}
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <p className="muted" role="status">
          {t("clientHistory.loading", {
            defaultValue: "Загружаем историю…",
          })}
        </p>
      ) : appointments.length === 0 ? (
        !error && (
          <p className="muted">
            {t("clientHistory.empty", {
              defaultValue: "У клиента пока нет записей",
            })}
          </p>
        )
      ) : (
        <div className="history-list">
          {appointments.map((appointment) => (
            <article className="history-entry" key={appointment.id}>
              <div className="toolbar">
                <time dateTime={appointment.starts_at}>
                  {new Date(appointment.starts_at).toLocaleString(locale, {
                    timeZone: "Europe/Prague",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </time>

                <span className={`status ${appointment.status}`}>
                  {statusLabels[appointment.status] || appointment.status}
                </span>
              </div>

              <ul className="history-services">
                {(appointment.items || []).map((item) => (
                  <li key={item.id}>
                    <span>{item.name}</span>
                    <span>{Number(item.price).toLocaleString(locale)}</span>
                  </li>
                ))}
              </ul>

              <div className="history-total">
                <strong>
                  {t("panels.services.cost", {
                    price: Number(appointment.total_price).toLocaleString(
                      locale,
                    ),
                  })}
                </strong>

                <span className="muted">
                  {t("form.minutes", {
                    count: appointment.total_duration_minutes,
                  })}
                </span>
              </div>

              {appointment.notes && (
                <p className="notes">{appointment.notes}</p>
              )}

              {typeof onComplete === "function" &&
                isUnfinishedAppointment(appointment, now) && (
                  <button
                    type="button"
                    className="secondary history-complete"
                    disabled={completionOpen}
                    onClick={() => onComplete(appointment)}
                  >
                    {t("clientHistory.complete", {
                      defaultValue: "Завершить",
                    })}
                  </button>
                )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
