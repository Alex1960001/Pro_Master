import { useEffect, useState } from "react";
import { DateTime } from "luxon";
import { useTranslation } from "react-i18next";
import i18n from "./i18n";
import formatApiError from "./formatApiError";
import AppointmentDateTimePicker from "./AppointmentDateTimePicker";
import "./AppointmentForm.css";

export async function apiRequest(url, token, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const text = await response.text();

  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(
        i18n.t("apiErrors.invalidJson", { status: response.status }),
      );
    }
  }

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error(i18n.t("apiErrors.sessionExpired"));
    }

    throw new Error(formatApiError(data, response.status));
  }

  return data;
}

export async function loadAll(url, token, signal) {
  const result = [];

  while (url) {
    const data = await apiRequest(url, token, { signal });

    if (Array.isArray(data)) {
      result.push(...data);
      break;
    }

    if (!Array.isArray(data?.results)) {
      throw new Error(i18n.t("apiErrors.invalidList"));
    }

    result.push(...data.results);

    if (data.next) {
      const next = new URL(data.next, window.location.origin);
      url = next.pathname + next.search;
    } else {
      url = null;
    }
  }

  return result;
}

export default function AppointmentForm({
  token,
  onCreated,
  onCancel,
  initialStartsAt = "",
}) {
  const { t, i18n } = useTranslation();

  const locale =
    {
      ru: "ru-RU",
      uk: "uk-UA",
      cs: "cs-CZ",
      en: "en-GB",
    }[i18n.resolvedLanguage] || "ru-RU";
  const [clients, setClients] = useState([]);
  const [services, setServices] = useState([]);

  const [clientId, setClientId] = useState("");
  const [serviceIds, setServiceIds] = useState([]);
  const [startsAt, setStartsAt] = useState(initialStartsAt);
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadOptions() {
      setLoading(true);
      setError("");

      try {
        const [clientList, serviceList] = await Promise.all([
          loadAll("/api/clients/", token, controller.signal),
          loadAll("/api/services/", token, controller.signal),
        ]);

        if (!controller.signal.aborted) {
          setClients(clientList);
          setServices(serviceList.filter((service) => service.is_active));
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

    loadOptions();

    return () => controller.abort();
  }, [token]);

  function toggleService(id) {
    setServiceIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }

  const selectedServices = services.filter((service) =>
    serviceIds.includes(service.id),
  );

  const totalDuration = selectedServices.reduce(
    (total, service) => total + service.duration_minutes,
    0,
  );

  const totalPrice = selectedServices.reduce(
    (total, service) => total + Number(service.price),
    0,
  );

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!clientId || !startsAt || serviceIds.length === 0) {
      setError(t("form.required"));
      return;
    }

    const pragueTime = DateTime.fromISO(startsAt, {
      zone: "Europe/Prague",
    });

    if (
      !pragueTime.isValid ||
      pragueTime.toFormat("yyyy-MM-dd'T'HH:mm") !== startsAt
    ) {
      setError(t("form.invalidTime"));
      return;
    }

    setSaving(true);

    let created;

    try {
      created = await apiRequest("/api/appointments/", token, {
        method: "POST",
        body: JSON.stringify({
          client: Number(clientId),
          service_ids: serviceIds,
          starts_at: pragueTime.toISO(),
          notes: notes.trim(),
        }),
      });
    } catch (err) {
      setError(err.message);
      return;
    } finally {
      setSaving(false);
    }

    onCreated(created);
  }

  return (
    <form
      className="panel login-form appointment-create-form"
      onSubmit={handleSubmit}
    >
      <div className="toolbar appointment-form-header">
        <h2>{t("appointments.create")}</h2>

        <button
          type="button"
          className="secondary"
          onClick={onCancel}
          disabled={saving}
        >
          {t("form.close")}
        </button>
      </div>

      {loading && <p className="muted">{t("form.loading")}</p>}

      {error && (
        <p className="error" role="alert" style={{ whiteSpace: "pre-wrap" }}>
          {error}
        </p>
      )}

      {!loading && (
        <>
          <label>
            {t("form.client")}
            <select
              value={clientId}
              onChange={(event) => setClientId(event.target.value)}
              required
              disabled={saving}
            >
              <option value="">{t("form.chooseClient")}</option>

              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                  {client.phone ? ` — ${client.phone}` : ""}
                </option>
              ))}
            </select>
          </label>

          {clients.length === 0 && (
            <p className="muted">{t("form.noClients")}</p>
          )}

          <AppointmentDateTimePicker
            value={startsAt}
            onChange={setStartsAt}
            disabled={saving}
          />

          <fieldset className="appointment-services" disabled={saving}>
            <legend>{t("form.services")}</legend>

            {services.length === 0 && (
              <p className="muted">{t("form.noServices")}</p>
            )}

            {services.map((service) => (
              <label
                key={service.id}
                className={`appointment-service-option ${
                  serviceIds.includes(service.id) ? "is-selected" : ""
                }`}
              >
                <input
                  type="checkbox"
                  checked={serviceIds.includes(service.id)}
                  onChange={() => toggleService(service.id)}
                />

                <span>
                  {service.name}
                  {" — "}
                  {t("form.minutes", { count: service.duration_minutes })}
                  {" · "}
                  {Number(service.price).toLocaleString(locale)}
                </span>
              </label>
            ))}
          </fieldset>

          <div className="appointment-form-total" aria-live="polite">
            <strong>
              {t("form.total", {
                price: totalPrice.toLocaleString(locale),
              })}
            </strong>

            <span>{t("form.minutes", { count: totalDuration })}</span>
          </div>
          <label>
            {t("form.notes")}
            <textarea
              rows={3}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              disabled={saving}
            />
          </label>

          <button
            type="submit"
            className="appointment-form-submit"
            disabled={saving || clients.length === 0 || services.length === 0}
          >
            {saving ? t("form.saving") : t("form.create")}
          </button>
        </>
      )}
    </form>
  );
}
