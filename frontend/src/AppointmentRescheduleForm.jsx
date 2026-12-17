import { useState } from "react";
import { DateTime } from "luxon";
import { useTranslation } from "react-i18next";
import formatApiError from "./formatApiError";

export default function AppointmentRescheduleForm({
  token,
  appointment,
  onSaved,
  onCancel,
}) {
  const { t } = useTranslation();
  const [startsAt, setStartsAt] = useState(() =>
    DateTime.fromISO(appointment.starts_at)
      .setZone("Europe/Prague")
      .toFormat("yyyy-MM-dd'T'HH:mm"),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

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

    // При осеннем переводе часов одно время может встречаться дважды.
    if (pragueTime.getPossibleOffsets().length > 1) {
      setError(t("form.ambiguousTime"));

      return;
    }

    setSaving(true);

    let updated;

    try {
      const response = await fetch(`/api/appointments/${appointment.id}/`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          starts_at: pragueTime.toISO(),
        }),
      });

      if (response.status === 401) {
        throw new Error(t("apiErrors.sessionExpired"));
      }

      const text = await response.text();
      let data = null;

      if (text) {
        try {
          data = JSON.parse(text);
        } catch {
          throw new Error(
            t("apiErrors.invalidJson", { status: response.status }),
          );
        }
      }

      if (!response.ok) {
        throw new Error(formatApiError(data, response.status));
      }

      if (!data?.starts_at) {
        throw new Error(t("apiErrors.missingAppointment"));
      }

      updated = data;
    } catch (err) {
      setError(err.message || t("apiErrors.rescheduleFailed"));
      return;
    } finally {
      setSaving(false);
    }

    onSaved(updated);
  }

  return (
    <form className="panel login-form" onSubmit={handleSubmit}>
      <div className="toolbar">
        <h2>{t("form.rescheduleTitle", { id: appointment.id })}</h2>

        <button
          type="button"
          className="secondary"
          onClick={onCancel}
          disabled={saving}
        >
          {t("form.close")}
        </button>
      </div>

      <p className="muted">{t("form.rescheduleHint")}</p>

      {error && (
        <p className="error" role="alert" style={{ whiteSpace: "pre-wrap" }}>
          {error}
        </p>
      )}

      <label>
        {t("form.newDateTime")}
        <input
          type="datetime-local"
          value={startsAt}
          onChange={(event) => setStartsAt(event.target.value)}
          required
          disabled={saving}
        />
      </label>

      <button type="submit" disabled={saving}>
        {saving ? t("form.rescheduling") : t("form.saveReschedule")}
      </button>
    </form>
  );
}
