import { useEffect, useState } from "react";
import { apiRequest, loadAll } from "./AppointmentForm";
import { useTranslation } from "react-i18next";

export default function AppointmentEditForm({
  token,
  appointment,
  onSaved,
  onCancel,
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
  const [clientId, setClientId] = useState(String(appointment.client));
  const [notes, setNotes] = useState(appointment.notes || "");
  const [services, setServices] = useState([]);
  const [replaceServices, setReplaceServices] = useState(false);
  const [serviceIds, setServiceIds] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadClients() {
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

    loadClients();

    return () => controller.abort();
  }, [token]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!clientId) {
      setError(t("form.clientRequired"));
      return;
    }

    if (replaceServices && serviceIds.length === 0) {
      setError(t("form.serviceRequired"));
      return;
    }

    const payload = {
      client: Number(clientId),
      notes: notes.trim(),
    };

    // Если замена выключена, сохранённые цены и услуги не затрагиваем.
    if (replaceServices) {
      payload.service_ids = serviceIds;
    }

    setSaving(true);

    let updated;

    try {
      updated = await apiRequest(
        `/api/appointments/${appointment.id}/`,
        token,
        {
          method: "PATCH",
          body: JSON.stringify(payload),
        },
      );

      if (!updated?.id) {
        throw new Error(t("apiErrors.missingAppointment"));
      }
    } catch (err) {
      setError(err.message || t("apiErrors.saveFailed"));
      return;
    } finally {
      setSaving(false);
    }

    onSaved(updated);
  }

  return (
    <form className="panel login-form" onSubmit={handleSubmit}>
      <div className="toolbar">
        <h2>{t("form.editTitle", { id: appointment.id })}</h2>

        <button
          type="button"
          className="secondary"
          onClick={onCancel}
          disabled={saving}
        >
          {t("form.close")}
        </button>
      </div>

      <p className="muted">{t("form.editHint")}</p>

      {error && (
        <p className="error" role="alert" style={{ whiteSpace: "pre-wrap" }}>
          {error}
        </p>
      )}

      {loading ? (
        <p className="muted">{t("form.loading")}</p>
      ) : (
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
          <div>
            <strong>{t("form.savedServices")}</strong>

            <ul>
              {appointment.items.map((item) => (
                <li key={item.id}>
                  {item.name}
                  {" — "}
                  {t("form.minutes", { count: item.duration_minutes })}
                  {" · "}
                  {Number(item.price).toLocaleString(locale)}
                </li>
              ))}
            </ul>
          </div>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
            }}
          >
            <input
              type="checkbox"
              checked={replaceServices}
              onChange={(event) => setReplaceServices(event.target.checked)}
              disabled={saving}
            />
            {t("form.replaceServices")}
          </label>

          {replaceServices && (
            <fieldset disabled={saving}>
              <legend>{t("form.newServices")}</legend>

              <p className="muted">{t("form.replacementHint")}</p>

              {services.length === 0 && (
                <p className="muted">{t("form.noReplacementServices")}</p>
              )}

              {services.map((service) => (
                <label
                  key={service.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    margin: "12px 0",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={serviceIds.includes(service.id)}
                    onChange={() => {
                      setServiceIds((current) =>
                        current.includes(service.id)
                          ? current.filter((id) => id !== service.id)
                          : [...current, service.id],
                      );
                    }}
                  />

                  <span>
                    {service.name}
                    {" — "}
                    {t("form.minutes", { count: item.duration_minutes })}
                    {" · "}
                    {Number(service.price).toLocaleString(locale)}
                  </span>
                </label>
              ))}
              <p>
                <strong>
                  {t("form.newPrice", {
                    price: services
                      .filter((service) => serviceIds.includes(service.id))
                      .reduce(
                        (total, service) => total + Number(service.price),
                        0,
                      )
                      .toLocaleString(locale),
                  })}
                </strong>
                {" · "}
                {t("form.minutes", {
                  count: services
                    .filter((service) => serviceIds.includes(service.id))
                    .reduce(
                      (total, service) => total + service.duration_minutes,
                      0,
                    ),
                })}
              </p>
            </fieldset>
          )}

          <label>
            {t("form.notes")}
            <textarea
              rows={3}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              disabled={saving}
            />
          </label>

          <button type="submit" disabled={saving || clients.length === 0}>
            {saving ? t("form.saving") : t("form.saveChanges")}
          </button>
        </>
      )}
    </form>
  );
}
